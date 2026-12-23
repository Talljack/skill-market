"use client";

import { Gift, ShieldCheck } from "lucide-react";
import { useEffect, useState } from "react";
import { useI18n } from "@/lib/i18n/provider";
import { cn, formatDateTime, formatUsd } from "@/lib/utils";

interface AdminOverviewData {
  mode: string;
  adminEmail: string;
  stats: {
    totalUsers: number;
    paidUsers: number;
    totalRevenueCents: number;
    totalGenerations: number;
  };
  recentUsers: Array<{
    id: string;
    email: string;
    plan: string;
    creditBalance: number;
    createdAt: string;
  }>;
  subscriptions: Array<{
    id: string;
    email: string;
    plan: string;
    status: string;
    stripeSubscriptionId: string | null;
    updatedAt: string;
  }>;
  recentOrders: Array<{
    id: string;
    sku: string;
    amountCents: number;
    status: string;
    createdAt: string;
  }>;
  newsletterSubscribers: Array<{
    id: string;
    email: string;
    locale: string;
    source: string;
    createdAt: string;
  }>;
}

type AdminTab = "subscriptions" | "orders" | "users" | "newsletter";

export default function AdminPage() {
  const { locale } = useI18n();
  const isZh = locale === "zh";
  const [data, setData] = useState<AdminOverviewData | null>(null);
  const [tab, setTab] = useState<AdminTab>("subscriptions");
  const [error, setError] = useState<string | null>(null);
  const [grantMsg, setGrantMsg] = useState<string | null>(null);

  const loadOverview = async () => {
    const res = await fetch("/api/admin/overview", { cache: "no-store" });
    if (res.status === 403) {
      setError(
        isZh
          ? "无管理员权限：请在 .env.local 中将你的邮箱加入 ADMIN_EMAILS 或将 profiles.role 设为 admin。"
          : "Forbidden: add your email to ADMIN_EMAILS or set profiles.role = 'admin'.",
      );
      return;
    }
    if (res.ok) {
      setData(await res.json());
    }
  };

  useEffect(() => {
    void loadOverview();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleGrantCredits = async (userId: string) => {
    setGrantMsg(null);
    const res = await fetch("/api/admin/overview", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId, amount: 100, reason: "admin_bonus" }),
    });
    if (res.ok) {
      const json = await res.json();
      setGrantMsg(
        isZh
          ? `已赠送 100 积分（新余额：${json.newBalance}）`
          : `Granted 100 credits (new balance: ${json.newBalance})`,
      );
      void loadOverview();
    }
  };

  const tabs: Array<{ id: AdminTab; label: string }> = [
    { id: "subscriptions", label: isZh ? "用户订阅" : "Subscriptions" },
    { id: "orders", label: isZh ? "支付订单" : "Orders" },
    { id: "users", label: isZh ? "全部用户" : "Users" },
    { id: "newsletter", label: isZh ? "邮件订阅" : "Newsletter" },
  ];

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-6">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-6 w-6 text-[var(--accent)]" />
            <h1 className="text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl">
              {isZh ? "管理后台 (Admin Console)" : "Admin Console"}
            </h1>
          </div>
          <p className="text-base text-[var(--text-secondary)]">
            {isZh
              ? "查看全站用户订阅、支付订单、AI 调用量，并支持一键发放补偿积分。"
              : "Monitor active subscriptions, paid orders, users, and grant bonus credits."}
          </p>
        </div>
      </div>

      {error && (
        <div className="rounded-2xl border border-red-500/30 bg-red-500/10 p-5 text-sm text-red-700 dark:text-red-300">
          {error}
        </div>
      )}

      {grantMsg && (
        <div className="mb-6 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-700 dark:text-emerald-300">
          {grantMsg}
        </div>
      )}

      {data && (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
              <p className="text-sm text-[var(--text-secondary)]">
                {isZh ? "总用户数" : "Total users"}
              </p>
              <p className="mt-2 text-2xl font-bold tabular-nums text-[var(--text-primary)]">
                {data.stats.totalUsers}
              </p>
            </div>
            <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
              <p className="text-sm text-[var(--text-secondary)]">
                {isZh ? "付费订阅用户" : "Active subscribers"}
              </p>
              <p className="mt-2 text-2xl font-bold tabular-nums text-[var(--text-primary)]">
                {data.stats.paidUsers}
              </p>
            </div>
            <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
              <p className="text-sm text-[var(--text-secondary)]">
                {isZh ? "累计营收" : "Total revenue"}
              </p>
              <p className="mt-2 text-2xl font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                {formatUsd(data.stats.totalRevenueCents)}
              </p>
            </div>
            <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
              <p className="text-sm text-[var(--text-secondary)]">
                {isZh ? "AI 调用次数" : "AI generations"}
              </p>
              <p className="mt-2 text-2xl font-bold tabular-nums text-[var(--text-primary)]">
                {data.stats.totalGenerations}
              </p>
            </div>
          </div>

          <div className="mt-8">
            <div
              role="tablist"
              aria-label="Admin sections"
              className="inline-flex overflow-x-auto rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-1"
            >
              {tabs.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={tab === t.id}
                  onClick={() => setTab(t.id)}
                  className={cn(
                    "rounded-lg px-4 py-2 text-sm font-medium whitespace-nowrap shrink-0 transition-colors duration-150",
                    tab === t.id
                      ? "bg-[var(--cta-bg)] text-[var(--cta-text)]"
                      : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]",
                  )}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <section className="mt-4 overflow-x-auto rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
            {tab === "subscriptions" && (
              <table className="w-full min-w-[560px] text-left text-sm">
                <thead className="bg-[var(--bg-subtle)] text-[var(--text-secondary)]">
                  <tr>
                    <th className="px-4 py-3 font-medium">Email</th>
                    <th className="px-4 py-3 font-medium">{isZh ? "方案" : "Plan"}</th>
                    <th className="px-4 py-3 font-medium">{isZh ? "订阅状态" : "Status"}</th>
                    <th className="px-4 py-3 font-medium">Stripe Sub ID</th>
                    <th className="px-4 py-3 text-right font-medium">
                      {isZh ? "更新时间" : "Updated"}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-hairline)]">
                  {(data.subscriptions ?? []).length === 0 ? (
                    <tr>
                      <td
                        colSpan={5}
                        className="px-4 py-8 text-center text-[var(--text-secondary)]"
                      >
                        {isZh ? "暂无付费订阅记录。" : "No active subscriptions yet."}
                      </td>
                    </tr>
                  ) : (
                    data.subscriptions.map((s) => (
                      <tr key={s.id}>
                        <td className="px-4 py-3 text-[var(--text-primary)]">{s.email}</td>
                        <td className="px-4 py-3 capitalize font-medium text-[var(--text-primary)]">
                          {s.plan}
                        </td>
                        <td className="px-4 py-3 capitalize text-emerald-600 dark:text-emerald-400">
                          {s.status}
                        </td>
                        <td className="px-4 py-3 font-mono text-xs text-[var(--text-secondary)]">
                          {s.stripeSubscriptionId || "one-time"}
                        </td>
                        <td className="px-4 py-3 text-right text-xs text-[var(--text-secondary)] whitespace-nowrap">
                          {formatDateTime(s.updatedAt, locale)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            )}

            {tab === "orders" && (
              <table className="w-full min-w-[500px] text-left text-sm">
                <thead className="bg-[var(--bg-subtle)] text-[var(--text-secondary)]">
                  <tr>
                    <th className="px-4 py-3 font-medium">SKU</th>
                    <th className="px-4 py-3 font-medium">{isZh ? "状态" : "Status"}</th>
                    <th className="px-4 py-3 text-right font-medium">{isZh ? "金额" : "Amount"}</th>
                    <th className="px-4 py-3 text-right font-medium">{isZh ? "时间" : "Date"}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-hairline)]">
                  {data.recentOrders.map((o) => (
                    <tr key={o.id}>
                      <td className="px-4 py-3 font-mono text-xs text-[var(--text-primary)]">
                        {o.sku}
                      </td>
                      <td className="px-4 py-3 capitalize text-emerald-600 dark:text-emerald-400">
                        {o.status}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums text-[var(--text-primary)]">
                        {formatUsd(o.amountCents)}
                      </td>
                      <td className="px-4 py-3 text-right text-xs text-[var(--text-secondary)] whitespace-nowrap">
                        {formatDateTime(o.createdAt, locale)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {tab === "users" && (
              <table className="w-full min-w-[500px] text-left text-sm">
                <thead className="bg-[var(--bg-subtle)] text-[var(--text-secondary)]">
                  <tr>
                    <th className="px-4 py-3 font-medium">Email</th>
                    <th className="px-4 py-3 font-medium">{isZh ? "版本" : "Plan"}</th>
                    <th className="px-4 py-3 text-right font-medium">
                      {isZh ? "积分" : "Credits"}
                    </th>
                    <th className="px-4 py-3 text-right font-medium">{isZh ? "操作" : "Action"}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-hairline)]">
                  {data.recentUsers.map((u) => (
                    <tr key={u.id}>
                      <td className="px-4 py-3 text-[var(--text-primary)]">{u.email}</td>
                      <td className="px-4 py-3 capitalize text-[var(--text-secondary)]">
                        {u.plan}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums text-[var(--text-primary)]">
                        {u.creditBalance}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => handleGrantCredits(u.id)}
                          className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-2.5 py-1 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] whitespace-nowrap"
                        >
                          <Gift className="h-3.5 w-3.5" />
                          <span>+100</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {tab === "newsletter" && (
              <table className="w-full min-w-[500px] text-left text-sm">
                <thead className="bg-[var(--bg-subtle)] text-[var(--text-secondary)]">
                  <tr>
                    <th className="px-4 py-3 font-medium">Email</th>
                    <th className="px-4 py-3 font-medium">{isZh ? "语言" : "Locale"}</th>
                    <th className="px-4 py-3 font-medium">{isZh ? "来源" : "Source"}</th>
                    <th className="px-4 py-3 text-right font-medium">
                      {isZh ? "订阅时间" : "Subscribed"}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-hairline)]">
                  {(data.newsletterSubscribers ?? []).length === 0 ? (
                    <tr>
                      <td
                        colSpan={4}
                        className="px-4 py-8 text-center text-[var(--text-secondary)]"
                      >
                        {isZh ? "暂无邮件订阅用户。" : "No newsletter subscribers yet."}
                      </td>
                    </tr>
                  ) : (
                    data.newsletterSubscribers.map((n) => (
                      <tr key={n.id}>
                        <td className="px-4 py-3 text-[var(--text-primary)]">{n.email}</td>
                        <td className="px-4 py-3 font-mono text-xs text-[var(--text-secondary)]">
                          {n.locale}
                        </td>
                        <td className="px-4 py-3 font-mono text-xs text-[var(--text-secondary)]">
                          {n.source}
                        </td>
                        <td className="px-4 py-3 text-right text-xs text-[var(--text-secondary)] whitespace-nowrap">
                          {formatDateTime(n.createdAt, locale)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            )}
          </section>
        </>
      )}
    </div>
  );
}
