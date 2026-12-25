<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="./docs/hero-banner-dark.svg" />
  <source media="(prefers-color-scheme: light)" srcset="./docs/hero-banner-light.svg" />
  <img alt="SkillMarket — Open-Source AI Agent Skills Marketplace & Remote MCP" src="./docs/hero-banner-dark.svg" width="100%" />
</picture>

<br />

**Open-source AI Agent Skills marketplace & zero-install Remote HTTP MCP — discover, preview, batch-install, and manage 214+ curated `SKILL.md` playbooks across 12 engineering & design categories for Claude Code, Codex, Cursor, OpenCode, and Antigravity.**

**English** · [简体中文](./README_zh.md)

[![Live Demo](https://img.shields.io/badge/Live_Demo-Vercel-000000?style=flat-square&logo=vercel)](https://skills.indiehackers.cv)
[![Skills](https://img.shields.io/badge/Skills-214+-orange?style=flat-square)](./skills)
[![Remote MCP](https://img.shields.io/badge/MCP-Streamable_HTTP-10b981?style=flat-square)](https://skills.indiehackers.cv/api/mcp)
[![Next.js 16](https://img.shields.io/badge/Next.js-16.5-000000?style=flat-square&logo=next.js)](https://nextjs.org)
[![License: MIT](https://img.shields.io/badge/License-MIT-222222?style=flat-square)](./LICENSE)

[**Live Marketplace →**](https://skills.indiehackers.cv) · [**Browse 214+ Skills →**](https://skills.indiehackers.cv/skills) · [**Remote MCP Endpoint →**](https://skills.indiehackers.cv/api/mcp) · [**Deploy with Vercel ▲**](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2FTalljack%2Fskill-market)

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

Installing 200+ local skills clutters your coding agent's system prompt, while browsing raw GitHub folders makes discovering and previewing `SKILL.md` playbooks painful.

SkillMarket turns a standard `skills/<slug>/SKILL.md` Git repository into a fast bilingual registry **plus a stateless Remote Streamable HTTP MCP server** that works with zero database required:

| Capability                        | SkillMarket                                                                                              | Raw GitHub Repo        |
| :-------------------------------- | :------------------------------------------------------------------------------------------------------- | :--------------------- |
| **Discovery & Search**            | Instant `⌘K` search, 12 categories, Hot Top 10, Editor Picks, Newest view, bilingual EN/ZH summaries     | Manual folder browsing |
| **Starter Packs & Batch Install** | 4 curated scenario packs + multi-select floating dock generating one `npx skills add` command            | One-by-one copy-paste  |
| **Zero-Install Remote MCP**       | Connect Claude Code / Cursor via `/api/mcp` to search & load `SKILL.md` + `references/*` on demand       | Not available          |
| **In-Page Bundled Files & OG**    | Inline preview for `SKILL.md`, `references/*`, and `scripts/*` + dynamic `1200×630` per-skill OG cards   | Plain GitHub file view |
| **Daily AI Curation & `/admin`**  | Daily GitHub Action + DeepSeek discovers trending Skills & MCP servers; 1-click atomic directory publish | Manual curation        |

<p align="center">
  <img alt="SkillMarket Detail Page with Rendered Markdown and Install Commands" src="./docs/screenshots/skill-detail-dark.png" width="100%" />
</p>

## Quick Start

### 1. Connect via Zero-Install Remote HTTP MCP (Recommended)

Avoid bloating local agent context with 214 folders — let your agent search and fetch skills on demand:

```bash
# Public read-only MCP (exposes search_skills, get_skill, list_skill_packs)
claude mcp add --transport http skill-market https://skills.indiehackers.cv/api/mcp

# Maintainer admin MCP (unlocks quick-add, candidate review, delete & MCP radar tools)
claude mcp add --transport http skill-market-admin https://skills.indiehackers.cv/api/mcp \
  --header "Authorization: Bearer <SKILL_MARKET_ADMIN_TOKEN>"
```

Or add to Cursor / Windsurf `mcp.json`:

```json
{
  "mcpServers": {
    "skill-market": {
      "url": "https://skills.indiehackers.cv/api/mcp"
    }
  }
}
```

### 2. Or install skills locally via `npx skills`

```bash
# Install a single skill (including all bundled references & scripts)
npx skills add Talljack/skill-market --skill "First Principles Thinking"

# Batch-install a curated starter pack in one command
npx skills add Talljack/skill-market --skill vercel-react-best-practices nextjs-app-router-patterns typescript-advanced-types tailwind-design-system supabase-postgres-best-practices better-auth-best-practices
```

### 3. Run SkillMarket locally (zero API keys needed)

Requires **Node.js 22+** and **pnpm 9+**:

```bash
git clone https://github.com/Talljack/skill-market.git
cd skill-market
pnpm install
pnpm dev
```

Open `http://localhost:3000`. All 214+ skills under `./skills/` load immediately from disk.

## Architecture

```mermaid
flowchart LR
    Repo["skills/ (214+ SKILL.md + references/ + scripts/)"] --> Registry["Skill Registry (1h Git Trees Cache)"]
    Cron["Daily GitHub Action + DeepSeek"] --> Queue["data/skill-candidates.json & data/mcp-candidates.json"]
    Queue --> Admin["/admin Review & MCP Console"]
    Admin -->|"Atomic Git Data API Commit"| Repo
    Registry --> UI["Catalog, Starter Packs & In-Page File Explorer"]
    Registry --> MCP["Remote Streamable HTTP MCP (/api/mcp)"]
    MCP --> Agents["Claude Code / Codex / Cursor / Antigravity"]
```

## API & MCP Endpoints

| Endpoint                    | Method         | Description                                                                                     |
| :-------------------------- | :------------- | :---------------------------------------------------------------------------------------------- |
| `/api/mcp`                  | `GET` / `POST` | Stateless Streamable HTTP MCP (`2025-03-26`): 3 public read tools + 5 authenticated admin tools |
| `/api/skills`               | `GET`          | List all 214+ skills with bilingual summaries, hot scores, categories, and install commands     |
| `/api/skills/[slug]`        | `GET`          | Fetch full parsed `SKILL.md`, headings TOC, and bundled files                                   |
| `/api/skills/[slug]/files`  | `GET`          | List or read nested bundled files (`references/*`, `scripts/*`) safely                          |
| `/api/skills/[slug]/raw`    | `GET`          | Download raw `text/markdown` content of `SKILL.md`                                              |
| `/api/skills/publish`       | `POST`         | Community submission (opens review PR) or direct publish with `SKILL_MARKET_ADMIN_TOKEN`        |
| `/api/admin/quick-add`      | `POST`         | Maintainer 1-click atomic full-directory import from any public GitHub URL                      |
| `/api/admin/candidates`     | `GET`          | Daily DeepSeek-scored GitHub skill candidate queue                                              |
| `/api/admin/mcp-candidates` | `GET` / `POST` | Daily DeepSeek-scored trending GitHub MCP server radar                                          |
| `/api/health`               | `GET`          | Service health check                                                                            |

<details>
<summary><strong>Configuration, Environment Variables & Verification</strong></summary>

### Single-file configuration (`src/config/site.ts`)

Customize brand identity, domain, theme preset (`obsidian`, `claude`, `linear`, `emerald`), default locale (`en` / `zh`), and `skillMarket.githubRepo` in [`src/config/site.ts`](./src/config/site.ts).

### Optional environment variables

| Variable                     | Required | Purpose                                                                        |
| :--------------------------- | :------: | :----------------------------------------------------------------------------- |
| `NEXT_PUBLIC_APP_URL`        | Optional | Canonical URL used in install commands, MCP endpoints, and OG metadata         |
| `SKILL_MARKET_GITHUB_REPO`   | Optional | Override default `Talljack/skill-market` repository (`owner/repo`)             |
| `SKILL_MARKET_GITHUB_BRANCH` | Optional | Target Git branch (default: `main`)                                            |
| `GITHUB_TOKEN`               | Optional | Enable live GitHub sync, community PR submissions, and atomic `/admin` commits |
| `SKILL_MARKET_ADMIN_TOKEN`   | Optional | Unlock `/admin`, direct publish, and the 5 authenticated Admin MCP tools       |
| `DEEPSEEK_API_KEY`           | Optional | GitHub Actions secret for daily Skill & MCP discovery and scoring              |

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
