import { NextResponse } from "next/server";
import { z } from "zod";
import { siteConfig } from "@/config/site";
import { hashClientIp } from "@/lib/ai/guardrails";
import { logEvent } from "@/lib/monitoring/logger";
import { checkRateLimit } from "@/lib/rate-limit";

const errorSchema = z.object({
  message: z.string().min(1).max(1000),
  digest: z.string().max(120).optional(),
  path: z.string().max(240).optional(),
});

export async function POST(request: Request) {
  if (!siteConfig.monitoring.clientErrorReporting) {
    return NextResponse.json({ recorded: false }, { status: 204 });
  }

  const ip = (request.headers.get("x-forwarded-for") || "127.0.0.1").split(",")[0].trim();
  const limit = checkRateLimit(`err:${hashClientIp(ip)}`, 15, 60_000);
  if (!limit.ok) {
    return NextResponse.json({ recorded: false }, { status: 429 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }

  const parsed = errorSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid error payload." }, { status: 400 });
  }

  logEvent("error", "client_runtime_error", {
    message: parsed.data.message,
    digest: parsed.data.digest ?? null,
    path: parsed.data.path ?? null,
    userAgent: request.headers.get("user-agent") ?? null,
  });

  return NextResponse.json({ recorded: true });
}
