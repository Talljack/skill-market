#!/usr/bin/env node
/**
 * Daily Skill Discovery Script (GitHub Search + DeepSeek Evaluation)
 *
 * Discovers trending / high-star developer Agent Skills (`SKILL.md`) on GitHub,
 * deduplicates against existing `skills/` and `data/skill-candidates.json`,
 * evaluates each candidate via DeepSeek (`deepseek-chat`), and appends
 * high-signal pending candidates to `data/skill-candidates.json` for `/admin` review.
 *
 * Env vars:
 * - GITHUB_TOKEN: GitHub PAT or Actions GITHUB_TOKEN (recommended for search rate limits)
 * - DEEPSEEK_API_KEY: DeepSeek API key (https://platform.deepseek.com)
 * - DEEPSEEK_BASE_URL: optional override (default https://api.deepseek.com)
 * - DEEPSEEK_MODEL: optional override (default deepseek-chat)
 * - MAX_NEW_CANDIDATES: max new pending items per run (default 8)
 */

import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const SKILLS_DIR = path.join(ROOT, "skills");
const CANDIDATES_FILE = path.join(ROOT, "data", "skill-candidates.json");

const VALID_CATEGORIES = [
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
];

const SEARCH_QUERIES = [
  '"SKILL.md" stars:>500',
  '"agent skills" developer OR engineering stars:>500',
  '"npx skills add" stars:>200',
];

const EXCLUDED_REPOS = new Set([
  "Talljack/skill-market",
  "talljack81/skill-market",
  "anthropics/skills",
]);

const DRY_RUN = process.argv.includes("--dry-run");
const MAX_NEW = Math.max(1, Math.min(20, Number(process.env.MAX_NEW_CANDIDATES || 8)));
const GITHUB_TOKEN = process.env.GITHUB_TOKEN?.trim() || "";
const DEEPSEEK_API_KEY = process.env.DEEPSEEK_API_KEY?.trim() || "";
const DEEPSEEK_BASE_URL = (process.env.DEEPSEEK_BASE_URL || "https://api.deepseek.com").replace(
  /\/+$/,
  "",
);
const DEEPSEEK_MODEL = process.env.DEEPSEEK_MODEL?.trim() || "deepseek-chat";

function slugify(input) {
  return String(input || "")
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 64);
}

function ghHeaders() {
  const headers = {
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
    "User-Agent": "SkillMarket-Daily-Discovery",
  };
  if (GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${GITHUB_TOKEN}`;
  }
  return headers;
}

async function fetchJson(url, headers = {}) {
  const res = await fetch(url, { headers });
  if (!res.ok) {
    console.warn(`[warn] ${res.status} for ${url}`);
    return null;
  }
  return await res.json();
}

async function fetchText(url) {
  const res = await fetch(url, {
    headers: { "User-Agent": "SkillMarket-Daily-Discovery" },
  });
  if (!res.ok) return null;
  return await res.text();
}

function loadExistingSlugs() {
  if (!fs.existsSync(SKILLS_DIR)) return new Set();
  return new Set(
    fs
      .readdirSync(SKILLS_DIR, { withFileTypes: true })
      .filter((d) => d.isDirectory())
      .map((d) => d.name.toLowerCase()),
  );
}

function loadCandidateStore() {
  if (!fs.existsSync(CANDIDATES_FILE)) {
    return { updatedAt: new Date().toISOString(), candidates: [] };
  }
  try {
    const raw = JSON.parse(fs.readFileSync(CANDIDATES_FILE, "utf8"));
    return {
      updatedAt: raw.updatedAt || new Date().toISOString(),
      candidates: Array.isArray(raw.candidates) ? raw.candidates : [],
    };
  } catch {
    return { updatedAt: new Date().toISOString(), candidates: [] };
  }
}

function extractFrontmatter(markdown) {
  const match = markdown.replace(/\r\n/g, "\n").match(/^---\n([\s\S]*?)\n---\n?/);
  if (!match) return { name: "", description: "" };
  const block = match[1];
  const name = block.match(/^name:\s*["']?([^"'\n]+)["']?/m)?.[1]?.trim() || "";
  const description = block.match(/^description:\s*["']?([^"'\n]+)["']?/m)?.[1]?.trim() || "";
  return { name, description };
}

async function searchCandidateRepos() {
  const repoMap = new Map();
  for (const query of SEARCH_QUERIES) {
    const url = `https://api.github.com/search/repositories?q=${encodeURIComponent(query)}&sort=stars&order=desc&per_page=15`;
    const data = await fetchJson(url, ghHeaders());
    if (!data?.items) continue;
    for (const repo of data.items) {
      if (!repo.full_name || EXCLUDED_REPOS.has(repo.full_name)) continue;
      if (repo.archived || repo.disabled) continue;
      if (!repoMap.has(repo.full_name)) {
        repoMap.set(repo.full_name, {
          fullName: repo.full_name,
          stars: repo.stargazers_count || 0,
          defaultBranch: repo.default_branch || "main",
          description: repo.description || "",
          htmlUrl: repo.html_url,
        });
      }
    }
  }
  return Array.from(repoMap.values()).sort((a, b) => b.stars - a.stars);
}

