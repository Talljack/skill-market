"use client";

import { Check, Copy, ExternalLink, FileCode2, FileText, FolderOpen, Loader2 } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { MarkdownView } from "@/components/markdown-view";
import { useI18n } from "@/lib/i18n/provider";
import { parseSkillMarkdown } from "@/lib/skills/parser";
import { cn } from "@/lib/utils";

export const SKILL_FILE_SELECT_EVENT = "skill-market:select-file";

interface LoadedFileEntry {
  content: string;
  isMarkdown: boolean;
  language: string;
}

export function dispatchSelectSkillFile(filePath: string) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent<{ path: string }>(SKILL_FILE_SELECT_EVENT, {
      detail: { path: filePath },
    }),
  );
}

export function SidebarBundledFilesList({
  files,
  githubUrl,
}: {
  files: string[];
  githubUrl: string;
}) {
  const { locale } = useI18n();
  const isZh = locale === "zh";
  const [activeFile, setActiveFile] = useState("SKILL.md");

  useEffect(() => {
    const onSelect = (e: Event) => {
      const custom = e as CustomEvent<{ path?: string }>;
      if (custom.detail?.path) {
        setActiveFile(custom.detail.path);
      }
    };
    window.addEventListener(SKILL_FILE_SELECT_EVENT, onSelect);
    return () => window.removeEventListener(SKILL_FILE_SELECT_EVENT, onSelect);
  }, []);

  const handleClickFile = (filePath: string) => {
    setActiveFile(filePath);
    dispatchSelectSkillFile(filePath);
    const viewer = document.getElementById("skill-files-viewer");
    if (viewer) {
      viewer.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <ul className="max-h-56 space-y-1 overflow-y-auto pr-0.5 font-mono text-[11px]">
      {files.map((f) => {
        const isActive = activeFile === f;
        const encodedSegments = f.split("/").map(encodeURIComponent).join("/");
        const fileUrl = `${githubUrl}/${encodedSegments}`;
        return (
          <li key={f} className="flex items-center justify-between gap-1">
            <button
              type="button"
              onClick={() => handleClickFile(f)}
              title={isZh ? `在页面内预览 ${f}` : `Preview ${f} inline`}
              className={cn(
                "flex min-w-0 flex-1 items-center gap-1.5 rounded-md px-2 py-1 text-left transition-colors duration-150",
                isActive
                  ? "bg-[var(--accent-soft)] font-semibold text-[var(--accent)]"
                  : "text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--accent)]",
              )}
            >
              {f.endsWith(".md") || f.endsWith(".mdx") ? (
                <FileText className="h-3.5 w-3.5 shrink-0 opacity-80" />
              ) : (
                <FileCode2 className="h-3.5 w-3.5 shrink-0 opacity-80" />
              )}
              <span className="truncate">{f}</span>
            </button>

            <a
              href={fileUrl}
              target="_blank"
              rel="noreferrer"
              aria-label={isZh ? `在 GitHub 打开 ${f}` : `Open ${f} on GitHub`}
              title={isZh ? "在 GitHub 查看源文件" : "View on GitHub"}
              className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] transition-colors"
            >
              <ExternalLink className="h-3 w-3" />
            </a>
          </li>
        );
      })}
    </ul>
  );
}

