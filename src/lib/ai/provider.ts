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

  if (preset.id === "skill-reviewer") {
    return isZh
      ? [
          "### Skill 质量审计报告",
          "",
          "**[P0] 触发描述过于宽泛，易导致误触发或漏触发**",
          "- 问题：`description` 仅写 `deploy app` 缺少具体技术栈、场景边界和显式触发词。",
          "- 修复：改为包含具体场景与触发词的一句话描述，例如：`Deploy Next.js apps safely after running lint, typecheck, and build gates.`。",
          "",
          "**[P0] 存在破坏性命令且缺少前置验证门禁**",
          "- 问题：直接执行 `git push --force` 可能覆盖远程历史，且未运行 `pnpm verify`。",
          "- 修复：强制改为先跑 `pnpm verify`，禁止 `--force`，改用 `--force-with-lease` 且仅限特性分支。",
          "",
          "**[P1] 建议补充回滚与失败处理步骤**",
          "- 建议：在 SOP 末尾增加 `## Guardrails` 章节，明确失败时停止并输出日志路径。",
        ].join("\n")
      : [
          "### Skill Quality Audit",
          "",
          "**[P0] Ambiguous trigger description**",
          "- Risk: `description: deploy app` is too vague and causes false activations or missed triggers.",
          "- Fix: Specify exact framework, preconditions, and trigger phrases in frontmatter `description`.",
          "",
          "**[P0] Destructive command without verification gate**",
          "- Risk: Running `git push --force` without tests or lint gates can corrupt remote history.",
          "- Fix: Require `pnpm verify` before pushing and forbid `--force` on protected branches.",
          "",
          "**[P1] Add explicit Guardrails section**",
          "- Note: Document rollback commands and stop-on-failure rules concisely.",
        ].join("\n");
  }

  if (preset.id === "skill-migrator") {
    return isZh
      ? [
          "```markdown",
          "---",
          'name: "pg-backup-safe"',
          'description: "安全执行 PostgreSQL 备份、gzip 压缩、SHA-256 校验与归档上传。"',
          'category: "data"',
          'version: "1.0.0"',
          'tags: ["postgres", "backup", "ops"]',
          "---",
          "",
          "# PostgreSQL 安全备份 SOP",
          "",
          "## 执行步骤",
          "1. 确认 `DATABASE_URL` 指向只读备库或低峰期主库，严禁在日志中打印连接串。",
          "2. 执行 `pg_dump --format=custom` 并通过 `gzip` 压缩输出到带时间戳的文件。",
          "3. 生成 `sha256sum` 校验文件并核对文件体积非零。",
          "4. 上传至目标归档存储后清理本地临时文件。",
          "```",
        ].join("\n")
      : [
          "```markdown",
          "---",
          'name: "pg-backup-safe"',
          'description: "Run verified PostgreSQL backups with gzip compression and SHA-256 checksums."',
          'category: "data"',
          'version: "1.0.0"',
          'tags: ["postgres", "backup", "ops"]',
          "---",
          "",
          "# Safe PostgreSQL Backup SOP",
          "",
          "## Steps",
          "1. Verify `DATABASE_URL` target without echoing credentials to stdout.",
          "2. Run `pg_dump --format=custom` piped through `gzip` into a timestamped archive.",
          "3. Compute `sha256sum` and verify non-zero archive size before upload.",
          "4. Upload archive and checksum, then clean up temporary local artifacts.",
          "```",
        ].join("\n");
  }

  return isZh
    ? [
        "```markdown",
        "---",
        'name: "nextjs-pr-reviewer"',
        'description: "审查 Next.js App Router PR：检查 Server/Client 边界、Supabase RLS 策略与零警告 Biome 规范。"',
        'category: "engineering"',
        'version: "1.0.0"',
        'tags: ["nextjs", "code-review", "rls"]',
        "---",
        "",
        "# Next.js App Router PR 审查清单",
        "",
        "## 触发场景",
        "- 当用户要求审查 Next.js / Supabase PR 或合并前自检时触发。",
        "",
        "## 核心检查项",
        "- **Server/Client 边界**：默认使用 Server Component，仅交互岛标记 `use client`。",
        "- **数据安全与 RLS**：所有新增表必须启用 RLS，严禁在客户端暴露 `SERVICE_ROLE_KEY`。",
        "- **质量门禁**：合并前必须通过 `pnpm lint`（0 warning）、`pnpm typecheck` 与 `pnpm build`。",
        "```",
      ].join("\n")
    : [
        "```markdown",
        "---",
        'name: "nextjs-pr-reviewer"',
        'description: "Review Next.js App Router PRs for Server/Client boundaries, Supabase RLS, and zero-warning Biome lint."',
        'category: "engineering"',
        'version: "1.0.0"',
        'tags: ["nextjs", "code-review", "rls"]',
        "---",
        "",
        "# Next.js App Router PR Review Checklist",
        "",
        "## When to Use",
        "- Activate when reviewing Next.js 16 + Supabase pull requests or running pre-merge audits.",
        "",
        "## Core Checks",
        "- **Server/Client Boundaries**: Keep components Server-first; add `use client` only on interactive islands.",
        "- **Database & RLS**: Every new table must enable RLS and never leak service role credentials.",
        "- **Verification Gates**: Require `pnpm lint` (0 warnings), `pnpm typecheck`, and `pnpm build`.",
        "```",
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
