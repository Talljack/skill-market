import { NextResponse } from "next/server";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { getAuthenticatedUser } from "@/lib/supabase/server";

export async function GET() {
  const user = await getAuthenticatedUser();
  if (!user) {
    if (!isSupabaseConfigured()) {
      return NextResponse.json({ mode: "demo", generations: [] });
    }
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const admin = createAdminSupabaseClient();
  if (!admin) {
    return NextResponse.json({ mode: "demo", generations: [] });
  }

  const { data } = await admin
    .from("ai_generations")
    .select("id, preset_id, provider, model, prompt, output, credits_used, created_at")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(20);

  return NextResponse.json({
    mode: "live",
    generations: (data ?? []).map((row) => ({
      id: row.id,
      presetId: row.preset_id,
      provider: row.provider,
      model: row.model,
      prompt: row.prompt,
      output: row.output,
      creditsUsed: row.credits_used,
      createdAt: row.created_at,
    })),
  });
}

export async function DELETE(request: Request) {
  const user = await getAuthenticatedUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Missing generation id." }, { status: 400 });
  }

  const admin = createAdminSupabaseClient();
  if (!admin) {
    return NextResponse.json({ deleted: true });
  }

  await admin.from("ai_generations").delete().eq("id", id).eq("user_id", user.id);

  return NextResponse.json({ deleted: true });
}
