---

name: saas-feature-implementation
description: Step-by-step engineering workflow for implementing, testing, and verifying features in this Next.js 16 + React 19 + AI SDK 7 + Zod 4 + Supabase + Biome 2 + pnpm codebase. Use whenever building API routes, AI workflows, UI pages, or database migrations.
---

# SaaS Feature Implementation & Verification Skill

## 1. API Route Implementation Blueprint

Every new route under `src/app/api/**/route.ts` should follow this order:

1. **Parse & Validate**: Validate JSON body/query with `zod` (v4). Return `400` on invalid input.
2. **Rate Limit**: Apply `checkRateLimit(key, limit, windowMs)` from `src/lib/rate-limit.ts`.
3. **Authenticate**:
   - Session routes: resolve user via `createServerSupabaseClient()`.
   - Programmatic API routes (`/api/v1/*`): verify `Authorization: Bearer ak_live_...` via `verifyApiKeyBearer()`.
   - Admin/Cron routes: fail-closed check against `ADMIN_EMAILS` or `CRON_SECRET`.
4. **Meter & Execute**:
   - Check guardrails (`validatePromptInput`) and debit credits (`consumeUserCredits` or `checkAndConsumeGuestQuota`).
   - Call AI SDK 7 `streamText` / `generateText` using `resolveAiModel()` with `maxOutputTokens` (not `maxTokens`).
   - Always support **Zero-Key Demo Mode** fallback so `pnpm dev` works out of the box without API keys.
   - Refund credits on stream/upstream errors via an idempotent `refundOnce()` helper.
5. **Observe**: Log structured errors with `logError()`; optionally fire `trackEvent()` on the client for key funnel actions.

## 2. Frontend Page & Component Blueprint

- **Server Components by Default**: Keep route pages (`page.tsx`) as Server Components for SEO metadata, JSON-LD, and fast TTFB; isolate interactive state in `"use client"` components under `src/components/`.
- **Private Routes**: Add `robots: { index: false, follow: false }` metadata to `/dashboard`, `/admin`, `/login`, and any authenticated-only route.
- **Public Content & GEO**: New public pages should be added to `src/app/sitemap.ts` and `src/app/llms.txt/route.ts`.
- **Node Native Test Compatibility**: Any module under `src/lib/` imported by `tests/*.test.ts` must use relative `.ts` imports (not `@/` path aliases) so `pnpm test` runs directly on Node 22+ without a bundler.

## 3. Framework-Specific Rules (Next.js 16 + AI SDK 7)

- Use `src/proxy.ts` (`export async function proxy`) instead of deprecated `middleware.ts`.
- Do not add `export const runtime = "edge"` (deprecated in Next.js 16; Node.js runtime is default).
- Place JSON-LD `<script type="application/ld+json">` inside `<body>` with `suppressHydrationWarning` to prevent extension-induced `<head>` hydration errors.
- Always use `pnpm` (never `npm` or `yarn`).

## 4. Mandatory Verification Before Completion

Before committing or claiming a task is done:

1. Stop any running `pnpm dev` server before running a production build (prevents `.next` manifest corruption).
2. Run the full 5-gate verification suite:

   ```bash
   pnpm verify
   ```

   Gates: (1) Static security/anti-pattern audit, (2) Biome lint & format, (3) `tsc --noEmit`, (4) `pnpm test`, (5) `next build`.
3. Add or update unit tests in `tests/core.test.ts` for any new core logic (billing, quotas, guardrails, parsers, config).
4. Commit with Conventional Commits (`feat:`, `fix:`, `chore:`, `docs:`) — `.husky/pre-commit` (`lint-staged`) and `.husky/commit-msg` will verify automatically.
