"use client"

import { useState, useEffect } from "react"
import { createClient } from "@/lib/supabase/client"
import { BookingModal } from "@/components/booking/booking-modal"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { useParams } from "next/navigation"
import { ArrowLeft, Calendar, MapPin } from "lucide-react"
import Link from "next/link"

interface Location {
  id: string
  name: string
  description?: string
  address: string
  category: string
  phone_number?: string
}

export default function BookingPage() {
  const [location, setLocation] = useState<Location | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [showBookingModal, setShowBookingModal] = useState(false)
  const [currentUser, setCurrentUser] = useState<any>(null)
  const params = useParams()
  const supabase = createClient()

  useEffect(() => {
    const loadData = async () => {
      try {
        const {
          data: { user },
        } = await supabase.auth.getUser()
        setCurrentUser(user)

        const { data, error } = await supabase.from("locations").select("*").eq("id", params.locationId).single()

        if (error) throw error
        setLocation(data)
      } catch (error) {
        console.error("Error loading location:", error)
      } finally {
        setIsLoading(false)
      }
    }

    loadData()
  }, [params.locationId])

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <p className="text-muted-foreground">Loading...</p>
      </div>
    )
  }

  if (!location) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-muted-foreground mb-4">Location not found</p>
            <Button asChild>
              <Link href="/">Back to Map</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background p-4 md:p-8">
      <div className="max-w-2xl mx-auto">
        <div className="flex items-center gap-4 mb-8">
          <Link href="/">
            <Button variant="outline" size="icon">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <div>
            <h1 className="text-3xl font-bold">{location.name}</h1>
            <p className="text-muted-foreground">{location.category}</p>
          </div>
        </div>

        <div className="grid gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Booking Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-start gap-3">
                <MapPin className="w-5 h-5 text-primary mt-0.5 shrink-0" />
                <div>
                  <p className="font-medium">Address</p>
                  <p className="text-sm text-muted-foreground">{location.address}</p>
                </div>
              </div>

              {location.description && (
                <div>
                  <p className="font-medium mb-2">About</p>
                  <p className="text-sm text-muted-foreground">{location.description}</p>
                </div>
              )}

              {location.phone_number && (
                <div>
                  <p className="font-medium mb-2">Contact</p>
                  <a href={`tel:${location.phone_number}`} className="text-sm text-primary hover:underline">
                    {location.phone_number}
                  </a>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calendar className="w-5 h-5" />
                Make a Reservation
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-muted-foreground">
                Book your table at {location.name}. A $50 booking fee applies.
              </p>

              <div className="bg-blue-50 dark:bg-blue-950/20 p-3 rounded-lg border border-blue-200 dark:border-blue-800">
                <p className="text-sm">
                  <span className="font-semibold">Booking Fee: </span>
                  <span>$50 (refundable with cancellation)</span>
                </p>
              </div>

              {!currentUser ? (
                <div className="bg-amber-50 dark:bg-amber-950/20 p-3 rounded-lg border border-amber-200 dark:border-amber-800">
                  <p className="text-sm mb-3">You need to sign in to make a booking</p>
                  <Button asChild className="w-full">
                    <Link href="/auth/login">Sign in to Book</Link>
                  </Button>
                </div>
              ) : (
                <Button onClick={() => setShowBookingModal(true)} className="w-full" size="lg">
                  <Calendar className="mr-2 h-4 w-4" />
                  Book Now
                </Button>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <BookingModal
        open={showBookingModal}
        onOpenChange={setShowBookingModal}
        location={location}
        userId={currentUser?.id}
      />
    </div>
  )
}
