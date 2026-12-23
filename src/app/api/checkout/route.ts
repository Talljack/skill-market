import { NextResponse } from "next/server";
import { z } from "zod";
import { getSku, siteConfig } from "@/config/site";
import { createCreemCheckoutSession, isCreemConfigured } from "@/lib/billing/creem";
import { buildCheckoutLineItem, getStripeClient } from "@/lib/billing/stripe";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { getAuthenticatedUser } from "@/lib/supabase/server";
import { getAppUrl } from "@/lib/utils";

const checkoutSchema = z.object({
  sku: z.string().min(1).max(40),
});

export async function POST(request: Request) {
  if (!siteConfig.billing.enabled) {
    return NextResponse.json({ error: "Billing is disabled." }, { status: 404 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = checkoutSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid SKU." }, { status: 400 });
  }

  const sku = getSku(parsed.data.sku);
  if (!sku) {
    return NextResponse.json({ error: "Unknown SKU." }, { status: 400 });
  }

  // Always enforce 401 for account-bound SKUs
  const user = await getAuthenticatedUser();
  if (!user) {
    return NextResponse.json(
      {
        error: isSupabaseConfigured()
          ? "Authentication required to start checkout."
          : "Configure Supabase & Stripe keys in .env.local for live Checkout.",
        requiresAuth: true,
        demoMode: !isSupabaseConfigured(),
      },
      { status: 401 },
    );
  }

  const appUrl = getAppUrl();
  const successUrl = `${appUrl}/dashboard?checkout=success&sku=${sku.id}`;

  // Route to Creem MoR when configured as active provider
  if (siteConfig.billing.provider === "creem") {
    if (!isCreemConfigured()) {
      return NextResponse.json(
        {
          error: "Creem is not configured yet. Add CREEM_API_KEY in .env.local.",
          demoMode: true,
        },
        { status: 503 },
      );
    }

    const admin = createAdminSupabaseClient();
    let orderId: string | undefined;
    if (admin) {
      const { data: order } = await admin
        .from("orders")
        .insert({
          user_id: user.id,
          sku: sku.id,
          amount_cents: sku.priceCents,
          currency: sku.currency,
          status: "pending",
        })
        .select("id")
        .single();
      orderId = order?.id;
    }

    const creem = await createCreemCheckoutSession({
      sku,
      orderId,
      userId: user.id,
      email: user.email ?? undefined,
      successUrl,
    });

    if (admin && orderId) {
      await admin.from("orders").update({ stripe_session_id: creem.checkoutId }).eq("id", orderId);
    }

    return NextResponse.json({
      checkoutUrl: creem.checkoutUrl,
      sessionId: creem.checkoutId,
      provider: "creem",
    });
  }

  const stripe = getStripeClient();
  if (!stripe) {
    return NextResponse.json(
      {
        error: "Stripe is not configured yet. Add STRIPE_SECRET_KEY in .env.local.",
        demoMode: true,
      },
      { status: 503 },
    );
  }

  const admin = createAdminSupabaseClient();
  let orderId: string | undefined;
  let stripeCustomerId: string | undefined;

  if (admin) {
    const { data: profile } = await admin
      .from("profiles")
      .select("stripe_customer_id")
      .eq("id", user.id)
      .maybeSingle();
    stripeCustomerId = profile?.stripe_customer_id ?? undefined;

    const { data: order } = await admin
      .from("orders")
      .insert({
        user_id: user.id,
        sku: sku.id,
        amount_cents: sku.priceCents,
        currency: sku.currency,
        status: "pending",
      })
      .select("id")
      .single();
    orderId = order?.id;
  }

  const session = await stripe.checkout.sessions.create({
    mode: sku.mode,
    customer: stripeCustomerId,
    customer_email: stripeCustomerId ? undefined : (user.email ?? undefined),
    line_items: [buildCheckoutLineItem(sku)],
    allow_promotion_codes: siteConfig.billing.allowPromotionCodes,
    success_url: successUrl,
    cancel_url: `${appUrl}/pricing?checkout=canceled`,
    metadata: {
      orderId: orderId ?? "",
      userId: user.id,
      sku: sku.id,
    },
  });

  if (admin && orderId) {
    await admin.from("orders").update({ stripe_session_id: session.id }).eq("id", orderId);
  }

  return NextResponse.json({
    checkoutUrl: session.url,
    sessionId: session.id,
  });
}
