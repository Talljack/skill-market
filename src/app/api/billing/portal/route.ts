import { NextResponse } from "next/server";
import { getStripeClient } from "@/lib/billing/stripe";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { getAuthenticatedUser } from "@/lib/supabase/server";
import { getAppUrl } from "@/lib/utils";

export async function POST() {
  const user = await getAuthenticatedUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const stripe = getStripeClient();
  const admin = createAdminSupabaseClient();
  if (!stripe || !admin) {
    return NextResponse.json(
      { error: "Billing portal is unavailable in Demo Mode." },
      { status: 503 },
    );
  }

  const { data: profile } = await admin
    .from("profiles")
    .select("stripe_customer_id")
    .eq("id", user.id)
    .maybeSingle();

  if (!profile?.stripe_customer_id) {
    return NextResponse.json(
      { error: "No Stripe billing profile found for this account yet." },
      { status: 400 },
    );
  }

  const session = await stripe.billingPortal.sessions.create({
    customer: profile.stripe_customer_id,
    return_url: `${getAppUrl()}/dashboard`,
  });

  return NextResponse.json({ url: session.url });
}
