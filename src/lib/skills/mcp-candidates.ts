import fs from "node:fs";
import path from "node:path";
import { getSkillMarketConfig } from "./registry.ts";

export type McpCandidateStatus = "pending" | "bookmarked" | "rejected";

export interface McpCandidate {
  id: string;
  slug: string;
  name: string;
  repo: string;
  repoUrl: string;
  stars: number;
  transport: "http" | "stdio";
  installCmd: string;
  qualityScore: number;
  summaryZh: string;
  summaryEn: string;
  tags: string[];
  status: McpCandidateStatus;
  discoveredAt: string;
  reviewedAt?: string;
}

export interface McpCandidateStore {
  updatedAt: string;
  candidates: McpCandidate[];
}

const MCP_CANDIDATES_REPO_PATH = "data/mcp-candidates.json";

function normalizeStore(raw: unknown): McpCandidateStore {
  if (!raw || typeof raw !== "object") {
    return { updatedAt: new Date().toISOString(), candidates: [] };
  }
  const obj = raw as { updatedAt?: unknown; candidates?: unknown };
  const candidates = Array.isArray(obj.candidates)
    ? (obj.candidates as McpCandidate[]).filter(
        (c) => c && typeof c.id === "string" && typeof c.repo === "string",
      )
    : [];
  return {
    updatedAt: typeof obj.updatedAt === "string" ? obj.updatedAt : new Date().toISOString(),
    candidates,
  };
}

export async function loadMcpCandidateStore(): Promise<{
  store: McpCandidateStore;
  source: "github" | "local";
  sha?: string;
}> {
  const cfg = getSkillMarketConfig();
  if (cfg.githubToken && cfg.githubRepo.includes("/")) {
    try {
      const url = `https://api.github.com/repos/${cfg.githubRepo}/contents/${MCP_CANDIDATES_REPO_PATH}?ref=${encodeURIComponent(cfg.branch)}`;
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
        const json = (await res.json()) as { sha?: string; content?: string };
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
      // fall back to local
    }
  }

  const localPath = path.join(process.cwd(), MCP_CANDIDATES_REPO_PATH);
  if (fs.existsSync(localPath)) {
    try {
      return {
        store: normalizeStore(JSON.parse(fs.readFileSync(localPath, "utf8"))),
        source: "local",
      };
    } catch {
      // ignore
    }
  }
  return { store: { updatedAt: new Date().toISOString(), candidates: [] }, source: "local" };
}

async function saveMcpCandidateStore(
  store: McpCandidateStore,
  commitMessage: string,
  existingSha?: string,
): Promise<{ ok: boolean; error?: string }> {
  const cfg = getSkillMarketConfig();
  const payload = `${JSON.stringify(store, null, 2)}\n`;

  if (cfg.githubToken && cfg.githubRepo.includes("/")) {
    const apiUrl = `https://api.github.com/repos/${cfg.githubRepo}/contents/${MCP_CANDIDATES_REPO_PATH}`;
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
        const existing = (await check.json()) as { sha?: string };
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

  const localPath = path.join(process.cwd(), MCP_CANDIDATES_REPO_PATH);
  fs.mkdirSync(path.dirname(localPath), { recursive: true });
  fs.writeFileSync(localPath, payload, "utf8");
  return { ok: true };
}

export async function reviewMcpCandidate(params: {
  id: string;
  action: "bookmark" | "reject";
}): Promise<{ ok: boolean; status?: McpCandidateStatus; error?: string }> {
  const { store, sha } = await loadMcpCandidateStore();
  const needle = params.id.trim();
  let idx = store.candidates.findIndex((c) => c.id === needle);
  if (idx === -1) {
    idx = store.candidates.findIndex(
      (c) =>
        c.slug.toLowerCase() === needle.toLowerCase() ||
        c.repo.toLowerCase() === needle.toLowerCase(),
    );
  }
  if (idx === -1) {
    return { ok: false, error: `MCP candidate "${needle}" not found` };
  }

  const nextStatus: McpCandidateStatus = params.action === "bookmark" ? "bookmarked" : "rejected";
  const nowIso = new Date().toISOString();
  store.candidates[idx] = {
    ...store.candidates[idx],
    status: nextStatus,
    reviewedAt: nowIso,
  };
  store.updatedAt = nowIso;

  const saved = await saveMcpCandidateStore(
    store,
    `chore(admin): mark MCP candidate ${store.candidates[idx].slug} ${nextStatus}`,
    sha,
  );
  if (!saved.ok) return { ok: false, error: saved.error };
  return { ok: true, status: nextStatus };
}
