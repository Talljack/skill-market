import { NextResponse } from "next/server";
import {
  extractAdminTokenFromRequest,
  loadCandidateStore,
  verifyAdminToken,
} from "@/lib/skills/candidates";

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

  const { store, source } = await loadCandidateStore();
  const counts = {
    pending: store.candidates.filter((c) => c.status === "pending").length,
    approved: store.candidates.filter((c) => c.status === "approved").length,
    rejected: store.candidates.filter((c) => c.status === "rejected").length,
  };

  return NextResponse.json(
    {
      source,
      updatedAt: store.updatedAt,
      counts,
      candidates: store.candidates,
    },
    { status: 200, headers: { "Cache-Control": "no-store" } },
  );
}
