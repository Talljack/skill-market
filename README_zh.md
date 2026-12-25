<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="./docs/hero-banner-dark.svg" />
  <source media="(prefers-color-scheme: light)" srcset="./docs/hero-banner-light.svg" />
  <img alt="SkillMarket — 开源 AI Agent Skills 技能市场与远程 MCP" src="./docs/hero-banner-dark.svg" width="100%" />
</picture>

<br />

**开源 AI Agent Skills 技能市场与零安装 Remote HTTP MCP —— 在线检索、页内预览、组合包批量安装并管理 214+ 个精选 `SKILL.md` 技能（覆盖 12 大工程与设计分类），开箱适配 Claude Code、Codex、Cursor、OpenCode 与 Antigravity。**

[English](./README.md) · **简体中文**

[![Live Demo](https://img.shields.io/badge/在线体验-Vercel-000000?style=flat-square&logo=vercel)](https://skills.indiehackers.cv)
[![Skills](https://img.shields.io/badge/Skills-214+-orange?style=flat-square)](./skills)
[![Remote MCP](https://img.shields.io/badge/MCP-Streamable_HTTP-10b981?style=flat-square)](https://skills.indiehackers.cv/api/mcp)
[![Next.js 16](https://img.shields.io/badge/Next.js-16.5-000000?style=flat-square&logo=next.js)](https://nextjs.org)
[![License: MIT](https://img.shields.io/badge/License-MIT-222222?style=flat-square)](./LICENSE)

[**访问线上市场 →**](https://skills.indiehackers.cv) · [**浏览全部 214+ 技能 →**](https://skills.indiehackers.cv/skills) · [**Remote MCP 端点 →**](https://skills.indiehackers.cv/api/mcp) · [**一键部署到 Vercel ▲**](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2FTalljack%2Fskill-market)

</div>

<br />

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./docs/screenshots/hero-dark.png" />
    <source media="(prefers-color-scheme: light)" srcset="./docs/screenshots/hero-light.png" />
    <img alt="SkillMarket 明暗双主题首页实拍" src="./docs/screenshots/hero-dark.png" width="100%" />
  </picture>
</p>

## 为什么做 SkillMarket

把两百多个 Skills 全塞进本地 `~/.agents/skills/` 会撑爆 Agent 上下文，而散落在 GitHub 文件夹里的 `SKILL.md` 又难以按场景检索、预览附属参考文件并一键同步到多端工具。

SkillMarket 把标准的 `skills/<slug>/SKILL.md` Git 仓库直接变成一个**无需数据库即可运行**的中英双语技能市场 + **无状态 Remote Streamable HTTP MCP 服务**：

| 能力维度                    | SkillMarket                                                                                                               | 纯 GitHub 仓库     |
| :-------------------------- | :------------------------------------------------------------------------------------------------------------------------ | :----------------- |
| **双语检索与榜单**          | `⌘K` 秒搜、12 大分类、Hot 热度榜、站长推荐、最新上架、全量中文精炼简介                                                    | 只能手动点文件夹   |
| **组合包与多选批量装**      | 4 大场景组合包 + 卡片多选悬浮栏，一条 `npx skills add` 批量装齐                                                           | 逐个复制粘贴       |
| **零安装 Remote MCP**       | 一行命令直连 `/api/mcp`，Agent 按需搜索并拉取 `SKILL.md` 与附属脚本，不占本地上下文                                       | 无                 |
| **页内附属文件预览 & OG**   | 详情页直接切换预览 `SKILL.md`、`references/*` 与 `scripts/*`，每个 Skill 自动生成 `1200×630` 分享海报                     | 需跳转 GitHub 查看 |
| **每日 AI 挖掘 & `/admin`** | 每日定时 GitHub Action + DeepSeek 自动挖掘热门 Skill 与 MCP Server，后台一键整目录原子上架，并支持通过 Admin MCP 对话管理 | 纯人工维护         |

<p align="center">
  <img alt="SkillMarket 技能详情页与一键安装命令" src="./docs/screenshots/skill-detail-dark.png" width="100%" />
</p>

## 快速上手

### 1. 零安装直连 Remote HTTP MCP（推荐）

无需在本地下载 214 个目录，让 Claude Code / Cursor / Codex 在遇到难题时按需检索与加载：

```bash
# 公开只读接入（开放 search_skills、get_skill、list_skill_packs）
claude mcp add --transport http skill-market https://skills.indiehackers.cv/api/mcp

# 站长管理接入（带 Admin Token 自动解锁对话上架、审核候选、下架删除与每日 MCP 雷达）
claude mcp add --transport http skill-market-admin https://skills.indiehackers.cv/api/mcp \
  --header "Authorization: Bearer <SKILL_MARKET_ADMIN_TOKEN>"
```

Cursor / Windsurf `mcp.json` 配置示例：

```json
{
  "mcpServers": {
    "skill-market": {
      "url": "https://skills.indiehackers.cv/api/mcp"
    }
  }
}
```

### 2. 或通过 `npx skills` 一键安装到本地

```bash
# 安装单个技能（完整拉取 SKILL.md + references + scripts）
npx skills add Talljack/skill-market --skill "First Principles Thinking"

# 一条命令批量安装「全栈 Next.js 必备包」
npx skills add Talljack/skill-market --skill vercel-react-best-practices nextjs-app-router-patterns typescript-advanced-types tailwind-design-system supabase-postgres-best-practices better-auth-best-practices
```

### 3. 本地运行（无需任何 API Key）

环境要求：**Node.js 22+** 与 **pnpm 9+**：

```bash
git clone https://github.com/Talljack/skill-market.git
cd skill-market
pnpm install
pnpm dev
```

访问 `http://localhost:3000`，`./skills/` 目录下的 214+ 个技能会直接从本地加载。

## 系统架构

```mermaid
flowchart LR
    Repo["skills/ (214+ SKILL.md + references/ + scripts/)"] --> Registry["技能注册中心 (1 小时 Git Trees 缓存)"]
    Cron["每日 GitHub Action + DeepSeek"] --> Queue["data/skill-candidates.json & data/mcp-candidates.json"]
    Queue --> Admin["/admin 审核与 MCP 控制台"]
    Admin -->|"Git Data API 原子提交"| Repo
    Registry --> UI["市场目录、组合包与页内附属文件预览"]
    Registry --> MCP["Remote Streamable HTTP MCP (/api/mcp)"]
    MCP --> Agents["Claude Code / Codex / Cursor / Antigravity"]
```

## API 与 MCP 接口说明

| 接口路径                    | 方法           | 说明                                                                              |
| :-------------------------- | :------------- | :-------------------------------------------------------------------------------- |
| `/api/mcp`                  | `GET` / `POST` | 无状态 Streamable HTTP MCP（`2025-03-26`）：3 个公开只读工具 + 5 个站长管理写工具 |
| `/api/skills`               | `GET`          | 获取全部 214+ 技能列表、中文摘要、热度、分类与安装命令                            |
| `/api/skills/[slug]`        | `GET`          | 获取单个技能的解析内容、目录大纲与附带文件列表                                    |
| `/api/skills/[slug]/files`  | `GET`          | 列出或安全读取技能目录内的附属文件（`references/*`、`scripts/*`）                 |
| `/api/skills/[slug]/raw`    | `GET`          | 下载原始 `text/markdown` 格式的 `SKILL.md`                                        |
| `/api/skills/publish`       | `POST`         | 普通用户投稿自动创建审核 PR，或维护者凭 `SKILL_MARKET_ADMIN_TOKEN` 直发 `main`    |
| `/api/admin/quick-add`      | `POST`         | 站长贴链接一键整目录原子导入上架                                                  |
| `/api/admin/candidates`     | `GET`          | 每日 DeepSeek 评分的 GitHub 候选 Skill 队列                                       |
| `/api/admin/mcp-candidates` | `GET` / `POST` | 每日 DeepSeek 评分的热门 GitHub MCP Server 挖掘雷达                               |
| `/api/health`               | `GET`          | 服务健康检查                                                                      |

<details>
<summary><strong>站点配置、环境变量与本地校验</strong></summary>

### 单文件配置（`src/config/site.ts`）

在 [`src/config/site.ts`](./src/config/site.ts) 中统一修改品牌名称、域名、主题预设（`obsidian` / `claude` / `linear` / `emerald`）、默认语言（`en` / `zh`）以及 `skillMarket.githubRepo`。

### 可选环境变量

| 变量名                       | 是否必填 | 用途说明                                                         |
| :--------------------------- | :------: | :--------------------------------------------------------------- |
| `NEXT_PUBLIC_APP_URL`        |   可选   | 用于生成安装命令、MCP 端点与 OG 元数据的正式域名                 |
| `SKILL_MARKET_GITHUB_REPO`   |   可选   | 覆盖默认的 `Talljack/skill-market` 仓库（`owner/repo`）          |
| `SKILL_MARKET_GITHUB_BRANCH` |   可选   | 目标 Git 分支（默认：`main`）                                    |
| `GITHUB_TOKEN`               |   可选   | 开启 GitHub API 同步、普通用户投稿自动建 PR 及 `/admin` 原子提交 |
| `SKILL_MARKET_ADMIN_TOKEN`   |   可选   | 解锁 `/admin` 后台、直发权限与 5 个站长管理 MCP 工具             |
| `DEEPSEEK_API_KEY`           |   可选   | GitHub Actions 密钥，用于每日 Skill 与 MCP 自动挖掘与打分        |

### 全量校验命令

```bash
# 运行全部 5 道门禁：静态安全审计、Biome 检查、TypeScript、单元测试、Next.js 构建
pnpm verify

# 仅运行单元测试
pnpm test
```

</details>

## 开源协议

[MIT](./LICENSE) © 2026 [Talljack](https://github.com/Talljack)
