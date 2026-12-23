import { ArrowLeft, ExternalLink, FileCode2, FileText, GitBranch, Tag } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MarkdownView } from "@/components/markdown-view";
import { SkillInstallBox } from "@/components/skill-install-box";
import { siteConfig } from "@/config/site";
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
    return { title: `Skill Not Found | ${siteConfig.brand.name}` };
  }
  return {
    title: `${skill.name} | ${siteConfig.brand.name}`,
    description: skill.description,
  };
}

export default async function SkillDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const skill = await getSkillBySlug(slug);
  if (!skill) {
    notFound();
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
      <Link
        href="/skills"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors duration-150"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>返回 Skill 列表 / Back to Skills</span>
      </Link>

      {/* Header */}
      <div className="mt-6 flex flex-col gap-5 border-b border-[var(--border-hairline)] pb-8 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-md bg-[var(--bg-subtle)] px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wide text-[var(--text-secondary)]">
              {skill.category}
            </span>
            <span className="font-mono text-xs text-[var(--text-secondary)]">v{skill.version}</span>
            <span className="inline-flex items-center gap-1 rounded-full border border-[var(--border-hairline)] px-2.5 py-0.5 text-xs text-[var(--text-secondary)]">
              <GitBranch className="h-3 w-3" />
              <span>{skill.source === "github" ? "GitHub Live" : "Local"}</span>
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
        <SkillInstallBox install={skill.install} />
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
                目录 / Contents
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
              元数据 / Metadata
            </h2>
            <div className="flex justify-between gap-2">
              <span className="text-[var(--text-secondary)]">Author</span>
              <span className="font-mono text-[var(--text-primary)]">{skill.author}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-[var(--text-secondary)]">License</span>
              <span className="font-mono text-[var(--text-primary)]">{skill.license}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-[var(--text-secondary)]">Words</span>
              <span className="font-mono text-[var(--text-primary)]">{skill.wordCount}</span>
            </div>
            <div className="pt-2 border-t border-[var(--border-hairline)]">
              <p className="mb-1.5 text-[var(--text-secondary)]">Clients</p>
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
              <p className="mb-1.5 text-[var(--text-secondary)]">Files</p>
              <ul className="space-y-1 font-mono text-[11px] text-[var(--text-primary)]">
                {skill.files.map((f) => (
                  <li key={f} className="flex items-center gap-1.5">
                    <FileCode2 className="h-3.5 w-3.5 text-[var(--text-secondary)]" />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
