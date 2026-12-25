import { z } from "zod";

export const SKILL_SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const SKILL_CATEGORIES = [
  "design-ui",
  "frontend-web",
  "ai-agents",
  "testing-qa",
  "code-review",
  "architecture",
  "cloud-devops",
  "data",
  "security",
  "growth-seo",
  "writing-content",
  "workflow",
] as const;

export const COMPATIBLE_AGENTS = [
  "Claude Code",
  "Codex",
  "Cursor",
  "OpenCode",
  "Antigravity",
  "Windsurf",
] as const;

export const REQUIRED_BODY_SECTIONS = [
  {
    id: "when-to-use",
    labelEn: "## When to Use",
    labelZh: "## 使用场景 / ## When to Use",
    pattern: /^##\s+(when to use|trigger|use cases|使用场景|触发条件|何时使用)/im,
  },
  {
    id: "steps",
    labelEn: "## Step-by-Step SOP",
    labelZh: "## 执行步骤 / ## Step-by-Step SOP",
    pattern: /^##\s+(step|workflow|sop|procedure|how to|执行步骤|操作流程|核心步骤)/im,
  },
  {
    id: "guardrails",
    labelEn: "## Guardrails",
    labelZh: "## 约束与边界 / ## Guardrails",
    pattern: /^##\s+(guardrails|rules|constraints|anti-patterns|notes|约束|红线|注意事项|边界)/im,
  },
] as const;

export function getMissingBodySections(body: string): string[] {
  return REQUIRED_BODY_SECTIONS.filter((sec) => !sec.pattern.test(body)).map((sec) => sec.labelEn);
}

export type SkillCategory = (typeof SKILL_CATEGORIES)[number];

export const CATEGORY_LABELS: Record<SkillCategory | "all", { zh: string; en: string }> = {
  all: { zh: "全部", en: "All" },
  "design-ui": { zh: "设计美学与 UI", en: "Design & UI/UX" },
  "frontend-web": { zh: "前端性能与动效", en: "Frontend & Motion" },
  "ai-agents": { zh: "AI Agents 与评审", en: "AI Agents" },
  "testing-qa": { zh: "调试与测试 QA", en: "Debugging & QA" },
  "code-review": { zh: "代码审查与重构", en: "Code Review" },
  architecture: { zh: "系统架构与全栈", en: "Architecture" },
  "cloud-devops": { zh: "云原生与部署", en: "Cloud & DevOps" },
  data: { zh: "数据库与分析", en: "Data & Analytics" },
  security: { zh: "安全与自动化", en: "Security" },
  "growth-seo": { zh: "增长与 SEO", en: "Growth & SEO" },
  "writing-content": { zh: "写作与内容传播", en: "Writing & Content" },
  workflow: { zh: "规划与工作流", en: "Workflow" },
};

export interface SkillHeading {
  id: string;
  text: string;
  level: number;
}

export interface SkillInstallCommands {
  curlLocal: string;
  npxSkills: string;
  rawUrl: string;
  gitSparse: string;
}

export interface SkillSummary {
  slug: string;
  name: string;
  description: string;
  descriptionZh?: string;
  category: SkillCategory;
  tags: string[];
  version: string;
  author: string;
  license: string;
  compatibility: string[];
  wordCount: number;
  fileCount: number;
  featured: boolean;
  hotScore: number;
  installCopies: number;
  upvotes: number;
  source: "github" | "local";
  githubUrl: string;
  rawPath: string;
  updatedAt: string;
  addedAt?: string;
}

export interface SkillDetail extends SkillSummary {
  rawMarkdown: string;
  body: string;
  headings: SkillHeading[];
  files: string[];
  install: SkillInstallCommands;
}

