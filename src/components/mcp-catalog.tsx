"use client";

import {
  Check,
  Copy,
  ExternalLink,
  Globe,
  Plus,
  RotateCcw,
  Search,
  Server,
  Star,
  Terminal,
  X,
} from "lucide-react";
import { useMemo, useState } from "react";
import { siteConfig } from "@/config/site";
import { useI18n } from "@/lib/i18n/provider";
import type { McpCandidate } from "@/lib/skills/mcp-candidates";
import { buildMcpCliBatch, buildMcpJsonConfig } from "@/lib/skills/mcp-config";
import { matchesSkillSearchQuery } from "@/lib/skills/parser";
import { cn } from "@/lib/utils";

type TransportFilter = "all" | "http" | "stdio";
type ExportFormat = "json" | "cli";

export function McpCatalog({ items, skillCount }: { items: McpCandidate[]; skillCount?: number }) {
  const { locale } = useI18n();
  const isZh = locale === "zh";

  const [query, setQuery] = useState("");
  const [transport, setTransport] = useState<TransportFilter>("all");
  const [activeTag, setActiveTag] = useState<string>("all");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [exportFormat, setExportFormat] = useState<ExportFormat>("json");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [copiedSelfMcp, setCopiedSelfMcp] = useState(false);
  const [copiedBatch, setCopiedBatch] = useState(false);

  const selfMcpCmd = `claude mcp add --transport http skill-market ${siteConfig.brand.domain}/api/mcp`;

  const topTags = useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of items) {
      for (const tag of item.tags) {
        if (tag === "mcp") continue;
        counts.set(tag, (counts.get(tag) ?? 0) + 1);
      }
    }
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, 12);
  }, [items]);

  const counts = useMemo(
    () => ({
      all: items.length,
      http: items.filter((i) => i.transport === "http").length,
      stdio: items.filter((i) => i.transport === "stdio").length,
    }),
    [items],
  );

  const filtered = useMemo(() => {
    return items.filter((item) => {
      if (transport !== "all" && item.transport !== transport) return false;
      if (activeTag !== "all" && !item.tags.includes(activeTag)) return false;
      if (!query.trim()) return true;
      const hay = `${item.name} ${item.slug} ${item.repo} ${item.summaryZh} ${item.summaryEn} ${item.tags.join(" ")} ${item.transport}`;
      return matchesSkillSearchQuery(hay, query);
    });
  }, [items, transport, activeTag, query]);

  const selectedItems = useMemo(() => {
    if (selectedIds.length === 0) return [];
    const byId = new Map(items.map((item) => [item.id, item]));
    return selectedIds
      .map((id) => byId.get(id))
      .filter((item): item is McpCandidate => Boolean(item));
  }, [items, selectedIds]);

  const hasFilters = query.trim().length > 0 || transport !== "all" || activeTag !== "all";

  const handleReset = () => {
    setQuery("");
    setTransport("all");
    setActiveTag("all");
  };

  const handleToggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const handleCopyOne = async (id: string, cmd: string) => {
    try {
      await navigator.clipboard.writeText(cmd);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1600);
    } catch {
      // ignore
    }
  };

  const handleCopySelf = async () => {
    try {
      await navigator.clipboard.writeText(selfMcpCmd);
      setCopiedSelfMcp(true);
      setTimeout(() => setCopiedSelfMcp(false), 1600);
    } catch {
      // ignore
    }
  };

  const handleCopyBatch = async () => {
    if (selectedItems.length === 0) return;
    const output =
      exportFormat === "json" ? buildMcpJsonConfig(selectedItems) : buildMcpCliBatch(selectedItems);
    try {
      await navigator.clipboard.writeText(output);
      setCopiedBatch(true);
      setTimeout(() => setCopiedBatch(false), 1800);
    } catch {
      // ignore
    }
  };

  return (
    <div className="space-y-6">
      {/* SkillMarket Built-in Remote MCP Strip */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 lg:flex-row lg:items-center">
        <div className="min-w-0 space-y-1">
          <div className="flex items-center gap-2">
            <Server className="h-4 w-4 text-emerald-500" />
            <h2 className="text-sm font-bold text-[var(--text-primary)]">
              {isZh
                ? `SkillMarket 自带零安装 Remote HTTP MCP（实时按需检索 ${skillCount ? `${skillCount} 个` : "全站"} Skills）`
                : `SkillMarket Built-In Remote HTTP MCP (Search ${skillCount ? `${skillCount}` : "All"} Skills on Demand)`}
            </h2>
          </div>
          <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
            {isZh
              ? "把本站直接接入 Claude Code / Cursor / Codex，按需拉取任意 Skill 全文与附属脚本，无需把两百个目录全装到本地。"
              : "Connect SkillMarket directly to Claude Code, Cursor, or Codex to fetch SKILL.md and references on demand."}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2">
          <code className="max-w-[260px] truncate font-mono text-xs text-[var(--text-primary)] sm:max-w-[400px]">
            {selfMcpCmd}
          </code>
          <button
            type="button"
            onClick={handleCopySelf}
            aria-label={isZh ? "复制 SkillMarket MCP 命令" : "Copy SkillMarket MCP command"}
            className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[var(--bg-subtle)] text-[var(--text-primary)] hover:bg-[var(--border-hairline)] transition-colors"
          >
            {copiedSelfMcp ? (
              <Check className="h-3.5 w-3.5 text-emerald-500" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
          </button>
        </div>
      </div>

      {/* Toolbar: Search + Transport Segmented Filter */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-secondary)]" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              isZh
                ? "搜索 MCP 名称、仓库、场景（如 Playwright、Postgres、Figma…）"
                : "Search MCPs by name, repo, or use case (Playwright, Postgres, Figma...)"
            }
            aria-label={isZh ? "搜索 MCP" : "Search MCPs"}
            className="h-10 w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] pl-10 pr-9 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:border-[var(--border-strong)] focus:outline-none transition-colors duration-150"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label={isZh ? "清空搜索" : "Clear search"}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 inline-flex h-6 w-6 items-center justify-center rounded-md text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="tablist"
            aria-label={isZh ? "传输协议筛选" : "Transport filter"}
            className="inline-flex items-center rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-1"
          >
            {(
              [
                { id: "all", label: isZh ? "全部" : "All", count: counts.all },
                { id: "http", label: "Remote HTTP", count: counts.http },
                { id: "stdio", label: "Local STDIO", count: counts.stdio },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                role="tab"
                aria-selected={transport === opt.id}
                onClick={() => setTransport(opt.id)}
                className={cn(
                  "inline-flex h-7 items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold transition-colors duration-150",
                  transport === opt.id
                    ? "bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]",
                )}
              >
                <span>{opt.label}</span>
                <span className="tabular-nums opacity-70">{opt.count}</span>
              </button>
            ))}
          </div>

          {hasFilters && (
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 text-xs font-medium text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] transition-colors duration-150"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>{isZh ? "重置" : "Reset"}</span>
            </button>
          )}
        </div>
      </div>

      {/* Tag Strip */}
      {topTags.length > 0 && (
        <div className="no-scrollbar flex flex-nowrap items-center gap-1.5 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0">
          <button
            type="button"
            onClick={() => setActiveTag("all")}
            className={cn(
              "inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3 text-xs font-semibold transition-colors duration-150",
              activeTag === "all"
                ? "bg-[var(--cta-bg)] text-[var(--cta-text)]"
                : "border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]",
            )}
          >
            {isZh ? "全部领域" : "All Topics"}
          </button>
          {topTags.map(([tag, count]) => (
            <button
              key={tag}
              type="button"
              onClick={() => setActiveTag(activeTag === tag ? "all" : tag)}
              className={cn(
                "inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3 text-xs font-semibold transition-colors duration-150",
                activeTag === tag
                  ? "bg-[var(--cta-bg)] text-[var(--cta-text)]"
                  : "border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]",
              )}
            >
              <span>#{tag}</span>
              <span className="tabular-nums opacity-70">{count}</span>
            </button>
          ))}
        </div>
      )}

      {/* MCP Cards Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)] p-10 text-center">
          <Server className="mx-auto h-8 w-8 text-[var(--text-secondary)]" />
          <p className="mt-3 text-sm font-semibold text-[var(--text-primary)]">
            {isZh ? "没有匹配的 MCP Server" : "No matching MCP servers found"}
          </p>
          <button
            type="button"
            onClick={handleReset}
            className="mt-4 inline-flex h-9 items-center gap-1.5 rounded-xl bg-[var(--cta-bg)] px-4 text-xs font-semibold text-[var(--cta-text)] hover:opacity-90"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>{isZh ? "清空筛选" : "Clear filters"}</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((item) => {
            const isSelected = selectedIds.includes(item.id);
            const isCopied = copiedId === item.id;
            const isHttp = item.transport === "http";

            return (
              <article
                key={item.id}
                className={cn(
                  "flex flex-col justify-between rounded-2xl border bg-[var(--bg-surface)] p-5 transition-colors duration-150",
                  isSelected
                    ? "border-[var(--accent)]"
                    : "border-[var(--border-hairline)] hover:border-[var(--border-strong)]",
                )}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={cn(
                        "inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-mono text-[11px] font-semibold uppercase",
                        isHttp
                          ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                          : "bg-[var(--bg-subtle)] text-[var(--text-secondary)]",
                      )}
                    >
                      {isHttp ? <Globe className="h-3 w-3" /> : <Terminal className="h-3 w-3" />}
                      <span>{item.transport}</span>
                    </span>

                    <a
                      href={item.repoUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 font-mono text-xs tabular-nums text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
                    >
                      <Star className="h-3.5 w-3.5 text-amber-500" />
                      <span>{item.stars.toLocaleString()}</span>
                      <ExternalLink className="h-3 w-3 opacity-65" />
                    </a>
                  </div>

                  <div className="mt-3">
                    <h3 className="text-base font-bold tracking-tight text-[var(--text-primary)]">
                      {item.name}
                    </h3>
                    <p className="mt-0.5 truncate font-mono text-xs text-[var(--text-secondary)]">
                      {item.repo}
                    </p>
                  </div>

                  <p className="mt-2.5 line-clamp-3 text-sm leading-relaxed text-[var(--text-secondary)]">
                    {isZh ? item.summaryZh : item.summaryEn}
                  </p>

                  <div className="mt-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-[11px] text-[var(--text-primary)]">
                    <div className="truncate">{item.installCmd}</div>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between gap-2 border-t border-[var(--border-hairline)] pt-3.5">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleCopyOne(item.id, item.installCmd)}
                      className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[var(--bg-subtle)] px-2.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--border-hairline)] transition-colors duration-150"
                    >
                      {isCopied ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-500" />
                          <span>{isZh ? "已复制" : "Copied"}</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          <span>{isZh ? "复制接入命令" : "Copy install"}</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => handleToggleSelect(item.id)}
                      aria-label={
                        isSelected
                          ? isZh
                            ? `从 mcp.json 导出列表移除 ${item.name}`
                            : `Remove ${item.name} from mcp.json export`
                          : isZh
                            ? `加入批量导出 mcp.json：${item.name}`
                            : `Select ${item.name} for mcp.json export`
                      }
                      title={
                        isSelected
                          ? isZh
                            ? "已加入导出清单（点击移除）"
                            : "Selected for export"
                          : isZh
                            ? "多选批量生成 mcp.json"
                            : "Select for batch mcp.json export"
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

                  <a
                    href={item.repoUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--accent)] transition-colors"
                  >
                    <span>GitHub</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Floating Batch Export Dock */}
      {selectedItems.length > 0 && (
        <section
          aria-label={isZh ? "MCP 批量导出栏" : "Batch MCP export dock"}
          className="fixed inset-x-0 bottom-4 z-40 mx-auto max-w-2xl px-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)]/95 px-4 py-3 shadow-2xl backdrop-blur-md">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex h-6 items-center rounded-md bg-[var(--accent-soft)] px-2 font-mono text-xs font-bold tabular-nums text-[var(--accent)]">
                {selectedItems.length}
              </span>
              <div className="inline-flex items-center rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-0.5">
                <button
                  type="button"
                  onClick={() => setExportFormat("json")}
                  className={cn(
                    "rounded-md px-2.5 py-1 font-mono text-xs font-semibold transition-colors",
                    exportFormat === "json"
                      ? "bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs"
                      : "text-[var(--text-secondary)]",
                  )}
                >
                  mcp.json
                </button>
                <button
                  type="button"
                  onClick={() => setExportFormat("cli")}
                  className={cn(
                    "rounded-md px-2.5 py-1 font-mono text-xs font-semibold transition-colors",
                    exportFormat === "cli"
                      ? "bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs"
                      : "text-[var(--text-secondary)]",
                  )}
                >
                  CLI
                </button>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleCopyBatch}
                className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[var(--cta-bg)] px-3.5 text-xs font-semibold text-[var(--cta-text)] hover:opacity-90 transition-opacity"
              >
                {copiedBatch ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                    <span>
                      {exportFormat === "json"
                        ? isZh
                          ? "已复制 mcp.json"
                          : "Copied mcp.json"
                        : isZh
                          ? "已复制 CLI 命令"
                          : "Copied CLI cmds"}
                    </span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    <span>
                      {exportFormat === "json"
                        ? isZh
                          ? `复制 mcp.json (${selectedItems.length})`
                          : `Copy mcp.json (${selectedItems.length})`
                        : isZh
                          ? `复制 CLI (${selectedItems.length})`
                          : `Copy CLI (${selectedItems.length})`}
                    </span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => setSelectedIds([])}
                aria-label={isZh ? "清空已选 MCP" : "Clear selected MCPs"}
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] transition-colors"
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
