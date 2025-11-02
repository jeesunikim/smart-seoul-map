"use client";

import { createClient } from "@/lib/supabase/client";
import { useEffect, useState } from "react";
import { redirect } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Heart, MapPin, Star, ArrowLeft } from "lucide-react";
import Link from "next/link";

interface FavoriteLocation {
  id: string;
  name: string;
  description?: string;
  category: string;
  address: string;
  average_rating: number;
  rating_count: number;
  is_premium: boolean;
}

export default function FavoritesPage() {
  const [favorites, setFavorites] = useState<FavoriteLocation[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [user, setUser] = useState<any>(null);
  const supabase = createClient();

  useEffect(() => {
    const loadFavorites = async () => {
      try {
        const {
          data: { user },
        } = await supabase.auth.getUser();

        if (!user) {
          redirect("/auth/login");
        }

        setUser(user);

        const { data, error } = await supabase
          .from("favorites")
          .select("locations(*)")
          .eq("user_id", user.id);

        if (error) throw error;

        setFavorites(data?.map((f: any) => f.locations) || []);
      } catch (error) {
        console.error("Error loading favorites:", error);
      } finally {
        setIsLoading(false);
      }
    };

    loadFavorites();
  }, []);

  const handleRemoveFavorite = async (locationId: string) => {
    try {
      const { error } = await supabase
        .from("favorites")
        .delete()
        .eq("user_id", user.id)
        .eq("location_id", locationId);

      if (error) throw error;

      setFavorites(favorites.filter((f) => f.id !== locationId));
    } catch (error) {
      console.error("Error removing favorite:", error);
    }
  };

  return (
    <div className="min-h-screen bg-background p-4 md:p-8">
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center gap-4 mb-8">
          <Link href="/">
            <Button variant="outline" size="icon">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <div>
            <h1 className="text-3xl font-bold">My Favorites</h1>
            <p className="text-muted-foreground">
              Places you've saved for later
            </p>
          </div>
        </div>

        {isLoading ? (
          <div className="text-center py-12">
            <p className="text-muted-foreground">Loading favorites...</p>
          </div>
        ) : favorites.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <Heart className="h-12 w-12 text-muted-foreground mx-auto mb-4 opacity-50" />
              <p className="text-muted-foreground">
                You haven't saved any favorites yet
              </p>
              <Button asChild className="mt-4">
                <Link href="/">Explore Seoul</Link>
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {favorites.map((location) => (
              <Card
                key={location.id}
                className="overflow-y-auto overflow-x-hidden hover:shadow-lg transition-shadow"
              >
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1">
                      <CardTitle className="text-lg">{location.name}</CardTitle>
                      <Badge variant="outline" className="mt-2">
                        {location.category}
                      </Badge>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleRemoveFavorite(location.id)}
                    >
                      <Heart className="h-5 w-5 fill-destructive text-destructive" />
                    </Button>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  {location.description && (
                    <p className="text-sm text-muted-foreground">
                      {location.description}
                    </p>
                  )}

                  <div className="flex items-center gap-2">
                    <Star className="w-4 h-4 fill-amber-500 text-amber-500" />
                    <span className="text-sm font-medium">
                      {location.average_rating.toFixed(1)}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      ({location.rating_count} reviews)
                    </span>
                  </div>

                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <MapPin className="w-4 h-4" />
                    {location.address}
                  </div>

                  {location.is_premium && (
                    <Badge className="bg-amber-500 hover:bg-amber-600">
                      Premium
                    </Badge>
                  )}

                  {location.name && (
                    <Button
                      variant="outline"
                      className="w-full bg-green-50 hover:bg-green-100 dark:bg-green-950 dark:hover:bg-green-900"
                    >
                      <a
                        href={`https://map.naver.com/v5/search/${encodeURIComponent(
                          location.name
                        )}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full"
                      >
                        Open in Naver Map (네이버 지도)
                      </a>
                    </Button>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
