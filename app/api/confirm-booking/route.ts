import { createClient } from "@/lib/supabase/server"
import Stripe from "stripe"

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!)

export async function POST(req: Request) {
  const { sessionId } = await req.json()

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
    // Get session from Stripe
    const session = await stripe.checkout.sessions.retrieve(sessionId)

    if (session.payment_status !== "paid") {
      return Response.json({ error: "Payment not completed" }, { status: 400 })
    }

    // Update booking status
    const bookingId = session.metadata?.bookingId
    if (!bookingId) {
      return Response.json({ error: "Booking ID not found" }, { status: 400 })
    }

    const { error } = await supabase
      .from("bookings")
      .update({
        status: "confirmed",
        stripe_payment_id: session.payment_intent,
      })
      .eq("id", bookingId)
      .eq("user_id", user.id)

    if (error) throw error

    return Response.json({ success: true, bookingId })
  } catch (error) {
    console.error("[v0] Confirmation error:", error)
    return Response.json({ error: "Failed to confirm booking" }, { status: 500 })
  }
}
