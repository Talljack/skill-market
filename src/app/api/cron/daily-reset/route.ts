import { NextResponse } from "next/server";

/**
 * Fail-closed Cron route template.
 * Requires `Authorization: Bearer <CRON_SECRET>`. Never trusts spoofable headers when secret is unset.
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret) {
    return NextResponse.json(
      { error: "CRON_SECRET is not configured (fail-closed)." },
      { status: 401 },
    );
  }

  const authHeader = request.headers.get("authorization");
  if (authHeader !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  return NextResponse.json({
    ok: true,
    executedAt: new Date().toISOString(),
  });
}
