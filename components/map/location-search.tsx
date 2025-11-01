"use client"

import type React from "react"
import { useState } from "react"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Search, Filter } from "lucide-react"

interface LocationSearchProps {
  onSearch: (query: string) => void
  onCategoryFilter: (category: string) => void
}

const CATEGORIES = [
  { value: "all", label: "All" },
  { value: "restaurant", label: "Restaurant" },
  { value: "cafe", label: "Cafe" },
  { value: "attraction", label: "Attraction" },
  { value: "shopping", label: "Shopping" },
  { value: "entertainment", label: "Entertainment" },
]

export function LocationSearch({ onSearch, onCategoryFilter }: LocationSearchProps) {
  const [searchQuery, setSearchQuery] = useState("")
  const [selectedCategory, setSelectedCategory] = useState("all")

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    onSearch(searchQuery)
  }

  const handleCategoryChange = (category: string) => {
    setSelectedCategory(category)
    onCategoryFilter(category)
  }

  return (
    <div className="space-y-4">
      <form onSubmit={handleSearch} className="flex gap-2">
        <Input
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
  )
}
