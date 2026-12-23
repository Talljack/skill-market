import { NextResponse } from "next/server";
import { z } from "zod";
import { checkRateLimit } from "@/lib/rate-limit";
import { SKILL_SLUG_REGEX } from "@/lib/skills/parser";
import { getSkillBySlug, recordSkillEngagement } from "@/lib/skills/registry";

export const runtime = "nodejs";

const trackSchema = z.object({
  action: z.enum(["copy", "upvote"]),
});

export async function POST(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!SKILL_SLUG_REGEX.test(slug)) {
    return NextResponse.json({ error: "Invalid skill slug" }, { status: 400 });
  }

  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "local";

  const rate = checkRateLimit(`skills:track:${ip}`, 30, 60_000);
  if (!rate.ok) {
    return NextResponse.json({ error: "Rate limit exceeded" }, { status: 429 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = trackSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  }

  const skill = await getSkillBySlug(slug);
  if (!skill) {
    return NextResponse.json({ error: "Skill not found" }, { status: 404 });
  }

  const counter = recordSkillEngagement(slug, parsed.data.action);
  const updated = await getSkillBySlug(slug);

  return NextResponse.json({
    ok: true,
    slug,
    installCopies: counter.installCopies,
    upvotes: counter.upvotes,
    hotScore: updated?.hotScore ?? skill.hotScore,
  });
}
