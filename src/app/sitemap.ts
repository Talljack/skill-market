import type { MetadataRoute } from "next";
import { siteConfig } from "@/config/site";
import { getAllBlogPosts } from "@/lib/blog/posts";
import { listSkills } from "@/lib/skills/registry";
import { getAppUrl } from "@/lib/utils";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = getAppUrl();
  const now = new Date();
  const skillEntries = (await listSkills()).skills.map((skill) => ({
    url: `${base}/skills/${skill.slug}`,
    lastModified: new Date(skill.updatedAt),
    changeFrequency: "weekly" as const,
    priority: 0.85,
  }));
  const blogEntries = siteConfig.features.blog
    ? [
        {
          url: `${base}/blog`,
          lastModified: now,
          changeFrequency: "weekly" as const,
          priority: 0.75,
        },
        ...getAllBlogPosts().map((post) => ({
          url: `${base}/blog/${post.slug}`,
          lastModified: new Date(post.date),
          changeFrequency: "monthly" as const,
          priority: 0.7,
        })),
      ]
    : [];

  // Only real public routes; private /dashboard, /admin and /login are excluded
  return [
    { url: `${base}/`, lastModified: now, changeFrequency: "weekly", priority: 1 },
    { url: `${base}/skills`, lastModified: now, changeFrequency: "daily", priority: 0.95 },
    { url: `${base}/mcps`, lastModified: now, changeFrequency: "daily", priority: 0.9 },
    { url: `${base}/publish`, lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    ...skillEntries,
    ...(siteConfig.features.aiStudio
      ? [
          {
            url: `${base}/app`,
            lastModified: now,
            changeFrequency: "weekly" as const,
            priority: 0.9,
          },
        ]
      : []),
    ...(siteConfig.features.agentSearch
      ? [
          {
            url: `${base}/search`,
            lastModified: now,
            changeFrequency: "weekly" as const,
            priority: 0.85,
          },
        ]
      : []),
    ...(siteConfig.billing.enabled
      ? [
          {
            url: `${base}/pricing`,
            lastModified: now,
            changeFrequency: "weekly" as const,
            priority: 0.8,
          },
        ]
      : []),
    ...blogEntries,
    ...(siteConfig.features.changelog
      ? [
          {
            url: `${base}/changelog`,
            lastModified: now,
            changeFrequency: "weekly" as const,
            priority: 0.6,
          },
        ]
      : []),
    { url: `${base}/privacy`, lastModified: now, changeFrequency: "monthly", priority: 0.3 },
    { url: `${base}/terms`, lastModified: now, changeFrequency: "monthly", priority: 0.3 },
    ...(siteConfig.billing.enabled
      ? [
          {
            url: `${base}/refund`,
            lastModified: now,
            changeFrequency: "monthly" as const,
            priority: 0.3,
          },
        ]
      : []),
  ];
}
