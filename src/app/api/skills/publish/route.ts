import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { getServerEnv } from "@/lib/env";
import { checkRateLimit } from "@/lib/rate-limit";
import { publishSkillSchema } from "@/lib/skills/parser";
import { publishSkill, submitSkillPullRequest } from "@/lib/skills/registry";

export const runtime = "nodejs";

function extractAdminToken(request: Request): string {
  const authHeader = request.headers.get("authorization") || "";
  const bearer = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
  const headerToken = request.headers.get("x-admin-token")?.trim() || "";
  return bearer || headerToken;
}

function timingSafeEquals(provided: string, expected: string): boolean {
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export async function POST(request: Request) {
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "local";

  const env = getServerEnv();
  const providedToken = extractAdminToken(request);
  const configuredAdminToken = env.SKILL_MARKET_ADMIN_TOKEN;

  let isAdminDirect = false;
  if (providedToken) {
    if (!configuredAdminToken || !timingSafeEquals(providedToken, configuredAdminToken)) {
      return NextResponse.json(
        { error: "Unauthorized: invalid SKILL_MARKET_ADMIN_TOKEN" },
        { status: 401 },
      );
    }
    isAdminDirect = true;
  }

  // Admin direct publish: 10 req/min; Community PR submission: 3 req/10min per IP
  const rate = isAdminDirect
    ? checkRateLimit(`skills:publish:${ip}`, 10, 60_000)
    : checkRateLimit(`skills:submit:${ip}`, 3, 10 * 60_000);

  if (!rate.ok) {
    return NextResponse.json(
      { error: "Too many submissions. Please wait a few minutes before trying again." },
      { status: 429 },
    );
  }

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  // Honeypot anti-bot field for unauthenticated community submissions
  if (
    !isAdminDirect &&
    typeof rawBody === "object" &&
    rawBody !== null &&
    "website" in rawBody &&
    typeof (rawBody as { website?: unknown }).website === "string" &&
    (rawBody as { website: string }).website.trim().length > 0
  ) {
    return NextResponse.json({ error: "Submission rejected." }, { status: 400 });
  }

  const normalizedBody =
    typeof rawBody === "object" && rawBody !== null
      ? {
          ...(rawBody as Record<string, unknown>),
          author:
            typeof (rawBody as { author?: unknown }).author === "string" &&
            (rawBody as { author: string }).author.trim().length > 0
              ? (rawBody as { author: string }).author.trim()
              : isAdminDirect
                ? undefined
                : "community",
        }
      : rawBody;

  const parsed = publishSkillSchema.safeParse(normalizedBody);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Validation failed",
        issues: parsed.error.issues.map((i) => ({
          path: i.path.join("."),
          message: i.message,
        })),
      },
      { status: 400 },
    );
  }

  const result = isAdminDirect
    ? await publishSkill(parsed.data)
    : await submitSkillPullRequest(parsed.data);

  if (!result.ok) {
    const status = result.error?.includes("missing GITHUB_TOKEN") ? 503 : 502;
    return NextResponse.json({ error: result.error || "Publish failed" }, { status });
  }

  return NextResponse.json(result, { status: 201 });
}
