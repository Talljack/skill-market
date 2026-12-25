"use client";

import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Copy,
  Flame,
  GitBranch,
  Layers,
  RotateCcw,
  Search,
  Star,
  Terminal,
  X,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useI18n } from "@/lib/i18n/provider";
import { CATEGORY_LABELS, type SkillSummary } from "@/lib/skills/parser";
import type { ListSkillsResult } from "@/lib/skills/registry";
import { cn } from "@/lib/utils";

export { CATEGORY_LABELS };

type ViewMode = "all" | "hot" | "recommended";
type SortMode = "hot" | "recommended" | "name";

const UPVOTED_STORAGE_KEY = "skill-market_upvoted_slugs";
const PAGE_SIZE = 24;

export function SkillCatalog({
  initialData,
  compact = false,
  initialCategory = "all",
  initialView = "all",
  initialQuery = "",
}: {
  initialData: ListSkillsResult;
  compact?: boolean;
  initialCategory?: string;
  initialView?: ViewMode;
  initialQuery?: string;
}) {
  const { locale } = useI18n();
  const isZh = locale === "zh";

  const [data, setData] = useState<ListSkillsResult>(initialData);
  const [query, setQuery] = useState(initialQuery);
  const [category, setCategory] = useState<string>(initialCategory || "all");
  const [viewMode, setViewMode] = useState<ViewMode>(initialView);
  const [sortMode, setSortMode] = useState<SortMode>(
    initialView === "recommended" ? "recommended" : "hot",
  );
  const [visibleCount, setVisibleCount] = useState<number>(PAGE_SIZE);
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);
  const [upvotedSlugs, setUpvotedSlugs] = useState<string[]>([]);

  useEffect(() => {
    setCategory(initialCategory || "all");
  }, [initialCategory]);

  useEffect(() => {
    setViewMode(initialView);
    if (initialView === "recommended") setSortMode("recommended");
    else if (initialView === "hot") setSortMode("hot");
  }, [initialView]);

  useEffect(() => {
    setQuery(initialQuery);
  }, [initialQuery]);

  // Shallow-sync URL params on the full /skills page so filtered views are shareable
  useEffect(() => {
    if (compact || typeof window === "undefined") return;
    if (window.location.pathname !== "/skills") return;
    const params = new URLSearchParams();
    if (category && category !== "all") params.set("category", category);
    if (viewMode !== "all") params.set("view", viewMode);
    if (query.trim()) params.set("q", query.trim());
    const qs = params.toString();
    const nextUrl = qs ? `/skills?${qs}` : "/skills";
    if (`${window.location.pathname}${window.location.search}` !== nextUrl) {
      window.history.replaceState(null, "", nextUrl);
    }
  }, [compact, category, viewMode, query]);

  // Reset pagination whenever filter inputs change
  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [query, category, viewMode, sortMode]);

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
      const catLabel = CATEGORY_LABELS[skill.category]?.[locale] || "";
      const hay =
        `${skill.slug} ${skill.name} ${skill.author} ${skill.description} ${skill.tags.join(" ")} ${skill.category} ${catLabel}`.toLowerCase();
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
  }, [data.skills, query, category, viewMode, sortMode, locale]);

  const visibleSkills = compact ? filtered.slice(0, 6) : filtered.slice(0, visibleCount);
  const hasActiveFilters = query.trim().length > 0 || category !== "all" || viewMode !== "all";

  const resetFilters = () => {
    setQuery("");
    setCategory("all");
    setViewMode("all");
    setSortMode("hot");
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

  const fullDirectoryHref = useMemo(() => {
    const params = new URLSearchParams();
    if (category && category !== "all") params.set("category", category);
    if (viewMode !== "all") params.set("view", viewMode);
    if (query.trim()) params.set("q", query.trim());
    const qs = params.toString();
    return qs ? `/skills?${qs}` : "/skills";
  }, [category, viewMode, query]);

  return (
    <div className="space-y-4">
      {/* Unified Toolbar: Search + Segmented View Control + Sort */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-secondary)]" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              isZh
                ? "搜索 Skill 名称、作者、标签或描述…"
                : "Search skills by name, author, tag, or description..."
            }
            aria-label={isZh ? "搜索 Skill" : "Search skills"}
            className="h-10 w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] pl-10 pr-9 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:border-[var(--border-strong)] focus:outline-none transition-colors duration-150"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label={isZh ? "清空搜索词" : "Clear search"}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 inline-flex h-6 w-6 items-center justify-center rounded-md text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Connected Segmented View Control */}
          <div
            role="tablist"
            aria-label={isZh ? "视图模式" : "View mode"}
            className="inline-flex items-center rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === "all"}
              onClick={() => setViewMode("all")}
              className={cn(
                "inline-flex h-7 items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold transition-colors duration-150",
                viewMode === "all"
                  ? "bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]",
              )}
            >
              <span>{isZh ? "全部" : "All"}</span>
              <span className="tabular-nums opacity-70">{data.total}</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={viewMode === "hot"}
              onClick={() => {
                setViewMode("hot");
                setSortMode("hot");
              }}
              className={cn(
                "inline-flex h-7 items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold transition-colors duration-150",
                viewMode === "hot"
                  ? "bg-[var(--bg-surface)] text-red-600 shadow-xs dark:text-red-400"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]",
              )}
            >
              <Flame className="h-3.5 w-3.5 fill-red-500/20 text-red-500" />
              <span>{isZh ? "热度 Top 10" : "Hot Top 10"}</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={viewMode === "recommended"}
              onClick={() => {
                setViewMode("recommended");
                setSortMode("recommended");
              }}
              className={cn(
                "inline-flex h-7 items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold transition-colors duration-150",
                viewMode === "recommended"
                  ? "bg-[var(--bg-surface)] text-emerald-600 shadow-xs dark:text-emerald-400"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]",
              )}
            >
              <Star className="h-3.5 w-3.5 fill-emerald-500/20 text-emerald-500" />
              <span>{isZh ? "推荐" : "Picks"}</span>
              <span className="tabular-nums opacity-75">{data.featuredSkills.length}</span>
            </button>
          </div>

          {!compact && (
            <select
              value={sortMode}
              onChange={(e) => setSortMode(e.target.value as SortMode)}
              aria-label={isZh ? "排序方式" : "Sort skills"}
              className="h-9 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 text-xs font-medium text-[var(--text-primary)] focus:border-[var(--border-strong)] focus:outline-none"
            >
              <option value="hot">{isZh ? "按热度排序" : "Sort: Hot"}</option>
              <option value="recommended">{isZh ? "推荐优先" : "Sort: Recommended"}</option>
              <option value="name">{isZh ? "按名称 A-Z" : "Sort: Name A-Z"}</option>
            </select>
          )}

          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 text-xs font-medium text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] transition-colors duration-150"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>{isZh ? "重置" : "Reset"}</span>
            </button>
          )}
        </div>
      </div>

      {/* Category Filter Strip (no ugly scrollbar on mobile, wrap on sm+) */}
      <div className="no-scrollbar flex flex-nowrap items-center gap-1.5 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0">
        <button
          type="button"
          onClick={() => setCategory("all")}
          className={cn(
            "inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 text-xs font-semibold transition-colors duration-150",
            category === "all"
              ? "bg-[var(--cta-bg)] text-[var(--cta-text)]"
              : "border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]",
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
              onClick={() => setCategory(active ? "all" : cat.id)}
              className={cn(
                "inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 text-xs font-semibold transition-colors duration-150",
                active
                  ? "bg-[var(--cta-bg)] text-[var(--cta-text)]"
                  : "border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]",
              )}
            >
              <span>{CATEGORY_LABELS[cat.id]?.[locale] || cat.id}</span>
              <span className="tabular-nums opacity-75">{cat.count}</span>
            </button>
          );
        })}
      </div>

      {/* Active Filter Status Bar */}
      {!compact && hasActiveFilters && (
        <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
          <span>
            {isZh
              ? `找到 ${filtered.length} 个匹配的 Skill`
              : `Showing ${filtered.length} matching skill${filtered.length === 1 ? "" : "s"}`}
          </span>
        </div>
      )}

      {/* Skills Grid */}
      {visibleSkills.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)] p-10 text-center">
          <Layers className="mx-auto h-8 w-8 text-[var(--text-secondary)]" />
          <p className="mt-3 text-sm font-semibold text-[var(--text-primary)]">
            {isZh ? "没有匹配的 Skill" : "No matching skills found"}
          </p>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            {isZh
              ? "试试更换关键词，或一键清空当前筛选条件。"
              : "Try another keyword or clear your current filters."}
          </p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="mt-4 inline-flex h-9 items-center gap-1.5 rounded-xl bg-[var(--cta-bg)] px-4 text-xs font-semibold text-[var(--cta-text)] hover:bg-[var(--cta-hover)] transition-colors"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>{isZh ? "清空筛选条件" : "Clear all filters"}</span>
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {visibleSkills.map((skill, idx) => {
              const isCopied = copiedSlug === skill.slug;
              const isUpvoted = upvotedSlugs.includes(skill.slug);
              const distinctSlug = skill.name.trim().toLowerCase() !== skill.slug.toLowerCase();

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
                        <span className="inline-flex items-center rounded-md bg-[var(--bg-subtle)] px-2 py-0.5 text-[11px] font-semibold text-[var(--text-secondary)]">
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
                      <p className="mt-0.5 flex items-center gap-1.5 truncate font-mono text-xs text-[var(--text-secondary)]">
                        <GitBranch className="h-3 w-3 shrink-0 opacity-70" />
                        <span className="truncate">{skill.author}</span>
                        <span aria-hidden="true">·</span>
                        <span className="shrink-0">
                          {skill.fileCount}{" "}
                          {isZh ? "文件" : skill.fileCount === 1 ? "file" : "files"}
                        </span>
                        {distinctSlug && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="truncate opacity-75">{skill.slug}</span>
                          </>
                        )}
                      </p>
                    </Link>

                    <p className="mt-2.5 line-clamp-3 text-sm leading-relaxed text-[var(--text-secondary)]">
                      {skill.description}
                    </p>

                    <div className="mt-3.5 flex flex-wrap gap-1.5">
                      {skill.tags.slice(0, 4).map((tag) => {
                        const tagActive = query.trim().toLowerCase() === tag.toLowerCase();
                        return (
                          <button
                            key={tag}
                            type="button"
                            onClick={() => setQuery(tagActive ? "" : tag)}
                            title={isZh ? `按标签 #${tag} 筛选` : `Filter by #${tag}`}
                            className={cn(
                              "rounded-md border px-2 py-0.5 text-[11px] transition-colors duration-150",
                              tagActive
                                ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)] font-semibold"
                                : "border-[var(--border-hairline)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]",
                            )}
                          >
                            #{tag}
                          </button>
                        );
                      })}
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

          {/* Pagination on Full Catalog / "View All Matches" on Homepage Compact Mode */}
          {compact
            ? filtered.length > 6 && (
                <div className="flex justify-center pt-3">
                  <Link
                    href={fullDirectoryHref}
                    className="inline-flex h-10 items-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-5 text-sm font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] transition-colors duration-150"
                  >
                    <span>
                      {isZh
                        ? `查看全部 ${filtered.length} 个匹配的 Skills`
                        : `View all ${filtered.length} matching skills`}
                    </span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              )
            : filtered.length > visibleCount && (
                <div className="flex flex-wrap items-center justify-center gap-3 pt-4">
                  <button
                    type="button"
                    onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
                    className="inline-flex h-10 items-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-5 text-sm font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] transition-colors duration-150"
                  >
                    <span>
                      {isZh
                        ? `加载更多（还剩 ${filtered.length - visibleCount} 个）`
                        : `Load more (${filtered.length - visibleCount} remaining)`}
                    </span>
                  </button>
                  {filtered.length - visibleCount > PAGE_SIZE && (
                    <button
                      type="button"
                      onClick={() => setVisibleCount(filtered.length)}
                      className="inline-flex h-10 items-center rounded-xl px-3 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors duration-150"
                    >
                      {isZh ? `展开全部 ${filtered.length} 个` : `Show all ${filtered.length}`}
                    </button>
                  )}
                </div>
              )}
        </>
      )}
    </div>
  );
}
