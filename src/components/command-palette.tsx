"use client";

import { ArrowRight, Globe, Moon, Search, Sparkles, Sun, X } from "lucide-react";
import { useRouter } from "next/navigation";
import type React from "react";
import { useEffect, useMemo, useRef, useState } from "react";
import { siteConfig } from "@/config/site";
import { OPEN_COMMAND_EVENT } from "@/lib/auth/events";
import { useI18n } from "@/lib/i18n/provider";
import { useTheme } from "@/lib/theme/provider";
import { cn } from "@/lib/utils";

export default function CommandPalette() {
  const router = useRouter();
  const { dict, locale, toggleLocale } = useI18n();
  const isZh = locale === "zh";
  const { theme, toggleTheme } = useTheme();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      inputRef.current?.focus();
    }
  }, [open]);

  useEffect(() => {
    const onOpen = () => {
      setQuery("");
      setActiveIndex(0);
      setOpen(true);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((v) => !v);
      } else if (e.key === "Escape") {
        setOpen(false);
      }
    };
    window.addEventListener(OPEN_COMMAND_EVENT, onOpen);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener(OPEN_COMMAND_EVENT, onOpen);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  const items = useMemo(
    () => [
      {
        id: "skills",
        group: dict.command.groupPages,
        label: isZh ? "浏览全部 Skills" : "Browse All Skills",
        icon: ArrowRight,
        run: () => router.push("/skills"),
      },
      {
        id: "publish",
        group: dict.command.groupPages,
        label: isZh ? "提交 / 发布新 Skill" : "Submit / Publish Skill",
        icon: ArrowRight,
        run: () => router.push("/publish"),
      },
      ...(siteConfig.features.aiStudio
        ? [
            {
              id: "studio",
              group: dict.command.groupPages,
              label: dict.command.openStudio,
              icon: Sparkles,
              run: () => router.push("/app"),
            },
          ]
        : []),
      ...(siteConfig.features.agentSearch
        ? [
            {
              id: "agent-search",
              group: dict.command.groupPages,
              label:
                query.trim().length > 1
                  ? isZh
                    ? `Agent 搜索：「${query.trim()}」`
                    : `Agent Search: "${query.trim()}"`
                  : isZh
                    ? "打开 Agent 联网搜索"
                    : "Open Agent Search",
              icon: Search,
              run: () =>
                router.push(
                  query.trim().length > 1
                    ? `/search?q=${encodeURIComponent(query.trim())}`
                    : "/search",
                ),
            },
          ]
        : []),
      ...(siteConfig.auth.enabled
        ? [
            {
              id: "dashboard",
              group: dict.command.groupPages,
              label: dict.command.openDashboard,
              icon: ArrowRight,
              run: () => router.push("/dashboard"),
            },
          ]
        : []),
      ...(siteConfig.billing.enabled
        ? [
            {
              id: "pricing",
              group: dict.command.groupPages,
              label: dict.command.openPricing,
              icon: ArrowRight,
              run: () => router.push("/pricing"),
            },
          ]
        : []),
      ...(siteConfig.theme.allowToggle
        ? [
            {
              id: "theme",
              group: dict.command.groupActions,
              label: dict.command.switchTheme,
              icon: theme === "dark" ? Sun : Moon,
              run: () => toggleTheme(),
            },
          ]
        : []),
      ...(siteConfig.i18n.enabled
        ? [
            {
              id: "lang",
              group: dict.command.groupActions,
              label: dict.command.switchLang,
              icon: Globe,
              run: () => toggleLocale(),
            },
          ]
        : []),
    ],
    [dict, isZh, query, router, theme, toggleTheme, toggleLocale],
  );

  const filtered = items.filter((item) => {
    if (item.id === "agent-search" && query.trim().length > 1) return true;
    return item.label.toLowerCase().includes(query.trim().toLowerCase());
  });

  useEffect(() => {
    setActiveIndex(0);
  }, [query, open]);

  if (!open) return null;

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (filtered.length === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % filtered.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((prev) => (prev - 1 + filtered.length) % filtered.length);
    } else if (e.key === "Enter") {
      e.preventDefault();
      const chosen = filtered[activeIndex] ?? filtered[0];
      if (chosen) {
        chosen.run();
        setOpen(false);
      }
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Command palette"
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 px-3 pt-20 sm:px-4 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) setOpen(false);
      }}
    >
      <div className="w-full max-w-lg max-h-[80vh] overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] shadow-2xl">
        <div className="flex items-center gap-3 border-b border-[var(--border-hairline)] px-4 py-3">
          <Search className="h-4 w-4 text-[var(--text-secondary)] shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleInputKeyDown}
            placeholder={dict.command.placeholder}
            className="h-8 w-full bg-transparent text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label={dict.auth.close}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-72 overflow-y-auto p-2">
          {filtered.length === 0 ? (
            <p className="px-3 py-6 text-center text-sm text-[var(--text-secondary)]">
              {dict.command.noResults}
            </p>
          ) : (
            <ul className="space-y-1">
              {filtered.map((item, idx) => {
                const Icon = item.icon;
                const active = idx === activeIndex;
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() => {
                        item.run();
                        setOpen(false);
                      }}
                      className={cn(
                        "flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-sm font-medium text-[var(--text-primary)] transition-colors duration-150",
                        active ? "bg-[var(--bg-subtle)]" : "hover:bg-[var(--bg-subtle)]",
                      )}
                    >
                      <span className="flex items-center gap-2.5">
                        <Icon className="h-4 w-4 text-[var(--accent)]" />
                        <span>{item.label}</span>
                      </span>
                      <span className="text-xs text-[var(--text-secondary)]">{item.group}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
