import type { Metadata, Viewport } from "next";
import { cookies } from "next/headers";
import type React from "react";
import { AnalyticsScripts } from "@/components/analytics-scripts";
import { Footer } from "@/components/footer";
import { Navbar } from "@/components/navbar";
import { AppProviders } from "@/components/providers";
import { siteConfig } from "@/config/site";
import { getDictionary, LOCALE_COOKIE, normalizeLocale } from "@/lib/i18n";
import { THEME_INIT_SCRIPT } from "@/lib/theme/provider";
import { getAppUrl } from "@/lib/utils";
import "./globals.css";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#09090b" },
  ],
};

export async function generateMetadata(): Promise<Metadata> {
  const cookieStore = await cookies();
  const locale = normalizeLocale(cookieStore.get(LOCALE_COOKIE)?.value);
  const dict = getDictionary(locale);
  const appUrl = getAppUrl();

  return {
    metadataBase: new URL(appUrl),
    alternates: {
      canonical: "./",
    },
    title: {
      default: dict.meta.title,
      template: `%s | ${siteConfig.brand.name}`,
    },
    description: dict.meta.description,
    openGraph: {
      title: dict.meta.title,
      description: dict.meta.description,
      url: appUrl,
      siteName: siteConfig.brand.name,
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title: dict.meta.title,
      description: dict.meta.description,
      creator: siteConfig.brand.twitterHandle,
    },
  };
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const cookieStore = await cookies();
  const initialLocale = normalizeLocale(cookieStore.get(LOCALE_COOKIE)?.value);
  const appUrl = getAppUrl();

  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: siteConfig.brand.name,
      url: appUrl,
    },
    {
      "@context": "https://schema.org",
      "@type": "SoftwareApplication",
      name: siteConfig.brand.name,
      applicationCategory: "DeveloperApplication",
      operatingSystem: "Web",
      url: appUrl,
      offers: {
        "@type": "Offer",
        price: siteConfig.billing.enabled ? String(siteConfig.skus.monthly.priceCents / 100) : "0",
        priceCurrency: "USD",
      },
    },
  ];

  return (
    <html lang={initialLocale === "zh" ? "zh-CN" : "en"} suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
        <script suppressHydrationWarning dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="min-h-dvh flex flex-col overflow-x-hidden bg-[var(--bg-canvas)] text-[var(--text-primary)]">
        <script
          type="application/ld+json"
          suppressHydrationWarning
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <AppProviders initialLocale={initialLocale}>
          <Navbar />
          <main className="flex-1 min-w-0">{children}</main>
          <Footer />
        </AppProviders>
        <AnalyticsScripts />
      </body>
    </html>
  );
}
