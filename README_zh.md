<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="./docs/hero-banner-dark.svg" />
  <source media="(prefers-color-scheme: light)" srcset="./docs/hero-banner-light.svg" />
  <img alt="SkillMarket — 个人 AI Agent Skills 技能市场" src="./docs/hero-banner-dark.svg" width="100%" />
</picture>

<br />

**可自托管的个人 AI Agent Skills 技能市场 —— 在线浏览、搜索、预览并一键安装 22 个实战 `SKILL.md` 技能，开箱适配 Claude Code、Codex、Cursor、OpenCode 与 Antigravity。**

[English](./README.md) · **简体中文**

[![Live Demo](https://img.shields.io/badge/在线体验-Vercel-000000?style=flat-square&logo=vercel)](https://skills.indiehackers.cv)
[![Skills](https://img.shields.io/badge/Skills-110-orange?style=flat-square)](./skills)
[![Next.js 16](https://img.shields.io/badge/Next.js-16.5-000000?style=flat-square&logo=next.js)](https://nextjs.org)
[![License: MIT](https://img.shields.io/badge/License-MIT-222222?style=flat-square)](./LICENSE)

[**访问线上市场 →**](https://skills.indiehackers.cv) · [**浏览全部 110 个技能 →**](https://skills.indiehackers.cv/skills) · [**一键部署到 Vercel ▲**](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2FTalljack%2Fskill-market)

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

平时沉淀的 AI Agent Skills 散落在 GitHub 文件夹里，既不方便按分类检索和阅读渲染后的 `SKILL.md`，每次换电脑或换工具（Claude Code / Cursor / Codex / Antigravity）还得手动复制安装命令。

SkillMarket 把标准的 `skills/<slug>/SKILL.md` Git 仓库直接变成一个**无需数据库、无需 API Key 即可运行**的中英双语技能市场：

| 能力维度       | SkillMarket                                                              | 纯 GitHub 仓库   |
| :------------- | :----------------------------------------------------------------------- | :--------------- |
| **检索与分类** | 关键词实时搜索、5 大分类筛选、标签过滤、中英双语切换                     | 只能手动点文件夹 |
| **详情与目录** | 渲染 Markdown 正文、自动提取大纲目录、展示附带参考文件                   | 普通代码文件视图 |
| **一键安装**   | 自动生成 `npx skills add`、`curl`、Raw 接口与 `git sparse-checkout` 命令 | 手动拼接路径     |
| **零配置部署** | 默认直读本地 `./skills/` 目录；可选接 GitHub API 与 `/publish` 在线发布  | 仅静态文件       |

<p align="center">
  <img alt="SkillMarket 技能详情页与一键安装命令" src="./docs/screenshots/skill-detail-dark.png" width="100%" />
</p>

## 快速上手

### 1. 直接将技能安装到你的 AI 编程工具

```bash
# 交互式选择要安装的技能
npx skills add Talljack/skill-market

# 安装单个技能（例如 context-session-hygiene）
npx skills add Talljack/skill-market --skill context-session-hygiene

# 或通过 curl 直接拉取原始 SKILL.md
mkdir -p ~/.agents/skills/context-session-hygiene
curl -fsSL "https://skills.indiehackers.cv/api/skills/context-session-hygiene/raw" -o ~/.agents/skills/context-session-hygiene/SKILL.md
```

### 2. 本地运行（无需任何 API Key）

环境要求：**Node.js 22+** 与 **pnpm 9+**：

```bash
git clone https://github.com/Talljack/skill-market.git
cd skill-market
pnpm install
pnpm dev
```

访问 `http://localhost:3000`，`./skills/` 目录下的 22 个技能会自动加载。

### 3. 同步本机技能到市场仓库

将 `~/.agents/skills/<slug>` 中的任意技能一键复制到 `./skills/`：

```bash
pnpm skills:sync -- context-session-hygiene adversarial-tech-debate
```

## 系统架构

```mermaid
flowchart LR
    Repo["skills/ (SKILL.md + references/)"] --> Registry["技能注册中心 (src/lib/skills/registry.ts)"]
    GH["GitHub API (可选在线同步)"] -.-> Registry
    Registry --> Catalog["市场目录与详情页 (/skills)"]
    Registry --> API["REST 与 Raw 接口 (/api/skills)"]
    API --> Agents["Claude Code / Codex / Cursor / Antigravity"]
```

## 内置技能清单（22 个）

同步自 [`Talljack/my-skills`](https://github.com/Talljack/my-skills)，覆盖 5 大分类：

| 分类                         | 包含技能                                                                                                                                                                |
| :--------------------------- | :---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **AI Agents 与对抗评审 (6)** | `ai-agent-feature-playbook`、`app-ai-prompt-iterator`、`product-adversarial-council`、`adversarial-tech-debate`、`blog-adversarial-council`、`council-verdict-executor` |
| **架构与独立开发手册 (5)**   | `ios-indie-app-workflow`、`ios-indie-growth-playbook`、`saas-indie-growth-playbook`、`saas-stripe-billing-loop`、`saas-og-viral-assets`                                 |
| **效率与内容创作 (5)**       | `product-readme-writer`、`analogy-concept-explainer`、`indie-story-curator`、`indie-toolkit-curator`、`indie-content-repurposer`                                        |
| **工作流与跨模型协作 (4)**   | `context-session-hygiene`、`design-then-astra`、`gemini-to-deepseek`、`gemini-to-sol`                                                                                   |
| **安全与密钥治理 (2)**       | `saas-security-audit`、`keybox-secrets`                                                                                                                                 |

## API 接口说明

| 接口路径                 | 方法   | 说明                                                                           |
| :----------------------- | :----- | :----------------------------------------------------------------------------- |
| `/api/skills`            | `GET`  | 获取全部技能列表、分类、标签与安装命令                                         |
| `/api/skills/[slug]`     | `GET`  | 获取单个技能的解析内容、目录大纲与附带文件列表                                 |
| `/api/skills/[slug]/raw` | `GET`  | 下载原始 `text/markdown` 格式的 `SKILL.md`                                     |
| `/api/skills/publish`    | `POST` | 普通用户投稿自动创建审核 PR，或维护者凭 `SKILL_MARKET_ADMIN_TOKEN` 直发 `main` |
| `/api/health`            | `GET`  | 服务健康检查                                                                   |

<details>
<summary><strong>站点配置、环境变量与本地校验</strong></summary>

### 单文件配置（`src/config/site.ts`）

在 [`src/config/site.ts`](./src/config/site.ts) 中统一修改品牌名称、域名、主题预设（`obsidian` / `claude` / `linear` / `emerald`）、默认语言（`en` / `zh`）以及 `skillMarket.githubRepo`。

### 可选环境变量

| 变量名                       | 是否必填 | 用途说明                                                       |
| :--------------------------- | :------: | :------------------------------------------------------------- |
| `NEXT_PUBLIC_APP_URL`        |   可选   | 用于生成安装命令和 OG 元数据的正式域名                         |
| `SKILL_MARKET_GITHUB_REPO`   |   可选   | 覆盖默认的 `Talljack/skill-market` 仓库（`owner/repo`）        |
| `SKILL_MARKET_GITHUB_BRANCH` |   可选   | 目标 Git 分支（默认 `main`）                                   |
| `GITHUB_TOKEN`               |   可选   | 开启 GitHub API 同步、普通用户投稿自动建 PR 及 `/publish` 直发 |
| `SKILL_MARKET_ADMIN_TOKEN`   |   可选   | 维护者直发口令（填写后可跳过 PR 审核直接写入 `main`）          |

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
