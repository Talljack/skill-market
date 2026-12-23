"use client";

import {
  Check,
  Copy,
  CreditCard,
  Download,
  ExternalLink,
  HardDrive,
  KeyRound,
  LogOut,
  Plus,
  Shield,
  ShieldAlert,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import type React from "react";
import { Suspense, useEffect, useState } from "react";
import { siteConfig } from "@/config/site";
import { openAuthModal } from "@/lib/auth/events";
import { useAuth } from "@/lib/auth/provider";
import type { LedgerEntry } from "@/lib/credits/ledger";
import { useI18n } from "@/lib/i18n/provider";
import type { ApiKeySummary } from "@/lib/supabase/api-keys";
import { cn, formatDateTime } from "@/lib/utils";

interface UploadedFileItem {
  id: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  createdAt: string;
}

type DashTab = "billing" | "keys" | "files" | "privacy";

function DashboardContent() {
  const searchParams = useSearchParams();
  const checkoutSuccess = searchParams.get("checkout") === "success";
  const checkoutSku = searchParams.get("sku");
  const { dict, locale } = useI18n();
  const { user, supabaseEnabled, signOut } = useAuth();
  const isZh = locale === "zh";
  const isAdmin = !supabaseEnabled || user?.role === "admin";

  const [activeTab, setActiveTab] = useState<DashTab>("billing");
  const [ledger, setLedger] = useState<LedgerEntry[]>([]);
  const [balance, setBalance] = useState<number>(0);
  const [plan, setPlan] = useState<string>("free");
  const [subStatus, setSubStatus] = useState<string>("inactive");
  const [subId, setSubId] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [busy, setBusy] = useState(false);

  // Scoped API Keys state
  const [apiKeys, setApiKeys] = useState<ApiKeySummary[]>([]);
  const [newKeyName, setNewKeyName] = useState("");
  const [freshPlaintextKey, setFreshPlaintextKey] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState(false);

  // Supabase Storage Uploads state
  const [files, setFiles] = useState<UploadedFileItem[]>([]);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadAll() {
      try {
        const [creditsRes, keysRes, filesRes] = await Promise.all([
          fetch("/api/credits", { cache: "no-store" }),
          siteConfig.features.apiKeys
            ? fetch("/api/keys", { cache: "no-store" })
            : Promise.resolve(null),
          siteConfig.features.storageUploads
            ? fetch("/api/storage/upload", { cache: "no-store" })
            : Promise.resolve(null),
        ]);

        if (!active) return;

        if (creditsRes.ok) {
          const data = await creditsRes.json();
          setLedger(data.ledger ?? []);
          setBalance(data.balance ?? 0);
          setPlan(data.plan ?? "free");
          setSubStatus(data.subscription?.status ?? "inactive");
          setSubId(data.subscription?.stripeSubscriptionId ?? null);
        }
        if (keysRes?.ok) {
          const kdata = await keysRes.json();
          setApiKeys(kdata.keys ?? []);
        }
        if (filesRes?.ok) {
          const fdata = await filesRes.json();
          setFiles(fdata.files ?? []);
        }
      } catch {
        // ignore transient errors
      }
    }
    loadAll();
    return () => {
      active = false;
    };
  }, [user]);

  const handleOpenPortal = async () => {
    setBusy(true);
    setStatusMessage(null);
    try {
      const res = await fetch("/api/billing/portal", { method: "POST" });
      const data = await res.json().catch(() => ({}));
      if (res.status === 401) {
        openAuthModal(dict.auth.authRequiredNotice);
        return;
      }
      if (!res.ok) {
        setStatusMessage(data.error || "Unable to open Billing Portal.");
        return;
      }
      if (data.url) {
        window.location.href = data.url;
      }
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteAccount = async () => {
    setBusy(true);
    setStatusMessage(null);
    try {
      const res = await fetch("/api/account/delete", { method: "POST" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setStatusMessage(data.error || "Unable to delete account in Demo Mode.");
        setConfirmDelete(false);
        return;
      }
      await signOut();
      window.location.href = "/";
    } finally {
      setBusy(false);
    }
  };

  const handleCreateKey = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newKeyName.trim()) return;
    setStatusMessage(null);
    const res = await fetch("/api/keys", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: newKeyName.trim() }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setStatusMessage(data.error || "Failed to create API key.");
      return;
    }
    setApiKeys((prev) => [data.key, ...prev]);
    setFreshPlaintextKey(data.plaintext);
    setNewKeyName("");
  };

  const handleRevokeKey = async (id: string) => {
    const res = await fetch("/api/keys", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    if (res.ok) {
      setApiKeys((prev) => prev.filter((k) => k.id !== id));
    }
  };

  const handleUploadFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0];
    if (!selected) return;
    setUploading(true);
    setStatusMessage(null);
    try {
      const formData = new FormData();
      formData.append("file", selected);
      const res = await fetch("/api/storage/upload", {
        method: "POST",
        body: formData,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setStatusMessage(data.error || "Upload failed.");
        return;
      }
      if (data.file) {
        setFiles((prev) => [data.file, ...prev]);
      }
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const navTabs: Array<{ id: DashTab; label: string; icon: React.ElementType }> = [
    {
      id: "billing",
      label: isZh ? "套餐与积分" : "Billing & Credits",
      icon: CreditCard,
    },
    ...(siteConfig.features.apiKeys
      ? [{ id: "keys" as DashTab, label: isZh ? "API 密钥" : "API Keys", icon: KeyRound }]
      : []),
    ...(siteConfig.features.storageUploads
      ? [{ id: "files" as DashTab, label: isZh ? "文件存储" : "Storage", icon: HardDrive }]
      : []),
    {
      id: "privacy",
      label: isZh ? "数据与隐私" : "Privacy & Data",
      icon: ShieldAlert,
    },
  ];

  const displayEmail = user?.email || siteConfig.brand.supportEmail;
  const displayName = user?.fullName || (isZh ? "本地演示账号" : "Demo Workspace");
  const displayPlan = user?.plan ?? plan;
  const creditCap = displayPlan === "lifetime" ? 50000 : displayPlan === "pro" ? 1000 : 50;
  const creditPercent = Math.min(100, Math.max(4, Math.round((balance / creditCap) * 100)));

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
      {/* Compact Profile Identity Header */}
      <div className="flex flex-col gap-5 border-b border-[var(--border-hairline)] pb-7 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4 min-w-0">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-subtle)] text-base font-bold text-[var(--text-primary)]">
            {displayName.slice(0, 1).toUpperCase()}
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-xl font-bold tracking-tight text-[var(--text-primary)] sm:text-2xl truncate">
                {displayName}
              </h1>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2.5 py-0.5 text-xs font-semibold capitalize text-[var(--text-primary)]">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                {displayPlan}
              </span>
            </div>
            <p className="mt-0.5 text-sm text-[var(--text-secondary)] truncate">{displayEmail}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/app"
            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[var(--cta-bg)] px-3.5 text-sm font-semibold text-[var(--cta-text)] hover:bg-[var(--cta-hover)] whitespace-nowrap shrink-0 transition-colors duration-150"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>{dict.nav.studio}</span>
          </Link>

          {siteConfig.features.adminConsole && isAdmin && (
            <Link
              href="/admin"
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] whitespace-nowrap shrink-0"
            >
              <Shield className="h-3.5 w-3.5" />
              <span>{isZh ? "管理后台" : "Admin"}</span>
            </Link>
          )}

          {user ? (
            <button
              type="button"
              onClick={() => signOut()}
              aria-label={dict.auth.signOut}
              title={dict.auth.signOut}
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
            >
              <LogOut className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => openAuthModal()}
              className="inline-flex h-9 items-center rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] whitespace-nowrap shrink-0"
            >
              {dict.nav.signIn}
            </button>
          )}
        </div>
      </div>

      {/* Contextual Alerts */}
      {checkoutSuccess && (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-700 dark:text-emerald-300">
          <span>
            {isZh
              ? `支付成功${checkoutSku ? ` (${checkoutSku})` : ""}！积分与权益已自动入账。`
              : `Payment confirmed${checkoutSku ? ` (${checkoutSku})` : ""}. Your plan and credits are now active.`}
          </span>
          <Link href="/app" className="font-semibold underline whitespace-nowrap">
            {isZh ? "立即开始使用 →" : "Open AI Studio →"}
          </Link>
        </div>
      )}

      {!supabaseEnabled && (
        <div className="mt-6 rounded-xl border border-amber-500/25 bg-amber-500/5 px-4 py-2.5 text-xs text-amber-800 dark:text-amber-200/90">
          {dict.dashboard.demoBanner}
        </div>
      )}

      {statusMessage && (
        <div className="mt-6 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-3 text-sm text-[var(--text-primary)]">
          {statusMessage}
        </div>
      )}

      {/* Linear / Vercel Style Sidebar + Workspace Content Layout */}
      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Navigation Rail */}
        <nav
          aria-label="Account settings"
          className="flex gap-1.5 overflow-x-auto pb-1 lg:col-span-3 lg:flex-col lg:overflow-visible lg:pb-0"
        >
          {navTabs.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={cn(
                  "flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-medium whitespace-nowrap shrink-0 transition-colors duration-150 lg:w-full",
                  active
                    ? "bg-[var(--bg-subtle)] text-[var(--text-primary)] border border-[var(--border-strong)]"
                    : "text-[var(--text-secondary)] border border-transparent hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)]",
                )}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Active Panel Content */}
        <div className="min-w-0 space-y-6 lg:col-span-9">
          {activeTab === "billing" && (
            <>
              {/* Plan + Credit Progress Card Grid */}
              <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                {/* Subscription Card */}
                <div className="surface-specular flex flex-col justify-between rounded-2xl p-6">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                        {dict.dashboard.planCardTitle}
                      </p>
                      <span className="rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 font-mono text-[11px] capitalize text-emerald-600 dark:text-emerald-400">
                        {subStatus}
                      </span>
                    </div>
                    <p className="mt-3 text-3xl font-extrabold capitalize tracking-tight text-[var(--text-primary)]">
                      {displayPlan}
                    </p>
                    {subId && (
                      <p className="mt-1 font-mono text-xs text-[var(--text-secondary)] truncate">
                        {subId}
                      </p>
                    )}
                  </div>

                  {siteConfig.billing.enabled && (
                    <div className="mt-6 flex flex-wrap gap-2.5">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={handleOpenPortal}
                        className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[var(--cta-bg)] px-3.5 text-xs font-semibold text-[var(--cta-text)] hover:bg-[var(--cta-hover)] disabled:opacity-50 whitespace-nowrap transition-colors duration-150"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        <span>{dict.dashboard.manageBilling}</span>
                      </button>
                      <Link
                        href="/pricing"
                        className="inline-flex h-9 items-center rounded-xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3.5 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] whitespace-nowrap transition-colors duration-150"
                      >
                        {dict.dashboard.upgradePlan}
                      </Link>
                    </div>
                  )}
                </div>

                {/* Credit Meter Card */}
                <div className="surface-specular flex flex-col justify-between rounded-2xl p-6">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                      {dict.dashboard.creditsCardTitle}
                    </p>
                    <div className="mt-3 flex items-baseline gap-2">
                      <span className="text-3xl font-extrabold tabular-nums tracking-tight text-[var(--text-primary)]">
                        {balance.toLocaleString()}
                      </span>
                      <span className="text-xs text-[var(--text-secondary)]">
                        {isZh ? "可用积分" : "credits available"}
                      </span>
                    </div>
                    <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                      <div
                        style={{ width: `${creditPercent}%` }}
                        className="h-full rounded-full bg-[var(--text-primary)] transition-[width] duration-300"
                      />
                    </div>
                  </div>
                  <p className="mt-4 text-xs text-[var(--text-secondary)]">
                    {isZh
                      ? "上游模型调用异常时会自动原路退还已扣积分。"
                      : "Credits are automatically refunded if an upstream AI provider fails."}
                  </p>
                </div>
              </div>

              {/* Credit Ledger Table */}
              <div className="overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
                <div className="border-b border-[var(--border-hairline)] px-5 py-4">
                  <h2 className="text-sm font-bold text-[var(--text-primary)]">
                    {dict.dashboard.ledgerTitle}
                  </h2>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[480px] border-collapse text-left text-sm">
                    <thead>
                      <tr className="border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)]/60 text-xs text-[var(--text-secondary)]">
                        <th className="px-5 py-2.5 font-medium">{dict.dashboard.colDate}</th>
                        <th className="px-5 py-2.5 font-medium">{dict.dashboard.colReason}</th>
                        <th className="px-5 py-2.5 text-right font-medium">
                          {dict.dashboard.colDelta}
                        </th>
                        <th className="px-5 py-2.5 text-right font-medium">
                          {dict.dashboard.colBalance}
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border-hairline)]">
                      {ledger.length === 0 ? (
                        <tr>
                          <td
                            colSpan={4}
                            className="px-5 py-8 text-center text-sm text-[var(--text-secondary)]"
                          >
                            {dict.dashboard.ledgerEmpty}
                          </td>
                        </tr>
                      ) : (
                        ledger.map((row) => (
                          <tr key={row.id}>
                            <td className="px-5 py-3 text-xs text-[var(--text-secondary)] whitespace-nowrap">
                              {formatDateTime(row.createdAt, locale)}
                            </td>
                            <td className="px-5 py-3 font-mono text-xs text-[var(--text-primary)]">
                              {row.reason}
                            </td>
                            <td
                              className={
                                row.delta >= 0
                                  ? "px-5 py-3 text-right font-semibold tabular-nums text-emerald-600 dark:text-emerald-400"
                                  : "px-5 py-3 text-right font-semibold tabular-nums text-[var(--text-primary)]"
                              }
                            >
                              {row.delta >= 0 ? `+${row.delta}` : row.delta}
                            </td>
                            <td className="px-5 py-3 text-right tabular-nums text-[var(--text-primary)]">
                              {row.balanceAfter}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}

          {activeTab === "keys" && siteConfig.features.apiKeys && (
            <div className="space-y-6">
              <div className="surface-specular rounded-2xl p-6">
                <h2 className="text-base font-bold text-[var(--text-primary)]">
                  {isZh ? "个人 API 密钥" : "Personal API Keys"}
                </h2>
                <p className="mt-1 text-sm text-[var(--text-secondary)]">
                  {isZh
                    ? "签发 ak_live_ 密钥以在脚本或后端服务中直接调用 /api/v1/generate，库内仅存 SHA-256 哈希。"
                    : "Mint scoped ak_live_ keys to call /api/v1/generate from scripts or servers. Only SHA-256 hashes are stored."}
                </p>

                <form onSubmit={handleCreateKey} className="mt-5 flex flex-col gap-2.5 sm:flex-row">
                  <input
                    type="text"
                    required
                    value={newKeyName}
                    onChange={(e) => setNewKeyName(e.target.value)}
                    placeholder={
                      isZh ? "密钥备注（如 Production CLI）" : "Key label (e.g. Production CLI)"
                    }
                    className="h-10 flex-1 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3.5 text-sm text-[var(--text-primary)] focus:border-[var(--text-primary)] focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-[var(--cta-bg)] px-4 text-sm font-semibold text-[var(--cta-text)] hover:bg-[var(--cta-hover)] whitespace-nowrap shrink-0"
                  >
                    <Plus className="h-4 w-4" />
                    <span>{isZh ? "生成密钥" : "Create key"}</span>
                  </button>
                </form>

                {freshPlaintextKey && (
                  <div className="mt-4 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3.5 text-xs">
                    <p className="font-semibold text-emerald-700 dark:text-emerald-300">
                      {isZh
                        ? "仅展示一次，请立即复制保存："
                        : "Shown once. Copy and store securely:"}
                    </p>
                    <div className="mt-2 flex items-center justify-between gap-2">
                      <code className="overflow-x-auto font-mono text-[var(--text-primary)]">
                        {freshPlaintextKey}
                      </code>
                      <button
                        type="button"
                        onClick={async () => {
                          await navigator.clipboard.writeText(freshPlaintextKey);
                          setCopiedKey(true);
                          setTimeout(() => setCopiedKey(false), 1600);
                        }}
                        aria-label="Copy API key"
                        className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg hover:bg-[var(--bg-subtle)]"
                      >
                        {copiedKey ? (
                          <Check className="h-4 w-4 text-emerald-500" />
                        ) : (
                          <Copy className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  </div>
                )}

                <div className="mt-5 divide-y divide-[var(--border-hairline)] border-t border-[var(--border-hairline)]">
                  {apiKeys.length === 0 ? (
                    <p className="py-5 text-sm text-[var(--text-secondary)]">
                      {isZh ? "暂无已签发的 API 密钥。" : "No active API keys yet."}
                    </p>
                  ) : (
                    apiKeys.map((k) => (
                      <div
                        key={k.id}
                        className="flex items-center justify-between gap-3 py-3.5 text-sm"
                      >
                        <div className="min-w-0">
                          <p className="font-medium text-[var(--text-primary)] truncate">
                            {k.name}
                          </p>
                          <p className="font-mono text-xs text-[var(--text-secondary)]">
                            {k.keyPrefix}••••
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRevokeKey(k.id)}
                          aria-label="Revoke key"
                          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-red-500/10 hover:text-red-500"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
                <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                  {isZh ? "快速调用示例" : "Quickstart cURL"}
                </p>
                <pre className="mt-3 overflow-x-auto rounded-xl bg-[var(--bg-canvas)] p-4 font-mono text-xs leading-relaxed text-[var(--text-primary)]">
                  <code>{`curl -X POST ${siteConfig.brand.domain}/api/v1/generate \\
  -H "Authorization: Bearer ak_live_YOUR_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{"presetId":"saas-copy","prompt":"Write hero copy for a developer CLI"}'`}</code>
                </pre>
              </div>
            </div>
          )}

          {activeTab === "files" && siteConfig.features.storageUploads && (
            <div className="surface-specular rounded-2xl p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-bold text-[var(--text-primary)]">
                    {isZh ? "个人文件存储 (Supabase Storage)" : "File Storage (Supabase Storage)"}
                  </h2>
                  <p className="mt-1 text-sm text-[var(--text-secondary)]">
                    {isZh
                      ? "按用户目录 RLS 隔离，支持 PNG/JPG/WebP/PDF/TXT/MD，单文件 ≤ 5MB。"
                      : "Owner-isolated RLS storage bucket. Supports PNG, JPG, WebP, PDF, TXT, MD (max 5 MB)."}
                  </p>
                </div>
              </div>

              <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-canvas)] px-6 py-8 text-center hover:bg-[var(--bg-subtle)]/50 transition-colors duration-150">
                <Upload className="h-6 w-6 text-[var(--text-secondary)]" />
                <span className="mt-2.5 text-sm font-semibold text-[var(--text-primary)]">
                  {uploading
                    ? isZh
                      ? "上传中…"
                      : "Uploading..."
                    : isZh
                      ? "点击选择文件上传"
                      : "Click to upload a file"}
                </span>
                <span className="mt-1 text-xs text-[var(--text-secondary)]">
                  PNG, JPG, WebP, PDF, TXT, MD · max 5 MB
                </span>
                <input
                  type="file"
                  accept=".png,.jpg,.jpeg,.webp,.pdf,.txt,.md"
                  onChange={handleUploadFile}
                  className="sr-only"
                />
              </label>

              <div className="divide-y divide-[var(--border-hairline)] border-t border-[var(--border-hairline)]">
                {files.length === 0 ? (
                  <p className="py-5 text-sm text-[var(--text-secondary)]">
                    {isZh ? "暂未上传文件。" : "No files uploaded yet."}
                  </p>
                ) : (
                  files.map((f) => (
                    <div
                      key={f.id}
                      className="flex items-center justify-between gap-3 py-3 text-sm"
                    >
                      <div className="min-w-0">
                        <p className="font-medium text-[var(--text-primary)] truncate">
                          {f.fileName}
                        </p>
                        <p className="text-xs text-[var(--text-secondary)]">
                          {Math.max(1, Math.round(f.sizeBytes / 1024))} KB ·{" "}
                          {formatDateTime(f.createdAt, locale)}
                        </p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {activeTab === "privacy" && (
            <div className="space-y-5">
              <div className="surface-specular flex flex-col justify-between gap-4 rounded-2xl p-6 sm:flex-row sm:items-center">
                <div className="space-y-1">
                  <h2 className="text-base font-bold text-[var(--text-primary)]">
                    {dict.dashboard.exportData}
                  </h2>
                  <p className="text-sm text-[var(--text-secondary)]">
                    {isZh
                      ? "一键下载你的个人资料、订单、积分流水与 AI 生成记录（标准 JSON 格式）。"
                      : "Download a complete JSON archive of your profile, orders, credit ledger, and AI history."}
                  </p>
                </div>
                <a
                  href="/api/account/export"
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-4 text-sm font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] whitespace-nowrap shrink-0"
                >
                  <Download className="h-4 w-4" />
                  <span>{isZh ? "导出 JSON" : "Export JSON"}</span>
                </a>
              </div>

              {user && (
                <div className="flex flex-col justify-between gap-4 rounded-2xl border border-red-500/30 bg-red-500/5 p-6 sm:flex-row sm:items-center">
                  <div className="space-y-1">
                    <h2 className="text-base font-bold text-red-600 dark:text-red-400">
                      {dict.dashboard.deleteAccount}
                    </h2>
                    <p className="text-sm text-[var(--text-secondary)]">
                      {dict.dashboard.deleteConfirmBody}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-red-600 px-4 text-sm font-semibold text-white hover:bg-red-700 whitespace-nowrap shrink-0"
                  >
                    <Trash2 className="h-4 w-4" />
                    <span>{dict.dashboard.deleteAccount}</span>
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Account Deletion Modal */}
      {confirmDelete && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-dialog-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3 sm:p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-md max-h-[85vh] overflow-y-auto rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 shadow-2xl">
            <h3 id="delete-dialog-title" className="text-lg font-bold text-[var(--text-primary)]">
              {dict.dashboard.deleteConfirmTitle}
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
              {dict.dashboard.deleteConfirmBody}
            </p>
            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="h-10 rounded-xl border border-[var(--border-strong)] px-4 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
              >
                {dict.dashboard.cancel}
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={handleDeleteAccount}
                className="h-10 rounded-xl bg-red-600 px-4 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50"
              >
                {dict.dashboard.deleteConfirmAction}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense fallback={null}>
      <DashboardContent />
    </Suspense>
  );
}
