# Contributing & Coding Standards

This project is a **pnpm-only**, **Next.js 16 + React 19 + TypeScript + Tailwind CSS v4 + Biome 2** codebase. Follow these standards to keep the template clean, fast, and production-safe.

## 1. Environment & Package Manager

- **Node.js**: `>= 22.0.0`
- **Package manager**: `pnpm >= 9.0.0` (enforced by `preinstall` hook and `packageManager` field — never run `npm` or `yarn`, and never commit `package-lock.json` or `yarn.lock`).
- **Bootstrap**:

  ```bash
  pnpm install
  cp .env.example .env.local
  pnpm dev
  ```

## 2. Branching & Commit Convention

- **Branches**:
  - `feat/<short-topic>` — new feature or module
  - `fix/<short-topic>` — bug fix or security patch
  - `chore/<short-topic>` — dependency updates, tooling, CI
  - `docs/<short-topic>` — documentation, README, blog posts
- **Conventional Commits** (enforced automatically by `.husky/commit-msg`):

  ```text
  <type>(<optional-scope>): <concise imperative summary>
  ```

  Allowed types: `feat`, `fix`, `refactor`, `perf`, `test`, `docs`, `style`, `chore`, `ci`, `build`, `revert`.
  - Good: `feat(billing): support Creem subscription renewal webhooks`
  - Bad: `update files`

## 3. File & Naming Conventions

- **Files & folders**: `kebab-case` (e.g., `live-workbench.tsx`, `agent-search.ts`).
- **React components & types**: `PascalCase` (e.g., `PricingSection`, `SkuDefinition`).
- **Functions, hooks & variables**: `camelCase` (`useAuth`, `trackEvent`, `resolveAiModel`).
- **Constants & env vars**: `UPPER_SNAKE_CASE` (`COOKIE_CONSENT_KEY`, `STRIPE_WEBHOOK_SECRET`).
- **Config-driven toggles**: Never hardcode brand names, SKUs, or feature flags in components — add them to `src/config/site.ts`.

## 4. TypeScript, Next.js 16 & Styling Rules

- **Server-first**: Keep pages and data loaders as Server Components by default; add `"use client"` only for interactive islands.
- **Next.js 16 conventions**:
  - Use `src/proxy.ts` (`export async function proxy`) instead of deprecated `middleware.ts`.
  - Default to Node.js runtime; do not add deprecated `export const runtime = "edge"`.
- **AI SDK 7**: Use `LanguageModel` (not `LanguageModelV1`) and `maxOutputTokens` (not `maxTokens`).
- **Node native test compatibility**: Any module under `src/lib/` imported by `tests/*.test.ts` must use relative `.ts` imports so `node --experimental-strip-types --test` executes without a bundler.
- **CSS & Tailwind v4**:
  - Use semantic CSS tokens (`var(--bg-canvas)`, `var(--bg-surface)`, `var(--text-primary)`, `var(--border-hairline)`) so Dark and Light modes both maintain WCAG AA contrast.
  - **Never use `transition-all`** — always specify explicit properties (e.g., `transition-colors`, `transition-opacity`).
  - Keep all layouts free of horizontal overflow at `390px` mobile width.
- **i18n**: Every UI string must exist in both `src/lib/i18n/en.ts` and `src/lib/i18n/zh.ts` with 100% key and array-length parity (enforced by unit tests).

## 5. Quality Gates & Git Hooks

- **On commit**: `.husky/pre-commit` runs `lint-staged` (`biome check --write`) and `.husky/commit-msg` validates Conventional Commits.
- **Before opening a PR**: Run the full 5-gate verification suite:

  ```bash
  pnpm verify
  ```

  This executes:
  1. Static anti-pattern & billing/SQL security audit (`scripts/verify.mjs`)
  2. Biome lint & format check (`pnpm lint`)
  3. TypeScript strict check (`pnpm typecheck`)
  4. Native unit tests (`pnpm test`)
  5. Next.js 16 production build (`pnpm build`)
