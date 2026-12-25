#!/usr/bin/env node
/**
 * Daily MCP Server Discovery Script (GitHub Search + DeepSeek Evaluation)
 *
 * Discovers trending / high-star developer MCP Servers on GitHub,
 * deduplicates against `data/mcp-candidates.json`, evaluates each candidate
 * via DeepSeek (`deepseek-chat`), and appends high-signal pending MCP servers
 * to `data/mcp-candidates.json` for `/admin` (MCP Console) review.
 *
 * Env vars:
 * - GITHUB_TOKEN: GitHub PAT or Actions GITHUB_TOKEN
 * - DEEPSEEK_API_KEY: DeepSeek API key
 * - DEEPSEEK_BASE_URL: optional override (default https://api.deepseek.com)
 * - DEEPSEEK_MODEL: optional override (default deepseek-chat)
 * - MAX_NEW_MCP_CANDIDATES: max new pending MCP items per run (default 6)
 */

import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const MCP_CANDIDATES_FILE = path.join(ROOT, "data", "mcp-candidates.json");

const SEARCH_QUERIES = [
  "topic:mcp-server stars:>300",
  '"model context protocol" "mcp server" stars:>400',
  '"claude mcp add" OR "mcpServers" stars:>300',
];

const EXCLUDED_REPOS = new Set([
  "Talljack/skill-market",
  "talljack81/skill-market",
  "modelcontextprotocol/servers",
  "punkpeye/awesome-mcp-servers",
  "wong2/awesome-mcp-servers",
  "appcypher/awesome-mcp-servers",
]);

const DRY_RUN = process.argv.includes("--dry-run");
const MAX_NEW = Math.max(1, Math.min(15, Number(process.env.MAX_NEW_MCP_CANDIDATES || 6)));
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
    "User-Agent": "SkillMarket-MCP-Discovery",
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

async function fetchReadmePreview(fullName, branch) {
  for (const name of ["README.md", "readme.md"]) {
    const res = await fetch(
      `https://raw.githubusercontent.com/${fullName}/${encodeURIComponent(branch)}/${name}`,
      { headers: { "User-Agent": "SkillMarket-MCP-Discovery" } },
    );
    if (res.ok) {
      const text = await res.text();
      return text.slice(0, 1800);
    }
  }
  return "";
}

function loadStore() {
  if (!fs.existsSync(MCP_CANDIDATES_FILE)) {
    return { updatedAt: new Date().toISOString(), candidates: [] };
  }
  try {
    const raw = JSON.parse(fs.readFileSync(MCP_CANDIDATES_FILE, "utf8"));
    return {
      updatedAt: raw.updatedAt || new Date().toISOString(),
      candidates: Array.isArray(raw.candidates) ? raw.candidates : [],
    };
  } catch {
    return { updatedAt: new Date().toISOString(), candidates: [] };
  }
}

async function searchMcpRepos(seenRepos) {
  const repoMap = new Map();
  for (const query of SEARCH_QUERIES) {
    const url = `https://api.github.com/search/repositories?q=${encodeURIComponent(query)}&sort=stars&order=desc&per_page=15`;
    const data = await fetchJson(url, ghHeaders());
    if (!data?.items) continue;
    for (const repo of data.items) {
      if (!repo.full_name || EXCLUDED_REPOS.has(repo.full_name) || seenRepos.has(repo.full_name)) {
        continue;
      }
      if (repo.archived || repo.disabled) continue;
      if (/awesome-|list-of-/i.test(repo.name || "")) continue;
      if (!repoMap.has(repo.full_name)) {
        repoMap.set(repo.full_name, {
          slug: slugify(repo.name),
          name: repo.name,
          repo: repo.full_name,
          repoUrl: repo.html_url,
          stars: repo.stargazers_count || 0,
          defaultBranch: repo.default_branch || "main",
          description: repo.description || "",
          topics: Array.isArray(repo.topics) ? repo.topics.slice(0, 6) : [],
        });
      }
    }
  }
  return Array.from(repoMap.values()).sort((a, b) => b.stars - a.stars);
}

