"use client";

import { Coins, Cpu, Database, HardDrive, KeyRound, Radio, ShieldCheck } from "lucide-react";
import type React from "react";
import { useState } from "react";
import { useI18n } from "@/lib/i18n/provider";
import { cn } from "@/lib/utils";

function SpotlightTile({ className, children }: { className?: string; children: React.ReactNode }) {
  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--mx", `${e.clientX - rect.left}px`);
    e.currentTarget.style.setProperty("--my", `${e.clientY - rect.top}px`);
  };

  return (
    <div
      onMouseMove={handleMouseMove}
      className={cn("spotlight-card rounded-2xl p-6 sm:p-7", className)}
    >
      <div className="relative z-10 h-full flex flex-col justify-between">{children}</div>
    </div>
  );
}

type SupabaseLayer = "auth" | "rls" | "storage" | "realtime";

const SUPABASE_SNIPPETS: Record<SupabaseLayer, string> = {
  auth: `await supabase.auth.signInWithOAuth({ provider: "github" });
// Auto-triggers handle_new_user() -> creates profile + 50 signup credits`,
  rls: `create policy "owner_read_only" on public.ai_generations
  for select using (auth.uid() = user_id);`,
  storage: `await admin.storage.from("uploads").upload(
  \`\${user.id}/\${Date.now()}-brief.pdf\`, buffer
); // Folder-scoped Storage RLS`,
  realtime: `supabase.channel("profile-live-sync")
  .on("postgres_changes", { table: "profiles", event: "UPDATE" }, syncCredits)
  .subscribe();`,
};

