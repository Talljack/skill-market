#!/usr/bin/env node
/**
 * Selectively import local skills from ~/.agents/skills/<name> into ./skills/<name>.
 * Usage:
 *   pnpm skills:sync -- <skill-slug-1> [skill-slug-2 ...]
 *
 * Intentionally opt-in so private/company-internal skills are never uploaded by accident.
 */

import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const slugs = process.argv.slice(2).filter((arg) => arg !== "--");
if (slugs.length === 0) {
  console.log("Usage: pnpm skills:sync -- <skill-slug-1> [skill-slug-2 ...]");
  console.log("Copies selected skills from ~/.agents/skills/<slug>/SKILL.md into ./skills/<slug>/");
  process.exit(1);
}

const sourceRoot = path.join(os.homedir(), ".agents", "skills");
const targetRoot = path.join(process.cwd(), "skills");
fs.mkdirSync(targetRoot, { recursive: true });

let copied = 0;
for (const slug of slugs) {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
    console.error(`Skip invalid slug: ${slug}`);
    continue;
  }
  const srcMd = path.join(sourceRoot, slug, "SKILL.md");
  if (!fs.existsSync(srcMd)) {
    console.error(`Not found: ${srcMd}`);
    continue;
  }
  const dstDir = path.join(targetRoot, slug);
  fs.mkdirSync(dstDir, { recursive: true });
  fs.copyFileSync(srcMd, path.join(dstDir, "SKILL.md"));
  console.log(`Synced: ${slug} -> skills/${slug}/SKILL.md`);
  copied += 1;
}

console.log(`Done. Synced ${copied} skill(s). Run git status to review before pushing.`);
