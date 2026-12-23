#!/usr/bin/env node
/**
 * One-command brand bootstrapper for shipzero.
 * Usage:
 *   pnpm bootstrap -- --name AcmeAI --slug acme-ai --domain https://acmeai.dev --email support@acmeai.dev
 */

import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const args = process.argv.slice(2);

function readFlag(flag) {
  const idx = args.indexOf(flag);
  if (idx === -1 || idx + 1 >= args.length) return null;
  return args[idx + 1].trim();
}

const name = readFlag("--name");
const domain = readFlag("--domain");
const email = readFlag("--email");
const slug =
  readFlag("--slug") ||
  (name
    ? name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "")
    : null);
const twitter = readFlag("--twitter") || (slug ? `@${slug.replace(/-/g, "")}` : null);

if (!name) {
  console.error(
    "Usage: pnpm bootstrap -- --name <BrandName> [--slug <slug>] [--domain <https://...>] [--email <support@...>] [--twitter <@handle>]",
  );
  process.exit(1);
}

const cleanDomain = (domain || `https://${slug}.dev`).replace(/\/+$/, "");
const cleanEmail = email || `support@${cleanDomain.replace(/^https?:\/\//, "")}`;

function replaceInFile(relPath, replacer) {
  const fullPath = path.join(root, relPath);
  if (!fs.existsSync(fullPath)) return;
  const before = fs.readFileSync(fullPath, "utf8");
  const after = replacer(before);
  if (before !== after) {
    fs.writeFileSync(fullPath, after, "utf8");
    console.log(`Updated ${relPath}`);
  }
}

replaceInFile("src/config/site.ts", (content) =>
  content
    .replace(/name:\s*"[^"]+"/, `name: "${name}"`)
    .replace(/slug:\s*"[^"]+"/, `slug: "${slug}"`)
    .replace(/domain:\s*"[^"]+"/, `domain: "${cleanDomain}"`)
    .replace(/supportEmail:\s*"[^"]+"/, `supportEmail: "${cleanEmail}"`)
    .replace(/twitterHandle:\s*"[^"]+"/, `twitterHandle: "${twitter}"`)
    .replace(/letter:\s*"[^"]+"/, `letter: "${name.slice(0, 1).toUpperCase()}"`),
);

replaceInFile("package.json", (content) =>
  content.replace(/"name":\s*"[^"]+"/, `"name": "${slug}"`),
);

replaceInFile("src/lib/i18n/en.ts", (content) => content.replace(/ShipZero/g, name));

replaceInFile("src/lib/i18n/zh.ts", (content) => content.replace(/ShipZero/g, name));

replaceInFile(".env.example", (content) =>
  content.replace(/RESEND_FROM_EMAIL=.*/, `RESEND_FROM_EMAIL=${cleanEmail}`),
);

console.log(`\nBootstrapped brand "${name}" (${slug}) -> ${cleanDomain}`);
console.log("Next steps:");
console.log("  1. Copy .env.example to .env.local and add your Supabase / Stripe / LLM keys.");
console.log(
  "  2. Run supabase/migrations/20250101000000_init.sql (or supabase/schema.sql) in Supabase SQL Editor.",
);
console.log("  3. Run `pnpm verify` to confirm types, tests, and production build.");
