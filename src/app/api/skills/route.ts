import { NextResponse } from "next/server";
import { listSkills } from "@/lib/skills/registry";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q") || undefined;
  const category = searchParams.get("category") || undefined;
  const tag = searchParams.get("tag") || undefined;
  const refresh = searchParams.get("refresh") === "1" || searchParams.get("refresh") === "true";

  const result = await listSkills({ q, category, tag, refresh });
  return NextResponse.json(result, {
    status: 200,
    headers: {
      "Cache-Control": refresh ? "no-store" : "public, max-age=300, stale-while-revalidate=3600",
    },
  });
}
