export type PlanId = "free" | "pro" | "lifetime";
export type SkuId = "monthly" | "yearly" | "lifetime" | "credits_500";
export type PaymentProvider = "stripe" | "creem" | "lemonsqueezy";
export type ThemePreset = "obsidian" | "claude" | "linear" | "emerald";

export interface SkuDefinition {
  id: SkuId;
  mode: "subscription" | "payment";
  priceCents: number;
  currency: "usd";
  interval?: "month" | "year";
  creditsGranted: number;
  planGranted?: PlanId;
  envPriceKey: string;
  popular?: boolean;
}

export interface AiPreset {
  id: string;
  creditCost: number;
  maxTokens: number;
  temperature: number;
  systemPrompt: string;
  name: { en: string; zh: string };
  description: { en: string; zh: string };
  placeholder: { en: string; zh: string };
  samplePrompt: { en: string; zh: string };
}

export interface ChangelogEntry {
  version: string;
  date: string;
  title: { en: string; zh: string };
  highlights: { en: string[]; zh: string[] };
}

export const siteConfig = {
  /**
   * 1. Brand Identity & Icon Config
   * Switch `icon.type` between "letter" (monogram), "image" (custom logo URL in /public), or "svg".
   */
  brand: {
    name: "SkillMarket",
    slug: "skill-market",
    domain: "https://skills.indiehackers.cv",
    supportEmail: "hello@talljack.dev",
    twitterHandle: "@Talljackcv",
    githubRepo: "https://github.com/Talljack/skill-market",
    icon: {
      type: "letter" as "letter" | "image",
      letter: "S",
      imageUrl: "/images/logo.png",
    },
  },

  /**
   * 1b. Personal Skill Market Registry Config (GitHub-backed + Local fallback)
   */
  skillMarket: {
    githubRepo: "Talljack/skill-market",
    branch: "main",
    skillsPath: "skills",
    ownerHandle: "Talljack",
    featuredSlugs: [
      "first-principles",
      "a-philosophy-of-software-design",
      "taste-skill",
      "impeccable",
      "archify",
      "api-and-interface-design",
      "security-audit",
      "docker-compose-patterns",
      "gstack-autoplan",
      "improve-codebase-architecture",
      "vercel-react-best-practices",
      "supabase-postgres-best-practices",
      "ui-ux-pro-max",
      "ai-seo",
    ] as readonly string[],
  },

  /**
   * 2. Theme & Multi-Language (i18n) Config
   * Presets: "obsidian" (Vercel/Cursor), "claude" (Warm Editorial), "linear" (Glacial Indigo), "emerald" (Supabase)
   */
  theme: {
    defaultMode: "dark" as "dark" | "light" | "system",
    preset: "obsidian" as ThemePreset,
    allowToggle: true,
    allowPresetSwitcher: true,
  },
  i18n: {
    enabled: true,
    defaultLocale: "zh" as "en" | "zh",
    locales: ["en", "zh"] as const,
  },

  /**
   * 3. Authentication Providers Config
   * Toggle any login method on/off; AuthModal & /login adapt automatically.
   */
  auth: {
    enabled: false,
    providers: {
      google: true,
      github: true,
      emailMagicLink: true,
      emailPassword: true,
    },
    demoModeFallback: true,
  },

  /**
   * 4. Billing & Payments Config
   */
  billing: {
    enabled: false,
    provider: "stripe" as PaymentProvider,
    currency: "usd" as const,
    refundGuaranteeDays: 7,
    allowPromotionCodes: true,
  },

  /**
   * 5. Analytics & Monitoring Config
   * Leave env vars blank to keep zero third-party scripts loaded.
   * Set `enableFunnelEvents: true` to forward custom conversion events via `trackEvent()`.
   */
  monitoring: {
    healthCheckEnabled: true,
    clientErrorReporting: true,
    structuredLogs: true,
    enableFunnelEvents: false,
    plausibleDomain: process.env.NEXT_PUBLIC_PLAUSIBLE_DOMAIN || "",
    gaMeasurementId: process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID || "",
    umamiWebsiteId: process.env.NEXT_PUBLIC_UMAMI_WEBSITE_ID || "",
    umamiScriptUrl: process.env.NEXT_PUBLIC_UMAMI_SCRIPT_URL || "https://cloud.umami.is/script.js",
    clarityProjectId: process.env.NEXT_PUBLIC_CLARITY_PROJECT_ID || "",
  },

  /**
   * 6. Modular Feature Flags — turn any SaaS subsystem on/off in 1 boolean
   */
  features: {
    aiStudio: false,
    agentSearch: false,
    floatingAgentChat: false,
    apiKeys: false,
    storageUploads: false,
    adminConsole: true,
    newsletter: false,
    roiCalculator: false,
    testimonials: false,
    blog: false,
    changelog: false,
    cookieConsent: false,
  },

  /**
   * 7. Quotas & Agent Search Settings
   */
  quotas: {
    guestDailyLimit: 2,
    freeDailyLimit: 10,
    proDailyLimit: 100,
    signupBonusCredits: 50,
    maxPromptLength: 4000,
  },
  agentSearch: {
    creditCost: 2,
    maxSources: 5,
    sampleQueries: {
      en: [
        "Compare Stripe vs Lemon Squeezy vs Creem for a global AI SaaS",
        "Best practices for atomic credit ledgers in Supabase Postgres",
        "How to prevent double-fulfillment in Stripe webhooks",
      ],
      zh: [
        "对比 Stripe、Creem 与 Lemon Squeezy 在出海 AI SaaS 中的优劣",
        "Supabase Postgres 如何实现高并发原子积分扣费与退款",
        "Stripe Webhook 幂等履约与终身会员防误降级最佳实践",
      ],
    },
  },

  /**
   * 8. Pricing SKUs (Single Source of Truth for UI + Server Checkout + Webhooks)
   */
  skus: {
    monthly: {
      id: "monthly",
      mode: "subscription",
      priceCents: 900,
      currency: "usd",
      interval: "month",
      creditsGranted: 1000,
      planGranted: "pro",
      envPriceKey: "STRIPE_PRICE_MONTHLY",
    },
    yearly: {
      id: "yearly",
      mode: "subscription",
      priceCents: 5900,
      currency: "usd",
      interval: "year",
      creditsGranted: 15000,
      planGranted: "pro",
      envPriceKey: "STRIPE_PRICE_YEARLY",
      popular: true,
    },
    lifetime: {
      id: "lifetime",
      mode: "payment",
      priceCents: 9900,
      currency: "usd",
      creditsGranted: 50000,
      planGranted: "lifetime",
      envPriceKey: "STRIPE_PRICE_LIFETIME",
    },
    credits_500: {
      id: "credits_500",
      mode: "payment",
      priceCents: 500,
      currency: "usd",
      creditsGranted: 500,
      envPriceKey: "STRIPE_PRICE_CREDITS_500",
    },
  } satisfies Record<SkuId, SkuDefinition>,

  /**
   * 9. Built-in AI Workflow Presets (Tailored for Personal Skill Engineering)
   */
  presets: [
    {
      id: "skill-author",
      creditCost: 1,
      maxTokens: 1200,
      temperature: 0.45,
      systemPrompt:
        "You are an expert Agent Skill designer for Claude Code, Codex, and Antigravity. Given a workflow idea, output a clean, ready-to-publish SKILL.md with YAML frontmatter (name, description, category, version, tags) and concise, actionable SOP instructions with trigger conditions, step-by-step commands, and guardrails. Respond in the user's language.",
      name: { en: "Skill Author", zh: "Skill 生成器" },
      description: {
        en: "Draft a production-ready SKILL.md with frontmatter, triggers, and SOP steps.",
        zh: "根据工作流需求一键生成规范的 SKILL.md（含 Frontmatter、触发条件与执行步骤）。",
      },
      placeholder: {
        en: "Describe the agent workflow or domain SOP you want to package as a Skill...",
        zh: "描述你想封装成 Agent Skill 的高频工作流、工具链或排查步骤……",
      },
      samplePrompt: {
        en: "Create a Skill for reviewing Next.js App Router pull requests, checking Server/Client boundaries, RLS policies, and Biome lint rules.",
        zh: "生成一个用于审查 Next.js App Router PR 的 Skill，重点检查 Server/Client 边界、Supabase RLS 权限与零警告 Biome 规范。",
      },
    },
    {
      id: "skill-reviewer",
      creditCost: 2,
      maxTokens: 1100,
      temperature: 0.2,
      systemPrompt:
        "You are a principal Agent Skill reviewer. Audit the given SKILL.md for trigger ambiguity, prompt bloat, missing edge-case guardrails, and unsafe shell/secret handling. Return findings ranked by P0/P1/P2 with concrete diff-style fixes. Respond in the user's language.",
      name: { en: "Skill Auditor", zh: "Skill 质量审计" },
      description: {
        en: "Audit trigger clarity, token bloat, safety guardrails, and deterministic steps.",
        zh: "检查 Skill 触发词是否模糊、指令是否冗余，以及是否存在越权或密钥泄露风险。",
      },
      placeholder: {
        en: "Paste a SKILL.md draft to audit for clarity, safety, and token efficiency...",
        zh: "粘贴一段 SKILL.md 草稿，检查清晰度、安全边界与上下文开销……",
      },
      samplePrompt: {
        en: "Audit a deployment Skill whose description is just 'deploy app' and runs raw git push --force without running tests first.",
        zh: "审计一个部署 Skill：它的 description 只写了 'deploy app'，且未运行测试就直接执行 git push --force。",
      },
    },
    {
      id: "skill-migrator",
      creditCost: 1,
      maxTokens: 1100,
      temperature: 0.3,
      systemPrompt:
        "You are an Agent Skill architect. Convert raw READMEs, runbooks, or ad-hoc prompts into a modular, cross-client SKILL.md compatible with Claude Code, Codex, and Antigravity. Keep instructions concise and deterministic. Respond in the user's language.",
      name: { en: "Runbook to Skill", zh: "文档转 Skill" },
      description: {
        en: "Convert existing runbooks, scripts, or prompts into standard SKILL.md format.",
        zh: "将现有运维手册、README 或零散 Prompt 转换为三端通用的标准 SKILL.md。",
      },
      placeholder: {
        en: "Paste an existing README, SOP, or prompt you want to convert into SKILL.md...",
        zh: "粘贴已有的 README、操作手册或 Prompt，转换为标准 SKILL.md……",
      },
      samplePrompt: {
        en: "Convert our database backup runbook (pg_dump -> gzip -> verify checksum -> upload) into a reusable Agent Skill.",
        zh: "把我们的数据库备份手册（pg_dump -> gzip -> 校验 sha256 -> 上传归档）转换为可复用的 Agent Skill。",
      },
    },
  ] satisfies AiPreset[],

  /**
   * 10. Public Changelog Entries (shown at /changelog when features.changelog = true)
   */
  changelog: [
    {
      version: "v1.0.0",
      date: "2026-12-23",
      title: {
        en: "Personal Skill Market Launch (GitHub Registry + AI Studio)",
        zh: "个人 Skill Market 正式上线（GitHub 同步仓库 + AI 编写工作台）",
      },
      highlights: {
        en: [
          "GitHub-backed Skill Registry reading skills/<slug>/SKILL.md via GITHUB_TOKEN with instant local fallback",
          "One-click install commands for ~/.agents/skills (curl), npx skills add, and raw Markdown API",
          "Online Skill Publisher (/publish) and AI Skill Author/Auditor workbench (/app)",
        ],
        zh: [
          "基于 GitHub Contents API 的个人 Skill 仓库同步（支持 GITHUB_TOKEN 实时读写与本地零配置兜底）",
          "支持 ~/.agents/skills 一键 curl 安装、npx skills add 与 Raw SKILL.md 直链",
          "内置在线 Skill 发布页 (/publish) 与 AI Skill 编写/审计工作台 (/app)",
        ],
      },
    },
  ] satisfies ChangelogEntry[],
} as const;

export function getSku(sku: string): SkuDefinition | null {
  if (sku in siteConfig.skus) {
    return siteConfig.skus[sku as SkuId];
  }
  return null;
}

export function getPreset(presetId: string): AiPreset {
  return siteConfig.presets.find((p) => p.id === presetId) ?? siteConfig.presets[0];
}
