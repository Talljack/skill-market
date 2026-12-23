"use client";

import { ArrowUp, Globe, MessageSquare, RotateCcw, Sparkles, Square, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { MarkdownView } from "@/components/markdown-view";
import { siteConfig } from "@/config/site";
import { openAuthModal } from "@/lib/auth/events";
import { useAuth } from "@/lib/auth/provider";
import { useI18n } from "@/lib/i18n/provider";
import { cn } from "@/lib/utils";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
}

export default function FloatingAgentChat() {
  const { locale, dict } = useI18n();
  const isZh = locale === "zh";
  const { user, refreshCredits } = useAuth();

  const [open, setOpen] = useState(false);
  const [useSearch, setUseSearch] = useState<boolean>(siteConfig.features.agentSearch);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [streaming, setStreaming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [needsUpgrade, setNeedsUpgrade] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, open]);

  if (!siteConfig.features.floatingAgentChat) return null;

  const quickPrompts = isZh
    ? [
        "这套模板如何一键改成我自己的品牌？",
        "Stripe 回调如何保护终身会员不被降级？",
        "如何用个人 API Key 调用 /api/v1/generate？",
      ]
    : [
        "How do I rebrand this starter for my product?",
        "How are Lifetime buyers protected in Stripe webhooks?",
        "How do I call /api/v1/generate with an API key?",
      ];

  const handleStop = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setStreaming(false);
  };

  const sendMessage = async (text?: string) => {
    const content = (text ?? input).trim();
    if (!content || streaming) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      content,
    };
    const assistantId = `a-${Date.now() + 1}`;
    const nextHistory = [...messages, userMsg];

    setMessages([...nextHistory, { id: assistantId, role: "assistant", content: "" }]);
    setInput("");
    setError(null);
    setNeedsUpgrade(false);
    setStreaming(true);

    const controller = new AbortController();
    abortRef.current = controller;

    // Keep sliding window of last 10 messages to stay well within server context cap
    const payloadMessages = nextHistory.slice(-10).map((m) => ({
      role: m.role,
      content: m.content,
    }));

    try {
      const res = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          messages: payloadMessages,
          useSearch: Boolean(useSearch && siteConfig.features.agentSearch),
          demoSession: Boolean(user?.isDemo),
        }),
      });

      if (res.status === 401) {
        const data = await res.json().catch(() => ({}));
        setMessages(nextHistory);
        setError(data.error || dict.auth.authRequiredNotice);
        openAuthModal(data.error || dict.auth.authRequiredNotice);
        setStreaming(false);
        return;
      }

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setMessages(nextHistory);
        if (res.status === 402) setNeedsUpgrade(true);
        setError(data.error || "Unable to get a response right now.");
        setStreaming(false);
        return;
      }

      const reader = res.body?.getReader();
      if (!reader) {
        setStreaming(false);
        return;
      }

      const decoder = new TextDecoder();
      let accumulated = "";
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        accumulated += decoder.decode(value, { stream: true });
        setMessages((prev) =>
          prev.map((m) => (m.id === assistantId ? { ...m, content: accumulated } : m)),
        );
      }

      if (user) {
        void refreshCredits();
      }
    } catch (err) {
      if (!(err instanceof DOMException && err.name === "AbortError")) {
        setError("Network error while chatting with Agent.");
      }
    } finally {
      abortRef.current = null;
      setStreaming(false);
    }
  };

  return (
    <div className="fixed bottom-5 right-5 z-40 flex flex-col items-end">
      {open && (
        <div
          role="dialog"
          aria-label="Agent Assistant Chat"
          className="mb-3 flex h-[540px] max-h-[78vh] w-[calc(100vw-2.5rem)] sm:w-[400px] flex-col overflow-hidden rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-2xl"
        >
          {/* Chat Header */}
          <div className="flex items-center justify-between gap-2 border-b border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-4 py-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[var(--cta-bg)] text-[var(--cta-text)]">
                <Sparkles className="h-3.5 w-3.5" />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-bold text-[var(--text-primary)] truncate">
                  {siteConfig.brand.name} Agent
                </p>
                <p className="text-[11px] text-[var(--text-secondary)] truncate">
                  {useSearch
                    ? isZh
                      ? "联网检索已开启"
                      : "Web search grounded"
                    : isZh
                      ? "多轮对话模式"
                      : "Multi-turn chat"}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              {siteConfig.features.agentSearch && (
                <button
                  type="button"
                  onClick={() => setUseSearch((v) => !v)}
                  aria-label={isZh ? "开关联网检索" : "Toggle web search grounding"}
                  title={isZh ? "开关联网检索" : "Toggle web search grounding"}
                  className={cn(
                    "inline-flex h-8 w-8 items-center justify-center rounded-lg transition-colors duration-150",
                    useSearch
                      ? "bg-[var(--cta-bg)] text-[var(--cta-text)]"
                      : "text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]",
                  )}
                >
                  <Globe className="h-3.5 w-3.5" />
                </button>
              )}

              {messages.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    handleStop();
                    setMessages([]);
                    setError(null);
                  }}
                  aria-label={isZh ? "清空对话" : "Clear conversation"}
                  title={isZh ? "清空对话" : "Clear conversation"}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
              )}

              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label={dict.auth.close}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Messages Feed */}
          <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
            {messages.length === 0 ? (
              <div className="space-y-4 pt-2">
                <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                  {isZh
                    ? "你好！我是内置 AI Agent，支持多轮追问与可选联网检索。直接提问或点击下方快捷问题："
                    : "Hi! I'm your built-in AI Agent with multi-turn memory and optional web search. Ask anything or pick a starter:"}
                </p>
                <div className="space-y-2">
                  {quickPrompts.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => void sendMessage(prompt)}
                      className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-left text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors duration-150"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
                {siteConfig.features.agentSearch && (
                  <p className="pt-1 text-xs text-[var(--text-secondary)]">
                    <Link
                      href="/search"
                      onClick={() => setOpen(false)}
                      className="underline hover:text-[var(--text-primary)]"
                    >
                      {isZh ? "打开全屏 Agent 研究搜索 →" : "Open full-screen Agent Search →"}
                    </Link>
                  </p>
                )}
              </div>
            ) : (
              messages.map((msg, idx) => (
                <div
                  key={msg.id}
                  className={cn("flex", msg.role === "user" ? "justify-end" : "justify-start")}
                >
                  {msg.role === "user" ? (
                    <div className="max-w-[85%] rounded-2xl bg-[var(--cta-bg)] px-3.5 py-2.5 text-sm text-[var(--cta-text)]">
                      {msg.content}
                    </div>
                  ) : (
                    <div className="max-w-[92%] rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-3">
                      <MarkdownView
                        content={msg.content}
                        streaming={streaming && idx === messages.length - 1}
                      />
                    </div>
                  )}
                </div>
              ))
            )}

            {error && (
              <div className="space-y-2 rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-600 dark:text-red-400">
                <p>{error}</p>
                {needsUpgrade && siteConfig.billing.enabled && (
                  <Link
                    href="/pricing"
                    onClick={() => setOpen(false)}
                    className="inline-flex h-7 items-center rounded-md bg-[var(--cta-bg)] px-2.5 text-[11px] font-semibold text-[var(--cta-text)]"
                  >
                    {isZh ? "前往升级 / 充值 →" : "Upgrade / Buy Credits →"}
                  </Link>
                )}
              </div>
            )}
          </div>

          {/* Input Composer */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendMessage();
            }}
            className="border-t border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3"
          >
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={isZh ? "向 Agent 提问……" : "Ask Agent anything..."}
                className="h-10 flex-1 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:border-[var(--text-primary)] focus:outline-none"
              />
              {streaming ? (
                <button
                  type="button"
                  onClick={handleStop}
                  aria-label="Stop"
                  className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
                >
                  <Square className="h-3.5 w-3.5 fill-current" />
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={!input.trim()}
                  aria-label="Send message"
                  className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--cta-bg)] text-[var(--cta-text)] hover:bg-[var(--cta-hover)] disabled:opacity-40 transition-colors duration-150"
                >
                  <ArrowUp className="h-4 w-4" />
                </button>
              )}
            </div>
          </form>
        </div>
      )}

      {/* Floating Launcher Button */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={open ? "Close Agent Chat" : "Open Agent Chat"}
        aria-expanded={open}
        className="inline-flex h-12 items-center gap-2 rounded-full border border-[var(--border-strong)] bg-[var(--cta-bg)] px-4 text-sm font-semibold text-[var(--cta-text)] shadow-xl hover:bg-[var(--cta-hover)] transition-[background-color,transform] duration-150"
      >
        {open ? (
          <X className="h-4 w-4" />
        ) : (
          <>
            <MessageSquare className="h-4 w-4" />
            <span>{isZh ? "问 Agent" : "Ask Agent"}</span>
          </>
        )}
      </button>
    </div>
  );
}