export const publishSkillSchema = z
  .object({
    slug: z
      .string()
      .trim()
      .min(2, "Slug must be at least 2 characters")
      .max(64, "Slug must be at most 64 characters")
      .regex(SKILL_SLUG_REGEX, "Slug must be lowercase kebab-case (e.g. code-review-checklist)"),
    name: z.string().trim().min(2, "Display name is required (min 2 characters)").max(80),
    description: z
      .string()
      .trim()
      .min(15, "Description must be at least 15 characters (explain when & why to trigger)")
      .max(500),
    category: z.enum(SKILL_CATEGORIES),
    tags: z.array(z.string().trim().min(1).max(32)).min(1, "At least 1 tag is required").max(8),
    version: z
      .string()
      .trim()
      .regex(/^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/, "Version must be SemVer (e.g. 1.0.0)"),
    author: z.string().trim().min(2, "Author / GitHub handle is required").max(60),
    license: z.string().trim().min(1).max(32).default("MIT"),
    compatibility: z
      .array(z.string().trim().min(1).max(32))
      .min(1, "Select at least 1 compatible agent")
      .max(8),
    body: z.string().trim().min(50, "Skill body must be at least 50 characters").max(40000),
    sourceUrl: z.string().trim().url("Source URL must be a valid URL").max(500).optional(),
    commitMessage: z.string().trim().max(120).optional(),
  })
  .superRefine((data, ctx) => {
    const missing = getMissingBodySections(data.body);
    if (missing.length > 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["body"],
        message: `Missing required template section(s): ${missing.join(", ")}`,
      });
    }
  });

export type PublishSkillInput = z.infer<typeof publishSkillSchema>;

const LEGACY_CATEGORY_MAP: Record<string, SkillCategory> = {
  "frontend-design": "design-ui",
  engineering: "code-review",
  productivity: "writing-content",
};

function inferCategoryFromSlug(slug: string): SkillCategory {
  if (
    /postgres|sql|supabase|clickhouse|database|schema-migration|analytics|conversion-tracking|attribution|instrument-feature|data-intensive|data-fetching|prisma|neon-postgres|neon-realtime/.test(
      slug,
    )
  ) {
    return "data";
  }
  if (
    /vercel-cli|workers-best-practices|nextjs-on-cloudflare|durable-objects|actions-auditor|docker|ci-cd|observability|eas-workflows|k8s-manifest|helm-chart|gitops|github-actions|terraform(?!-test)|release-it/.test(
      slug,
    )
  ) {
    return "cloud-devops";
  }
  if (
    /ui-ux|design-system|web-design|taste-skill|taste-image|impeccable|unslop|happy-path|unhappy-paths|accessibility-audit|design-review|design-motion|og-viral|expo-native-ui|tailwind/.test(
      slug,
    )
  ) {
    return "design-ui";
  }
  if (
    /react|remotion|composition-patterns|web-perf|vercel-optimize|vite(?!st)|nuxt|vue(?!-testing)|pinia|unocss|expo-router|performance-optimization|nextjs-app-router|svelte|typescript-advanced|modern-javascript/.test(
      slug,
    )
  ) {
    return "frontend-web";
  }
  if (
    /debug(?!ging-and-error)|tdd|test-driven|verification|diagnosing-bugs|flow-test|benchmark|canary|build-check|workers-profiling|vitest|browser-testing|vue-testing|testing-patterns|terraform-test|find-bugs|doubt-driven/.test(
      slug,
    )
  ) {
    return "testing-qa";
  }
  if (
    /code-review|worktree|ci-audit|code-improver|pr-improver|mp-pr|complexity-killer|karpathy|code-simplification|debugging-and-error|clean-code|legacy-code|archify-pr|django-perf|python-type-safety|refactoring/.test(
      slug,
    )
  ) {
    return "code-review";
  }
  if (
    /security|secrets|keybox|agent-browser|gstack-careful|audit-context|code-maturity|secure-workflow|better-auth|neon-auth|skill-scanner/.test(
      slug,
    )
  ) {
    return "security";
  }
  if (
    /ai-|prompt|council|debate|verdict|agents-sdk|skill-creator|skill-improver|context-optimization|memory-systems|multi-agent-patterns|tool-design/.test(
      slug,
    )
  ) {
    return "ai-agents";
  }
  if (
    /saas-|ios-|arch|domain-modeling|domain-driven|improve-codebase|codebase-design|api-and-interface|deprecation-and-migration|api-design|microservices|openapi|nodejs-backend|fastapi|async-python|go-concurrency|rust-async|stripe-|first-principles|philosophy-of-software|systems-thinking|system-design/.test(
      slug,
    )
  ) {
    return "architecture";
  }
  if (
    /seo|aso|ab-testing|cro|churn|cold-email|competitor|community-marketing|launch-review/.test(
      slug,
    )
  ) {
    return "growth-seo";
  }
  if (
    /readme|analogy|indie-|humanizer|taste-copywriting|copywriting|content-strategy|md2wechat/.test(
      slug,
    )
  ) {
    return "writing-content";
  }
  return "workflow";
}

