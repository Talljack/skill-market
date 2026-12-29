import fs from "node:fs";
import path from "node:path";
import { siteConfig } from "../../config/site.ts";
import {
  buildCommunityBranchName,
  buildInstallCommands,
  buildSkillMarkdown,
  buildSubmissionPrPayload,
  CATEGORY_LABELS,
  computeSkillHotScore,
  matchesSkillSearchQuery,
  type PublishSkillInput,
  parseSkillMarkdown,
  SKILL_SLUG_REGEX,
  type SkillCategory,
  type SkillDetail,
  type SkillSummary,
} from "./parser.ts";

interface GitHubContentItem {
  name: string;
  path: string;
  sha: string;
  type: "file" | "dir";
  download_url?: string | null;
  content?: string;
  encoding?: string;
}

interface CacheEntry {
  skills: SkillDetail[];
  source: "github" | "local";
  syncedAt: string;
  expiresAt: number;
}

const CACHE_TTL_MS = 60 * 60 * 1000;
let registryCache: CacheEntry | null = null;

let cachedZhSummaries: Record<string, string> | null = null;
let cachedTimestamps: Record<string, string> | null = null;

function getZhSummariesMap(): Record<string, string> {
  if (cachedZhSummaries) return cachedZhSummaries;
  const p = path.join(process.cwd(), "data", "skill-summaries-zh.json");
  if (fs.existsSync(p)) {
    try {
      cachedZhSummaries = JSON.parse(fs.readFileSync(p, "utf8")) as Record<string, string>;
      return cachedZhSummaries;
    } catch {
      // ignore
    }
  }
  cachedZhSummaries = {};
  return cachedZhSummaries;
}

function getTimestampsMap(): Record<string, string> {
  if (cachedTimestamps) return cachedTimestamps;
  const p = path.join(process.cwd(), "data", "skill-timestamps.json");
  if (fs.existsSync(p)) {
    try {
      cachedTimestamps = JSON.parse(fs.readFileSync(p, "utf8")) as Record<string, string>;
      return cachedTimestamps;
    } catch {
      // ignore
    }
  }
  cachedTimestamps = {};
  return cachedTimestamps;
}

export function registerRuntimeSkillMeta(
  slug: string,
  meta: { summaryZh?: string; addedAt?: string },
): { summaries: Record<string, string>; timestamps: Record<string, string> } {
  const summaries = getZhSummariesMap();
  const timestamps = getTimestampsMap();
  if (meta.summaryZh?.trim()) {
    summaries[slug] = meta.summaryZh.trim();
  }
  if (meta.addedAt) {
    timestamps[slug] = meta.addedAt;
  }
  return { summaries, timestamps };
}

interface EngagementCounter {
  installCopies: number;
  upvotes: number;
}

const engagementStore = new Map<string, EngagementCounter>();

function getEngagement(slug: string): EngagementCounter {
  return engagementStore.get(slug) ?? { installCopies: 0, upvotes: 0 };
}

function isFeaturedSkill(slug: string): boolean {
  return (siteConfig.skillMarket.featuredSlugs as readonly string[]).includes(slug);
}

export function recordSkillEngagement(slug: string, action: "copy" | "upvote"): EngagementCounter {
  const prev = getEngagement(slug);
  const next: EngagementCounter = {
    installCopies: prev.installCopies + (action === "copy" ? 1 : 0),
    upvotes: prev.upvotes + (action === "upvote" ? 1 : 0),
  };
  engagementStore.set(slug, next);

  if (registryCache) {
    registryCache = {
      ...registryCache,
      skills: registryCache.skills.map((s) =>
        s.slug === slug
          ? {
              ...s,
              installCopies: next.installCopies,
              upvotes: next.upvotes,
              hotScore: computeSkillHotScore({
                wordCount: s.wordCount,
                fileCount: s.fileCount,
                featured: s.featured,
                installCopies: next.installCopies,
                upvotes: next.upvotes,
              }),
            }
          : s,
      ),
    };
  }
  return next;
}

