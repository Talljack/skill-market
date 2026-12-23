<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="./docs/hero-banner-dark.svg" />
  <source media="(prefers-color-scheme: light)" srcset="./docs/hero-banner-light.svg" />
  <img alt="SkillMarket — Personal AI Agent Skills Marketplace" src="./docs/hero-banner-dark.svg" width="100%" />
</picture>

<br />

**A self-hosted AI Agent Skills marketplace — browse, search, preview, and one-click install 22 production `SKILL.md` playbooks for Claude Code, Codex, Cursor, OpenCode, and Antigravity.**

**English** · [简体中文](./README_zh.md)

[![Live Demo](https://img.shields.io/badge/Live_Demo-Vercel-000000?style=flat-square&logo=vercel)](https://skills.indiehackers.cv)
[![Skills](https://img.shields.io/badge/Skills-110-orange?style=flat-square)](./skills)
[![Next.js 16](https://img.shields.io/badge/Next.js-16.5-000000?style=flat-square&logo=next.js)](https://nextjs.org)
[![License: MIT](https://img.shields.io/badge/License-MIT-222222?style=flat-square)](./LICENSE)

[**Live Marketplace →**](https://skills.indiehackers.cv) · [**Browse 110 Skills →**](https://skills.indiehackers.cv/skills) · [**Deploy with Vercel ▲**](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2FTalljack%2Fskill-market)

</div>

<br />

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./docs/screenshots/hero-dark.png" />
    <source media="(prefers-color-scheme: light)" srcset="./docs/screenshots/hero-light.png" />
    <img alt="SkillMarket Marketplace Homepage in Dark and Light Mode" src="./docs/screenshots/hero-dark.png" width="100%" />
  </picture>
</p>

## Why SkillMarket

Most AI Agent skills live scattered across raw GitHub folders — hard to browse, hard to preview rendered `SKILL.md` docs, and tedious to copy-install into different coding agents.

SkillMarket turns a standard `skills/<slug>/SKILL.md` Git repository into a fast, bilingual web registry that works **with zero database or API keys required**:

| Capability                | SkillMarket                                                               | Raw GitHub Repo        |
| :------------------------ | :------------------------------------------------------------------------ | :--------------------- |
| **Discovery & Filtering** | Instant search, 5 category filters, tag chips, bilingual EN/ZH UI         | Manual folder browsing |
| **Skill Detail & TOC**    | Rendered Markdown, auto-extracted headings TOC, bundled file list         | Plain GitHub file view |
| **One-Click Install**     | Copies `npx skills add`, `curl`, raw API URL, or `git sparse-checkout`    | Manual copy-paste      |
| **Zero-Config Hosting**   | Reads local `./skills/` by default; optional GitHub API sync + `/publish` | Static files only      |

<p align="center">
  <img alt="SkillMarket Detail Page with Rendered Markdown and Install Commands" src="./docs/screenshots/skill-detail-dark.png" width="100%" />
</p>

## Quick Start

### 1. Install any skill directly into your AI coding agent

```bash
# Install interactively from this repo
npx skills add Talljack/skill-market

# Install a single skill (e.g. context-session-hygiene)
npx skills add Talljack/skill-market --skill context-session-hygiene

# Or pull raw SKILL.md via curl
mkdir -p ~/.agents/skills/context-session-hygiene
curl -fsSL "https://skills.indiehackers.cv/api/skills/context-session-hygiene/raw" -o ~/.agents/skills/context-session-hygiene/SKILL.md
```

### 2. Run SkillMarket locally (zero API keys needed)

Requires **Node.js 22+** and **pnpm 9+**:

```bash
git clone https://github.com/Talljack/skill-market.git
cd skill-market
pnpm install
pnpm dev
```

Open `http://localhost:3000`. All 22 skills under `./skills/` load immediately from disk.

### 3. Sync your own local skills

Import any skill from `~/.agents/skills/<slug>` into `./skills/`:

```bash
pnpm skills:sync -- context-session-hygiene adversarial-tech-debate
```

## Architecture

```mermaid
flowchart LR
    Repo["skills/ (SKILL.md + references/)"] --> Registry["Skill Registry (src/lib/skills/registry.ts)"]
    GH["GitHub API (optional live sync)"] -.-> Registry
    Registry --> Catalog["Catalog & Detail UI (/skills)"]
    Registry --> API["REST & Raw API (/api/skills)"]
    API --> Agents["Claude Code / Codex / Cursor / Antigravity"]
```

## Included Skills (22)

Synced from [`Talljack/my-skills`](https://github.com/Talljack/my-skills) across 5 categories:

| Category                         | Skills                                                                                                                                                                  |
| :------------------------------- | :---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **AI Agents & Council (6)**      | `ai-agent-feature-playbook`, `app-ai-prompt-iterator`, `product-adversarial-council`, `adversarial-tech-debate`, `blog-adversarial-council`, `council-verdict-executor` |
| **Architecture & Playbooks (5)** | `ios-indie-app-workflow`, `ios-indie-growth-playbook`, `saas-indie-growth-playbook`, `saas-stripe-billing-loop`, `saas-og-viral-assets`                                 |
| **Productivity & Content (5)**   | `product-readme-writer`, `analogy-concept-explainer`, `indie-story-curator`, `indie-toolkit-curator`, `indie-content-repurposer`                                        |
| **Workflow & Delegation (4)**    | `context-session-hygiene`, `design-then-astra`, `gemini-to-deepseek`, `gemini-to-sol`                                                                                   |
| **Security & Secrets (2)**       | `saas-security-audit`, `keybox-secrets`                                                                                                                                 |

## API Endpoints

| Endpoint                 | Method | Description                                                                                        |
| :----------------------- | :----- | :------------------------------------------------------------------------------------------------- |
| `/api/skills`            | `GET`  | List all skills with metadata, tags, categories, and install commands                              |
| `/api/skills/[slug]`     | `GET`  | Fetch full parsed `SKILL.md`, headings TOC, and bundled files                                      |
| `/api/skills/[slug]/raw` | `GET`  | Download raw `text/markdown` content of `SKILL.md`                                                 |
| `/api/skills/publish`    | `POST` | Community submission (opens review PR) or direct publish to `main` with `SKILL_MARKET_ADMIN_TOKEN` |
| `/api/health`            | `GET`  | Service health check                                                                               |

<details>
<summary><strong>Configuration, Environment Variables & Verification</strong></summary>

### Single-file configuration (`src/config/site.ts`)

Customize brand identity, domain, theme preset (`obsidian`, `claude`, `linear`, `emerald`), default locale (`en` / `zh`), and `skillMarket.githubRepo` in [`src/config/site.ts`](./src/config/site.ts).

### Optional environment variables

| Variable                     | Required | Purpose                                                                              |
| :--------------------------- | :------: | :----------------------------------------------------------------------------------- |
| `NEXT_PUBLIC_APP_URL`        | Optional | Canonical URL used in install commands and OG metadata                               |
| `SKILL_MARKET_GITHUB_REPO`   | Optional | Override default `Talljack/skill-market` repository (`owner/repo`)                   |
| `SKILL_MARKET_GITHUB_BRANCH` | Optional | Target Git branch (default: `main`)                                                  |
| `GITHUB_TOKEN`               | Optional | Enable live GitHub API sync, community PR submissions, and direct `/publish` commits |
| `SKILL_MARKET_ADMIN_TOKEN`   | Optional | Maintainer bearer token to commit directly to `main` (skipping PR review)            |

### Verification suite

```bash
# Run all 5 gates: static audit, Biome lint/format, TypeScript, unit tests, Next.js build
pnpm verify

# Run unit tests only
pnpm test
```

</details>

## License

[MIT](./LICENSE) © 2026 [Talljack](https://github.com/Talljack)
