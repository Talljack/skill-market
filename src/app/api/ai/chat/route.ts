import { streamText } from "ai";
import { NextResponse } from "next/server";
import { z } from "zod";
import { siteConfig } from "@/config/site";
import { retrieveWebSources } from "@/lib/ai/agent-search";
import { hashClientIp, validatePromptInput } from "@/lib/ai/guardrails";
import { createDemoTextStream, resolveAiModel } from "@/lib/ai/provider";
import {
  checkAndConsumeGuestQuota,
  consumeUserCredits,
  refundGuestQuota,
  refundUserCredits,
} from "@/lib/credits/ledger";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { getAuthenticatedUser } from "@/lib/supabase/server";

const chatSchema = z.object({
  messages: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string().min(1).max(4000),
      }),
    )
    .min(1)
    .max(20),
  useSearch: z.boolean().optional().default(false),
  demoSession: z.boolean().optional(),
});

function buildDemoChatReply(lastMessage: string, useSearch: boolean): string {
  const isZh = /[\u4e00-\u9fa5]/.test(lastMessage);
  if (isZh) {
    return useSearch
      ? [
          `已为你检索相关资料并整理要点 [1][2]：`,
          ``,
          `- **架构建议**：当前模板已内置 \`Supabase Auth + Postgres RLS + Realtime + Storage\` 全栈配置，直接执行 \`pnpm db:start\` 即可本地运行。`,
          `- **计费与积分**：每次对话都会经过服务端鉴权与原子积分扣减，上游模型异常会自动退回积分，绝不白扣。`,
          `- **快速扩展**：在 \`src/config/site.ts\` 中可一键开关 Agent 搜索、右下角悬浮对话、API Key 与 Admin 后台。`,
          ``,
          `参考来源：[1] docs.stripe.com · [2] supabase.com`,
        ].join("\n")
      : [
          `收到你的问题：**「${lastMessage.slice(0, 40)}」**。`,
          ``,
          `你可以在这里进行多轮对话，也可以点击右上角 **地球图标** 开启联网检索模式：`,
          `- 想体验流式工作流预设，请打开 **/app**`,
          `- 想签发 \`ak_live_\` 个人密钥或上传文件，请打开 **/dashboard**`,
          `- 想一键改名换皮，直接运行 \`pnpm bootstrap -- --name YourApp\``,
        ].join("\n");
  }

  return useSearch
    ? [
        `Here is a grounded summary based on retrieved docs [1][2]:`,
        ``,
        `- **Full-Stack Supabase**: Versioned migrations, owner-scoped RLS, Storage uploads, and Realtime credit sync are pre-wired in \`supabase/migrations/\`.`,
        `- **Atomic Billing & Credits**: Credits are deducted via Postgres RPC before streaming and automatically refunded if an upstream provider fails.`,
        `- **Modular Flags**: Toggle \`agentSearch\`, \`floatingAgentChat\`, \`apiKeys\`, or \`adminConsole\` anytime in \`src/config/site.ts\`.`,
        ``,
        `Sources: [1] docs.stripe.com · [2] supabase.com`,
      ].join("\n")
    : [
        `Got it — regarding **"${lastMessage.slice(0, 48)}"**:`,
        ``,
        `This floating Agent supports multi-turn memory and optional live web search (click the globe icon above):`,
        `- Open **/app** for workflow presets and Markdown exports`,
        `- Open **/dashboard** to mint \`ak_live_\` API keys or upload files`,
        `- Run \`pnpm bootstrap -- --name YourApp\` to rebrand the whole starter`,
      ].join("\n");
}

