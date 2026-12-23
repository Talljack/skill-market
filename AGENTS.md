# AGENTS.md — AI SaaS Starter Engineering Contract

This repository is a reusable, single-file config-driven AI SaaS starter template built with **Next.js 16.5 (App Router + Turbopack) + React 19 + TypeScript + Tailwind CSS v4 + Vercel AI SDK 7 + Zod 4 + Supabase + Stripe / Creem + Biome 2 + pnpm**.

## Project-Local Skills (Read Before Working)

When working in this repository, read the relevant skill under `.agents/skills/` before designing or editing code:

- **Clone & Launch (Fast Template Customization)**: [`.agents/skills/saas-clone-and-launch/SKILL.md`](.agents/skills/saas-clone-and-launch/SKILL.md) — 6-step deterministic playbook to turn this starter into a brand-new niche AI SaaS in minutes.
- **UI & Visual Design**: [`.agents/skills/saas-ui-design/SKILL.md`](.agents/skills/saas-ui-design/SKILL.md) — monochrome obsidian/light token system, typography, motion rules, WCAG AA & 390px mobile QA.
- **Product & Architecture Design**: [`.agents/skills/saas-architecture-design/SKILL.md`](.agents/skills/saas-architecture-design/SKILL.md) — zero-bloat scoping, `siteConfig` single source of truth, Supabase RLS red-lines, billing & AI margin protection.
- **Feature Implementation & Verification**: [`.agents/skills/saas-feature-implementation/SKILL.md`](.agents/skills/saas-feature-implementation/SKILL.md) — API route blueprint, Next.js 16 / AI SDK 7 patterns, testing, and 5-gate verification workflow.

## Commands Reference (pnpm Only)

> **Never use `npm` or `yarn`** (`preinstall` blocks non-pnpm package managers).

| Command                                  | Purpose                                                                             |
| ---------------------------------------- | ----------------------------------------------------------------------------------- |
| `pnpm dev`                               | Start Next.js 16 Turbopack dev server (`http://localhost:3000`)                     |
| `pnpm lint`                              | Run strict Biome 2 check (`--error-on-warnings`, **0 errors & 0 warnings**)         |
| `pnpm lint:fix`                          | Auto-fix safe Biome formatting & import ordering                                    |
| `pnpm typecheck`                         | Run `tsc --noEmit`                                                                  |
| `pnpm test`                              | Run native Node unit tests (`tests/*.test.ts`)                                      |
| `pnpm test:smoke`                        | Run live HTTP route & API contract smoke tests against `localhost:3000`             |
| `pnpm env:check`                         | Print LIVE vs DEMO readiness for all integrations (zero secret leakage)             |
| `pnpm build`                             | Run Next.js 16 production build                                                     |
| `pnpm verify`                            | Run all **5 production gates** (security audit + strict Biome + TS + tests + build) |
| `pnpm scaffold`                          | Scaffold a brand-new AI SaaS into a new folder (`create-shipzero` CLI)              |
| `pnpm bootstrap`                         | In-place project rebranding & config bootstrap                                      |
| `pnpm stripe:portal`                     | Create/configure Stripe Billing Portal                                              |
| `pnpm db:start` / `db:reset` / `db:push` | Local & remote Supabase Postgres migrations                                         |

## Architecture Map

- `src/config/site.ts` — Single source of truth for brand identity, icon, theme, i18n, auth providers, billing provider (`stripe | creem`), monitoring, 12 feature flags, SKUs, AI presets, and changelog.
- `src/lib/env.ts` & `scripts/check-env.mjs` — Centralized Zod 4 typed env accessors (`getServerEnv`, `getPublicSupabaseEnv`, `getAdminSupabaseEnv`) and `pnpm env:check` diagnostic CLI.
- `src/proxy.ts` — Next.js 16 request proxy refreshing Supabase SSR auth cookies.
- `supabase/migrations/20250101000000_init.sql` & `supabase/schema.sql` — Canonical SQL schema (must stay 1:1 synced; verified by `pnpm verify`). Includes column-locked `profiles` UPDATE RLS, `service_role`-only credit RPCs, Realtime publication, Storage bucket `uploads` RLS, `api_keys`, `orders`, `credit_ledger`, `ai_generations`, and `newsletter_subscribers`.
- `src/lib/ai/` — Multi-provider Vercel AI SDK 7 resolver (`provider.ts`), input guardrails (`guardrails.ts`), and optional multi-step Agent Search (`agent-search.ts`).
- `src/lib/credits/ledger.ts` & `src/lib/rate-limit.ts` — Atomic credit ledger, Postgres daily quota enforcement, async stream-error refund hooks, and sliding-window rate limiter.
- `src/lib/billing/` — Unified Stripe (`stripe.ts`) & Creem MoR (`creem.ts`) checkout, idempotent webhook fulfillment, renewal credits, and cancel-on-delete protection.
- `src/lib/email/` — Responsive monochrome HTML transactional email templates (`templates.ts`) + Resend sender (`send.ts`).
- `src/lib/monitoring/` — Structured logger (`logger.ts`) and optional consent-gated analytics & funnel wrapper (`analytics.ts`).
- `src/lib/blog/posts.ts` & `content/blog/` — File-based SSG Markdown blog with clickable TOC anchors, `Article` JSON-LD, and automatic `sitemap.ts` + `/llms.txt` inclusion.
- `src/app/llms.txt/route.ts` & `src/app/llms-full.txt/route.ts` — Dynamic GEO / AI Search endpoints.
- `biome.json`, `.editorconfig`, `.husky/`, `CONTRIBUTING.md` — Coding standards, formatting, commit lint (`Conventional Commits`), and `lint-staged` pre-commit hooks.

