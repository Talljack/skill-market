import fs from "node:fs";
import path from "node:path";
import {
  buildSkillMarkdown,
  parseSkillMarkdown,
  resolveSkillImportUrl,
  SKILL_SLUG_REGEX,
  type SkillCategory,
} from "./parser.ts";
import {
  getSkillBySlug,
  getSkillMarketConfig,
  invalidateSkillRegistryCache,
  publishSkill,
  registerRuntimeSkillMeta,
} from "./registry.ts";

const MAX_BUNDLED_FILES = 36;
const MAX_SINGLE_FILE_BYTES = 256 * 1024;

const ALLOWED_TEXT_EXT = new Set([
  ".md",
  ".mdx",
  ".txt",
  ".json",
  ".yaml",
  ".yml",
  ".toml",
  ".ts",
  ".tsx",
  ".js",
  ".jsx",
  ".mjs",
  ".cjs",
  ".py",
  ".sh",
  ".bash",
  ".zsh",
  ".hcl",
  ".tf",
  ".sql",
  ".css",
  ".html",
  ".svg",
]);

interface UpstreamGitHubLocation {
  owner: string;
  repo: string;
  branch?: string;
  dirPath: string;
}

export function parseGitHubSkillDirectory(rawUrl: string): UpstreamGitHubLocation | null {
  let u: URL;
  try {
    u = new URL(rawUrl.trim());
  } catch {
    return null;
  }
  if (u.protocol !== "https:") return null;

  const host = u.hostname.toLowerCase();
  const parts = u.pathname.split("/").filter(Boolean);

  // https://raw.githubusercontent.com/{owner}/{repo}/{branch}/{...dir}/SKILL.md
  if (host === "raw.githubusercontent.com" && parts.length >= 4) {
    const [owner, repo, branch, ...rest] = parts;
    const last = rest[rest.length - 1] || "";
    const dirParts = /\.md$/i.test(last) ? rest.slice(0, -1) : rest;
    return {
      owner,
      repo: repo.replace(/\.git$/i, ""),
      branch,
      dirPath: dirParts.join("/"),
    };
  }

  // https://github.com/{owner}/{repo}/(tree|blob)/{branch}/{...path}
  if ((host === "github.com" || host === "www.github.com") && parts.length >= 2) {
    const [owner, rawRepo, mode, branch, ...rest] = parts;
    const repo = rawRepo.replace(/\.git$/i, "");
    if ((mode === "tree" || mode === "blob") && branch) {
      const last = rest[rest.length - 1] || "";
      const dirParts = mode === "blob" || /\.md$/i.test(last) ? rest.slice(0, -1) : rest;
      return {
        owner,
        repo,
        branch,
        dirPath: dirParts.join("/"),
      };
    }
    return {
      owner,
      repo,
      dirPath: "",
    };
  }

  return null;
}

function isAllowedBundledFile(relPath: string): boolean {
  if (!relPath || relPath.includes("..")) return false;
  const segments = relPath.split("/");
  if (
    segments.some(
      (seg) => !seg || seg.startsWith(".") || seg === "node_modules" || seg === "__pycache__",
    )
  ) {
    return false;
  }
  const base = path.posix.basename(relPath);
  if (base === "LICENSE" || base === "LICENSE-MIT" || base === "NOTICE" || base === "SKILL.md") {
    return true;
  }
  const ext = path.posix.extname(base).toLowerCase();
  return ALLOWED_TEXT_EXT.has(ext);
}

interface GitTreeEntry {
  path: string;
  type: "blob" | "tree";
  size?: number;
}

