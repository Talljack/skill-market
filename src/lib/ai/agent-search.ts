import { streamText } from "ai";
import { siteConfig } from "../../config/site.ts";
import { chunkDemoText, resolveAiModel } from "./provider.ts";

export interface SearchSource {
  id: number;
  title: string;
  url: string;
  domain: string;
  snippet: string;
}

export type AgentSearchEvent =
  | { type: "step"; step: "plan" | "search" | "synthesize"; label: string; subQueries?: string[] }
  | { type: "sources"; sources: SearchSource[]; provider: "tavily" | "demo" }
  | { type: "token"; content: string }
  | { type: "followups"; questions: string[] }
  | { type: "done"; latencyMs: number };

export function decomposeQuery(query: string): string[] {
  const clean = query.trim();
  const isZh = /[\u4e00-\u9fa5]/.test(clean);
  if (isZh) {
    return [`${clean} 核心对比与架构`, `${clean} 生产环境最佳实践与避坑`];
  }
  return [`${clean} architecture comparison`, `${clean} production best practices 2026`];
}

export async function retrieveWebSources(
  query: string,
): Promise<{ sources: SearchSource[]; provider: "tavily" | "demo" }> {
  const tavilyKey = process.env.TAVILY_API_KEY?.trim();

  if (tavilyKey) {
    try {
      const res = await fetch("https://api.tavily.com/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          api_key: tavilyKey,
          query,
          search_depth: "basic",
          max_results: siteConfig.agentSearch.maxSources,
        }),
      });

      if (res.ok) {
        const data = (await res.json()) as {
          results?: Array<{ title?: string; url?: string; content?: string }>;
        };
        const sources: SearchSource[] = (data.results ?? [])
          .slice(0, siteConfig.agentSearch.maxSources)
          .map((item, idx) => {
            const url = item.url || "https://example.com";
            let domain = "web";
            try {
              domain = new URL(url).hostname.replace(/^www\./, "");
            } catch {
              // ignore
            }
            return {
              id: idx + 1,
              title: item.title || domain,
              url,
              domain,
              snippet: (item.content || "").slice(0, 220),
            };
          });
        if (sources.length > 0) {
          return { sources, provider: "tavily" };
        }
      }
    } catch {
      // fall back to demo sources on transient network failure
    }
  }

  const isZh = /[\u4e00-\u9fa5]/.test(query);
  const demoSources: SearchSource[] = isZh
    ? [
        {
          id: 1,
          title: "Stripe Billing & Webhook 幂等性官方文档",
          url: "https://docs.stripe.com/webhooks/best-practices",
          domain: "docs.stripe.com",
          snippet:
            "使用原始请求体校验 stripe-signature，并在数据库层通过唯一订单状态或事件 ID 保证履约幂等，避免重试导致重复发放权益。",
        },
        {
          id: 2,
          title: "Supabase Postgres RLS 与原子 RPC 函数指南",
          url: "https://supabase.com/docs/guides/database/postgres/row-level-security",
          domain: "supabase.com",
          snippet:
            "通过 SECURITY DEFINER RPC 与单条条件 UPDATE (where credit_balance >= cost) 实现高并发场景下零超卖的原子积分扣减。",
        },
        {
          id: 3,
          title: "Vercel AI SDK 流式生成与多模型路由架构",
          url: "https://sdk.vercel.ai/docs/introduction",
          domain: "sdk.vercel.ai",
          snippet:
            "统一封装 OpenAI、Anthropic 与 Google Gemini 流式接口，结合 AbortController 实现毫秒级首字响应与随时中止。",
        },
        {
          id: 4,
          title: "独立 AI SaaS 支付选型：Stripe vs Creem vs Lemon Squeezy",
          url: `${siteConfig.brand.domain}/pricing`,
          domain: siteConfig.brand.domain.replace(/^https?:\/\//, ""),
          snippet:
            "Stripe 费率最低且可控性最强；Creem 与 Lemon Squeezy 作为 MoR 适合快速处理全球 VAT/销售税，二者可按地区组合。",
        },
      ]
    : [
        {
          id: 1,
          title: "Stripe Webhooks Best Practices & Idempotency",
          url: "https://docs.stripe.com/webhooks/best-practices",
          domain: "docs.stripe.com",
          snippet:
            "Verify signatures using the raw request body and guard order fulfillment with an idempotent status check so Stripe retries never double-grant credits.",
        },
        {
          id: 2,
          title: "Supabase Row Level Security & Atomic SQL RPCs",
          url: "https://supabase.com/docs/guides/database/postgres/row-level-security",
          domain: "supabase.com",
          snippet:
            "Combine owner-scoped RLS policies with conditional atomic UPDATE statements inside Postgres RPCs to eliminate race conditions in credit ledgers.",
        },
        {
          id: 3,
          title: "Vercel AI SDK Multi-Provider Streaming Guide",
          url: "https://sdk.vercel.ai/docs/introduction",
          domain: "sdk.vercel.ai",
          snippet:
            "Route seamlessly across OpenAI, Anthropic Claude, and Google Gemini behind a single streaming interface with built-in abort support.",
        },
        {
          id: 4,
          title: "Global SaaS Payments: Stripe vs Creem vs Lemon Squeezy",
          url: `${siteConfig.brand.domain}/pricing`,
          domain: siteConfig.brand.domain.replace(/^https?:\/\//, ""),
          snippet:
            "Stripe offers the lowest processing fees and full Billing Portal control, while MoR providers like Creem handle global VAT compliance automatically.",
        },
      ];

  return { sources: demoSources, provider: "demo" };
}

function buildDemoSynthesis(query: string): { answer: string; followups: string[] } {
  const isZh = /[\u4e00-\u9fa5]/.test(query);
  if (isZh) {
    return {
      answer: [
        `### 核心结论`,
        `针对 **「${query.slice(0, 48)}」**，成熟的生产级 AI SaaS 通常采用「原子账本 + 幂等支付 + 多模型路由」三层闭环 [1][2][3]。`,
        ``,
        `### 关键工程要点`,
        `- **支付与税务选型**：追求低费率与完全自主权首选 Stripe（配合 Billing Portal 与动态 \`price_data\`）[1]；如果希望免去全球 VAT 税务申报，可补充 Creem 或 Lemon Squeezy 作为 MoR [4]。`,
        `- **并发安全与防超卖**：积分扣减不应在 Node 内存里「先查再改」，而应直接在 Supabase Postgres RPC 中用单条 \`UPDATE ... WHERE credit_balance >= cost\` 原子完成，上游失败则自动调用 \`grant_credits\` 退回 [2]。`,
        `- **流式体验与成本护栏**：通过 Vercel AI SDK 统一抽象 OpenAI / Claude / Gemini [3]，并在扣费前先运行输入风控，拦截无效或注入请求（0 扣积分）。`,
      ].join("\n"),
      followups: [
        "如何给个人 API Key (/api/v1) 加上每分钟速率限制？",
        "Supabase Realtime 同步积分余额时如何避免重复渲染？",
        "Stripe 订阅取消回调如何 100% 保护终身买断用户？",
      ],
    };
  }

  return {
    answer: [
      `### Executive Summary`,
      `For **"${query.slice(0, 60)}"**, production AI SaaS architectures converge on three pillars: an atomic Postgres credit ledger, an idempotent Stripe webhook loop, and a provider-agnostic streaming layer [1][2][3].`,
      ``,
      `### Key Implementation Takeaways`,
      `- **Billing & Tax Strategy**: Stripe delivers the lowest transaction fees and full Customer Billing Portal control [1], while Merchant-of-Record options like Creem or Lemon Squeezy offload global VAT compliance when needed [4].`,
      `- **Concurrency-Safe Credits**: Never perform read-then-write credit checks in application memory. Execute a single conditional \`UPDATE ... WHERE credit_balance >= cost\` inside a Supabase Postgres RPC, and automatically refund on upstream model failures [2].`,
      `- **Streaming & Cost Guardrails**: Use the Vercel AI SDK to switch between OpenAI, Claude, and Gemini with one env var [3], paired with pre-debit input validation so rejected prompts cost 0 credits.`,
    ].join("\n"),
    followups: [
      "How do I add per-minute rate limits to /api/v1 API keys?",
      "How does Supabase Realtime keep navbar credit balances synced?",
      "How do I verify Stripe Billing Portal is active before launch?",
    ],
  };
}

export function createAgentSearchStream(
  query: string,
  options?: { onError?: () => Promise<void> | void },
): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder();
  const startedAt = Date.now();
  const isZh = /[\u4e00-\u9fa5]/.test(query);

  const emit = (
    controller: ReadableStreamDefaultController<Uint8Array>,
    event: AgentSearchEvent,
  ) => {
    controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
  };

  return new ReadableStream<Uint8Array>({
    async start(controller) {
      try {
        // Step 1: Query Decomposition
        const subQueries = decomposeQuery(query);
        emit(controller, {
          type: "step",
          step: "plan",
          label: isZh ? "拆解研究意图与检索子查询" : "Decomposing query into sub-searches",
          subQueries,
        });
        await new Promise((r) => setTimeout(r, 220));

        // Step 2: Source Retrieval
        emit(controller, {
          type: "step",
          step: "search",
          label: isZh
            ? "正在检索实时来源并提取证据片段"
            : "Retrieving and ranking grounded sources",
        });
        const { sources, provider } = await retrieveWebSources(query);
        emit(controller, { type: "sources", sources, provider });
        await new Promise((r) => setTimeout(r, 180));

        // Step 3: Grounded Synthesis
        emit(controller, {
          type: "step",
          step: "synthesize",
          label: isZh ? "正在综合多源证据生成带引用回答" : "Synthesizing cited answer from sources",
        });

        const resolved = resolveAiModel();
        if (resolved.model) {
          const context = sources
            .map((s) => `[${s.id}] ${s.title} (${s.domain}): ${s.snippet}`)
            .join("\n");
          const result = streamText({
            model: resolved.model,
            system:
              "You are a concise, high-signal AI research agent. Synthesize a direct answer using the numbered sources provided. Cite facts inline with [1], [2], etc. Use crisp Markdown headings and bullets. Respond in the same language as the user query.",
            prompt: `User question: ${query}\n\nRetrieved sources:\n${context}`,
            maxOutputTokens: 900,
            temperature: 0.3,
          });

          for await (const delta of result.textStream) {
            emit(controller, { type: "token", content: delta });
          }

          emit(controller, {
            type: "followups",
            questions: buildDemoSynthesis(query).followups,
          });
        } else {
          const demo = buildDemoSynthesis(query);
          for (const chunk of chunkDemoText(demo.answer)) {
            emit(controller, { type: "token", content: chunk });
            await new Promise((r) => setTimeout(r, 12));
          }
          emit(controller, { type: "followups", questions: demo.followups });
        }

        emit(controller, { type: "done", latencyMs: Date.now() - startedAt });
        controller.close();
      } catch (err) {
        await options?.onError?.();
        controller.error(err);
      }
    },
  });
}
