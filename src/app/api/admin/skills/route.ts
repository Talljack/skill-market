import { NextResponse } from "next/server";
import { extractAdminTokenFromRequest, verifyAdminToken } from "@/lib/skills/candidates";
import { listSkills } from "@/lib/skills/registry";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const token = extractAdminTokenFromRequest(request);
  if (!verifyAdminToken(token)) {
    return NextResponse.json(
      { error: "Unauthorized: valid SKILL_MARKET_ADMIN_TOKEN is required." },
      { status: 401 },
    );
  }

  const res = await listSkills({ sort: "new" });
  return NextResponse.json(
    {
      total: res.total,
      source: res.source,
      skills: res.skills,
    },
    { status: 200 },
  );
}