export function getSkillMarketConfig() {
  const githubRepo =
    process.env.SKILL_MARKET_GITHUB_REPO?.trim() || siteConfig.skillMarket.githubRepo;
  const branch = process.env.SKILL_MARKET_GITHUB_BRANCH?.trim() || siteConfig.skillMarket.branch;
  const skillsPath =
    process.env.SKILL_MARKET_SKILLS_PATH?.trim() || siteConfig.skillMarket.skillsPath;
  const githubToken =
    process.env.GITHUB_TOKEN?.trim() || process.env.skill_gh_token?.trim() || undefined;
  const appUrl =
    process.env.NEXT_PUBLIC_APP_URL?.trim() || siteConfig.brand.domain || "http://localhost:3000";

  return {
    githubRepo,
    branch,
    skillsPath,
    githubToken,
    appUrl,
  };
}

export function invalidateSkillRegistryCache() {
  registryCache = null;
}

function getLocalSkillsRoot(): string {
  return path.join(process.cwd(), "skills");
}

function countNestedFilesLocal(dir: string, depth = 0): number {
  if (depth > 3 || !fs.existsSync(dir)) return 0;
  let total = 0;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith(".") || entry.name === "node_modules") continue;
    if (entry.isDirectory()) {
      total += countNestedFilesLocal(path.join(dir, entry.name), depth + 1);
    } else if (entry.isFile()) {
      total += 1;
    }
  }
  return total;
}

function loadLocalSkills(): SkillDetail[] {
  const root = getLocalSkillsRoot();
  if (!fs.existsSync(root)) return [];

  const cfg = getSkillMarketConfig();
  const entries = fs.readdirSync(root, { withFileTypes: true });
  const results: SkillDetail[] = [];

  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    const slug = entry.name;
    if (!SKILL_SLUG_REGEX.test(slug)) continue;

    const skillDir = path.join(root, slug);
    const skillMdPath = path.join(skillDir, "SKILL.md");
    if (!fs.existsSync(skillMdPath)) continue;

    const rawMarkdown = fs.readFileSync(skillMdPath, "utf8");
    const stat = fs.statSync(skillMdPath);
    const parsed = parseSkillMarkdown(rawMarkdown, slug);
    const files = fs
      .readdirSync(skillDir)
      .filter((f) => !f.startsWith("."))
      .sort();

    const engagement = getEngagement(slug);
    const featured = isFeaturedSkill(slug);
    const fileCount = Math.max(files.length, countNestedFilesLocal(skillDir));
    const zhMap = getZhSummariesMap();
    const tsMap = getTimestampsMap();
    const addedAt = tsMap[slug] || stat.mtime.toISOString();

    results.push({
      slug,
      name: parsed.name,
      description: parsed.description,
      descriptionZh: zhMap[slug],
      category: parsed.category,
      tags: parsed.tags,
      version: parsed.version,
      author: parsed.author,
      license: parsed.license,
      compatibility: parsed.compatibility,
      wordCount: parsed.wordCount,
      fileCount,
      featured,
      installCopies: engagement.installCopies,
      upvotes: engagement.upvotes,
      hotScore: computeSkillHotScore({
        wordCount: parsed.wordCount,
        fileCount,
        featured,
        installCopies: engagement.installCopies,
        upvotes: engagement.upvotes,
      }),
      source: "local",
      githubUrl: `https://github.com/${cfg.githubRepo}/tree/${cfg.branch}/${cfg.skillsPath}/${slug}`,
      rawPath: `/api/skills/${slug}/raw`,
      updatedAt: addedAt,
      addedAt,
      rawMarkdown,
      body: parsed.body,
      headings: parsed.headings,
      files,
      install: buildInstallCommands({
        slug,
        skillName: parsed.name,
        githubRepo: cfg.githubRepo,
        branch: cfg.branch,
        skillsPath: cfg.skillsPath,
        appUrl: cfg.appUrl,
      }),
    });
  }

  return results.sort((a, b) => a.name.localeCompare(b.name));
}

async function fetchGitHubJson<T>(url: string, token: string): Promise<T | null> {
  const res = await fetch(url, {
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      "User-Agent": "SkillMarket-Registry",
    },
    cache: "no-store",
  });
  if (!res.ok) return null;
  return (await res.json()) as T;
}

interface GitHubTreeItem {
  path: string;
  type: "blob" | "tree";
}

interface GitHubTreeResponse {
  tree?: GitHubTreeItem[];
  truncated?: boolean;
}

