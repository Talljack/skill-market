import { NextResponse } from "next/server";
import { siteConfig } from "@/config/site";
import { getAllBlogPosts, getBlogPostBySlug } from "@/lib/blog/posts";
import { en } from "@/lib/i18n/en";
import { formatUsd, getAppUrl } from "@/lib/utils";

export function GET() {
  const base = getAppUrl();
  const sections: string[] = [
    `# ${siteConfig.brand.name} — Full LLM Context`,
    ``,
    `URL: ${base}`,
    `Support: ${siteConfig.brand.supportEmail}`,
    `Billing Provider: ${siteConfig.billing.provider}`,
    ``,
    `## Pricing & Quotas`,
    `- Free Starter: $0 — ${siteConfig.quotas.signupBonusCredits} signup credits, ${siteConfig.quotas.freeDailyLimit} runs/day, 1 API key, 5 files.`,
    `- Pro Monthly: ${formatUsd(siteConfig.skus.monthly.priceCents)}/mo — ${siteConfig.skus.monthly.creditsGranted.toLocaleString()} credits/mo, ${siteConfig.quotas.proDailyLimit} runs/day, unlimited API keys, 100 files.`,
    `- Pro Yearly: ${formatUsd(siteConfig.skus.yearly.priceCents)}/yr — ${siteConfig.skus.yearly.creditsGranted.toLocaleString()} credits/yr.`,
    `- Early-Bird Lifetime: ${formatUsd(siteConfig.skus.lifetime.priceCents)} one-time — ${siteConfig.skus.lifetime.creditsGranted.toLocaleString()} credits, permanent Lifetime downgrade protection.`,
    `- Credit Top-Up: ${formatUsd(siteConfig.skus.credits_500.priceCents)} one-time — ${siteConfig.skus.credits_500.creditsGranted} non-expiring credits.`,
    ``,
    `## Frequently Asked Questions`,
    ...en.faq.items.flatMap((item) => [`### ${item.q}`, item.a, ``]),
  ];

  if (siteConfig.features.blog) {
    const posts = getAllBlogPosts();
    if (posts.length > 0) {
      sections.push(`## Full Blog Articles`, ``);
      for (const meta of posts) {
        const full = getBlogPostBySlug(meta.slug);
        if (!full) continue;
        sections.push(
          `### ${full.title} (${base}/blog/${full.slug})`,
          `Published: ${full.date}`,
          ``,
          full.content,
          ``,
        );
      }
    }
  }

  return new NextResponse(sections.join("\n"), {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=3600",
    },
  });
}
