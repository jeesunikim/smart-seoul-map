"use client"

import { useState, useEffect } from "react"
import { createClient } from "@/lib/supabase/client"
import { redirect } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ArrowLeft, MapPin, CreditCard, Heart } from "lucide-react"
import Link from "next/link"

interface DashboardStats {
  totalBookings: number
  totalFavorites: number
  confirmedBookings: number
  totalSpent: number
}

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats>({
    totalBookings: 0,
    totalFavorites: 0,
    confirmedBookings: 0,
    totalSpent: 0,
  })
  const [recentBookings, setRecentBookings] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [user, setUser] = useState<any>(null)
  const supabase = createClient()

  useEffect(() => {
    const loadDashboardData = async () => {
      try {
        const {
          data: { user },
        } = await supabase.auth.getUser()

        if (!user) {
          redirect("/auth/login")
        }

        setUser(user)

        // Load bookings
        const { data: bookings, error: bookingsError } = await supabase
          .from("bookings")
          .select("*, locations(name)")
          .eq("user_id", user.id)
          .order("booking_date", { ascending: false })
          .limit(5)

        if (bookingsError) throw bookingsError

        // Load favorites
        const { data: favorites, error: favError } = await supabase
          .from("favorites")
          .select("location_id")
          .eq("user_id", user.id)

        if (favError) throw favError

        // Calculate stats
        const confirmedCount = bookings?.filter((b) => b.status === "confirmed").length || 0
        const totalCost = bookings?.reduce((sum, b) => sum + (b.amount_paid || 0), 0) || 0

        setStats({
          totalBookings: bookings?.length || 0,
          totalFavorites: favorites?.length || 0,
          confirmedBookings: confirmedCount,
          totalSpent: totalCost,
        })

        setRecentBookings(bookings || [])
      } catch (error) {
        console.error("Error loading dashboard data:", error)
      } finally {
        setIsLoading(false)
      }
    }

    loadDashboardData()
  }, [])

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <p className="text-muted-foreground">Loading dashboard...</p>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background p-4 md:p-8">
      <div className="max-w-6xl mx-auto">
        <div className="flex items-center gap-4 mb-8">
          <Link href="/">
            <Button variant="outline" size="icon">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <div>
            <h1 className="text-3xl font-bold">My Dashboard</h1>
            <p className="text-muted-foreground">Welcome back, {user?.email}</p>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid gap-4 md:grid-cols-4 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Bookings</CardTitle>
              <CreditCard className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.totalBookings}</div>
              <p className="text-xs text-muted-foreground">{stats.confirmedBookings} confirmed</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Favorites</CardTitle>
              <Heart className="h-4 w-4 text-destructive" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.totalFavorites}</div>
              <p className="text-xs text-muted-foreground">Saved locations</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Spent</CardTitle>
              <CreditCard className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">${stats.totalSpent}</div>
              <p className="text-xs text-muted-foreground">On booking fees</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Quick Access</CardTitle>
              <MapPin className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <Button asChild size="sm" variant="outline" className="w-full bg-transparent">
                <Link href="/">Explore Map</Link>
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* Recent Bookings */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Recent Bookings</CardTitle>
              <Button asChild variant="outline" size="sm">
                <Link href="/protected/bookings">View All</Link>
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {recentBookings.length === 0 ? (
              <div className="text-center py-8">
                <p className="text-muted-foreground">No bookings yet</p>
                <Button asChild className="mt-4">
                  <Link href="/">Explore and Book</Link>
                </Button>
              </div>
            ) : (
              <div className="space-y-4">
                {recentBookings.map((booking) => (
                  <div
                    key={booking.id}
                    className="flex items-center justify-between p-4 border border-border rounded-lg hover:bg-muted/50 transition-colors"
                  >
                    <div className="flex-1">
                      <p className="font-medium">{booking.locations.name}</p>
                      <p className="text-sm text-muted-foreground">
                        {new Date(booking.booking_date).toLocaleDateString()} at{" "}
                        {new Date(booking.booking_date).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant={booking.status === "confirmed" ? "default" : "outline"}>{booking.status}</Badge>
                      <span className="text-sm font-semibold">${booking.amount_paid}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Navigation Links */}
        <div className="grid gap-4 md:grid-cols-3 mt-8">
          <Button asChild variant="outline" size="lg">
            <Link href="/protected/profile">Profile Settings</Link>
          </Button>
          <Button asChild variant="outline" size="lg">
            <Link href="/protected/favorites">Saved Favorites</Link>
          </Button>
          <Button asChild variant="outline" size="lg">
            <Link href="/">Explore Seoul</Link>
          </Button>
        </div>
      </div>
    </div>
  )
}
