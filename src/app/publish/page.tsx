import type { Metadata } from "next";
import { cookies } from "next/headers";
import { SkillPublisher } from "@/components/skill-publisher";
import { LOCALE_COOKIE, normalizeLocale } from "@/lib/i18n";
import { getSkillMarketConfig } from "@/lib/skills/registry";

export const metadata: Metadata = {
  title: "Submit / Publish Skill",
  description:
    "Import from a GitHub/raw SKILL.md URL or author with the required template to open a review Pull Request.",
};

export default async function PublishSkillPage() {
  const cfg = getSkillMarketConfig();
  const cookieStore = await cookies();
  const locale = normalizeLocale(cookieStore.get(LOCALE_COOKIE)?.value);
  const isZh = locale === "zh";

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
      <div className="mb-8">
        <p className="text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
          {isZh ? "社区投稿与仓库发布" : "Community PR & Registry Publisher"}
        </p>
        <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-4xl">
          {isZh ? "提交 / 发布 Skill" : "Submit / Publish Skill"}
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-[var(--text-secondary)] sm:text-base">
          {isZh ? (
            <>
              支持粘贴 GitHub / Raw <code className="font-mono">SKILL.md</code>{" "}
              链接一键解析填充，或按固定模板填写必填信息。普通用户提交后将自动向{" "}
              <code className="font-mono">{cfg.githubRepo}</code> 创建审核 Pull
              Request，合并后自动上线。
            </>
          ) : (
            <>
              Paste a GitHub or raw <code className="font-mono">SKILL.md</code> URL to auto-fill, or
              complete the required template below. Community submissions automatically open a
              review Pull Request on <code className="font-mono">{cfg.githubRepo}</code>.
            </>
          )}
        </p>
      </div>

      <SkillPublisher githubRepo={cfg.githubRepo} />
    </div>
  );
}
