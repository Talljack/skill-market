import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { getServerEnv } from "@/lib/env";
import { checkRateLimit } from "@/lib/rate-limit";
import { publishSkillSchema } from "@/lib/skills/parser";
import { publishSkill } from "@/lib/skills/registry";

export const runtime = "nodejs";

function verifyAdminToken(request: Request, expected: string): boolean {
  const authHeader = request.headers.get("authorization") || "";
  const bearer = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
  const headerToken = request.headers.get("x-admin-token")?.trim() || "";
  const provided = bearer || headerToken;
  if (!provided) return false;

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

  const rate = checkRateLimit(`skills:publish:${ip}`, 10, 60_000);
  if (!rate.ok) {
    return NextResponse.json(
      { error: "Too many publish requests. Please wait a minute." },
      { status: 429 },
    );
  }

  const env = getServerEnv();
  const adminToken = env.SKILL_MARKET_ADMIN_TOKEN;
  if (adminToken) {
    if (!verifyAdminToken(request, adminToken)) {
      return NextResponse.json(
        { error: "Unauthorized: valid SKILL_MARKET_ADMIN_TOKEN required" },
        { status: 401 },
      );
    }
  } else if (process.env.NODE_ENV === "production") {
    return NextResponse.json(
      {
        error: "Publishing is disabled in production until SKILL_MARKET_ADMIN_TOKEN is configured",
      },
      { status: 401 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = publishSkillSchema.safeParse(body);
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

  const result = await publishSkill(parsed.data);
  if (!result.ok) {
    return NextResponse.json({ error: result.error || "Publish failed" }, { status: 502 });
  }

  return NextResponse.json(result, { status: 201 });
}
