import { NextResponse } from "next/server";
import { z } from "zod";
import { extractAdminTokenFromRequest, verifyAdminToken } from "@/lib/skills/candidates";
import { deletePublishedSkill, updatePublishedSkillMeta } from "@/lib/skills/directory-sync";
import { SKILL_CATEGORIES } from "@/lib/skills/parser";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const patchSchema = z.object({
  summaryZh: z.string().trim().min(6).max(200).optional(),
  category: z.enum(SKILL_CATEGORIES).optional(),
});

export async function PATCH(request: Request, context: { params: Promise<{ slug: string }> }) {
  const token = extractAdminTokenFromRequest(request);
  if (!verifyAdminToken(token)) {
    return NextResponse.json(
      { error: "Unauthorized: valid SKILL_MARKET_ADMIN_TOKEN is required." },
      { status: 401 },
    );
  }

  const { slug } = await context.params;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid metadata update", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const result = await updatePublishedSkillMeta({
    slug,
    summaryZh: parsed.data.summaryZh,
    category: parsed.data.category,
  });

  if (!result.ok) {
    return NextResponse.json({ error: result.error || "Update failed" }, { status: 400 });
  }

  return NextResponse.json(result, { status: 200 });
}

export async function DELETE(request: Request, context: { params: Promise<{ slug: string }> }) {
  const token = extractAdminTokenFromRequest(request);
  if (!verifyAdminToken(token)) {
    return NextResponse.json(
      { error: "Unauthorized: valid SKILL_MARKET_ADMIN_TOKEN is required." },
      { status: 401 },
    );
  }

  const { slug } = await context.params;
  const result = await deletePublishedSkill({
    slug,
    commitMessage: `chore(admin): delete published skill ${slug}`,
  });

  if (!result.ok) {
    return NextResponse.json({ error: result.error || "Delete failed" }, { status: 400 });
  }

  return NextResponse.json(result, { status: 200 });
}
