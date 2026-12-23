import { NextResponse } from "next/server";
import { z } from "zod";
import { checkRateLimit } from "@/lib/rate-limit";
import {
  getMissingBodySections,
  parseSkillMarkdown,
  resolveSkillImportUrl,
} from "@/lib/skills/parser";

export const runtime = "nodejs";

const importRequestSchema = z.object({
  url: z.string().trim().url("Please enter a valid HTTPS URL").max(500),
});

const MAX_IMPORT_BYTES = 128 * 1024;

export async function POST(request: Request) {
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "local";

  const rate = checkRateLimit(`skills:import:${ip}`, 20, 60_000);
  if (!rate.ok) {
    return NextResponse.json(
      { error: "Too many import requests. Please wait a minute." },
      { status: 429 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsedReq = importRequestSchema.safeParse(body);
  if (!parsedReq.success) {
    return NextResponse.json(
      { error: parsedReq.error.issues[0]?.message || "Invalid URL" },
      { status: 400 },
    );
  }

  const target = resolveSkillImportUrl(parsedReq.data.url);
  if (!target) {
    return NextResponse.json(
      {
        error:
          "Only public HTTPS GitHub or raw SKILL.md URLs are allowed (private/localhost addresses are blocked).",
      },
      { status: 400 },
    );
  }

  let rawMarkdown: string | null = null;
  let resolvedUrl = target.rawUrls[0];
  let lastStatus = 0;

  for (const candidateUrl of target.rawUrls) {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 8000);
      const res = await fetch(candidateUrl, {
        headers: {
          Accept: "text/plain, text/markdown;q=0.9, */*;q=0.1",
          "User-Agent": "SkillMarket-Importer",
        },
        redirect: "manual",
        signal: controller.signal,
        cache: "no-store",
      });
      clearTimeout(timeout);

      lastStatus = res.status;
      if (!res.ok) continue;

      const contentType = (res.headers.get("content-type") || "").toLowerCase();
      if (contentType.includes("text/html")) {
        return NextResponse.json(
          {
            error:
              "URL returned HTML instead of Markdown. Please pass a GitHub SKILL.md file/folder URL or a raw Markdown URL.",
          },
          { status: 400 },
        );
      }

      const text = await res.text();
      if (text.length > MAX_IMPORT_BYTES) {
        return NextResponse.json(
          { error: "Imported file is too large (max 128 KB)." },
          { status: 400 },
        );
      }

      rawMarkdown = text;
      resolvedUrl = candidateUrl;
      break;
    } catch {
      lastStatus = 504;
    }
  }

  if (!rawMarkdown) {
    return NextResponse.json(
      {
        error: `Could not fetch SKILL.md from the URL (HTTP ${lastStatus || "timeout"}). Make sure the repository/file is public.`,
      },
      { status: 404 },
    );
  }

  const parsed = parseSkillMarkdown(rawMarkdown, target.inferredSlug);
  const author =
    parsed.author && parsed.author !== "Talljack" ? parsed.author : target.inferredAuthor || "";

  return NextResponse.json({
    ok: true,
    sourceUrl: parsedReq.data.url,
    resolvedUrl,
    missingSections: getMissingBodySections(parsed.body),
    skill: {
      slug: target.inferredSlug,
      name: parsed.name,
      description: parsed.description,
      category: parsed.category,
      version: parsed.version,
      author,
      tags: parsed.tags,
      compatibility: parsed.compatibility,
      body: parsed.body,
    },
  });
}
