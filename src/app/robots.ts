import type { MetadataRoute } from "next";
import { getAppUrl } from "@/lib/utils";

export default function robots(): MetadataRoute.Robots {
  const base = getAppUrl();

  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/admin",
          "/dashboard",
          "/login",
          "/auth/",
          "/api/admin/",
          "/api/account/",
          "/api/ai/",
          "/api/v1/",
          "/api/keys",
          "/api/storage/",
          "/api/checkout",
          "/api/billing/",
          "/api/cron/",
          "/api/webhooks/",
        ],
      },
    ],
    sitemap: `${base}/sitemap.xml`,
  };
}