function inferAuthorFromSlug(slug: string): string {
  if (
    [
      "brainstorming",
      "systematic-debugging",
      "test-driven-development",
      "verification-before-completion",
      "writing-plans",
      "executing-plans",
      "requesting-code-review",
      "using-git-worktrees",
    ].includes(slug)
  ) {
    return "obra/superpowers";
  }
  if (
    [
      "api-and-interface-design",
      "browser-testing-with-devtools",
      "ci-cd-and-automation",
      "code-review-and-quality",
      "code-simplification",
      "debugging-and-error-recovery",
      "deprecation-and-migration",
      "git-workflow-and-versioning",
      "observability-and-instrumentation",
      "performance-optimization",
      "spec-driven-development",
      "security-and-hardening",
      "doubt-driven-development",
      "constraint-driven-development",
    ].includes(slug)
  ) {
    return "addyosmani/agent-skills";
  }
  if (["archify", "archify-pr"].includes(slug)) return "tt-a1i/archify";
  if (slug === "security-audit") return "cloudflare/security-audit-skill";
  if (["vite", "vitest", "nuxt", "vue", "pinia", "unocss", "pnpm"].includes(slug)) {
    return "antfu/skills";
  }
  if (
    ["vue-best-practices", "vue-router-best-practices", "vue-testing-best-practices"].includes(slug)
  ) {
    return "vuejs-ai/skills";
  }
  if (
    [
      "docker-build-strategies",
      "docker-compose-patterns",
      "docker-project-foundations",
      "docker-destructive-guardrails",
    ].includes(slug)
  ) {
    return "docker/skills";
  }
  if (["better-auth-best-practices", "better-auth-security"].includes(slug)) {
    return "better-auth/skills";
  }
  if (["expo-router", "expo-native-ui", "expo-data-fetching", "eas-workflows"].includes(slug)) {
    return "expo/skills";
  }
  if (
    [
      "clean-architecture",
      "clean-code",
      "designing-data-intensive-applications",
      "domain-driven-design",
      "working-effectively-with-legacy-code",
      "a-philosophy-of-software-design",
      "the-pragmatic-programmer",
      "refactoring",
      "release-it",
    ].includes(slug)
  ) {
    return "ciembor/agent-rules-books";
  }
  if (slug === "first-principles") return "awesome-skills/first-principles-skill";
  if (slug === "systems-thinking") return "d-wwei/systems-thinking";
  if (slug === "system-design") return "pinchen147/system-design-skill";
  if (
    ["context-optimization", "memory-systems", "multi-agent-patterns", "tool-design"].includes(slug)
  ) {
    return "muratcankoylan/context-engineering";
  }
  if (slug.startsWith("prisma-")) return "prisma/skills";
  if (slug.startsWith("neon-")) return "neondatabase/agent-skills";
  if (slug.startsWith("terraform-")) return "hashicorp/agent-skills";
  if (slug.startsWith("svelte-")) return "sveltejs/ai-tools";
  if (slug.startsWith("stripe-")) return "stripe/ai";
  if (
    [
      "find-bugs",
      "django-perf-review",
      "gha-security-review",
      "security-review",
      "skill-scanner",
    ].includes(slug)
  ) {
    return "getsentry/skills";
  }
  if (
    [
      "nextjs-app-router-patterns",
      "tailwind-design-system",
      "typescript-advanced-types",
      "nodejs-backend-patterns",
      "modern-javascript-patterns",
      "javascript-testing-patterns",
      "async-python-patterns",
      "fastapi-templates",
      "python-testing-patterns",
      "python-performance-optimization",
      "python-type-safety",
      "uv-package-manager",
      "go-concurrency-patterns",
      "rust-async-patterns",
      "k8s-manifest-generator",
      "k8s-security-policies",
      "helm-chart-scaffolding",
      "gitops-workflow",
      "github-actions-templates",
      "api-design-principles",
      "microservices-patterns",
      "openapi-spec-generation",
      "postgresql-table-design",
      "sql-optimization-patterns",
      "git-advanced-workflows",
    ].includes(slug)
  ) {
    return "wshobson/agents";
  }
  if (["improve-codebase-architecture", "domain-modeling"].includes(slug)) {
    return "mattpocock/skills";
  }
  if (["gstack-autoplan", "gstack-careful", "gstack-ci-audit"].includes(slug)) {
    return "garrytan/gstack";
  }
  if (["taste-skill", "taste-copywriting"].includes(slug)) return "Leonxlnx/taste-skill";
  if (slug === "impeccable") return "pbakaus/impeccable";
  if (["seo-audit", "ai-seo", "ab-testing", "churn-prevention"].includes(slug)) {
    return "coreyhaines31/marketingskills";
  }
  if (slug === "happy-path-audit") return "Trystan-SA";
  if (
    [
      "vercel-react-best-practices",
      "vercel-cli",
      "ai-sdk",
      "agent-browser",
      "find-skills",
      "web-design-guidelines",
      "composition-patterns",
      "react-native-skills",
    ].includes(slug)
  ) {
    return "vercel-labs";
  }
  if (slug === "skill-creator") return "anthropics";
  if (slug === "supabase-postgres-best-practices") return "supabase";
  if (["workers-best-practices", "agents-sdk", "web-perf"].includes(slug)) return "cloudflare";
  if (slug === "ui-ux-pro-max") return "nextlevelbuilder";
  if (slug === "remotion-best-practices") return "remotion-dev";
  if (slug === "seo-audit") return "coreyhaines31";
  if (slug === "humanizer" || slug === "humanizer-zh") return "community";
  return "Talljack";
}

