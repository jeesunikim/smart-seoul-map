"use client";

import { useEffect, useRef, useState } from "react";

interface Location {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  category: string;
  address: string;
  korean_address?: string; // Korean translation of address for Naver Map
  // Additional optional fields to match the full Location type
  description?: string;
  phone_number?: string;
  website?: string;
  image_url?: string;
  average_rating: number;
  rating_count: number;
  is_premium: boolean;
  isPlaceResult?: boolean;
  place_id?: string;
}

interface GoogleMapProps {
  locations: Location[];
  onLocationSelect: (location: Location) => void;
  userLocation?: { lat: number; lng: number };
}

export function GoogleMap({
  locations,
  onLocationSelect,
  userLocation,
}: GoogleMapProps) {
  const mapDiv = useRef<HTMLDivElement>(null);
  const map = useRef<any>(null);
  const markers = useRef<any[]>([]);
  const infoWindow = useRef<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isMapReady, setIsMapReady] = useState(false);

  useEffect(() => {
    const initMap = async () => {
      try {
        const { Map } = (await window.google.maps.importLibrary("maps")) as any;
        const { InfoWindow } = (await window.google.maps.importLibrary(
          "maps"
        )) as any;

        if (!mapDiv.current) return;

        const defaultCenter = userLocation || {
          lat: 37.5665,
          lng: 126.978,
        }; // Seoul coordinates

        map.current = new Map(mapDiv.current, {
          zoom: 13,
          center: defaultCenter,
          mapTypeControl: true,
          fullscreenControl: true,
          streetViewControl: false,
        });

        // Initialize info window
        infoWindow.current = new InfoWindow();

        setIsMapReady(true);
        setIsLoading(false);
      } catch (error) {
        console.error("[v0] Error initializing map:", error);
        setIsLoading(false);
      }
    };

    if (!window.google) {
      const script = document.createElement("script");
      script.src = `https://maps.googleapis.com/maps/api/js?key=${process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY}&libraries=places,marker`;
      script.async = true;
      script.defer = true;
      script.onload = initMap;
      document.head.appendChild(script);
    } else {
      initMap();
    }
  }, [userLocation]);

  // Update markers when locations change
  useEffect(() => {
    if (!map.current || !isMapReady) return;

    // Clear existing markers
    markers.current.forEach((marker) => marker.setMap(null));
    markers.current = [];

    // Add new markers
    locations.forEach(async (location) => {
      const { Marker } = (await window.google.maps.importLibrary(
        "marker"
      )) as any;

      const marker = new Marker({
        position: { lat: location.latitude, lng: location.longitude },
        map: map.current,
        title: location.name,
      });

      console.log("location: ", location);

      marker.addListener("click", () => {
        // Create info window content
        const contentString = `
          <div style="padding: 8px; max-width: 250px;">
            <h3 style="font-size: 16px; font-weight: 600; margin: 0 0 8px 0;">${
              location.name
            }</h3>
            <p style="font-size: 12px; color: #666; margin: 0 0 4px 0;">${
              location.category
            }</p>
            ${
              location.average_rating > 0
                ? `
              <div style="display: flex; align-items: center; gap: 4px; margin: 4px 0;">
                <span style="color: #f59e0b;">★</span>
                <span style="font-size: 14px; font-weight: 500;">${location.average_rating.toFixed(
                  1
                )}</span>
                <span style="font-size: 12px; color: #666;">(${
                  location.rating_count
                } reviews)</span>
              </div>
            `
                : ""
            }
            <p style="font-size: 12px; color: #666; margin: 4px 0;">📍 ${
              location.address
            }</p>
            ${
              location.description
                ? `<p style="font-size: 12px; margin: 8px 0 0 0;">${location.description}</p>`
                : ""
            }
          </div>
        `;

        // Close previous info window and open new one
        if (infoWindow.current) {
          infoWindow.current.close();
          infoWindow.current.setContent(contentString);
          infoWindow.current.open(map.current, marker);
        }

        // Also call the onLocationSelect to update the detail panel
        onLocationSelect(location);
      });

      markers.current.push(marker);
    });
  }, [locations, onLocationSelect, isMapReady]);

  return (
    <div className="relative w-full h-full bg-muted">
      {isLoading && (
        <div className="absolute inset-0 flex items-center justify-center bg-background/50 z-10">
          <p className="text-sm text-muted-foreground">Loading map...</p>
        </div>
      )}
      <div ref={mapDiv} className="w-full h-full" />
    </div>
  );
}
