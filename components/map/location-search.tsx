"use client";

import type React from "react";
import { useState, useEffect, useRef } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Search, Filter } from "lucide-react";

// Extend Window interface to include google
declare global {
  interface Window {
    google: any;
  }
}

interface LocationSearchProps {
  onSearch: (query: string) => void;
  onPlaceSelect?: (place: any) => void; // Google Place object
  onCategoryFilter: (category: string) => void;
}

const CATEGORIES = [
  { value: "all", label: "All" },
  { value: "restaurant", label: "Restaurant" },
  { value: "cafe", label: "Cafe" },
  { value: "attraction", label: "Attraction" },
  { value: "shopping", label: "Shopping" },
  { value: "entertainment", label: "Entertainment" },
];

export function LocationSearch({
  onSearch,
  onPlaceSelect,
  onCategoryFilter,
}: LocationSearchProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const inputRef = useRef<HTMLInputElement>(null);
  const autocompleteRef = useRef<any>(null);

  useEffect(() => {
    // Initialize Google Places Autocomplete
    const initAutocomplete = async () => {
      if (!inputRef.current || !window.google) {
        // Wait for Google Maps to load
        const checkGoogle = setInterval(() => {
          if (window.google && inputRef.current) {
            clearInterval(checkGoogle);
            setupAutocomplete();
          }
        }, 100);
        return () => clearInterval(checkGoogle);
      }
      setupAutocomplete();
    };

    const setupAutocomplete = async () => {
      try {
        const { Autocomplete } = (await window.google.maps.importLibrary(
          "places"
        )) as any;

        if (!inputRef.current || autocompleteRef.current) return;

        // Create autocomplete instance
        autocompleteRef.current = new Autocomplete(inputRef.current, {
          types: ["establishment"],
          componentRestrictions: { country: "kr" }, // Restrict to South Korea
          fields: [
            "place_id",
            "name",
            "formatted_address",
            "geometry",
            "types",
          ],
        });

        // Listen for place selection
        autocompleteRef.current.addListener("place_changed", () => {
          const place = autocompleteRef.current.getPlace();

          if (place && place.name) {
            setSearchQuery(place.name);
            // Pass full place object for Places results
            // Don't call onSearch here - handlePlaceSelect will handle everything
            if (onPlaceSelect) {
              onPlaceSelect(place);
            }
          }
        });
      } catch (error) {
        console.error("Error setting up Places Autocomplete:", error);
      }
    };

    initAutocomplete();

    // Cleanup
    return () => {
      if (autocompleteRef.current) {
        window.google?.maps?.event?.clearInstanceListeners(
          autocompleteRef.current
        );
      }
    };
  }, [onSearch]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    onSearch(searchQuery);
  };

  const handleCategoryChange = (category: string) => {
    setSelectedCategory(category);
    onCategoryFilter(category);
  };

  return (
    <div className="space-y-4">
      <form onSubmit={handleSearch} className="flex gap-2">
        <Input
          ref={inputRef}
          placeholder="Search locations in Seoul..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="flex-1"
        />
        <Button type="submit" size="icon" className="shrink-0">
          <Search className="w-4 h-4" />
        </Button>
      </form>

      <div className="flex flex-wrap gap-2">
        <Filter className="w-4 h-4 text-muted-foreground self-center" />
        {CATEGORIES.map((cat) => (
          <Button
            key={cat.value}
            variant={selectedCategory === cat.value ? "default" : "outline"}
            size="sm"
            onClick={() => handleCategoryChange(cat.value)}
            className="text-xs"
          >
            {cat.label}
          </Button>
        ))}
      </div>
    </div>
  );
}
