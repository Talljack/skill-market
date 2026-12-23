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
    domain: "https://skillmarket.talljack81.dev",
    supportEmail: "hello@talljack81.dev",
    twitterHandle: "@skillmarket",
    githubRepo: "https://github.com/Talljack/shipzero",
    icon: {
      type: "letter" as "letter" | "image",
      letter: "S",
      imageUrl: "/images/logo.png",
    },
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
    defaultLocale: "en" as "en" | "zh",
    locales: ["en", "zh"] as const,
  },

  /**
   * 3. Authentication Providers Config
   * Toggle any login method on/off; AuthModal & /login adapt automatically.
   */
  auth: {
    enabled: true,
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
    enabled: true,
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
    aiStudio: true,
    agentSearch: false,
    floatingAgentChat: false,
    apiKeys: true,
    storageUploads: false,
    adminConsole: true,
    newsletter: true,
    roiCalculator: false,
    testimonials: false,
    blog: true,
    changelog: true,
    cookieConsent: true,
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
   * 9. Built-in AI Workflow Presets
   */
  presets: [
    {
      id: "saas-copy",
      creditCost: 1,
      maxTokens: 900,
      temperature: 0.7,
      systemPrompt:
        "You are a sharp B2B & indie SaaS positioning strategist. Produce crisp, direct, benefit-led landing page copy (headline, 1-sentence subtitle, 3 concrete value bullets, and 1 CTA) with zero fluff or generic buzzwords. Respond in the same language as the user's input.",
      name: { en: "Positioning & Copy", zh: "定位与文案" },
      description: {
        en: "Turn a raw product idea into sharp headline, subhead, and conversion bullets.",
        zh: "将粗糙的产品想法提炼为高转化标题、副标题与核心卖点。",
      },
      placeholder: {
        en: "Describe your product, audience, and the main problem it solves...",
        zh: "描述你的产品、目标用户以及它解决的核心痛点……",
      },
      samplePrompt: {
        en: "An AI invoice reconciler for freelance designers that matches Stripe payouts to PDF receipts in 10 seconds.",
        zh: "一款面向独立设计师的 AI 发票对账工具，10 秒内自动匹配 Stripe 收款与 PDF 凭证。",
      },
    },
    {
      id: "sql-architect",
      creditCost: 2,
      maxTokens: 1100,
      temperature: 0.2,
      systemPrompt:
        "You are a senior PostgreSQL and Supabase architect. Output clean, production-safe SQL tables with primary keys, foreign keys, useful indexes, and Row-Level Security (RLS) policies. Keep explanations concise and respond in the user's language.",
      name: { en: "Postgres Schema", zh: "数据库建模" },
      description: {
        en: "Generate normalized Supabase tables, indexes, and RLS policies from plain text.",
        zh: "用自然语言生成规范的 Supabase 表结构、索引与 RLS 权限策略。",
      },
      placeholder: {
        en: "Describe the entities, relationships, and access rules you need...",
        zh: "描述你需要的业务实体、表关系和权限隔离要求……",
      },
      samplePrompt: {
        en: "Multi-workspace webhook delivery log with retry attempts, payload hash, and owner-only RLS.",
        zh: "一个支持重试记录、请求体哈希校验和仅所有者可读 RLS 的 Webhook 投递日志表。",
      },
    },
    {
      id: "code-audit",
      creditCost: 2,
      maxTokens: 1100,
      temperature: 0.25,
      systemPrompt:
        "You are a principal full-stack security and performance reviewer. Identify concrete security risks, race conditions, or architectural bottlenecks, ranked by severity (P0, P1, P2), with minimal fixed code snippets. Respond in the user's language.",
      name: { en: "Security & Code Audit", zh: "代码安全审计" },
      description: {
        en: "Spot auth leaks, billing race conditions, and N+1 queries before production.",
        zh: "上线前排查鉴权漏洞、支付并发竞态与性能瓶颈。",
      },
      placeholder: {
        en: "Paste an API route, SQL query, or webhook handler to audit...",
        zh: "粘贴一段 API 路由、SQL 查询或 Webhook 处理逻辑进行审计……",
      },
      samplePrompt: {
        en: "Audit a Stripe webhook handler that updates user plan = 'pro' on checkout.session.completed without checking order status.",
        zh: "审计一个 Stripe Webhook：收到 checkout.session.completed 后直接把用户设为 pro，但没有校验订单幂等状态。",
      },
    },
  ] satisfies AiPreset[],

  /**
   * 10. Public Changelog Entries (shown at /changelog when features.changelog = true)
   */
  changelog: [
    {
      version: "v1.3.0",
      date: "2026-12-22",
      title: {
        en: "Config-Driven Architecture, Observability & Floating Agent",
        zh: "全量配置化架构、监控容错与右下角悬浮 Agent",
      },
      highlights: {
        en: [
          "Centralized toggles for brand icons, theme, i18n, auth providers, billing, monitoring, and AI modules in site.ts",
          "Added global floating Agent Chat widget with multi-turn streaming and live search toggle",
          "Added branded Error Boundaries, structured logger, Plausible/GA analytics hook, Feedback API, and Cookie banner",
        ],
        zh: [
          "在 site.ts 集中管理品牌图标、主题、多语言、登录方式、支付、监控与所有功能模块开关",
          "新增全局右下角悬浮 Agent Chat，支持多轮流式对话与一键联网检索",
          "补齐全局 Error Boundary、结构化日志、Plausible/GA 统计、用户反馈接口与 Cookie 合规条",
        ],
      },
    },
    {
      version: "v1.2.0",
      date: "2026-12-22",
      title: {
        en: "Optional Agent Search & Full-Stack Supabase Suite",
        zh: "可选 Agent 联网搜索与完整 Supabase 全栈套件",
      },
      highlights: {
        en: [
          "Multi-step Agent Search (/search) with query decomposition, Tavily retrieval, inline citations, and follow-ups",
          "Versioned Supabase migrations, Realtime credit sync, Storage uploads, personal API keys (/api/v1/generate), and Admin Console",
        ],
        zh: [
          "新增多步 Agent 联网搜索 (/search)，支持拆解检索、Tavily 接入、内联引用与继续追问",
          "补齐 Supabase 版本化迁移、Realtime 实时积分同步、Storage 文件上传、个人 API 密钥与 Admin 后台",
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