export function SkillFilesViewer({
  slug,
  skillBody,
  rawMarkdown,
  bundledFiles,
  githubUrl,
}: {
  slug: string;
  skillBody: string;
  rawMarkdown: string;
  bundledFiles: string[];
  githubUrl: string;
}) {
  const { locale } = useI18n();
  const isZh = locale === "zh";

  const files = bundledFiles.length > 0 ? bundledFiles : ["SKILL.md"];
  const [activePath, setActivePath] = useState<string>("SKILL.md");
  const [cache, setCache] = useState<Record<string, LoadedFileEntry>>(() => ({
    "SKILL.md": {
      content: skillBody,
      isMarkdown: true,
      language: "markdown",
    },
  }));
  const [loadingPath, setLoadingPath] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const selectAndLoad = useCallback(
    async (filePath: string) => {
      setActivePath(filePath);
      setError(null);
      if (filePath === "SKILL.md" || cache[filePath]) {
        return;
      }
      setLoadingPath(filePath);
      try {
        const res = await fetch(
          `/api/skills/${encodeURIComponent(slug)}/files?path=${encodeURIComponent(filePath)}`,
        );
        if (!res.ok) {
          setError(
            isZh
              ? `无法加载文件 ${filePath}（HTTP ${res.status}）`
              : `Failed to load ${filePath} (HTTP ${res.status})`,
          );
          return;
        }
        const json = (await res.json()) as {
          ok?: boolean;
          content?: string;
          isMarkdown?: boolean;
          language?: string;
        };
        const raw = json.content ?? "";
        const displayContent = json.isMarkdown ? parseSkillMarkdown(raw, slug).body || raw : raw;
        setCache((prev) => ({
          ...prev,
          [filePath]: {
            content: displayContent,
            isMarkdown: Boolean(json.isMarkdown),
            language: json.language || "text",
          },
        }));
      } catch {
        setError(isZh ? "加载附属文件失败，请稍后重试。" : "Failed to load bundled file.");
      } finally {
        setLoadingPath(null);
      }
    },
    [cache, isZh, slug],
  );

  useEffect(() => {
    const onSelect = (e: Event) => {
      const custom = e as CustomEvent<{ path?: string }>;
      const targetPath = custom.detail?.path;
      if (targetPath && files.includes(targetPath)) {
        void selectAndLoad(targetPath);
      }
    };
    window.addEventListener(SKILL_FILE_SELECT_EVENT, onSelect);
    return () => window.removeEventListener(SKILL_FILE_SELECT_EVENT, onSelect);
  }, [files, selectAndLoad]);

  const handleTabChange = (nextPath: string) => {
    dispatchSelectSkillFile(nextPath);
    void selectAndLoad(nextPath);
  };

  const currentEntry = cache[activePath];
  const copySource = activePath === "SKILL.md" ? rawMarkdown : (currentEntry?.content ?? "");

  const handleCopyFile = async () => {
    if (!copySource) return;
    try {
      await navigator.clipboard.writeText(copySource);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // ignore
    }
  };

  if (files.length <= 1) {
    return (
      <article
        id="skill-files-viewer"
        className="min-w-0 scroll-mt-20 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 sm:p-8"
      >
        <MarkdownView content={skillBody} />
      </article>
    );
  }

  const encodedActive = activePath.split("/").map(encodeURIComponent).join("/");
  const activeGitHubUrl = `${githubUrl}/${encodedActive}`;

  return (
    <article
      id="skill-files-viewer"
      className="min-w-0 scroll-mt-20 overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]"
    >
      {/* Bundled File Explorer Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-4 py-2.5 sm:px-6">
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <FolderOpen className="h-4 w-4 shrink-0 text-[var(--accent)]" />
          {files.length <= 6 ? (
            <div
              role="tablist"
              aria-label={isZh ? "附属文件预览切换" : "Bundled files tabs"}
              className="no-scrollbar flex items-center gap-1 overflow-x-auto"
            >
              {files.map((f) => {
                const active = activePath === f;
                return (
                  <button
                    key={f}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => handleTabChange(f)}
                    className={cn(
                      "shrink-0 rounded-lg px-2.5 py-1 font-mono text-xs font-semibold transition-colors duration-150",
                      active
                        ? "bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs"
                        : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]",
                    )}
                  >
                    {f}
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => handleTabChange("SKILL.md")}
                className={cn(
                  "shrink-0 rounded-lg px-2.5 py-1 font-mono text-xs font-semibold transition-colors duration-150",
                  activePath === "SKILL.md"
                    ? "bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]",
                )}
              >
                SKILL.md
              </button>
              <select
                value={activePath}
                onChange={(e) => handleTabChange(e.target.value)}
                aria-label={isZh ? "选择附属文件预览" : "Select bundled file to preview"}
                className="h-8 max-w-full min-w-[180px] rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 font-mono text-xs text-[var(--text-primary)] focus:border-[var(--border-strong)] focus:outline-none"
              >
                {files.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
              <span className="hidden text-xs text-[var(--text-secondary)] sm:inline">
                {isZh ? `共 ${files.length} 个文件` : `${files.length} files`}
              </span>
            </div>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={handleCopyFile}
            disabled={!copySource}
            aria-label={isZh ? `复制 ${activePath} 内容` : `Copy ${activePath}`}
            title={isZh ? "复制当前文件内容" : "Copy current file"}
            className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] disabled:opacity-40 transition-colors"
          >
            {copied ? (
              <Check className="h-3.5 w-3.5 text-emerald-500" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
          </button>

          <a
            href={activeGitHubUrl}
            target="_blank"
            rel="noreferrer"
            aria-label={isZh ? `在 GitHub 查看 ${activePath}` : `View ${activePath} on GitHub`}
            title={isZh ? "在 GitHub 打开该文件" : "Open file on GitHub"}
            className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] transition-colors"
          >
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>

      {/* File Content Body */}
      <div className="p-6 sm:p-8">
        {loadingPath === activePath ? (
          <div className="flex items-center justify-center gap-2 py-16 text-sm text-[var(--text-secondary)]">
            <Loader2 className="h-4 w-4 animate-spin text-[var(--accent)]" />
            <span>{isZh ? `正在读取 ${activePath}…` : `Loading ${activePath}...`}</span>
          </div>
        ) : error ? (
          <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-600 dark:text-red-400">
            {error}
          </div>
        ) : currentEntry ? (
          currentEntry.isMarkdown ? (
            <MarkdownView content={currentEntry.content} />
          ) : (
            <div className="overflow-hidden rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)]">
              <div className="flex items-center justify-between border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3.5 py-2 font-mono text-xs text-[var(--text-secondary)]">
                <span>{activePath}</span>
                <span>{currentEntry.language}</span>
              </div>
              <pre className="max-h-[70vh] overflow-auto p-4 font-mono text-xs leading-relaxed text-[var(--text-primary)] sm:text-[13px]">
                <code>{currentEntry.content}</code>
              </pre>
            </div>
          )
        ) : null}
      </div>
    </article>
  );
}