async function inspectRepoSkills(repo, seenSlugs, seenUrls) {
  const treeUrl = `https://api.github.com/repos/${repo.fullName}/git/trees/${encodeURIComponent(repo.defaultBranch)}?recursive=1`;
  const tree = await fetchJson(treeUrl, ghHeaders());
  if (!tree?.tree) return [];

  const skillPaths = tree.tree
    .filter(
      (item) =>
        item.type === "blob" &&
        /(^|\/)SKILL\.md$/i.test(item.path) &&
        !item.path.includes("node_modules/") &&
        !item.path.includes("template/") &&
        !item.path.includes("examples/") &&
        !item.path.includes("bench/"),
    )
    .slice(0, 6);

  const found = [];
  for (const item of skillPaths) {
    const parts = item.path.split("/");
    const rawSlug =
      parts.length >= 2 ? parts[parts.length - 2] : repo.fullName.split("/")[1] || "skill";
    const slug = slugify(rawSlug);
    if (!slug || slug.length < 2 || seenSlugs.has(slug)) continue;

    const sourceUrl = `https://raw.githubusercontent.com/${repo.fullName}/${repo.defaultBranch}/${item.path}`;
    if (seenUrls.has(sourceUrl)) continue;

    const rawMarkdown = await fetchText(sourceUrl);
    if (!rawMarkdown || rawMarkdown.length < 300) continue;

    const fm = extractFrontmatter(rawMarkdown);
    found.push({
      slug,
      name: fm.name || slug,
      repo: repo.fullName,
      repoUrl: repo.htmlUrl,
      stars: repo.stars,
      sourceUrl,
      rawPreview: rawMarkdown.slice(0, 1200),
      description: fm.description || repo.description,
    });
  }
  return found;
}

