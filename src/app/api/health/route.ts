import { NextResponse } from "next/server";
import { siteConfig } from "@/config/site";

export async function GET() {
  if (!siteConfig.monitoring.healthCheckEnabled) {
    return NextResponse.json({ error: "Health check disabled." }, { status: 404 });
  }

  return NextResponse.json({
    status: "ok",
    app: siteConfig.brand.slug,
    timestamp: new Date().toISOString(),
  });
}
