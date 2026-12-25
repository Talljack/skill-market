"use client";

import {
  ArrowRight,
  Check,
  Copy,
  Flame,
  FolderKanban,
  GitBranch,
  Package,
  Plus,
  Search,
  Star,
  Terminal,
} from "lucide-react";
import Link from "next/link";
import type React from "react";
import { useMemo, useState } from "react";
import { FaqSection } from "@/components/faq-section";
import { CATEGORY_LABELS, SkillCatalog } from "@/components/skill-catalog";
import { siteConfig } from "@/config/site";
import { openCommandPalette } from "@/lib/auth/events";
import { useI18n } from "@/lib/i18n/provider";
import { resolveSkillPackCommand, SKILL_PACKS } from "@/lib/skills/packs";
import {
  buildBatchInstallCommand,
  type SkillCategory,
  type SkillSummary,
} from "@/lib/skills/parser";
import type { ListSkillsResult } from "@/lib/skills/registry";

const CATEGORY_DESCRIPTIONS: Record<SkillCategory, { zh: string; en: string }> = {
  "design-ui": {
    zh: "高审美反 AI 味设计、Tailwind 设计系统、可访问性与主路径审校",
    en: "Anti-slop taste design, Tailwind systems, UX audits, and accessibility",
  },
  "frontend-web": {
    zh: "React / Next.js / Vue / Vite / Svelte、性能优化、动效与 Expo 路由",
    en: "React, Next.js, Vue, Vite, Svelte, performance, motion, and Expo Router",
  },
  "ai-agents": {
    zh: "AI SDK、上下文工程、多 Agent 编排、工具设计与多角色对抗评审",
    en: "AI SDK, context engineering, multi-agent patterns, and tool design",
  },
  "testing-qa": {
    zh: "系统化排障、Vitest / TDD、怀疑驱动开发、DevTools 与关键流验证",
    en: "Systematic debugging, Vitest, TDD, doubt-driven checks, and E2E flows",
  },
  "code-review": {
    zh: "代码审查、Martin Fowler 重构、Clean Code、复杂度消减与遗留代码治理",
    en: "Code review, refactoring catalog, Clean Code, and complexity reduction",
  },
  architecture: {
    zh: "第一性原理、软件设计哲学、硬核系统设计、Go / Rust / Python / Node 后端",
    en: "First principles, software design philosophy, Go, Rust, Python, and APIs",
  },
  "cloud-devops": {
    zh: "Docker / Kubernetes / Helm / Terraform、GitHub Actions 与生产系统韧性",
    en: "Docker, Kubernetes, Terraform, GitHub Actions, Workers, and Release It!",
  },
  data: {
    zh: "PostgreSQL / Prisma / Neon / Supabase / ClickHouse、DDIA 与 SQL 调优",
    en: "PostgreSQL, Prisma, Neon, Supabase, ClickHouse, DDIA, and SQL tuning",
  },
  security: {
    zh: "多阶段代码安全审计、Better Auth、破坏性命令防护与零明文密钥管理",
    en: "Multi-phase security audits, Better Auth, CI security, and secret safety",
  },
  "growth-seo": {
    zh: "AI SEO / GEO、ASO、A/B 实验、CRO 转化与防流失增长策略",
    en: "AI SEO/GEO, ASO, A/B testing, CRO, churn prevention, and launch",
  },
  "writing-content": {
    zh: "去 AI 味润色、高转化营销文案、公众号排版、产品 README 与类比科普",
    en: "Humanizer writing, copywriting, WeChat formatting, and product READMEs",
  },
  workflow: {
    zh: "头脑风暴、程序员修炼之道、约束驱动开发、Git 进阶与会话防腐烂接力",
    en: "Brainstorming, Pragmatic Programmer, constraint-driven SOPs, and Git",
  },
};

