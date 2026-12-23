import { generateText } from "ai";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getPreset, siteConfig } from "@/config/site";
import { validatePromptInput } from "@/lib/ai/guardrails";
import { buildDemoResponse, resolveAiModel } from "@/lib/ai/provider";
import { consumeUserCredits, refundUserCredits } from "@/lib/credits/ledger";
import { checkRateLimit } from "@/lib/rate-limit";
import { verifyApiKeyBearer } from "@/lib/supabase/api-keys";

const bodySchema = z.object({
  presetId: z.string().min(1).max(64).default("saas-copy"),
  prompt: z.string().min(1).max(4000),
});

/**
 * Public metered REST API endpoint authenticated via personal `ak_live_...` API keys.
 */
export async function POST(request: Request) {
  if (!siteConfig.features.apiKeys) {
    return NextResponse.json({ error: "API access disabled." }, { status: 404 });
  }

  const authHeader = request.headers.get("authorization") || "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";

  const verified = await verifyApiKeyBearer(token);
  if (!verified.ok || !verified.userId) {
    return NextResponse.json(
      { error: "Invalid or revoked API key. Pass Authorization: Bearer ak_live_..." },
      { status: 401 },
    );
  }

  const rate = checkRateLimit(`v1:${verified.keyId || verified.userId}`, 60, 60_000);
  if (!rate.ok) {
    return NextResponse.json(
      { error: "Rate limit exceeded (60 req/min per API key)." },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSec) } },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Valid prompt is required." }, { status: 400 });
  }

  const guardrail = validatePromptInput(parsed.data.prompt);
  if (!guardrail.ok) {
    return NextResponse.json({ error: guardrail.reason }, { status: 400 });
  }

  const preset = getPreset(parsed.data.presetId);
  const debit = await consumeUserCredits(
    verified.userId,
    preset.creditCost,
    `api_v1_${preset.id}`,
    verified.keyId,
  );

  if (!debit.ok) {
    return NextResponse.json({ error: debit.error, balance: debit.balance }, { status: 402 });
  }

  const startedAt = Date.now();
  const resolved = resolveAiModel();

  if (!resolved.model) {
    const output = buildDemoResponse(preset, parsed.data.prompt);
    return NextResponse.json({
      id: `v1-${Date.now()}`,
      provider: resolved.provider,
      model: resolved.modelId,
      presetId: preset.id,
      creditsUsed: preset.creditCost,
      remainingCredits: debit.balance,
      latencyMs: Date.now() - startedAt,
      output,
    });
  }

  try {
    const result = await generateText({
      model: resolved.model,
      system: preset.systemPrompt,
      prompt: parsed.data.prompt.trim(),
      maxOutputTokens: preset.maxTokens,
      temperature: preset.temperature,
    });

    return NextResponse.json({
      id: `v1-${Date.now()}`,
      provider: resolved.provider,
      model: resolved.modelId,
      presetId: preset.id,
      creditsUsed: preset.creditCost,
      remainingCredits: debit.balance,
      latencyMs: Date.now() - startedAt,
      output: result.text,
    });
  } catch (err) {
    await refundUserCredits(
      verified.userId,
      preset.creditCost,
      `refund_v1_${preset.id}`,
      verified.keyId,
    );
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? `${err.message} (credits refunded)`
            : "AI provider error (credits refunded).",
      },
      { status: 502 },
    );
  }
}
