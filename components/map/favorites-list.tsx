"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Heart, MapPin, Star, Trash2 } from "lucide-react";

interface Location {
  id: string;
  name: string;
  description?: string;
  category: string;
  address: string;
  latitude: number;
  longitude: number;
  phone_number?: string;
  website?: string;
  image_url?: string;
  average_rating: number;
  rating_count: number;
  is_premium: boolean;
  isPlaceResult?: boolean;
  place_id?: string;
}

interface FavoritesListProps {
  favoriteIds: Set<string>;
  allLocations: Location[];
  onLocationSelect: (location: Location) => void;
  onRemoveFavorite: (location: Location) => void;
}

export function FavoritesList({
  favoriteIds,
  allLocations,
  onLocationSelect,
  onRemoveFavorite,
}: FavoritesListProps) {
  // Filter locations to only show favorites
  const favoriteLocations = allLocations.filter((loc) =>
    favoriteIds.has(loc.id)
  );

  if (favoriteIds.size === 0) {
    return (
      <Card className="h-full flex items-center justify-center">
        <CardContent className="text-center text-muted-foreground space-y-2">
          <Heart className="w-12 h-12 mx-auto opacity-50" />
          <p className="text-sm">No favorites yet</p>
          <p className="text-xs">Start adding locations to your favorites!</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="h-full overflow-y-auto p-4 space-y-3">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold">Your Favorites</h2>
        <Badge variant="secondary">
          {favoriteLocations.length} item
          {favoriteLocations.length !== 1 ? "s" : ""}
        </Badge>
      </div>

      {favoriteLocations.length === 0 ? (
        <Card className="flex items-center justify-center p-8">
          <CardContent className="text-center text-muted-foreground space-y-2">
            <Heart className="w-12 h-12 mx-auto opacity-50" />
            <p className="text-sm">Some favorites may not be available</p>
            <p className="text-xs">
              They may have been removed or are from previous searches
            </p>
          </CardContent>
        </Card>
      ) : (
        favoriteLocations.map((location) => (
          <Card
            key={location.id}
            className="cursor-pointer hover:shadow-md transition-shadow"
            onClick={() => onLocationSelect(location)}
          >
            <CardHeader className="pb-3">
              <div className="flex items-start justify-between gap-2">
                <div className="flex-1 min-w-0">
                  <CardTitle className="text-base truncate">
                    {location.name}
                  </CardTitle>
                  <Badge variant="outline" className="mt-1 text-xs">
                    {location.category}
                  </Badge>
                  {location.isPlaceResult && (
                    <Badge variant="secondary" className="mt-1 ml-1 text-xs">
                      From Search
                    </Badge>
                  )}
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  className="shrink-0"
                  onClick={(e) => {
                    e.stopPropagation();
                    onRemoveFavorite(location);
                  }}
                >
                  <Trash2 className="w-4 h-4 text-destructive" />
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-2 pt-0">
              {location.description && (
                <p className="text-xs text-muted-foreground line-clamp-2">
                  {location.description}
                </p>
              )}

              <div className="flex items-center gap-2">
                <Star className="w-3 h-3 fill-amber-500 text-amber-500 shrink-0" />
                <span className="text-xs font-medium">
                  {location.average_rating.toFixed(1)}
                </span>
                <span className="text-xs text-muted-foreground">
                  ({location.rating_count})
                </span>
              </div>

              <div className="flex items-start gap-2">
                <MapPin className="w-3 h-3 mt-0.5 text-muted-foreground shrink-0" />
                <p className="text-xs text-muted-foreground line-clamp-1">
                  {location.address}
                </p>
              </div>

              {location.is_premium && (
                <Badge className="bg-amber-500 hover:bg-amber-600 text-xs">
                  Premium
                </Badge>
              )}
            </CardContent>
          </Card>
        ))
      )}
    </div>
  );
}
