import { NextResponse } from "next/server";
import { z } from "zod";
import { extractAdminTokenFromRequest, verifyAdminToken } from "@/lib/skills/candidates";
import {
  parseSkillMarkdown,
  resolveSkillImportUrl,
  SKILL_CATEGORIES,
  SKILL_SLUG_REGEX,
  type SkillCategory,
} from "@/lib/skills/parser";
import { publishSkill } from "@/lib/skills/registry";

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

  const resolved = resolveSkillImportUrl(parsedInput.data.url);
  if (!resolved || resolved.rawUrls.length === 0) {
    return NextResponse.json(
      { error: "不支持或被拦截的链接（仅支持公开 HTTPS / GitHub 链接）" },
      { status: 400 },
    );
  }

  let rawMarkdown = "";
  let lastStatus = 0;
  for (const candidateUrl of resolved.rawUrls) {
    const res = await fetch(candidateUrl, {
      headers: { "User-Agent": "SkillMarket-Admin-QuickAdd" },
      cache: "no-store",
    });
    lastStatus = res.status;
    if (res.ok) {
      rawMarkdown = await res.text();
      break;
    }
  }

  if (!rawMarkdown || rawMarkdown.trim().length < 40) {
    return NextResponse.json(
      { error: `未能拉取到有效的 SKILL.md（HTTP ${lastStatus || 404}）` },
      { status: 400 },
    );
  }

  const targetSlug = (parsedInput.data.slug?.toLowerCase() || resolved.inferredSlug || "")
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 64);

  if (!SKILL_SLUG_REGEX.test(targetSlug)) {
    return NextResponse.json({ error: "无法从链接推断合法的 slug，请手动指定" }, { status: 400 });
  }

  const parsedSkill = parseSkillMarkdown(rawMarkdown, targetSlug);
  const category: SkillCategory = parsedInput.data.category || parsedSkill.category;

  const publishResult = await publishSkill({
    slug: targetSlug,
    name: parsedSkill.name || targetSlug,
    description: parsedSkill.description || `Agent skill: ${targetSlug}`,
    category,
    tags: parsedSkill.tags.length > 0 ? parsedSkill.tags : [category],
    version: parsedSkill.version || "1.0.0",
    author:
      parsedSkill.author && parsedSkill.author !== "Talljack"
        ? parsedSkill.author
        : resolved.inferredAuthor || "Talljack",
    license: parsedSkill.license || "MIT",
    compatibility: parsedSkill.compatibility,
    body: parsedSkill.body.trim().length >= 40 ? parsedSkill.body : rawMarkdown,
    commitMessage: `feat(skills): admin quick-add ${targetSlug}`,
  });

  if (!publishResult.ok) {
    return NextResponse.json(
      { error: publishResult.error || "发布失败，请稍后重试" },
      { status: 500 },
    );
  }

  return NextResponse.json(
    {
      ok: true,
      slug: targetSlug,
      name: parsedSkill.name || targetSlug,
      category,
      url: `/skills/${targetSlug}`,
      mode: publishResult.mode,
    },
    { status: 200 },
  );
}
