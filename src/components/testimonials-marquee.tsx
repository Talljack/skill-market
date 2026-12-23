"use client";

import { useI18n } from "@/lib/i18n/provider";

interface Testimonial {
  name: string;
  role: string;
  initials: string;
  quoteEn: string;
  quoteZh: string;
  metric: string;
}

const ROW_ONE: Testimonial[] = [
  {
    name: "Linus Chen",
    role: "Founder, QueryCraft AI",
    initials: "LC",
    quoteEn:
      "Replaced three weeks of auth, credit ledger, and Stripe webhook boilerplate. We shipped paid Pro plans in 48 hours.",
    quoteZh: "直接省掉三周的鉴权、积分账本和 Stripe 回调开发，48 小时就上线了正式付费版。",
    metric: "Shipped in 48h",
  },
  {
    name: "Elena Rostova",
    role: "Indie Hacker, DeckPulse",
    initials: "ER",
    quoteEn:
      "The automatic credit refund on upstream LLM timeouts and Lifetime buyer protection saved us from painful support tickets.",
    quoteZh: "模型超时自动退积分加上终身会员防降级保护，彻底帮我们消除了最头疼的账单客诉。",
    metric: "0 billing tickets",
  },
  {
    name: "Kenji Sato",
    role: "CTO, DocuFlow",
    initials: "KS",
    quoteEn:
      "Having versioned Supabase migrations, Storage RLS, and personal /api/v1 keys already wired meant our team focused purely on prompts.",
    quoteZh:
      "Supabase 迁移脚本、Storage RLS 和对外 API Key 都已经打通，团队可以 100% 聚焦在 AI 核心效果。",
    metric: "60+ hrs saved",
  },
  {
    name: "Maya Patel",
    role: "Creator, PromptForge",
    initials: "MP",
    quoteEn:
      "Bilingual zh/en switching with automated key-parity tests let us launch simultaneously on Product Hunt and V2EX.",
    quoteZh: "自带中英双语字典和键位对齐单测，让我们同一天同步发了 Product Hunt 和 V2EX。",
    metric: "2x launch reach",
  },
];

const ROW_TWO: Testimonial[] = [
  {
    name: "David Wu",
    role: "Founder, ClipScribe",
    initials: "DW",
    quoteEn:
      "Zero-config Demo Streaming mode is genius. Every new engineer runs pnpm dev and tests the whole SaaS locally in 10 seconds.",
    quoteZh: "零配置演示流模式太顺手了，新成员拉下代码 pnpm dev 十秒就能体验全链路。",
    metric: "10s local setup",
  },
  {
    name: "Sofia Alvarez",
    role: "Lead Dev, SynthLegal",
    initials: "SA",
    quoteEn:
      "Supabase Realtime credit sync feels magical. As soon as Stripe Checkout completes, the navbar balance updates live.",
    quoteZh: "Supabase Realtime 积分同步体验非常丝滑，Stripe 付完款顶部余额立刻实时跳动。",
    metric: "Live Realtime",
  },
  {
    name: "Marcus Lind",
    role: "Solo Builder, ShipMetric",
    initials: "ML",
    quoteEn:
      "The built-in Admin Console and one-command bootstrap CLI let me spin up two micro-SaaS products from the exact same base.",
    quoteZh: "内置 Admin 后台和一键 bootstrap 换皮脚本，我已经基于同一套底座连发了两个微 SaaS。",
    metric: "2 SaaS shipped",
  },
  {
    name: "Chloe Park",
    role: "Product Engineer, VoxNote",
    initials: "CP",
    quoteEn:
      "Cleanest 390px mobile layout and dark-mode contrast I have seen in any Next.js starter. Zero horizontal scroll anywhere.",
    quoteZh: "见过最干净的 390px 移动端适配和暗色对比度，所有表格和弹窗在手机上都丝毫不乱。",
    metric: "390px verified",
  },
];

function Card({ item, isZh }: { item: Testimonial; isZh: boolean }) {
  return (
    <div className="w-[330px] sm:w-[370px] shrink-0 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--border-strong)] bg-[var(--bg-subtle)] text-xs font-bold text-[var(--text-primary)]">
            {item.initials}
          </div>
          <div className="min-w-0">
            <p className="text-sm font-bold text-[var(--text-primary)] truncate">{item.name}</p>
            <p className="text-xs text-[var(--text-secondary)] truncate">{item.role}</p>
          </div>
        </div>
        <span className="font-mono text-xs font-semibold text-[var(--text-secondary)] whitespace-nowrap shrink-0">
          {item.metric}
        </span>
      </div>
      <p className="mt-3.5 text-sm leading-relaxed text-[var(--text-secondary)]">
        {isZh ? item.quoteZh : item.quoteEn}
      </p>
    </div>
  );
}

export function TestimonialsMarquee() {
  const { locale } = useI18n();
  const isZh = locale === "zh";

  return (
    <section className="py-14 sm:py-18 overflow-hidden">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="max-w-2xl space-y-3">
          <h2 className="text-3xl font-bold tracking-tight text-[var(--text-primary)] sm:text-4xl">
            {isZh
              ? "为独立开发者与 AI 团队打造的生产底座"
              : "Built for builders shipping real AI products"}
          </h2>
          <p className="text-base text-[var(--text-secondary)]">
            {isZh
              ? "把反复踩坑的鉴权、计费、退费与部署工程一次打透。"
              : "Every billing edge case, RLS rule, and UX detail engineered for launch velocity."}
          </p>
        </div>
      </div>

      <div className="mt-10 space-y-4 marquee-mask">
        <div className="marquee-track gap-4">
          {[...ROW_ONE, ...ROW_ONE].map((item, idx) => (
            <Card key={`r1-${idx}`} item={item} isZh={isZh} />
          ))}
        </div>
        <div className="marquee-track-reverse gap-4">
          {[...ROW_TWO, ...ROW_TWO].map((item, idx) => (
            <Card key={`r2-${idx}`} item={item} isZh={isZh} />
          ))}
        </div>
      </div>
    </section>
  );
}
