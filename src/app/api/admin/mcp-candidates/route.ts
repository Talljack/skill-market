import { NextResponse } from "next/server";
import { z } from "zod";
import { extractAdminTokenFromRequest, verifyAdminToken } from "@/lib/skills/candidates";
import { loadMcpCandidateStore, reviewMcpCandidate } from "@/lib/skills/mcp-candidates";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const reviewMcpSchema = z.object({
  id: z.string().trim().min(1),
  action: z.enum(["bookmark", "reject"]),
});

export async function GET(request: Request) {
  const token = extractAdminTokenFromRequest(request);
  if (!verifyAdminToken(token)) {
    return NextResponse.json(
      { error: "Unauthorized: valid SKILL_MARKET_ADMIN_TOKEN is required." },
      { status: 401 },
    );
  }

  const { store, source } = await loadMcpCandidateStore();
  const counts = {
    pending: store.candidates.filter((c) => c.status === "pending").length,
    bookmarked: store.candidates.filter((c) => c.status === "bookmarked").length,
    rejected: store.candidates.filter((c) => c.status === "rejected").length,
  };

  return NextResponse.json(
    {
      source,
      updatedAt: store.updatedAt,
      counts,
      candidates: store.candidates,
    },
    { status: 200 },
  );
}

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

  const parsed = reviewMcpSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const result = await reviewMcpCandidate(parsed.data);
  if (!result.ok) {
    return NextResponse.json({ error: result.error || "Failed" }, { status: 400 });
  }
  return NextResponse.json(result, { status: 200 });
}
