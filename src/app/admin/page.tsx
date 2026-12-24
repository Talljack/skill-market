"use client";

import {
  Check,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  KeyRound,
  Link2,
  LogOut,
  Plus,
  ShieldCheck,
  Sparkles,
  Star,
  X,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { CATEGORY_LABELS } from "@/components/skill-catalog";
import { useI18n } from "@/lib/i18n/provider";
import type { CandidateStatus, SkillCandidate } from "@/lib/skills/candidates";
import { SKILL_CATEGORIES, type SkillCategory } from "@/lib/skills/parser";
import { cn, formatDateTime } from "@/lib/utils";

interface CandidatesResponse {
  source: "github" | "local";
  updatedAt: string;
  counts: {
    pending: number;
    approved: number;
    rejected: number;
  };
  candidates: SkillCandidate[];
}

const ADMIN_TOKEN_SESSION_KEY = "skill_market_admin_token";

export default function AdminPage() {
  const { locale } = useI18n();
  const isZh = locale === "zh";

  const [token, setToken] = useState("");
  const [tokenInput, setTokenInput] = useState("");
  const [data, setData] = useState<CandidatesResponse | null>(null);
  const [tab, setTab] = useState<CandidateStatus>("pending");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; href?: string } | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [categoryOverrides, setCategoryOverrides] = useState<Record<string, SkillCategory>>({});
  const [quickUrl, setQuickUrl] = useState("");
  const [quickCategory, setQuickCategory] = useState<SkillCategory | "auto">("auto");
  const [quickAdding, setQuickAdding] = useState(false);

  const fetchCandidates = useCallback(
    async (adminToken: string) => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch("/api/admin/candidates", {
          headers: { Authorization: `Bearer ${adminToken}` },
          cache: "no-store",
        });
        if (res.status === 401) {
          sessionStorage.removeItem(ADMIN_TOKEN_SESSION_KEY);
          setToken("");
          setData(null);
          setError(
            isZh
              ? "Admin Token 无效或未配置，请检查 SKILL_MARKET_ADMIN_TOKEN。"
              : "Invalid Admin Token. Check SKILL_MARKET_ADMIN_TOKEN.",
          );
          return false;
        }
        if (!res.ok) {
          setError(isZh ? "加载候选列表失败，请稍后重试。" : "Failed to load candidates.");
          return false;
        }
        const json = (await res.json()) as CandidatesResponse;
        setData(json);
        setToken(adminToken);
        sessionStorage.setItem(ADMIN_TOKEN_SESSION_KEY, adminToken);
        return true;
      } finally {
        setLoading(false);
      }
    },
    [isZh],
  );

  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(ADMIN_TOKEN_SESSION_KEY);
      if (saved) {
        void fetchCandidates(saved);
      }
    } catch {
      // ignore storage errors
    }
  }, [fetchCandidates]);

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tokenInput.trim()) return;
    await fetchCandidates(tokenInput.trim());
  };

  const handleLock = () => {
    sessionStorage.removeItem(ADMIN_TOKEN_SESSION_KEY);
    setToken("");
    setTokenInput("");
    setData(null);
    setToast(null);
  };

  const handleQuickAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !quickUrl.trim()) return;
    setQuickAdding(true);
    setToast(null);
    setError(null);
    try {
      const res = await fetch("/api/admin/quick-add", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          url: quickUrl.trim(),
          ...(quickCategory !== "auto" ? { category: quickCategory } : {}),
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        slug?: string;
        name?: string;
        url?: string;
        error?: string;
      };
      if (!res.ok || !json.ok) {
        setError(json.error || (isZh ? "一键添加失败" : "Quick add failed"));
        return;
      }
      setQuickUrl("");
      setQuickCategory("auto");
      setToast({
        message: isZh
          ? `已一键上架「${json.name || json.slug}」，无需操作 GitHub，直接在线生效。`
          : `Published "${json.name || json.slug}" directly — live now.`,
        href: json.url,
      });
    } finally {
      setQuickAdding(false);
    }
  };

  const handleReview = async (candidate: SkillCandidate, action: "approve" | "reject") => {
    if (!token) return;
    setBusyId(candidate.id);
    setToast(null);
    setError(null);
    try {
      const chosenCategory = categoryOverrides[candidate.id] || candidate.category;
      const res = await fetch(`/api/admin/candidates/${encodeURIComponent(candidate.id)}`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          action,
          category: chosenCategory,
          slug: candidate.slug,
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        publishedSlug?: string;
        url?: string;
        error?: string;
      };
      if (!res.ok || !json.ok) {
        setError(json.error || (isZh ? "操作失败" : "Action failed"));
        return;
      }
      if (action === "approve") {
        setToast({
          message: isZh
            ? `已确认加入「${candidate.name}」，Skill 已自动提交到主分支并上线。`
            : `Approved "${candidate.name}" and published to main.`,
          href: json.url,
        });
      } else {
        setToast({
          message: isZh ? `已忽略「${candidate.name}」。` : `Rejected "${candidate.name}".`,
        });
      }
      await fetchCandidates(token);
    } finally {
      setBusyId(null);
    }
  };

  if (!token || !data) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 sm:px-6 sm:py-24">
        <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 sm:p-8">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--bg-subtle)] text-[var(--accent)]">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight text-[var(--text-primary)]">
                {isZh ? "Skill 候选审核台" : "Skill Candidate Review"}
              </h1>
              <p className="text-xs text-[var(--text-secondary)]">
                {isZh ? "输入站长 Admin Token 解锁" : "Enter Admin Token to unlock"}
              </p>
            </div>
          </div>

          <form onSubmit={handleUnlock} className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="admin-token-input"
                className="mb-1.5 block text-xs font-semibold text-[var(--text-secondary)]"
              >
                SKILL_MARKET_ADMIN_TOKEN
              </label>
              <div className="relative">
                <KeyRound className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--text-secondary)]" />
                <input
                  id="admin-token-input"
                  type="password"
                  value={tokenInput}
                  onChange={(e) => setTokenInput(e.target.value)}
                  placeholder={isZh ? "粘贴站长密钥…" : "Paste maintainer token…"}
                  className="h-10 w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] pr-3 pl-9 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--border-strong)]"
                  autoComplete="off"
                />
              </div>
            </div>

            {error && (
              <p className="rounded-lg bg-red-500/10 px-3 py-2 text-xs font-medium text-red-600 dark:text-red-400">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading || !tokenInput.trim()}
              className="inline-flex h-10 w-full items-center justify-center rounded-xl bg-[var(--cta-bg)] px-4 text-sm font-semibold text-[var(--cta-text)] hover:opacity-90 disabled:opacity-50 transition-opacity"
            >
              {loading
                ? isZh
                  ? "验证中…"
                  : "Verifying…"
                : isZh
                  ? "解锁审核后台"
                  : "Unlock Console"}
            </button>
          </form>
        </div>
      </div>
    );
  }

  const visible = data.candidates.filter((c) => c.status === tab);

  const tabs: Array<{ id: CandidateStatus; label: string; count: number }> = [
    { id: "pending", label: isZh ? "待审核" : "Pending", count: data.counts.pending },
    { id: "approved", label: isZh ? "已加入" : "Approved", count: data.counts.approved },
    { id: "rejected", label: isZh ? "已忽略" : "Rejected", count: data.counts.rejected },
  ];

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-6">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-6 w-6 text-[var(--accent)]" />
            <h1 className="text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl">
              {isZh ? "每日 Skill 候选审核台" : "Daily Skill Candidate Review"}
            </h1>
          </div>
          <p className="text-sm text-[var(--text-secondary)]">
            {isZh
              ? "GitHub Action + DeepSeek 每日自动发现并评分的热门开发 Skill，确认后自动提交到仓库并上线。"
              : "Daily GitHub + DeepSeek curated developer skills. Approve to publish directly to main."}
          </p>
        </div>

        <button
          type="button"
          onClick={handleLock}
          aria-label={isZh ? "退出登录" : "Lock console"}
          title={isZh ? "退出登录" : "Lock console"}
          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span>{isZh ? "锁定" : "Lock"}</span>
        </button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-3 pb-6 sm:grid-cols-4">
        <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4">
          <p className="text-xs text-[var(--text-secondary)]">{isZh ? "待审核" : "Pending"}</p>
          <p className="mt-1 font-mono text-2xl font-bold text-amber-500">{data.counts.pending}</p>
        </div>
        <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4">
          <p className="text-xs text-[var(--text-secondary)]">{isZh ? "已加入" : "Approved"}</p>
          <p className="mt-1 font-mono text-2xl font-bold text-emerald-500">
            {data.counts.approved}
          </p>
        </div>
        <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4">
          <p className="text-xs text-[var(--text-secondary)]">{isZh ? "已忽略" : "Rejected"}</p>
          <p className="mt-1 font-mono text-2xl font-bold text-[var(--text-secondary)]">
            {data.counts.rejected}
          </p>
        </div>
        <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4">
          <p className="text-xs text-[var(--text-secondary)]">
            {isZh ? "最近更新" : "Last Updated"}
          </p>
          <p className="mt-2 truncate font-mono text-xs text-[var(--text-primary)]">
            {formatDateTime(data.updatedAt, locale)}
          </p>
        </div>
      </div>

      {/* Quick-Add by URL (1-click publish directly without touching GitHub) */}
      <form
        onSubmit={handleQuickAdd}
        className="mb-6 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 sm:p-5"
      >
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Plus className="h-4 w-4 text-[var(--accent)]" />
            <h2 className="text-sm font-bold text-[var(--text-primary)]">
              {isZh ? "管理员一键添加（贴链接直发）" : "Admin 1-Click Add by URL"}
            </h2>
          </div>
          <span className="text-xs text-[var(--text-secondary)]">
            {isZh
              ? "无需打开 GitHub、无需提 PR，自动拉取 SKILL.md 并直接上线"
              : "Fetches SKILL.md and publishes straight to the live catalog"}
          </span>
        </div>

        <div className="flex flex-col gap-2.5 sm:flex-row">
          <div className="relative flex-1">
            <Link2 className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--text-secondary)]" />
            <input
              type="url"
              required
              value={quickUrl}
              onChange={(e) => setQuickUrl(e.target.value)}
              placeholder={
                isZh
                  ? "粘贴 GitHub 仓库 / 目录 / SKILL.md 链接…"
                  : "Paste GitHub repo, directory, or SKILL.md URL…"
              }
              className="h-10 w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] pr-3 pl-9 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--border-strong)]"
            />
          </div>

          <select
            value={quickCategory}
            onChange={(e) => setQuickCategory(e.target.value as SkillCategory | "auto")}
            aria-label={isZh ? "选择分类" : "Select category"}
            className="h-10 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-xs font-medium text-[var(--text-primary)] outline-none"
          >
            <option value="auto">{isZh ? "分类：自动识别" : "Category: Auto"}</option>
            {SKILL_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {CATEGORY_LABELS[cat]?.[locale] || cat}
              </option>
            ))}
          </select>

          <button
            type="submit"
            disabled={quickAdding || !quickUrl.trim()}
            className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[var(--cta-bg)] px-4 text-xs font-semibold text-[var(--cta-text)] hover:opacity-90 disabled:opacity-50 transition-opacity"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>
              {quickAdding ? (isZh ? "上架中…" : "Publishing…") : isZh ? "一键添加" : "Add Now"}
            </span>
          </button>
        </div>
      </form>

      {toast && (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-700 dark:text-emerald-300">
          <span>{toast.message}</span>
          {toast.href && (
            <Link
              href={toast.href}
              className="inline-flex items-center gap-1 font-semibold underline"
            >
              <span>{isZh ? "查看上线页面" : "View Skill"}</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
          )}
        </div>
      )}

      {error && (
        <div className="mb-5 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-600 dark:text-red-400">
          {error}
        </div>
      )}

      {/* Status Tabs */}
      <div className="mb-6 flex flex-wrap items-center gap-2">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={cn(
              "inline-flex h-9 items-center gap-1.5 rounded-lg px-3.5 text-xs font-semibold transition-colors",
              tab === t.id
                ? "bg-[var(--cta-bg)] text-[var(--cta-text)]"
                : "border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]",
            )}
          >
            <span>{t.label}</span>
            <span className="tabular-nums opacity-75">{t.count}</span>
          </button>
        ))}
      </div>

      {/* Candidate List */}
      {visible.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)] p-12 text-center">
          <Sparkles className="mx-auto h-8 w-8 text-[var(--text-secondary)]" />
          <p className="mt-3 text-sm font-semibold text-[var(--text-primary)]">
            {tab === "pending"
              ? isZh
                ? "当前没有待审核的候选 Skill"
                : "No pending skill candidates"
              : isZh
                ? "暂无记录"
                : "No items in this view"}
          </p>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            {isZh
              ? "GitHub Action 每日 09:00 自动运行 DeepSeek 发现任务，也可以在 GitHub Actions 中手动触发。"
              : "Daily GitHub Action queues new candidates at 01:00 UTC, or trigger workflow_dispatch manually."}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {visible.map((candidate) => {
            const isBusy = busyId === candidate.id;
            const isExpanded = expandedId === candidate.id;
            const selectedCategory = categoryOverrides[candidate.id] || candidate.category;

            return (
              <article
                key={candidate.id}
                className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-base font-bold text-[var(--text-primary)]">
                        {candidate.name}
                      </h2>
                      <code className="rounded bg-[var(--bg-subtle)] px-1.5 py-0.5 font-mono text-xs text-[var(--text-secondary)]">
                        {candidate.slug}
                      </code>
                      <span className="inline-flex items-center gap-1 rounded-md bg-emerald-500/10 px-2 py-0.5 font-mono text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                        <Sparkles className="h-3 w-3" />
                        <span>DeepSeek {candidate.qualityScore}/100</span>
                      </span>
                      <a
                        href={candidate.repoUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 rounded-md border border-[var(--border-hairline)] px-2 py-0.5 font-mono text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                      >
                        <Star className="h-3 w-3 text-amber-500" />
                        <span>
                          {candidate.repo} · {candidate.stars.toLocaleString()}
                        </span>
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>

                    <p className="text-sm leading-relaxed text-[var(--text-primary)]">
                      {isZh ? candidate.summaryZh : candidate.summaryEn}
                    </p>

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      {candidate.tags.map((tag) => (
                        <span
                          key={tag}
                          className="rounded-md bg-[var(--bg-subtle)] px-2 py-0.5 font-mono text-[11px] text-[var(--text-secondary)]"
                        >
                          #{tag}
                        </span>
                      ))}
                      <button
                        type="button"
                        onClick={() => setExpandedId(isExpanded ? null : candidate.id)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent)] hover:underline"
                      >
                        <span>{isZh ? "预览 SKILL.md" : "Preview SKILL.md"}</span>
                        {isExpanded ? (
                          <ChevronUp className="h-3.5 w-3.5" />
                        ) : (
                          <ChevronDown className="h-3.5 w-3.5" />
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Review Controls */}
                  {candidate.status === "pending" ? (
                    <div className="flex flex-wrap items-center gap-2">
                      <select
                        value={selectedCategory}
                        onChange={(e) =>
                          setCategoryOverrides((prev) => ({
                            ...prev,
                            [candidate.id]: e.target.value as SkillCategory,
                          }))
                        }
                        aria-label={isZh ? "选择分类" : "Select category"}
                        className="h-9 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2.5 text-xs font-medium text-[var(--text-primary)] outline-none"
                      >
                        {SKILL_CATEGORIES.map((cat) => (
                          <option key={cat} value={cat}>
                            {CATEGORY_LABELS[cat]?.[locale] || cat}
                          </option>
                        ))}
                      </select>

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleReview(candidate, "approve")}
                        className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-50"
                      >
                        <Check className="h-3.5 w-3.5" />
                        <span>
                          {isBusy ? (isZh ? "提交中…" : "Working…") : isZh ? "确认加入" : "Approve"}
                        </span>
                      </button>

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleReview(candidate, "reject")}
                        aria-label={isZh ? "忽略" : "Reject"}
                        title={isZh ? "忽略" : "Reject"}
                        className="inline-flex h-9 items-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-xs font-semibold text-[var(--text-secondary)] hover:border-red-500/40 hover:text-red-500 disabled:opacity-50"
                      >
                        <X className="h-3.5 w-3.5" />
                        <span>{isZh ? "忽略" : "Reject"}</span>
                      </button>
                    </div>
                  ) : candidate.status === "approved" && candidate.publishedSlug ? (
                    <Link
                      href={`/skills/${candidate.publishedSlug}`}
                      className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 text-xs font-semibold text-emerald-600 dark:text-emerald-400"
                    >
                      <span>{isZh ? "已上线" : "Published"}</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </Link>
                  ) : (
                    <span className="rounded-lg bg-[var(--bg-subtle)] px-2.5 py-1 text-xs font-medium text-[var(--text-secondary)]">
                      {isZh ? "已忽略" : "Rejected"}
                    </span>
                  )}
                </div>

                {isExpanded && (
                  <pre className="mt-4 max-h-72 overflow-auto rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-4 font-mono text-xs leading-relaxed text-[var(--text-secondary)] whitespace-pre-wrap">
                    {candidate.rawPreview}
                  </pre>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
