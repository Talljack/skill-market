"use client";

import { Trash2 } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { type GenerationRecord, LiveWorkbench } from "@/components/live-workbench";
import { siteConfig } from "@/config/site";
import { openAuthModal } from "@/lib/auth/events";
import { useAuth } from "@/lib/auth/provider";
import { useI18n } from "@/lib/i18n/provider";
import { formatDateTime } from "@/lib/utils";

const HISTORY_STORAGE_KEY = `${siteConfig.brand.slug}_studio_history`;

export default function StudioPage() {
  const { dict, locale } = useI18n();
  const { user } = useAuth();
  const [history, setHistory] = useState<GenerationRecord[]>([]);

  useEffect(() => {
    let active = true;
    async function loadHistory() {
      if (user && !user.isDemo) {
        try {
          const res = await fetch("/api/generations", { cache: "no-store" });
          if (res.ok && active) {
            const data = await res.json();
            if (Array.isArray(data.generations)) {
              setHistory(data.generations);
              return;
            }
          }
        } catch {
          // fall back to local storage
        }
      }
      try {
        const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
        if (raw && active) {
          setHistory(JSON.parse(raw) as GenerationRecord[]);
        }
      } catch {
        // ignore storage errors
      }
    }
    void loadHistory();

    return () => {
      active = false;
    };
  }, [user]);

  const persistHistory = (next: GenerationRecord[]) => {
    setHistory(next);
    try {
      localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const deleteSingleItem = async (id: string) => {
    const next = history.filter((item) => item.id !== id);
    persistHistory(next);
    if (user && !user.isDemo) {
      await fetch(`/api/generations?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      }).catch(() => {});
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <div className="flex flex-col gap-4 pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl">
            {dict.studio.title}
          </h1>
          <p className="text-base text-[var(--text-secondary)]">{dict.studio.subtitle}</p>
        </div>

        <div className="flex items-center gap-3">
          {user ? (
            <Link
              href="/pricing"
              className="inline-flex h-10 items-center rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 text-sm font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] whitespace-nowrap shrink-0 transition-colors duration-150"
            >
              {dict.studio.upgradeCta}
            </Link>
          ) : (
            <button
              type="button"
              onClick={() => openAuthModal()}
              className="inline-flex h-10 items-center rounded-xl bg-[var(--cta-bg)] px-4 text-sm font-semibold text-[var(--cta-text)] hover:bg-[var(--cta-hover)] whitespace-nowrap shrink-0 transition-colors duration-150"
            >
              {dict.hero.signInToContinue}
            </button>
          )}
        </div>
      </div>

      <LiveWorkbench
        onGenerated={(record) => {
          persistHistory([record, ...history].slice(0, 12));
        }}
      />

      <section className="mt-10">
        <div className="flex items-center justify-between gap-4 pb-4">
          <h2 className="text-lg font-bold text-[var(--text-primary)]">
            {dict.studio.historyHeading}
          </h2>
          {history.length > 0 && (
            <button
              type="button"
              onClick={() => persistHistory([])}
              aria-label={dict.studio.clearHistory}
              title={dict.studio.clearHistory}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          )}
        </div>

        {history.length === 0 ? (
          <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-5 py-8 text-sm text-[var(--text-secondary)]">
            {dict.studio.noHistory}
          </div>
        ) : (
          <div className="divide-y divide-[var(--border-hairline)] overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
            {history.map((item) => (
              <div key={item.id} className="space-y-2 p-5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-secondary)]">
                  <span className="font-mono">{item.presetId}</span>
                  <div className="flex items-center gap-2">
                    <span>
                      {item.provider} · {formatDateTime(item.createdAt, locale)}
                    </span>
                    <button
                      type="button"
                      onClick={() => void deleteSingleItem(item.id)}
                      aria-label={locale === "zh" ? "删除此条记录" : "Delete run"}
                      title={locale === "zh" ? "删除此条记录" : "Delete run"}
                      className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-red-500 transition-colors duration-150"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
                <p className="text-sm font-medium text-[var(--text-primary)]">{item.prompt}</p>
                <pre className="max-h-48 overflow-auto rounded-xl bg-[var(--bg-canvas)] p-3.5 font-mono text-xs leading-relaxed text-[var(--text-secondary)] whitespace-pre-wrap break-words">
                  {item.output}
                </pre>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