async function fetchUpstreamDirectoryFiles(
  loc: UpstreamGitHubLocation,
  githubToken?: string,
): Promise<{ branch: string; files: Array<{ relPath: string; content: string }> } | null> {
  const ghHeaders: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
    "User-Agent": "SkillMarket-DirectorySync",
  };
  if (githubToken) {
    ghHeaders.Authorization = `Bearer ${githubToken}`;
  }

  let branch = loc.branch;
  if (!branch) {
    const repoRes = await fetch(`https://api.github.com/repos/${loc.owner}/${loc.repo}`, {
      headers: ghHeaders,
      cache: "no-store",
    });
    if (repoRes.ok) {
      const repoJson = (await repoRes.json()) as { default_branch?: string };
      branch = repoJson.default_branch || "main";
    } else {
      branch = "main";
    }
  }

  const treeRes = await fetch(
    `https://api.github.com/repos/${loc.owner}/${loc.repo}/git/trees/${encodeURIComponent(branch)}?recursive=1`,
    { headers: ghHeaders, cache: "no-store" },
  );
  if (!treeRes.ok) return null;

  const treeJson = (await treeRes.json()) as { tree?: GitTreeEntry[] };
  if (!Array.isArray(treeJson.tree)) return null;

  const prefix = loc.dirPath ? `${loc.dirPath.replace(/^\/+|\/+$/g, "")}/` : "";
  const candidates = treeJson.tree.filter((entry) => {
    if (entry.type !== "blob") return false;
    if (typeof entry.size === "number" && entry.size > MAX_SINGLE_FILE_BYTES) return false;
    if (prefix && !entry.path.startsWith(prefix)) return false;
    const rel = prefix ? entry.path.slice(prefix.length) : entry.path;
    return isAllowedBundledFile(rel);
  });

  const hasSkillMd = candidates.some((entry) => {
    const rel = prefix ? entry.path.slice(prefix.length) : entry.path;
    return rel === "SKILL.md";
  });
  if (!hasSkillMd) return null;

  // Ensure SKILL.md is always first, followed by references/scripts/etc.
  const sorted = candidates
    .map((entry) => ({
      fullPath: entry.path,
      relPath: prefix ? entry.path.slice(prefix.length) : entry.path,
    }))
    .sort((a, b) =>
      a.relPath === "SKILL.md"
        ? -1
        : b.relPath === "SKILL.md"
          ? 1
          : a.relPath.localeCompare(b.relPath),
    )
    .slice(0, MAX_BUNDLED_FILES);

  const fetched = await Promise.all(
    sorted.map(async (item) => {
      const rawUrl = `https://raw.githubusercontent.com/${loc.owner}/${loc.repo}/${encodeURIComponent(branch as string)}/${item.fullPath}`;
      const res = await fetch(rawUrl, {
        headers: { "User-Agent": "SkillMarket-DirectorySync" },
        cache: "no-store",
      });
      if (!res.ok) return null;
      const text = await res.text();
      if (Buffer.byteLength(text, "utf8") > MAX_SINGLE_FILE_BYTES) return null;
      return { relPath: item.relPath, content: text };
    }),
  );

  const valid = fetched.filter((f): f is { relPath: string; content: string } => f !== null);
  if (!valid.some((f) => f.relPath === "SKILL.md")) return null;
  return { branch, files: valid };
}

async function commitFilesAtomicallyToGitHub(params: {
  githubRepo: string;
  branch: string;
  token: string;
  files: Array<{ repoPath: string; content: string }>;
  commitMessage: string;
}): Promise<{ ok: boolean; commitSha?: string; error?: string }> {
  const { githubRepo, branch, token, files, commitMessage } = params;
  const headers = {
    Authorization: `Bearer ${token}`,
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
    "Content-Type": "application/json",
    "User-Agent": "SkillMarket-DirectorySync",
  };

  // 1. Get latest branch commit & base tree SHA
  const refRes = await fetch(
    `https://api.github.com/repos/${githubRepo}/git/ref/heads/${encodeURIComponent(branch)}`,
    { headers, cache: "no-store" },
  );
  if (!refRes.ok) {
    return { ok: false, error: `Failed to read branch ref (${refRes.status})` };
  }
  const refJson = (await refRes.json()) as { object?: { sha?: string } };
  const parentCommitSha = refJson.object?.sha;
  if (!parentCommitSha) {
    return { ok: false, error: "Missing parent commit SHA" };
  }

  const commitRes = await fetch(
    `https://api.github.com/repos/${githubRepo}/git/commits/${parentCommitSha}`,
    { headers, cache: "no-store" },
  );
  if (!commitRes.ok) {
    return { ok: false, error: `Failed to read parent commit (${commitRes.status})` };
  }
  const commitJson = (await commitRes.json()) as { tree?: { sha?: string } };
  const baseTreeSha = commitJson.tree?.sha;
  if (!baseTreeSha) {
    return { ok: false, error: "Missing base tree SHA" };
  }

  // 2. Create blobs for all files
  const treeItems: Array<{ path: string; mode: "100644"; type: "blob"; sha: string }> = [];
  for (const file of files) {
    const blobRes = await fetch(`https://api.github.com/repos/${githubRepo}/git/blobs`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        content: Buffer.from(file.content, "utf8").toString("base64"),
        encoding: "base64",
      }),
    });
    if (!blobRes.ok) {
      return { ok: false, error: `Failed creating blob for ${file.repoPath} (${blobRes.status})` };
    }
    const blobJson = (await blobRes.json()) as { sha?: string };
    if (!blobJson.sha) {
      return { ok: false, error: `Missing blob SHA for ${file.repoPath}` };
    }
    treeItems.push({
      path: file.repoPath,
      mode: "100644",
      type: "blob",
      sha: blobJson.sha,
    });
  }

  // 3. Create new tree on top of base_tree
  const newTreeRes = await fetch(`https://api.github.com/repos/${githubRepo}/git/trees`, {
    method: "POST",
    headers,
    body: JSON.stringify({
      base_tree: baseTreeSha,
      tree: treeItems,
    }),
  });
  if (!newTreeRes.ok) {
    return { ok: false, error: `Failed creating Git tree (${newTreeRes.status})` };
  }
  const newTreeJson = (await newTreeRes.json()) as { sha?: string };
  if (!newTreeJson.sha) {
    return { ok: false, error: "Missing new tree SHA" };
  }

  // 4. Create commit
  const newCommitRes = await fetch(`https://api.github.com/repos/${githubRepo}/git/commits`, {
    method: "POST",
    headers,
    body: JSON.stringify({
      message: commitMessage,
      tree: newTreeJson.sha,
      parents: [parentCommitSha],
    }),
  });
  if (!newCommitRes.ok) {
    return { ok: false, error: `Failed creating Git commit (${newCommitRes.status})` };
  }
  const newCommitJson = (await newCommitRes.json()) as { sha?: string };
  if (!newCommitJson.sha) {
    return { ok: false, error: "Missing new commit SHA" };
  }

  // 5. Fast-forward branch ref
  const updateRefRes = await fetch(
    `https://api.github.com/repos/${githubRepo}/git/refs/heads/${encodeURIComponent(branch)}`,
    {
      method: "PATCH",
      headers,
      body: JSON.stringify({ sha: newCommitJson.sha, force: false }),
    },
  );
  if (!updateRefRes.ok) {
    return { ok: false, error: `Failed updating branch ref (${updateRefRes.status})` };
  }

  return { ok: true, commitSha: newCommitJson.sha };
}

