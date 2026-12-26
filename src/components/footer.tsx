"use client";

import Link from "next/link";
import { BrandMark } from "@/components/brand-mark";
import { siteConfig } from "@/config/site";
import { useI18n } from "@/lib/i18n/provider";

export function Footer() {
  const { dict, locale } = useI18n();
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-[var(--border-hairline)] bg-[var(--bg-surface)]">
      <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-3">
            <Link
              href="/"
              className="inline-flex items-center gap-2 text-base font-bold tracking-tight text-[var(--text-primary)]"
            >
              <BrandMark size="sm" />
              <span>{siteConfig.brand.name}</span>
            </Link>
            <p className="text-sm leading-relaxed text-[var(--text-secondary)] max-w-xs">
              {dict.footer.mission}
            </p>
          </div>

          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">
              {dict.footer.colProduct}
            </h3>
            <ul className="space-y-2.5 text-sm text-[var(--text-secondary)]">
              <li>
                <Link href="/skills" className="hover:text-[var(--text-primary)] transition-colors">
                  {locale === "zh" ? "Skill 市场" : "Browse Skills"}
                </Link>
              </li>
              <li>
                <Link href="/mcps" className="hover:text-[var(--text-primary)] transition-colors">
                  {locale === "zh" ? "精选 MCP 目录" : "MCP Directory"}
                </Link>
              </li>
              <li>
                <Link
                  href="/publish"
                  className="hover:text-[var(--text-primary)] transition-colors"
                >
                  {locale === "zh" ? "提交 / 发布 Skill" : "Submit / Publish Skill"}
                </Link>
              </li>
              {siteConfig.features.aiStudio && (
                <li>
                  <Link href="/app" className="hover:text-[var(--text-primary)] transition-colors">
                    {dict.nav.studio}
                  </Link>
                </li>
              )}
              {siteConfig.billing.enabled && (
                <li>
                  <Link
                    href="/pricing"
                    className="hover:text-[var(--text-primary)] transition-colors"
                  >
                    {dict.nav.pricing}
                  </Link>
                </li>
              )}
              {siteConfig.auth.enabled && (
                <li>
                  <Link
                    href="/dashboard"
                    className="hover:text-[var(--text-primary)] transition-colors"
                  >
                    {dict.nav.dashboard}
                  </Link>
                </li>
              )}
            </ul>
          </div>

          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">
              {dict.footer.colResources}
            </h3>
            <ul className="space-y-2.5 text-sm text-[var(--text-secondary)]">
              <li>
                <Link href="/#faq" className="hover:text-[var(--text-primary)] transition-colors">
                  {dict.nav.faq}
                </Link>
              </li>
              <li>
                <a
                  href="/api/skills"
                  target="_blank"
                  rel="noreferrer"
                  className="hover:text-[var(--text-primary)] transition-colors"
                >
                  Skills JSON API
                </a>
              </li>
              <li>
                <a
                  href="/api/mcp"
                  target="_blank"
                  rel="noreferrer"
                  className="hover:text-[var(--text-primary)] transition-colors"
                >
                  Remote HTTP MCP
                </a>
              </li>
              <li>
                <a
                  href={siteConfig.brand.githubRepo}
                  target="_blank"
                  rel="noreferrer"
                  className="hover:text-[var(--text-primary)] transition-colors"
                >
                  GitHub
                </a>
              </li>
              {siteConfig.features.blog && (
                <li>
                  <Link href="/blog" className="hover:text-[var(--text-primary)] transition-colors">
                    {locale === "zh" ? "技术博客" : "Blog"}
                  </Link>
                </li>
              )}
              {siteConfig.features.changelog && (
                <li>
                  <Link
                    href="/changelog"
                    className="hover:text-[var(--text-primary)] transition-colors"
                  >
                    {locale === "zh" ? "更新日志" : "Changelog"}
                  </Link>
                </li>
              )}
              {siteConfig.auth.enabled && (
                <li>
                  <Link
                    href="/login"
                    className="hover:text-[var(--text-primary)] transition-colors"
                  >
                    {dict.nav.signIn}
                  </Link>
                </li>
              )}
            </ul>
          </div>

          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">
              {dict.footer.colLegal}
            </h3>
            <ul className="space-y-2.5 text-sm text-[var(--text-secondary)]">
              <li>
                <Link
                  href="/privacy"
                  className="hover:text-[var(--text-primary)] transition-colors"
                >
                  {dict.footer.privacy}
                </Link>
              </li>
              <li>
                <Link href="/terms" className="hover:text-[var(--text-primary)] transition-colors">
                  {dict.footer.terms}
                </Link>
              </li>
              {siteConfig.billing.enabled && (
                <li>
                  <Link
                    href="/refund"
                    className="hover:text-[var(--text-primary)] transition-colors"
                  >
                    {dict.footer.refund}
                  </Link>
                </li>
              )}
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-2 border-t border-[var(--border-hairline)] pt-6 text-sm text-[var(--text-secondary)] sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {year} {siteConfig.brand.name}. {dict.footer.rights}
          </p>
          {siteConfig.features.adminConsole && (
            <Link
              href="/admin"
              className="text-xs text-[var(--text-secondary)]/70 hover:text-[var(--text-primary)] transition-colors"
            >
              {locale === "zh" ? "管理后台" : "Admin"}
            </Link>
          )}
        </div>
      </div>
    </footer>
  );
}
