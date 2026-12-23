import { NextResponse } from "next/server";
import { siteConfig } from "@/config/site";
import { getAllBlogPosts } from "@/lib/blog/posts";
import { formatUsd, getAppUrl } from "@/lib/utils";

export function GET() {
  const base = getAppUrl();
  const posts = siteConfig.features.blog ? getAllBlogPosts() : [];

  const lines: string[] = [
    `# ${siteConfig.brand.name}`,
    ``,
    `> Production-grade AI SaaS built with Next.js App Router, Vercel AI SDK, Supabase (Auth, Postgres RLS, Realtime, Storage), and Stripe / Creem billing.`,
    ``,
    `## Core Pages`,
    `- [Home](${base}/): Interactive AI workflow workbench, Agent Search, architecture overview, and pricing.`,
    ...(siteConfig.features.aiStudio
      ? [
          `- [AI Studio](${base}/app): Multi-provider streaming AI workspace with credit metering and Markdown export.`,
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

  if (posts.length > 0) {
    lines.push(`## Blog & Technical Guides`);
    for (const post of posts) {
      lines.push(`- [${post.title}](${base}/blog/${post.slug}): ${post.description}`);
    }
    lines.push(``);
  }

  lines.push(
    `## Extended Context`,
    `- [Full LLM Context](${base}/llms-full.txt): Complete pricing, FAQ, changelog, and full-text articles.`,
    `- [Privacy Policy](${base}/privacy)`,
    `- [Terms of Service](${base}/terms)`,
    `- [Refund Policy](${base}/refund)`,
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
