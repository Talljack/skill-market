import fs from "node:fs";
import path from "node:path";
import { SKILL_SLUG_REGEX } from "./parser.ts";
import { getSkillMarketConfig } from "./registry.ts";

const MAX_PREVIEW_BYTES = 256 * 1024;
const ALLOWED_EXT = new Set([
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

export function isPreviewableSkillFile(relPath: string): boolean {
  if (!relPath || relPath.includes("..") || relPath.startsWith("/")) return false;
  const parts = relPath.split("/");
  if (parts.some((p) => !p || p.startsWith(".") || p === "node_modules")) return false;
  const base = path.posix.basename(relPath);
  if (base === "SKILL.md" || base === "LICENSE" || base === "LICENSE-MIT" || base === "NOTICE") {
    return true;
  }
  return ALLOWED_EXT.has(path.posix.extname(base).toLowerCase());
}

function walkLocalFiles(dir: string, baseDir: string, out: string[], depth = 0) {
  if (depth > 3 || out.length >= 40 || !fs.existsSync(dir)) return;
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    if (entry.name.startsWith(".") || entry.name === "node_modules") continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkLocalFiles(full, baseDir, out, depth + 1);
    } else if (entry.isFile()) {
      const rel = path.relative(baseDir, full).split(path.sep).join("/");
      if (isPreviewableSkillFile(rel)) {
        out.push(rel);
      }
    }
    if (out.length >= 40) break;
  }
}

export async function listSkillBundledFiles(slug: string): Promise<string[]> {
  if (!SKILL_SLUG_REGEX.test(slug)) return [];
  const localDir = path.join(process.cwd(), "skills", slug);
  const localOut: string[] = [];
  if (fs.existsSync(localDir)) {
    walkLocalFiles(localDir, localDir, localOut);
  }
  if (localOut.length > 0) {
    return localOut.sort((a, b) =>
      a === "SKILL.md" ? -1 : b === "SKILL.md" ? 1 : a.localeCompare(b),
    );
  }

  const cfg = getSkillMarketConfig();
  if (!cfg.githubToken || !cfg.githubRepo.includes("/")) return ["SKILL.md"];

  const treeUrl = `https://api.github.com/repos/${cfg.githubRepo}/git/trees/${encodeURIComponent(cfg.branch)}?recursive=1`;
  const res = await fetch(treeUrl, {
    headers: {
      Authorization: `Bearer ${cfg.githubToken}`,
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      "User-Agent": "SkillMarket-FilesPreview",
    },
    cache: "no-store",
  });
  if (!res.ok) return ["SKILL.md"];
  const json = (await res.json()) as { tree?: Array<{ path: string; type: string }> };
  const prefix = `${cfg.skillsPath}/${slug}/`;
  const files = (json.tree || [])
    .filter((item) => item.type === "blob" && item.path.startsWith(prefix))
    .map((item) => item.path.slice(prefix.length))
    .filter(isPreviewableSkillFile)
    .slice(0, 40);

  return (files.length > 0 ? files : ["SKILL.md"]).sort((a, b) =>
    a === "SKILL.md" ? -1 : b === "SKILL.md" ? 1 : a.localeCompare(b),
  );
}

export async function readSkillBundledFile(
  slug: string,
  relPath: string,
): Promise<{ content: string; isMarkdown: boolean; language: string } | null> {
  if (!SKILL_SLUG_REGEX.test(slug) || !isPreviewableSkillFile(relPath)) return null;

  const ext = path.posix.extname(relPath).toLowerCase();
  const isMarkdown = ext === ".md" || ext === ".mdx";
  const language = ext ? ext.slice(1) : "text";

  const localRoot = path.resolve(process.cwd(), "skills", slug);
  const resolvedLocal = path.resolve(localRoot, relPath);
  if (
    resolvedLocal.startsWith(`${localRoot}${path.sep}`) &&
    fs.existsSync(resolvedLocal) &&
    fs.statSync(resolvedLocal).isFile()
  ) {
    const stat = fs.statSync(resolvedLocal);
    if (stat.size <= MAX_PREVIEW_BYTES) {
      return {
        content: fs.readFileSync(resolvedLocal, "utf8"),
        isMarkdown,
        language,
      };
    }
  }

  const cfg = getSkillMarketConfig();
  const rawUrl = `https://raw.githubusercontent.com/${cfg.githubRepo}/${encodeURIComponent(cfg.branch)}/${cfg.skillsPath}/${slug}/${relPath}`;
  const res = await fetch(rawUrl, {
    headers: {
      "User-Agent": "SkillMarket-FilesPreview",
      ...(cfg.githubToken ? { Authorization: `Bearer ${cfg.githubToken}` } : {}),
    },
    cache: "no-store",
  });
  if (!res.ok) return null;
  const text = await res.text();
  if (Buffer.byteLength(text, "utf8") > MAX_PREVIEW_BYTES) return null;
  return { content: text, isMarkdown, language };
}
