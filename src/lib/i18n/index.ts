import { siteConfig } from "../../config/site.ts";
import { type Dictionary, en } from "./en";
import { zh } from "./zh";

export type { Dictionary };
export type Locale = "en" | "zh";

export const LOCALE_COOKIE = `${siteConfig.brand.slug}_locale`;

export const dictionaries: Record<Locale, Dictionary> = { en, zh };

export function normalizeLocale(input?: string | null): Locale {
  if (!siteConfig.i18n.enabled) {
    return siteConfig.i18n.defaultLocale;
  }
  if (!input) return siteConfig.i18n.defaultLocale;
  return input.toLowerCase().startsWith("zh") ? "zh" : "en";
}

export function getDictionary(locale: Locale): Dictionary {
  return dictionaries[locale] ?? en;
}
