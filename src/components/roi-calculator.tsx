"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { siteConfig } from "@/config/site";
import { useI18n } from "@/lib/i18n/provider";

export function RoiCalculator() {
  const { locale } = useI18n();
  const isZh = locale === "zh";
  const [paidUsers, setPaidUsers] = useState(250);
  const [runsPerUser, setRunsPerUser] = useState(80);

  const monthlyPrice = siteConfig.skus.monthly.priceCents / 100;
  const monthlyRevenue = Math.round(paidUsers * monthlyPrice);
  const estimatedLlmCost = Math.round(paidUsers * runsPerUser * 0.0025);
  const stripeFees = Math.round(monthlyRevenue * 0.029 + paidUsers * 0.3);
  const netProfit = Math.max(0, monthlyRevenue - estimatedLlmCost - stripeFees);
  const marginPct = monthlyRevenue > 0 ? Math.round((netProfit / monthlyRevenue) * 100) : 0;

  return (
    <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
      <div className="surface-specular rounded-2xl p-6 sm:p-10">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-center">
          <div className="space-y-6 lg:col-span-6">
            <div className="space-y-2">
              <h2 className="text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl">
                {isZh
                  ? "实时测算你的 AI SaaS 营收与毛利率"
                  : "Estimate your AI SaaS revenue and token margin"}
              </h2>
              <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                {isZh
                  ? "结合内置积分限流与护栏，拖动滑块预览不同规模下的 Stripe 净收入与模型推理成本。"
                  : "Model your monthly gross revenue, Stripe processing fees, and LLM token spend with built-in quota guardrails."}
              </p>
            </div>

            <div className="space-y-5">
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <label htmlFor="calc-users" className="font-medium text-[var(--text-primary)]">
                    {isZh
                      ? `付费 Pro 用户数 ($${monthlyPrice}/月)`
                      : `Paid Pro subscribers ($${monthlyPrice}/mo)`}
                  </label>
                  <span className="font-mono font-bold tabular-nums text-[var(--text-primary)]">
                    {paidUsers.toLocaleString()}
                  </span>
                </div>
                <input
                  id="calc-users"
                  type="range"
                  min={20}
                  max={2000}
                  step={10}
                  value={paidUsers}
                  onChange={(e) => setPaidUsers(Number(e.target.value))}
                  className="w-full accent-[var(--text-primary)] cursor-pointer"
                />
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <label htmlFor="calc-runs" className="font-medium text-[var(--text-primary)]">
                    {isZh ? "人均每月 AI / Agent 调用次数" : "Avg. AI & Agent runs / user / mo"}
                  </label>
                  <span className="font-mono font-bold tabular-nums text-[var(--text-primary)]">
                    {runsPerUser}
                  </span>
                </div>
                <input
                  id="calc-runs"
                  type="range"
                  min={10}
                  max={300}
                  step={10}
                  value={runsPerUser}
                  onChange={(e) => setRunsPerUser(Number(e.target.value))}
                  className="w-full accent-[var(--text-primary)] cursor-pointer"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 lg:col-span-6">
            <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-5">
              <p className="text-xs text-[var(--text-secondary)]">
                {isZh ? "预估月营收 (MRR)" : "Estimated MRR"}
              </p>
              <p className="mt-2 text-2xl font-extrabold tabular-nums text-[var(--text-primary)] sm:text-3xl">
                ${monthlyRevenue.toLocaleString()}
              </p>
            </div>

            <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-5">
              <p className="text-xs text-[var(--text-secondary)]">
                {isZh ? "预估净毛利" : "Estimated Net Profit"}
              </p>
              <p className="mt-2 text-2xl font-extrabold tabular-nums text-emerald-500 sm:text-3xl">
                ${netProfit.toLocaleString()}
              </p>
            </div>

            <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-5">
              <p className="text-xs text-[var(--text-secondary)]">
                {isZh ? "预估模型 + Stripe 成本" : "Est. LLM + Stripe Cost"}
              </p>
              <p className="mt-2 text-xl font-bold tabular-nums text-[var(--text-primary)]">
                ${(estimatedLlmCost + stripeFees).toLocaleString()}
              </p>
            </div>

            <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-5">
              <p className="text-xs text-[var(--text-secondary)]">
                {isZh ? "预估毛利率" : "Gross Margin"}
              </p>
              <p className="mt-2 text-xl font-bold tabular-nums text-emerald-500">{marginPct}%</p>
            </div>

            {siteConfig.billing.enabled && (
              <div className="col-span-2 pt-1">
                <Link
                  href="/pricing"
                  className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[var(--cta-bg)] px-5 text-sm font-semibold text-[var(--cta-text)] hover:bg-[var(--cta-hover)] transition-colors duration-150"
                >
                  <span>{isZh ? "查看定价并上线收款" : "View plans & start monetizing"}</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
