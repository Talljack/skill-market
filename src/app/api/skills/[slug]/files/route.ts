import { NextResponse } from "next/server";
import {
  isPreviewableSkillFile,
  listSkillBundledFiles,
  readSkillBundledFile,
} from "@/lib/skills/bundled-files";
import { SKILL_SLUG_REGEX } from "@/lib/skills/parser";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request, context: { params: Promise<{ slug: string }> }) {
  const { slug } = await context.params;
  if (!SKILL_SLUG_REGEX.test(slug)) {
    return NextResponse.json({ error: "Invalid skill slug" }, { status: 400 });
  }

  const { searchParams } = new URL(request.url);
  const filePath = searchParams.get("path")?.trim();

  if (!filePath) {
    const files = await listSkillBundledFiles(slug);
    return NextResponse.json(
      { ok: true, slug, files },
      {
        status: 200,
        headers: { "Cache-Control": "public, max-age=300, stale-while-revalidate=3600" },
      },
    );
  }

  if (!isPreviewableSkillFile(filePath)) {
    return NextResponse.json({ error: "Unsupported or invalid file path" }, { status: 400 });
  }

  const file = await readSkillBundledFile(slug, filePath);
  if (!file) {
    return NextResponse.json({ error: "File not found" }, { status: 404 });
  }

  return NextResponse.json(
    {
      ok: true,
      slug,
      path: filePath,
      isMarkdown: file.isMarkdown,
      language: file.language,
      content: file.content,
    },
    {
      status: 200,
      headers: { "Cache-Control": "public, max-age=300, stale-while-revalidate=3600" },
    },
  );
}
