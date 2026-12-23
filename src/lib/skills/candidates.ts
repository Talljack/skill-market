import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import {
  parseSkillMarkdown,
  resolveSkillImportUrl,
  SKILL_CATEGORIES,
  SKILL_SLUG_REGEX,
  type SkillCategory,
} from "./parser.ts";
import { getSkillMarketConfig, publishSkill } from "./registry.ts";

export type CandidateStatus = "pending" | "approved" | "rejected";

export interface SkillCandidate {
  id: string;
  slug: string;
  name: string;
  repo: string;
  repoUrl: string;
  stars: number;
  sourceUrl: string;
  category: SkillCategory;
  qualityScore: number;
  summaryZh: string;
  summaryEn: string;
  tags: string[];
  rawPreview: string;
  status: CandidateStatus;
  discoveredAt: string;
  reviewedAt?: string;
  publishedSlug?: string;
}

export interface CandidateStore {
  updatedAt: string;
  candidates: SkillCandidate[];
}

const CANDIDATES_REPO_PATH = "data/skill-candidates.json";

export function verifyAdminToken(providedToken: string | null | undefined): boolean {
  const expected = process.env.SKILL_MARKET_ADMIN_TOKEN?.trim();
  const provided = providedToken?.trim();
  if (!expected || !provided) return false;
  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(provided, "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function extractAdminTokenFromRequest(request: Request): string | null {
  const auth = request.headers.get("authorization");
  if (auth?.toLowerCase().startsWith("bearer ")) {
    return auth.slice(7).trim();
  }
  return request.headers.get("x-admin-token")?.trim() || null;
}

function getLocalCandidatesFile(): string {
  return path.join(process.cwd(), CANDIDATES_REPO_PATH);
}

function normalizeStore(raw: unknown): CandidateStore {
  if (!raw || typeof raw !== "object") {
    return { updatedAt: new Date().toISOString(), candidates: [] };
  }
  const obj = raw as { updatedAt?: unknown; candidates?: unknown };
  const candidates = Array.isArray(obj.candidates)
    ? (obj.candidates as SkillCandidate[]).filter(
        (c) => c && typeof c.id === "string" && typeof c.slug === "string",
      )
    : [];
  return {
    updatedAt: typeof obj.updatedAt === "string" ? obj.updatedAt : new Date().toISOString(),
    candidates,
  };
}

interface GitHubFileResponse {
  sha?: string;
  content?: string;
  encoding?: string;
}

export async function loadCandidateStore(): Promise<{
  store: CandidateStore;
  source: "github" | "local";
  sha?: string;
}> {
  const cfg = getSkillMarketConfig();
  if (cfg.githubToken && cfg.githubRepo.includes("/")) {
    try {
      const url = `https://api.github.com/repos/${cfg.githubRepo}/contents/${CANDIDATES_REPO_PATH}?ref=${encodeURIComponent(cfg.branch)}`;
      const res = await fetch(url, {
        headers: {
          Authorization: `Bearer ${cfg.githubToken}`,
          Accept: "application/vnd.github+json",
          "X-GitHub-Api-Version": "2022-11-28",
          "User-Agent": "SkillMarket-Admin",
        },
        cache: "no-store",
      });
      if (res.ok) {
        const json = (await res.json()) as GitHubFileResponse;
        if (json.content) {
          const decoded = Buffer.from(json.content, "base64").toString("utf8");
          return {
            store: normalizeStore(JSON.parse(decoded)),
            source: "github",
            sha: json.sha,
          };
        }
      }
    } catch {
      // Fall back to local file
    }
  }

  const localPath = getLocalCandidatesFile();
  if (fs.existsSync(localPath)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(localPath, "utf8"));
      return { store: normalizeStore(parsed), source: "local" };
    } catch {
      // ignore malformed local file
    }
  }
  return { store: { updatedAt: new Date().toISOString(), candidates: [] }, source: "local" };
}

