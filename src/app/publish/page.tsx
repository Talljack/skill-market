import type { Metadata } from "next";
import { SkillPublisher } from "@/components/skill-publisher";
import { getSkillMarketConfig } from "@/lib/skills/registry";

export const metadata: Metadata = {
  title: "Submit / Publish Skill",
  description:
    "Import from a GitHub/raw SKILL.md URL or author with the required template to open a review Pull Request.",
};

export default function PublishSkillPage() {
  const cfg = getSkillMarketConfig();

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
      <div className="mb-8">
        <p className="text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
          Community PR &amp; Registry Publisher
        </p>
        <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-4xl">
          提交 / 发布 Skill
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-[var(--text-secondary)] sm:text-base">
          支持粘贴 GitHub / Raw <code className="font-mono">SKILL.md</code>{" "}
          链接一键解析填充，或按固定模板填写必填信息。普通用户提交后将自动向{" "}
          <code className="font-mono">{cfg.githubRepo}</code> 创建审核 Pull
          Request，合并后自动上线。
        </p>
      </div>

      <SkillPublisher githubRepo={cfg.githubRepo} />
    </div>
  );
}
