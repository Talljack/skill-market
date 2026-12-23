import { NextResponse } from "next/server";
import { z } from "zod";
import { grantUserCredits } from "@/lib/credits/ledger";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { getAuthenticatedUser } from "@/lib/supabase/server";

function getAdminEmails(): string[] {
  return (process.env.ADMIN_EMAILS || "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

async function assertAdminAccess(): Promise<{
  ok: boolean;
  demoMode: boolean;
  email?: string;
}> {
  if (!isSupabaseConfigured()) {
    return { ok: true, demoMode: true, email: "founder@shipzero.dev" };
  }

  const user = await getAuthenticatedUser();
  if (!user?.email) {
    return { ok: false, demoMode: false };
  }

  const allowlist = getAdminEmails();
  if (allowlist.includes(user.email.toLowerCase())) {
    return { ok: true, demoMode: false, email: user.email };
  }

  const admin = createAdminSupabaseClient();
  if (admin) {
    const { data: profile } = await admin
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .maybeSingle();
    if (profile?.role === "admin") {
      return { ok: true, demoMode: false, email: user.email };
    }
  }

  return { ok: false, demoMode: false };
}

export async function GET() {
  const access = await assertAdminAccess();
  if (!access.ok) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const admin = createAdminSupabaseClient();
  if (access.demoMode || !admin) {
    return NextResponse.json({
      mode: "demo",
      adminEmail: access.email,
      stats: {
        totalUsers: 1,
        paidUsers: 1,
        totalRevenueCents: 5900,
        totalGenerations: 3,
      },
      recentUsers: [
        {
          id: "demo-user",
          email: "founder@shipzero.dev",
          plan: "pro",
          creditBalance: 50,
          createdAt: new Date().toISOString(),
        },
      ],
      subscriptions: [
        {
          id: "demo-user",
          email: "founder@shipzero.dev",
          plan: "pro",
          status: "active",
          stripeSubscriptionId: "sub_demo_yearly",
          updatedAt: new Date().toISOString(),
        },
      ],
      recentOrders: [
        {
          id: "ord-demo-01",
          sku: "yearly",
          amountCents: 5900,
          status: "paid",
          createdAt: new Date().toISOString(),
        },
      ],
      newsletterSubscribers: [
        {
          id: "nl-demo-01",
          email: "founder@shipzero.dev",
          locale: "zh",
          source: "homepage",
          createdAt: new Date().toISOString(),
        },
      ],
    });
  }

  const [
    { count: totalUsers },
    { count: paidUsers },
    { count: totalGenerations },
    { data: paidOrders },
    { data: recentUsers },
    { data: subscriptions },
    { data: recentOrders },
    { data: newsletterSubscribers },
  ] = await Promise.all([
    admin.from("profiles").select("*", { count: "exact", head: true }),
    admin
      .from("profiles")
      .select("*", { count: "exact", head: true })
      .in("plan", ["pro", "lifetime"]),
    admin.from("ai_generations").select("*", { count: "exact", head: true }),
    admin.from("orders").select("amount_cents").eq("status", "paid"),
    admin
      .from("profiles")
      .select("id, email, plan, credit_balance, created_at")
      .order("created_at", { ascending: false })
      .limit(15),
    admin
      .from("profiles")
      .select("id, email, plan, subscription_status, stripe_subscription_id, updated_at")
      .in("plan", ["pro", "lifetime"])
      .order("updated_at", { ascending: false })
      .limit(20),
    admin
      .from("orders")
      .select("id, sku, amount_cents, status, created_at")
      .order("created_at", { ascending: false })
      .limit(15),
    admin
      .from("newsletter_subscribers")
      .select("id, email, locale, source, created_at")
      .order("created_at", { ascending: false })
      .limit(20),
  ]);

  const totalRevenueCents = (paidOrders ?? []).reduce(
    (sum, row) => sum + (row.amount_cents ?? 0),
    0,
  );

  return NextResponse.json({
    mode: "live",
    adminEmail: access.email,
    stats: {
      totalUsers: totalUsers ?? 0,
      paidUsers: paidUsers ?? 0,
      totalRevenueCents,
      totalGenerations: totalGenerations ?? 0,
    },
    recentUsers: (recentUsers ?? []).map((u) => ({
      id: u.id,
      email: u.email,
      plan: u.plan,
      creditBalance: u.credit_balance,
      createdAt: u.created_at,
    })),
    subscriptions: (subscriptions ?? []).map((s) => ({
      id: s.id,
      email: s.email,
      plan: s.plan,
      status: s.plan === "lifetime" ? "lifetime" : s.subscription_status || "active",
      stripeSubscriptionId: s.stripe_subscription_id,
      updatedAt: s.updated_at,
    })),
    recentOrders: (recentOrders ?? []).map((o) => ({
      id: o.id,
      sku: o.sku,
      amountCents: o.amount_cents,
      status: o.status,
      createdAt: o.created_at,
    })),
    newsletterSubscribers: (newsletterSubscribers ?? []).map((n) => ({
      id: n.id,
      email: n.email,
      locale: n.locale,
      source: n.source,
      createdAt: n.created_at,
    })),
  });
}

const grantSchema = z.object({
  userId: z.string().min(1),
  amount: z.number().int().min(1).max(100000),
  reason: z.string().min(1).max(80).default("admin_grant"),
});

export async function POST(request: Request) {
  const access = await assertAdminAccess();
  if (!access.ok) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = grantSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid grant payload." }, { status: 400 });
  }

  const newBalance = await grantUserCredits(
    parsed.data.userId,
    parsed.data.amount,
    parsed.data.reason,
    access.email,
  );

  return NextResponse.json({ ok: true, newBalance });
}
