import { NextResponse } from "next/server";
import { getUserLedgerSnapshot } from "@/lib/credits/ledger";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { getAuthenticatedUser } from "@/lib/supabase/server";

export async function GET() {
  const user = await getAuthenticatedUser();
  if (!user) {
    if (!isSupabaseConfigured()) {
      const demo = await getUserLedgerSnapshot("demo-user");
      return NextResponse.json({
        mode: "demo",
        subscription: {
          plan: demo.plan,
          status: "active",
          stripeSubscriptionId: "sub_demo_yearly",
          hasPortal: false,
        },
        ...demo,
      });
    }
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const snapshot = await getUserLedgerSnapshot(user.id);
  const admin = createAdminSupabaseClient();
  let status = snapshot.plan === "lifetime" ? "lifetime" : "inactive";
  let stripeSubscriptionId: string | null = null;
  let hasPortal = false;

  if (admin) {
    const { data: profile } = await admin
      .from("profiles")
      .select("subscription_status, stripe_customer_id, stripe_subscription_id")
      .eq("id", user.id)
      .maybeSingle();
    if (profile) {
      status =
        snapshot.plan === "lifetime" ? "lifetime" : profile.subscription_status || "inactive";
      stripeSubscriptionId = profile.stripe_subscription_id ?? null;
      hasPortal = Boolean(profile.stripe_customer_id);
    }
  }

  return NextResponse.json({
    mode: "live",
    subscription: {
      plan: snapshot.plan,
      status,
      stripeSubscriptionId,
      hasPortal,
    },
    ...snapshot,
  });
}
