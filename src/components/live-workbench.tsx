"use client";

import { Check, Copy, CornerDownLeft, Download, Sparkles, Square } from "lucide-react";
import Link from "next/link";
import type React from "react";
import { useEffect, useRef, useState } from "react";
import { MarkdownView } from "@/components/markdown-view";
import { siteConfig } from "@/config/site";
import { openAuthModal } from "@/lib/auth/events";
import { useAuth } from "@/lib/auth/provider";
import { useI18n } from "@/lib/i18n/provider";
import { trackEvent } from "@/lib/monitoring/analytics";
import { cn } from "@/lib/utils";

export interface GenerationRecord {
  id: string;
  presetId: string;
  prompt: string;
  output: string;
  provider: string;
  createdAt: string;
}

export function LiveWorkbench({
  compact = false,
  onGenerated,
}: {
  compact?: boolean;
  onGenerated?: (record: GenerationRecord) => void;
}) {
  const { dict, locale } = useI18n();
  const { user, refreshCredits } = useAuth();
  const [presetId, setPresetId] = useState<string>(siteConfig.presets[0].id);
  const [prompt, setPrompt] = useState<string>(siteConfig.presets[0].samplePrompt[locale]);
  const [output, setOutput] = useState<string>("");
  const [streaming, setStreaming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [needsUpgrade, setNeedsUpgrade] = useState(false);
  const [providerLabel, setProviderLabel] = useState<string>("demo");
  const [guestRemaining, setGuestRemaining] = useState<number>(siteConfig.quotas.guestDailyLimit);
  const [copied, setCopied] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  const activePreset = siteConfig.presets.find((p) => p.id === presetId) ?? siteConfig.presets[0];

  useEffect(() => {
    setPrompt((current) => {
      if (current === activePreset.samplePrompt.en || current === activePreset.samplePrompt.zh) {
        return activePreset.samplePrompt[locale];
      }
      return current;
    });
  }, [locale, activePreset]);

  const handleSelectPreset = (nextId: string) => {
    setPresetId(nextId);
    const next = siteConfig.presets.find((p) => p.id === nextId);
    if (next) {
      setPrompt(next.samplePrompt[locale]);
    }
    setError(null);
  };

  const handleCopy = async () => {
    if (!output) return;
    try {
      await navigator.clipboard.writeText(output);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleExportMarkdown = () => {
    if (!output) return;
    const blob = new Blob([output], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${activePreset.id}-output.md`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleStop = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setStreaming(false);
  };

  const handleRun = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (streaming || !prompt.trim()) return;

    const controller = new AbortController();
    abortRef.current = controller;
    setStreaming(true);
    setError(null);
    setNeedsUpgrade(false);
    setOutput("");

    try {
      const response = await fetch("/api/ai/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          presetId: activePreset.id,
          prompt: prompt.trim(),
          demoSession: Boolean(user?.isDemo),
        }),
      });

      if (response.status === 401) {
        const data = await response.json().catch(() => ({}));
        setGuestRemaining(0);
        setError(data.error || dict.auth.authRequiredNotice);
        openAuthModal(data.error || dict.auth.authRequiredNotice);
        setStreaming(false);
        return;
      }

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        if (response.status === 402) {
          setNeedsUpgrade(true);
          trackEvent("paywall_402", { preset: activePreset.id });
        }
        setError(data.error || "Generation failed.");
        setStreaming(false);
        return;
      }

      const provider = response.headers.get("X-AI-Provider") || "demo";
      const remainingHeader = response.headers.get("X-Guest-Remaining");
      setProviderLabel(provider);
      if (remainingHeader !== null) {
        setGuestRemaining(Number(remainingHeader));
      }

      const reader = response.body?.getReader();
      if (!reader) {
        setStreaming(false);
        return;
      }

      const decoder = new TextDecoder();
      let accumulated = "";
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        const chunk = decoder.decode(value, { stream: true });
        accumulated += chunk;
        setOutput(accumulated);
      }

      trackEvent("ai_generate", { preset: activePreset.id, provider });

      onGenerated?.({
        id: `gen-${Date.now()}`,
        presetId: activePreset.id,
        prompt: prompt.trim(),
        output: accumulated,
        provider,
        createdAt: new Date().toISOString(),
      });

      if (user) {
        void refreshCredits();
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        // User stopped stream intentionally
      } else {
        setError("Network error while streaming response.");
      }
    } finally {
      abortRef.current = null;
      setStreaming(false);
    }
  };

  return (
    <div className="w-full overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] shadow-sm">
      <div className="flex flex-col gap-3 border-b border-[var(--border-hairline)] px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div
          role="tablist"
          aria-label={dict.studio.presetsHeading}
          className="inline-flex w-full sm:w-auto overflow-x-auto rounded-xl bg-[var(--bg-subtle)] p-1"
        >
          {siteConfig.presets.map((preset) => {
            const selected = preset.id === activePreset.id;
            return (
              <button
                key={preset.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => handleSelectPreset(preset.id)}
                className={cn(
                  "rounded-lg px-3 py-1.5 text-sm font-medium whitespace-nowrap shrink-0 transition-[background-color,color] duration-150",
                  selected
                    ? "bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]",
                )}
              >
                {preset.name[locale]}
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between gap-4 text-sm text-[var(--text-secondary)] sm:justify-end">
          <span className="tabular-nums whitespace-nowrap shrink-0">
            {activePreset.creditCost}{" "}
            {activePreset.creditCost === 1 ? dict.hero.creditsCost : dict.hero.creditsCostPlural}
          </span>
          {user ? (
            <span className="tabular-nums font-medium text-[var(--text-primary)] whitespace-nowrap shrink-0">
              {user.credits} {dict.studio.balanceLabel}
            </span>
          ) : (
            <span className="tabular-nums whitespace-nowrap shrink-0">
              {dict.hero.guestRemaining}: {guestRemaining}
            </span>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 divide-y divide-[var(--border-hairline)] lg:grid-cols-12 lg:divide-x lg:divide-y-0">
        <form
          onSubmit={handleRun}
          className="flex flex-col justify-between gap-4 p-4 sm:p-6 lg:col-span-5"
        >
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="workbench-prompt"
                className="text-sm font-semibold text-[var(--text-primary)]"
              >
                {dict.studio.promptLabel}
              </label>
              <button
                type="button"
                onClick={() => setPrompt(activePreset.samplePrompt[locale])}
                className="text-sm font-medium text-[var(--accent)] hover:underline whitespace-nowrap shrink-0"
              >
                {dict.hero.useSample}
              </button>
            </div>
            <p className="text-sm text-[var(--text-secondary)]">
              {activePreset.description[locale]}
            </p>
            <textarea
              id="workbench-prompt"
              rows={compact ? 5 : 7}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              onKeyDown={(e) => {
                if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
                  e.preventDefault();
                  void handleRun();
                }
              }}
              placeholder={activePreset.placeholder[locale]}
              className="w-full resize-none rounded-xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] p-3.5 text-sm leading-relaxed text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:border-[var(--accent)] focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-between gap-3">
            <span className="text-xs text-[var(--text-secondary)] truncate">
              {providerLabel === "demo"
                ? dict.hero.workbenchDemoNote
                : `${dict.hero.workbenchLiveNote} (${providerLabel})`}
            </span>
            {streaming ? (
              <button
                type="button"
                onClick={handleStop}
                className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-4 text-sm font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] whitespace-nowrap shrink-0 transition-colors duration-150"
              >
                <Square className="h-3.5 w-3.5 fill-current" />
                <span>{locale === "zh" ? "停止" : "Stop"}</span>
              </button>
            ) : (
              <button
                type="submit"
                disabled={!prompt.trim()}
                className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-[var(--cta-bg)] px-4 text-sm font-semibold text-[var(--cta-text)] hover:bg-[var(--cta-hover)] disabled:opacity-50 whitespace-nowrap shrink-0 transition-colors duration-150"
              >
                <Sparkles className="h-4 w-4" />
                <span>{dict.hero.runPrompt}</span>
                <CornerDownLeft className="h-3.5 w-3.5 opacity-75" />
              </button>
            )}
          </div>
        </form>

        <div className="flex flex-col bg-[var(--bg-canvas)]/60 p-4 sm:p-6 lg:col-span-7">
          <div className="flex items-center justify-between gap-2 pb-3">
            <span className="text-sm font-semibold text-[var(--text-primary)]">
              {dict.studio.outputLabel}
            </span>
            {output && (
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={handleExportMarkdown}
                  aria-label="Download Markdown"
                  title="Download .md"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] transition-colors duration-150"
                >
                  <Download className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={handleCopy}
                  aria-label={copied ? dict.hero.copied : dict.hero.copyOutput}
                  title={copied ? dict.hero.copied : dict.hero.copyOutput}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] transition-colors duration-150"
                >
                  {copied ? (
                    <Check className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                  ) : (
                    <Copy className="h-4 w-4" />
                  )}
                </button>
              </div>
            )}
          </div>

          <div className="min-h-[240px] flex-1 overflow-x-auto rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 sm:p-5">
            {error ? (
              <div className="space-y-3">
                <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
                {needsUpgrade && siteConfig.billing.enabled ? (
                  <Link
                    href="/pricing"
                    className="inline-flex h-9 items-center rounded-lg bg-[var(--cta-bg)] px-3.5 text-sm font-semibold text-[var(--cta-text)] hover:bg-[var(--cta-hover)]"
                  >
                    {locale === "zh" ? "升级 Pro 或充值积分 →" : "Upgrade or Buy Credits →"}
                  </Link>
                ) : (
                  !user && (
                    <button
                      type="button"
                      onClick={() => openAuthModal()}
                      className="inline-flex h-9 items-center rounded-lg bg-[var(--cta-bg)] px-3.5 text-sm font-semibold text-[var(--cta-text)] hover:bg-[var(--cta-hover)]"
                    >
                      {dict.hero.signInToContinue}
                    </button>
                  )
                )}
              </div>
            ) : output ? (
              <MarkdownView content={output} streaming={streaming} />
            ) : (
              <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                {dict.hero.outputPlaceholder}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
