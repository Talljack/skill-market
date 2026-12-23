#!/usr/bin/env node
/**
 * Environment & Launch Readiness Checker (`pnpm env:check`).
 * Inspects `.env.local` / process.env without ever printing secret values.
 */

import fs from "node:fs";
import path from "node:path";

const envPath = path.join(process.cwd(), ".env.local");
const fileEnv = {};

if (fs.existsSync(envPath)) {
  for (const line of fs.readFileSync(envPath, "utf8").split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    const val = trimmed
      .slice(eq + 1)
      .trim()
      .replace(/^["']|["']$/g, "");
    if (val) fileEnv[key] = val;
  }
}

const get = (key) => (process.env[key] || fileEnv[key] || "").trim();
const has = (...keys) => keys.every((k) => Boolean(get(k)));
const hasAny = (...keys) => keys.some((k) => Boolean(get(k)));

const checks = [
  {
    name: "Supabase (Auth + Postgres + RLS)",
    ok: has(
      "NEXT_PUBLIC_SUPABASE_URL",
      "NEXT_PUBLIC_SUPABASE_ANON_KEY",
      "SUPABASE_SERVICE_ROLE_KEY",
    ),
    fallback: "Demo Mode (in-memory ledger & local session)",
  },
  {
    name: "AI Provider (OpenAI / Anthropic / Google)",
    ok: hasAny("OPENAI_API_KEY", "ANTHROPIC_API_KEY", "GOOGLE_GENERATIVE_AI_API_KEY"),
    fallback: "Zero-Key Demo Streaming Mode",
  },
  {
    name: "Billing (Stripe or Creem)",
    ok:
      has("STRIPE_SECRET_KEY", "STRIPE_WEBHOOK_SECRET") ||
      has("CREEM_API_KEY", "CREEM_WEBHOOK_SECRET"),
    fallback: "Checkout preview notice (no live charges)",
  },
  {
    name: "Agent Web Search (Tavily)",
    ok: has("TAVILY_API_KEY"),
    fallback: "Curated Demo Research Mode",
  },
  {
    name: "Transactional Email (Resend)",
    ok: has("RESEND_API_KEY"),
    fallback: "Safe no-op (emails logged/skipped)",
  },
  {
    name: "Security & Admin (CRON_SECRET + ADMIN_EMAILS)",
    ok: has("CRON_SECRET", "ADMIN_EMAILS"),
    fallback: "Fail-closed (admin/cron endpoints locked)",
  },
  {
    name: "Optional Analytics (GA4 / Plausible / Umami / Clarity)",
    ok: hasAny(
      "NEXT_PUBLIC_GA_MEASUREMENT_ID",
      "NEXT_PUBLIC_PLAUSIBLE_DOMAIN",
      "NEXT_PUBLIC_UMAMI_WEBSITE_ID",
      "NEXT_PUBLIC_CLARITY_PROJECT_ID",
    ),
    fallback: "Zero third-party scripts loaded (default)",
  },
];

console.log("\n=== AI SaaS Starter — Environment Readiness ===\n");
for (const item of checks) {
  const badge = item.ok ? "LIVE " : "DEMO ";
  const detail = item.ok ? "Configured" : item.fallback;
  console.log(`  [${badge}] ${item.name} — ${detail}`);
}
console.log("");
