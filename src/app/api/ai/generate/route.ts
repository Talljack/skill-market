import { streamText } from "ai";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getPreset } from "@/config/site";
import { hashClientIp, validatePromptInput } from "@/lib/ai/guardrails";
import { buildDemoResponse, createDemoTextStream, resolveAiModel } from "@/lib/ai/provider";
import {
  checkAndConsumeGuestQuota,
  consumeUserCredits,
  refundGuestQuota,
  refundUserCredits,
} from "@/lib/credits/ledger";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { getAuthenticatedUser } from "@/lib/supabase/server";

const requestSchema = z.object({
  presetId: z.string().min(1).max(64).default("saas-copy"),
  prompt: z.string().min(1).max(4000),
  demoSession: z.boolean().optional(),
});

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = requestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Please provide a valid prompt and preset." },
      { status: 400 },
    );
  }

  const { presetId, prompt, demoSession } = parsed.data;
  const guardrail = validatePromptInput(prompt);
  if (!guardrail.ok) {
    return NextResponse.json({ error: guardrail.reason, creditsDeducted: 0 }, { status: 400 });
  }

  const preset = getPreset(presetId);
  const authUser = await getAuthenticatedUser();
  const effectiveUserId =
    authUser?.id ?? (!isSupabaseConfigured() && demoSession ? "demo-user" : null);

  const forwardedFor = request.headers.get("x-forwarded-for") || "127.0.0.1";
  const ipHash = hashClientIp(forwardedFor.split(",")[0].trim());

  let remainingBalance: number | undefined;
  let remainingGuestRuns: number | undefined;

  if (effectiveUserId) {
    const debit = await consumeUserCredits(effectiveUserId, preset.creditCost, `ai_${preset.id}`);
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

  const resolved = resolveAiModel();

  const headers = new Headers({
    "Content-Type": "text/plain; charset=utf-8",
    "Cache-Control": "no-store",
    "X-AI-Provider": resolved.provider,
    "X-AI-Model": resolved.modelId,
    "X-Credits-Used": String(preset.creditCost),
  });
  if (typeof remainingBalance === "number") {
    headers.set("X-Credit-Balance", String(remainingBalance));
  }
  if (typeof remainingGuestRuns === "number") {
    headers.set("X-Guest-Remaining", String(remainingGuestRuns));
  }

  // Zero-key Demo Streaming fallback
  if (!resolved.model) {
    const demoText = buildDemoResponse(preset, prompt);
    const stream = createDemoTextStream(demoText);
    return new Response(stream, { status: 200, headers });
  }

  try {
    let refunded = false;
    const refundOnce = async () => {
      if (refunded) return;
      refunded = true;
      if (effectiveUserId) {
        await refundUserCredits(effectiveUserId, preset.creditCost, `refund_${preset.id}`);
      } else {
        refundGuestQuota(ipHash);
      }
    };

    const result = streamText({
      model: resolved.model,
      system: preset.systemPrompt,
      prompt: prompt.trim(),
      maxOutputTokens: preset.maxTokens,
      temperature: preset.temperature,
      onError: async () => {
        await refundOnce();
      },
      onFinish: async ({ text }) => {
        if (!text.trim()) {
          await refundOnce();
          return;
        }
        if (effectiveUserId && effectiveUserId !== "demo-user") {
          const admin = createAdminSupabaseClient();
          if (admin) {
            await admin.from("ai_generations").insert({
              user_id: effectiveUserId,
              preset_id: preset.id,
              provider: resolved.provider,
              model: resolved.modelId,
              prompt: prompt.trim(),
              output: text,
              credits_used: preset.creditCost,
            });
          }
        }
      },
    });

    return result.toTextStreamResponse({ headers });
  } catch (err) {
    // Automatic credit / quota refund on synchronous provider failure
    if (effectiveUserId) {
      await refundUserCredits(effectiveUserId, preset.creditCost, `refund_${preset.id}`);
    } else {
      refundGuestQuota(ipHash);
    }

    const message = err instanceof Error ? err.message : "AI generation failed.";
    return NextResponse.json({ error: `${message} Credits have been refunded.` }, { status: 502 });
  }
}
