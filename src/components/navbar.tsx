"use client";

import { Check, Globe, Menu, Moon, Palette, Search, Sun, User, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { BrandMark } from "@/components/brand-mark";
import { siteConfig } from "@/config/site";
import { openAuthModal, openCommandPalette } from "@/lib/auth/events";
import { useAuth } from "@/lib/auth/provider";
import { useI18n } from "@/lib/i18n/provider";
import { THEME_PRESETS, useTheme } from "@/lib/theme/provider";
import { cn } from "@/lib/utils";

export function Navbar() {
  const pathname = usePathname();
  const { dict, locale, toggleLocale } = useI18n();
  const { theme, preset, setPreset, toggleTheme } = useTheme();
  const { user } = useAuth();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const paletteRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onPointerDown = (e: MouseEvent) => {
      if (paletteRef.current && !paletteRef.current.contains(e.target as Node)) {
        setPaletteOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setPaletteOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  const navItems = [
    { href: "/skills", label: locale === "zh" ? "Skill 市场" : "Skills" },
    { href: "/mcps", label: locale === "zh" ? "MCP 目录" : "MCPs" },
    { href: "/publish", label: locale === "zh" ? "发布 Skill" : "Publish" },
    ...(siteConfig.features.aiStudio ? [{ href: "/app", label: dict.nav.studio }] : []),
    ...(siteConfig.features.agentSearch
      ? [{ href: "/search", label: locale === "zh" ? "Agent 搜索" : "Search" }]
      : []),
    { href: "/#faq", label: dict.nav.faq },
  ];

  return (
    <header
      className={cn(
        "sticky top-0 z-40 w-full transition-[background-color,border-color,backdrop-filter] duration-200",
        scrolled
          ? "bg-[var(--bg-canvas)]/90 backdrop-blur-md border-b border-[var(--border-hairline)]"
          : "bg-transparent border-b border-transparent",
      )}
    >
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <div className="flex items-center gap-8 min-w-0">
          <Link
            href="/"
            className="flex items-center gap-2.5 text-lg font-extrabold tracking-tight text-[var(--text-primary)] whitespace-nowrap shrink-0"
          >
            <BrandMark />
            <span>{siteConfig.brand.name}</span>
          </Link>

          <nav aria-label="Primary" className="hidden md:flex items-center gap-6">
            {navItems.map((item) => {
              const active =
                item.href === "/skills"
                  ? pathname === "/skills" || pathname.startsWith("/skills/")
                  : pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "text-sm font-medium whitespace-nowrap shrink-0 transition-colors duration-150",
                    active
                      ? "text-[var(--text-primary)] font-semibold"
                      : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]",
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={() => openCommandPalette()}
            aria-label={dict.nav.searchHint}
            title={`${dict.nav.searchHint} (⌘K)`}
            className="inline-flex h-9 w-9 sm:w-auto sm:px-3 items-center justify-center gap-2 rounded-xl border border-transparent sm:border-[var(--border-hairline)] sm:bg-[var(--bg-surface)]/80 text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] transition-colors duration-150"
          >
            <Search className="h-4 w-4 shrink-0" />
            <span className="hidden sm:inline text-xs font-medium">
              {locale === "zh" ? "搜索 Skills…" : "Search skills..."}
            </span>
            <kbd className="hidden lg:inline-flex items-center rounded border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-secondary)]">
              ⌘K
            </kbd>
          </button>

          {siteConfig.i18n.enabled && (
            <button
              type="button"
              onClick={toggleLocale}
              aria-label={dict.nav.toggleLang}
              title={locale === "en" ? "切换到中文" : "Switch to English"}
              className="inline-flex h-9 items-center justify-center gap-1 rounded-lg px-2 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] whitespace-nowrap shrink-0 transition-colors duration-150"
            >
              <Globe className="h-4 w-4" />
              <span className="hidden sm:inline">{locale === "en" ? "中文" : "EN"}</span>
            </button>
          )}

          {siteConfig.theme.allowPresetSwitcher && (
            <div ref={paletteRef} className="relative">
              <button
                type="button"
                onClick={() => setPaletteOpen((v) => !v)}
                aria-label={locale === "zh" ? "切换主题配色" : "Switch theme preset"}
                aria-expanded={paletteOpen}
                title={locale === "zh" ? "切换主题配色" : "Switch theme preset"}
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] transition-colors duration-150"
              >
                <Palette className="h-4 w-4" />
              </button>

              {paletteOpen && (
                <div className="absolute right-0 mt-2 w-44 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-1.5 shadow-2xl">
                  {THEME_PRESETS.map((item) => {
                    const active = item.id === preset;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setPreset(item.id);
                          setPaletteOpen(false);
                        }}
                        className={cn(
                          "flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-xs font-medium transition-colors duration-150",
                          active
                            ? "bg-[var(--bg-subtle)] text-[var(--text-primary)]"
                            : "text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]",
                        )}
                      >
                        <span className="flex items-center gap-2">
                          <span
                            className="h-3.5 w-3.5 rounded-full ring-1 ring-[var(--border-strong)] shrink-0"
                            style={{ backgroundColor: item.swatch }}
                          />
                          <span>{item.label[locale]}</span>
                        </span>
                        {active && <Check className="h-3.5 w-3.5 text-[var(--accent)]" />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {siteConfig.theme.allowToggle && (
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={dict.nav.toggleTheme}
              title={dict.nav.toggleTheme}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] transition-colors duration-150"
            >
              {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          )}

          {siteConfig.auth.enabled &&
            (user ? (
              <Link
                href="/dashboard"
                className="hidden md:inline-flex h-9 items-center gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 text-sm font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)] whitespace-nowrap shrink-0 transition-colors duration-150"
              >
                <User className="h-4 w-4 text-[var(--accent)]" />
                <span className="tabular-nums">{user.credits}</span>
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => openAuthModal()}
                className="hidden md:inline-flex h-9 items-center justify-center rounded-lg bg-[var(--cta-bg)] px-4 text-sm font-semibold text-[var(--cta-text)] hover:bg-[var(--cta-hover)] whitespace-nowrap shrink-0 transition-colors duration-150"
              >
                {dict.nav.startFree}
              </button>
            ))}

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label={mobileOpen ? dict.nav.closeMenu : dict.nav.openMenu}
            aria-expanded={mobileOpen}
            className="inline-flex md:hidden h-9 w-9 items-center justify-center rounded-lg text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] transition-colors duration-150"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-b border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-4">
          <nav className="flex flex-col gap-1">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="flex h-11 items-center rounded-lg px-3 text-base font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
              >
                {item.label}
              </Link>
            ))}
            {siteConfig.auth.enabled && (
              <>
                <div className="my-2 border-t border-[var(--border-hairline)]" />
                {user ? (
                  <Link
                    href="/dashboard"
                    onClick={() => setMobileOpen(false)}
                    className="flex h-11 items-center justify-between rounded-lg bg-[var(--bg-subtle)] px-3 text-base font-medium text-[var(--text-primary)]"
                  >
                    <span>{dict.nav.dashboard}</span>
                    <span className="tabular-nums text-sm text-[var(--accent)]">
                      {user.credits} {dict.studio.balanceLabel}
                    </span>
                  </Link>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setMobileOpen(false);
                      openAuthModal();
                    }}
                    className="flex h-11 w-full items-center justify-center rounded-lg bg-[var(--cta-bg)] px-4 text-base font-semibold text-[var(--cta-text)] hover:bg-[var(--cta-hover)]"
                  >
                    {dict.nav.startFree}
                  </button>
                )}
              </>
            )}
          </nav>
        </div>
      )}
    </header>
  );
}
