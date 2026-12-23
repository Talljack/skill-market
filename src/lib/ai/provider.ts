import { createAnthropic } from "@ai-sdk/anthropic";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { createOpenAI } from "@ai-sdk/openai";
import type { LanguageModel } from "ai";
import type { AiPreset } from "../../config/site.ts";

export type ProviderName = "openai" | "anthropic" | "google" | "demo";

export interface ResolvedAiModel {
  provider: ProviderName;
  modelId: string;
  model: LanguageModel | null;
}

export function resolveAiModel(): ResolvedAiModel {
  const preferred = (process.env.AI_DEFAULT_PROVIDER || "openai").toLowerCase();

  const tryOpenAI = (): ResolvedAiModel | null => {
    const apiKey = process.env.OPENAI_API_KEY?.trim();
    if (!apiKey) return null;
    const baseURL = process.env.OPENAI_BASE_URL?.trim() || undefined;
    const modelId = process.env.OPENAI_MODEL?.trim() || "gpt-5-mini";
    const openai = createOpenAI({ apiKey, baseURL });
    return { provider: "openai", modelId, model: openai(modelId) };
  };

  const tryAnthropic = (): ResolvedAiModel | null => {
    const apiKey = process.env.ANTHROPIC_API_KEY?.trim();
    if (!apiKey) return null;
    const modelId = process.env.ANTHROPIC_MODEL?.trim() || "claude-sonnet-4-5";
    const anthropic = createAnthropic({ apiKey });
    return { provider: "anthropic", modelId, model: anthropic(modelId) };
  };

  const tryGoogle = (): ResolvedAiModel | null => {
    const apiKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY?.trim();
    if (!apiKey) return null;
    const modelId = process.env.GOOGLE_MODEL?.trim() || "gemini-2.5-flash";
    const google = createGoogleGenerativeAI({ apiKey });
    return { provider: "google", modelId, model: google(modelId) };
  };

  const order =
    preferred === "anthropic"
      ? [tryAnthropic, tryOpenAI, tryGoogle]
      : preferred === "google"
        ? [tryGoogle, tryOpenAI, tryAnthropic]
        : [tryOpenAI, tryAnthropic, tryGoogle];

  for (const resolver of order) {
    const found = resolver();
    if (found) return found;
  }

  return {
    provider: "demo",
    modelId: "demo-stream-v1",
    model: null,
  };
}