export async function saveCandidateStore(
  store: CandidateStore,
  commitMessage: string,
  existingSha?: string,
): Promise<{ ok: boolean; error?: string }> {
  const cfg = getSkillMarketConfig();
  const payload = `${JSON.stringify(store, null, 2)}\n`;

  if (cfg.githubToken && cfg.githubRepo.includes("/")) {
    const apiUrl = `https://api.github.com/repos/${cfg.githubRepo}/contents/${CANDIDATES_REPO_PATH}`;
    let sha = existingSha;
    if (!sha) {
      const check = await fetch(`${apiUrl}?ref=${encodeURIComponent(cfg.branch)}`, {
        headers: {
          Authorization: `Bearer ${cfg.githubToken}`,
          Accept: "application/vnd.github+json",
          "X-GitHub-Api-Version": "2022-11-28",
          "User-Agent": "SkillMarket-Admin",
        },
        cache: "no-store",
      });
      if (check.ok) {
        const existing = (await check.json()) as GitHubFileResponse;
        sha = existing.sha;
      }
    }

    const putRes = await fetch(apiUrl, {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${cfg.githubToken}`,
        Accept: "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
        "Content-Type": "application/json",
        "User-Agent": "SkillMarket-Admin",
      },
      body: JSON.stringify({
        message: commitMessage,
        content: Buffer.from(payload, "utf8").toString("base64"),
        branch: cfg.branch,
        ...(sha ? { sha } : {}),
      }),
    });

    if (!putRes.ok) {
      const errText = await putRes.text();
      return { ok: false, error: `GitHub API error (${putRes.status}): ${errText.slice(0, 200)}` };
    }
    return { ok: true };
  }

  const localPath = getLocalCandidatesFile();
  fs.mkdirSync(path.dirname(localPath), { recursive: true });
  fs.writeFileSync(localPath, payload, "utf8");
  return { ok: true };
}

export async function reviewCandidate(params: {
  id: string;
  action: "approve" | "reject";
  category?: SkillCategory;
  slug?: string;
}): Promise<{
  ok: boolean;
  status?: CandidateStatus;
  publishedSlug?: string;
  url?: string;
  error?: string;
}> {
  const { store, sha } = await loadCandidateStore();
  const idx = store.candidates.findIndex((c) => c.id === params.id);
  if (idx === -1) {
    return { ok: false, error: "Candidate not found" };
  }

  const candidate = store.candidates[idx];
  const nowIso = new Date().toISOString();

  if (params.action === "reject") {
    store.candidates[idx] = {
      ...candidate,
      status: "rejected",
      reviewedAt: nowIso,
    };
    store.updatedAt = nowIso;
    const saved = await saveCandidateStore(
      store,
      `chore(admin): reject candidate ${candidate.slug}`,
      sha,
    );
    if (!saved.ok) return { ok: false, error: saved.error };
    return { ok: true, status: "rejected" };
  }

  // Approve: SSRF-safe fetch of full SKILL.md -> publish to main -> update candidate store
  const resolved = resolveSkillImportUrl(candidate.sourceUrl);
  if (!resolved || resolved.rawUrls.length === 0) {
    return { ok: false, error: "Blocked or unsupported candidate source URL" };
  }

  const targetSlug = (params.slug?.trim().toLowerCase() || candidate.slug).trim();
  if (!SKILL_SLUG_REGEX.test(targetSlug)) {
    return { ok: false, error: "Invalid skill slug format" };
  }

  const targetCategory: SkillCategory =
    params.category && (SKILL_CATEGORIES as readonly string[]).includes(params.category)
      ? params.category
      : candidate.category;

  const res = await fetch(resolved.rawUrls[0], {
    headers: { "User-Agent": "SkillMarket-Admin-Approve" },
    cache: "no-store",
  });
  if (!res.ok) {
    return { ok: false, error: `Failed to fetch SKILL.md (${res.status})` };
  }

  const rawMarkdown = await res.text();
  if (rawMarkdown.trim().length < 40) {
    return { ok: false, error: "Fetched SKILL.md is too short or empty" };
  }

  const parsed = parseSkillMarkdown(rawMarkdown, targetSlug);
  const publishResult = await publishSkill({
    slug: targetSlug,
    name: parsed.name || candidate.name,
    description: parsed.description || candidate.summaryEn || candidate.summaryZh,
    category: targetCategory,
    tags: parsed.tags.length > 0 ? parsed.tags : candidate.tags,
    version: parsed.version || "1.0.0",
    author: parsed.author && parsed.author !== "Talljack" ? parsed.author : candidate.repo,
    license: parsed.license || "MIT",
    compatibility: parsed.compatibility,
    body: parsed.body.trim().length >= 40 ? parsed.body : rawMarkdown,
    commitMessage: `feat(skills): approve candidate ${targetSlug} from ${candidate.repo}`,
  });

  if (!publishResult.ok) {
    return { ok: false, error: publishResult.error || "Failed to publish skill" };
  }

  store.candidates[idx] = {
    ...candidate,
    category: targetCategory,
    status: "approved",
    reviewedAt: nowIso,
    publishedSlug: targetSlug,
  };
  store.updatedAt = nowIso;

  const saved = await saveCandidateStore(
    store,
    `chore(admin): mark candidate ${targetSlug} approved`,
    sha,
  );
  if (!saved.ok) {
    return {
      ok: true,
      status: "approved",
      publishedSlug: targetSlug,
      url: `/skills/${targetSlug}`,
      error: `Skill published, but candidate list update failed: ${saved.error}`,
    };
  }

  return {
    ok: true,
    status: "approved",
    publishedSlug: targetSlug,
    url: `/skills/${targetSlug}`,
  };
}
