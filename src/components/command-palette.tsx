"use client";

import {
  ArrowRight,
  Check,
  Copy,
  Flame,
  Globe,
  Moon,
  Palette,
  Plus,
  Search,
  Star,
  Sun,
  Terminal,
  X,
} from "lucide-react";
import { useRouter } from "next/navigation";
import type React from "react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CATEGORY_LABELS } from "@/components/skill-catalog";
import { siteConfig } from "@/config/site";
import { OPEN_COMMAND_EVENT } from "@/lib/auth/events";
import { useI18n } from "@/lib/i18n/provider";
import { buildBatchInstallCommand, type SkillSummary } from "@/lib/skills/parser";
import type { ListSkillsResult } from "@/lib/skills/registry";
import { THEME_PRESETS, useTheme } from "@/lib/theme/provider";
import { cn } from "@/lib/utils";

let cachedSkillsPayload: { repo: string; skills: SkillSummary[] } | null = null;

interface PaletteItem {
  id: string;
  kind: "skill" | "action";
  group: string;
  label: string;
  subtitle?: string;
  hotScore?: number;
  featured?: boolean;
  slug?: string;
  cliTarget?: string;
  icon?: React.ComponentType<{ className?: string }>;
  run: () => void;
}

export default function CommandPalette() {
  const router = useRouter();
  const { dict, locale, toggleLocale } = useI18n();
  const isZh = locale === "zh";
  const { theme, preset, setPreset, toggleTheme } = useTheme();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const [skillsData, setSkillsData] = useState<{ repo: string; skills: SkillSummary[] } | null>(
    cachedSkillsPayload,
  );
  const [loadingSkills, setLoadingSkills] = useState(false);
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const ensureSkillsLoaded = useCallback(async () => {
    if (cachedSkillsPayload) {
      setSkillsData(cachedSkillsPayload);
      return;
    }
    setLoadingSkills(true);
    try {
      const res = await fetch("/api/skills");
      if (!res.ok) return;
      const json = (await res.json()) as ListSkillsResult;
      const payload = { repo: json.repo, skills: json.skills };
      cachedSkillsPayload = payload;
      setSkillsData(payload);
    } catch {
      // ignore network error
    } finally {
      setLoadingSkills(false);
    }
  }, []);

  useEffect(() => {
    if (open) {
      inputRef.current?.focus();
      void ensureSkillsLoaded();
    }
  }, [open, ensureSkillsLoaded]);

  useEffect(() => {
    const onOpen = () => {
      setQuery("");
      setActiveIndex(0);
      setOpen(true);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((v) => !v);
        return;
      }
      if (e.key === "Escape") {
        setOpen(false);
        return;
      }
      if (e.key === "/" && !open && !e.metaKey && !e.ctrlKey && !e.altKey) {
        const target = e.target as HTMLElement | null;
        const tag = target?.tagName;
        if (
          tag === "INPUT" ||
          tag === "TEXTAREA" ||
          tag === "SELECT" ||
          target?.isContentEditable
        ) {
          return;
        }
        e.preventDefault();
        setQuery("");
        setActiveIndex(0);
        setOpen(true);
      }
    };
    window.addEventListener(OPEN_COMMAND_EVENT, onOpen);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener(OPEN_COMMAND_EVENT, onOpen);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const handleCopySkill = async (e: React.MouseEvent, slug: string, cliTarget?: string) => {
    e.stopPropagation();
    const repo = skillsData?.repo || siteConfig.skillMarket.githubRepo;
    const cmd = buildBatchInstallCommand(repo, [cliTarget || slug]);
    try {
      await navigator.clipboard.writeText(cmd);
      setCopiedSlug(slug);
      setTimeout(() => setCopiedSlug(null), 1600);
      void fetch(`/api/skills/${encodeURIComponent(slug)}/track`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "copy" }),
      }).catch(() => {});
    } catch {
      // ignore
    }
  };

  const items = useMemo((): PaletteItem[] => {
    const q = query.trim().toLowerCase();
    const allSkills = skillsData?.skills ?? [];

    const matchedSkills = (
      q
        ? allSkills
            .map((s) => {
              const catLabel = CATEGORY_LABELS[s.category]?.[locale] || s.category;
              let score = 0;
              if (s.slug.toLowerCase() === q || s.name.toLowerCase() === q) score += 120;
              else if (s.slug.toLowerCase().startsWith(q) || s.name.toLowerCase().startsWith(q))
                score += 80;
              else if (s.slug.toLowerCase().includes(q) || s.name.toLowerCase().includes(q))
                score += 55;
              if (s.author.toLowerCase().includes(q)) score += 35;
              if (catLabel.toLowerCase().includes(q) || s.category.toLowerCase().includes(q))
                score += 30;
              if (s.tags.some((t) => t.toLowerCase().includes(q))) score += 28;
              if (s.descriptionZh?.toLowerCase().includes(q)) score += 24;
              if (s.description.toLowerCase().includes(q)) score += 15;
              return { skill: s, score };
            })
            .filter((entry) => entry.score > 0)
            .sort((a, b) => b.score - a.score || b.skill.hotScore - a.skill.hotScore)
            .slice(0, 10)
            .map((entry) => entry.skill)
        : [...allSkills].sort((a, b) => b.hotScore - a.hotScore).slice(0, 6)
    ).map(
      (s): PaletteItem => ({
        id: `skill:${s.slug}`,
        kind: "skill",
        group: q
          ? isZh
            ? "匹配的 Skills"
            : "Matching Skills"
          : isZh
            ? "热门 Skills"
            : "Hot Skills",
        label: s.name,
        subtitle:
          isZh && s.descriptionZh
            ? `${CATEGORY_LABELS[s.category]?.zh || s.category} · ${s.descriptionZh}`
            : `${CATEGORY_LABELS[s.category]?.[locale] || s.category} · ${s.author}`,
        hotScore: s.hotScore,
        featured: s.featured,
        slug: s.slug,
        cliTarget: s.name || s.slug,
        run: () => router.push(`/skills/${s.slug}`),
      }),
    );

    const searchAllItem: PaletteItem[] =
      q.length > 0
        ? [
            {
              id: "search-catalog",
              kind: "action",
              group: dict.command.groupPages,
              label: isZh
                ? `在 Skill 市场搜索「${query.trim()}」`
                : `Search "${query.trim()}" in Skills Directory`,
              icon: Search,
              run: () => router.push(`/skills?q=${encodeURIComponent(query.trim())}`),
            },
          ]
        : [];

    const staticActions: PaletteItem[] = [
      {
        id: "skills",
        kind: "action",
        group: dict.command.groupPages,
        label: isZh ? "浏览全部 Skills 目录" : "Browse All Skills",
        icon: ArrowRight,
        run: () => router.push("/skills"),
      },
      {
        id: "mcps",
        kind: "action",
        group: dict.command.groupPages,
        label: isZh ? "浏览精选 MCP 目录 & 导出 mcp.json" : "Browse Curated MCP Directory",
        icon: ArrowRight,
        run: () => router.push("/mcps"),
      },
      {
        id: "hot-ranking",
        kind: "action",
        group: dict.command.groupPages,
        label: isZh ? "查看 Hot 热度排行榜" : "View Hot Ranking",
        icon: Flame,
        run: () => router.push("/skills?view=hot"),
      },
      {
        id: "publish",
        kind: "action",
        group: dict.command.groupPages,
        label: isZh ? "提交 / 发布新 Skill" : "Submit / Publish Skill",
        icon: Plus,
        run: () => router.push("/publish"),
      },
      ...(siteConfig.theme.allowToggle
        ? [
            {
              id: "theme",
              kind: "action" as const,
              group: dict.command.groupActions,
              label: dict.command.switchTheme,
              icon: theme === "dark" ? Sun : Moon,
              run: () => toggleTheme(),
            },
          ]
        : []),
      ...(siteConfig.theme.allowPresetSwitcher
        ? THEME_PRESETS.filter((p) => p.id !== preset).map((p) => ({
            id: `preset:${p.id}`,
            kind: "action" as const,
            group: dict.command.groupActions,
            label: isZh ? `切换配色：${p.label.zh}` : `Theme Preset: ${p.label.en}`,
            icon: Palette,
            run: () => setPreset(p.id),
          }))
        : []),
      ...(siteConfig.i18n.enabled
        ? [
            {
              id: "lang",
              kind: "action" as const,
              group: dict.command.groupActions,
              label: dict.command.switchLang,
              icon: Globe,
              run: () => toggleLocale(),
            },
          ]
        : []),
    ];

    const matchedActions = q
      ? staticActions.filter((item) => item.label.toLowerCase().includes(q))
      : staticActions.slice(0, 5);

    return [...matchedSkills, ...searchAllItem, ...matchedActions];
  }, [
    dict,
    isZh,
    locale,
    preset,
    query,
    router,
    setPreset,
    skillsData,
    theme,
    toggleLocale,
    toggleTheme,
  ]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query, open]);

  if (!open) return null;

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (items.length === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % items.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((prev) => (prev - 1 + items.length) % items.length);
    } else if (e.key === "Enter") {
      e.preventDefault();
      const chosen = items[activeIndex] ?? items[0];
      if (chosen) {
        chosen.run();
        setOpen(false);
      }
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Command palette"
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/55 px-3 pt-16 sm:px-4 sm:pt-24 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) setOpen(false);
      }}
    >
      <div className="w-full max-w-xl overflow-hidden rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-2xl">
        <div className="flex items-center gap-3 border-b border-[var(--border-hairline)] px-4 py-3">
          <Search className="h-4 w-4 text-[var(--text-secondary)] shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleInputKeyDown}
            placeholder={
              isZh
                ? skillsData?.skills.length
                  ? `搜索 ${skillsData.skills.length} 个 Skills（名称、标签、作者）或快捷操作…`
                  : "搜索全部 Skills（名称、标签、作者）或快捷操作…"
                : skillsData?.skills.length
                  ? `Search ${skillsData.skills.length} skills by name, tag, author, or action...`
                  : "Search all skills by name, tag, author, or action..."
            }
            className="h-8 w-full bg-transparent text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label={isZh ? "清空输入" : "Clear query"}
              className="inline-flex h-6 w-6 items-center justify-center rounded-md text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
          <kbd className="hidden sm:inline-flex items-center rounded-md border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-1.5 py-0.5 font-mono text-[11px] text-[var(--text-secondary)]">
            ESC
          </kbd>
        </div>

        <div className="max-h-[62vh] overflow-y-auto p-2">
          {loadingSkills && !skillsData ? (
            <p className="px-3 py-8 text-center text-sm text-[var(--text-secondary)]">
              {isZh ? "正在加载 Skill 索引…" : "Loading skills index..."}
            </p>
          ) : items.length === 0 ? (
            <p className="px-3 py-8 text-center text-sm text-[var(--text-secondary)]">
              {dict.command.noResults}
            </p>
          ) : (
            <ul className="space-y-0.5">
              {items.map((item, idx) => {
                const Icon = item.icon;
                const active = idx === activeIndex;
                const isCopied = item.slug && copiedSlug === item.slug;

                return (
                  <li key={item.id}>
                    <div
                      role="option"
                      aria-selected={active}
                      tabIndex={-1}
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() => {
                        item.run();
                        setOpen(false);
                      }}
                      onKeyDown={() => {}}
                      className={cn(
                        "flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition-colors duration-150",
                        active ? "bg-[var(--bg-subtle)]" : "hover:bg-[var(--bg-subtle)]",
                      )}
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        {item.kind === "skill" ? (
                          <Terminal className="h-4 w-4 shrink-0 text-[var(--accent)]" />
                        ) : (
                          Icon && <Icon className="h-4 w-4 shrink-0 text-[var(--accent)]" />
                        )}
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="truncate text-sm font-semibold text-[var(--text-primary)]">
                              {item.label}
                            </span>
                            {item.featured && (
                              <Star className="h-3 w-3 shrink-0 fill-emerald-500 text-emerald-500" />
                            )}
                          </div>
                          {item.subtitle && (
                            <p className="truncate text-xs text-[var(--text-secondary)]">
                              {item.subtitle}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        {item.kind === "skill" && typeof item.hotScore === "number" ? (
                          <>
                            <span className="inline-flex items-center gap-1 font-mono text-xs tabular-nums text-[var(--text-secondary)]">
                              <Flame className="h-3 w-3 fill-red-500/20 text-red-500" />
                              {item.hotScore}
                            </span>
                            {item.slug && (
                              <button
                                type="button"
                                onClick={(e) =>
                                  handleCopySkill(e, item.slug as string, item.cliTarget)
                                }
                                aria-label={
                                  isZh
                                    ? `复制 ${item.label} 安装命令`
                                    : `Copy ${item.label} install command`
                                }
                                title={isZh ? "复制 npx 安装命令" : "Copy npx install command"}
                                className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
                              >
                                {isCopied ? (
                                  <Check className="h-3.5 w-3.5 text-emerald-500" />
                                ) : (
                                  <Copy className="h-3.5 w-3.5" />
                                )}
                              </button>
                            )}
                          </>
                        ) : (
                          <span className="text-xs text-[var(--text-secondary)]">{item.group}</span>
                        )}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-[var(--border-hairline)] bg-[var(--bg-subtle)]/60 px-4 py-2 text-[11px] text-[var(--text-secondary)]">
          <span>
            {isZh
              ? "↑↓ 选择 · Enter 打开详情 · 点击右侧图标直接复制 npx 命令"
              : "↑↓ Navigate · Enter Open · Click copy icon for npx command"}
          </span>
          <span className="hidden sm:inline font-mono">⌘K / /</span>
        </div>
      </div>
    </div>
  );
}