export async function importAndPublishFullSkill(params: {
  sourceUrl: string;
  slug?: string;
  category?: SkillCategory;
  summaryZh?: string;
  fallbackAuthor?: string;
  commitMessage?: string;
}): Promise<{
  ok: boolean;
  slug?: string;
  name?: string;
  category?: SkillCategory;
  fileCount?: number;
  url?: string;
  mode?: "github" | "local" | "pr";
  error?: string;
}> {
  const resolved = resolveSkillImportUrl(params.sourceUrl);
  if (!resolved || resolved.rawUrls.length === 0) {
    return { ok: false, error: "Blocked or unsupported skill URL (HTTPS public GitHub/raw only)" };
  }

  const targetSlug = (params.slug?.trim().toLowerCase() || resolved.inferredSlug || "")
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 64);

  if (!SKILL_SLUG_REGEX.test(targetSlug)) {
    return { ok: false, error: "Unable to infer a valid kebab-case skill slug" };
  }

  const cfg = getSkillMarketConfig();
  const ghLoc = parseGitHubSkillDirectory(params.sourceUrl);

  // Try full multi-file directory sync first when pointing to a GitHub repository
  if (ghLoc) {
    const dirBundle = await fetchUpstreamDirectoryFiles(ghLoc, cfg.githubToken);
    if (dirBundle && dirBundle.files.length > 0) {
      const skillMdEntry = dirBundle.files.find((f) => f.relPath === "SKILL.md");
      if (skillMdEntry) {
        const parsed = parseSkillMarkdown(skillMdEntry.content, targetSlug);
        const category = params.category || parsed.category;
        const author =
          parsed.author && parsed.author !== "Talljack"
            ? parsed.author
            : params.fallbackAuthor || `${ghLoc.owner}/${ghLoc.repo}`;

        const normalizedSkillMd = buildSkillMarkdown({
          slug: targetSlug,
          name: parsed.name || targetSlug,
          description: parsed.description || `Agent skill: ${targetSlug}`,
          category,
          tags: parsed.tags.length > 0 ? parsed.tags : [category],
          version: parsed.version || "1.0.0",
          author,
          license: parsed.license || "MIT",
          compatibility: parsed.compatibility,
          body: parsed.body.trim().length >= 40 ? parsed.body : skillMdEntry.content,
        });

        const nowIso = new Date().toISOString();
        const mergedMeta = registerRuntimeSkillMeta(targetSlug, {
          summaryZh: params.summaryZh,
          addedAt: nowIso,
        });

        const filesToWrite = dirBundle.files.map((f) => ({
          relPath: f.relPath,
          repoPath: `${cfg.skillsPath}/${targetSlug}/${f.relPath}`,
          content: f.relPath === "SKILL.md" ? normalizedSkillMd : f.content,
        }));
        const syncedFileCount = filesToWrite.length;

        const commitFiles = filesToWrite.map((f) => ({
          repoPath: f.repoPath,
          content: f.content,
        }));
        commitFiles.push({
          repoPath: "data/skill-timestamps.json",
          content: `${JSON.stringify(mergedMeta.timestamps, null, 2)}\n`,
        });
        if (params.summaryZh?.trim()) {
          commitFiles.push({
            repoPath: "data/skill-summaries-zh.json",
            content: `${JSON.stringify(mergedMeta.summaries, null, 2)}\n`,
          });
        }

        const commitMsg =
          params.commitMessage ||
          `feat(skills): import ${targetSlug} (${syncedFileCount} files) from ${ghLoc.owner}/${ghLoc.repo}`;

        if (cfg.githubToken && cfg.githubRepo.includes("/")) {
          const committed = await commitFilesAtomicallyToGitHub({
            githubRepo: cfg.githubRepo,
            branch: cfg.branch,
            token: cfg.githubToken,
            files: commitFiles,
            commitMessage: commitMsg,
          });
          if (committed.ok) {
            invalidateSkillRegistryCache();
            return {
              ok: true,
              slug: targetSlug,
              name: parsed.name || targetSlug,
              category,
              fileCount: syncedFileCount,
              url: `/skills/${targetSlug}`,
              mode: "github",
            };
          }
        } else {
          const localRoot = path.join(process.cwd(), "skills", targetSlug);
          for (const f of filesToWrite) {
            const fullDest = path.join(localRoot, f.relPath);
            fs.mkdirSync(path.dirname(fullDest), { recursive: true });
            fs.writeFileSync(fullDest, f.content, "utf8");
          }
          invalidateSkillRegistryCache();
          return {
            ok: true,
            slug: targetSlug,
            name: parsed.name || targetSlug,
            category,
            fileCount: syncedFileCount,
            url: `/skills/${targetSlug}`,
            mode: "local",
          };
        }
      }
    }
  }

  // Fallback: single-file SKILL.md fetch & publish
  let rawMarkdown = "";
  let lastStatus = 0;
  for (const candidateUrl of resolved.rawUrls) {
    const res = await fetch(candidateUrl, {
      headers: { "User-Agent": "SkillMarket-DirectorySync" },
      cache: "no-store",
    });
    lastStatus = res.status;
    if (res.ok) {
      rawMarkdown = await res.text();
      break;
    }
  }
  if (!rawMarkdown || rawMarkdown.trim().length < 40) {
    return {
      ok: false,
      error: `Failed to fetch valid SKILL.md (HTTP ${lastStatus || 404})`,
    };
  }

  const parsed = parseSkillMarkdown(rawMarkdown, targetSlug);
  const category = params.category || parsed.category;
  const author =
    parsed.author && parsed.author !== "Talljack"
      ? parsed.author
      : params.fallbackAuthor || resolved.inferredAuthor || "Talljack";

  const pub = await publishSkill({
    slug: targetSlug,
    name: parsed.name || targetSlug,
    description: parsed.description || `Agent skill: ${targetSlug}`,
    category,
    tags: parsed.tags.length > 0 ? parsed.tags : [category],
    version: parsed.version || "1.0.0",
    author,
    license: parsed.license || "MIT",
    compatibility: parsed.compatibility,
    body: parsed.body.trim().length >= 40 ? parsed.body : rawMarkdown,
    commitMessage: params.commitMessage || `feat(skills): import ${targetSlug}`,
  });

  if (!pub.ok) {
    return { ok: false, error: pub.error || "Failed to publish skill" };
  }

  registerRuntimeSkillMeta(targetSlug, {
    summaryZh: params.summaryZh,
    addedAt: new Date().toISOString(),
  });

  return {
    ok: true,
    slug: targetSlug,
    name: parsed.name || targetSlug,
    category,
    fileCount: 1,
    url: `/skills/${targetSlug}`,
    mode: pub.mode,
  };
}

