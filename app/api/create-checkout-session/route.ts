import { createClient } from "@/lib/supabase/server"
import Stripe from "stripe"

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!)

export async function POST(req: Request) {
  const { locationId, bookingDate, partySize, specialRequests } = await req.json()

  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), {
      status: 401,
    })
  }

  try {
    // Get location details
    const { data: location } = await supabase.from("locations").select("*").eq("id", locationId).single()

    if (!location) {
      return new Response(JSON.stringify({ error: "Location not found" }), {
        status: 404,
      })
    }

    // Create booking record (pending payment)
    const { data: booking, error: bookingError } = await supabase
      .from("bookings")
      .insert({
        user_id: user.id,
        location_id: locationId,
        booking_date: bookingDate,
        party_size: partySize,
        special_requests: specialRequests,
        status: "pending",
        amount_paid: 50, // $50 booking fee
      })
      .select()
      .single()

    if (bookingError) throw bookingError

    // Create Stripe checkout session
    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      payment_method_types: ["card"],
      line_items: [
        {
          price_data: {
            currency: "usd",
            product_data: {
              name: `Reservation at ${location.name}`,
              description: `${partySize} people on ${new Date(bookingDate).toLocaleDateString()}`,
            },
            unit_amount: 5000, // $50.00
          },
          quantity: 1,
        },
      ],
      success_url: `${process.env.NEXT_PUBLIC_DEV_SUPABASE_REDIRECT_URL || process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"}/protected/bookings?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${process.env.NEXT_PUBLIC_DEV_SUPABASE_REDIRECT_URL || process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"}/booking/${locationId}`,
      metadata: {
        bookingId: booking.id,
        userId: user.id,
      },
    })

    return Response.json({
      sessionId: session.id,
      clientSecret: session.client_secret,
    })
  } catch (error) {
    console.error("[v0] Checkout error:", error)
    return Response.json({ error: "Failed to create checkout session" }, { status: 500 })
  }
}
