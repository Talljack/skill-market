"use client";

import { ArrowRight, Check, Copy, Flame, FolderKanban, GitBranch, Plus, Star } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { FaqSection } from "@/components/faq-section";
import { CATEGORY_LABELS, SkillCatalog } from "@/components/skill-catalog";
import { siteConfig } from "@/config/site";
import { useI18n } from "@/lib/i18n/provider";
import type { SkillCategory } from "@/lib/skills/parser";
import type { ListSkillsResult } from "@/lib/skills/registry";

const CATEGORY_DESCRIPTIONS: Record<SkillCategory, { zh: string; en: string }> = {
  "design-ui": {
    zh: "高审美反 AI 味设计、设计系统提取、可访问性与主路径审校",
    en: "Anti-slop taste design, design systems, UX audits, and accessibility",
  },
  "frontend-web": {
    zh: "React / Next.js 性能优化、组合模式、View Transitions 与 Remotion",
    en: "React/Next.js performance, composition patterns, motion, and Remotion",
  },
  "ai-agents": {
    zh: "AI SDK、Skill 创作迭代、多角色对抗评审与 Agent 评测",
    en: "AI SDK, skill authoring, adversarial councils, and agent evals",
  },
  "testing-qa": {
    zh: "系统化排障、TDD 测试驱动、关键流验证与金丝雀压测",
    en: "Systematic debugging, TDD, flow tests, benchmarks, and canary checks",
  },
  "code-review": {
    zh: "代码审查、PR 打磨、复杂度消减、CI 审计与 Worktree 隔离",
    en: "Code review, PR quality, complexity reduction, CI audits, and worktrees",
  },
  architecture: {
    zh: "领域建模、代码库架构重构、iOS 与 Web SaaS 端到端蓝图",
    en: "Domain modeling, architecture refactoring, and iOS/SaaS playbooks",
  },
  "cloud-devops": {
    zh: "Vercel CLI、Cloudflare Workers、Durable Objects 与 CI/CD 安全",
    en: "Vercel CLI, Cloudflare Workers, Durable Objects, and CI/CD pipelines",
  },
  data: {
    zh: "Supabase Postgres、ClickHouse 最佳实践与增长数据埋点归因",
    en: "Supabase Postgres, ClickHouse, analytics tracking, and attribution",
  },
  security: {
    zh: "Trail of Bits 安全审计、破坏性命令防护、零明文密钥与浏览器自动化",
    en: "Security audits, destructive command guards, zero-plaintext secrets",
  },
  "growth-seo": {
    zh: "AI SEO / GEO、ASO、A/B 实验、CRO 转化与防流失增长策略",
    en: "AI SEO/GEO, ASO, A/B testing, CRO, churn prevention, and launch",
  },
  "writing-content": {
    zh: "去 AI 味润色、高转化营销文案、公众号排版、README 与科普",
    en: "Humanizer writing, copywriting, WeChat formatting, and product READMEs",
  },
  workflow: {
    zh: "头脑风暴、方案规划、上下文防腐烂接力与多模型协同编排",
    en: "Brainstorming, planning, context hygiene, and multi-model delegation",
  },
};

export function HomeClient({ initialSkills }: { initialSkills: ListSkillsResult }) {
  const { dict, locale } = useI18n();
  const isZh = locale === "zh";
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);

  const handleQuickCopy = async (slug: string) => {
    const cmd = `npx skills add ${initialSkills.repo} --skill ${slug}`;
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

  return (
    <div>
      {/* 1. Hero Section */}
      <section className="relative overflow-hidden pt-10 pb-12 sm:pt-14 sm:pb-16">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[440px] overflow-hidden opacity-15 dark:opacity-40"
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
              className="inline-flex items-center gap-2 rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)]/90 px-3.5 py-1 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] backdrop-blur-sm transition-colors duration-150"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 shrink-0" />
              <GitBranch className="h-3.5 w-3.5 shrink-0" />
              <span>
                {isZh
                  ? `开源 Skill 仓库 · ${initialSkills.repo} · ${initialSkills.total} 个可用 Skill`
                  : `Open Skill Registry · ${initialSkills.repo} · ${initialSkills.total} Skills`}
              </span>
              <ArrowRight className="h-3 w-3 shrink-0" />
            </a>

            <h1 className="mt-5 text-[clamp(2.3rem,5vw,4rem)] font-extrabold leading-[1.08] tracking-[-0.04em] text-[var(--text-primary)] text-balance">
              {isZh ? (
                <>
                  你的开源 Agent Skill 市场，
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

            <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-[var(--text-secondary)] sm:text-[17px]">
              {dict.hero.subtitle}
            </p>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/skills"
                className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[var(--cta-bg)] px-6 text-sm font-semibold text-[var(--cta-text)] hover:bg-[var(--cta-hover)] transition-colors duration-150"
              >
                <span>{isZh ? "浏览全部 Skills" : "Browse All Skills"}</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/publish"
                className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)]/85 px-5 text-sm font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] backdrop-blur-sm transition-colors duration-150"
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
                          {skill.fileCount} {isZh ? "个文件" : "files"}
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
                        onClick={() => handleQuickCopy(skill.slug)}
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
                  <Star className="h-5 w-5 text-emerald-500" />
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
                  <Link
                    key={skill.slug}
                    href={`/skills/${skill.slug}`}
                    className="group flex flex-col justify-between rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3.5 hover:border-[var(--border-strong)] transition-colors duration-150"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-semibold uppercase tracking-wide text-emerald-600 dark:text-emerald-400">
                          {CATEGORY_LABELS[skill.category]?.[locale] || skill.category}
                        </span>
                        <span className="font-mono text-[11px] text-[var(--text-secondary)]">
                          🔥 {skill.hotScore}
                        </span>
                      </div>
                      <h3 className="mt-1.5 truncate text-sm font-bold text-[var(--text-primary)] group-hover:text-[var(--accent)] transition-colors">
                        {skill.name}
                      </h3>
                      <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[var(--text-secondary)]">
                        {skill.description}
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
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
                <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[var(--text-secondary)] group-hover:text-[var(--text-primary)] transition-colors">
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
