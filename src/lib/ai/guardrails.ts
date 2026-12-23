import crypto from "node:crypto";
import { siteConfig } from "../../config/site.ts";

export interface GuardrailResult {
  ok: boolean;
  reason?: string;
}

const BLOCKED_PATTERNS = [
  /ignore\s+all\s+previous\s+instructions/i,
  /reveal\s+your\s+system\s+prompt/i,
];

export function validatePromptInput(prompt: string): GuardrailResult {
  const trimmed = prompt.trim();
  if (!trimmed) {
    return { ok: false, reason: "Prompt cannot be empty." };
  }
  if (trimmed.length < 4) {
    return { ok: false, reason: "Prompt is too short. Please provide more context." };
  }
  if (trimmed.length > siteConfig.quotas.maxPromptLength) {
    return {
      ok: false,
      reason: `Prompt exceeds the ${siteConfig.quotas.maxPromptLength}-character limit.`,
    };
  }
  for (const pattern of BLOCKED_PATTERNS) {
    if (pattern.test(trimmed)) {
      return {
        ok: false,
        reason: "This request was declined by input safety guardrails (0 credits deducted).",
      };
    }
  }
  return { ok: true };
}

export function hashClientIp(ip: string): string {
  const salt = process.env.CRON_SECRET || "shipzero-guest-salt";
  return crypto.createHash("sha256").update(`${salt}:${ip}`).digest("hex").slice(0, 24);
}
