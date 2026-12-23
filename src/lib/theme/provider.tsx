"use client";

import type React from "react";
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { siteConfig, type ThemePreset } from "@/config/site";

export type ThemeMode = "light" | "dark";

export const THEME_PRESETS: Array<{
  id: ThemePreset;
  label: { en: string; zh: string };
  swatch: string;
}> = [
  { id: "obsidian", label: { en: "Obsidian", zh: "黑曜石" }, swatch: "#18181b" },
  { id: "claude", label: { en: "Warm Paper", zh: "暖纸陶土" }, swatch: "#d97757" },
  { id: "linear", label: { en: "Glacial Indigo", zh: "冰川靛蓝" }, swatch: "#6366f1" },
  { id: "emerald", label: { en: "Emerald", zh: "翡翠极客" }, swatch: "#10b981" },
];

const THEME_STORAGE_KEY = `${siteConfig.brand.slug}_theme`;
const PRESET_STORAGE_KEY = `${siteConfig.brand.slug}_theme_preset`;

const DEFAULT_THEME_FALLBACK =
  siteConfig.theme.defaultMode === "system"
    ? "(window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light')"
    : `'${siteConfig.theme.defaultMode}'`;

const DEFAULT_PRESET = siteConfig.theme.preset;

export const THEME_INIT_SCRIPT = `(function(){try{var k='${THEME_STORAGE_KEY}';var pk='${PRESET_STORAGE_KEY}';var s=localStorage.getItem(k);var m=s==='dark'||s==='light'?s:${DEFAULT_THEME_FALLBACK};var p=localStorage.getItem(pk)||'${DEFAULT_PRESET}';var valid=['obsidian','claude','linear','emerald'];if(valid.indexOf(p)===-1){p='${DEFAULT_PRESET}';}var r=document.documentElement;if(m==='dark'){r.classList.add('dark');}else{r.classList.remove('dark');}r.style.colorScheme=m;r.setAttribute('data-theme-preset',p);}catch(e){}})();`;

interface ThemeContextValue {
  theme: ThemeMode;
  preset: ThemePreset;
  setTheme: (next: ThemeMode) => void;
  setPreset: (next: ThemePreset) => void;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<ThemeMode>("dark");
  const [preset, setPresetState] = useState<ThemePreset>(DEFAULT_PRESET);

  useEffect(() => {
    const root = document.documentElement;
    setThemeState(root.classList.contains("dark") ? "dark" : "light");
    const attr = root.getAttribute("data-theme-preset") as ThemePreset | null;
    if (attr && THEME_PRESETS.some((p) => p.id === attr)) {
      setPresetState(attr);
    }
  }, []);

  const setTheme = useCallback((next: ThemeMode) => {
    setThemeState(next);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // ignore storage failures in private browsing
    }
    const root = document.documentElement;
    if (next === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
    root.style.colorScheme = next;
  }, []);

  const setPreset = useCallback((next: ThemePreset) => {
    setPresetState(next);
    try {
      localStorage.setItem(PRESET_STORAGE_KEY, next);
    } catch {
      // ignore storage failures
    }
    document.documentElement.setAttribute("data-theme-preset", next);
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme(theme === "dark" ? "light" : "dark");
  }, [theme, setTheme]);

  return (
    <ThemeContext.Provider value={{ theme, preset, setTheme, setPreset, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error("useTheme must be used within ThemeProvider");
  }
  return ctx;
}
