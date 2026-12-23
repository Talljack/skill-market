#!/usr/bin/env node
/**
 * Production pre-launch verification gate for shipzero.
 * Runs: (1) static anti-pattern audit, (2) TypeScript typecheck, (3) unit tests, (4) production Next.js build.
 */

import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();

function walk(dir, results = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (["node_modules", ".next", ".git"].includes(entry.name)) continue;
      walk(full, results);
    } else if (/\.(ts|tsx)$/.test(entry.name)) {
      results.push(full);
    }
  }
  return results;
}

function runAudit() {
  console.log("\n[1/5] Running static anti-pattern & safety audit...");
  const files = walk(path.join(root, "src"));
  const failures = [];

  for (const file of files) {
    const rel = path.relative(root, file);
    const text = fs.readFileSync(file, "utf8");
    if (text.includes("transition-all")) {
      failures.push(`${rel}: uses forbidden 'transition-all' (name explicit properties instead)`);
    }
  }

  const webhookFile = path.join(root, "src/app/api/webhooks/stripe/route.ts");
  const webhookText = fs.readFileSync(webhookFile, "utf8");
  if (!webhookText.includes('.neq("plan", "lifetime")')) {
    failures.push(
      "src/app/api/webhooks/stripe/route.ts: missing Lifetime buyer protection (.neq('plan', 'lifetime'))",
    );
  }
  if (!webhookText.includes('session.payment_status !== "paid"')) {
    failures.push("src/app/api/webhooks/stripe/route.ts: missing payment_status === 'paid' guard");
  }
  if (!webhookText.includes("fulfillRenewalInvoice")) {
    failures.push(
      "src/app/api/webhooks/stripe/route.ts: missing renewal credit fulfillment on subscription_cycle",
    );
  }

  const deleteFile = path.join(root, "src/app/api/account/delete/route.ts");
  const deleteText = fs.readFileSync(deleteFile, "utf8");
  if (!deleteText.includes("cancelAllCustomerSubscriptions")) {
    failures.push(
      "src/app/api/account/delete/route.ts: must cancel active Stripe subscriptions before deleting account",
    );
  }

  const migrationSql = fs.readFileSync(
    path.join(root, "supabase/migrations/20250101000000_init.sql"),
    "utf8",
  );
  const schemaSql = fs.readFileSync(path.join(root, "supabase/schema.sql"), "utf8");
  if (migrationSql !== schemaSql) {
    failures.push(
      "supabase/schema.sql has drifted from supabase/migrations/20250101000000_init.sql",
    );
  }
  if (!migrationSql.includes("revoke update on public.profiles from authenticated")) {
    failures.push("SQL migration missing column-level UPDATE revoke on public.profiles");
  }
  if (!migrationSql.includes("revoke all on function public.grant_credits")) {
    failures.push("SQL migration missing REVOKE PUBLIC/anon/authenticated on grant_credits RPC");
  }

  if (failures.length > 0) {
    for (const f of failures) console.error(`  FAIL: ${f}`);
    process.exit(1);
  }
  console.log(`  PASS: Audited ${files.length} source files.`);
}

function runCmd(label, cmd) {
  console.log(`\n${label}`);
  execSync(cmd, { cwd: root, stdio: "inherit" });
}

runAudit();
runCmd("[2/5] Biome lint & format check...", "pnpm lint");
runCmd("[3/5] TypeScript typecheck...", "pnpm typecheck");
runCmd("[4/5] Unit tests (i18n parity, guardrails, credit ledger, SKUs)...", "pnpm test");
runCmd("[5/5] Next.js production build...", "pnpm build");

console.log("\nAll 5 verification gates passed.");
