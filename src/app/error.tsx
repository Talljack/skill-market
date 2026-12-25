"use client";

import Link from "next/link";
import { useEffect } from "react";
import { siteConfig } from "@/config/site";
import { useI18n } from "@/lib/i18n/provider";

export default function GlobalRouteError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const { locale } = useI18n();
  const isZh = locale === "zh";

  useEffect(() => {
    if (!siteConfig.monitoring.clientErrorReporting) return;
    fetch("/api/monitoring/error", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        message: error.message || "Unhandled client error",
        digest: error.digest,
        path: window.location.pathname,
      }),
    }).catch(() => {});
  }, [error]);

  return (
    <div className="mx-auto flex min-h-[65vh] max-w-xl flex-col items-center justify-center px-4 py-16 text-center">
      <h1 className="text-3xl font-extrabold tracking-tight text-[var(--text-primary)]">
        {isZh ? "页面加载出错了" : "Something went wrong"}
      </h1>
      <p className="mt-3 text-sm leading-relaxed text-[var(--text-secondary)]">
        {isZh
          ? "已记录异常信息，你可以点击重试或返回首页。"
          : "This error has been logged for investigation. You can retry the view or return home."}
      </p>
      <div className="mt-7 flex items-center gap-3">
        <button
          type="button"
          onClick={() => reset()}
          className="inline-flex h-10 items-center rounded-xl bg-[var(--cta-bg)] px-4 text-sm font-semibold text-[var(--cta-text)] hover:bg-[var(--cta-hover)] transition-colors duration-150"
        >
          {isZh ? "重试" : "Try again"}
        </button>
        <Link
          href="/"
          className="inline-flex h-10 items-center rounded-xl border border-[var(--border-strong)] px-4 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] transition-colors duration-150"
        >
          {isZh ? "返回首页" : "Return home"}
        </Link>
      </div>
    </div>
  );
}
