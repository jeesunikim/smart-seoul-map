"use client"

import type React from "react"
import { useState } from "react"
import { loadStripe } from "@stripe/js"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Loader2, Calendar, Users } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

interface BookingModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  location: {
    id: string
    name: string
  }
  userId?: string
}

export function BookingModal({ open, onOpenChange, location, userId }: BookingModalProps) {
  const [bookingDate, setBookingDate] = useState("")
  const [partySize, setPartySize] = useState("2")
  const [specialRequests, setSpecialRequests] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const { toast } = useToast()

  const handleBooking = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!userId) {
      toast({
        title: "Please sign in",
        description: "You need to be logged in to make a booking",
      })
      return
    }

    if (!bookingDate) {
      toast({
        title: "Please select a date",
        description: "Choose your preferred booking date",
      })
      return
    }

    setIsLoading(true)
    try {
      // Create checkout session
      const response = await fetch("/api/create-checkout-session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          locationId: location.id,
          bookingDate,
          partySize: Number.parseInt(partySize),
          specialRequests,
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || "Failed to create booking")
      }

      // Redirect to Stripe Checkout
      const stripe = await loadStripe(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY)

      if (!stripe) {
        throw new Error("Failed to load Stripe")
      }

      const { error } = await stripe.redirectToCheckout({
        sessionId: data.sessionId,
      })

      if (error) {
        throw error
      }
    } catch (error) {
      console.error("Booking error:", error)
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to create booking",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Book a Reservation</DialogTitle>
          <DialogDescription>{location.name}</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleBooking} className="space-y-4">
          <div className="grid gap-2">
            <Label htmlFor="date" className="flex items-center gap-2">
              <Calendar className="w-4 h-4" />
              Booking Date
            </Label>
            <Input
              id="date"
              type="datetime-local"
              value={bookingDate}
              onChange={(e) => setBookingDate(e.target.value)}
              disabled={isLoading}
              required
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="party-size" className="flex items-center gap-2">
              <Users className="w-4 h-4" />
              Party Size
            </Label>
            <Input
              id="party-size"
              type="number"
              min="1"
              max="20"
              value={partySize}
              onChange={(e) => setPartySize(e.target.value)}
              disabled={isLoading}
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="requests">Special Requests</Label>
            <Textarea
              id="requests"
              placeholder="Any special dietary requirements or preferences..."
              value={specialRequests}
              onChange={(e) => setSpecialRequests(e.target.value)}
              disabled={isLoading}
              className="min-h-24"
            />
          </div>

          <div className="bg-muted p-3 rounded-lg">
            <p className="text-sm text-muted-foreground">
              Booking fee: <span className="font-semibold text-foreground">$50</span>
            </p>
          </div>

          <div className="flex gap-2 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isLoading}
              className="flex-1"
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isLoading} className="flex-1">
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Processing...
                </>
              ) : (
                "Proceed to Payment"
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
