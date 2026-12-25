"use client";

import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Clock,
  Copy,
  Flame,
  GitBranch,
  Layers,
  ListPlus,
  Package,
  Plus,
  RotateCcw,
  Search,
  Star,
  Terminal,
  X,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useI18n } from "@/lib/i18n/provider";
import { resolveSkillPackCommand, SKILL_PACKS } from "@/lib/skills/packs";
import {
  buildBatchInstallCommand,
  CATEGORY_LABELS,
  matchesSkillSearchQuery,
  type SkillSummary,
} from "@/lib/skills/parser";
import type { ListSkillsResult } from "@/lib/skills/registry";
import { cn } from "@/lib/utils";

export { CATEGORY_LABELS };

export type ViewMode = "all" | "hot" | "recommended" | "new";
type SortMode = "hot" | "recommended" | "new" | "name";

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
    initialView === "recommended" ? "recommended" : initialView === "new" ? "new" : "hot",
  );
  const [visibleCount, setVisibleCount] = useState<number>(PAGE_SIZE);
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);
  const [copiedPackId, setCopiedPackId] = useState<string | null>(null);
  const [copiedBatch, setCopiedBatch] = useState(false);
  const [selectedSlugs, setSelectedSlugs] = useState<string[]>([]);
  const [upvotedSlugs, setUpvotedSlugs] = useState<string[]>([]);

  useEffect(() => {
    setCategory(initialCategory || "all");
  }, [initialCategory]);

  useEffect(() => {
    setViewMode(initialView);
    if (initialView === "recommended") setSortMode("recommended");
    else if (initialView === "new") setSortMode("new");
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

  const resolvedPacks = useMemo(
    () =>
      SKILL_PACKS.map((pack) => ({
        pack,
        ...resolveSkillPackCommand(pack, data.skills, data.repo),
      })),
    [data.skills, data.repo],
  );

  const selectedSkills = useMemo(() => {
    if (selectedSlugs.length === 0) return [];
    const bySlug = new Map(data.skills.map((s) => [s.slug, s]));
    return selectedSlugs
      .map((slug) => bySlug.get(slug))
      .filter((s): s is SkillSummary => Boolean(s));
  }, [data.skills, selectedSlugs]);

  const batchCommand = useMemo(
    () =>
      buildBatchInstallCommand(
        data.repo,
        selectedSkills.map((s) => s.name || s.slug),
      ),
    [data.repo, selectedSkills],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = data.skills.filter((skill) => {
      if (viewMode === "recommended" && !skill.featured) return false;
      if (category !== "all" && skill.category !== category) return false;
      if (!q) return true;
      const catLabel = CATEGORY_LABELS[skill.category]?.[locale] || "";
      const hay = `${skill.slug} ${skill.name} ${skill.author} ${skill.description} ${skill.descriptionZh || ""} ${skill.tags.join(" ")} ${skill.category} ${catLabel}`;
      return matchesSkillSearchQuery(hay, q);
    });

    const sorted = [...list].sort((a, b) => {
      if (viewMode === "hot") {
        return b.hotScore - a.hotScore || a.name.localeCompare(b.name);
      }
      if (viewMode === "new" || sortMode === "new") {
        const ta = Date.parse(a.addedAt || a.updatedAt) || 0;
        const tb = Date.parse(b.addedAt || b.updatedAt) || 0;
        return tb - ta || b.hotScore - a.hotScore || a.name.localeCompare(b.name);
      }
      if (sortMode === "hot") {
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
    if (viewMode === "new" && category === "all" && !q) {
      return sorted.slice(0, 24);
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
    const cmd = buildBatchInstallCommand(data.repo, [skill.name || skill.slug]);
    try {
      await navigator.clipboard.writeText(cmd);
      setCopiedSlug(skill.slug);
      setTimeout(() => setCopiedSlug(null), 1800);
      void trackEngagement(skill.slug, "copy");
    } catch {
      // ignore clipboard errors
    }
  };

  const handleToggleSelect = (slug: string) => {
    setSelectedSlugs((prev) =>
      prev.includes(slug) ? prev.filter((item) => item !== slug) : [...prev, slug],
    );
  };

  const handleCopyBatch = async () => {
    if (selectedSkills.length === 0) return;
    try {
      await navigator.clipboard.writeText(batchCommand);
      setCopiedBatch(true);
      setTimeout(() => setCopiedBatch(false), 2000);
      for (const s of selectedSkills.slice(0, 8)) {
        void trackEngagement(s.slug, "copy");
      }
    } catch {
      // ignore
    }
  };

  const handleCopyPack = async (packId: string, command: string, matched: SkillSummary[]) => {
    try {
      await navigator.clipboard.writeText(command);
      setCopiedPackId(packId);
      setTimeout(() => setCopiedPackId(null), 1800);
      for (const s of matched.slice(0, 6)) {
        void trackEngagement(s.slug, "copy");
      }
    } catch {
      // ignore
    }
  };

  const handleTogglePackSelection = (slugs: string[]) => {
    setSelectedSlugs((prev) => {
      const allSelected = slugs.every((slug) => prev.includes(slug));
      if (allSelected) {
        return prev.filter((slug) => !slugs.includes(slug));
      }
      return Array.from(new Set([...prev, ...slugs]));
    });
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
    <div className="space-y-5">
      {/* Curated Starter Packs (Full Directory View) */}
      {!compact && (
        <section
          aria-label={isZh ? "场景组合包一键安装" : "Curated Starter Packs"}
          className="space-y-3 pb-2"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Package className="h-4 w-4 text-[var(--accent)]" />
              <h2 className="text-base font-bold tracking-tight text-[var(--text-primary)]">
                {isZh ? "场景组合包一键装" : "Curated Starter Packs"}
              </h2>
            </div>
            <p className="text-xs text-[var(--text-secondary)]">
              {isZh
                ? "一键复制整包批量 npx 命令，或点右侧图标载入自选清单自由增删"
                : "Copy a full starter pack in one npx command, or load it into your custom batch"}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {resolvedPacks.map(({ pack, matched, command }) => {
              const packSlugs = matched.map((m) => m.slug);
              const allInBatch =
                packSlugs.length > 0 && packSlugs.every((s) => selectedSlugs.includes(s));
              const isPackCopied = copiedPackId === pack.id;

              return (
                <div
                  key={pack.id}
                  className="flex flex-col justify-between rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 hover:border-[var(--border-strong)] transition-colors duration-150"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-bold text-[var(--text-primary)]">
                          {pack.title[locale]}
                        </h3>
                        <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                          {pack.subtitle[locale]}
                        </p>
                      </div>
                      <span className="shrink-0 font-mono text-xs font-semibold tabular-nums text-[var(--text-secondary)]">
                        {matched.length} Skills
                      </span>
                    </div>

                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {matched.map((item) => (
                        <Link
                          key={item.slug}
                          href={`/skills/${item.slug}`}
                          className="rounded-md bg-[var(--bg-subtle)] px-2 py-0.5 font-mono text-[11px] text-[var(--text-secondary)] hover:text-[var(--accent)] transition-colors"
                        >
                          {item.slug}
                        </Link>
                      ))}
                    </div>
                  </div>

                  <div className="mt-3.5 flex items-center justify-between gap-2 border-t border-[var(--border-hairline)] pt-3">
                    <button
                      type="button"
                      onClick={() => handleCopyPack(pack.id, command, matched)}
                      className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[var(--cta-bg)] px-3 text-xs font-semibold text-[var(--cta-text)] hover:bg-[var(--cta-hover)] transition-colors duration-150"
                    >
                      {isPackCopied ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-400" />
                          <span>
                            {isZh
                              ? `已复制 ${matched.length} 个 Skill 命令`
                              : `Copied ${matched.length} skills`}
                          </span>
                        </>
                      ) : (
                        <>
                          <Terminal className="h-3.5 w-3.5" />
                          <span>{isZh ? "一键复制组合包" : "Copy Pack Command"}</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => handleTogglePackSelection(packSlugs)}
                      aria-label={
                        allInBatch
                          ? isZh
                            ? `从批量清单移除 ${pack.title.zh}`
                            : `Remove ${pack.title.en} from batch`
                          : isZh
                            ? `将 ${pack.title.zh} 载入批量清单`
                            : `Add ${pack.title.en} to batch`
                      }
                      title={
                        allInBatch
                          ? isZh
                            ? "已载入批量清单（点击移除）"
                            : "In batch list (click to remove)"
                          : isZh
                            ? "载入底部批量自选清单"
                            : "Load into batch selection"
                      }
                      className={cn(
                        "inline-flex h-8 w-8 items-center justify-center rounded-lg border transition-colors duration-150",
                        allInBatch
                          ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                          : "border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]",
                      )}
                    >
                      {allInBatch ? (
                        <Check className="h-3.5 w-3.5" />
                      ) : (
                        <ListPlus className="h-3.5 w-3.5" />
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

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
                ? "搜索 Skill 名称、中文简介、作者或标签…"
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
            className="inline-flex flex-wrap items-center rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-1"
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

            <button
              type="button"
              role="tab"
              aria-selected={viewMode === "new"}
              onClick={() => {
                setViewMode("new");
                setSortMode("new");
              }}
              className={cn(
                "inline-flex h-7 items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold transition-colors duration-150",
                viewMode === "new"
                  ? "bg-[var(--bg-surface)] text-[var(--accent)] shadow-xs"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]",
              )}
            >
              <Clock className="h-3.5 w-3.5" />
              <span>{isZh ? "最新上架" : "New"}</span>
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
              <option value="new">{isZh ? "最新上架优先" : "Sort: Newest"}</option>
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

      {/* Category Filter Strip */}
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
              const isSelected = selectedSlugs.includes(skill.slug);
              const distinctSlug = skill.name.trim().toLowerCase() !== skill.slug.toLowerCase();
              const displayDescription =
                isZh && skill.descriptionZh ? skill.descriptionZh : skill.description;

              return (
                <article
                  key={skill.slug}
                  className={cn(
                    "group flex flex-col justify-between rounded-2xl border bg-[var(--bg-surface)] p-5 transition-colors duration-150",
                    isSelected
                      ? "border-[var(--accent)]"
                      : "border-[var(--border-hairline)] hover:border-[var(--border-strong)]",
                  )}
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
                      {displayDescription}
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
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleCopyInstall(skill)}
                        className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[var(--bg-subtle)] px-2.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--border-hairline)] transition-colors duration-150"
                      >
                        {isCopied ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-emerald-500" />
                            <span>{isZh ? "已复制命令" : "Copied cmd"}</span>
                          </>
                        ) : (
                          <>
                            <Terminal className="h-3.5 w-3.5" />
                            <span>{isZh ? "一键安装" : "Copy install"}</span>
                            <Copy className="h-3 w-3 opacity-60" />
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleToggleSelect(skill.slug)}
                        aria-label={
                          isSelected
                            ? isZh
                              ? `从批量安装移除 ${skill.name}`
                              : `Remove ${skill.name} from batch install`
                            : isZh
                              ? `加入批量安装：${skill.name}`
                              : `Add ${skill.name} to batch install`
                        }
                        title={
                          isSelected
                            ? isZh
                              ? "已加入批量安装（点击移除）"
                              : "Selected for batch install (click to remove)"
                            : isZh
                              ? "加入多选批量安装"
                              : "Add to batch install"
                        }
                        className={cn(
                          "inline-flex h-8 w-8 items-center justify-center rounded-lg border transition-colors duration-150",
                          isSelected
                            ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                            : "border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]",
                        )}
                      >
                        {isSelected ? (
                          <Check className="h-3.5 w-3.5" />
                        ) : (
                          <Plus className="h-3.5 w-3.5" />
                        )}
                      </button>
                    </div>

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

      {/* Floating Multi-Select Batch Install Dock */}
      {selectedSkills.length > 0 && (
        <section
          aria-label={isZh ? "批量安装清单" : "Batch install dock"}
          className="fixed inset-x-0 bottom-4 z-40 mx-auto max-w-2xl px-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)]/95 px-4 py-3 shadow-2xl backdrop-blur-md">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span className="inline-flex h-5 items-center rounded-md bg-[var(--accent-soft)] px-2 font-mono text-xs font-bold tabular-nums text-[var(--accent)]">
                  {selectedSkills.length}
                </span>
                <span className="text-xs font-semibold text-[var(--text-primary)]">
                  {isZh
                    ? `已选 ${selectedSkills.length} 个 Skill 批量安装`
                    : `${selectedSkills.length} skill${selectedSkills.length === 1 ? "" : "s"} selected`}
                </span>
              </div>
              <p className="mt-1 truncate font-mono text-xs text-[var(--text-secondary)]">
                {batchCommand}
              </p>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={handleCopyBatch}
                className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[var(--cta-bg)] px-3.5 text-xs font-semibold text-[var(--cta-text)] hover:bg-[var(--cta-hover)] transition-colors duration-150"
              >
                {copiedBatch ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                    <span>{isZh ? "已复制批量命令" : "Copied Batch Cmd"}</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    <span>{isZh ? "复制批量安装命令" : "Copy Batch Command"}</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => setSelectedSlugs([])}
                aria-label={isZh ? "清空批量清单" : "Clear selected skills"}
                title={isZh ? "清空已选" : "Clear selection"}
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] transition-colors duration-150"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
