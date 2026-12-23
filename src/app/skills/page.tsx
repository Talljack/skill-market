import { Plus } from "lucide-react";
import type { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "next/link";
import { SkillCatalog } from "@/components/skill-catalog";
import { LOCALE_COOKIE, normalizeLocale } from "@/lib/i18n";
import { listSkills } from "@/lib/skills/registry";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Skills Directory",
  description: "Browse, search, and one-click install AI Agent Skills synced from GitHub.",
};

export default async function SkillsPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; view?: string }>;
}) {
  const [initialData, params, cookieStore] = await Promise.all([
    listSkills(),
    searchParams,
    cookies(),
  ]);
  const locale = normalizeLocale(cookieStore.get(LOCALE_COOKIE)?.value);
  const isZh = locale === "zh";

  const initialCategory = params.category?.trim() || "all";
  const initialView = params.view === "hot" || params.view === "recommended" ? params.view : "all";

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
            {isZh ? "开源 Skill 目录" : "Agent Skill Registry"}
          </p>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-4xl">
            {isZh ? "Skill 市场" : "Skills Directory"}
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-[var(--text-secondary)] sm:text-base">
            {isZh
              ? "按热度榜、站长推荐或领域分类发现高质量 Agent Skills，一键复制 npx 命令安装全套文件。"
              : "Explore high-signal Agent Skills by hot ranking, editor picks, or category with one-click npx install."}
          </p>
        </div>

        <Link
          href="/publish"
          className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-xl bg-[var(--cta-bg)] px-4 text-sm font-semibold text-[var(--cta-text)] hover:bg-[var(--cta-hover)] transition-colors duration-150"
        >
          <Plus className="h-4 w-4" />
          <span>{isZh ? "提交 / 发布 Skill" : "Submit Skill"}</span>
        </Link>
      </div>

      <SkillCatalog
        initialData={initialData}
        initialCategory={initialCategory}
        initialView={initialView}
      />
    </div>
  );
}
