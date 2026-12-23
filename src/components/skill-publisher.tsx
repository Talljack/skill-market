"use client";

import { Check, Download, ExternalLink, GitPullRequest, Send, Sparkles } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { MarkdownView } from "@/components/markdown-view";
import { useI18n } from "@/lib/i18n/provider";
import { SKILL_CATEGORIES, type SkillCategory } from "@/lib/skills/parser";

const DEFAULT_BODY = `# My Custom Skill

## When to Use
- Activate when the user asks to execute this workflow.

## Step-by-Step SOP
1. Inspect the workspace and gather exact context first.
2. Execute the deterministic checklist cleanly.
3. Verify outputs before reporting back.

## Guardrails
- Never expose credentials or secrets in stdout or git commits.
`;

export function SkillPublisher({ githubRepo }: { githubRepo: string }) {
  const { locale } = useI18n();
  const isZh = locale === "zh";

  const [slug, setSlug] = useState("my-custom-skill");
  const [name, setName] = useState("My Custom Skill");
  const [description, setDescription] = useState(
    "A concise, deterministic Agent Skill for repeatable engineering tasks.",
  );
  const [category, setCategory] = useState<SkillCategory>("workflow");
  const [version, setVersion] = useState("1.0.0");
  const [author, setAuthor] = useState("");
  const [tagsText, setTagsText] = useState("agent, sop, automation");
  const [body, setBody] = useState(DEFAULT_BODY);
  const [adminToken, setAdminToken] = useState("");
  const [website, setWebsite] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{
    slug: string;
    mode: "github" | "local" | "pr";
    url: string;
    commitSha?: string;
    prNumber?: number;
    branch?: string;
  } | null>(null);

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setResult(null);

    const tags = tagsText
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);

    try {
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };
      if (adminToken.trim()) {
        headers.Authorization = `Bearer ${adminToken.trim()}`;
      }

      const res = await fetch("/api/skills/publish", {
        method: "POST",
        headers,
        body: JSON.stringify({
          slug: slug.trim(),
          name: name.trim(),
          description: description.trim(),
          category,
          version: version.trim() || "1.0.0",
          ...(author.trim() ? { author: author.trim() } : {}),
          tags,
          body,
          website,
        }),
      });

      const json = (await res.json()) as {
        ok?: boolean;
        slug?: string;
        mode?: "github" | "local" | "pr";
        url?: string;
        commitSha?: string;
        prNumber?: number;
        branch?: string;
        error?: string;
      };

      if (!res.ok || !json.ok) {
        setError(json.error || `Publish failed (${res.status})`);
        return;
      }

      setResult({
        slug: json.slug || slug,
        mode: json.mode || "pr",
        url: json.url || `/skills/${slug}`,
        commitSha: json.commitSha,
        prNumber: json.prNumber,
        branch: json.branch,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Network error");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDownload = () => {
    const tags = tagsText
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean)
      .map((t) => `"${t}"`)
      .join(", ");
    const md = [
      "---",
      `name: "${name.trim()}"`,
      `description: "${description.trim()}"`,
      `category: "${category}"`,
      `version: "${version.trim() || "1.0.0"}"`,
      `tags: [${tags}]`,
      "---",
      "",
      body.trim(),
      "",
    ].join("\n");

    const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "SKILL.md";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
      <form
        onSubmit={handlePublish}
        className="space-y-4 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-[var(--text-primary)]">
            {isZh ? "Skill 元数据与内容" : "Skill Metadata & Content"}
          </h2>
          <Link
            href="/app"
            className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent)] hover:underline"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>{isZh ? "用 AI 辅助生成" : "Draft with AI"}</span>
          </Link>
        </div>

        <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-4 py-3 text-xs text-[var(--text-secondary)]">
          {isZh
            ? `无需登录：普通用户直接提交会自动向 ${githubRepo} 创建一条审核 Pull Request，维护者合并后自动上线。`
            : `No login required: submissions automatically open a review Pull Request on ${githubRepo} and go live once merged.`}
        </div>

        <input
          type="text"
          name="website"
          value={website}
          onChange={(e) => setWebsite(e.target.value)}
          tabIndex={-1}
          autoComplete="off"
          aria-hidden="true"
          className="hidden"
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[var(--text-secondary)]">
              Slug (kebab-case)
            </label>
            <input
              type="text"
              required
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              placeholder="code-review-checklist"
              className="h-10 w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 font-mono text-sm text-[var(--text-primary)] focus:border-[var(--border-strong)] focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[var(--text-secondary)]">
              {isZh ? "显示名称" : "Display Name"}
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="h-10 w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-sm text-[var(--text-primary)] focus:border-[var(--border-strong)] focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-[var(--text-secondary)]">
            {isZh ? "一句话触发描述 (description)" : "Trigger Description"}
          </label>
          <input
            type="text"
            required
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="h-10 w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-sm text-[var(--text-primary)] focus:border-[var(--border-strong)] focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[var(--text-secondary)]">
              {isZh ? "分类" : "Category"}
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as SkillCategory)}
              className="h-10 w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-sm text-[var(--text-primary)] focus:border-[var(--border-strong)] focus:outline-none"
            >
              {SKILL_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[var(--text-secondary)]">
              {isZh ? "版本" : "Version"}
            </label>
            <input
              type="text"
              value={version}
              onChange={(e) => setVersion(e.target.value)}
              className="h-10 w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 font-mono text-sm text-[var(--text-primary)] focus:border-[var(--border-strong)] focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[var(--text-secondary)]">
              {isZh ? "标签 (逗号分隔)" : "Tags (comma-separated)"}
            </label>
            <input
              type="text"
              value={tagsText}
              onChange={(e) => setTagsText(e.target.value)}
              className="h-10 w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-sm text-[var(--text-primary)] focus:border-[var(--border-strong)] focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-[var(--text-secondary)]">
            {isZh ? "作者署名 / GitHub Handle（可选）" : "Author / GitHub Handle (optional)"}
          </label>
          <input
            type="text"
            value={author}
            onChange={(e) => setAuthor(e.target.value)}
            placeholder={isZh ? "例如 @your-handle（留空默认 community）" : "e.g. @your-handle"}
            className="h-10 w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-sm text-[var(--text-primary)] focus:border-[var(--border-strong)] focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-[var(--text-secondary)]">
            {isZh ? "SKILL.md 正文 (Markdown)" : "SKILL.md Body (Markdown)"}
          </label>
          <textarea
            rows={12}
            required
            value={body}
            onChange={(e) => setBody(e.target.value)}
            className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3 font-mono text-xs leading-relaxed text-[var(--text-primary)] focus:border-[var(--border-strong)] focus:outline-none"
          />
        </div>

        <details className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-4 py-3">
          <summary className="cursor-pointer text-xs font-semibold text-[var(--text-secondary)]">
            {isZh
              ? "维护者直发选项（跳过 PR 审核，普通用户无需填写）"
              : "Maintainer Direct Publish (skip PR review — leave blank for community submissions)"}
          </summary>
          <div className="mt-3">
            <label className="mb-1.5 block text-xs font-semibold text-[var(--text-secondary)]">
              SKILL_MARKET_ADMIN_TOKEN
            </label>
            <input
              type="password"
              value={adminToken}
              onChange={(e) => setAdminToken(e.target.value)}
              placeholder="Optional maintainer bearer token"
              className="h-10 w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 text-sm text-[var(--text-primary)] focus:border-[var(--border-strong)] focus:outline-none"
            />
          </div>
        </details>

        {error && (
          <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-xs text-red-500">
            {error}
          </div>
        )}

        {result && (
          <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-600 dark:text-emerald-400">
            <div className="flex items-center gap-2 font-semibold">
              <Check className="h-4 w-4" />
              <span>
                {result.mode === "pr"
                  ? isZh
                    ? `投稿已提交审核！已创建 Pull Request${result.prNumber ? ` #${result.prNumber}` : ""}，维护者合并后自动上线。`
                    : `Submission received! Opened Pull Request${result.prNumber ? ` #${result.prNumber}` : ""} for maintainer review.`
                  : result.mode === "github"
                    ? isZh
                      ? `已直接提交到 GitHub (${githubRepo})`
                      : `Committed directly to GitHub (${githubRepo})`
                    : isZh
                      ? "已保存到本地 skills/ 目录"
                      : "Saved to local skills/ directory"}
              </span>
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-3">
              {result.mode !== "pr" && (
                <Link href={`/skills/${result.slug}`} className="underline font-medium">
                  {isZh ? "查看 Skill 详情页" : "View Skill Page"}
                </Link>
              )}
              {(result.mode === "github" || result.mode === "pr") && (
                <a
                  href={result.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 underline font-medium"
                >
                  <span>
                    {result.mode === "pr"
                      ? isZh
                        ? "查看 GitHub Pull Request"
                        : "View GitHub Pull Request"
                      : "GitHub"}
                  </span>
                  <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-[var(--cta-bg)] px-5 text-sm font-semibold text-[var(--cta-text)] hover:bg-[var(--cta-hover)] disabled:opacity-60 transition-colors duration-150"
          >
            {adminToken.trim() ? (
              <Send className="h-4 w-4" />
            ) : (
              <GitPullRequest className="h-4 w-4" />
            )}
            <span>
              {submitting
                ? isZh
                  ? "提交中…"
                  : "Submitting..."
                : adminToken.trim()
                  ? isZh
                    ? "管理员直接发布"
                    : "Publish Directly (Admin)"
                  : isZh
                    ? "提交投稿（创建 GitHub PR）"
                    : "Submit Skill (Open GitHub PR)"}
            </span>
          </button>

          <button
            type="button"
            onClick={handleDownload}
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-4 text-sm font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] transition-colors duration-150"
          >
            <Download className="h-4 w-4" />
            <span>{isZh ? "下载 SKILL.md" : "Download SKILL.md"}</span>
          </button>
        </div>
      </form>

      {/* Live Preview */}
      <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6">
        <div className="mb-4 flex items-center justify-between border-b border-[var(--border-hairline)] pb-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-[var(--text-secondary)]">
              {isZh ? "实时渲染预览" : "Live Markdown Preview"}
            </p>
            <p className="mt-0.5 font-mono text-xs text-[var(--text-secondary)]">
              skills/{slug || "untitled"}/SKILL.md
            </p>
          </div>
          <span className="rounded-md bg-[var(--bg-subtle)] px-2.5 py-1 font-mono text-xs text-[var(--text-secondary)]">
            v{version || "1.0.0"}
          </span>
        </div>

        <MarkdownView content={body} />
      </div>
    </div>
  );
}