export function HomeClient({ initialSkills }: { initialSkills: ListSkillsResult }) {
  const { dict, locale } = useI18n();
  const isZh = locale === "zh";
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);
  const [copiedPackId, setCopiedPackId] = useState<string | null>(null);
  const [copiedMcp, setCopiedMcp] = useState(false);

  const mcpCommand = `claude mcp add --transport http skill-market ${siteConfig.brand.domain}/api/mcp`;

  const resolvedPacks = useMemo(
    () =>
      SKILL_PACKS.map((pack) => ({
        pack,
        ...resolveSkillPackCommand(pack, initialSkills.skills, initialSkills.repo),
      })),
    [initialSkills.skills, initialSkills.repo],
  );

  const handleQuickCopy = async (skill: SkillSummary, e?: React.MouseEvent) => {
    e?.preventDefault();
    e?.stopPropagation();
    const cmd = buildBatchInstallCommand(initialSkills.repo, [skill.name || skill.slug]);
    try {
      await navigator.clipboard.writeText(cmd);
      setCopiedSlug(skill.slug);
      setTimeout(() => setCopiedSlug(null), 1600);
      void fetch(`/api/skills/${encodeURIComponent(skill.slug)}/track`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "copy" }),
      }).catch(() => {});
    } catch {
      // ignore
    }
  };

  const handleCopyPack = async (packId: string, command: string) => {
    try {
      await navigator.clipboard.writeText(command);
      setCopiedPackId(packId);
      setTimeout(() => setCopiedPackId(null), 1800);
    } catch {
      // ignore
    }
  };

  const handleCopyMcp = async () => {
    try {
      await navigator.clipboard.writeText(mcpCommand);
      setCopiedMcp(true);
      setTimeout(() => setCopiedMcp(false), 1800);
    } catch {
      // ignore
    }
  };

  return (
    <div>
      {/* 1. Hero Section */}
      <section className="relative overflow-hidden pt-10 pb-12 sm:pt-14 sm:pb-16">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 hidden h-[440px] overflow-hidden opacity-35 dark:block"
          style={{
            maskImage: "radial-gradient(ellipse 72% 68% at 50% 24%, #000 18%, transparent 78%)",
            WebkitMaskImage:
              "radial-gradient(ellipse 72% 68% at 50% 24%, #000 18%, transparent 78%)",
          }}
        >
          <img
            src="/images/hero-prism.jpg"
            alt=""
            className="h-full w-full object-cover object-center scale-105"
          />
        </div>

        <div aria-hidden="true" className="hero-grid pointer-events-none absolute inset-0" />
        <div
          aria-hidden="true"
          className="chrome-spotlight pointer-events-none absolute inset-x-0 top-0 h-[400px]"
        />

        <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mx-auto max-w-3xl text-center">
            <a
              href={siteConfig.brand.githubRepo}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)]/90 px-3.5 py-1 text-xs font-medium text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] backdrop-blur-sm transition-colors duration-150"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 shrink-0" />
              <GitBranch className="h-3.5 w-3.5 shrink-0" />
              <span>
                {isZh
                  ? `开源 Skill 仓库 · ${initialSkills.repo} · ${initialSkills.total} 个精选 Skill`
                  : `Open Skill Registry · ${initialSkills.repo} · ${initialSkills.total} Skills`}
              </span>
              <ArrowRight className="h-3 w-3 shrink-0" />
            </a>

            <h1 className="mt-5 text-[clamp(2.25rem,5vw,3.9rem)] font-extrabold leading-[1.08] tracking-[-0.035em] text-[var(--text-primary)] text-balance">
              {isZh ? (
                <>
                  开源 AI Agent Skill 市场，
                  <br />
                  <span className="headline-gradient">一处托管，多端一键安装。</span>
                </>
              ) : (
                <>
                  Open-Source Agent Skill Market,
                  <br />
                  <span className="headline-gradient">one repo, install anywhere.</span>
                </>
              )}
            </h1>

            <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-[var(--text-secondary)]">
              {dict.hero.subtitle}
            </p>

            {/* Immediate Above-the-Fold Instant Search Trigger */}
            <div className="mx-auto mt-6 max-w-xl">
              <button
                type="button"
                onClick={() => openCommandPalette()}
                className="group flex h-12 w-full items-center justify-between gap-3 rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)]/95 px-4 text-left shadow-sm hover:border-[var(--accent)] backdrop-blur-sm transition-colors duration-150"
              >
                <span className="flex min-w-0 items-center gap-3 text-sm text-[var(--text-secondary)] group-hover:text-[var(--text-primary)] transition-colors">
                  <Search className="h-4 w-4 shrink-0 text-[var(--accent)]" />
                  <span className="truncate">
                    {isZh
                      ? `快速搜索 ${initialSkills.total} 个 Skills（如 React、Docker、第一性原理、Taste…）`
                      : `Quick-search ${initialSkills.total} skills (React, Docker, First Principles, Taste...)`}
                  </span>
                </span>
                <kbd className="hidden sm:inline-flex shrink-0 items-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-2 py-1 font-mono text-xs text-[var(--text-secondary)]">
                  ⌘K
                </kbd>
              </button>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/skills"
                className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-[var(--cta-bg)] px-5 text-sm font-semibold text-[var(--cta-text)] hover:bg-[var(--cta-hover)] transition-colors duration-150"
              >
                <span>{isZh ? "浏览全部 Skills" : "Browse All Skills"}</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/publish"
                className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]/85 px-4 text-sm font-semibold text-[var(--text-primary)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-subtle)] backdrop-blur-sm transition-colors duration-150"
              >
                <Plus className="h-4 w-4" />
                <span>{isZh ? "提交 / 发布 Skill" : "Submit Skill"}</span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Hot Ranking & Editor's Picks (Recommended) */}
      <section className="border-t border-[var(--border-hairline)] py-12 sm:py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
            {/* Hot Ranking Leaderboard */}
            <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6">
              <div className="mb-4 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Flame className="h-5 w-5 fill-red-500/20 text-red-500" />
                  <h2 className="text-lg font-extrabold tracking-tight text-[var(--text-primary)]">
                    {isZh ? "Hot 热度排行榜" : "Hot Ranking"}
                  </h2>
                </div>
                <Link
                  href="/skills?view=hot"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent)] hover:underline"
                >
                  <span>{isZh ? "完整榜单" : "Full Top 10"}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              <ol className="divide-y divide-[var(--border-hairline)]">
                {initialSkills.hotRanking.map((skill, idx) => (
                  <li
                    key={skill.slug}
                    className="flex items-center justify-between gap-3 py-3 first:pt-1 last:pb-1"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md font-mono text-xs font-bold ${
                          idx < 3
                            ? "bg-amber-500/15 text-amber-600 dark:text-amber-400"
                            : "bg-[var(--bg-subtle)] text-[var(--text-secondary)]"
                        }`}
                      >
                        {idx + 1}
                      </span>
                      <div className="min-w-0">
                        <Link
                          href={`/skills/${skill.slug}`}
                          className="block truncate text-sm font-bold text-[var(--text-primary)] hover:text-[var(--accent)] transition-colors"
                        >
                          {skill.name}
                        </Link>
                        <p className="truncate text-xs text-[var(--text-secondary)]">
                          {CATEGORY_LABELS[skill.category]?.[locale] || skill.category} ·{" "}
                          {skill.author}
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <span className="inline-flex items-center gap-1 rounded-md bg-[var(--bg-subtle)] px-2 py-0.5 font-mono text-xs tabular-nums text-[var(--text-secondary)]">
                        <Flame className="h-3 w-3 fill-red-500/20 text-red-500" />
                        {skill.hotScore}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => handleQuickCopy(skill, e)}
                        aria-label={isZh ? `复制 ${skill.name} 安装命令` : `Copy ${skill.name}`}
                        title={isZh ? "复制 npx 安装命令" : "Copy npx install command"}
                        className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] transition-colors"
                      >
                        {copiedSlug === skill.slug ? (
                          <Check className="h-3.5 w-3.5 text-emerald-500" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                      </button>
                    </div>
                  </li>
                ))}
              </ol>
            </div>

            {/* Recommended / Editor's Picks */}
            <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6">
              <div className="mb-4 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Star className="h-5 w-5 fill-emerald-500/20 text-emerald-500" />
                  <h2 className="text-lg font-extrabold tracking-tight text-[var(--text-primary)]">
                    {isZh ? "站长精选推荐" : "Recommended Picks"}
                  </h2>
                </div>
                <Link
                  href="/skills?view=recommended"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent)] hover:underline"
                >
                  <span>{isZh ? "全部推荐" : "All Picks"}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {initialSkills.featuredSkills.slice(0, 6).map((skill) => (
                  <div
                    key={skill.slug}
                    className="group relative flex flex-col justify-between rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3.5 hover:border-[var(--border-strong)] transition-colors duration-150"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                          {CATEGORY_LABELS[skill.category]?.[locale] || skill.category}
                        </span>
                        <div className="flex shrink-0 items-center gap-1.5">
                          <span className="inline-flex items-center gap-1 font-mono text-[11px] tabular-nums text-[var(--text-secondary)]">
                            <Flame className="h-3 w-3 fill-red-500/20 text-red-500" />
                            {skill.hotScore}
                          </span>
                          <button
                            type="button"
                            onClick={(e) => handleQuickCopy(skill, e)}
                            aria-label={isZh ? `复制 ${skill.name} 安装命令` : `Copy ${skill.name}`}
                            title={isZh ? "复制 npx 安装命令" : "Copy npx install command"}
                            className="inline-flex h-6 w-6 items-center justify-center rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] transition-colors"
                          >
                            {copiedSlug === skill.slug ? (
                              <Check className="h-3 w-3 text-emerald-500" />
                            ) : (
                              <Copy className="h-3 w-3" />
                            )}
                          </button>
                        </div>
                      </div>
                      <Link href={`/skills/${skill.slug}`} className="mt-1.5 block">
                        <h3 className="truncate text-sm font-bold text-[var(--text-primary)] group-hover:text-[var(--accent)] transition-colors">
                          {skill.name}
                        </h3>
                        <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[var(--text-secondary)]">
                          {isZh && skill.descriptionZh ? skill.descriptionZh : skill.description}
                        </p>
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2.5 Starter Packs & Zero-Install Remote MCP */}
      <section className="border-t border-[var(--border-hairline)] py-12 sm:py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="flex items-center gap-2">
              <Package className="h-5 w-5 text-[var(--accent)]" />
              <h2 className="text-2xl font-extrabold tracking-tight text-[var(--text-primary)]">
                {isZh ? "场景组合包与零安装 MCP 直连" : "Starter Packs & Remote MCP"}
              </h2>
            </div>
            <Link
              href="/skills"
              className="inline-flex items-center gap-1 text-sm font-semibold text-[var(--accent)] hover:underline"
            >
              <span>{isZh ? "自定义多选安装" : "Custom batch select"}</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 lg:grid-cols-4">
            {resolvedPacks.map(({ pack, matched, command }) => {
              const copied = copiedPackId === pack.id;
              return (
                <div
                  key={pack.id}
                  className="flex flex-col justify-between rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 hover:border-[var(--border-strong)] transition-colors duration-150"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-sm font-bold text-[var(--text-primary)]">
                        {pack.title[locale]}
                      </h3>
                      <span className="font-mono text-xs tabular-nums text-[var(--text-secondary)]">
                        {matched.length}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                      {pack.subtitle[locale]}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleCopyPack(pack.id, command)}
                    className="mt-4 inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-xl bg-[var(--bg-subtle)] px-3 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--border-hairline)] transition-colors duration-150"
                  >
                    {copied ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-500" />
                        <span>{isZh ? "已复制整包命令" : "Copied Pack Cmd"}</span>
                      </>
                    ) : (
                      <>
                        <Terminal className="h-3.5 w-3.5" />
                        <span>{isZh ? "一键复制组合包" : "Copy Pack Command"}</span>
                      </>
                    )}
                  </button>
                </div>
              );
            })}
          </div>

          {/* Remote Streamable HTTP MCP Strip */}
          <div className="flex flex-col justify-between gap-4 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 lg:flex-row lg:items-center">
            <div className="min-w-0 space-y-1">
              <h3 className="text-base font-bold text-[var(--text-primary)]">
                {isZh
                  ? "零安装 Remote HTTP MCP（按需检索，不撑爆本地上下文）"
                  : "Zero-Install Remote HTTP MCP (On-demand skill lookup, zero context bloat)"}
              </h3>
              <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                {isZh
                  ? "无需在本地塞满 214 个目录。一行命令接入 Claude Code / Cursor / Codex，让 Agent 遇到难题时按需调用 search_skills 与 get_skill 实时拉取全文与脚本。"
                  : "Connect Claude Code, Cursor, or Codex in one line so your agent searches and fetches SKILL.md + bundled references on demand."}
              </p>
            </div>

            <div className="flex shrink-0 items-center gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2">
              <code className="max-w-[260px] truncate font-mono text-xs text-[var(--text-primary)] sm:max-w-[400px]">
                {mcpCommand}
              </code>
              <button
                type="button"
                onClick={handleCopyMcp}
                aria-label={isZh ? "复制 MCP 接入命令" : "Copy MCP command"}
                title={isZh ? "复制 MCP 命令" : "Copy MCP command"}
                className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[var(--bg-subtle)] text-[var(--text-primary)] hover:bg-[var(--border-hairline)] transition-colors"
              >
                {copiedMcp ? (
                  <Check className="h-3.5 w-3.5 text-emerald-500" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Browse by Category */}
      <section className="border-t border-[var(--border-hairline)] py-12 sm:py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mb-6 flex items-end justify-between gap-4">
            <div className="flex items-center gap-2">
              <FolderKanban className="h-5 w-5 text-[var(--accent)]" />
              <h2 className="text-2xl font-extrabold tracking-tight text-[var(--text-primary)]">
                {isZh ? "按分类探索" : "Browse by Category"}
              </h2>
            </div>
            <Link
              href="/skills"
              className="hidden sm:inline-flex items-center gap-1 text-sm font-semibold text-[var(--accent)] hover:underline shrink-0"
            >
              <span>{isZh ? "全部目录" : "Full directory"}</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
            {initialSkills.categories.map((cat) => (
              <Link
                key={cat.id}
                href={`/skills?category=${encodeURIComponent(cat.id)}`}
                className="group flex flex-col justify-between rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 hover:border-[var(--border-strong)] transition-colors duration-150"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-[var(--text-primary)] group-hover:text-[var(--accent)] transition-colors">
                      {CATEGORY_LABELS[cat.id]?.[locale] || cat.id}
                    </span>
                    <span className="rounded-full bg-[var(--bg-subtle)] px-2 py-0.5 font-mono text-xs font-semibold tabular-nums text-[var(--text-secondary)]">
                      {cat.count}
                    </span>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-[var(--text-secondary)]">
                    {CATEGORY_DESCRIPTIONS[cat.id]?.[locale] || ""}
                  </p>
                </div>
                <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[var(--text-secondary)] group-hover:text-[var(--accent)] transition-colors">
                  <span>{isZh ? "查看分类" : "Explore"}</span>
                  <ArrowRight className="h-3 w-3" />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Interactive Skill Catalog */}
      <section className="border-t border-[var(--border-hairline)] py-12 sm:py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mb-6 flex items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-3xl">
                {isZh ? "全部 Skills 实时检索" : "Search & Filter Skills"}
              </h2>
              <p className="mt-1 text-sm text-[var(--text-secondary)]">
                {isZh
                  ? "按关键词、分类、热度榜或站长推荐筛选，一键复制 npx 安装命令。"
                  : "Filter by keyword, category, hot ranking, or recommended picks."}
              </p>
            </div>
            <Link
              href="/skills"
              className="hidden sm:inline-flex items-center gap-1 text-sm font-semibold text-[var(--accent)] hover:underline shrink-0"
            >
              <span>{isZh ? "查看全部" : "View all"}</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <SkillCatalog initialData={initialSkills} compact />
        </div>
      </section>

      {/* 5. FAQ */}
      <div className="border-t border-[var(--border-hairline)]">
        <FaqSection />
      </div>
    </div>
  );
}
