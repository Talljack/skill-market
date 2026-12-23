import { NextResponse } from "next/server";
import { getSkillBySlug } from "@/lib/skills/registry";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request, context: { params: Promise<{ slug: string }> }) {
  const { slug } = await context.params;
  const { searchParams } = new URL(request.url);
  const refresh = searchParams.get("refresh") === "1";

  const skill = await getSkillBySlug(slug, refresh);
  if (!skill) {
    return NextResponse.json({ error: "Skill not found" }, { status: 404 });
  }

  return NextResponse.json({ skill }, { status: 200 });
}
