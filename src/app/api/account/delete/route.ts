import { NextResponse } from "next/server";
import { cancelAllCustomerSubscriptions } from "@/lib/billing/stripe";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { getAuthenticatedUser } from "@/lib/supabase/server";

export async function POST() {
  const user = await getAuthenticatedUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const admin = createAdminSupabaseClient();
  if (!admin) {
    return NextResponse.json(
      { error: "Account deletion requires Supabase Admin configuration." },
      { status: 503 },
    );
  }

  const { data: profile } = await admin
    .from("profiles")
    .select("stripe_customer_id")
    .eq("id", user.id)
    .maybeSingle();

  // Safety first: cancel all active/trialing/past_due Stripe subscriptions before deleting rows
  let canceledSubscriptions = 0;
  if (profile?.stripe_customer_id) {
    canceledSubscriptions = await cancelAllCustomerSubscriptions(profile.stripe_customer_id);
  }

  await admin.from("profiles").delete().eq("id", user.id);
  await admin.auth.admin.deleteUser(user.id);

  return NextResponse.json({
    deleted: true,
    canceledSubscriptions,
  });
}
