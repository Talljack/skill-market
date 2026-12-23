"use client";

import {
  ArrowUpRight,
  Check,
  CheckCircle2,
  Copy,
  CornerDownLeft,
  Globe,
  Loader2,
  Search,
  Sparkles,
  Square,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { MarkdownView } from "@/components/markdown-view";
import { siteConfig } from "@/config/site";
import type { AgentSearchEvent, SearchSource } from "@/lib/ai/agent-search";
import { openAuthModal } from "@/lib/auth/events";
import { useAuth } from "@/lib/auth/provider";
import { useI18n } from "@/lib/i18n/provider";

interface StepItem {
  step: "plan" | "search" | "synthesize";
  label: string;
  subQueries?: string[];
}

export function AgentSearchPanel({
  initialQuery = "",
  autoRun = false,
}: {
  initialQuery?: string;
  autoRun?: boolean;
}) {
  const { locale, dict } = useI18n();
  const isZh = locale === "zh";
  const { user, refreshCredits } = useAuth();

  const [query, setQuery] = useState(
    initialQuery || siteConfig.agentSearch.sampleQueries[locale][0],
  );
  const [running, setRunning] = useState(false);
  const [steps, setSteps] = useState<StepItem[]>([]);
  const [sources, setSources] = useState<SearchSource[]>([]);
  const [sourceProvider, setSourceProvider] = useState<"tavily" | "demo">("demo");
  const [answer, setAnswer] = useState("");
  const [followups, setFollowups] = useState<string[]>([]);
  const [latencyMs, setLatencyMs] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [needsUpgrade, setNeedsUpgrade] = useState(false);
  const [copied, setCopied] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const hasAutoRun = useRef(false);

  useEffect(() => {
    if (!initialQuery) {
      setQuery((current) => {
        const samplesEn: readonly string[] = siteConfig.agentSearch.sampleQueries.en;
        const samplesZh: readonly string[] = siteConfig.agentSearch.sampleQueries.zh;
        if (samplesEn.includes(current) || samplesZh.includes(current)) {
          return siteConfig.agentSearch.sampleQueries[locale][0];
        }
        return current;
      });
    }
  }, [locale, initialQuery]);

  const runSearch = async (targetQuery?: string) => {
    const q = (targetQuery ?? query).trim();
    if (!q || running) return;
    if (targetQuery) setQuery(q);

    const controller = new AbortController();
    abortRef.current = controller;
    setRunning(true);
    setError(null);
    setNeedsUpgrade(false);
    setSteps([]);
    setSources([]);
    setAnswer("");
    setFollowups([]);
    setLatencyMs(null);

    try {
      const res = await fetch("/api/ai/agent-search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          query: q,
          demoSession: Boolean(user?.isDemo),
        }),
      });

      if (res.status === 401) {
        const data = await res.json().catch(() => ({}));
        setError(data.error || dict.auth.authRequiredNotice);
        openAuthModal(data.error || dict.auth.authRequiredNotice);
        setRunning(false);
        return;
      }

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        if (res.status === 402) setNeedsUpgrade(true);
        setError(data.error || "Agent search failed.");
        setRunning(false);
        return;
      }

      const reader = res.body?.getReader();
      if (!reader) {
        setRunning(false);
        return;
      }

      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";

        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed) continue;
          try {
            const evt = JSON.parse(trimmed) as AgentSearchEvent;
            if (evt.type === "step") {
              setSteps((prev) => [
                ...prev.filter((s) => s.step !== evt.step),
                { step: evt.step, label: evt.label, subQueries: evt.subQueries },
              ]);
            } else if (evt.type === "sources") {
              setSources(evt.sources);
              setSourceProvider(evt.provider);
            } else if (evt.type === "token") {
              setAnswer((prev) => prev + evt.content);
            } else if (evt.type === "followups") {
              setFollowups(evt.questions);
            } else if (evt.type === "done") {
              setLatencyMs(evt.latencyMs);
            }
          } catch {
            // skip malformed chunk
          }
        }
      }

      if (user) {
        void refreshCredits();
      }
    } catch (err) {
      if (!(err instanceof DOMException && err.name === "AbortError")) {
        setError("Network error while running Agent Search.");
      }
    } finally {
      abortRef.current = null;
      setRunning(false);
    }
  };

  useEffect(() => {
    if (autoRun && initialQuery && !hasAutoRun.current) {
      hasAutoRun.current = true;
      void runSearch(initialQuery);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoRun, initialQuery]);

  const handleStop = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setRunning(false);
  };

  const handleCopy = async () => {
    if (!answer) return;
    await navigator.clipboard.writeText(answer);
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  return (
    <div className="w-full overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
      {/* Search Input Bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void runSearch();
        }}
        className="border-b border-[var(--border-hairline)] p-4 sm:p-5"
      >
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-secondary)]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                isZh
                  ? "输入任何技术、竞品或架构问题，Agent 将自动拆解检索并附带引用……"
                  : "Ask any technical, market, or architecture question for cited Agent Search..."
              }
              className="h-11 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] pl-10 pr-4 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:border-[var(--text-primary)] focus:outline-none"
            />
          </div>

          {running ? (
            <button
              type="button"
              onClick={handleStop}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-5 text-sm font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] whitespace-nowrap shrink-0"
            >
              <Square className="h-3.5 w-3.5 fill-current" />
              <span>{isZh ? "停止" : "Stop"}</span>
            </button>
          ) : (
            <button
              type="submit"
              disabled={!query.trim()}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[var(--cta-bg)] px-5 text-sm font-semibold text-[var(--cta-text)] hover:bg-[var(--cta-hover)] disabled:opacity-50 whitespace-nowrap shrink-0 transition-colors duration-150"
            >
              <Sparkles className="h-4 w-4" />
              <span>{isZh ? "Agent 搜索" : "Agent Search"}</span>
              <CornerDownLeft className="h-3.5 w-3.5 opacity-70" />
            </button>
          )}
        </div>

        {/* Quick Sample Queries */}
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {siteConfig.agentSearch.sampleQueries[locale].map((sample) => (
            <button
              key={sample}
              type="button"
              onClick={() => void runSearch(sample)}
              className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2.5 py-1 text-xs text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] transition-colors duration-150 text-left"
            >
              {sample}
            </button>
          ))}
        </div>
      </form>

      {/* Agent Execution Stage */}
      <div className="p-4 sm:p-6 space-y-6">
        {error && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-600 dark:text-red-400">
            <span>{error}</span>
            {needsUpgrade && siteConfig.billing.enabled && (
              <Link
                href="/pricing"
                className="inline-flex h-8 items-center rounded-lg bg-[var(--cta-bg)] px-3 text-xs font-semibold text-[var(--cta-text)] hover:bg-[var(--cta-hover)] whitespace-nowrap"
              >
                {isZh ? "升级 / 充值积分 →" : "Upgrade / Buy Credits →"}
              </Link>
            )}
          </div>
        )}

        {/* Live Multi-Step Agent Reasoning Timeline */}
        {steps.length > 0 && (
          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-4">
            <div className="flex items-center justify-between text-xs text-[var(--text-secondary)] pb-2.5">
              <span className="font-semibold text-[var(--text-primary)]">
                {isZh ? "Agent 推理与检索链路" : "Agent Reasoning Trace"}
              </span>
              {latencyMs !== null && <span className="font-mono tabular-nums">{latencyMs}ms</span>}
            </div>
            <div className="space-y-2">
              {steps.map((s, idx) => {
                const isLastRunning = running && idx === steps.length - 1;
                return (
                  <div key={s.step} className="space-y-1.5">
                    <div className="flex items-center gap-2 text-xs sm:text-sm">
                      {isLastRunning ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin text-[var(--text-primary)] shrink-0" />
                      ) : (
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
                      )}
                      <span className="text-[var(--text-primary)]">{s.label}</span>
                    </div>
                    {s.subQueries && (
                      <div className="flex flex-wrap gap-1.5 pl-5">
                        {s.subQueries.map((sq) => (
                          <span
                            key={sq}
                            className="rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2 py-0.5 font-mono text-[11px] text-[var(--text-secondary)]"
                          >
                            {sq}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Retrieved Source Citation Cards */}
        {sources.length > 0 && (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
              <span className="font-semibold text-[var(--text-primary)]">
                {isZh ? `已检索来源 (${sources.length})` : `Sources (${sources.length})`}
              </span>
              <span className="font-mono">
                {sourceProvider === "tavily"
                  ? "Tavily Live Web"
                  : isZh
                    ? "演示知识源（配 TAVILY_API_KEY 启用实时联网）"
                    : "Demo Sources (set TAVILY_API_KEY for live web)"}
              </span>
            </div>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
              {sources.map((src) => (
                <a
                  key={src.id}
                  href={src.url}
                  target="_blank"
                  rel="noreferrer"
                  className="group flex flex-col justify-between rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3 hover:border-[var(--border-strong)] transition-colors duration-150"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[var(--text-secondary)] truncate">
                      <Globe className="h-3 w-3 shrink-0" />
                      <span className="truncate">{src.domain}</span>
                    </span>
                    <span className="font-mono text-[11px] font-bold text-[var(--text-primary)]">
                      [{src.id}]
                    </span>
                  </div>
                  <p className="mt-2 line-clamp-2 text-xs font-medium text-[var(--text-primary)] group-hover:underline">
                    {src.title}
                  </p>
                </a>
              ))}
            </div>
          </div>
        )}

        {/* Synthesized Answer */}
        {answer ? (
          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-5">
            <div className="flex items-center justify-between pb-3 border-b border-[var(--border-hairline)] mb-4">
              <span className="text-sm font-bold text-[var(--text-primary)]">
                {isZh ? "综合研判结论" : "Synthesized Answer"}
              </span>
              <button
                type="button"
                onClick={handleCopy}
                aria-label="Copy answer"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
              >
                {copied ? (
                  <Check className="h-4 w-4 text-emerald-500" />
                ) : (
                  <Copy className="h-4 w-4" />
                )}
              </button>
            </div>
            <MarkdownView content={answer} streaming={running} />
          </div>
        ) : (
          !running && (
            <div className="rounded-xl border border-dashed border-[var(--border-hairline)] bg-[var(--bg-canvas)]/50 px-5 py-10 text-center text-sm text-[var(--text-secondary)]">
              {isZh
                ? "点击上方任意示例或输入你的问题，体验多步拆解、来源引用与流式研判（可选模块，可在 site.ts 一键开关）。"
                : "Click a sample query or enter your own to run multi-step Agent Search with live citations (toggleable in site.ts)."}
            </div>
          )
        )}

        {/* Clickable Follow-up Questions */}
        {followups.length > 0 && !running && (
          <div className="space-y-2">
            <p className="text-xs font-semibold text-[var(--text-secondary)]">
              {isZh ? "继续追问" : "Related follow-ups"}
            </p>
            <div className="divide-y divide-[var(--border-hairline)] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)]">
              {followups.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => void runSearch(q)}
                  className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left text-sm text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] transition-colors duration-150"
                >
                  <span>{q}</span>
                  <ArrowUpRight className="h-4 w-4 shrink-0 text-[var(--text-secondary)]" />
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
