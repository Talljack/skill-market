import { buildBatchInstallCommand, type SkillSummary } from "./parser.ts";

export interface SkillPackDefinition {
  id: string;
  title: { zh: string; en: string };
  subtitle: { zh: string; en: string };
  slugs: readonly string[];
}

export const SKILL_PACKS: readonly SkillPackDefinition[] = [
  {
    id: "nextjs-fullstack",
    title: {
      zh: "全栈 Next.js 必备包",
      en: "Next.js Full-Stack Pack",
    },
    subtitle: {
      zh: "App Router + React 性能 + Tailwind v4 + Supabase Postgres + Better Auth",
      en: "App Router, React performance, Tailwind v4, Postgres, and Better Auth",
    },
    slugs: [
      "vercel-react-best-practices",
      "nextjs-app-router-patterns",
      "typescript-advanced-types",
      "tailwind-design-system",
      "supabase-postgres-best-practices",
      "better-auth-best-practices",
    ],
  },
  {
    id: "anti-slop-design",
    title: {
      zh: "反 AI 味高审美设计包",
      en: "Anti-Slop Taste Design Pack",
    },
    subtitle: {
      zh: "Taste 艺术指导 + Impeccable 界面打磨 + UI/UX 智库 + Web 界面规范",
      en: "Taste art direction, Impeccable polish, UI/UX intelligence, and HIG checks",
    },
    slugs: ["taste-skill", "impeccable", "ui-ux-pro-max", "web-design-guidelines", "unslop"],
  },
  {
    id: "architecture-mastery",
    title: {
      zh: "第一性原理与硬核架构包",
      en: "First-Principles Architecture Pack",
    },
    subtitle: {
      zh: "第一性原理 + 软件设计哲学 + 容量系统设计 + Archify 架构图 + 系统化排障",
      en: "First principles, deep modules, system design math, Archify, and debugging",
    },
    slugs: [
      "first-principles",
      "a-philosophy-of-software-design",
      "system-design",
      "api-and-interface-design",
      "archify",
      "systematic-debugging",
    ],
  },
  {
    id: "indie-growth",
    title: {
      zh: "独立开发出海与增长包",
      en: "Indie Launch & Growth Pack",
    },
    subtitle: {
      zh: "SaaS 增长闭环 + AI SEO/GEO + 高转化 README + 去 AI 味写作 + CRO",
      en: "SaaS growth loop, AI SEO/GEO, high-converting READMEs, Humanizer, and CRO",
    },
    slugs: [
      "saas-indie-growth-playbook",
      "ai-seo",
      "seo-audit",
      "product-readme-writer",
      "humanizer-zh",
      "cro",
    ],
  },
] as const;

export function resolveSkillPackCommand(
  pack: SkillPackDefinition,
  allSkills: SkillSummary[],
  githubRepo: string,
): { matched: SkillSummary[]; command: string } {
  const bySlug = new Map(allSkills.map((s) => [s.slug, s]));
  const matched = pack.slugs
    .map((slug) => bySlug.get(slug))
    .filter((s): s is SkillSummary => Boolean(s));
  const cliTargets = matched.map((s) => s.name || s.slug);
  return {
    matched,
    command: buildBatchInstallCommand(githubRepo, cliTargets),
  };
}
