"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Loader2, Zap } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface RecommendationsPanelProps {
  onRecommendedLocations?: (locations: any[]) => void;
}

export function RecommendationsPanel({
  onRecommendedLocations,
}: RecommendationsPanelProps) {
  const [interests, setInterests] = useState("");
  const [recommendations, setRecommendations] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  // Function to extract restaurant names from the AI response
  const extractRestaurantNames = (text: string): string[] => {
    const regex = /###([^#]+)###/g;
    const matches = [];
    let match;
    while ((match = regex.exec(text)) !== null) {
      matches.push(match[1].trim());
    }
    return matches;
  };

  // Function to geocode restaurant names using Google Places API
  const geocodeRestaurants = async (restaurantNames: string[]) => {
    if (!window.google) {
      console.error("Google Maps not loaded");
      return [];
    }

    const { PlacesService } = (await window.google.maps.importLibrary(
      "places"
    )) as any;
    const service = new PlacesService(document.createElement("div"));

    const locations = [];

    for (const name of restaurantNames) {
      try {
        const result = await new Promise((resolve, reject) => {
          service.findPlaceFromQuery(
            {
              query: `${name} Seoul`,
              fields: [
                "name",
                "geometry",
                "place_id",
                "formatted_address",
                "rating",
                "user_ratings_total",
              ],
            },
            (results: any, status: any) => {
              if (
                status === window.google.maps.places.PlacesServiceStatus.OK &&
                results &&
                results[0]
              ) {
                resolve(results[0]);
              } else {
                reject(new Error(`Place not found: ${name}`));
              }
            }
          );
        });

        if (result) {
          const place = result as any;
          locations.push({
            id: place.place_id || `place_${Date.now()}_${Math.random()}`,
            name: place.name || name,
            latitude: place.geometry?.location?.lat() || 0,
            longitude: place.geometry?.location?.lng() || 0,
            address: place.formatted_address || "",
            category: "restaurant",
            average_rating: place.rating || 0,
            rating_count: place.user_ratings_total || 0,
            is_premium: false,
            isPlaceResult: true,
            place_id: place.place_id,
          });
        }
      } catch (error) {
        console.error(`Error geocoding ${name}:`, error);
      }
    }

    return locations;
  };

  const handleGetRecommendations = async () => {
    if (!interests.trim()) {
      toast({
        title: "Please enter your interests",
        description: "Tell us what you're interested in to get recommendations",
      });
      return;
    }

    setIsLoading(true);
    try {
      const response = await fetch("/api/recommendations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          interests,
          isPremium: false,
        }),
      });

      const data = await response.json();
      const recommendationText = data.recommendations || "";
      const locationsWithKoreanAddress = data.locations || [];
      setRecommendations(recommendationText);

      // Use locations with Korean addresses from API response
      if (locationsWithKoreanAddress.length > 0 && onRecommendedLocations) {
        onRecommendedLocations(locationsWithKoreanAddress);

        toast({
          title: "Recommendations loaded",
          description: `Found ${locationsWithKoreanAddress.length} locations with Korean addresses`,
        });
      } else {
        // Fallback to old method if no locations in response
        const restaurantNames = extractRestaurantNames(recommendationText);

        if (restaurantNames.length > 0) {
          const locations = await geocodeRestaurants(restaurantNames);

          if (locations.length > 0 && onRecommendedLocations) {
            onRecommendedLocations(locations);
          }

          toast({
            title: "Recommendations loaded",
            description: `Found ${locations.length} locations on the map`,
          });
        }
      }
    } catch (error) {
      console.error("Error getting recommendations:", error);
      toast({
        title: "Error",
        description: "Failed to get recommendations",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Card className="h-full flex flex-col">
      <CardHeader className="border-b border-border">
        <CardTitle className="flex items-center gap-2">
          <Zap className="w-5 h-5 text-yellow-500" />
          Get Recommendations
        </CardTitle>
      </CardHeader>

      <CardContent className="flex-1 flex flex-col gap-4 p-4 overflow-y-scroll">
        <div className="space-y-2">
          <label className="text-sm font-medium">
            What are you interested in?
          </label>
          <Input
            placeholder="e.g., street food, traditional temples, nightlife..."
            value={interests}
            onChange={(e) => setInterests(e.target.value)}
            disabled={isLoading}
            className="text-sm"
          />
        </div>

        <Button
          onClick={handleGetRecommendations}
          disabled={isLoading || !interests.trim()}
          className="w-full"
        >
          {isLoading ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              Getting recommendations...
            </>
          ) : (
            <>
              <Zap className="w-4 h-4 mr-2" />
              Get AI Recommendations
            </>
          )}
        </Button>

        {recommendations && (
          <div className="bg-muted rounded-lg p-4 text-sm overflow-y-auto">
            <p className="whitespace-pre-wrap">{recommendations}</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
