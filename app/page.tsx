"use client"

import { useState, useEffect } from "react"
import { createClient } from "@/lib/supabase/client"
import { GoogleMap } from "@/components/map/google-map"
import { LocationSearch } from "@/components/map/location-search"
import { LocationDetail } from "@/components/map/location-detail"
import { AIChat } from "@/components/chat/ai-chat"
import { RecommendationsPanel } from "@/components/chat/recommendations-panel"
import { UserMenu } from "@/components/auth/user-menu"
import { Button } from "@/components/ui/button"
import { useToast } from "@/hooks/use-toast"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import Link from "next/link"

interface Location {
  id: string
  name: string
  description?: string
  category: string
  address: string
  latitude: number
  longitude: number
  phone_number?: string
  website?: string
  image_url?: string
  average_rating: number
  rating_count: number
  is_premium: boolean
}

export default function HomePage() {
  const [locations, setLocations] = useState<Location[]>([])
  const [selectedLocation, setSelectedLocation] = useState<Location | null>(null)
  const [favorites, setFavorites] = useState<Set<string>>(new Set())
  const [isLoadingLocations, setIsLoadingLocations] = useState(true)
  const [isLoadingFavorite, setIsLoadingFavorite] = useState(false)
  const [currentUser, setCurrentUser] = useState<any>(null)
  const [userProfile, setUserProfile] = useState<any>(null)
  const [searchFilter, setSearchFilter] = useState("")
  const [categoryFilter, setCategoryFilter] = useState("all")
  const { toast } = useToast()

  const supabase = createClient()

  useEffect(() => {
    const loadInitialData = async () => {
      try {
        const {
          data: { user },
        } = await supabase.auth.getUser()
        setCurrentUser(user)

        // Load user profile if logged in
        if (user) {
          const { data: profile } = await supabase.from("profiles").select("*").eq("id", user.id).single()
          setUserProfile(profile)
        }

        const { data, error } = await supabase.from("locations").select("*")

        if (error) throw error
        setLocations(data || [])

        if (user) {
          const { data: favoriteData, error: favError } = await supabase
            .from("favorites")
            .select("location_id")
            .eq("user_id", user.id)

          if (favError) throw favError
          setFavorites(new Set(favoriteData?.map((f) => f.location_id) || []))
        }
      } catch (error) {
        console.error("Error loading data:", error)
        toast({
          title: "Error",
          description: "Failed to load locations",
          variant: "destructive",
        })
      } finally {
        setIsLoadingLocations(false)
      }
    }

    loadInitialData()
  }, [])

  const filteredLocations = locations.filter((loc) => {
    const matchesSearch =
      loc.name.toLowerCase().includes(searchFilter.toLowerCase()) ||
      loc.description?.toLowerCase().includes(searchFilter.toLowerCase())
    const matchesCategory = categoryFilter === "all" || loc.category === categoryFilter
    return matchesSearch && matchesCategory
  })

  const handleSearch = (query: string) => {
    setSearchFilter(query)
  }

  const handleCategoryFilter = (category: string) => {
    setCategoryFilter(category)
  }

  const handleAddFavorite = async (location: Location) => {
    if (!currentUser) {
      toast({
        title: "Please sign in",
        description: "You need to be logged in to save favorites",
      })
      return
    }

    setIsLoadingFavorite(true)
    try {
      const { error } = await supabase.from("favorites").insert({
        user_id: currentUser.id,
        location_id: location.id,
      })

      if (error) throw error

      setFavorites((prev) => new Set(prev).add(location.id))
      toast({
        title: "Added to favorites",
        description: `${location.name} saved to your favorites`,
      })
    } catch (error) {
      console.error("Error adding favorite:", error)
      toast({
        title: "Error",
        description: "Failed to add favorite",
        variant: "destructive",
      })
    } finally {
      setIsLoadingFavorite(false)
    }
  }

  const handleRemoveFavorite = async (location: Location) => {
    if (!currentUser) return

    setIsLoadingFavorite(true)
    try {
      const { error } = await supabase
        .from("favorites")
        .delete()
        .eq("user_id", currentUser.id)
        .eq("location_id", location.id)

      if (error) throw error

      setFavorites((prev) => {
        const newFavs = new Set(prev)
        newFavs.delete(location.id)
        return newFavs
      })
      toast({
        title: "Removed from favorites",
        description: `${location.name} removed from your favorites`,
      })
    } catch (error) {
      console.error("Error removing favorite:", error)
      toast({
        title: "Error",
        description: "Failed to remove favorite",
        variant: "destructive",
      })
    } finally {
      setIsLoadingFavorite(false)
    }
  }

  return (
    <main className="h-screen flex flex-col md:flex-row bg-background">
      {/* Sidebar with Tabs */}
      <aside className="w-full md:w-96 bg-card border-r border-border flex flex-col overflow-hidden">
        <div className="p-4 border-b border-border flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">Seoul Explorer</h1>
            <p className="text-sm text-muted-foreground">Explore & discover Seoul</p>
          </div>
          {currentUser ? (
            <UserMenu user={currentUser} userName={userProfile?.display_name} />
          ) : (
            <Button asChild size="sm">
              <Link href="/auth/login">Sign in</Link>
            </Button>
          )}
        </div>

        <Tabs defaultValue="locations" className="flex-1 flex flex-col overflow-hidden">
          <TabsList className="w-full rounded-none border-b border-border">
            <TabsTrigger value="locations" className="flex-1">
              Map
            </TabsTrigger>
            <TabsTrigger value="chat" className="flex-1">
              AI Chat
            </TabsTrigger>
            <TabsTrigger value="recommendations" className="flex-1">
              Tips
            </TabsTrigger>
          </TabsList>

          <TabsContent value="locations" className="flex-1 overflow-hidden p-0 m-0">
            <div className="h-full flex flex-col">
              <div className="p-4 border-b border-border">
                <LocationSearch onSearch={handleSearch} onCategoryFilter={handleCategoryFilter} />
              </div>

              <div className="flex-1 overflow-y-auto p-4">
                <LocationDetail
                  location={selectedLocation}
                  isFavorite={selectedLocation ? favorites.has(selectedLocation.id) : false}
                  onAddFavorite={() => selectedLocation && handleAddFavorite(selectedLocation)}
                  onRemoveFavorite={() => selectedLocation && handleRemoveFavorite(selectedLocation)}
                  isLoadingFavorite={isLoadingFavorite}
                />
              </div>
            </div>
          </TabsContent>

          <TabsContent value="chat" className="flex-1 overflow-hidden p-0 m-0">
            <AIChat userId={currentUser?.id} />
          </TabsContent>

          <TabsContent value="recommendations" className="flex-1 overflow-hidden p-0 m-0">
            <RecommendationsPanel />
          </TabsContent>
        </Tabs>
      </aside>

      {/* Map */}
      <section className="flex-1 min-h-0">
        {isLoadingLocations ? (
          <div className="w-full h-full flex items-center justify-center bg-muted">
            <p className="text-muted-foreground">Loading map and locations...</p>
          </div>
        ) : (
          <GoogleMap locations={filteredLocations} onLocationSelect={setSelectedLocation} />
        )}
      </section>
    </main>
  )
}
