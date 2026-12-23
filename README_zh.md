<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="./docs/hero-banner-dark.svg" />
  <source media="(prefers-color-scheme: light)" srcset="./docs/hero-banner-light.svg" />
  <img alt="ShipZero — 生产级 AI SaaS 建站模板" src="./docs/hero-banner-dark.svg" width="100%" />
</picture>

<br />

**把付费 AI SaaS 的上线周期从数周压到几天——开源、单文件配置驱动、专为 AI 编程代理打造的现代全栈模板。**

[English](./README.md) · **简体中文**

[![CI](https://github.com/Talljack/shipzero/actions/workflows/ci.yml/badge.svg)](https://github.com/Talljack/shipzero/actions/workflows/ci.yml)
[![Next.js 16.5](https://img.shields.io/badge/Next.js-16.5-000000?style=flat-square&logo=next.js)](https://nextjs.org)
[![AI SDK 7](https://img.shields.io/badge/AI_SDK-7.1-111111?style=flat-square)](https://sdk.vercel.ai)
[![pnpm](https://img.shields.io/badge/pnpm-9+-f69220?style=flat-square&logo=pnpm&logoColor=white)](https://pnpm.io)
[![License: MIT](https://img.shields.io/badge/License-MIT-222222?style=flat-square)](./LICENSE)

[**在线 Live Demo →**](https://shipzero.vercel.app) · [**一键使用此模板 ↗**](https://github.com/Talljack/shipzero/generate) · [**一键部署到 Vercel ▲**](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2FTalljack%2Fshipzero)

[1 分钟上手](#-1-分钟快速上手) · [界面实拍](#-界面实拍) · [对比优势](#-为什么选-shipzero) · [5 步定制](#-5-步改造成你的产品) · [Agent Skills](#-ai-原生工程规范)

</div>

<br />

<p align="center">
  <a href="https://shipzero.vercel.app">
    <img alt="ShipZero 实时交互演示 — 流式 AI 工作台、Agent 联网搜索、悬浮对话、明暗切换与支付" src="./docs/screenshots/demo.gif" width="100%" />
  </a>
</p>

> [!TIP]
> **10 秒在线试玩**：直接打开 [**shipzero.vercel.app**](https://shipzero.vercel.app) 或本地运行 `pnpm install && pnpm dev`（零密钥 Demo 模式），无需配置 Supabase、Stripe 或大模型 Key 即可体验完整流式 AI、联网搜索与支付流程。

## 界面实拍

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./docs/screenshots/hero-dark.png" />
    <source media="(prefers-color-scheme: light)" srcset="./docs/screenshots/hero-light.png" />
    <img alt="ShipZero 暗黑与浅色双主题真实首页工作台" src="./docs/screenshots/hero-dark.png" width="100%" />
  </picture>
</p>

<table>
  <tr>
    <td width="33%" valign="top">
      <img src="./docs/screenshots/search-dark.png" alt="多步 Agent 联网搜索" width="100%" />
      <br />
      <strong>Agent 联网搜索（<code>/search</code>）</strong><br />
      <sub>多步 NDJSON 推理轨迹、Tavily 实时网页检索、内联引用 <code>[1][2]</code> 与连续追问。</sub>
    </td>
    <td width="33%" valign="top">
      <img src="./docs/screenshots/pricing-dark.png" alt="Stripe 与 Creem 双支付定价页" width="100%" />
      <br />
      <strong>Stripe + Creem 双支付（<code>/pricing</code>）</strong><br />
      <sub>月付/年付/终身买断/积分加油包、幂等 Webhook 履约、续费积分发放与终身会员防误降级。</sub>
    </td>
    <td width="33%" valign="top">
      <img src="./docs/screenshots/dashboard-dark.png" alt="账户与账单工作台" width="100%" />
      <br />
      <strong>账户与 API 密钥（<code>/dashboard</code>）</strong><br />
      <sub>Realtime 实时积分、账单门户、SHA-256 个人 API 密钥（<code>/api/v1/generate</code>）、文件存储与 GDPR 数据导出/销号。</sub>
    </td>
  </tr>
</table>

## 为什么选 ShipZero

| 核心维度            |                     **ShipZero（MIT）**                     |       常见 $299 付费模板       | 裸 `create-next-app` |
| :------------------ | :---------------------------------------------------------: | :----------------------------: | :------------------: |
| **授权与成本**      |                     **免费开源（MIT）**                     |      $199 – $349 闭源授权      |         免费         |
| **技术栈新旧度**    |  **Next.js 16.5 · React 19 · AI SDK 7 · Zod 4 · Biome 2**   | 普遍停留在 Next 14/15 + ESLint |       空白项目       |
| **零密钥本地体验**  |            **开箱即用流式 AI + 搜索 + 悬浮对话**            |     需先配齐全部第三方 Key     |          无          |
| **全球支付闭环**    |          **Stripe + Creem MoR（自动代扣全球税）**           |       通常仅支持 Stripe        |          无          |
| **数据库安全防线**  |    **列级锁 `profiles` RLS + `FOR UPDATE` 原子积分 RPC**    |            基础 RLS            |          无          |
| **AI 编程原生适配** | **`create-shipzero` CLI + `AGENTS.md` + 4 套 Agent Skills** |               无               |          无          |

## 1 分钟快速上手

环境要求：**Node.js `>= 22`** 与 **`pnpm >= 9`**（`preinstall` 强制拦截 `npm` / `yarn`）。

### 使用内置 CLI 生成新项目（`create-shipzero`）

```bash
git clone https://github.com/Talljack/shipzero.git
cd shipzero
pnpm install

# 交互式脚手架向导
pnpm scaffold

# 或非交互一行生成（适合 AI Agent / CI 调用）
pnpm scaffold -- ../acme-ai \
  --name AcmeAI \
  --domain https://acmeai.dev \
  --email support@acmeai.dev \
  --billing stripe \
  --disable agentSearch,storageUploads \
  --yes
```

### 直接在当前仓库本地运行

```bash
pnpm install
pnpm dev            # 以零密钥 Demo 模式启动在 http://localhost:3000
pnpm env:check      # 一键诊断 7 大集成的 LIVE / DEMO 就绪状态
pnpm verify         # 5 道门禁：安全审计 + 0 警告 Biome + TS + 14 项单测 + Next 16 构建
pnpm test:smoke     # 对运行中的服务执行 HTTP 路由与 API 契约冒烟测试
```

## 系统架构

```mermaid
flowchart LR
  U["浏览器 / REST CLI"] --> P["Next.js 16 Proxy & 路由"]
  P --> G["输入护栏 + 滑动限流"]
  G --> DB["Supabase Postgres (RLS + 原子积分 RPC)"]
  G --> AI["Vercel AI SDK 7 (OpenAI / Claude / Gemini)"]
  P --> PAY["Stripe / Creem Webhooks"]
  PAY --> DB
  PAY --> MAIL["Resend 事务性 HTML 邮件"]
```

## 5 步改造成你的产品

1. **一键换品牌**：执行 `pnpm scaffold`（生成到新目录）或 `pnpm bootstrap -- --name AcmeAI --domain https://acmeai.dev`（原地改名）。所有 `localStorage` 与 Cookie Key 自动继承 `siteConfig.brand.slug`。
2. **裁剪与定价**：编辑 [`src/config/site.ts`](./src/config/site.ts)——按需关闭不需要的 `features`（12 项开关），选择 `billing.provider`（`stripe` | `creem`），替换为你的 `presets` 与 `skus`。
3. **更新双语文案**：同步修改 [`src/lib/i18n/en.ts`](./src/lib/i18n/en.ts) 与 [`src/lib/i18n/zh.ts`](./src/lib/i18n/zh.ts)（`pnpm test` 强制校验 100% 键名对齐）。
4. **接入真实服务**：复制 [`.env.example`](./.env.example) 为 `.env.local`，运行 `pnpm env:check` 体检并在 Supabase 执行 [`supabase/migrations/20250101000000_init.sql`](./supabase/migrations/20250101000000_init.sql)。
5. **验收上线**：运行 `pnpm verify`（0 报错、0 警告）后直接部署到 Vercel。

## AI 原生工程规范

ShipZero 内置 [`AGENTS.md`](./AGENTS.md)（软链为 [`CLAUDE.md`](./CLAUDE.md)）与 4 套项目级 Skills，让 Claude Code、Codex、Cursor、Antigravity 在改代码时自动遵守安全红线与 0 警告标准：

- [`saas-clone-and-launch`](./.agents/skills/saas-clone-and-launch/SKILL.md) — 6 步确定性清单：把 ShipZero 快速改造成你的细分领域 AI SaaS
- [`saas-ui-design`](./.agents/skills/saas-ui-design/SKILL.md) — 纯黑曜石/浅色语义 Token、WCAG AA 对比度与 390px 移动端适配规范
- [`saas-architecture-design`](./.agents/skills/saas-architecture-design/SKILL.md) — 零冗余功能边界、Supabase 列级 RLS 与支付防线设计
- [`saas-feature-implementation`](./.agents/skills/saas-feature-implementation/SKILL.md) — Next.js 16 / AI SDK 7 / Zod 4 路由实现模板与 5 门禁验收流程

<details>
<summary><strong>展开查看目录结构、环境变量清单与 5 道验收门禁</strong></summary>

```text
shipzero/
├── .agents/skills/          # 4 套项目内建 AI Skills
├── .github/workflows/       # 4-Job GitHub Actions CI + Dependabot + PR 模板
├── content/blog/            # 本地 Markdown SSG 博客 + Article JSON-LD
├── scripts/                 # create-saas.mjs CLI、bootstrap.mjs、verify.mjs、check-env.mjs、smoke-test.mjs
├── src/
│   ├── app/                 # Next.js 16 App Router 页面、API 路由、/llms.txt、/opengraph-image
│   ├── components/          # 纯黑曜石/浅色组件、LiveWorkbench、AgentSearch、FloatingChat、Pricing、Dashboard
│   ├── config/site.ts       # 品牌、定价 SKU、AI 预设与 12 个功能开关的单一配置源
│   ├── lib/                 # AI SDK 7、env.ts (Zod 4)、积分账本、Stripe/Creem、Resend、双语、统计
│   └── proxy.ts             # Next.js 16 请求代理（刷新 Supabase SSR Cookie）
├── supabase/                # 版本化迁移、同步 schema.sql、seed.sql、config.toml
├── tests/core.test.ts       # 14 项 Node 原生单元测试（双语、账本、Webhook、CLI、护栏）
└── biome.json               # 严格 0 警告 Biome 2 配置
```

**环境变量**（Demo 模式下全部可选，详见 [`.env.example`](./.env.example)）：

- **Supabase**：`NEXT_PUBLIC_SUPABASE_URL`、`NEXT_PUBLIC_SUPABASE_ANON_KEY`、`SUPABASE_SERVICE_ROLE_KEY`
- **大模型（任选其一）**：`OPENAI_API_KEY`、`ANTHROPIC_API_KEY` 或 `GOOGLE_GENERATIVE_AI_API_KEY`
- **支付**：`STRIPE_SECRET_KEY` + `STRIPE_WEBHOOK_SECRET`（或 `CREEM_API_KEY` + `CREEM_WEBHOOK_SECRET`）
- **可选扩展**：`TAVILY_API_KEY`、`RESEND_API_KEY`、`CRON_SECRET`、`ADMIN_EMAILS`、`NEXT_PUBLIC_GA_MEASUREMENT_ID`、`NEXT_PUBLIC_PLAUSIBLE_DOMAIN`、`NEXT_PUBLIC_UMAMI_WEBSITE_ID`、`NEXT_PUBLIC_CLARITY_PROJECT_ID`

**5 道自动化门禁（`pnpm verify`）**：

1. 静态安全与反模式审计（`scripts/verify.mjs`）
2. 严格 Biome 2 检查（`biome check --error-on-warnings .`）
3. TypeScript 严格类型检查（`tsc --noEmit`）
4. 14 项 Node 原生单元测试（`pnpm test`）
5. Next.js 16 Turbopack 生产构建（`next build`）

</details>

## 参与贡献与开源协议

欢迎提交 Issue 与 Pull Request，代码规范与提交格式请参考 [CONTRIBUTING.md](./CONTRIBUTING.md)。

本项目基于 [MIT License](./LICENSE) 开源。