function normalizeCategory(raw: string | undefined, fallbackSlug = ""): SkillCategory {
  const val = (raw || "").trim().toLowerCase();
  if ((SKILL_CATEGORIES as readonly string[]).includes(val)) {
    return val as SkillCategory;
  }
  if (val in LEGACY_CATEGORY_MAP) {
    return LEGACY_CATEGORY_MAP[val];
  }
  return fallbackSlug ? inferCategoryFromSlug(fallbackSlug) : "workflow";
}

function parseListValue(raw: string | undefined): string[] {
  if (!raw) return [];
  const trimmed = raw.trim();
  if (trimmed.startsWith("[") && trimmed.endsWith("]")) {
    return trimmed
      .slice(1, -1)
      .split(",")
      .map((s) => s.trim().replace(/^["']|["']$/g, ""))
      .filter(Boolean);
  }
  return trimmed
    .split(",")
    .map((s) => s.trim().replace(/^["']|["']$/g, ""))
    .filter(Boolean);
}

export function slugifyHeading(raw: string): string {
  return raw
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/[*_`~]/g, "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\u4e00-\u9fa5]+/g, "-")
    .replace(/^-|-$/g, "");
}

export function extractMarkdownHeadings(body: string): SkillHeading[] {
  const headings: SkillHeading[] = [];
  const seen = new Map<string, number>();
  let inCodeBlock = false;
  for (const line of body.replace(/\r\n/g, "\n").split("\n")) {
    if (line.trim().startsWith("```")) {
      inCodeBlock = !inCodeBlock;
      continue;
    }
    if (inCodeBlock) continue;
    const match = line.match(/^(#{1,4})\s+(.+)$/);
    if (!match) continue;
    const level = match[1].length;
    const rawText = match[2].trim();
    const baseId = slugifyHeading(rawText);
    if (!baseId) continue;
    const count = (seen.get(baseId) ?? 0) + 1;
    seen.set(baseId, count);
    const id = count === 1 ? baseId : `${baseId}-${count}`;
    if (level === 2 || level === 3) {
      const cleanText = rawText
        .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
        .replace(/[*_`]/g, "")
        .trim();
      headings.push({ id, text: cleanText || rawText, level });
    }
  }
  return headings;
}

export interface ParsedSkillMarkdown {
  name: string;
  description: string;
  category: SkillCategory;
  tags: string[];
  version: string;
  author: string;
  license: string;
  compatibility: string[];
  body: string;
  headings: SkillHeading[];
  wordCount: number;
}

export function parseSkillMarkdown(raw: string, fallbackSlug: string): ParsedSkillMarkdown {
  const normalized = raw.replace(/\r\n/g, "\n");
  const fmMatch = normalized.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);

  const meta: Record<string, string> = {};
  let body = normalized.trim();

  if (fmMatch) {
    const fmBlock = fmMatch[1];
    body = fmMatch[2].trim();
    let currentKey = "";
    for (const line of fmBlock.split("\n")) {
      const kv = line.match(/^([a-zA-Z0-9_-]+)\s*:\s*(.*)$/);
      if (kv) {
        currentKey = kv[1].trim().toLowerCase();
        const rawVal = kv[2].trim();
        meta[currentKey] = /^[>|][-+]?$/.test(rawVal) ? "" : rawVal.replace(/^["']|["']$/g, "");
      } else if (currentKey && /^\s+-\s+(.+)$/.test(line)) {
        const item = line
          .replace(/^\s+-\s+/, "")
          .trim()
          .replace(/^["']|["']$/g, "");
        meta[currentKey] = meta[currentKey] ? `${meta[currentKey]},${item}` : item;
      } else if (currentKey && /^\s+\S/.test(line)) {
        meta[currentKey] = meta[currentKey]
          ? `${meta[currentKey]} ${line.trim()}`.trim()
          : line.trim();
      }
    }
  }

  const name = meta.name || fallbackSlug;
  const description =
    meta.description ||
    body
      .split("\n")
      .find((l) => l.trim() && !l.trim().startsWith("#"))
      ?.trim()
      .slice(0, 180) ||
    `Agent skill: ${name}`;
  const category = normalizeCategory(meta.category, fallbackSlug);
  const tags = parseListValue(meta.tags);
  const version = meta.version || "1.0.0";
  const author = meta.author || inferAuthorFromSlug(fallbackSlug);
  const license = meta.license || "MIT";
  const compatibility = parseListValue(meta.compatibility);
  const effectiveCompat =
    compatibility.length > 0 ? compatibility : ["Claude Code", "Codex", "Antigravity"];

  const headings = extractMarkdownHeadings(body);
  const wordCount = body.split(/\s+/).filter(Boolean).length;

  return {
    name,
    description,
    category,
    tags: tags.length > 0 ? tags : [category],
    version,
    author,
    license,
    compatibility: effectiveCompat,
    body,
    headings,
    wordCount,
  };
}

export function buildSkillMarkdown(input: PublishSkillInput): string {
  const escapeYaml = (v: string) => v.replace(/"/g, '\\"').replace(/\n+/g, " ").trim();
  const tagsList = input.tags.map((t) => `"${escapeYaml(t)}"`).join(", ");
  const compatList = input.compatibility.map((c) => `"${escapeYaml(c)}"`).join(", ");

  return [
    "---",
    `name: "${escapeYaml(input.name)}"`,
    `description: "${escapeYaml(input.description)}"`,
    `category: "${input.category}"`,
    `version: "${escapeYaml(input.version)}"`,
    `author: "${escapeYaml(input.author)}"`,
    `license: "${escapeYaml(input.license)}"`,
    `tags: [${tagsList}]`,
    `compatibility: [${compatList}]`,
    "---",
    "",
    input.body.trim(),
    "",
  ].join("\n");
}

export function formatCliSkillArg(nameOrSlug: string): string {
  const clean = nameOrSlug.trim().replace(/"/g, '\\"');
  return /[\s"'$&|;<>()`]/.test(clean) ? `"${clean}"` : clean;
}

export function matchesSkillSearchQuery(haystack: string, rawQuery: string): boolean {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return true;
  const hay = haystack.toLowerCase();
  if (hay.includes(q)) return true;
  const compactQ = q.replace(/\s+/g, "");
  if (compactQ.length >= 2 && hay.replace(/\s+/g, "").includes(compactQ)) {
    return true;
  }
  const tokens = q.split(/\s+/).filter(Boolean);
  return tokens.length > 1 && tokens.every((tok) => hay.includes(tok));
}

export function buildBatchInstallCommand(githubRepo: string, namesOrSlugs: string[]): string {
  const unique = Array.from(new Set(namesOrSlugs.map((s) => s.trim()).filter(Boolean)));
  if (unique.length === 0) return `npx skills add ${githubRepo}`;
  const args = unique.map(formatCliSkillArg).join(" ");
  return `npx skills add ${githubRepo} --skill ${args}`;
}

export function buildInstallCommands(params: {
  slug: string;
  skillName?: string;
  githubRepo: string;
  branch: string;
  skillsPath: string;
  appUrl: string;
}): SkillInstallCommands {
  const { slug, skillName, githubRepo, branch, skillsPath, appUrl } = params;
  const cleanAppUrl = appUrl.replace(/\/+$/, "");
  const rawUrl = `${cleanAppUrl}/api/skills/${slug}/raw`;
  const githubRawUrl = `https://raw.githubusercontent.com/${githubRepo}/${branch}/${skillsPath}/${slug}/SKILL.md`;
  const cliTarget = formatCliSkillArg(skillName || slug);

  return {
    curlLocal: `mkdir -p ~/.agents/skills/${slug} && curl -fsSL "${githubRawUrl}" -o ~/.agents/skills/${slug}/SKILL.md`,
    npxSkills: `npx skills add ${githubRepo} --skill ${cliTarget}`,
    rawUrl,
    gitSparse: `git clone --depth 1 --filter=blob:none --sparse https://github.com/${githubRepo}.git /tmp/skill-market && cd /tmp/skill-market && git sparse-checkout set ${skillsPath}/${slug}`,
  };
}

export function computeSkillHotScore(params: {
  wordCount: number;
  fileCount: number;
  featured: boolean;
  installCopies: number;
  upvotes: number;
}): number {
  const depthScore = Math.min(40, Math.round(params.wordCount / 40));
  const assetScore = Math.min(25, Math.max(0, params.fileCount - 1) * 10);
  const featuredBonus = params.featured ? 25 : 0;
  const liveScore = params.installCopies * 3 + params.upvotes * 5;
  return depthScore + assetScore + featuredBonus + liveScore;
}

export function buildCommunityBranchName(slug: string, now = Date.now()): string {
  const stamp = Math.floor(now / 1000).toString(36);
  return `community/${slug}-${stamp}`;
}

export function buildSubmissionPrPayload(
  input: PublishSkillInput,
  filePath: string,
): { title: string; body: string } {
  const tagsLine = input.tags.length > 0 ? input.tags.map((t) => `\`${t}\``).join(", ") : "none";
  const title = `feat(skills): submit ${input.slug} (${input.name})`;
  const body = [
    "## Community Skill Submission",
    "",
    `- **Slug**: \`${input.slug}\``,
    `- **Name**: ${input.name}`,
    `- **Author**: ${input.author}`,
    `- **Category**: \`${input.category}\``,
    `- **Version**: \`${input.version}\``,
    `- **Tags**: ${tagsLine}`,
    ...(input.sourceUrl ? [`- **Source URL**: ${input.sourceUrl}`] : []),
    `- **File**: \`${filePath}\``,
    "",
    "### Description",
    input.description,
    "",
    "### Maintainer Review Checklist",
    "- [ ] Verify `SKILL.md` frontmatter and instructions are clear and accurate",
    "- [ ] Confirm no secrets, private paths, or malicious commands are included",
    "- [ ] Merge to automatically publish to SkillMarket",
  ].join("\n");

  return { title, body };
}

export interface ResolvedImportTarget {
  rawUrls: string[];
  inferredSlug: string;
  inferredAuthor?: string;
}

const PRIVATE_HOST_REGEX =
  /^(localhost|127\.|10\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.|0\.0\.0\.0|\[::1\]|::1)/i;

function sanitizeSlugCandidate(raw: string): string {
  const cleaned = raw
    .toLowerCase()
    .replace(/\.md$/i, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64);
  return SKILL_SLUG_REGEX.test(cleaned) ? cleaned : "imported-skill";
}

export function resolveSkillImportUrl(rawUrl: string): ResolvedImportTarget | null {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    return null;
  }

  if (parsed.protocol !== "https:") return null;
  const host = parsed.hostname.toLowerCase();
  if (
    !host ||
    PRIVATE_HOST_REGEX.test(host) ||
    host.endsWith(".local") ||
    host.endsWith(".internal")
  ) {
    return null;
  }

  const segments = parsed.pathname.split("/").filter(Boolean);

  if (host === "github.com" && segments.length >= 2) {
    const [owner, repo, kind, branch, ...rest] = segments;
    const inferredAuthor = `@${owner}`;

    if (kind === "blob" && branch && rest.length > 0) {
      const filePath = rest.join("/");
      const slugSource =
        rest.length >= 2 && rest[rest.length - 1].toLowerCase() === "skill.md"
          ? rest[rest.length - 2]
          : rest[rest.length - 1];
      return {
        rawUrls: [`https://raw.githubusercontent.com/${owner}/${repo}/${branch}/${filePath}`],
        inferredSlug: sanitizeSlugCandidate(slugSource),
        inferredAuthor,
      };
    }

    if (kind === "tree" && branch && rest.length > 0) {
      const dirPath = rest.join("/");
      const slugSource = rest[rest.length - 1];
      return {
        rawUrls: [
          `https://raw.githubusercontent.com/${owner}/${repo}/${branch}/${dirPath}/SKILL.md`,
        ],
        inferredSlug: sanitizeSlugCandidate(slugSource),
        inferredAuthor,
      };
    }

    // Repo root URL: try main/SKILL.md then master/SKILL.md
    if (segments.length === 2) {
      return {
        rawUrls: [
          `https://raw.githubusercontent.com/${owner}/${repo}/main/SKILL.md`,
          `https://raw.githubusercontent.com/${owner}/${repo}/master/SKILL.md`,
        ],
        inferredSlug: sanitizeSlugCandidate(repo),
        inferredAuthor,
      };
    }
  }

  if (host === "raw.githubusercontent.com" && segments.length >= 4) {
    const [owner, _repo, _branch, ...rest] = segments;
    const slugSource =
      rest.length >= 2 && rest[rest.length - 1].toLowerCase() === "skill.md"
        ? rest[rest.length - 2]
        : rest[rest.length - 1];
    return {
      rawUrls: [parsed.toString()],
      inferredSlug: sanitizeSlugCandidate(slugSource),
      inferredAuthor: `@${owner}`,
    };
  }

  // Generic HTTPS raw markdown URL (e.g. /api/skills/<slug>/raw or direct .md link)
  const lastSeg = segments[segments.length - 1] || "imported-skill";
  const prevSeg = segments[segments.length - 2];
  const slugSource =
    (lastSeg.toLowerCase() === "raw" || lastSeg.toLowerCase() === "skill.md") && prevSeg
      ? prevSeg
      : lastSeg;

  return {
    rawUrls: [parsed.toString()],
    inferredSlug: sanitizeSlugCandidate(slugSource),
  };
}