async function evaluateWithDeepSeek(candidates) {
  if (!DEEPSEEK_API_KEY) {
    console.log("[info] DEEPSEEK_API_KEY not set; using deterministic fallback scoring.");
    return candidates.map((c) => ({
      ...c,
      qualityScore: Math.min(92, 68 + Math.round(Math.log10(Math.max(10, c.stars)) * 5)),
      transport: /streamable|sse|http/i.test(c.readmePreview) ? "http" : "stdio",
      installCmd: `npx -y ${c.repo}`,
      summaryZh: `来自 ${c.repo}（${c.stars}★）的热门开源 MCP Server：${c.description.slice(0, 90)}`,
      summaryEn: `Popular MCP Server from ${c.repo} (${c.stars}★): ${c.description.slice(0, 120)}`,
      tags: c.topics.slice(0, 4).length > 0 ? c.topics.slice(0, 4) : ["mcp"],
    }));
  }

  const systemPrompt = `You are a senior AI developer tooling curator for SkillMarket.
Evaluate each GitHub MCP Server repository and return STRICT JSON:
{
  "evaluations": [
    {
      "repo": "exact owner/repo from input",
      "keep": true,
      "qualityScore": 86,
      "transport": "http or stdio",
      "installCmd": "exact 1-line install or run command extracted from README (e.g. 'claude mcp add ...' or 'npx -y @org/pkg')",
      "summaryZh": "一句精炼中文推荐理由（35-70字，说清它给 AI Agent 提供了什么真实工具能力）",
      "summaryEn": "One crisp English summary (15-28 words)",
      "tags": ["tag1", "tag2", "tag3"]
    }
  ]
}
Rules:
- Reject awesome-lists, empty boilerplates, spam, or unmaintained demos (keep: false, qualityScore < 70).
- Prefer practical developer MCP servers (browser, database, docs, code search, cloud, security, design, issue trackers).`;

  const payload = candidates.map((c) => ({
    repo: c.repo,
    name: c.name,
    stars: c.stars,
    description: c.description,
    topics: c.topics,
    readmePreview: c.readmePreview.slice(0, 1100),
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
  const parsed = JSON.parse(json.choices?.[0]?.message?.content || "{}");
  const evalMap = new Map(
    (Array.isArray(parsed.evaluations) ? parsed.evaluations : []).map((e) => [e.repo, e]),
  );

  return candidates
    .map((c) => {
      const ev = evalMap.get(c.repo);
      if (!ev || ev.keep === false) return null;
      const qualityScore = Math.max(0, Math.min(100, Number(ev.qualityScore) || 70));
      if (qualityScore < 72) return null;
      return {
        ...c,
        qualityScore,
        transport: ev.transport === "http" ? "http" : "stdio",
        installCmd: String(ev.installCmd || `npx -y ${c.repo}`).slice(0, 220),
        summaryZh: String(ev.summaryZh || c.description).slice(0, 200),
        summaryEn: String(ev.summaryEn || c.description).slice(0, 220),
        tags: Array.isArray(ev.tags)
          ? ev.tags
              .map((t) => slugify(t))
              .filter(Boolean)
              .slice(0, 4)
          : ["mcp"],
      };
    })
    .filter(Boolean);
}

async function main() {
  const store = loadStore();
  const seenRepos = new Set(store.candidates.map((c) => c.repo));
  console.log(`[discover-mcp] Existing MCP candidates: ${store.candidates.length}`);

  const repos = await searchMcpRepos(seenRepos);
  const shortlist = repos.slice(0, MAX_NEW * 3);
  console.log(`[discover-mcp] Found ${shortlist.length} candidate MCP repositories on GitHub.`);
  if (shortlist.length === 0) return;

  const enriched = await Promise.all(
    shortlist.map(async (r) => ({
      ...r,
      readmePreview: await fetchReadmePreview(r.repo, r.defaultBranch),
    })),
  );

  const evaluated = await evaluateWithDeepSeek(enriched);
  const top = evaluated.sort((a, b) => b.qualityScore - a.qualityScore).slice(0, MAX_NEW);

  const nowIso = new Date().toISOString();
  const newEntries = top.map((item) => ({
    id: `mcp-${item.slug}-${Date.now().toString(36)}`,
    slug: item.slug,
    name: item.name,
    repo: item.repo,
    repoUrl: item.repoUrl,
    stars: item.stars,
    transport: item.transport,
    installCmd: item.installCmd,
    qualityScore: item.qualityScore,
    summaryZh: item.summaryZh,
    summaryEn: item.summaryEn,
    tags: item.tags,
    status: "pending",
    discoveredAt: nowIso,
  }));

  console.log(`[discover-mcp] Selected ${newEntries.length} MCP server candidates.`);
  if (DRY_RUN) {
    console.log(JSON.stringify(newEntries, null, 2));
    return;
  }

  const nextStore = {
    updatedAt: nowIso,
    candidates: [...newEntries, ...store.candidates].slice(0, 150),
  };

  fs.mkdirSync(path.dirname(MCP_CANDIDATES_FILE), { recursive: true });
  fs.writeFileSync(MCP_CANDIDATES_FILE, `${JSON.stringify(nextStore, null, 2)}\n`, "utf8");
  console.log(`[discover-mcp] Updated ${MCP_CANDIDATES_FILE} successfully.`);
}

main().catch((err) => {
  console.error("[discover-mcp] Fatal error:", err);
  process.exit(1);
});
