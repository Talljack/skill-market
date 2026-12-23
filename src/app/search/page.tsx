"use client";

import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { AgentSearchPanel } from "@/components/agent-search-panel";
import { siteConfig } from "@/config/site";
import { useI18n } from "@/lib/i18n/provider";

function SearchContent() {
  const params = useSearchParams();
  const { locale } = useI18n();
  const isZh = locale === "zh";
  const q = params.get("q") || "";

  if (!siteConfig.features.agentSearch) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center text-sm text-[var(--text-secondary)]">
        {isZh
          ? "Agent 搜索模块当前已在 siteConfig.features.agentSearch 中关闭。"
          : "Agent Search is currently disabled in siteConfig.features.agentSearch."}
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-10">
      <div className="pb-6 space-y-1">
        <h1 className="text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl">
          {isZh ? "Agent 联网与知识搜索" : "Agent Search"}
        </h1>
        <p className="text-base text-[var(--text-secondary)]">
          {isZh
            ? "自动拆解问题、检索多源证据并生成带内联引用的实时回答（支持 Tavily 联网或零配置演示模式）。"
            : "Multi-step query decomposition, source retrieval, and cited streaming synthesis (optional module in site.ts)."}
        </p>
      </div>

      <AgentSearchPanel initialQuery={q} autoRun={Boolean(q)} />
    </div>
  );
}

export default function SearchPage() {
  return (
    <Suspense fallback={null}>
      <SearchContent />
    </Suspense>
  );
}
