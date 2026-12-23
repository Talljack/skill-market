"use client";

import {
  ArrowUpRight,
  Check,
  Copy,
  GitBranch,
  Layers,
  RefreshCw,
  Search,
  Terminal,
} from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { useI18n } from "@/lib/i18n/provider";
import type { SkillCategory, SkillSummary } from "@/lib/skills/parser";
import type { ListSkillsResult } from "@/lib/skills/registry";
import { cn } from "@/lib/utils";

const CATEGORY_LABELS: Record<SkillCategory | "all", { zh: string; en: string }> = {
  all: { zh: "全部", en: "All" },
  engineering: { zh: "工程开发", en: "Engineering" },
  architecture: { zh: "系统架构", en: "Architecture" },
  workflow: { zh: "研发流程", en: "Workflow" },
  security: { zh: "安全审计", en: "Security" },
  data: { zh: "数据工程", en: "Data" },
  "ai-agents": { zh: "AI Agents", en: "AI Agents" },
  productivity: { zh: "效率工具", en: "Productivity" },
};

export function SkillCatalog({
  initialData,
  compact = false,
}: {
  initialData: ListSkillsResult;
  compact?: boolean;
}) {
  const { locale } = useI18n();
  const isZh = locale === "zh";

  const [data, setData] = useState<ListSkillsResult>(initialData);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<string>("all");
  const [syncing, setSyncing] = useState(false);
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return data.skills.filter((skill) => {
      if (category !== "all" && skill.category !== category) return false;
      if (!q) return true;
      const hay =
        `${skill.slug} ${skill.name} ${skill.description} ${skill.tags.join(" ")} ${skill.category}`.toLowerCase();
      return hay.includes(q);
    });
  }, [data.skills, query, category]);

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

  const handleCopyInstall = async (skill: SkillSummary) => {
    const cmd = `mkdir -p ~/.agents/skills/${skill.slug} && curl -fsSL "https://raw.githubusercontent.com/${data.repo}/main/skills/${skill.slug}/SKILL.md" -o ~/.agents/skills/${skill.slug}/SKILL.md`;
    try {
      await navigator.clipboard.writeText(cmd);
      setCopiedSlug(skill.slug);
      setTimeout(() => setCopiedSlug(null), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div className="space-y-6">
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
                  ? `GitHub 实时同步 (${data.repo})`
                  : `GitHub Live (${data.repo})`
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
            <span>{isZh ? "同步仓库" : "Sync"}</span>
          </button>
        </div>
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
              ? "试试更换关键词，或者前往发布页创建你的新 Skill。"
              : "Try another keyword or publish a new skill to your registry."}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {visibleSkills.map((skill) => {
            const isCopied = copiedSlug === skill.slug;
            return (
              <article
                key={skill.slug}
                className="group flex flex-col justify-between rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 hover:border-[var(--border-strong)] transition-colors duration-150"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <span className="inline-flex items-center rounded-md bg-[var(--bg-subtle)] px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-[var(--text-secondary)]">
                      {CATEGORY_LABELS[skill.category]?.[locale] || skill.category}
                    </span>
                    <span className="font-mono text-xs text-[var(--text-secondary)]">
                      v{skill.version}
                    </span>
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
                        <span>{isZh ? "已复制安装命令" : "Copied"}</span>
                      </>
                    ) : (
                      <>
                        <Terminal className="h-3.5 w-3.5" />
                        <span>{isZh ? "复制安装" : "Copy install"}</span>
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
