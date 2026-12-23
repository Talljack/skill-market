<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="./docs/hero-banner-dark.svg" />
  <source media="(prefers-color-scheme: light)" srcset="./docs/hero-banner-light.svg" />
  <img alt="ShipZero — Production-Grade AI SaaS Starter" src="./docs/hero-banner-dark.svg" width="100%" />
</picture>

<br />

**Ship a paid AI SaaS in days instead of weeks — open-source, single-file config-driven, and built for AI coding agents.**

**English** · [简体中文](./README_zh.md)

[![CI](https://github.com/Talljack/shipzero/actions/workflows/ci.yml/badge.svg)](https://github.com/Talljack/shipzero/actions/workflows/ci.yml)
[![Next.js 16.5](https://img.shields.io/badge/Next.js-16.5-000000?style=flat-square&logo=next.js)](https://nextjs.org)
[![AI SDK 7](https://img.shields.io/badge/AI_SDK-7.1-111111?style=flat-square)](https://sdk.vercel.ai)
[![pnpm](https://img.shields.io/badge/pnpm-9+-f69220?style=flat-square&logo=pnpm&logoColor=white)](https://pnpm.io)
[![License: MIT](https://img.shields.io/badge/License-MIT-222222?style=flat-square)](./LICENSE)

[**Live Demo →**](https://shipzero.vercel.app) · [**Use This Template ↗**](https://github.com/Talljack/shipzero/generate) · [**Deploy with Vercel ▲**](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2FTalljack%2Fshipzero)

[Quick Start](#-1-minute-quick-start) · [Product Showcase](#-product-showcase) · [Why ShipZero](#-why-shipzero) · [Customization](#-5-step-customization) · [Agent Skills](#-ai-native-engineering)

</div>

<br />

<p align="center">
  <a href="https://shipzero.vercel.app">
    <img alt="ShipZero Interactive Demo — AI Streaming, Agent Search, Floating Chat, Light/Dark & Billing" src="./docs/screenshots/demo.gif" width="100%" />
  </a>
</p>

> [!TIP]
> **Try Live Demo in 10 Seconds**: Open [**shipzero.vercel.app**](https://shipzero.vercel.app) or run `pnpm install && pnpm dev` locally without any API keys. Streaming AI Studio, Agent Search, Floating Chat, and Billing flows all run out of the box.

## Product Showcase

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./docs/screenshots/hero-dark.png" />
    <source media="(prefers-color-scheme: light)" srcset="./docs/screenshots/hero-light.png" />
    <img alt="ShipZero Dark & Light Mode Hero" src="./docs/screenshots/hero-dark.png" width="100%" />
  </picture>
</p>

<table>
  <tr>
    <td width="33%" valign="top">
      <img src="./docs/screenshots/search-dark.png" alt="Multi-step Agent Search" width="100%" />
      <br />
      <strong>Agent Search (<code>/search</code>)</strong><br />
      <sub>Multi-step NDJSON reasoning trace, Tavily web retrieval, inline citations <code>[1][2]</code>, and follow-up threads.</sub>
    </td>
    <td width="33%" valign="top">
      <img src="./docs/screenshots/pricing-dark.png" alt="Pricing & Dual Billing" width="100%" />
      <br />
      <strong>Stripe + Creem Billing (<code>/pricing</code>)</strong><br />
      <sub>Monthly/Yearly/Lifetime/Credit Pack SKUs, idempotent webhooks, renewal refills, and Lifetime downgrade protection.</sub>
    </td>
    <td width="33%" valign="top">
      <img src="./docs/screenshots/dashboard-dark.png" alt="Account & Billing Dashboard" width="100%" />
      <br />
      <strong>Account &amp; API Keys (<code>/dashboard</code>)</strong><br />
      <sub>Realtime credit balance, Billing Portal, SHA-256 Personal API Keys (<code>/api/v1/generate</code>), Storage uploads, and GDPR export/delete.</sub>
    </td>
  </tr>
</table>

## Why ShipZero

| Capability                     |                     **ShipZero (MIT)**                     |  Typical $299 Paid Starters   | Raw `create-next-app` |
| :----------------------------- | :--------------------------------------------------------: | :---------------------------: | :-------------------: |
| **License & Cost**             |                       **Free & MIT**                       |  $199 – $349 closed license   |         Free          |
| **Stack Freshness**            |  **Next.js 16.5 · React 19 · AI SDK 7 · Zod 4 · Biome 2**  |   Often Next 14/15 + ESLint   |       Barebones       |
| **Zero-Key Local Demo**        |       **Full streaming AI + Search + Chat locally**        | Requires full env setup first |         None          |
| **Dual Payments**              |            **Stripe + Creem MoR (global VAT)**             |     Stripe only (usually)     |         None          |
| **Hardened Postgres Security** | **Column-locked `profiles` RLS + `FOR UPDATE` credit RPC** |           Basic RLS           |         None          |
| **AI-Native DX**               |  **`create-shipzero` CLI + `AGENTS.md` + 4 Agent Skills**  |             None              |         None          |

## 1-Minute Quick Start

Requires **Node.js `>= 22`** and **`pnpm >= 9`** (`preinstall` blocks `npm` and `yarn`).

### Scaffold a New SaaS Project (`create-shipzero` CLI)

```bash
git clone https://github.com/Talljack/shipzero.git
cd shipzero
pnpm install

# Interactive wizard
pnpm scaffold

# Or non-interactive 1-liner (ideal for AI agents & CI)
pnpm scaffold -- ../acme-ai \
  --name AcmeAI \
  --domain https://acmeai.dev \
  --email support@acmeai.dev \
  --billing stripe \
  --disable agentSearch,storageUploads \
  --yes
```

### Run Directly in This Repo

```bash
pnpm install
pnpm dev            # Starts http://localhost:3000 in zero-key Demo Mode
pnpm env:check      # Prints LIVE vs DEMO status for all 7 integrations
pnpm verify         # 5 gates: security audit + 0-warning Biome + TS + 14 tests + Next 16 build
pnpm test:smoke     # Live HTTP route & API contract smoke test (against running server)
```

## Architecture

```mermaid
flowchart LR
  U["Browser / REST CLI"] --> P["Next.js 16 Proxy & Routes"]
  P --> G["Guardrails + Rate Limit"]
  G --> DB["Supabase Postgres (RLS + Credit RPC)"]
  G --> AI["Vercel AI SDK 7 (OpenAI / Claude / Gemini)"]
  P --> PAY["Stripe / Creem Webhooks"]
  PAY --> DB
  PAY --> MAIL["Resend HTML Emails"]
```

## 5-Step Customization

1. **Rebrand**: Run `pnpm scaffold` (new folder) or `pnpm bootstrap -- --name AcmeAI --domain https://acmeai.dev` (in-place). All `localStorage` and cookie keys automatically inherit `siteConfig.brand.slug`.
2. **Toggle & Price**: Edit [`src/config/site.ts`](./src/config/site.ts) — disable unused `features` (12 flags), pick `billing.provider` (`stripe` | `creem`), and customize `presets` + `skus`.
3. **Update Copy**: Edit [`src/lib/i18n/en.ts`](./src/lib/i18n/en.ts) and [`src/lib/i18n/zh.ts`](./src/lib/i18n/zh.ts) (100% key parity enforced by `pnpm test`).
4. **Connect Services**: Copy [`.env.example`](./.env.example) to `.env.local`, run `pnpm env:check`, and apply [`supabase/migrations/20250101000000_init.sql`](./supabase/migrations/20250101000000_init.sql).
5. **Ship**: Run `pnpm verify` (0 errors, 0 warnings) and deploy to Vercel.

## AI-Native Engineering

ShipZero includes [`AGENTS.md`](./AGENTS.md) (symlinked as [`CLAUDE.md`](./CLAUDE.md)) and 4 project-local skills so Claude Code, Codex, Cursor, and Antigravity customize and extend the repo without breaking security or lint standards:

- [`saas-clone-and-launch`](./.agents/skills/saas-clone-and-launch/SKILL.md) — 6-step deterministic playbook to adapt ShipZero into a new niche AI SaaS
- [`saas-ui-design`](./.agents/skills/saas-ui-design/SKILL.md) — Monochrome obsidian/light tokens, WCAG AA & 390px mobile QA rules
- [`saas-architecture-design`](./.agents/skills/saas-architecture-design/SKILL.md) — Zero-bloat scoping, Supabase column-locked RLS & billing invariants
- [`saas-feature-implementation`](./.agents/skills/saas-feature-implementation/SKILL.md) — Next.js 16 / AI SDK 7 / Zod 4 route blueprint & 5-gate verification

<details>
<summary><strong>Project Structure, Environment Variables &amp; 5-Gate Verification</strong></summary>

```text
shipzero/
├── .agents/skills/          # 4 project-local AI skills
├── .github/workflows/       # 4-job GitHub Actions CI + Dependabot + PR template
├── content/blog/            # File-based SSG Markdown blog + Article JSON-LD
├── scripts/                 # create-saas.mjs CLI, bootstrap.mjs, verify.mjs, check-env.mjs, smoke-test.mjs
├── src/
│   ├── app/                 # Next.js 16 App Router pages, API routes, /llms.txt, /opengraph-image
│   ├── components/          # Monochrome UI, LiveWorkbench, AgentSearch, FloatingChat, Pricing, Dashboard
│   ├── config/site.ts       # Single source of truth for brand, SKUs, presets, and 12 feature flags
│   ├── lib/                 # AI SDK 7, env.ts (Zod 4), credits ledger, Stripe/Creem, Resend, i18n, analytics
│   └── proxy.ts             # Next.js 16 request proxy for Supabase SSR session cookies
├── supabase/                # Versioned migrations, synced schema.sql, seed.sql, config.toml
├── tests/core.test.ts       # 14 native Node tests (i18n, ledger, webhooks, CLI, guardrails)
└── biome.json               # Strict 0-warning Biome 2 config
```

**Environment Variables** (all optional in Demo Mode — see [`.env.example`](./.env.example)):

- **Supabase**: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`
- **AI Providers** (any one): `OPENAI_API_KEY`, `ANTHROPIC_API_KEY`, or `GOOGLE_GENERATIVE_AI_API_KEY`
- **Billing**: `STRIPE_SECRET_KEY` + `STRIPE_WEBHOOK_SECRET` (or `CREEM_API_KEY` + `CREEM_WEBHOOK_SECRET`)
- **Optional**: `TAVILY_API_KEY`, `RESEND_API_KEY`, `CRON_SECRET`, `ADMIN_EMAILS`, `NEXT_PUBLIC_GA_MEASUREMENT_ID`, `NEXT_PUBLIC_PLAUSIBLE_DOMAIN`, `NEXT_PUBLIC_UMAMI_WEBSITE_ID`, `NEXT_PUBLIC_CLARITY_PROJECT_ID`

**5 Verification Gates (`pnpm verify`)**:

1. Static security & anti-pattern audit (`scripts/verify.mjs`)
2. Strict Biome 2 lint & format (`biome check --error-on-warnings .`)
3. TypeScript strict typecheck (`tsc --noEmit`)
4. 14 native Node unit tests (`pnpm test`)
5. Next.js 16 Turbopack production build (`next build`)

</details>

## Contributing & License

Contributions and issues are welcome — see [CONTRIBUTING.md](./CONTRIBUTING.md) for coding standards and Conventional Commits rules.

Released under the [MIT License](./LICENSE).
