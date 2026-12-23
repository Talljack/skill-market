"use client";

import {
  Cpu,
  CreditCard,
  Database,
  Globe,
  KeyRound,
  Layers,
  ShieldCheck,
  Terminal,
} from "lucide-react";
import type React from "react";
import { useState } from "react";
import { siteConfig } from "@/config/site";
import { useI18n } from "@/lib/i18n/provider";
import { cn } from "@/lib/utils";

type NodeId = "studio" | "api" | "auth" | "core" | "llm" | "supabase" | "stripe";

function NodeButton({
  id,
  selected,
  onSelect,
  icon: Icon,
  label,
  accentClass,
}: {
  id: NodeId;
  selected: NodeId;
  onSelect: (id: NodeId) => void;
  icon: React.ElementType;
  label: string;
  accentClass: string;
}) {
  const isSelected = selected === id;
  return (
    <button
      type="button"
      onClick={() => onSelect(id)}
      className={cn(
        "group flex w-full items-center gap-3 rounded-xl border px-3.5 py-3 text-left transition-[border-color,background-color,transform] duration-150",
        isSelected
          ? "border-[var(--border-strong)] bg-[var(--bg-subtle)]"
          : "border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)]",
      )}
    >
      <span
        className={cn(
          "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-primary)]",
          accentClass,
        )}
      >
        <Icon className="h-4 w-4" />
      </span>
      <span className="text-sm font-semibold text-[var(--text-primary)] truncate">{label}</span>
    </button>
  );
}