export function buildDemoResponse(preset: AiPreset, prompt: string): string {
  const isZh = /[\u4e00-\u9fa5]/.test(prompt);

  if (preset.id === "sql-architect") {
    return isZh
      ? [
          "```sql",
          "-- 基于你的需求生成的 Supabase 生产级表结构与 RLS 策略",
          "create table if not exists public.webhook_deliveries (",
          "  id uuid primary key default gen_random_uuid(),",
          "  owner_id uuid not null references auth.users (id) on delete cascade,",
          "  endpoint_url text not null,",
          "  payload_sha256 text not null,",
          "  attempt_count integer not null default 1 check (attempt_count >= 1),",
          "  status text not null check (status in ('pending', 'delivered', 'failed')),",
          "  last_error text,",
          "  created_at timestamptz not null default now()",
          ");",
          "",
          "create index if not exists idx_webhook_deliveries_owner",
          "  on public.webhook_deliveries (owner_id, created_at desc);",
          "",
          "alter table public.webhook_deliveries enable row level security;",
          "",
          'create policy "owner_read_only" on public.webhook_deliveries',
          "  for select using (auth.uid() = owner_id);",
          "```",
          "",
          "关键设计说明：",
          "- 使用 `payload_sha256` 避免重复投递并支持幂等对账。",
          "- 联合索引 `(owner_id, created_at desc)` 覆盖高频时间倒序查询。",
          "- RLS 策略确保任何用户无法跨租户读取日志。",
        ].join("\n")
      : [
          "```sql",
          "-- Production-safe Supabase schema with owner-isolated RLS",
          "create table if not exists public.webhook_deliveries (",
          "  id uuid primary key default gen_random_uuid(),",
          "  owner_id uuid not null references auth.users (id) on delete cascade,",
          "  endpoint_url text not null,",
          "  payload_sha256 text not null,",
          "  attempt_count integer not null default 1 check (attempt_count >= 1),",
          "  status text not null check (status in ('pending', 'delivered', 'failed')),",
          "  last_error text,",
          "  created_at timestamptz not null default now()",
          ");",
          "",
          "create index if not exists idx_webhook_deliveries_owner",
          "  on public.webhook_deliveries (owner_id, created_at desc);",
          "",
          "alter table public.webhook_deliveries enable row level security;",
          "",
          'create policy "owner_read_only" on public.webhook_deliveries',
          "  for select using (auth.uid() = owner_id);",
          "```",
          "",
          "Key notes:",
          "- `payload_sha256` enables deterministic idempotency verification.",
          "- Composite index `(owner_id, created_at desc)` keeps dashboard pagination fast.",
          "- RLS enforces strict tenant isolation at the database boundary.",
        ].join("\n");
  }

  if (preset.id === "code-audit") {
    return isZh
      ? [
          "### 安全审计报告",
          "",
          "**[P0] 缺少幂等性校验导致重复履约**",
          "- 风险：Stripe 会在网络抖动或 5xx 时重放 `checkout.session.completed`。如果直接把用户设为 `pro` 并加积分，单笔支付可能被多次发积分。",
          "- 修复：在 `fulfillPaidOrder()` 入口先查 `orders.status === 'paid'`，已履约则直接返回 `200`。",
          "",
          "**[P1] 缺少终身会员降级保护**",
          "- 风险：`customer.subscription.deleted` 若直接更新 `plan = 'free'`，可能误伤已买断 Lifetime 的用户。",
          "- 修复：所有降级更新必须附带 `.neq('plan', 'lifetime')`。",
          "",
          "**[P2] 签名验证必须使用原始请求体**",
          "- 建议：在 Next.js Route Handler 中始终使用 `await request.text()` 传给 `stripe.webhooks.constructEvent()`。",
        ].join("\n")
      : [
          "### Security & Reliability Audit",
          "",
          "**[P0] Non-idempotent webhook fulfillment**",
          "- Risk: Stripe retries `checkout.session.completed` on timeouts. Updating `plan = 'pro'` and granting credits without checking `orders.status === 'paid'` causes duplicate credit grants.",
          "- Fix: Gate `fulfillPaidOrder()` with an atomic check on `orders.status` and return `200` immediately if already paid.",
          "",
          "**[P1] Missing Lifetime buyer protection on downgrade**",
          "- Risk: `customer.subscription.deleted` can accidentally downgrade a Lifetime customer who canceled an older recurring subscription.",
          "- Fix: Always chain `.neq('plan', 'lifetime')` on subscription downgrade queries.",
          "",
          "**[P2] Raw request body for signature verification**",
          "- Note: Pass `await request.text()` directly to `stripe.webhooks.constructEvent()` before any JSON parsing.",
        ].join("\n");
  }

  return isZh
    ? [
        "### 主标题",
        "10 秒自动核对 Stripe 收款与 PDF 发票，把月末对账从半天缩成一次点击。",
        "",
        "### 副标题",
        "专为自由设计师打造的轻量化 AI 财务助手，自动识别凭证金额、汇率与客户抬头，零手工录入。",
        "",
        "### 核心价值点",
        "- **自动匹配流水**：直连只读 Stripe 账单，精准对应每一笔收款与 PDF 发票。",
        "- **异常即时标红**：金额偏差、缺票或重复开票自动预警，报税前心里有底。",
        "- **一键导出归档**：按月生成标准化 CSV 与凭证压缩包，直接发给会计师。",
        "",
        "### 行动号召",
        "免费核对你的前 20 张发票",
      ].join("\n")
    : [
        "### Headline",
        "Reconcile Stripe payouts with PDF receipts in 10 seconds.",
        "",
        "### Subtitle",
        "Built for independent designers who want tax-ready books without Sunday spreadsheet marathons.",
        "",
        "### Value Points",
        "- **Automatic payout matching**: Pair every Stripe transfer to its matching client PDF invoice with zero manual entry.",
        "- **Instant discrepancy flags**: Spot missing receipts, currency fees, and duplicate invoices before tax season.",
        "- **Accountant-ready exports**: Download a clean monthly CSV and zipped receipt bundle in one click.",
        "",
        "### Primary CTA",
        "Reconcile your first 20 receipts free",
      ].join("\n");
}

export function chunkDemoText(fullText: string): string[] {
  return fullText.match(/[^\S\n]*[^\s\n]+|\s+/g) ?? [fullText];
}

export function createDemoTextStream(fullText: string): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder();
  const chunks = chunkDemoText(fullText);

  return new ReadableStream<Uint8Array>({
    async start(controller) {
      for (const chunk of chunks) {
        controller.enqueue(encoder.encode(chunk));
        await new Promise((resolve) => setTimeout(resolve, 14));
      }
      controller.close();
    },
  });
}
