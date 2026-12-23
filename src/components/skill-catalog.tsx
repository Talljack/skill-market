"use client";

import {
  ArrowUpRight,
  Check,
  Copy,
  Flame,
  GitBranch,
  Layers,
  RefreshCw,
  Search,
  Star,
  Terminal,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useI18n } from "@/lib/i18n/provider";
import type { SkillCategory, SkillSummary } from "@/lib/skills/parser";
import type { ListSkillsResult } from "@/lib/skills/registry";
import { cn } from "@/lib/utils";

export const CATEGORY_LABELS: Record<SkillCategory | "all", { zh: string; en: string }> = {
  all: { zh: "全部", en: "All" },
  "design-ui": { zh: "设计美学与 UI", en: "Design & UI/UX" },
  "frontend-web": { zh: "前端性能与动效", en: "Frontend & Motion" },
  "ai-agents": { zh: "AI Agents 与评审", en: "AI Agents" },
  "testing-qa": { zh: "调试与测试 QA", en: "Debugging & QA" },
  "code-review": { zh: "代码审查与重构", en: "Code Review" },
  architecture: { zh: "系统架构与全栈", en: "Architecture" },
  "cloud-devops": { zh: "云原生与部署", en: "Cloud & DevOps" },
  data: { zh: "数据库与分析", en: "Data & Analytics" },
  security: { zh: "安全与自动化", en: "Security" },
  "growth-seo": { zh: "增长与 SEO", en: "Growth & SEO" },
  "writing-content": { zh: "写作与内容传播", en: "Writing & Content" },
  workflow: { zh: "规划与工作流", en: "Workflow" },
};

type ViewMode = "all" | "hot" | "recommended";
type SortMode = "hot" | "recommended" | "name";

const UPVOTED_STORAGE_KEY = "skill-market_upvoted_slugs";

