"use client";

import { ArrowRight, Search, Sparkles, Star } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { AgentSearchPanel } from "@/components/agent-search-panel";
import { AnimatedBeamPipeline } from "@/components/animated-beam-pipeline";
import { BentoShowcase } from "@/components/bento-showcase";
import { FaqSection } from "@/components/faq-section";
import { LiveWorkbench } from "@/components/live-workbench";
import { NewsletterSection } from "@/components/newsletter-section";
import { PricingSection } from "@/components/pricing-section";
import { StackMarquee } from "@/components/stack-marquee";
import { TestimonialsMarquee } from "@/components/testimonials-marquee";
import { siteConfig } from "@/config/site";
import { useI18n } from "@/lib/i18n/provider";
import { cn } from "@/lib/utils";

export function HomeClient() {
  const { dict, locale } = useI18n();
  const isZh = locale === "zh";
  const [heroMode, setHeroMode] = useState<"studio" | "search">("studio");

  return (
    <div>
      {/* 1. Atmospheric Hero + Above-the-Fold Interactive Workbench */}
      <section className="relative overflow-hidden pt-8 pb-12 sm:pt-12 sm:pb-16">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[480px] overflow-hidden opacity-15 dark:opacity-45"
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
          className="chrome-spotlight pointer-events-none absolute inset-x-0 top-0 h-[440px]"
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
              <span>
                {isZh
                  ? "开源 MIT · Next.js 16 · AI SDK 7 · 4 套主题皮肤"
                  : "Open-Source MIT · Next.js 16 · AI SDK 7 · 4 Themes"}
              </span>
              <ArrowRight className="h-3 w-3 shrink-0" />
            </a>

            <h1 className="mt-5 text-[clamp(2.4rem,5.2vw,4.25rem)] font-extrabold leading-[1.06] tracking-[-0.04em] text-[var(--text-primary)] text-balance">
              {isZh ? (
                <>
                  从 0 到变现，
                  <br />
                  <span className="headline-gradient">三天上线你的 AI SaaS。</span>
                </>
              ) : (
                <>
                  Ship your AI SaaS
                  <br />
                  <span className="headline-gradient">from zero to revenue.</span>
                </>
              )}
            </h1>

            <p className="mx-auto mt-4 max-w-xl text-base leading-relaxed text-[var(--text-secondary)] sm:text-[17px]">
              {dict.hero.subtitle}
            </p>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/app"
                className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[var(--cta-bg)] px-6 text-sm font-semibold text-[var(--cta-text)] hover:bg-[var(--cta-hover)] transition-colors duration-150"
              >
                <span>{dict.hero.primaryCta}</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href={siteConfig.brand.githubRepo}
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)]/85 px-5 text-sm font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] backdrop-blur-sm transition-colors duration-150"
              >
                <Star className="h-4 w-4" />
                <span>{isZh ? "GitHub 开源仓库" : "Star on GitHub"}</span>
              </a>
            </div>
          </div>

          {siteConfig.features.agentSearch && (
            <div className="mt-7 flex justify-center">
              <div
                role="tablist"
                aria-label="Hero interactive mode"
                className="inline-flex rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-1"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={heroMode === "studio"}
                  onClick={() => setHeroMode("studio")}
                  className={cn(
                    "inline-flex items-center gap-2 rounded-lg px-4 py-1.5 text-sm font-semibold whitespace-nowrap shrink-0 transition-colors duration-150",
                    heroMode === "studio"
                      ? "bg-[var(--cta-bg)] text-[var(--cta-text)]"
                      : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]",
                  )}
                >
                  <Sparkles className="h-4 w-4" />
                  <span>{isZh ? "AI 工作流工作台" : "AI Workflow Studio"}</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={heroMode === "search"}
                  onClick={() => setHeroMode("search")}
                  className={cn(
                    "inline-flex items-center gap-2 rounded-lg px-4 py-1.5 text-sm font-semibold whitespace-nowrap shrink-0 transition-colors duration-150",
                    heroMode === "search"
                      ? "bg-[var(--cta-bg)] text-[var(--cta-text)]"
                      : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]",
                  )}
                >
                  <Search className="h-4 w-4" />
                  <span>{isZh ? "Agent 联网搜索" : "Agent Search"}</span>
                </button>
              </div>
            </div>
          )}

          <div className="mt-4 border-beam-wrap workbench-glow">
            {heroMode === "search" && siteConfig.features.agentSearch ? (
              <AgentSearchPanel />
            ) : (
              <LiveWorkbench compact />
            )}
          </div>
        </div>
      </section>

      {/* 2. Tech Stack Marquee */}
      <StackMarquee />

      {/* 3. Kinetic Architecture Beam Pipeline */}
      <AnimatedBeamPipeline />

      {/* 4. Interactive Spotlight Bento Grid */}
      <div className="border-t border-[var(--border-hairline)]">
        <BentoShowcase />
      </div>

      {/* 5. Pricing Cards (full comparison matrix & ROI calculator live on /pricing) */}
      {siteConfig.billing.enabled && (
        <div className="border-t border-[var(--border-hairline)]">
          <PricingSection />
        </div>
      )}

      {/* 6. 2-Row Opposite-Direction Founder Testimonials Marquee */}
      {siteConfig.features.testimonials && (
        <div className="border-t border-[var(--border-hairline)]">
          <TestimonialsMarquee />
        </div>
      )}

      {/* Compact FAQ + Newsletter */}
      <div className="border-t border-[var(--border-hairline)]">
        <FaqSection />
      </div>
      {siteConfig.features.newsletter && <NewsletterSection />}
    </div>
  );
}
