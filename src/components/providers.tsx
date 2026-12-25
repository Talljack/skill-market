"use client";

import dynamic from "next/dynamic";
import type React from "react";
import { siteConfig } from "@/config/site";
import { AuthProvider } from "@/lib/auth/provider";
import type { Locale } from "@/lib/i18n";
import { I18nProvider } from "@/lib/i18n/provider";
import { ThemeProvider } from "@/lib/theme/provider";

const AuthModal = dynamic(() => import("./auth-modal"), { ssr: false });
const CommandPalette = dynamic(() => import("./command-palette"), { ssr: false });
const FloatingAgentChat = dynamic(() => import("./floating-agent-chat"), { ssr: false });
const CookieBanner = dynamic(() => import("./cookie-banner"), { ssr: false });

export function AppProviders({
  initialLocale,
  children,
}: {
  initialLocale: Locale;
  children: React.ReactNode;
}) {
  return (
    <ThemeProvider>
      <I18nProvider initialLocale={initialLocale}>
        <AuthProvider>
          {children}
          <CommandPalette />
          {siteConfig.auth.enabled && <AuthModal />}
          {siteConfig.features.floatingAgentChat && <FloatingAgentChat />}
          {siteConfig.features.cookieConsent && <CookieBanner />}
        </AuthProvider>
      </I18nProvider>
    </ThemeProvider>
  );
}
