"use client";

import { Check, ShieldCheck } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { type SkuId, siteConfig } from "@/config/site";
import { openAuthModal } from "@/lib/auth/events";
import { useAuth } from "@/lib/auth/provider";
import { useI18n } from "@/lib/i18n/provider";
import { trackEvent } from "@/lib/monitoring/analytics";
import { cn, formatUsd } from "@/lib/utils";

const PENDING_SKU_KEY = `${siteConfig.brand.slug}_pending_checkout_sku`;

function PricingSectionInner({ showComparison = false }: { showComparison?: boolean }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const checkoutCanceled = searchParams.get("checkout") === "canceled";
  const { dict, locale } = useI18n();
  const isZh = locale === "zh";
  const { user } = useAuth();
  const [interval, setInterval] = useState<"monthly" | "yearly">("yearly");
  const [loadingSku, setLoadingSku] = useState<SkuId | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const proSku = interval === "yearly" ? siteConfig.skus.yearly : siteConfig.skus.monthly;
  const lifetimeSku = siteConfig.skus.lifetime;
  const topupSku = siteConfig.skus.credits_500;
  const yearlyMonthlyEquiv = (siteConfig.skus.yearly.priceCents / 100 / 12).toFixed(2);

  useEffect(() => {
    if (!user || user.isDemo) return;
    try {
      const pending = sessionStorage.getItem(PENDING_SKU_KEY) as SkuId | null;
      if (pending && pending in siteConfig.skus) {
        sessionStorage.removeItem(PENDING_SKU_KEY);
        void handleCheckout(pending);
      }
    } catch {
      // ignore
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const handleCheckout = async (skuId: SkuId) => {
    setLoadingSku(skuId);
    setFeedback(null);

    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sku: skuId }),
      });

      const data = await res.json().catch(() => ({}));

      if (res.status === 401) {
        if (data.demoMode) {
          setFeedback(dict.pricing.demoCheckoutNotice);
        } else {
          try {
            sessionStorage.setItem(PENDING_SKU_KEY, skuId);
          } catch {
            // ignore
          }
          openAuthModal(dict.auth.authRequiredNotice);
        }
        return;
      }

      if (!res.ok) {
        setFeedback(data.error || dict.pricing.checkoutError);
        return;
      }

      if (data.checkoutUrl) {
        trackEvent("checkout_started", {
          sku: skuId,
          provider: siteConfig.billing.provider,
        });
        window.location.href = data.checkoutUrl;
      }
    } catch {
      setFeedback(dict.pricing.checkoutError);
    } finally {
      setLoadingSku(null);
    }
  };

  return (
    <section id="pricing" className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-18">
      <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-xl space-y-3">
          <h2 className="text-3xl font-bold tracking-tight text-[var(--text-primary)] sm:text-4xl">
            {dict.pricing.heading}
          </h2>
          <p className="text-base leading-relaxed text-[var(--text-secondary)]">
            {dict.pricing.subtitle}
          </p>
        </div>

        <fieldset
          aria-label="Billing interval"
          className="inline-flex rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-1 shrink-0"
        >
          <button
            type="button"
            aria-pressed={interval === "monthly"}
            onClick={() => setInterval("monthly")}
            className={cn(
              "rounded-lg px-3.5 py-2 text-sm font-medium whitespace-nowrap shrink-0 transition-colors duration-150",
              interval === "monthly"
                ? "bg-[var(--cta-bg)] text-[var(--cta-text)]"
                : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]",
            )}
          >
            {dict.pricing.billingMonthly}
          </button>
          <button
            type="button"
            aria-pressed={interval === "yearly"}
            onClick={() => setInterval("yearly")}
            className={cn(
              "rounded-lg px-3.5 py-2 text-sm font-medium whitespace-nowrap shrink-0 transition-colors duration-150",
              interval === "yearly"
                ? "bg-[var(--cta-bg)] text-[var(--cta-text)]"
                : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]",
            )}
          >
            {dict.pricing.billingYearly}
          </button>
        </fieldset>
      </div>

      {checkoutCanceled && !feedback && (
        <div className="mt-6 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-3 text-sm text-[var(--text-secondary)]">
          {isZh
            ? "支付已取消，未产生任何扣费。如需先小额试用，可随时选购下方 $5 / 500 积分加油包（7 天无理由退款）。"
            : "Checkout was canceled — no charge was made. You can also start small with the $5 credit pack below (7-day money-back guarantee)."}
        </div>
      )}

      {feedback && (
        <div className="mt-6 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-800 dark:text-amber-200">
          {feedback}
        </div>
      )}

      <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Free Tier */}
        <div className="flex flex-col justify-between rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-7">
          <div className="space-y-5">
            <div className="space-y-1.5">
              <h3 className="text-lg font-bold text-[var(--text-primary)]">
                {dict.pricing.plans.free.name}
              </h3>
              <p className="text-sm text-[var(--text-secondary)]">
                {dict.pricing.plans.free.description}
              </p>
            </div>
            <div className="flex items-baseline gap-1">
              <span className="text-4xl font-extrabold tracking-tight tabular-nums text-[var(--text-primary)]">
                {dict.pricing.plans.free.price}
              </span>
            </div>
            <ul className="space-y-3 border-t border-[var(--border-hairline)] pt-5">
              {dict.pricing.plans.free.features.map((feat) => (
                <li
                  key={feat}
                  className="flex items-start gap-2.5 text-sm text-[var(--text-primary)]"
                >
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  <span>{feat}</span>
                </li>
              ))}
            </ul>
          </div>

          <button
            type="button"
            onClick={() => router.push("/app")}
            className="mt-8 h-11 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] text-sm font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] transition-colors duration-150"
          >
            {dict.pricing.plans.free.cta}
          </button>
        </div>

        {/* Pro Tier (Elevated Recommended with Rotating Border Beam) */}
        <div className="border-beam-wrap shadow-2xl">
          <div className="flex h-full flex-col justify-between rounded-[0.95rem] bg-[var(--bg-surface)] p-7">
            <div className="space-y-5">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-lg font-bold text-[var(--text-primary)]">
                    {dict.pricing.plans.pro.name}
                  </h3>
                  <span className="rounded-md bg-[var(--cta-bg)] px-2 py-0.5 text-[11px] font-semibold text-[var(--cta-text)] whitespace-nowrap">
                    {isZh ? "最受欢迎" : "Most Popular"}
                  </span>
                </div>
                <p className="text-sm text-[var(--text-secondary)]">
                  {dict.pricing.plans.pro.description}
                </p>
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-4xl font-extrabold tracking-tight tabular-nums text-[var(--text-primary)]">
                  {formatUsd(proSku.priceCents)}
                </span>
                <span className="text-sm text-[var(--text-secondary)]">
                  {interval === "yearly" ? dict.pricing.perYear : dict.pricing.perMonth}
                </span>
                {interval === "yearly" && (
                  <span className="text-xs font-mono text-emerald-600 dark:text-emerald-400">
                    (${yearlyMonthlyEquiv}/mo)
                  </span>
                )}
              </div>
              <ul className="space-y-3 border-t border-[var(--border-hairline)] pt-5">
                {dict.pricing.plans.pro.features.map((feat) => (
                  <li
                    key={feat}
                    className="flex items-start gap-2.5 text-sm text-[var(--text-primary)]"
                  >
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>
            </div>

            <button
              type="button"
              disabled={loadingSku !== null}
              onClick={() => handleCheckout(proSku.id)}
              className="mt-8 h-11 w-full rounded-xl bg-[var(--cta-bg)] text-sm font-semibold text-[var(--cta-text)] hover:bg-[var(--cta-hover)] disabled:opacity-50 transition-colors duration-150"
            >
              {loadingSku === proSku.id ? "..." : dict.pricing.plans.pro.cta}
            </button>
          </div>
        </div>

        {/* Lifetime Tier */}
        <div className="flex flex-col justify-between rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-7">
          <div className="space-y-5">
            <div className="space-y-1.5">
              <h3 className="text-lg font-bold text-[var(--text-primary)]">
                {dict.pricing.plans.lifetime.name}
              </h3>
              <p className="text-sm text-[var(--text-secondary)]">
                {dict.pricing.plans.lifetime.description}
              </p>
            </div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-4xl font-extrabold tracking-tight tabular-nums text-[var(--text-primary)]">
                {formatUsd(lifetimeSku.priceCents)}
              </span>
              <span className="text-sm text-[var(--text-secondary)]">{dict.pricing.oneTime}</span>
            </div>
            <ul className="space-y-3 border-t border-[var(--border-hairline)] pt-5">
              {dict.pricing.plans.lifetime.features.map((feat) => (
                <li
                  key={feat}
                  className="flex items-start gap-2.5 text-sm text-[var(--text-primary)]"
                >
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  <span>{feat}</span>
                </li>
              ))}
            </ul>
          </div>

          <button
            type="button"
            disabled={loadingSku !== null}
            onClick={() => handleCheckout(lifetimeSku.id)}
            className="mt-8 h-11 w-full rounded-xl bg-[var(--text-primary)] text-sm font-semibold text-[var(--bg-canvas)] hover:opacity-90 disabled:opacity-50 transition-opacity duration-150"
          >
            {loadingSku === lifetimeSku.id ? "..." : dict.pricing.plans.lifetime.cta}
          </button>
        </div>
      </div>

      {/* One-time Credit Pack Strip */}
      <div className="mt-6 flex flex-col items-start justify-between gap-4 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 sm:flex-row sm:items-center">
        <div className="space-y-1">
          <h3 className="text-base font-bold text-[var(--text-primary)]">
            {dict.pricing.topup.title}
          </h3>
          <p className="text-sm text-[var(--text-secondary)]">{dict.pricing.topup.subtitle}</p>
        </div>
        <button
          type="button"
          disabled={loadingSku !== null}
          onClick={() => handleCheckout(topupSku.id)}
          className="h-10 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-4 text-sm font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] whitespace-nowrap shrink-0 transition-colors duration-150"
        >
          {loadingSku === topupSku.id ? "..." : dict.pricing.topup.cta}
        </button>
      </div>

      {/* Feature Comparison Matrix (shown on /pricing or when showComparison=true) */}
      {showComparison && (
        <div className="mt-10 overflow-x-auto rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
          <table className="w-full min-w-[560px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-[var(--text-secondary)]">
                <th className="px-5 py-3.5 font-semibold text-[var(--text-primary)]">
                  {isZh ? "核心能力与配额" : "Capability & Quota"}
                </th>
                <th className="px-4 py-3.5 text-center font-medium">
                  {dict.pricing.plans.free.name}
                </th>
                <th className="px-4 py-3.5 text-center font-semibold text-[var(--text-primary)]">
                  {dict.pricing.plans.pro.name}
                </th>
                <th className="px-4 py-3.5 text-center font-medium">
                  {dict.pricing.plans.lifetime.name}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-hairline)]">
              {[
                [
                  isZh ? "每日 AI / Agent 调用上限" : "Daily AI & Agent Runs",
                  `${siteConfig.quotas.freeDailyLimit}/${isZh ? "天" : "day"}`,
                  `${siteConfig.quotas.proDailyLimit}/${isZh ? "天" : "day"}`,
                  `${siteConfig.quotas.proDailyLimit}/${isZh ? "天" : "day"}`,
                ],
                [
                  isZh ? "个人 API 密钥 (/api/v1/generate)" : "Personal API Keys (/api/v1)",
                  isZh ? "1 个" : "1 key",
                  isZh ? "不限量" : "Unlimited",
                  isZh ? "不限量" : "Unlimited",
                ],
                [
                  isZh ? "Supabase Storage 文件存储 (≤5MB/个)" : "Supabase Storage (≤5 MB/file)",
                  isZh ? "5 个文件" : "5 files",
                  isZh ? "100 个文件" : "100 files",
                  isZh ? "100 个文件" : "100 files",
                ],
                [
                  isZh ? "实时积分同步与 Stripe 账单门户" : "Realtime Sync & Billing Portal",
                  isZh ? "包含" : "Included",
                  isZh ? "包含" : "Included",
                  isZh ? "包含" : "Included",
                ],
                [
                  isZh ? "终身会员防误降级保护" : "Lifetime Downgrade Protection",
                  "—",
                  "—",
                  isZh ? "永久生效" : "Permanent",
                ],
              ].map(([label, free, pro, life]) => (
                <tr key={label}>
                  <td className="px-5 py-3 text-[var(--text-primary)]">{label}</td>
                  <td className="px-4 py-3 text-center text-[var(--text-secondary)]">{free}</td>
                  <td className="px-4 py-3 text-center font-medium text-[var(--text-primary)]">
                    {pro}
                  </td>
                  <td className="px-4 py-3 text-center text-emerald-600 dark:text-emerald-400 font-medium">
                    {life}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Trust Strip */}
      <div className="mt-8 flex flex-wrap items-center justify-center gap-x-8 gap-y-3 text-sm text-[var(--text-secondary)]">
        <span className="inline-flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          {dict.pricing.trust.guarantee}
        </span>
        <span className="inline-flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          {dict.pricing.trust.stripe}
        </span>
        <span className="inline-flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          {dict.pricing.trust.export}
        </span>
      </div>
    </section>
  );
}

export function PricingSection({ showComparison = false }: { showComparison?: boolean }) {
  return (
    <Suspense fallback={null}>
      <PricingSectionInner showComparison={showComparison} />
    </Suspense>
  );
}
