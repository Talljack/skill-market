import { siteConfig } from "../../config/site.ts";

export const COOKIE_CONSENT_KEY = `${siteConfig.brand.slug}_cookie_consent`;
export const COOKIE_CONSENT_EVENT = `${siteConfig.brand.slug}:cookie-consent`;

export type AnalyticsProps = Record<string, string | number | boolean | undefined>;

interface AnalyticsWindow extends Window {
  gtag?: (
    command: "event",
    eventName: string,
    params?: Record<string, string | number | boolean>,
  ) => void;
  plausible?: (
    eventName: string,
    options?: { props?: Record<string, string | number | boolean> },
  ) => void;
  umami?: {
    track?: (eventName: string, data?: Record<string, string | number | boolean>) => void;
  };
}

/**
 * Returns true if at least one optional third-party analytics provider is configured.
 */
export function hasConfiguredAnalytics(): boolean {
  const m = siteConfig.monitoring;
  return Boolean(
    m.plausibleDomain?.trim() ||
      m.gaMeasurementId?.trim() ||
      m.umamiWebsiteId?.trim() ||
      m.clarityProjectId?.trim(),
  );
}

/**
 * Lightweight, zero-dependency funnel event tracker.
 * Completely no-op by default until `siteConfig.monitoring.enableFunnelEvents` is set to `true`
 * and user cookie consent is granted (when `cookieConsent` is enabled).
 */
export function trackEvent(event: string, props?: AnalyticsProps): void {
  if (typeof window === "undefined") return;
  if (!siteConfig.monitoring.enableFunnelEvents) return;

  try {
    if (
      siteConfig.features.cookieConsent &&
      localStorage.getItem(COOKIE_CONSENT_KEY) !== "accepted"
    ) {
      return;
    }

    const cleanProps = props
      ? (Object.fromEntries(
          Object.entries(props).filter(([, value]) => value !== undefined),
        ) as Record<string, string | number | boolean>)
      : undefined;

    const w = window as AnalyticsWindow;
    w.gtag?.("event", event, cleanProps);
    w.plausible?.(event, cleanProps ? { props: cleanProps } : undefined);
    w.umami?.track?.(event, cleanProps);
  } catch {
    // Analytics must never interrupt user flows
  }
}
