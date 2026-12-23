"use client";

import Link from "next/link";
import { siteConfig } from "@/config/site";
import { useI18n } from "@/lib/i18n/provider";

export default function ChangelogPage() {
  const { locale } = useI18n();
  const isZh = locale === "zh";

  return (
    <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6">
      <div className="space-y-2 pb-10 border-b border-[var(--border-hairline)]">
        <h1 className="text-3xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-4xl">
          {isZh ? "更新日志" : "Changelog"}
        </h1>
        <p className="text-base text-[var(--text-secondary)]">
          {isZh
            ? `记录 ${siteConfig.brand.name} 的每一次架构演进与生产能力更新。`
            : `Product updates, architectural upgrades, and release notes for ${siteConfig.brand.name}.`}
        </p>
      </div>

      <div className="divide-y divide-[var(--border-hairline)]">
        {siteConfig.changelog.map((release) => (
          <article key={release.version} className="py-8 space-y-3">
            <div className="flex items-center gap-3 text-xs font-mono text-[var(--text-secondary)]">
              <span className="rounded-md border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-2 py-0.5 font-semibold text-[var(--text-primary)]">
                {release.version}
              </span>
              <time dateTime={release.date}>{release.date}</time>
            </div>
            <h2 className="text-xl font-bold tracking-tight text-[var(--text-primary)]">
              {release.title[locale]}
            </h2>
            <ul className="space-y-2 pl-4 list-disc text-sm leading-relaxed text-[var(--text-secondary)] marker:text-[var(--text-primary)]">
              {release.highlights[locale].map((item) => (
                <li key={item} className="text-[var(--text-primary)]/90">
                  {item}
                </li>
              ))}
            </ul>
          </article>
        ))}
      </div>

      <div className="pt-6">
        <Link
          href="/"
          className="text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] underline"
        >
          {isZh ? "返回首页" : "Back to home"}
        </Link>
      </div>
    </div>
  );
}
