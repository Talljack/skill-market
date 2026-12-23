import { NextResponse } from "next/server";
import { z } from "zod";
import {
  extractAdminTokenFromRequest,
  reviewCandidate,
  verifyAdminToken,
} from "@/lib/skills/candidates";
import { SKILL_CATEGORIES } from "@/lib/skills/parser";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const reviewSchema = z.object({
  action: z.enum(["approve", "reject"]),
  category: z.enum(SKILL_CATEGORIES).optional(),
  slug: z.string().trim().min(2).max(64).optional(),
});

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const token = extractAdminTokenFromRequest(request);
  if (!verifyAdminToken(token)) {
    return NextResponse.json(
      { error: "Unauthorized: valid SKILL_MARKET_ADMIN_TOKEN is required." },
      { status: 401 },
    );
  }

  const { id } = await context.params;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const parsed = reviewSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid review request", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const result = await reviewCandidate({
    id,
    action: parsed.data.action,
    category: parsed.data.category,
    slug: parsed.data.slug,
  });

  if (!result.ok) {
    return NextResponse.json({ error: result.error || "Review failed" }, { status: 400 });
  }

  return NextResponse.json(result, { status: 200 });
}
