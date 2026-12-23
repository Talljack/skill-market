import type { Metadata } from "next";
import { SkillPublisher } from "@/components/skill-publisher";
import { siteConfig } from "@/config/site";
import { getSkillMarketConfig } from "@/lib/skills/registry";

export const metadata: Metadata = {
  title: `Publish Skill | ${siteConfig.brand.name}`,
  description: "Author, preview, and publish Agent Skills directly to your GitHub Skill Market.",
};

export default function PublishSkillPage() {
  const cfg = getSkillMarketConfig();

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
      <div className="mb-8">
        <p className="text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
          GitHub Contents API Publisher
        </p>
        <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-4xl">
          发布 / 更新 Skill
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-[var(--text-secondary)] sm:text-base">
          在线编辑或粘贴你的 <code className="font-mono">SKILL.md</code>，一键通过{" "}
          <code className="font-mono">GITHUB_TOKEN</code> 提交到{" "}
          <code className="font-mono">{cfg.githubRepo}</code> 的{" "}
          <code className="font-mono">{cfg.skillsPath}/</code> 目录。
        </p>
      </div>

      <SkillPublisher githubRepo={cfg.githubRepo} />
    </div>
  );
}
