"use client"

import { useState, useEffect } from "react"
import { createClient } from "@/lib/supabase/client"
import { useSearchParams, redirect } from "next/navigation"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"
import { Calendar, MapPin, Users, CreditCard, ArrowLeft, CheckCircle2, Clock } from "lucide-react"
import Link from "next/link"

interface Booking {
  id: string
  location_id: string
  booking_date: string
  party_size: number
  special_requests?: string
  status: string
  amount_paid: number
  created_at: string
  locations: {
    name: string
    address: string
    category: string
  }
}

export default function BookingsPage() {
  const [bookings, setBookings] = useState<Booking[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [user, setUser] = useState<any>(null)
  const searchParams = useSearchParams()
  const { toast } = useToast()
  const supabase = createClient()

  useEffect(() => {
    const loadBookings = async () => {
      try {
        const {
          data: { user },
        } = await supabase.auth.getUser()

        if (!user) {
          redirect("/auth/login")
        }

        setUser(user)

        // Check if payment was successful
        const sessionId = searchParams.get("session_id")
        if (sessionId) {
          const response = await fetch("/api/confirm-booking", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ sessionId }),
          })

          if (response.ok) {
            toast({
              title: "Booking Confirmed!",
              description: "Your reservation has been confirmed",
            })
          }
        }

        const { data, error } = await supabase
          .from("bookings")
          .select("*, locations(*)")
          .eq("user_id", user.id)
          .order("booking_date", { ascending: false })

        if (error) throw error

        setBookings(data || [])
      } catch (error) {
        console.error("Error loading bookings:", error)
      } finally {
        setIsLoading(false)
      }
    }

    loadBookings()
  }, [searchParams])

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "confirmed":
        return <CheckCircle2 className="w-5 h-5 text-green-500" />
      case "pending":
        return <Clock className="w-5 h-5 text-amber-500" />
      default:
        return null
    }
  }

  const getStatusBadge = (status: string) => {
    const variants: Record<string, any> = {
      confirmed: "bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-200",
      pending: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-200",
      cancelled: "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-200",
    }

    return (
      <Badge className={variants[status] || "bg-gray-100 text-gray-800"}>
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </Badge>
    )
  }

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
            <h1 className="text-3xl font-bold">My Bookings</h1>
            <p className="text-muted-foreground">Manage your reservations</p>
          </div>
        </div>

        {isLoading ? (
          <div className="text-center py-12">
            <p className="text-muted-foreground">Loading bookings...</p>
          </div>
        ) : bookings.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <Calendar className="h-12 w-12 text-muted-foreground mx-auto mb-4 opacity-50" />
              <p className="text-muted-foreground mb-4">You haven't made any bookings yet</p>
              <Button asChild>
                <Link href="/">Explore and Book</Link>
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4">
            {bookings.map((booking) => (
              <Card key={booking.id} className="overflow-hidden hover:shadow-lg transition-shadow">
                <CardContent className="p-6">
                  <div className="flex items-start justify-between gap-4 mb-4">
                    <div className="flex-1">
                      <h3 className="text-lg font-semibold flex items-center gap-2">
                        {booking.locations.name}
                        {getStatusIcon(booking.status)}
                      </h3>
                      <p className="text-sm text-muted-foreground">{booking.locations.category}</p>
                    </div>
                    {getStatusBadge(booking.status)}
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 py-4 border-y border-border">
                    <div className="flex items-center gap-2">
                      <Calendar className="w-4 h-4 text-muted-foreground" />
                      <div className="text-sm">
                        <p className="text-xs text-muted-foreground">Date</p>
                        <p className="font-medium">{new Date(booking.booking_date).toLocaleDateString()}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <Clock className="w-4 h-4 text-muted-foreground" />
                      <div className="text-sm">
                        <p className="text-xs text-muted-foreground">Time</p>
                        <p className="font-medium">
                          {new Date(booking.booking_date).toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <Users className="w-4 h-4 text-muted-foreground" />
                      <div className="text-sm">
                        <p className="text-xs text-muted-foreground">Party Size</p>
                        <p className="font-medium">{booking.party_size} people</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <CreditCard className="w-4 h-4 text-muted-foreground" />
                      <div className="text-sm">
                        <p className="text-xs text-muted-foreground">Fee Paid</p>
                        <p className="font-medium">${booking.amount_paid}</p>
                      </div>
                    </div>
                  </div>

                  {booking.special_requests && (
                    <div className="mt-4 p-3 bg-muted rounded">
                      <p className="text-xs text-muted-foreground mb-1">Special Requests</p>
                      <p className="text-sm">{booking.special_requests}</p>
                    </div>
                  )}

                  <div className="flex items-center gap-2 text-sm text-muted-foreground mt-4">
                    <MapPin className="w-4 h-4" />
                    {booking.locations.address}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
