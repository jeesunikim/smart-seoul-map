"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import { GoogleMap } from "@/components/map/google-map";
import { LocationSearch } from "@/components/map/location-search";
import { LocationDetail } from "@/components/map/location-detail";
import { FavoritesList } from "@/components/map/favorites-list";
import { AIChat } from "@/components/chat/ai-chat";
import { RecommendationsPanel } from "@/components/chat/recommendations-panel";
import { UserMenu } from "@/components/auth/user-menu";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import Link from "next/link";

interface Location {
  id: string;
  name: string;
  description?: string;
  category: string;
  address: string;
  korean_address?: string; // Korean translation of address for Naver Map
  latitude: number;
  longitude: number;
  phone_number?: string;
  website?: string;
  image_url?: string;
  average_rating: number;
  rating_count: number;
  is_premium: boolean;
  isPlaceResult?: boolean; // Flag to indicate this is from Google Places, not database
  place_id?: string; // Google Places ID
}

// localStorage keys for favorites
const FAVORITES_STORAGE_KEY = "seoul-explorer-favorites";
const FAVORITES_DATA_STORAGE_KEY = "seoul-explorer-favorites-data";

// Helper functions for localStorage favorites
const getLocalStorageFavorites = (): Set<string> => {
  if (typeof window === "undefined") return new Set();
  try {
    const stored = localStorage.getItem(FAVORITES_STORAGE_KEY);
    console.log("Retrieved favorites from localStorage:", stored);
    if (stored) {
      const favoriteIds = JSON.parse(stored);
      return new Set(Array.isArray(favoriteIds) ? favoriteIds : []);
    }
  } catch (error) {
    console.error("Error reading favorites from localStorage:", error);
  }
  return new Set();
};

const saveLocalStorageFavorites = (favorites: Set<string>): void => {
  if (typeof window === "undefined") return;
  try {
    const favoriteIds = Array.from(favorites);
    localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(favoriteIds));
  } catch (error) {
    console.error("Error saving favorites to localStorage:", error);
  }
};

// Helper functions for storing Places location data
const getLocalStorageFavoritesData = (): Map<string, Location> => {
  if (typeof window === "undefined") return new Map();
  try {
    const stored = localStorage.getItem(FAVORITES_DATA_STORAGE_KEY);
    if (stored) {
      const data = JSON.parse(stored);
      return new Map(Object.entries(data));
    }
  } catch (error) {
    console.error("Error reading favorites data from localStorage:", error);
  }
  return new Map();
};

const saveLocalStorageFavoritesData = (
  favoritesData: Map<string, Location>
): void => {
  if (typeof window === "undefined") return;
  try {
    const data = Object.fromEntries(favoritesData);
    localStorage.setItem(FAVORITES_DATA_STORAGE_KEY, JSON.stringify(data));
  } catch (error) {
    console.error("Error saving favorites data to localStorage:", error);
  }
};

// Helper function to convert Google Place to Location format
const convertPlaceToLocation = (place: any): Location => {
  // Determine category from place types
  let category = "attraction"; // default
  const placeTypes = place.types || [];

  if (
    placeTypes.some(
      (t: string) => t.includes("restaurant") || t.includes("food")
    )
  ) {
    category = "restaurant";
  } else if (
    placeTypes.some((t: string) => t.includes("cafe") || t.includes("coffee"))
  ) {
    category = "cafe";
  } else if (
    placeTypes.some(
      (t: string) => t.includes("shopping") || t.includes("store")
    )
  ) {
    category = "shopping";
  } else if (
    placeTypes.some(
      (t: string) => t.includes("amusement") || t.includes("entertainment")
    )
  ) {
    category = "entertainment";
  }

  return {
    id: place.place_id || `place_${Date.now()}`,
    name: place.name || "",
    description: undefined,
    category,
    address: place.formatted_address || "",
    latitude: place.geometry?.location?.lat() || 0,
    longitude: place.geometry?.location?.lng() || 0,
    phone_number: undefined,
    website: place.website,
    image_url: undefined,
    average_rating: place.rating || 0,
    rating_count: place.user_ratings_total || 0,
    is_premium: false,
    isPlaceResult: true,
    place_id: place.place_id,
  };
};

