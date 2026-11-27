import { NextResponse } from "next/server";
import { stripe, CREDIT_PLANS } from "@/lib/stripe";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  try {
    const { planId } = await request.json();

    const plan = CREDIT_PLANS.find((p) => p.id === planId);
    if (!plan) {
      return NextResponse.json({ error: "Invalid credit plan selected." }, { status: 400 });
    }

    // Try retrieving user from Supabase
    let userId = "guest_user";
    let userEmail = "creator@example.com";

    try {
      const supabase = await createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        userId = user.id;
        userEmail = user.email || userEmail;
      }
    } catch {
      // Fallback for mock/demo session
    }

    const origin = request.headers.get("origin") || "http://localhost:3000";

    // If Stripe Secret Key is not configured yet, provide a mock checkout redirect that simulates payment success
    if (!process.env.STRIPE_SECRET_KEY || process.env.STRIPE_SECRET_KEY.startsWith("sk_test_placeholder")) {
      const mockSuccessUrl = `${origin}/dashboard?payment=success&added_credits=${plan.credits}&plan=${encodeURIComponent(plan.name)}`;
      return NextResponse.json({ url: mockSuccessUrl, demo: true });
    }

    // Create real Stripe checkout session
    const session = await stripe.checkout.sessions.create({
      line_items: [
        {
          price_data: {
            currency: "usd",
            product_data: {
              name: `OpusClone: ${plan.name} (${plan.credits} Credits)`,
              description: `Instant recharge of ${plan.credits} video processing credits for 9:16 viral shorts.`,
            },
            unit_amount: plan.price * 100, // in cents
          },
          quantity: 1,
        },
      ],
      mode: "payment",
      success_url: `${origin}/dashboard?payment=success&session_id={CHECKOUT_SESSION_ID}&added_credits=${plan.credits}`,
      cancel_url: `${origin}/dashboard?payment=cancelled`,
      customer_email: userEmail,
      metadata: {
        userId,
        credits: plan.credits.toString(),
        planId: plan.id,
      },
    });

    return NextResponse.json({ url: session.url });
  } catch (err: any) {
    console.error("Stripe checkout error:", err);
    return NextResponse.json(
      { error: err.message || "Failed to initiate Stripe checkout." },
      { status: 500 }
    );
  }
}
