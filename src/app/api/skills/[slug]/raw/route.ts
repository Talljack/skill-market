import { NextResponse } from "next/server";
import { getSkillBySlug } from "@/lib/skills/registry";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(_request: Request, context: { params: Promise<{ slug: string }> }) {
  const { slug } = await context.params;
  const skill = await getSkillBySlug(slug);
  if (!skill) {
    return new NextResponse("Skill not found\n", {
      status: 404,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  }

  return new NextResponse(skill.rawMarkdown, {
    status: 200,
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Content-Disposition": `inline; filename="${skill.slug}-SKILL.md"`,
      "Cache-Control": "public, max-age=60, stale-while-revalidate=300",
    },
  });
}
