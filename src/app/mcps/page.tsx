import type { Metadata } from "next";
import { cookies } from "next/headers";
import { McpCatalog } from "@/components/mcp-catalog";
import { LOCALE_COOKIE, normalizeLocale } from "@/lib/i18n";
import { loadMcpCandidateStore } from "@/lib/skills/mcp-candidates";
import { listSkills } from "@/lib/skills/registry";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Curated MCP Servers",
  description:
    "Discover curated, high-star developer MCP Servers (HTTP & STDIO) and batch-export ready-to-use mcp.json configs for Claude Code, Cursor, and Codex.",
};

export default async function McpsPage() {
  const [{ store }, skillData, cookieStore] = await Promise.all([
    loadMcpCandidateStore(),
    listSkills(),
    cookies(),
  ]);
  const locale = normalizeLocale(cookieStore.get(LOCALE_COOKIE)?.value);
  const isZh = locale === "zh";

  const curated = store.candidates
    .filter((c) => c.status === "bookmarked")
    .sort((a, b) => b.qualityScore - a.qualityScore || b.stars - a.stars);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
      <div className="mb-8">
        <h1 className="text-3xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-4xl">
          {isZh ? "精选 MCP 目录" : "Curated MCP Directory"}
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-[var(--text-secondary)] sm:text-base">
          {isZh
            ? `收录 ${curated.length} 个经实测筛选的高星开发者 MCP Server（支持 Remote HTTP 与 Local STDIO），可一键复制接入命令或多选批量导出 mcp.json。`
            : `Browse ${curated.length} verified high-star developer MCP Servers, copy install commands, or multi-select to export a clean mcp.json config.`}
        </p>
      </div>

      <McpCatalog items={curated} skillCount={skillData.total} />
    </div>
  );
}