export async function deletePublishedSkill(params: {
  slug: string;
  commitMessage?: string;
}): Promise<{
  ok: boolean;
  slug: string;
  deletedFiles?: number;
  mode?: "github" | "local";
  error?: string;
}> {
  const targetSlug = params.slug.trim().toLowerCase();
  if (!SKILL_SLUG_REGEX.test(targetSlug)) {
    return { ok: false, slug: targetSlug, error: "Invalid skill slug format" };
  }

  const cfg = getSkillMarketConfig();
  if (cfg.githubToken && cfg.githubRepo.includes("/")) {
    const headers = {
      Authorization: `Bearer ${cfg.githubToken}`,
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      "Content-Type": "application/json",
      "User-Agent": "SkillMarket-DirectorySync",
    };

    const refRes = await fetch(
      `https://api.github.com/repos/${cfg.githubRepo}/git/ref/heads/${encodeURIComponent(cfg.branch)}`,
      { headers, cache: "no-store" },
    );
    if (!refRes.ok) {
      return {
        ok: false,
        slug: targetSlug,
        error: `Failed to read branch ref (${refRes.status})`,
      };
    }
    const refJson = (await refRes.json()) as { object?: { sha?: string } };
    const parentCommitSha = refJson.object?.sha;
    if (!parentCommitSha) {
      return { ok: false, slug: targetSlug, error: "Missing parent commit SHA" };
    }

    const commitRes = await fetch(
      `https://api.github.com/repos/${cfg.githubRepo}/git/commits/${parentCommitSha}`,
      { headers, cache: "no-store" },
    );
    if (!commitRes.ok) {
      return { ok: false, slug: targetSlug, error: "Failed to read parent commit" };
    }
    const commitJson = (await commitRes.json()) as { tree?: { sha?: string } };
    const baseTreeSha = commitJson.tree?.sha;
    if (!baseTreeSha) {
      return { ok: false, slug: targetSlug, error: "Missing base tree SHA" };
    }

    const treeRes = await fetch(
      `https://api.github.com/repos/${cfg.githubRepo}/git/trees/${baseTreeSha}?recursive=1`,
      { headers, cache: "no-store" },
    );
    if (!treeRes.ok) {
      return { ok: false, slug: targetSlug, error: "Failed to read repository tree" };
    }
    const treeJson = (await treeRes.json()) as { tree?: GitTreeEntry[] };
    const prefix = `${cfg.skillsPath.replace(/^\/+|\/+$/g, "")}/${targetSlug}/`;
    const blobsToDelete = (treeJson.tree || []).filter(
      (item) => item.type === "blob" && item.path.startsWith(prefix),
    );

    if (blobsToDelete.length === 0) {
      return {
        ok: false,
        slug: targetSlug,
        error: `Skill "${targetSlug}" does not exist in ${cfg.githubRepo}`,
      };
    }

    const newTreeRes = await fetch(`https://api.github.com/repos/${cfg.githubRepo}/git/trees`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        base_tree: baseTreeSha,
        tree: blobsToDelete.map((b) => ({
          path: b.path,
          mode: "100644",
          type: "blob",
          sha: null,
        })),
      }),
    });
    if (!newTreeRes.ok) {
      return {
        ok: false,
        slug: targetSlug,
        error: `Failed creating deletion tree (${newTreeRes.status})`,
      };
    }
    const newTreeJson = (await newTreeRes.json()) as { sha?: string };
    if (!newTreeJson.sha) {
      return { ok: false, slug: targetSlug, error: "Missing deletion tree SHA" };
    }

    const newCommitRes = await fetch(`https://api.github.com/repos/${cfg.githubRepo}/git/commits`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        message: params.commitMessage || `chore(skills): remove ${targetSlug}`,
        tree: newTreeJson.sha,
        parents: [parentCommitSha],
      }),
    });
    if (!newCommitRes.ok) {
      return {
        ok: false,
        slug: targetSlug,
        error: `Failed creating deletion commit (${newCommitRes.status})`,
      };
    }
    const newCommitJson = (await newCommitRes.json()) as { sha?: string };
    if (!newCommitJson.sha) {
      return { ok: false, slug: targetSlug, error: "Missing deletion commit SHA" };
    }

    const updateRefRes = await fetch(
      `https://api.github.com/repos/${cfg.githubRepo}/git/refs/heads/${encodeURIComponent(cfg.branch)}`,
      {
        method: "PATCH",
        headers,
        body: JSON.stringify({ sha: newCommitJson.sha, force: false }),
      },
    );
    if (!updateRefRes.ok) {
      return {
        ok: false,
        slug: targetSlug,
        error: `Failed updating branch ref (${updateRefRes.status})`,
      };
    }

    invalidateSkillRegistryCache();
    return {
      ok: true,
      slug: targetSlug,
      deletedFiles: blobsToDelete.length,
      mode: "github",
    };
  }

  const localRoot = path.resolve(process.cwd(), "skills");
  const skillDir = path.resolve(localRoot, targetSlug);
  if (!skillDir.startsWith(`${localRoot}${path.sep}`) || !fs.existsSync(skillDir)) {
    return { ok: false, slug: targetSlug, error: `Skill "${targetSlug}" not found` };
  }
  const count = fs.readdirSync(skillDir).length;
  fs.rmSync(skillDir, { recursive: true, force: true });
  invalidateSkillRegistryCache();
  return {
    ok: true,
    slug: targetSlug,
    deletedFiles: count,
    mode: "local",
  };
}