export function AnimatedBeamPipeline() {
  const { locale } = useI18n();
  const isZh = locale === "zh";
  const [selected, setSelected] = useState<NodeId>("core");

  const nodeDetails: Record<NodeId, { title: string; metric: string; desc: string }> = {
    studio: {
      title: isZh ? "Web AI 工作台 (/app)" : "Web AI Studio (/app)",
      metric: "< 180ms TTFB",
      desc: isZh
        ? "支持 Markdown 实时流式渲染、代码高亮复制、流式中止与本地历史持久化。"
        : "Streams formatted Markdown with syntax-framed code copy, AbortController stop, and persisted history.",
    },
    api: {
      title: isZh ? "对外计费 REST API (/api/v1)" : "Metered REST API (/api/v1)",
      metric: "SHA-256 Bearer",
      desc: isZh
        ? "用户自助签发 ak_live_ 密钥，每次调用自动核验权限并原子扣减积分。"
        : "Scoped ak_live_ keys verify via SHA-256 hash and meter every request against the user's credit ledger.",
    },
    auth: {
      title: isZh ? "弹窗鉴权与风控网关" : "Modal Auth & Guardrails",
      metric: "0-credit reject",
      desc: isZh
        ? "Google / GitHub / 邮箱魔法链接 / 密码登录；非法或注入提示词在扣费前直接拦截。"
        : "OAuth, Magic Link, and Password auth; invalid or prompt-injection payloads are rejected with 0 credit loss.",
    },
    core: {
      title: isZh
        ? `${siteConfig.brand.name} 编排中枢`
        : `${siteConfig.brand.name} Orchestration Core`,
      metric: "Atomic RPC",
      desc: isZh
        ? "统一调度模型路由、原子扣费与异常自动退费，把复杂 SaaS 商业闭环封装成清晰接口。"
        : "Coordinates multi-provider streaming, atomic credit reservation, and automatic rollback on upstream errors.",
    },
    llm: {
      title: isZh ? "多模型路由 (OpenAI / Claude / Gemini)" : "Multi-LLM Router",
      metric: "3 Providers + Demo",
      desc: isZh
        ? "基于 Vercel AI SDK，通过单个环境变量自由切换模型，无 Key 自动降级演示流。"
        : "Powered by Vercel AI SDK. Switch models with one env var, with zero-key Demo Streaming built in.",
    },
    supabase: {
      title: isZh ? "Supabase 全栈底座" : "Supabase Postgres + Realtime + Storage",
      metric: "100% RLS Isolated",
      desc: isZh
        ? "版本化迁移、行级安全策略、Storage 文件桶以及 Realtime 积分余额实时推送。"
        : "Versioned SQL migrations, owner-scoped RLS, private Storage uploads, and live Realtime credit sync.",
    },
    stripe: {
      title: isZh ? "Stripe 五事件支付闭环" : "Stripe 5-Event Billing Loop",
      metric: "Lifetime Protected",
      desc: isZh
        ? "强鉴权 Checkout、幂等履约、账单门户、销号自动退订，严防误降级终身买断用户。"
        : "Authenticated Checkout, idempotent webhooks, Billing Portal, and automatic cancel-on-delete protection.",
    },
  };

  const activeInfo = nodeDetails[selected];

  return (
    <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-18">
      <div className="max-w-2xl space-y-3">
        <h2 className="text-3xl font-bold tracking-tight text-[var(--text-primary)] sm:text-4xl">
          {isZh
            ? "一条完整的 AI SaaS 数据与资金流引擎"
            : "Watch how every request, credit, and webhook connects"}
        </h2>
        <p className="text-base leading-relaxed text-[var(--text-secondary)]">
          {isZh
            ? "点击任意架构节点，查看请求如何从用户端流经鉴权、多模型推理、Supabase 实时账本与 Stripe 支付闭环。"
            : "Click any node in the live beam pipeline to inspect how traffic flows from users through AI routing, Supabase, and Stripe."}
        </p>
      </div>

      <div className="mt-10 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]/85 p-5 sm:p-8 backdrop-blur-sm">
        <div className="relative grid grid-cols-1 items-center gap-6 lg:grid-cols-11">
          {/* Left Column: Entry Points */}
          <div className="relative z-10 space-y-3 lg:col-span-3">
            <NodeButton
              id="studio"
              selected={selected}
              onSelect={setSelected}
              icon={Globe}
              label={isZh ? "Web AI 工作台" : "Web AI Studio"}
              accentClass=""
            />
            <NodeButton
              id="api"
              selected={selected}
              onSelect={setSelected}
              icon={Terminal}
              label={isZh ? "REST API (/api/v1)" : "REST API (/api/v1)"}
              accentClass=""
            />
            <NodeButton
              id="auth"
              selected={selected}
              onSelect={setSelected}
              icon={KeyRound}
              label={isZh ? "OAuth & 风控网关" : "Auth & Guardrails"}
              accentClass=""
            />
          </div>

          {/* Animated SVG Beams Left -> Center (Desktop) */}
          <div className="hidden lg:block lg:col-span-1">
            <svg aria-hidden="true" viewBox="0 0 80 220" className="h-52 w-full overflow-visible">
              <defs>
                <linearGradient id="beamL" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="currentColor" stopOpacity="0.05" />
                  <stop offset="50%" stopColor="currentColor" stopOpacity="0.9" />
                  <stop offset="100%" stopColor="currentColor" stopOpacity="0.1" />
                </linearGradient>
              </defs>
              <path
                d="M0 32 C 40 32, 40 110, 80 110"
                fill="none"
                stroke="var(--border-hairline)"
                strokeWidth="1.5"
              />
              <path
                d="M0 110 L 80 110"
                fill="none"
                stroke="var(--border-hairline)"
                strokeWidth="1.5"
              />
              <path
                d="M0 188 C 40 188, 40 110, 80 110"
                fill="none"
                stroke="var(--border-hairline)"
                strokeWidth="1.5"
              />

              <path
                d="M0 32 C 40 32, 40 110, 80 110"
                fill="none"
                stroke="url(#beamL)"
                strokeWidth="2"
                strokeLinecap="round"
                className="svg-beam-path text-[var(--text-primary)]"
              />
              <path
                d="M0 110 L 80 110"
                fill="none"
                stroke="url(#beamL)"
                strokeWidth="2"
                strokeLinecap="round"
                className="svg-beam-path-delayed text-[var(--text-primary)]"
              />
              <path
                d="M0 188 C 40 188, 40 110, 80 110"
                fill="none"
                stroke="url(#beamL)"
                strokeWidth="2"
                strokeLinecap="round"
                className="svg-beam-path text-[var(--text-primary)]"
              />
            </svg>
          </div>

          {/* Center Core Node */}
          <div className="relative z-10 flex justify-center lg:col-span-3">
            <button
              type="button"
              onClick={() => setSelected("core")}
              className={cn(
                "w-full rounded-2xl border p-5 text-center transition-[border-color,transform] duration-200",
                selected === "core"
                  ? "border-[var(--border-strong)] bg-[var(--bg-subtle)] shadow-xl"
                  : "border-[var(--border-hairline)] bg-[var(--bg-canvas)] hover:border-[var(--border-strong)]",
              )}
            >
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--cta-bg)] text-[var(--cta-text)]">
                <Layers className="h-6 w-6" />
              </div>
              <p className="mt-3 text-base font-bold text-[var(--text-primary)]">
                {siteConfig.brand.name} Core
              </p>
              <p className="mt-1 font-mono text-xs text-[var(--text-secondary)]">
                Quota · Stream · Refund
              </p>
            </button>
          </div>

          {/* Animated SVG Beams Center -> Right (Desktop) */}
          <div className="hidden lg:block lg:col-span-1">
            <svg aria-hidden="true" viewBox="0 0 80 220" className="h-52 w-full overflow-visible">
              <defs>
                <linearGradient id="beamR" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="currentColor" stopOpacity="0.1" />
                  <stop offset="50%" stopColor="currentColor" stopOpacity="0.9" />
                  <stop offset="100%" stopColor="currentColor" stopOpacity="0.1" />
                </linearGradient>
              </defs>
              <path
                d="M0 110 C 40 110, 40 32, 80 32"
                fill="none"
                stroke="var(--border-hairline)"
                strokeWidth="1.5"
              />
              <path
                d="M0 110 L 80 110"
                fill="none"
                stroke="var(--border-hairline)"
                strokeWidth="1.5"
              />
              <path
                d="M0 110 C 40 110, 40 188, 80 188"
                fill="none"
                stroke="var(--border-hairline)"
                strokeWidth="1.5"
              />

              <path
                d="M0 110 C 40 110, 40 32, 80 32"
                fill="none"
                stroke="url(#beamR)"
                strokeWidth="2"
                strokeLinecap="round"
                className="svg-beam-path-delayed text-[var(--text-primary)]"
              />
              <path
                d="M0 110 L 80 110"
                fill="none"
                stroke="url(#beamR)"
                strokeWidth="2"
                strokeLinecap="round"
                className="svg-beam-path text-[var(--text-primary)]"
              />
              <path
                d="M0 110 C 40 110, 40 188, 80 188"
                fill="none"
                stroke="url(#beamR)"
                strokeWidth="2"
                strokeLinecap="round"
                className="svg-beam-path-delayed text-[var(--text-primary)]"
              />
            </svg>
          </div>

          {/* Right Column: Engines */}
          <div className="relative z-10 space-y-3 lg:col-span-3">
            <NodeButton
              id="llm"
              selected={selected}
              onSelect={setSelected}
              icon={Cpu}
              label="OpenAI · Claude · Gemini"
              accentClass=""
            />
            <NodeButton
              id="supabase"
              selected={selected}
              onSelect={setSelected}
              icon={Database}
              label="Supabase DB · Storage"
              accentClass=""
            />
            <NodeButton
              id="stripe"
              selected={selected}
              onSelect={setSelected}
              icon={CreditCard}
              label={isZh ? "Stripe 支付闭环" : "Stripe Billing Loop"}
              accentClass=""
            />
          </div>
        </div>

        {/* Active Node Inspector Bar */}
        <div className="mt-6 flex flex-col justify-between gap-4 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-5 py-4 sm:flex-row sm:items-center">
          <div className="space-y-1">
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="h-4 w-4 text-emerald-500 shrink-0" />
              <h3 className="text-base font-bold text-[var(--text-primary)]">{activeInfo.title}</h3>
            </div>
            <p className="text-sm text-[var(--text-secondary)]">{activeInfo.desc}</p>
          </div>
          <span className="font-mono text-xs font-semibold text-[var(--text-primary)] whitespace-nowrap shrink-0">
            {activeInfo.metric}
          </span>
        </div>
      </div>
    </section>
  );
}
