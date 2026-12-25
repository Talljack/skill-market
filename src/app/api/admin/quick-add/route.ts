import { NextResponse } from "next/server";
import { z } from "zod";
import { extractAdminTokenFromRequest, verifyAdminToken } from "@/lib/skills/candidates";
import { importAndPublishFullSkill } from "@/lib/skills/directory-sync";
import { SKILL_CATEGORIES } from "@/lib/skills/parser";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const quickAddSchema = z.object({
  url: z.string().trim().url(),
  category: z.enum(SKILL_CATEGORIES).optional(),
  slug: z.string().trim().min(2).max(64).optional(),
});

export async function POST(request: Request) {
  const token = extractAdminTokenFromRequest(request);
  if (!verifyAdminToken(token)) {
    return NextResponse.json(
      { error: "Unauthorized: valid SKILL_MARKET_ADMIN_TOKEN is required." },
      { status: 401 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const parsedInput = quickAddSchema.safeParse(body);
  if (!parsedInput.success) {
    return NextResponse.json(
      { error: "请输入有效的 HTTPS 链接", details: parsedInput.error.flatten() },
      { status: 400 },
    );
  }

  const result = await importAndPublishFullSkill({
    sourceUrl: parsedInput.data.url,
    slug: parsedInput.data.slug,
    category: parsedInput.data.category,
  });

  if (!result.ok) {
    return NextResponse.json(
      { error: result.error || "发布失败，请稍后重试" },
      { status: result.error?.includes("HTTP") || result.error?.includes("URL") ? 400 : 500 },
    );
  }

  return NextResponse.json(
    {
      ok: true,
      slug: result.slug,
      name: result.name,
      category: result.category,
      fileCount: result.fileCount ?? 1,
      url: result.url,
      mode: result.mode,
    },
    { status: 200 },
  );
}