export async function POST(request: Request) {
  if (!siteConfig.features.floatingAgentChat) {
    return NextResponse.json(
      { error: "Floating Agent Chat is disabled in siteConfig.features." },
      { status: 404 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = chatSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid chat payload." }, { status: 400 });
  }

  const { messages, demoSession } = parsed.data;
  const lastUserMsg = [...messages].reverse().find((m) => m.role === "user");
  if (!lastUserMsg) {
    return NextResponse.json({ error: "Missing user message." }, { status: 400 });
  }

  // Margin guardrail: cap total conversation characters across all turns to 12,000
  const totalChars = messages.reduce((sum, m) => sum + m.content.length, 0);
  if (totalChars > 12000) {
    return NextResponse.json(
      {
        error: "Conversation exceeds the 12,000-character context cap. Start a new thread.",
        creditsDeducted: 0,
      },
      { status: 400 },
    );
  }

  // Validate every user message against input safety guardrails
  for (const msg of messages) {
    if (msg.role === "user") {
      const guardrail = validatePromptInput(msg.content);
      if (!guardrail.ok) {
        return NextResponse.json({ error: guardrail.reason, creditsDeducted: 0 }, { status: 400 });
      }
    }
  }

  const authUser = await getAuthenticatedUser();
  const effectiveUserId =
    authUser?.id ?? (!isSupabaseConfigured() && demoSession ? "demo-user" : null);

  // Force useSearch=false for unauthenticated guests or when agentSearch feature is disabled
  const useSearch = Boolean(
    parsed.data.useSearch && siteConfig.features.agentSearch && effectiveUserId,
  );

  const forwardedFor = request.headers.get("x-forwarded-for") || "127.0.0.1";
  const ipHash = hashClientIp(forwardedFor.split(",")[0].trim());
  const cost = useSearch ? 2 : 1;

  if (effectiveUserId) {
    const debit = await consumeUserCredits(
      effectiveUserId,
      cost,
      useSearch ? "agent_chat_search" : "agent_chat",
    );
    if (!debit.ok) {
      return NextResponse.json({ error: debit.error, balance: debit.balance }, { status: 402 });
    }
  } else {
    const guestCheck = checkAndConsumeGuestQuota(ipHash);
    if (!guestCheck.ok) {
      return NextResponse.json({ error: guestCheck.error, requiresAuth: true }, { status: 401 });
    }
  }

  const resolved = resolveAiModel();
  const headers = new Headers({
    "Content-Type": "text/plain; charset=utf-8",
    "Cache-Control": "no-store",
    "X-AI-Provider": resolved.provider,
  });

  if (!resolved.model) {
    const demoReply = buildDemoChatReply(lastUserMsg.content, useSearch);
    return new Response(createDemoTextStream(demoReply), { status: 200, headers });
  }

  try {
    let searchContext = "";
    if (useSearch) {
      const { sources } = await retrieveWebSources(lastUserMsg.content);
      searchContext = `\n\nRetrieved web sources:\n${sources
        .map((s) => `[${s.id}] ${s.title} (${s.domain}): ${s.snippet}`)
        .join("\n")}`;
    }

    let refunded = false;
    const refundOnce = async () => {
      if (refunded) return;
      refunded = true;
      if (effectiveUserId) {
        await refundUserCredits(effectiveUserId, cost, "refund_agent_chat");
      } else {
        refundGuestQuota(ipHash);
      }
    };

    const result = streamText({
      model: resolved.model,
      system: `You are the built-in AI Agent assistant for ${siteConfig.brand.name}. Give concise, accurate, helpful answers in clean Markdown, matching the user's language.${searchContext}`,
      messages,
      maxOutputTokens: 700,
      temperature: 0.4,
      onError: async () => {
        await refundOnce();
      },
      onFinish: async ({ text }) => {
        if (!text.trim()) {
          await refundOnce();
        }
      },
    });

    return result.toTextStreamResponse({ headers });
  } catch (err) {
    if (effectiveUserId) {
      await refundUserCredits(effectiveUserId, cost, "refund_agent_chat");
    } else {
      refundGuestQuota(ipHash);
    }
    return NextResponse.json(
      {
        error: err instanceof Error ? `${err.message} (credits refunded)` : "Agent chat failed.",
      },
      { status: 502 },
    );
  }
}