async function fetchRawGitHubText(url: string, token?: string): Promise<string | null> {
  const headers: Record<string, string> = {
    "User-Agent": "SkillMarket-Registry",
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  const res = await fetch(url, { headers, cache: "no-store" });
  if (!res.ok) return null;
  return await res.text();
}

async function loadGitHubSkills(): Promise<SkillDetail[] | null> {
  const cfg = getSkillMarketConfig();
  const token = cfg.githubToken;
  if (!token || !cfg.githubRepo.includes("/")) {
    return null;
  }

  // Single Git Trees API call discovers all skill directories & top-level files
  // without burning 2 REST API calls per skill.
  const treeUrl = `https://api.github.com/repos/${cfg.githubRepo}/git/trees/${encodeURIComponent(cfg.branch)}?recursive=1`;
  const treeData = await fetchGitHubJson<GitHubTreeResponse>(treeUrl, token);
  if (!treeData?.tree || !Array.isArray(treeData.tree)) return null;

  const prefix = `${cfg.skillsPath.replace(/^\/+|\/+$/g, "")}/`;
  const filesBySlug = new Map<string, Set<string>>();
  const blobCountBySlug = new Map<string, number>();
  const slugsWithSkillMd = new Set<string>();

  for (const item of treeData.tree) {
    if (!item.path.startsWith(prefix)) continue;
    const rel = item.path.slice(prefix.length);
    const parts = rel.split("/");
    const slug = parts[0];
    if (!slug || !SKILL_SLUG_REGEX.test(slug)) continue;
    if (parts.length < 2) continue;
    const topEntry = parts[1];
    if (!topEntry || topEntry.startsWith(".")) continue;

    let set = filesBySlug.get(slug);
    if (!set) {
      set = new Set<string>();
      filesBySlug.set(slug, set);
    }
    set.add(topEntry);
    if (item.type === "blob" && !parts.some((seg) => seg.startsWith("."))) {
      blobCountBySlug.set(slug, (blobCountBySlug.get(slug) ?? 0) + 1);
    }
    if (parts.length === 2 && topEntry === "SKILL.md" && item.type === "blob") {
      slugsWithSkillMd.add(slug);
    }
  }

  const slugs = Array.from(slugsWithSkillMd);
  if (slugs.length === 0) return null;

  const nowIso = new Date().toISOString();
  const results: SkillDetail[] = [];
  const BATCH_SIZE = 24;

  for (let i = 0; i < slugs.length; i += BATCH_SIZE) {
    const batch = slugs.slice(i, i + BATCH_SIZE);
    const fetched = await Promise.all(
      batch.map(async (slug): Promise<SkillDetail | null> => {
        const rawUrl = `https://raw.githubusercontent.com/${cfg.githubRepo}/${encodeURIComponent(cfg.branch)}/${cfg.skillsPath}/${slug}/SKILL.md`;
        const rawMarkdown = await fetchRawGitHubText(rawUrl, token);
        if (!rawMarkdown) return null;

        const parsed = parseSkillMarkdown(rawMarkdown, slug);
        const files = Array.from(filesBySlug.get(slug) ?? ["SKILL.md"]).sort();
        const engagement = getEngagement(slug);
        const featured = isFeaturedSkill(slug);
        const fileCount = Math.max(files.length, blobCountBySlug.get(slug) ?? files.length);
        const zhMap = getZhSummariesMap();
        const tsMap = getTimestampsMap();
        const addedAt = tsMap[slug] || nowIso;

        return {
          slug,
          name: parsed.name,
          description: parsed.description,
          descriptionZh: zhMap[slug],
          category: parsed.category,
          tags: parsed.tags,
          version: parsed.version,
          author: parsed.author,
          license: parsed.license,
          compatibility: parsed.compatibility,
          wordCount: parsed.wordCount,
          fileCount,
          featured,
          installCopies: engagement.installCopies,
          upvotes: engagement.upvotes,
          hotScore: computeSkillHotScore({
            wordCount: parsed.wordCount,
            fileCount,
            featured,
            installCopies: engagement.installCopies,
            upvotes: engagement.upvotes,
          }),
          source: "github",
          githubUrl: `https://github.com/${cfg.githubRepo}/tree/${cfg.branch}/${cfg.skillsPath}/${slug}`,
          rawPath: `/api/skills/${slug}/raw`,
          updatedAt: addedAt,
          addedAt,
          rawMarkdown,
          body: parsed.body,
          headings: parsed.headings,
          files,
          install: buildInstallCommands({
            slug,
            skillName: parsed.name,
            githubRepo: cfg.githubRepo,
            branch: cfg.branch,
            skillsPath: cfg.skillsPath,
            appUrl: cfg.appUrl,
          }),
        };
      }),
    );
    for (const item of fetched) {
      if (item) results.push(item);
    }
  }

  if (results.length === 0) return null;
  return results.sort((a, b) => a.name.localeCompare(b.name));
}

async function getAllSkillsInternal(refresh = false): Promise<CacheEntry> {
  if (!refresh && registryCache && Date.now() < registryCache.expiresAt) {
    return registryCache;
  }

  // Prefer local bundled skills for fast, zero-network cold starts; hit GitHub on explicit refresh or if local is absent.
  if (!refresh) {
    const local = loadLocalSkills();
    if (local.length > 0) {
      registryCache = {
        skills: local,
        source: "local",
        syncedAt: new Date().toISOString(),
        expiresAt: Date.now() + CACHE_TTL_MS,
      };
      return registryCache;
    }
  }

  try {
    const remote = await loadGitHubSkills();
    if (remote && remote.length > 0) {
      registryCache = {
        skills: remote,
        source: "github",
        syncedAt: new Date().toISOString(),
        expiresAt: Date.now() + CACHE_TTL_MS,
      };
      return registryCache;
    }
  } catch {
    // Fall back cleanly to local bundled skills
  }

  const local = loadLocalSkills();
  registryCache = {
    skills: local,
    source: "local",
    syncedAt: new Date().toISOString(),
    expiresAt: Date.now() + CACHE_TTL_MS,
  };
  return registryCache;
}

export interface ListSkillsOptions {
  q?: string;
  category?: string;
  tag?: string;
  featured?: boolean;
  sort?: "hot" | "recommended" | "new" | "name";
  refresh?: boolean;
}

export interface ListSkillsResult {
  skills: SkillSummary[];
  hotRanking: SkillSummary[];
  featuredSkills: SkillSummary[];
  total: number;
  categories: { id: SkillCategory; count: number }[];
  tags: string[];
  source: "github" | "local";
  repo: string;
  syncedAt: string;
}

export async function listSkills(options: ListSkillsOptions = {}): Promise<ListSkillsResult> {
  const entry = await getAllSkillsInternal(Boolean(options.refresh));
  const cfg = getSkillMarketConfig();

  const categoryCounts = new Map<SkillCategory, number>();
  const tagSet = new Set<string>();
  for (const s of entry.skills) {
    categoryCounts.set(s.category, (categoryCounts.get(s.category) ?? 0) + 1);
    for (const t of s.tags) tagSet.add(t);
  }

  const truncateDescription = (desc: string, maxLen = 280): string => {
    const clean = desc.trim();
    if (clean.length <= maxLen) return clean;
    const cut = clean.slice(0, maxLen);
    const lastSpace = cut.lastIndexOf(" ");
    return `${(lastSpace > maxLen * 0.6 ? cut.slice(0, lastSpace) : cut).trimEnd()}…`;
  };

  const toSummary = ({
    rawMarkdown: _r,
    body: _b,
    headings: _h,
    files: _f,
    install: _i,
    ...summary
  }: SkillDetail): SkillSummary => ({
    ...summary,
    description: truncateDescription(summary.description),
  });

  const allSummaries = entry.skills.map(toSummary);

  const hotRanking = [...allSummaries]
    .sort((a, b) => b.hotScore - a.hotScore || a.name.localeCompare(b.name))
    .slice(0, 6);

  const featuredOrder = siteConfig.skillMarket.featuredSlugs as readonly string[];
  const featuredSkills = allSummaries
    .filter((s) => s.featured)
    .sort((a, b) => featuredOrder.indexOf(a.slug) - featuredOrder.indexOf(b.slug));

  const q = options.q?.trim().toLowerCase() || "";
  const category = options.category?.trim().toLowerCase() || "";
  const tag = options.tag?.trim().toLowerCase() || "";

  const filtered = allSummaries.filter((skill) => {
    if (options.featured && !skill.featured) return false;
    if (category && category !== "all" && skill.category !== category) return false;
    if (tag && !skill.tags.some((t) => t.toLowerCase() === tag)) return false;
    if (q) {
      const catZh = CATEGORY_LABELS[skill.category]?.zh || "";
      const catEn = CATEGORY_LABELS[skill.category]?.en || "";
      const hay = `${skill.slug} ${skill.name} ${skill.author} ${skill.description} ${skill.descriptionZh || ""} ${skill.tags.join(" ")} ${skill.category} ${catZh} ${catEn}`;
      if (!matchesSkillSearchQuery(hay, q)) return false;
    }
    return true;
  });

  const sortMode = options.sort ?? "hot";
  const sorted = [...filtered].sort((a, b) => {
    if (sortMode === "name") return a.name.localeCompare(b.name);
    if (sortMode === "new") {
      const ta = Date.parse(a.addedAt || a.updatedAt) || 0;
      const tb = Date.parse(b.addedAt || b.updatedAt) || 0;
      return tb - ta || b.hotScore - a.hotScore;
    }
    if (sortMode === "recommended") {
      if (a.featured !== b.featured) return a.featured ? -1 : 1;
      return b.hotScore - a.hotScore || a.name.localeCompare(b.name);
    }
    return b.hotScore - a.hotScore || a.name.localeCompare(b.name);
  });

  return {
    skills: sorted,
    hotRanking,
    featuredSkills,
    total: entry.skills.length,
    categories: Array.from(categoryCounts.entries())
      .map(([id, count]) => ({ id, count }))
      .sort((a, b) => b.count - a.count),
    tags: Array.from(tagSet).sort(),
    source: entry.source,
    repo: cfg.githubRepo,
    syncedAt: entry.syncedAt,
  };
}

export async function getSkillBySlug(slug: string, refresh = false): Promise<SkillDetail | null> {
  if (!SKILL_SLUG_REGEX.test(slug)) return null;
  const entry = await getAllSkillsInternal(refresh);
  return entry.skills.find((s) => s.slug === slug) ?? null;
}

export interface PublishSkillResult {
  ok: boolean;
  slug: string;
  mode: "github" | "local" | "pr";
  url: string;
  commitSha?: string;
  prNumber?: number;
  branch?: string;
  error?: string;
}

export async function publishSkill(input: PublishSkillInput): Promise<PublishSkillResult> {
  const cfg = getSkillMarketConfig();
  const markdown = buildSkillMarkdown(input);
  const filePath = `${cfg.skillsPath}/${input.slug}/SKILL.md`;
  const commitMessage =
    input.commitMessage?.trim() || `feat(skills): publish ${input.slug} v${input.version}`;

  if (cfg.githubToken && cfg.githubRepo.includes("/")) {
    const apiUrl = `https://api.github.com/repos/${cfg.githubRepo}/contents/${filePath}`;
    let existingSha: string | undefined;

    const existing = await fetchGitHubJson<GitHubContentItem>(
      `${apiUrl}?ref=${encodeURIComponent(cfg.branch)}`,
      cfg.githubToken,
    );
    if (existing?.sha) {
      existingSha = existing.sha;
    }

    const putRes = await fetch(apiUrl, {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${cfg.githubToken}`,
        Accept: "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
        "Content-Type": "application/json",
        "User-Agent": "SkillMarket-Registry",
      },
      body: JSON.stringify({
        message: commitMessage,
        content: Buffer.from(markdown, "utf8").toString("base64"),
        branch: cfg.branch,
        ...(existingSha ? { sha: existingSha } : {}),
      }),
    });

    if (!putRes.ok) {
      const errText = await putRes.text();
      return {
        ok: false,
        slug: input.slug,
        mode: "github",
        url: `https://github.com/${cfg.githubRepo}/tree/${cfg.branch}/${cfg.skillsPath}/${input.slug}`,
        error: `GitHub API error (${putRes.status}): ${errText.slice(0, 240)}`,
      };
    }

    const putJson = (await putRes.json()) as { commit?: { sha?: string } };
    invalidateSkillRegistryCache();

    return {
      ok: true,
      slug: input.slug,
      mode: "github",
      url: `https://github.com/${cfg.githubRepo}/tree/${cfg.branch}/${cfg.skillsPath}/${input.slug}`,
      commitSha: putJson.commit?.sha,
    };
  }

  // Local fallback (dev / zero-key mode)
  const localDir = path.join(getLocalSkillsRoot(), input.slug);
  fs.mkdirSync(localDir, { recursive: true });
  fs.writeFileSync(path.join(localDir, "SKILL.md"), markdown, "utf8");
  invalidateSkillRegistryCache();

  return {
    ok: true,
    slug: input.slug,
    mode: "local",
    url: `/skills/${input.slug}`,
  };
}

export async function submitSkillPullRequest(
  input: PublishSkillInput,
): Promise<PublishSkillResult> {
  const cfg = getSkillMarketConfig();
  if (!cfg.githubToken || !cfg.githubRepo.includes("/")) {
    return {
      ok: false,
      slug: input.slug,
      mode: "pr",
      url: `https://github.com/${cfg.githubRepo}/pulls`,
      error: "Community PR submission is not configured yet (missing GITHUB_TOKEN).",
    };
  }

  const ghHeaders = {
    Authorization: `Bearer ${cfg.githubToken}`,
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
    "Content-Type": "application/json",
    "User-Agent": "SkillMarket-Registry",
  };

  // 1. Resolve base branch HEAD SHA
  const refUrl = `https://api.github.com/repos/${cfg.githubRepo}/git/ref/heads/${encodeURIComponent(cfg.branch)}`;
  const baseRef = await fetchGitHubJson<{ object?: { sha?: string } }>(refUrl, cfg.githubToken);
  const baseSha = baseRef?.object?.sha;
  if (!baseSha) {
    return {
      ok: false,
      slug: input.slug,
      mode: "pr",
      url: `https://github.com/${cfg.githubRepo}`,
      error: `Failed to resolve base branch "${cfg.branch}" on GitHub.`,
    };
  }

  // 2. Create isolated community submission branch
  const headBranch = buildCommunityBranchName(input.slug);
  const createRefRes = await fetch(`https://api.github.com/repos/${cfg.githubRepo}/git/refs`, {
    method: "POST",
    headers: ghHeaders,
    body: JSON.stringify({
      ref: `refs/heads/${headBranch}`,
      sha: baseSha,
    }),
  });
  if (!createRefRes.ok) {
    const errText = await createRefRes.text();
    return {
      ok: false,
      slug: input.slug,
      mode: "pr",
      url: `https://github.com/${cfg.githubRepo}`,
      error: `Failed to create submission branch (${createRefRes.status}): ${errText.slice(0, 200)}`,
    };
  }

  // 3. Commit SKILL.md onto the submission branch
  const filePath = `${cfg.skillsPath}/${input.slug}/SKILL.md`;
  const apiUrl = `https://api.github.com/repos/${cfg.githubRepo}/contents/${filePath}`;
  const existing = await fetchGitHubJson<GitHubContentItem>(
    `${apiUrl}?ref=${encodeURIComponent(headBranch)}`,
    cfg.githubToken,
  );
  const markdown = buildSkillMarkdown(input);
  const commitMessage =
    input.commitMessage?.trim() || `feat(skills): submit ${input.slug} v${input.version}`;

  const putRes = await fetch(apiUrl, {
    method: "PUT",
    headers: ghHeaders,
    body: JSON.stringify({
      message: commitMessage,
      content: Buffer.from(markdown, "utf8").toString("base64"),
      branch: headBranch,
      ...(existing?.sha ? { sha: existing.sha } : {}),
    }),
  });
  if (!putRes.ok) {
    const errText = await putRes.text();
    return {
      ok: false,
      slug: input.slug,
      mode: "pr",
      url: `https://github.com/${cfg.githubRepo}`,
      error: `Failed to commit SKILL.md (${putRes.status}): ${errText.slice(0, 200)}`,
    };
  }

  const putJson = (await putRes.json()) as { commit?: { sha?: string } };

  // 4. Open Pull Request targeting main for maintainer review
  const prPayload = buildSubmissionPrPayload(input, filePath);
  const prRes = await fetch(`https://api.github.com/repos/${cfg.githubRepo}/pulls`, {
    method: "POST",
    headers: ghHeaders,
    body: JSON.stringify({
      title: prPayload.title,
      body: prPayload.body,
      head: headBranch,
      base: cfg.branch,
    }),
  });
  if (!prRes.ok) {
    const errText = await prRes.text();
    return {
      ok: false,
      slug: input.slug,
      mode: "pr",
      url: `https://github.com/${cfg.githubRepo}/pulls`,
      branch: headBranch,
      commitSha: putJson.commit?.sha,
      error: `Failed to open Pull Request (${prRes.status}): ${errText.slice(0, 200)}`,
    };
  }

  const prJson = (await prRes.json()) as { html_url?: string; number?: number };

  return {
    ok: true,
    slug: input.slug,
    mode: "pr",
    url: prJson.html_url || `https://github.com/${cfg.githubRepo}/pulls`,
    prNumber: prJson.number,
    branch: headBranch,
    commitSha: putJson.commit?.sha,
  };
}
