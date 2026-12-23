import { NextResponse } from "next/server";
import { z } from "zod";
import { siteConfig } from "@/config/site";
import { createAgentSearchStream } from "@/lib/ai/agent-search";
import { hashClientIp, validatePromptInput } from "@/lib/ai/guardrails";
import {
  checkAndConsumeGuestQuota,
  consumeUserCredits,
  refundGuestQuota,
  refundUserCredits,
} from "@/lib/credits/ledger";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { getAuthenticatedUser } from "@/lib/supabase/server";

const searchSchema = z.object({
  query: z.string().min(1).max(1200),
  demoSession: z.boolean().optional(),
});

export async function POST(request: Request) {
  if (!siteConfig.features.agentSearch) {
    return NextResponse.json(
      { error: "Agent Search module is disabled in siteConfig.features." },
      { status: 404 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = searchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Please enter a valid search query." }, { status: 400 });
  }

  const guardrail = validatePromptInput(parsed.data.query);
  if (!guardrail.ok) {
    return NextResponse.json({ error: guardrail.reason, creditsDeducted: 0 }, { status: 400 });
  }

  const authUser = await getAuthenticatedUser();
  const effectiveUserId =
    authUser?.id ?? (!isSupabaseConfigured() && parsed.data.demoSession ? "demo-user" : null);

  const forwardedFor = request.headers.get("x-forwarded-for") || "127.0.0.1";
  const ipHash = hashClientIp(forwardedFor.split(",")[0].trim());
  const cost = siteConfig.agentSearch.creditCost;

  let remainingBalance: number | undefined;
  let remainingGuestRuns: number | undefined;

  if (effectiveUserId) {
    const debit = await consumeUserCredits(effectiveUserId, cost, "agent_search");
    if (!debit.ok) {
      return NextResponse.json({ error: debit.error, balance: debit.balance }, { status: 402 });
    }
    remainingBalance = debit.balance;
  } else {
    const guestCheck = checkAndConsumeGuestQuota(ipHash);
    if (!guestCheck.ok) {
      return NextResponse.json(
        {
          error: guestCheck.error,
          requiresAuth: true,
          remainingGuestRuns: 0,
        },
        { status: 401 },
      );
    }
    remainingGuestRuns = guestCheck.remainingGuestRuns;
  }

  const headers = new Headers({
    "Content-Type": "application/x-ndjson; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Credits-Used": String(cost),
  });
  if (typeof remainingBalance === "number") {
    headers.set("X-Credit-Balance", String(remainingBalance));
  }
  if (typeof remainingGuestRuns === "number") {
    headers.set("X-Guest-Remaining", String(remainingGuestRuns));
  }

  let refunded = false;
  const refundOnce = async () => {
    if (refunded) return;
    refunded = true;
    if (effectiveUserId) {
      await refundUserCredits(effectiveUserId, cost, "refund_agent_search");
    } else {
      refundGuestQuota(ipHash);
    }
  };

  try {
    const stream = createAgentSearchStream(parsed.data.query.trim(), {
      onError: refundOnce,
    });
    return new Response(stream, { status: 200, headers });
  } catch (err) {
    await refundOnce();
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Agent search failed." },
      { status: 502 },
    );
  }
}