export function BentoShowcase() {
  const { locale } = useI18n();
  const [supaLayer, setSupaLayer] = useState<SupabaseLayer>("auth");
  const isZh = locale === "zh";

  const layers: Array<{ id: SupabaseLayer; label: string; icon: React.ElementType }> = [
    { id: "auth", label: "Auth", icon: ShieldCheck },
    { id: "rls", label: "Postgres RLS", icon: Database },
    { id: "storage", label: "Storage", icon: HardDrive },
    { id: "realtime", label: "Realtime", icon: Radio },
  ];

  return (
    <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-18">
      <div className="max-w-2xl space-y-3">
        <h2 className="text-3xl font-bold tracking-tight text-[var(--text-primary)] sm:text-4xl">
          {isZh
            ? "一整套 Supabase 全栈与 AI 商业化基础设施"
            : "Full-stack Supabase and AI monetization wired end to end"}
        </h2>
        <p className="text-base leading-relaxed text-[var(--text-secondary)]">
          {isZh
            ? "不只是落地页皮肤：从本地迁移脚本、实时积分同步、文件上传、个人 API Key 到后台管理台全部真实可跑。"
            : "More than a landing page: versioned Supabase migrations, Realtime credit sync, Storage uploads, metered API keys, and an Admin console."}
        </p>
      </div>

      <div className="mt-10 grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Tile 1: Supabase Full-Stack Interactive Inspector (7 cols) */}
        <SpotlightTile className="lg:col-span-7">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-xl font-bold tracking-tight text-[var(--text-primary)]">
                {isZh ? "Supabase 全家桶开箱即用" : "Complete Supabase Stack"}
              </h3>
              <div
                role="tablist"
                aria-label="Supabase layers"
                className="inline-flex overflow-x-auto rounded-xl bg-[var(--bg-subtle)] p-1"
              >
                {layers.map((layer) => {
                  const Icon = layer.icon;
                  const active = supaLayer === layer.id;
                  return (
                    <button
                      key={layer.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setSupaLayer(layer.id)}
                      className={cn(
                        "inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors duration-150",
                        active
                          ? "bg-[var(--cta-bg)] text-[var(--cta-text)]"
                          : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]",
                      )}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      <span>{layer.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
              {isZh
                ? "内置 supabase/config.toml、版本化迁移、RLS 策略与种子数据，本地一条 pnpm db:start 即可拉起完整后端。"
                : "Ships with supabase/config.toml, versioned SQL migrations, owner-scoped RLS policies, and Realtime balance channels."}
            </p>
          </div>

          <pre className="mt-5 overflow-x-auto rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-4 font-mono text-xs leading-relaxed text-[var(--text-primary)]">
            <code>{SUPABASE_SNIPPETS[supaLayer]}</code>
          </pre>
        </SpotlightTile>

        {/* Tile 2: Atomic Credit Ledger Visual (5 cols) */}
        <SpotlightTile className="lg:col-span-5">
          <div className="space-y-3">
            <div className="flex items-center gap-2.5 text-[var(--accent)]">
              <Coins className="h-5 w-5" />
              <h3 className="text-xl font-bold tracking-tight text-[var(--text-primary)]">
                {isZh ? "原子积分账本与异常退款" : "Atomic Credit Ledger"}
              </h3>
            </div>
            <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
              {isZh
                ? "调用模型前通过 Postgres RPC 原子扣费，上游超时自动原路退回。"
                : "Postgres RPC deducts credits atomically before streaming and refunds automatically on provider errors."}
            </p>
          </div>

          <div className="mt-5 space-y-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3.5 font-mono text-xs">
            <div className="flex items-center justify-between text-emerald-600 dark:text-emerald-400">
              <span>signup_bonus</span>
              <span className="tabular-nums font-semibold">+50 · bal 50</span>
            </div>
            <div className="flex items-center justify-between text-[var(--text-primary)]">
              <span>ai_sql_architect</span>
              <span className="tabular-nums">-2 · bal 48</span>
            </div>
            <div className="flex items-center justify-between text-[var(--text-primary)]">
              <span>purchase_yearly</span>
              <span className="tabular-nums font-semibold">+15,000 · bal 15,048</span>
            </div>
          </div>
        </SpotlightTile>

        {/* Tile 3: Metered API Keys (/api/v1/generate) (4 cols) */}
        <SpotlightTile className="lg:col-span-4">
          <div className="space-y-3">
            <div className="flex items-center gap-2.5 text-[var(--accent)]">
              <KeyRound className="h-5 w-5" />
              <h3 className="text-lg font-bold tracking-tight text-[var(--text-primary)]">
                {isZh ? "用户级 API Key 计费" : "Scoped User API Keys"}
              </h3>
            </div>
            <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
              {isZh
                ? "支持在控制台自助签发/吊销 ak_live_ 密钥（库内仅存 SHA-256），直接调用 /api/v1/generate 扣积分。"
                : "Mint and revoke SHA-256 hashed ak_live_ keys in the Dashboard to expose your AI workflow as a metered REST API."}
            </p>
          </div>
          <div className="mt-5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2.5 font-mono text-xs text-[var(--text-primary)]">
            Authorization: Bearer ak_live_9f2a••••
          </div>
        </SpotlightTile>

        {/* Tile 4: Multi-Provider Router (4 cols) */}
        <SpotlightTile className="lg:col-span-4">
          <div className="space-y-3">
            <div className="flex items-center gap-2.5 text-[var(--accent)]">
              <Cpu className="h-5 w-5" />
              <h3 className="text-lg font-bold tracking-tight text-[var(--text-primary)]">
                {isZh ? "多模型无缝路由" : "Multi-Provider AI Router"}
              </h3>
            </div>
            <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
              {isZh
                ? "基于 Vercel AI SDK 一键切换 OpenAI、Claude 与 Gemini，内置 Markdown 渲染与流式中止。"
                : "Switch between OpenAI, Anthropic Claude, and Google Gemini via one env var with abortable Markdown streaming."}
            </p>
          </div>
          <div className="mt-5 grid grid-cols-3 gap-2 text-center font-mono text-xs">
            <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] py-2 text-[var(--text-primary)]">
              GPT-4o
            </div>
            <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] py-2 text-[var(--text-primary)]">
              Claude 3.5
            </div>
            <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] py-2 text-[var(--text-primary)]">
              Gemini 2.0
            </div>
          </div>
        </SpotlightTile>

        {/* Tile 5: Admin Console & Stripe Protection (4 cols) */}
        <SpotlightTile className="lg:col-span-4">
          <div className="space-y-3">
            <div className="flex items-center gap-2.5 text-[var(--accent)]">
              <ShieldCheck className="h-5 w-5" />
              <h3 className="text-lg font-bold tracking-tight text-[var(--text-primary)]">
                {isZh ? "管理后台与终身保护" : "Admin Console & Stripe"}
              </h3>
            </div>
            <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
              {isZh
                ? "内置 /admin 营收与用户看板、手动发积分、五事件幂等 Webhook 与终身买断防误降级。"
                : "Includes a fail-closed /admin console for revenue metrics, manual credit grants, and Lifetime-safe Stripe webhooks."}
            </p>
          </div>
          <div className="mt-5 flex items-center justify-between rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-xs">
            <span className="font-mono text-[var(--text-secondary)]">/admin</span>
            <span className="font-semibold text-emerald-600 dark:text-emerald-400">
              {isZh ? "RBAC + 邮箱白名单" : "RBAC + Allowlist"}
            </span>
          </div>
        </SpotlightTile>
      </div>
    </section>
  );
}
