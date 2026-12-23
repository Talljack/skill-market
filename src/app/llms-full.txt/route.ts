import { NextResponse } from "next/server";
import { siteConfig } from "@/config/site";
import { en } from "@/lib/i18n/en";
import { listSkills } from "@/lib/skills/registry";
import { getAppUrl } from "@/lib/utils";

export async function GET() {
  const base = getAppUrl();
  const { skills } = await listSkills();

  const sections: string[] = [
    `# ${siteConfig.brand.name} — Full LLM Context`,
    ``,
    `URL: ${base}`,
    `Repository: ${siteConfig.brand.githubRepo}`,
    `Support: ${siteConfig.brand.supportEmail}`,
    ``,
    `## Overview`,
    `Open-source AI Agent Skills marketplace synced live with ${siteConfig.skillMarket.githubRepo}. Browse, search, preview, one-click install, or submit new SKILL.md files via automated GitHub Pull Requests.`,
    ``,
    `## Published Skills (${skills.length})`,
    ...skills.map(
      (s) =>
        `- **${s.name}** (\`${s.slug}\`, ${s.category}) — ${s.description}\n  - Page: ${base}/skills/${s.slug}\n  - Raw: ${base}/api/skills/${s.slug}/raw`,
    ),
    ``,
    `## Frequently Asked Questions`,
    ...en.faq.items.flatMap((item) => [`### ${item.q}`, item.a, ``]),
  ];

  return new NextResponse(sections.join("\n"), {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=3600",
    },
  });
}
