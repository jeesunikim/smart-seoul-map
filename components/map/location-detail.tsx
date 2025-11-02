"use client";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Heart, Phone, Globe, MapPin, Star, Loader2 } from "lucide-react";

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
}

interface LocationDetailProps {
  location: Location | null;
  isFavorite?: boolean;
  onAddFavorite?: () => void;
  onRemoveFavorite?: () => void;
  isLoadingFavorite?: boolean;
}

export function LocationDetail({
  location,
  isFavorite,
  onAddFavorite,
  onRemoveFavorite,
  isLoadingFavorite,
}: LocationDetailProps) {
  if (!location) {
    return (
      <Card className="h-full flex items-center justify-center">
        <CardContent className="text-center text-muted-foreground">
          Select a location to view details
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="h-full overflow-y-auto">
      <CardHeader>
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1">
            <CardTitle className="text-2xl">{location.name}</CardTitle>
            <CardDescription className="mt-1">
              {location.category}
            </CardDescription>
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={isFavorite ? onRemoveFavorite : onAddFavorite}
            disabled={isLoadingFavorite}
          >
            {isLoadingFavorite ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <Heart
                className={`w-5 h-5 ${
                  isFavorite ? "fill-destructive text-destructive" : ""
                }`}
              />
            )}
          </Button>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {location.image_url && (
          <img
            src={location.image_url || "/placeholder.svg"}
            alt={location.name}
            className="w-full h-40 object-cover rounded-lg"
          />
        )}

        {location.description && (
          <p className="text-sm text-foreground">{location.description}</p>
        )}

        {location.is_premium && (
          <Badge className="bg-amber-500 hover:bg-amber-600">Premium</Badge>
        )}

        <div className="flex items-center gap-2">
          <Star className="w-4 h-4 fill-amber-500 text-amber-500" />
          <span className="font-medium">
            {location.average_rating.toFixed(1)}
          </span>
          <span className="text-xs text-muted-foreground">
            ({location.rating_count} reviews)
          </span>
        </div>

        <div className="space-y-2">
          <div className="flex items-start gap-2">
            <MapPin className="w-4 h-4 mt-0.5 text-muted-foreground shrink-0" />
            <div className="text-sm">
              <p>{location.address}</p>
              {location.korean_address && (
                <p className="text-muted-foreground mt-1">
                  {location.korean_address}
                </p>
              )}
            </div>
          </div>

          {location.phone_number && (
            <div className="flex items-center gap-2">
              <Phone className="w-4 h-4 text-muted-foreground" />
              <a
                href={`tel:${location.phone_number}`}
                className="text-sm text-primary hover:underline"
              >
                {location.phone_number}
              </a>
            </div>
          )}

          {location.website && (
            <div className="flex items-center gap-2">
              <Globe className="w-4 h-4 text-muted-foreground" />
              <a
                href={location.website}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm text-primary hover:underline"
              >
                Visit Website
              </a>
            </div>
          )}
        </div>

        <div className="pt-4 space-y-2">
          <Button variant="outline" className="w-full bg-transparent">
            <a
              href={`https://maps.google.com/?q=${location.latitude},${location.longitude}`}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full"
            >
              Get Directions (Google Maps)
            </a>
          </Button>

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
        </div>
      </CardContent>
    </Card>
  );
}
