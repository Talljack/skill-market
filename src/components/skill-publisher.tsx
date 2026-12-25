"use client";

import {
  Check,
  Download,
  ExternalLink,
  GitPullRequest,
  Link2,
  RotateCcw,
  Send,
  Sparkles,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { MarkdownView } from "@/components/markdown-view";
import { CATEGORY_LABELS } from "@/components/skill-catalog";
import { siteConfig } from "@/config/site";
import { useI18n } from "@/lib/i18n/provider";
import {
  COMPATIBLE_AGENTS,
  getMissingBodySections,
  REQUIRED_BODY_SECTIONS,
  SKILL_CATEGORIES,
  type SkillCategory,
} from "@/lib/skills/parser";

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
  const [compatibility, setCompatibility] = useState<string[]>([
    "Claude Code",
    "Codex",
    "Cursor",
    "Antigravity",
  ]);
  const [body, setBody] = useState(DEFAULT_BODY);
  const [importUrl, setImportUrl] = useState("");
  const [importing, setImporting] = useState(false);
  const [importNotice, setImportNotice] = useState<string | null>(null);
  const [sourceUrl, setSourceUrl] = useState("");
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

  const missingSections = getMissingBodySections(body);

  const toggleAgent = (agent: string) => {
    setCompatibility((prev) =>
      prev.includes(agent) ? prev.filter((item) => item !== agent) : [...prev, agent],
    );
  };

  const handleImportFromUrl = async () => {
    const trimmed = importUrl.trim();
    if (!trimmed) {
      setError(
        isZh
          ? "请先粘贴 GitHub 或 Raw SKILL.md 链接。"
          : "Please paste a GitHub or raw SKILL.md URL first.",
      );
      return;
    }
    setImporting(true);
    setError(null);
    setImportNotice(null);

    try {
      const res = await fetch("/api/skills/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: trimmed }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        sourceUrl?: string;
        missingSections?: string[];
        error?: string;
        skill?: {
          slug: string;
          name: string;
          description: string;
          category: SkillCategory;
          version: string;
          author: string;
          tags: string[];
          compatibility: string[];
          body: string;
        };
      };

      if (!res.ok || !json.ok || !json.skill) {
        setError(json.error || `Import failed (${res.status})`);
        return;
      }

      const s = json.skill;
      setSlug(s.slug);
      setName(s.name);
      setDescription(s.description);
      setCategory(s.category);
      setVersion(s.version || "1.0.0");
      if (s.author) setAuthor(s.author);
      setTagsText(s.tags.join(", "));
      if (s.compatibility.length > 0) setCompatibility(s.compatibility);
      setBody(s.body);
      setSourceUrl(json.sourceUrl || trimmed);

      const missingCount = json.missingSections?.length ?? 0;
      setImportNotice(
        missingCount > 0
          ? isZh
            ? `已从链接导入内容！还缺 ${missingCount} 个必填章节，可点击下方「补齐缺失章节」后直接提交。`
            : `Imported from URL! ${missingCount} required section(s) missing — click "Append Missing Sections" below before submitting.`
          : isZh
            ? "已从链接一键导入全部字段，核对无误后即可直接提交！"
            : "Imported all fields cleanly from URL. Review and submit when ready!",
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Network error while importing URL");
    } finally {
      setImporting(false);
    }
  };

  const handleAppendMissingSections = () => {
    const snippets: string[] = [];
    for (const sec of REQUIRED_BODY_SECTIONS) {
      if (!sec.pattern.test(body)) {
        if (sec.id === "when-to-use") {
          snippets.push("## When to Use\n- Describe when this skill should be triggered.");
        } else if (sec.id === "steps") {
          snippets.push(
            "## Step-by-Step SOP\n1. Inspect context and prerequisites.\n2. Execute the core workflow.\n3. Verify the output.",
          );
        } else {
          snippets.push("## Guardrails\n- Never expose secrets or skip verification.");
        }
      }
    }
    if (snippets.length > 0) {
      setBody((prev) => `${prev.trimEnd()}\n\n${snippets.join("\n\n")}\n`);
    }
  };

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setResult(null);

    const tags = tagsText
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);

    if (tags.length === 0) {
      setError(isZh ? "请至少填写 1 个标签。" : "Please provide at least 1 tag.");
      setSubmitting(false);
      return;
    }
    if (compatibility.length === 0) {
      setError(
        isZh ? "请至少勾选 1 个适用 Agent 平台。" : "Please select at least 1 compatible agent.",
      );
      setSubmitting(false);
      return;
    }
    if (missingSections.length > 0) {
      setError(
        isZh
          ? `正文缺少必填模板章节：${missingSections.join("、")}`
          : `Missing required template section(s): ${missingSections.join(", ")}`,
      );
      setSubmitting(false);
      return;
    }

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
          version: version.trim(),
          author: author.trim(),
          tags,
          compatibility,
          body,
          ...(sourceUrl.trim() ? { sourceUrl: sourceUrl.trim() } : {}),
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
    const compat = compatibility.map((c) => `"${c}"`).join(", ");
    const md = [
      "---",
      `name: "${name.trim()}"`,
      `description: "${description.trim()}"`,
      `category: "${category}"`,
      `version: "${version.trim() || "1.0.0"}"`,
      `author: "${author.trim() || "community"}"`,
      'license: "MIT"',
      `tags: [${tags}]`,
      `compatibility: [${compat}]`,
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
          {siteConfig.features.aiStudio && (
            <Link
              href="/app"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent)] hover:underline"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>{isZh ? "用 AI 辅助生成" : "Draft with AI"}</span>
            </Link>
          )}
        </div>

        <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-4 py-3 text-xs text-[var(--text-secondary)]">
          {isZh
            ? `无需登录：普通用户直接提交会自动向 ${githubRepo} 创建一条审核 Pull Request，维护者合并后自动上线。`
            : `No login required: submissions automatically open a review Pull Request on ${githubRepo} and go live once merged.`}
        </div>

        <div className="rounded-xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] p-3.5">
          <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-[var(--text-primary)]">
            <Link2 className="h-3.5 w-3.5" />
            <span>
              {isZh
                ? "从链接一键导入（支持 GitHub 仓库/文件夹/SKILL.md 或 Raw 链接）"
                : "Import from URL (GitHub repo, folder, SKILL.md, or raw URL)"}
            </span>
          </label>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              type="url"
              value={importUrl}
              onChange={(e) => setImportUrl(e.target.value)}
              placeholder="https://github.com/owner/repo/blob/main/skills/my-skill/SKILL.md"
              className="h-9 flex-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 font-mono text-xs text-[var(--text-primary)] focus:border-[var(--border-strong)] focus:outline-none"
            />
            <button
              type="button"
              disabled={importing}
              onClick={handleImportFromUrl}
              className="inline-flex h-9 shrink-0 items-center justify-center rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] disabled:opacity-60 transition-colors duration-150"
            >
              {importing
                ? isZh
                  ? "导入中…"
                  : "Importing..."
                : isZh
                  ? "一键解析填充"
                  : "Import & Fill"}
            </button>
          </div>
          {importNotice && (
            <p className="mt-2 text-xs text-emerald-600 dark:text-emerald-400">{importNotice}</p>
          )}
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
              Slug (kebab-case) <span className="text-red-500">*</span>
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
              {isZh ? "显示名称" : "Display Name"} <span className="text-red-500">*</span>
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
            {isZh
              ? "一句话触发描述 (description，至少 15 字)"
              : "Trigger Description (min 15 chars)"}{" "}
            <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            required
            minLength={15}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="h-10 w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-sm text-[var(--text-primary)] focus:border-[var(--border-strong)] focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[var(--text-secondary)]">
              {isZh ? "分类" : "Category"} <span className="text-red-500">*</span>
            </label>
            <select
              required
              value={category}
              onChange={(e) => setCategory(e.target.value as SkillCategory)}
              className="h-10 w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-sm text-[var(--text-primary)] focus:border-[var(--border-strong)] focus:outline-none"
            >
              {SKILL_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {CATEGORY_LABELS[c]?.[locale] || c}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[var(--text-secondary)]">
              {isZh ? "版本 (SemVer)" : "Version (SemVer)"} <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              required
              pattern="\d+\.\d+\.\d+(-[0-9A-Za-z.-]+)?"
              value={version}
              onChange={(e) => setVersion(e.target.value)}
              className="h-10 w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 font-mono text-sm text-[var(--text-primary)] focus:border-[var(--border-strong)] focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[var(--text-secondary)]">
              {isZh ? "标签 (至少 1 个，逗号分隔)" : "Tags (min 1, comma-separated)"}{" "}
              <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              required
              value={tagsText}
              onChange={(e) => setTagsText(e.target.value)}
              className="h-10 w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-sm text-[var(--text-primary)] focus:border-[var(--border-strong)] focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-[var(--text-secondary)]">
            {isZh ? "作者署名 / GitHub Handle" : "Author / GitHub Handle"}{" "}
            <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            required
            minLength={2}
            value={author}
            onChange={(e) => setAuthor(e.target.value)}
            placeholder={isZh ? "例如 @your-github-handle" : "e.g. @your-github-handle"}
            className="h-10 w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-sm text-[var(--text-primary)] focus:border-[var(--border-strong)] focus:outline-none"
          />
        </div>

        <div>
          <span className="mb-1.5 block text-xs font-semibold text-[var(--text-secondary)]">
            {isZh ? "适用 Agent 平台（至少选 1 项）" : "Compatible Agents (select at least 1)"}{" "}
            <span className="text-red-500">*</span>
          </span>
          <div className="flex flex-wrap gap-2">
            {COMPATIBLE_AGENTS.map((agent) => {
              const active = compatibility.includes(agent);
              return (
                <button
                  key={agent}
                  type="button"
                  onClick={() => toggleAgent(agent)}
                  className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors duration-150 ${
                    active
                      ? "border-[var(--border-strong)] bg-[var(--cta-bg)] text-[var(--cta-text)]"
                      : "border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  {agent}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <label className="block text-xs font-semibold text-[var(--text-secondary)]">
              {isZh
                ? "SKILL.md 正文（须包含 3 个必填章节）"
                : "SKILL.md Body (3 required sections)"}{" "}
              <span className="text-red-500">*</span>
            </label>
            <div className="flex items-center gap-3">
              {missingSections.length > 0 && (
                <button
                  type="button"
                  onClick={handleAppendMissingSections}
                  className="text-xs font-semibold text-amber-600 hover:underline dark:text-amber-400"
                >
                  {isZh ? "+ 补齐缺失章节" : "+ Append Missing Sections"}
                </button>
              )}
              <button
                type="button"
                onClick={() => setBody(DEFAULT_BODY)}
                className="inline-flex items-center gap-1 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors duration-150"
              >
                <RotateCcw className="h-3 w-3" />
                <span>{isZh ? "恢复标准模板" : "Reset Template"}</span>
              </button>
            </div>
          </div>
          <div className="mb-2 flex flex-wrap gap-2">
            {REQUIRED_BODY_SECTIONS.map((sec) => {
              const ok = sec.pattern.test(body);
              return (
                <span
                  key={sec.id}
                  className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-mono text-[11px] ${
                    ok
                      ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                      : "bg-amber-500/10 text-amber-600 dark:text-amber-400"
                  }`}
                >
                  <span>{ok ? "✓" : "!"}</span>
                  <span>{isZh ? sec.labelZh : sec.labelEn}</span>
                </span>
              );
            })}
          </div>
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