export function SkillCatalog({
  initialData,
  compact = false,
  initialCategory = "all",
  initialView = "all",
}: {
  initialData: ListSkillsResult;
  compact?: boolean;
  initialCategory?: string;
  initialView?: ViewMode;
}) {
  const { locale } = useI18n();
  const isZh = locale === "zh";

  const [data, setData] = useState<ListSkillsResult>(initialData);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<string>(initialCategory || "all");
  const [viewMode, setViewMode] = useState<ViewMode>(initialView);
  const [sortMode, setSortMode] = useState<SortMode>(
    initialView === "recommended" ? "recommended" : "hot",
  );
  const [syncing, setSyncing] = useState(false);
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);
  const [upvotedSlugs, setUpvotedSlugs] = useState<string[]>([]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(UPVOTED_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as unknown;
        if (Array.isArray(parsed)) {
          setUpvotedSlugs(parsed.filter((item): item is string => typeof item === "string"));
        }
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = data.skills.filter((skill) => {
      if (viewMode === "recommended" && !skill.featured) return false;
      if (category !== "all" && skill.category !== category) return false;
      if (!q) return true;
      const hay =
        `${skill.slug} ${skill.name} ${skill.description} ${skill.tags.join(" ")} ${skill.category}`.toLowerCase();
      return hay.includes(q);
    });

    const sorted = [...list].sort((a, b) => {
      if (viewMode === "hot" || sortMode === "hot") {
        return b.hotScore - a.hotScore || a.name.localeCompare(b.name);
      }
      if (sortMode === "recommended") {
        if (a.featured !== b.featured) return a.featured ? -1 : 1;
        return b.hotScore - a.hotScore || a.name.localeCompare(b.name);
      }
      return a.name.localeCompare(b.name);
    });

    if (viewMode === "hot") {
      return sorted.slice(0, 10);
    }
    return sorted;
  }, [data.skills, query, category, viewMode, sortMode]);

  const visibleSkills = compact ? filtered.slice(0, 6) : filtered;

  const handleRefresh = async () => {
    setSyncing(true);
    try {
      const res = await fetch("/api/skills?refresh=1", { cache: "no-store" });
      if (res.ok) {
        const next = (await res.json()) as ListSkillsResult;
        setData(next);
      }
    } finally {
      setSyncing(false);
    }
  };

  const trackEngagement = async (slug: string, action: "copy" | "upvote") => {
    try {
      const res = await fetch(`/api/skills/${encodeURIComponent(slug)}/track`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      if (!res.ok) return;
      const json = (await res.json()) as {
        ok?: boolean;
        installCopies?: number;
        upvotes?: number;
        hotScore?: number;
      };
      if (json.ok && typeof json.hotScore === "number") {
        setData((prev) => ({
          ...prev,
          skills: prev.skills.map((item) =>
            item.slug === slug
              ? {
                  ...item,
                  installCopies: json.installCopies ?? item.installCopies,
                  upvotes: json.upvotes ?? item.upvotes,
                  hotScore: json.hotScore ?? item.hotScore,
                }
              : item,
          ),
        }));
      }
    } catch {
      // ignore tracking errors
    }
  };

  const handleCopyInstall = async (skill: SkillSummary) => {
    const cmd = `npx skills add ${data.repo} --skill ${skill.slug}`;
    try {
      await navigator.clipboard.writeText(cmd);
      setCopiedSlug(skill.slug);
      setTimeout(() => setCopiedSlug(null), 1800);
      void trackEngagement(skill.slug, "copy");
    } catch {
      // ignore clipboard errors
    }
  };

  const handleUpvote = (slug: string) => {
    if (upvotedSlugs.includes(slug)) return;
    const next = [...upvotedSlugs, slug];
    setUpvotedSlugs(next);
    try {
      localStorage.setItem(UPVOTED_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
    void trackEngagement(slug, "upvote");
  };

  return (
    <div className="space-y-5">
      {/* Top Toolbar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-secondary)]" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              isZh
                ? "搜索 Skill 名称、标签或描述…"
                : "Search skills by name, tag, or description..."
            }
            aria-label={isZh ? "搜索 Skill" : "Search skills"}
            className="h-10 w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] pl-10 pr-4 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:border-[var(--border-strong)] focus:outline-none transition-colors duration-150"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!compact && (
            <select
              value={sortMode}
              onChange={(e) => setSortMode(e.target.value as SortMode)}
              aria-label={isZh ? "排序方式" : "Sort skills"}
              className="h-8 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 text-xs font-medium text-[var(--text-primary)] focus:border-[var(--border-strong)] focus:outline-none"
            >
              <option value="hot">{isZh ? "按热度排序" : "Sort: Hot"}</option>
              <option value="recommended">{isZh ? "推荐优先" : "Sort: Recommended"}</option>
              <option value="name">{isZh ? "按名称 A-Z" : "Sort: Name A-Z"}</option>
            </select>
          )}

          <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-1 text-xs font-medium text-[var(--text-secondary)]">
            <span
              className={cn(
                "h-2 w-2 rounded-full",
                data.source === "github" ? "bg-emerald-500" : "bg-amber-500",
              )}
            />
            <GitBranch className="h-3.5 w-3.5" />
            <span>
              {data.source === "github"
                ? isZh
                  ? `GitHub 实时同步 (${data.total})`
                  : `GitHub Live (${data.total})`
                : isZh
                  ? `本地仓库模式 (${data.total})`
                  : `Local Registry (${data.total})`}
            </span>
          </span>

          <button
            type="button"
            onClick={handleRefresh}
            disabled={syncing}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-subtle)] disabled:opacity-60 transition-colors duration-150"
          >
            <RefreshCw className={cn("h-3.5 w-3.5", syncing && "animate-spin")} />
            <span>{isZh ? "同步" : "Sync"}</span>
          </button>
        </div>
      </div>

      {/* Quick View Switcher: All / Hot Top 10 / Recommended */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setViewMode("all")}
          className={cn(
            "inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-3 text-xs font-semibold transition-colors duration-150",
            viewMode === "all"
              ? "bg-[var(--bg-subtle)] text-[var(--text-primary)] ring-1 ring-[var(--border-strong)]"
              : "text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]",
          )}
        >
          <span>{isZh ? "全部 Skills" : "All Skills"}</span>
          <span className="tabular-nums opacity-70">{data.total}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setViewMode("hot");
            setSortMode("hot");
          }}
          className={cn(
            "inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-3 text-xs font-semibold transition-colors duration-150",
            viewMode === "hot"
              ? "bg-red-500/15 text-red-600 ring-1 ring-red-500/40 dark:text-red-400"
              : "text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]",
          )}
        >
          <Flame className="h-3.5 w-3.5 fill-red-500/20 text-red-500" />
          <span>{isZh ? "Hot 热度榜" : "Hot Ranking"}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setViewMode("recommended");
            setSortMode("recommended");
          }}
          className={cn(
            "inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-3 text-xs font-semibold transition-colors duration-150",
            viewMode === "recommended"
              ? "bg-emerald-500/15 text-emerald-600 ring-1 ring-emerald-500/40 dark:text-emerald-400"
              : "text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]",
          )}
        >
          <Star className="h-3.5 w-3.5 text-emerald-500" />
          <span>{isZh ? "站长推荐" : "Recommended"}</span>
          <span className="tabular-nums opacity-75">{data.featuredSkills.length}</span>
        </button>
      </div>

      {/* Category Filter Pills (single-row horizontal scroll on mobile, wrap on sm+) */}
      <div className="flex flex-nowrap items-center gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0">
        <button
          type="button"
          onClick={() => setCategory("all")}
          className={cn(
            "inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 text-xs font-semibold transition-colors duration-150",
            category === "all"
              ? "bg-[var(--cta-bg)] text-[var(--cta-text)]"
              : "border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]",
          )}
        >
          <span>{CATEGORY_LABELS.all[locale]}</span>
          <span className="tabular-nums opacity-75">{data.total}</span>
        </button>

        {data.categories.map((cat) => {
          const active = category === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategory(cat.id)}
              className={cn(
                "inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 text-xs font-semibold transition-colors duration-150",
                active
                  ? "bg-[var(--cta-bg)] text-[var(--cta-text)]"
                  : "border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]",
              )}
            >
              <span>{CATEGORY_LABELS[cat.id]?.[locale] || cat.id}</span>
              <span className="tabular-nums opacity-75">{cat.count}</span>
            </button>
          );
        })}
      </div>

      {/* Skills Grid */}
      {visibleSkills.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)] p-10 text-center">
          <Layers className="mx-auto h-8 w-8 text-[var(--text-secondary)]" />
          <p className="mt-3 text-sm font-medium text-[var(--text-primary)]">
            {isZh ? "没有匹配的 Skill" : "No matching skills found"}
          </p>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            {isZh
              ? "试试更换关键词，或者前往发布页提交你的新 Skill。"
              : "Try another keyword or submit a new skill to the registry."}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {visibleSkills.map((skill, idx) => {
            const isCopied = copiedSlug === skill.slug;
            const isUpvoted = upvotedSlugs.includes(skill.slug);
            return (
              <article
                key={skill.slug}
                className="group flex flex-col justify-between rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 hover:border-[var(--border-strong)] transition-colors duration-150"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {viewMode === "hot" && (
                        <span className="inline-flex items-center rounded-md bg-amber-500/15 px-1.5 py-0.5 font-mono text-[11px] font-bold text-amber-600 dark:text-amber-400">
                          #{idx + 1}
                        </span>
                      )}
                      <span className="inline-flex items-center rounded-md bg-[var(--bg-subtle)] px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-[var(--text-secondary)]">
                        {CATEGORY_LABELS[skill.category]?.[locale] || skill.category}
                      </span>
                      {skill.featured && (
                        <span className="inline-flex items-center gap-0.5 rounded-md bg-emerald-500/10 px-1.5 py-0.5 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                          <Star className="h-3 w-3 fill-current" />
                          <span>{isZh ? "推荐" : "Pick"}</span>
                        </span>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => handleUpvote(skill.slug)}
                      disabled={isUpvoted}
                      title={isZh ? "热度点赞" : "Upvote skill"}
                      aria-label={isZh ? `为 ${skill.name} 点赞` : `Upvote ${skill.name}`}
                      className={cn(
                        "inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 font-mono text-xs tabular-nums transition-colors duration-150",
                        isUpvoted
                          ? "bg-red-500/15 text-red-600 dark:text-red-400"
                          : "text-[var(--text-secondary)] hover:bg-red-500/10 hover:text-red-500",
                      )}
                    >
                      <Flame
                        className={cn(
                          "h-3.5 w-3.5 text-red-500",
                          isUpvoted ? "fill-red-500" : "fill-red-500/20",
                        )}
                      />
                      <span>{skill.hotScore}</span>
                    </button>
                  </div>

                  <Link href={`/skills/${skill.slug}`} className="mt-3 block">
                    <h3 className="text-base font-bold tracking-tight text-[var(--text-primary)] group-hover:text-[var(--accent)] transition-colors duration-150">
                      {skill.name}
                    </h3>
                    <p className="mt-0.5 font-mono text-xs text-[var(--text-secondary)]">
                      {skill.slug}
                    </p>
                  </Link>

                  <p className="mt-2.5 line-clamp-3 text-sm leading-relaxed text-[var(--text-secondary)]">
                    {skill.description}
                  </p>

                  <div className="mt-3.5 flex flex-wrap gap-1.5">
                    {skill.tags.slice(0, 4).map((tag) => (
                      <span
                        key={tag}
                        className="rounded-md border border-[var(--border-hairline)] px-2 py-0.5 text-[11px] text-[var(--text-secondary)]"
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="mt-5 flex items-center justify-between gap-2 border-t border-[var(--border-hairline)] pt-3.5">
                  <button
                    type="button"
                    onClick={() => handleCopyInstall(skill)}
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[var(--bg-subtle)] px-2.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--border-hairline)] transition-colors duration-150"
                  >
                    {isCopied ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-500" />
                        <span>{isZh ? "已复制 npx 命令" : "Copied npx cmd"}</span>
                      </>
                    ) : (
                      <>
                        <Terminal className="h-3.5 w-3.5" />
                        <span>{isZh ? "一键安装" : "Copy install"}</span>
                        <Copy className="h-3 w-3 opacity-60" />
                      </>
                    )}
                  </button>

                  <Link
                    href={`/skills/${skill.slug}`}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--text-primary)] hover:text-[var(--accent)] transition-colors duration-150"
                  >
                    <span>{isZh ? "查看详情" : "Details"}</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
