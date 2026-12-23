import {
  ArrowLeft,
  ExternalLink,
  FileCode2,
  FileText,
  Flame,
  GitBranch,
  Star,
  Tag,
} from "lucide-react";
import type { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MarkdownView } from "@/components/markdown-view";
import { CATEGORY_LABELS } from "@/components/skill-catalog";
import { SkillInstallBox } from "@/components/skill-install-box";
import { LOCALE_COOKIE, normalizeLocale } from "@/lib/i18n";
import { getSkillBySlug } from "@/lib/skills/registry";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const skill = await getSkillBySlug(slug);
  if (!skill) {
    return { title: "Skill Not Found" };
  }
  return {
    title: skill.name,
    description: skill.description,
  };
}

export default async function SkillDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const [{ slug }, cookieStore] = await Promise.all([params, cookies()]);
  const skill = await getSkillBySlug(slug);
  if (!skill) {
    notFound();
  }

  const locale = normalizeLocale(cookieStore.get(LOCALE_COOKIE)?.value);
  const isZh = locale === "zh";

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
      <Link
        href="/skills"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors duration-150"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>{isZh ? "返回 Skill 市场" : "Back to Skills"}</span>
      </Link>

      {/* Header */}
      <div className="mt-6 flex flex-col gap-5 border-b border-[var(--border-hairline)] pb-8 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={`/skills?category=${encodeURIComponent(skill.category)}`}
              className="rounded-md bg-[var(--bg-subtle)] px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wide text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
            >
              {CATEGORY_LABELS[skill.category]?.[locale] || skill.category}
            </Link>
            {skill.featured && (
              <span className="inline-flex items-center gap-1 rounded-md bg-emerald-500/10 px-2 py-0.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                <Star className="h-3 w-3 fill-current" />
                <span>{isZh ? "站长推荐" : "Recommended"}</span>
              </span>
            )}
            <span className="inline-flex items-center gap-1 rounded-md bg-red-500/10 px-2 py-0.5 font-mono text-xs font-semibold text-red-600 dark:text-red-400">
              <Flame className="h-3 w-3 fill-red-500/20 text-red-500" />
              <span>{skill.hotScore}</span>
            </span>
            <span className="font-mono text-xs text-[var(--text-secondary)]">v{skill.version}</span>
            <span className="inline-flex items-center gap-1 rounded-full border border-[var(--border-hairline)] px-2.5 py-0.5 text-xs text-[var(--text-secondary)]">
              <GitBranch className="h-3 w-3" />
              <span>
                {skill.source === "github"
                  ? isZh
                    ? "GitHub 实时"
                    : "GitHub Live"
                  : isZh
                    ? "本地"
                    : "Local"}
              </span>
            </span>
          </div>

          <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-4xl">
            {skill.name}
          </h1>
          <p className="mt-1 font-mono text-sm text-[var(--text-secondary)]">{skill.slug}</p>
          <p className="mt-3 max-w-3xl text-base leading-relaxed text-[var(--text-secondary)]">
            {skill.description}
          </p>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            {skill.tags.map((tag) => (
              <span
                key={tag}
                className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs text-[var(--text-secondary)]"
              >
                <Tag className="h-3 w-3" />
                {tag}
              </span>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <a
            href={skill.rawPath}
            target="_blank"
            rel="noreferrer"
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 text-sm font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] transition-colors duration-150"
          >
            <FileText className="h-4 w-4" />
            <span>Raw SKILL.md</span>
          </a>
          <a
            href={skill.githubUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-[var(--cta-bg)] px-4 text-sm font-semibold text-[var(--cta-text)] hover:bg-[var(--cta-hover)] transition-colors duration-150"
          >
            <span>GitHub</span>
            <ExternalLink className="h-4 w-4" />
          </a>
        </div>
      </div>

      {/* Install Commands */}
      <div className="mt-6">
        <SkillInstallBox install={skill.install} slug={skill.slug} />
      </div>

      {/* Body + Sidebar */}
      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_260px]">
        <article className="min-w-0 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 sm:p-8">
          <MarkdownView content={skill.body} />
        </article>

        <aside className="space-y-5">
          {skill.headings.length > 0 && (
            <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
              <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                {isZh ? "目录" : "Contents"}
              </h2>
              <ul className="mt-3 space-y-2 text-sm">
                {skill.headings.map((h) => (
                  <li key={h.id} className={h.level === 3 ? "pl-3" : ""}>
                    <a
                      href={`#${h.id}`}
                      className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors duration-150"
                    >
                      {h.text}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 text-xs space-y-3">
            <h2 className="font-bold uppercase tracking-wider text-[var(--text-secondary)]">
              {isZh ? "元数据" : "Metadata"}
            </h2>
            <div className="flex justify-between gap-2">
              <span className="text-[var(--text-secondary)]">{isZh ? "作者" : "Author"}</span>
              <span className="font-mono text-[var(--text-primary)]">{skill.author}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-[var(--text-secondary)]">{isZh ? "协议" : "License"}</span>
              <span className="font-mono text-[var(--text-primary)]">{skill.license}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-[var(--text-secondary)]">{isZh ? "词数" : "Words"}</span>
              <span className="font-mono text-[var(--text-primary)]">{skill.wordCount}</span>
            </div>
            <div className="pt-2 border-t border-[var(--border-hairline)]">
              <p className="mb-1.5 text-[var(--text-secondary)]">
                {isZh ? "支持平台" : "Compatible Agents"}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {skill.compatibility.map((client) => (
                  <span
                    key={client}
                    className="rounded-md bg-[var(--bg-subtle)] px-2 py-0.5 text-[11px] text-[var(--text-primary)]"
                  >
                    {client}
                  </span>
                ))}
              </div>
            </div>
            <div className="pt-2 border-t border-[var(--border-hairline)]">
              <p className="mb-1.5 text-[var(--text-secondary)]">
                {isZh ? "包含文件（点击查看）" : "Bundled Files"}
              </p>
              <ul className="space-y-1.5 font-mono text-[11px] text-[var(--text-primary)]">
                {skill.files.map((f) => {
                  const fileUrl = `${skill.githubUrl}/${encodeURIComponent(f)}`;
                  return (
                    <li key={f}>
                      <a
                        href={fileUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 hover:text-[var(--accent)] hover:underline transition-colors"
                      >
                        <FileCode2 className="h-3.5 w-3.5 text-[var(--text-secondary)] shrink-0" />
                        <span>{f}</span>
                        <ExternalLink className="h-2.5 w-2.5 opacity-60 shrink-0" />
                      </a>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
