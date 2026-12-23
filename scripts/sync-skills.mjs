#!/usr/bin/env node
/**
 * Selectively import local skills from ~/.agents/skills/<name> into ./skills/<name>.
 * Usage:
 *   pnpm skills:sync -- <skill-slug-1> [skill-slug-2 ...]
 *
 * Copies SKILL.md and supporting folders (e.g. references/, scripts/) while
 * skipping .git, node_modules, and hidden files.
 */

import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const slugs = process.argv.slice(2).filter((arg) => arg !== "--");
if (slugs.length === 0) {
  console.log("Usage: pnpm skills:sync -- <skill-slug-1> [skill-slug-2 ...]");
  console.log("Copies selected skills from ~/.agents/skills/<slug> into ./skills/<slug>/");
  process.exit(1);
}

const sourceRoot = path.join(os.homedir(), ".agents", "skills");
const targetRoot = path.join(process.cwd(), "skills");
fs.mkdirSync(targetRoot, { recursive: true });

function copyDirRecursive(src, dst) {
  fs.mkdirSync(dst, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    if (entry.name.startsWith(".") || entry.name === "node_modules") continue;
    const srcPath = path.join(src, entry.name);
    const dstPath = path.join(dst, entry.name);
    if (entry.isDirectory()) {
      copyDirRecursive(srcPath, dstPath);
    } else if (entry.isFile()) {
      fs.copyFileSync(srcPath, dstPath);
    }
  }
}

let copied = 0;
for (const slug of slugs) {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
    console.error(`Skip invalid slug: ${slug}`);
    continue;
  }
  const srcDir = path.join(sourceRoot, slug);
  const srcMd = path.join(srcDir, "SKILL.md");
  if (!fs.existsSync(srcMd)) {
    console.error(`Not found: ${srcMd}`);
    continue;
  }
  const dstDir = path.join(targetRoot, slug);
  copyDirRecursive(srcDir, dstDir);
  console.log(`Synced: ${slug} -> skills/${slug}/`);
  copied += 1;
}

console.log(`Done. Synced ${copied} skill(s). Run git status to review before pushing.`);