## Coding, Naming & Commit Standards (Mandatory for AI Agents)

- **Package Manager**: Always use `pnpm` (`>= 9.0.0`, Node `>= 22`). Never run `npm` or `yarn`, and never commit `package-lock.json` or `yarn.lock`.
- **Branching**: Use `feat/<topic>`, `fix/<topic>`, `chore/<topic>`, `docs/<topic>` (never commit directly to `main` when working on a remote repo unless explicitly asked).
- **Conventional Commits** (enforced by `.husky/commit-msg`):
  - Format: `<type>(<optional-scope>): <concise imperative summary>`
  - Allowed types: `feat`, `fix`, `refactor`, `perf`, `test`, `docs`, `style`, `chore`, `ci`, `build`, `revert`.
- **Naming Conventions**:
  - Files & folders: `kebab-case` (`live-workbench.tsx`, `agent-search.ts`).
  - React components & types: `PascalCase` (`PricingSection`, `SkuDefinition`).
  - Functions, hooks & variables: `camelCase` (`useAuth`, `trackEvent`, `resolveAiModel`).
  - Constants & env vars: `UPPER_SNAKE_CASE` (`COOKIE_CONSENT_KEY`, `STRIPE_WEBHOOK_SECRET`).
- **React 19 & Next.js 16 Style**:
  - Server Components by default; add `"use client"` only on interactive islands.
  - Omit redundant `import React from "react"` (React automatic JSX runtime is active).
  - Never hardcode brand names, SKUs, or feature toggles in components — read from `src/config/site.ts`.
  - Formatting & imports are enforced by **Biome 2** (`biome.json`) with **zero warnings allowed** (`pnpm lint` runs `--error-on-warnings`), auto-checked on commit via `.husky/pre-commit` (`lint-staged`).
  - Read server/Supabase env vars via `src/lib/env.ts` instead of raw `process.env.XXX!` non-null assertions.
  - All `localStorage` and cookie keys must derive from `siteConfig.brand.slug` so cloned products never share browser storage.

## Mandatory Red-Line Rules

1. **Zero Bloat**: Never add fake marketplaces, placeholder tabs, or unrelated demo pages.
2. **pnpm Exclusivity**: Always use `pnpm`. Never commit `package-lock.json` or `yarn.lock`.
3. **Database Security**: Never relax column-level `profiles` UPDATE grants or `REVOKE ALL` on `consume_credits` / `grant_credits` RPCs. Keep `supabase/migrations/*` and `supabase/schema.sql` 1:1 synced.
4. **Billing Integrity**: Always verify `payment_status === "paid"`, use atomic conditional `orders` updates, refill renewal credits idempotently, guard Lifetime buyers with `.neq("plan", "lifetime")`, and cancel active Stripe subscriptions before deleting accounts.
5. **AI Cost & Resilience**: Always validate input with guardrails, debit credits before streaming, refund on upstream failure, and preserve zero-key Demo Mode fallback.
6. **UI & Accessibility**: Honor `siteConfig` feature flags, maintain WCAG AA contrast in both Dark and Light modes, forbid `transition-all`, keep `en.ts` & `zh.ts` 100% key-synchronized, and enforce zero horizontal overflow at `390px` mobile.
7. **Verify Before Done**: Stop `pnpm dev` before running `pnpm verify` (to avoid `.next` manifest conflicts), and ensure all 5 gates pass before committing.

## Known Framework & Environment Quirks

- **Fonts**: Google Fonts (`Plus Jakarta Sans`, `JetBrains Mono`) are loaded via `<link>` in `src/app/layout.tsx` rather than `next/font/google` so offline/proxied builds never fail.
- **Hydration**: JSON-LD `<script type="application/ld+json">` lives in `<body>` with `suppressHydrationWarning` to avoid browser-extension `<head>` hydration mismatches.
- **Node Native Tests**: Files under `src/lib/` imported by `tests/*.test.ts` must use relative `.ts` imports (not `@/` aliases) to work with `node --experimental-strip-types --test`.
- **Next.js 16 & AI SDK 7**: Use `src/proxy.ts` (not `middleware.ts`), Node.js runtime (not deprecated `edge` runtime), `LanguageModel` (not `LanguageModelV1`), and `maxOutputTokens` (not `maxTokens`).

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