function patchFrontmatterCategory(rawMarkdown: string, category: SkillCategory): string {
  const normalized = rawMarkdown.replace(/\r\n/g, "\n");
  const fmMatch = normalized.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!fmMatch) {
    return `---\ncategory: "${category}"\n---\n\n${normalized}`;
  }
  const fmBlock = fmMatch[1];
  const body = fmMatch[2];
  const nextFm = /^category\s*:/m.test(fmBlock)
    ? fmBlock.replace(/^category\s*:.*$/m, `category: "${category}"`)
    : `${fmBlock}\ncategory: "${category}"`;
  return `---\n${nextFm}\n---\n${body}`;
}

export async function updatePublishedSkillMeta(params: {
  slug: string;
  summaryZh?: string;
  category?: SkillCategory;
}): Promise<{
  ok: boolean;
  slug: string;
  category?: SkillCategory;
  summaryZh?: string;
  mode?: "github" | "local";
  error?: string;
}> {
  const targetSlug = params.slug.trim().toLowerCase();
  if (!SKILL_SLUG_REGEX.test(targetSlug)) {
    return { ok: false, slug: targetSlug, error: "Invalid skill slug format" };
  }

  const skill = await getSkillBySlug(targetSlug);
  if (!skill) {
    return { ok: false, slug: targetSlug, error: `Skill "${targetSlug}" not found` };
  }

  const nextCategory = params.category ?? skill.category;
  const nextSummaryZh =
    typeof params.summaryZh === "string" ? params.summaryZh.trim() : skill.descriptionZh;

  const cfg = getSkillMarketConfig();
  const filesToCommit: Array<{ repoPath: string; content: string }> = [];

  if (params.category && params.category !== skill.category) {
    const updatedMd = patchFrontmatterCategory(skill.rawMarkdown, params.category);
    filesToCommit.push({
      repoPath: `${cfg.skillsPath}/${targetSlug}/SKILL.md`,
      content: updatedMd,
    });
  }

  if (typeof params.summaryZh === "string" && params.summaryZh.trim()) {
    const merged = registerRuntimeSkillMeta(targetSlug, { summaryZh: params.summaryZh.trim() });
    filesToCommit.push({
      repoPath: "data/skill-summaries-zh.json",
      content: `${JSON.stringify(merged.summaries, null, 2)}\n`,
    });
  }

  if (filesToCommit.length === 0) {
    return {
      ok: true,
      slug: targetSlug,
      category: nextCategory,
      summaryZh: nextSummaryZh,
      mode: cfg.githubToken ? "github" : "local",
    };
  }

  if (cfg.githubToken && cfg.githubRepo.includes("/")) {
    const committed = await commitFilesAtomicallyToGitHub({
      githubRepo: cfg.githubRepo,
      branch: cfg.branch,
      token: cfg.githubToken,
      files: filesToCommit,
      commitMessage: `chore(admin): update metadata for ${targetSlug}`,
    });
    if (!committed.ok) {
      return { ok: false, slug: targetSlug, error: committed.error || "GitHub commit failed" };
    }
    invalidateSkillRegistryCache();
    return {
      ok: true,
      slug: targetSlug,
      category: nextCategory,
      summaryZh: nextSummaryZh,
      mode: "github",
    };
  }

  for (const f of filesToCommit) {
    const dest = path.join(/*turbopackIgnore: true*/ process.cwd(), f.repoPath);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.writeFileSync(dest, f.content, "utf8");
  }
  invalidateSkillRegistryCache();
  return {
    ok: true,
    slug: targetSlug,
    category: nextCategory,
    summaryZh: nextSummaryZh,
    mode: "local",
  };
}
