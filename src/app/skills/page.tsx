import { Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { SkillCatalog } from "@/components/skill-catalog";
import { siteConfig } from "@/config/site";
import { listSkills } from "@/lib/skills/registry";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: `Skills | ${siteConfig.brand.name}`,
  description: "Browse, search, and one-click install personal Agent Skills synced from GitHub.",
};

export default async function SkillsPage() {
  const initialData = await listSkills();

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
            Agent Skill Registry
          </p>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-4xl">
            个人 Skill 市场 / Skills Directory
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-[var(--text-secondary)] sm:text-base">
            集中管理你的 Claude Code、Codex 与 Antigravity 通用 Skill，支持 GitHub 仓库实时同步、Raw
            直链与一键本地安装。
          </p>
        </div>

        <Link
          href="/publish"
          className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-xl bg-[var(--cta-bg)] px-4 text-sm font-semibold text-[var(--cta-text)] hover:bg-[var(--cta-hover)] transition-colors duration-150"
        >
          <Plus className="h-4 w-4" />
          <span>发布新 Skill</span>
        </Link>
      </div>

      <SkillCatalog initialData={initialData} />
    </div>
  );
}