export default function HomePage() {
  const [locations, setLocations] = useState<Location[]>([]);
  const [placesResults, setPlacesResults] = useState<Location[]>([]); // Google Places results
  const [recommendedLocations, setRecommendedLocations] = useState<Location[]>(
    []
  ); // AI recommended locations
  const [storedPlacesData, setStoredPlacesData] = useState<
    Map<string, Location>
  >(new Map()); // Stored Places data from localStorage
  const [selectedLocation, setSelectedLocation] = useState<Location | null>(
    null
  );
  const [favorites, setFavorites] = useState<Set<string>>(new Set());
  const [isLoadingLocations, setIsLoadingLocations] = useState(true);
  const [isLoadingFavorite, setIsLoadingFavorite] = useState(false);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [userProfile, setUserProfile] = useState<any>(null);
  const [searchFilter, setSearchFilter] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const { toast } = useToast();

  const supabase = createClient();

  useEffect(() => {
    const loadInitialData = async () => {
      try {
        // Load favorites from localStorage first
        const localStorageFavorites = getLocalStorageFavorites();

        setFavorites(localStorageFavorites);

        // Load stored Places data from localStorage
        const storedData = getLocalStorageFavoritesData();
        setStoredPlacesData(storedData);

        const {
          data: { user },
        } = await supabase.auth.getUser();
        setCurrentUser(user);

        // Load user profile if logged in
        if (user) {
          const { data: profile } = await supabase
            .from("profiles")
            .select("*")
            .eq("id", user.id)
            .single();
          setUserProfile(profile);
        }

        const { data, error } = await supabase.from("locations").select("*");

        if (error) throw error;
        setLocations(data || []);

        if (user) {
          // Load favorites from backend
          const { data: favoriteData, error: favError } = await supabase
            .from("favorites")
            .select("location_id")
            .eq("user_id", user.id);

          if (favError) throw favError;

          const backendFavoriteIds = new Set(
            favoriteData?.map((f: any) => f.location_id) || []
          );

          // Merge localStorage and backend favorites
          const mergedFavorites = new Set<string>([
            ...(Array.from(localStorageFavorites) as string[]),
            ...(Array.from(backendFavoriteIds) as string[]),
          ]);

          setFavorites(mergedFavorites);
          // Sync merged favorites to localStorage
          saveLocalStorageFavorites(mergedFavorites);

          // If there are localStorage-only favorites, sync them to backend
          if (localStorageFavorites.size > 0) {
            const favoritesToSync = Array.from(localStorageFavorites).filter(
              (id) => !backendFavoriteIds.has(id)
            );

            if (favoritesToSync.length > 0) {
              // Sync localStorage favorites to backend (non-blocking)
              supabase
                .from("favorites")
                .insert(
                  favoritesToSync.map((location_id) => ({
                    user_id: user.id,
                    location_id,
                  }))
                )
                .catch((error: any) => {
                  console.error("Error syncing favorites to backend:", error);
                });
            }
          }
        }
      } catch (error) {
        console.error("Error loading data:", error);
        toast({
          title: "Error",
          description: "Failed to load locations",
          variant: "destructive",
        });
      } finally {
        setIsLoadingLocations(false);
      }
    };

    loadInitialData();
  }, []);

  const filteredLocations = locations.filter((loc) => {
    const matchesSearch =
      loc.name.toLowerCase().includes(searchFilter.toLowerCase()) ||
      loc.description?.toLowerCase().includes(searchFilter.toLowerCase());
    const matchesCategory =
      categoryFilter === "all" || loc.category === categoryFilter;
    return matchesSearch && matchesCategory;
  });

  // Combine database locations with Places results, recommended locations, and stored Places data
  // Include stored Places data for favorites that aren't currently in the locations array
  const storedPlacesArray = Array.from(storedPlacesData.values()).filter(
    (loc) => favorites.has(loc.id) && !locations.find((l) => l.id === loc.id)
  );
  const allLocations = [
    ...filteredLocations,
    ...placesResults,
    ...recommendedLocations,
    ...storedPlacesArray,
  ];

  const handleSearch = (query: string) => {
    setSearchFilter(query);
    // Clear Places results when doing a manual text search
    // (Places results will be set by handlePlaceSelect if it's from autocomplete)
    setPlacesResults([]);
  };

  const handlePlaceSelect = (place: any) => {
    try {
      const location = convertPlaceToLocation(place);
      // Clear previous Places results and replace with the new one
      setPlacesResults([location]);
      // Select the place automatically
      setSelectedLocation(location);
      // Clear search filter so all database results show (not filtered)
      setSearchFilter("");
    } catch (error) {
      console.error("Error converting place to location:", error);
      toast({
        title: "Error",
        description: "Failed to load place details",
        variant: "destructive",
      });
    }
  };

  const handleCategoryFilter = (category: string) => {
    setCategoryFilter(category);
  };

  const handleRecommendedLocations = (locations: Location[]) => {
    setRecommendedLocations(locations);
  };

  const handleAddFavorite = async (location: Location) => {
    setIsLoadingFavorite(true);

    // Add to state immediately (optimistic update)
    setFavorites((prev) => {
      const newFavs = new Set(prev).add(location.id);
      // Save to localStorage immediately
      saveLocalStorageFavorites(newFavs);
      return newFavs;
    });

    // If this is a Places result, store its data in localStorage
    if (location.isPlaceResult || location.place_id) {
      setStoredPlacesData((prev) => {
        const newData = new Map(prev);
        newData.set(location.id, location);
        saveLocalStorageFavoritesData(newData);
        return newData;
      });
    }

    // If user is logged in, also save to backend
    if (currentUser) {
      try {
        const { error } = await supabase.from("favorites").insert({
          user_id: currentUser.id,
          location_id: location.id,
        });

        if (error) throw error;
      } catch (error) {
        console.error("Error adding favorite to backend:", error);
        // Don't show error to user since it's saved in localStorage
        // The backend sync will happen on next login/reload
      }
    }

    toast({
      title: "Added to favorites",
      description: `${location.name} saved to your favorites`,
    });
    setIsLoadingFavorite(false);
  };

  const handleRemoveFavorite = async (location: Location) => {
    setIsLoadingFavorite(true);

    // Remove from state immediately (optimistic update)
    setFavorites((prev) => {
      const newFavs = new Set(prev);
      newFavs.delete(location.id);
      // Save to localStorage immediately
      saveLocalStorageFavorites(newFavs);
      return newFavs;
    });

    // Remove from stored Places data if it was a Places result
    if (location.isPlaceResult || location.place_id) {
      setStoredPlacesData((prev) => {
        const newData = new Map(prev);
        newData.delete(location.id);
        saveLocalStorageFavoritesData(newData);
        return newData;
      });
    }

    // If user is logged in, also remove from backend
    if (currentUser) {
      try {
        const { error } = await supabase
          .from("favorites")
          .delete()
          .eq("user_id", currentUser.id)
          .eq("location_id", location.id);

        if (error) throw error;
      } catch (error) {
        console.error("Error removing favorite from backend:", error);
        // Don't show error to user since it's removed from localStorage
        // The backend sync will happen on next login/reload
      }
    }

    toast({
      title: "Removed from favorites",
      description: `${location.name} removed from your favorites`,
    });
    setIsLoadingFavorite(false);
  };

  return (
    <main className="h-screen flex flex-col md:flex-row bg-background">
      {/* Sidebar with Tabs */}
      <aside className="w-full md:w-96 bg-card border-r border-border flex flex-col overflow-hidden">
        <div className="p-4 border-b border-border flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">Seoul Explorer</h1>
            <p className="text-sm text-muted-foreground">
              Explore & discover Seoul
            </p>
          </div>
          {currentUser ? (
            <UserMenu user={currentUser} userName={userProfile?.display_name} />
          ) : (
            <Button asChild size="sm">
              <Link href="/auth/login">Sign in</Link>
            </Button>
          )}
        </div>

        <Tabs
          defaultValue="locations"
          className="flex-1 flex flex-col overflow-hidden"
        >
          <TabsList className="w-full rounded-none border-b border-border">
            <TabsTrigger value="locations" className="flex-1">
              Map
            </TabsTrigger>
            <TabsTrigger value="favorites" className="flex-1">
              Favorites
            </TabsTrigger>
            <TabsTrigger value="chat" className="flex-1">
              AI Chat
            </TabsTrigger>
            <TabsTrigger value="recommendations" className="flex-1">
              Tips
            </TabsTrigger>
          </TabsList>

          <TabsContent
            value="locations"
            className="flex-1 overflow-hidden p-0 m-0"
          >
            <div className="h-full flex flex-col">
              <div className="p-4 border-b border-border">
                <LocationSearch
                  onSearch={handleSearch}
                  onPlaceSelect={handlePlaceSelect}
                  onCategoryFilter={handleCategoryFilter}
                />
              </div>

              <div className="flex-1 overflow-y-auto p-4">
                <LocationDetail
                  location={selectedLocation}
                  isFavorite={
                    selectedLocation
                      ? favorites.has(selectedLocation.id)
                      : false
                  }
                  onAddFavorite={() =>
                    selectedLocation && handleAddFavorite(selectedLocation)
                  }
                  onRemoveFavorite={() =>
                    selectedLocation && handleRemoveFavorite(selectedLocation)
                  }
                  isLoadingFavorite={isLoadingFavorite}
                />
              </div>
            </div>
          </TabsContent>

          <TabsContent
            value="favorites"
            className="flex-1 overflow-hidden p-0 m-0"
          >
            <FavoritesList
              favoriteIds={favorites}
              allLocations={allLocations}
              onLocationSelect={(location: Location) =>
                setSelectedLocation(location as Location)
              }
              onRemoveFavorite={handleRemoveFavorite}
            />
          </TabsContent>

          <TabsContent value="chat" className="flex-1 overflow-hidden p-0 m-0">
            <AIChat userId={currentUser?.id} />
          </TabsContent>

          <TabsContent
            value="recommendations"
            className="flex-1 overflow-hidden p-0 m-0"
          >
            <RecommendationsPanel
              onRecommendedLocations={handleRecommendedLocations}
            />
          </TabsContent>
        </Tabs>
      </aside>

      {/* Map */}
      <section className="flex-1 min-h-0">
        {isLoadingLocations ? (
          <div className="w-full h-full flex items-center justify-center bg-muted">
            <p className="text-muted-foreground">
              Loading map and locations...
            </p>
          </div>
        ) : (
          <GoogleMap
            locations={allLocations}
            onLocationSelect={(location: Location) =>
              setSelectedLocation(location as Location)
            }
          />
        )}
      </section>
    </main>
  );
}
