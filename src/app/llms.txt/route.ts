import { NextResponse } from "next/server";
import { siteConfig } from "@/config/site";
import { getAllBlogPosts } from "@/lib/blog/posts";
import { listSkills } from "@/lib/skills/registry";
import { formatUsd, getAppUrl } from "@/lib/utils";

export async function GET() {
  const base = getAppUrl();
  const posts = siteConfig.features.blog ? getAllBlogPosts() : [];
  const { skills } = await listSkills();

  const lines: string[] = [
    `# ${siteConfig.brand.name}`,
    ``,
    `> Open-source AI Agent Skill Market backed by GitHub (${siteConfig.skillMarket.githubRepo}).`,
    ``,
    `## Core Pages`,
    `- [Home](${base}/): AI Agent Skill Market showcase, instant search, and FAQ.`,
    `- [Skills Directory](${base}/skills): Browse, filter, and copy one-line install commands for all Agent Skills.`,
    `- [Publish Skill](${base}/publish): Import from a GitHub/raw SKILL.md URL and submit a review Pull Request.`,
    `- [Skills Registry API](${base}/api/skills): JSON listing of all skills; raw Markdown at ${base}/api/skills/<slug>/raw.`,
    `- [Remote Streamable HTTP MCP](${base}/api/mcp): Zero-install MCP endpoint providing search_skills, get_skill (with bundled files), and list_skill_packs.`,
    ...(siteConfig.features.aiStudio
      ? [
          `- [AI Skill Studio](${base}/app): Multi-provider streaming workspace for drafting and auditing SKILL.md files.`,
        ]
      : []),
    ...(siteConfig.features.agentSearch
      ? [
          `- [Agent Search](${base}/search): Multi-step AI research agent with source retrieval, inline citations, and follow-up threads.`,
        ]
      : []),
    ...(siteConfig.billing.enabled
      ? [
          `- [Pricing](${base}/pricing): Monthly (${formatUsd(siteConfig.skus.monthly.priceCents)}/mo), Yearly (${formatUsd(siteConfig.skus.yearly.priceCents)}/yr), Lifetime (${formatUsd(siteConfig.skus.lifetime.priceCents)}), and Credit Packs (${formatUsd(siteConfig.skus.credits_500.priceCents)} / ${siteConfig.skus.credits_500.creditsGranted} credits).`,
        ]
      : []),
    ...(siteConfig.features.changelog
      ? [`- [Changelog](${base}/changelog): Product release notes and architecture updates.`]
      : []),
    ``,
  ];

  if (skills.length > 0) {
    lines.push(`## Published Skills`);
    for (const skill of skills) {
      lines.push(
        `- [${skill.name}](${base}/skills/${skill.slug}) ([raw](${base}/api/skills/${skill.slug}/raw)): ${skill.description}`,
      );
    }
    lines.push(``);
  }

  if (posts.length > 0) {
    lines.push(`## Blog & Technical Guides`);
    for (const post of posts) {
      lines.push(`- [${post.title}](${base}/blog/${post.slug}): ${post.description}`);
    }
    lines.push(``);
  }

  lines.push(
    `## Extended Context`,
    `- [Full LLM Context](${base}/llms-full.txt): Complete FAQ and published skills catalog.`,
    `- [Privacy Policy](${base}/privacy)`,
    `- [Terms of Service](${base}/terms)`,
    ...(siteConfig.billing.enabled ? [`- [Refund Policy](${base}/refund)`] : []),
    `- Support: ${siteConfig.brand.supportEmail}`,
  );

  return new NextResponse(lines.join("\n"), {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=3600",
    },
  });
}
