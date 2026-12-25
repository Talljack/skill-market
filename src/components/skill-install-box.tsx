"use client";

import { Check, Copy, Terminal } from "lucide-react";
import { useState } from "react";
import { siteConfig } from "@/config/site";
import { useI18n } from "@/lib/i18n/provider";
import type { SkillInstallCommands } from "@/lib/skills/parser";
import { cn } from "@/lib/utils";

type InstallTab = "npx" | "mcp" | "curl" | "raw" | "git";

export function SkillInstallBox({
  install,
  slug,
}: {
  install: SkillInstallCommands;
  slug?: string;
}) {
  const { locale } = useI18n();
  const isZh = locale === "zh";
  const [tab, setTab] = useState<InstallTab>("npx");
  const [copied, setCopied] = useState(false);

  let mcpUrl = `${siteConfig.brand.domain}/api/mcp`;
  try {
    const parsedOrigin = new URL(install.rawUrl).origin;
    if (parsedOrigin && parsedOrigin !== "null") {
      mcpUrl = `${parsedOrigin}/api/mcp`;
    }
  } catch {
    // keep default production domain
  }

  const tabs: { id: InstallTab; label: string; command: string; hint?: string }[] = [
    {
      id: "npx",
      label: isZh ? "npx skills（推荐，含全部附件）" : "npx skills (Recommended)",
      command: install.npxSkills,
    },
    {
      id: "mcp",
      label: isZh ? "MCP 直连（零安装按需拉取）" : "Remote MCP (Zero-install)",
      command: `claude mcp add --transport http skill-market ${mcpUrl}`,
      hint: isZh
        ? `Cursor / Windsurf mcp.json 填 { "mcpServers": { "skill-market": { "url": "${mcpUrl}" } } }，Agent 可按需调用 get_skill("${slug || "first-principles"}")`
        : `Cursor / Windsurf mcp.json: { "mcpServers": { "skill-market": { "url": "${mcpUrl}" } } }`,
    },
    {
      id: "curl",
      label: isZh ? "curl 单文件" : "curl (SKILL.md)",
      command: install.curlLocal,
    },
    { id: "raw", label: "Raw URL", command: install.rawUrl },
    { id: "git", label: "Git Sparse", command: install.gitSparse },
  ];

  const activeTab = tabs.find((t) => t.id === tab) ?? tabs[0];

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(activeTab.command);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
      if (slug) {
        void fetch(`/api/skills/${encodeURIComponent(slug)}/track`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "copy" }),
        }).catch(() => {});
      }
    } catch {
      // ignore
    }
  };

  return (
    <div className="overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <Terminal className="mr-1 h-4 w-4 text-[var(--accent)]" />
          {tabs.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={cn(
                "rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors duration-150",
                tab === item.id
                  ? "bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]",
              )}
            >
              {item.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex h-7 items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors duration-150"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-emerald-500" />
              <span>{isZh ? "已复制" : "Copied"}</span>
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" />
              <span>{isZh ? "复制" : "Copy"}</span>
            </>
          )}
        </button>
      </div>

      <pre className="overflow-x-auto p-4 font-mono text-xs leading-relaxed text-[var(--text-primary)] sm:text-sm">
        <code>{activeTab.command}</code>
      </pre>

      {activeTab.hint && (
        <div className="border-t border-[var(--border-hairline)] bg-[var(--bg-subtle)]/50 px-4 py-2 text-xs text-[var(--text-secondary)]">
          {activeTab.hint}
        </div>
      )}
    </div>
  );
}
