"use client";

import { Check, Flame, Link2 } from "lucide-react";
import { useEffect, useState } from "react";
import { useI18n } from "@/lib/i18n/provider";
import { cn } from "@/lib/utils";

const UPVOTED_STORAGE_KEY = "skill-market_upvoted_slugs";

export function SkillDetailActions({
  slug,
  name,
  initialHotScore,
}: {
  slug: string;
  name: string;
  initialHotScore: number;
}) {
  const { locale } = useI18n();
  const isZh = locale === "zh";
  const [hotScore, setHotScore] = useState(initialHotScore);
  const [upvoted, setUpvoted] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(UPVOTED_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as unknown;
        if (Array.isArray(parsed) && parsed.includes(slug)) {
          setUpvoted(true);
        }
      }
    } catch {
      // ignore
    }
  }, [slug]);

  const handleUpvote = async () => {
    if (upvoted) return;
    setUpvoted(true);
    setHotScore((prev) => prev + 5);
    try {
      const raw = localStorage.getItem(UPVOTED_STORAGE_KEY);
      const list = raw ? (JSON.parse(raw) as string[]) : [];
      localStorage.setItem(UPVOTED_STORAGE_KEY, JSON.stringify([...list, slug]));
    } catch {
      // ignore
    }
    try {
      const res = await fetch(`/api/skills/${encodeURIComponent(slug)}/track`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "upvote" }),
      });
      if (res.ok) {
        const json = (await res.json()) as { hotScore?: number };
        if (typeof json.hotScore === "number") {
          setHotScore(json.hotScore);
        }
      }
    } catch {
      // ignore
    }
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 1600);
    } catch {
      // ignore
    }
  };

  return (
    <div className="inline-flex items-center gap-2">
      <button
        type="button"
        onClick={handleUpvote}
        disabled={upvoted}
        aria-label={isZh ? `为 ${name} 点赞` : `Upvote ${name}`}
        title={upvoted ? (isZh ? "已点赞" : "Upvoted") : isZh ? "点个火支持一下" : "Upvote skill"}
        className={cn(
          "inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-mono text-xs font-semibold tabular-nums transition-colors duration-150",
          upvoted
            ? "bg-red-500/15 text-red-600 dark:text-red-400"
            : "bg-red-500/10 text-red-600 hover:bg-red-500/20 dark:text-red-400",
        )}
      >
        <Flame
          className={cn("h-3 w-3 text-red-500", upvoted ? "fill-red-500" : "fill-red-500/20")}
        />
        <span>{hotScore}</span>
      </button>

      <button
        type="button"
        onClick={handleCopyLink}
        aria-label={isZh ? "复制页面分享链接" : "Copy share link"}
        title={isZh ? "复制页面分享链接" : "Copy share link"}
        className="inline-flex h-6 w-6 items-center justify-center rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] transition-colors duration-150"
      >
        {copiedLink ? (
          <Check className="h-3 w-3 text-emerald-500" />
        ) : (
          <Link2 className="h-3 w-3" />
        )}
      </button>
    </div>
  );
}
