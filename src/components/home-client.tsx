"use client";

import { ArrowRight, GitBranch, Plus, Sparkles } from "lucide-react";
import Link from "next/link";
import { FaqSection } from "@/components/faq-section";
import { LiveWorkbench } from "@/components/live-workbench";
import { NewsletterSection } from "@/components/newsletter-section";
import { SkillCatalog } from "@/components/skill-catalog";
import { siteConfig } from "@/config/site";
import { useI18n } from "@/lib/i18n/provider";
import type { ListSkillsResult } from "@/lib/skills/registry";

export function HomeClient({ initialSkills }: { initialSkills: ListSkillsResult }) {
  const { dict, locale } = useI18n();
  const isZh = locale === "zh";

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
                  ? `个人 Skill 仓库 · ${initialSkills.repo} · ${initialSkills.total} 个可用 Skill`
                  : `Personal Skill Registry · ${initialSkills.repo} · ${initialSkills.total} Skills`}
              </span>
              <ArrowRight className="h-3 w-3 shrink-0" />
            </a>

            <h1 className="mt-5 text-[clamp(2.3rem,5vw,4rem)] font-extrabold leading-[1.08] tracking-[-0.04em] text-[var(--text-primary)] text-balance">
              {isZh ? (
                <>
                  你的个人 Agent Skill 市场，
                  <br />
                  <span className="headline-gradient">一处托管，三端一键安装。</span>
                </>
              ) : (
                <>
                  Your Personal Agent Skill Market,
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
                <span>{isZh ? "发布新 Skill" : "Publish Skill"}</span>
              </Link>
              {siteConfig.features.aiStudio && (
                <Link
                  href="/app"
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]/75 px-5 text-sm font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] transition-colors duration-150"
                >
                  <Sparkles className="h-4 w-4" />
                  <span>{isZh ? "AI 编写器" : "AI Skill Studio"}</span>
                </Link>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 2. Featured Skill Catalog */}
      <section className="border-t border-[var(--border-hairline)] py-12 sm:py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mb-6 flex items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-3xl">
                {isZh ? "精选个人 Skills" : "Featured Personal Skills"}
              </h2>
              <p className="mt-1 text-sm text-[var(--text-secondary)]">
                {isZh
                  ? "支持实时检索、按领域过滤、查看完整 SKILL.md 与一键复制安装命令。"
                  : "Search, filter by category, inspect SKILL.md, and copy one-line install commands."}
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

      {/* 3. Built-in AI Skill Studio Workbench */}
      {siteConfig.features.aiStudio && (
        <section className="border-t border-[var(--border-hairline)] py-12 sm:py-16">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="mb-6 max-w-2xl">
              <h2 className="text-2xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-3xl">
                {isZh ? "AI Skill 编写与审计工作台" : "AI Skill Authoring & Audit Workbench"}
              </h2>
              <p className="mt-1 text-sm text-[var(--text-secondary)]">
                {isZh
                  ? "输入一段工作流描述或已有 SOP，实时生成标准 SKILL.md 或进行触发词与安全审计。"
                  : "Draft canonical SKILL.md files or audit existing skills for trigger clarity and guardrails."}
              </p>
            </div>
            <div className="border-beam-wrap workbench-glow">
              <LiveWorkbench compact />
            </div>
          </div>
        </section>
      )}

      {/* 4. FAQ & Newsletter */}
      <div className="border-t border-[var(--border-hairline)]">
        <FaqSection />
      </div>
      {siteConfig.features.newsletter && <NewsletterSection />}
    </div>
  );
}
