"use client";

import Script from "next/script";
import { useEffect, useState } from "react";
import { siteConfig } from "@/config/site";
import {
  COOKIE_CONSENT_EVENT,
  COOKIE_CONSENT_KEY,
  hasConfiguredAnalytics,
} from "@/lib/monitoring/analytics";

const SAFE_ID_REGEX = /^[A-Za-z0-9_-]+$/;

/**
 * Consent-gated, config-driven analytics loader (GA4, Plausible, Umami, Microsoft Clarity).
 * Renders zero scripts unless env vars are configured AND consent is granted (or cookieConsent is disabled).
 */
export function AnalyticsScripts() {
  const plausible = siteConfig.monitoring.plausibleDomain?.trim();
  const rawGaId = siteConfig.monitoring.gaMeasurementId?.trim() || "";
  const gaId = SAFE_ID_REGEX.test(rawGaId) ? rawGaId : "";
  const umamiId = siteConfig.monitoring.umamiWebsiteId?.trim();
  const umamiSrc =
    siteConfig.monitoring.umamiScriptUrl?.trim() || "https://cloud.umami.is/script.js";
  const rawClarityId = siteConfig.monitoring.clarityProjectId?.trim() || "";
  const clarityId = SAFE_ID_REGEX.test(rawClarityId) ? rawClarityId : "";

  const enabled = hasConfiguredAnalytics();
  const [consented, setConsented] = useState(false);

  useEffect(() => {
    if (!enabled) return;
    if (!siteConfig.features.cookieConsent) {
      setConsented(true);
      return;
    }

    const sync = () => {
      try {
        setConsented(localStorage.getItem(COOKIE_CONSENT_KEY) === "accepted");
      } catch {
        setConsented(false);
      }
    };

    sync();
    window.addEventListener(COOKIE_CONSENT_EVENT, sync);
    return () => window.removeEventListener(COOKIE_CONSENT_EVENT, sync);
  }, [enabled]);

  if (!enabled || !consented) return null;

  return (
    <>
      {plausible && (
        <Script
          defer
          data-domain={plausible}
          src="https://plausible.io/js/script.js"
          strategy="afterInteractive"
        />
      )}
      {gaId && (
        <>
          <Script
            src={`https://www.googletagmanager.com/gtag/js?id=${gaId}`}
            strategy="afterInteractive"
          />
          <Script id="ga-init" strategy="afterInteractive">
            {`window.dataLayer = window.dataLayer || []; function gtag(){dataLayer.push(arguments);} gtag('js', new Date()); gtag('config', '${gaId}');`}
          </Script>
        </>
      )}
      {umamiId && (
        <Script defer data-website-id={umamiId} src={umamiSrc} strategy="afterInteractive" />
      )}
      {clarityId && (
        <Script id="clarity-init" strategy="afterInteractive">
          {`(function(c,l,a,r,i,t,y){c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);})(window, document, "clarity", "script", "${clarityId}");`}
        </Script>
      )}
    </>
  );
}