async function evaluateWithDeepSeek(candidates) {
  if (!DEEPSEEK_API_KEY) {
    console.log("[info] DEEPSEEK_API_KEY not set; using deterministic fallback scoring.");
    return candidates.map((c) => ({
      ...c,
      approvedForQueue: true,
      qualityScore: Math.min(92, 65 + Math.round(Math.log10(Math.max(10, c.stars)) * 6)),
      category: "workflow",
      summaryZh: `来自 ${c.repo}（${c.stars}★）的热门开发 Skill：${c.description.slice(0, 100)}`,
      summaryEn: `Popular developer skill from ${c.repo} (${c.stars}★): ${c.description.slice(0, 120)}`,
      tags: [c.slug.split("-")[0] || "dev", "github"],
    }));
  }

  const systemPrompt = `You are a senior software engineering curator for SkillMarket (an AI Agent Skills directory for developers).
Evaluate each candidate SKILL.md and return STRICT JSON:
{
  "evaluations": [
    {
      "slug": "exact-slug-from-input",
      "keep": true,
      "qualityScore": 85,
      "category": "one of: ${VALID_CATEGORIES.join(", ")}",
      "summaryZh": "一句精炼中文推荐理由（40-80字，说明它解决什么开发痛点）",
      "summaryEn": "One crisp English summary (15-30 words)",
      "tags": ["tag1", "tag2", "tag3"]
    }
  ]
}
Rules:
- Reject spam, empty templates, promotional fluff, or non-actionable prompts (keep: false, qualityScore < 65).
- Prefer concrete, practical developer skills (frontend, backend, DevOps, security, testing, architecture, data, AI agents).
- category MUST be strictly one of the 12 allowed slugs.`;

  const payload = candidates.map((c) => ({
    slug: c.slug,
    name: c.name,
    repo: c.repo,
    stars: c.stars,
    description: c.description,
    preview: c.rawPreview.slice(0, 900),
  }));

  const res = await fetch(`${DEEPSEEK_BASE_URL}/chat/completions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${DEEPSEEK_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: DEEPSEEK_MODEL,
      temperature: 0.2,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: JSON.stringify({ candidates: payload }) },
      ],
    }),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`DeepSeek API error (${res.status}): ${err.slice(0, 300)}`);
  }

  const json = await res.json();
  const content = json.choices?.[0]?.message?.content;
  const parsed = JSON.parse(content || "{}");
  const evalMap = new Map(
    (Array.isArray(parsed.evaluations) ? parsed.evaluations : []).map((e) => [e.slug, e]),
  );

  return candidates
    .map((c) => {
      const ev = evalMap.get(c.slug);
      if (!ev || ev.keep === false) return null;
      const category = VALID_CATEGORIES.includes(ev.category) ? ev.category : "workflow";
      const qualityScore = Math.max(0, Math.min(100, Number(ev.qualityScore) || 70));
      if (qualityScore < 70) return null;
      return {
        ...c,
        qualityScore,
        category,
        summaryZh: String(ev.summaryZh || c.description).slice(0, 200),
        summaryEn: String(ev.summaryEn || c.description).slice(0, 220),
        tags: Array.isArray(ev.tags)
          ? ev.tags
              .map((t) => slugify(t))
              .filter(Boolean)
              .slice(0, 5)
          : [category],
      };
    })
    .filter(Boolean);
}

async function main() {
  const existingSlugs = loadExistingSlugs();
  const store = loadCandidateStore();
  const seenSlugs = new Set([
    ...existingSlugs,
    ...store.candidates.map((c) => String(c.slug || "").toLowerCase()),
  ]);
  const seenUrls = new Set(store.candidates.map((c) => c.sourceUrl));

  console.log(
    `[discover] Existing skills: ${existingSlugs.size}, existing candidates: ${store.candidates.length}`,
  );

  const repos = await searchCandidateRepos();
  console.log(`[discover] Found ${repos.length} candidate repositories on GitHub.`);

  const rawCandidates = [];
  for (const repo of repos) {
    if (rawCandidates.length >= MAX_NEW * 3) break;
    const found = await inspectRepoSkills(repo, seenSlugs, seenUrls);
    for (const item of found) {
      seenSlugs.add(item.slug);
      seenUrls.add(item.sourceUrl);
      rawCandidates.push(item);
      if (rawCandidates.length >= MAX_NEW * 3) break;
    }
  }

  console.log(`[discover] Extracted ${rawCandidates.length} new SKILL.md candidates.`);
  if (rawCandidates.length === 0) {
    console.log("[discover] No new candidates found today.");
    return;
  }

  const evaluated = await evaluateWithDeepSeek(rawCandidates);
  const top = evaluated.sort((a, b) => b.qualityScore - a.qualityScore).slice(0, MAX_NEW);

  const nowIso = new Date().toISOString();
  const batchStamp = Date.now().toString(36);
  const existingIds = new Set(store.candidates.map((c) => c.id));
  const seenBatchSlugs = new Set();
  const newEntries = top
    .filter((item) => {
      const slugKey = String(item.slug || "").toLowerCase();
      if (!slugKey || seenBatchSlugs.has(slugKey)) return false;
      seenBatchSlugs.add(slugKey);
      return true;
    })
    .map((item, idx) => {
      let id = `${item.slug}-${batchStamp}`;
      if (existingIds.has(id)) id = `${item.slug}-${batchStamp}-${idx}`;
      existingIds.add(id);
      return {
        id,
        slug: item.slug,
        name: item.name,
        repo: item.repo,
        repoUrl: item.repoUrl,
        stars: item.stars,
        sourceUrl: item.sourceUrl,
        category: item.category,
        qualityScore: item.qualityScore,
        summaryZh: item.summaryZh,
        summaryEn: item.summaryEn,
        tags: item.tags,
        rawPreview: item.rawPreview.slice(0, 700),
        status: "pending",
        discoveredAt: nowIso,
      };
    });

  console.log(`[discover] Selected ${newEntries.length} high-score candidates for /admin review.`);
  if (DRY_RUN) {
    console.log(JSON.stringify(newEntries, null, 2));
    return;
  }

  const nextStore = {
    updatedAt: nowIso,
    candidates: [...newEntries, ...store.candidates].slice(0, 200),
  };

  fs.mkdirSync(path.dirname(CANDIDATES_FILE), { recursive: true });
  fs.writeFileSync(CANDIDATES_FILE, `${JSON.stringify(nextStore, null, 2)}\n`, "utf8");
  console.log(`[discover] Updated ${CANDIDATES_FILE} successfully.`);
}

main().catch((err) => {
  console.error("[discover] Fatal error:", err);
  process.exit(1);
});
