import { NextResponse } from "next/server";
import { siteConfig } from "@/config/site";
import { getUserLedgerSnapshot } from "@/lib/credits/ledger";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { getAuthenticatedUser } from "@/lib/supabase/server";

export async function GET() {
  const user = await getAuthenticatedUser();
  if (!user) {
    if (!isSupabaseConfigured()) {
      const demo = await getUserLedgerSnapshot("demo-user");
      const payload = {
        exportedAt: new Date().toISOString(),
        mode: "demo",
        profile: {
          email: siteConfig.brand.supportEmail,
          plan: demo.plan,
          creditBalance: demo.balance,
        },
        creditLedger: demo.ledger,
        orders: [],
        aiGenerations: [],
      };
      return new NextResponse(JSON.stringify(payload, null, 2), {
        status: 200,
        headers: {
          "Content-Type": "application/json; charset=utf-8",
          "Content-Disposition": `attachment; filename="${siteConfig.brand.slug}-export.json"`,
        },
      });
    }
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const admin = createAdminSupabaseClient();
  if (!admin) {
    return NextResponse.json(
      { error: "Export requires Supabase Admin configuration." },
      { status: 503 },
    );
  }

  const [{ data: profile }, { data: ledger }, { data: orders }, { data: generations }] =
    await Promise.all([
      admin.from("profiles").select("*").eq("id", user.id).maybeSingle(),
      admin
        .from("credit_ledger")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false }),
      admin
        .from("orders")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false }),
      admin
        .from("ai_generations")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false }),
    ]);

  const payload = {
    exportedAt: new Date().toISOString(),
    mode: "live",
    profile,
    creditLedger: ledger ?? [],
    orders: orders ?? [],
    aiGenerations: generations ?? [],
  };

  return new NextResponse(JSON.stringify(payload, null, 2), {
    status: 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": 'attachment; filename="shipzero-export.json"',
    },
  });
}
