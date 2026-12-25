#!/usr/bin/env node
/**
 * Batch Chinese 1-liner Summary & Added-Timestamp Metadata Generator
 *
 * 1. Builds/updates `data/skill-summaries-zh.json` (concise 28-60 char Chinese human summary
 *    for every skill in `skills/` using DeepSeek API in parallel batches of 15).
 * 2. Builds/updates `data/skill-timestamps.json` from first Git commit timestamps of `skills/<slug>`
 *    so the "New / 最新上架" view sorts accurately even in serverless/GitHub Tree mode.
 */

import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const SKILLS_DIR = path.join(ROOT, "skills");
const SUMMARIES_FILE = path.join(ROOT, "data", "skill-summaries-zh.json");
const TIMESTAMPS_FILE = path.join(ROOT, "data", "skill-timestamps.json");

const DEEPSEEK_API_KEY = process.env.DEEPSEEK_API_KEY?.trim() || "";
const DEEPSEEK_BASE_URL = (process.env.DEEPSEEK_BASE_URL || "https://api.deepseek.com").replace(
  /\/+$/,
  "",
);
const DEEPSEEK_MODEL = process.env.DEEPSEEK_MODEL?.trim() || "deepseek-chat";

function loadJsonMap(filePath) {
  if (!fs.existsSync(filePath)) return {};
  try {
    return JSON.parse(fs.readFileSync(filePath, "utf8")) || {};
  } catch {
    return {};
  }
}

function extractMeta(raw, slug) {
  const norm = raw.replace(/\r\n/g, "\n");
  const fm = norm.match(/^---\n([\s\S]*?)\n---\n?/);
  let name = slug;
  let description = "";
  let body = norm;
  if (fm) {
    const block = fm[1];
    body = norm.slice(fm[0].length);
    name = block.match(/^name:\s*["']?([^"'\n]+)["']?/m)?.[1]?.trim() || slug;
    const inlineDesc = block.match(/^description:\s*(?![>|])["']?([^"'\n]+)["']?/m)?.[1]?.trim();
    if (inlineDesc) {
      description = inlineDesc;
    } else {
      const folded = block.match(/^description:\s*[>|][-+]?\n((?:[ \t]+.+\n?)+)/m);
      if (folded) {
        description = folded[1]
          .split("\n")
          .map((l) => l.trim())
          .filter(Boolean)
          .join(" ");
      }
    }
  }
  if (!description) {
    description =
      body
        .split("\n")
        .find((l) => l.trim() && !l.trim().startsWith("#"))
        ?.trim()
        .slice(0, 200) || slug;
  }
  return { slug, name, description, preview: body.slice(0, 400) };
}

function hasChinese(str) {
  return /[\u4e00-\u9fa5]{4,}/.test(str || "");
}

async function translateBatch(items) {
  if (!DEEPSEEK_API_KEY) {
    return Object.fromEntries(
      items.map((item) => [
        item.slug,
        hasChinese(item.description)
          ? item.description.slice(0, 90)
          : item.description.slice(0, 120),
      ]),
    );
  }

  const systemPrompt = `你是资深全栈开发者兼技术编辑。请为输入的每个 AI Agent Skill 生成一句**精炼、接地气的中文人话简介**（28～65字）。
要求：
1. 直接说清楚「它帮开发者/AI 解决什么具体问题、核心能力是什么」，去掉啰嗦的 "Use when user asks to..."、"This skill should be used when..." 等触发词套话。
2. 保留专有技术名词英文原名（如 Next.js、Docker、Prisma、Vitest、WCAG、DDD、Git Worktree、Tailwind 等）。
3. 严格输出 JSON 对象：{ "summaries": { "<slug>": "<中文一句话简介>" } }。`;

  const userPayload = items.map((i) => ({
    slug: i.slug,
    name: i.name,
    description: i.description.slice(0, 320),
    preview: i.preview.slice(0, 260),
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
        { role: "user", content: JSON.stringify({ skills: userPayload }) },
      ],
    }),
  });

  if (!res.ok) {
    const txt = await res.text();
    throw new Error(`DeepSeek error ${res.status}: ${txt.slice(0, 200)}`);
  }
  const json = await res.json();
  const parsed = JSON.parse(json.choices?.[0]?.message?.content || "{}");
  return parsed.summaries || {};
}

function buildTimestamps(slugs) {
  const existing = loadJsonMap(TIMESTAMPS_FILE);
  try {
    // Fast single git log pass for first-added timestamps across all skills/*
    const out = execSync(
      'git log --diff-filter=A --format="COMMIT_TS:%aI" --name-only -- skills/',
      { cwd: ROOT, encoding: "utf8", maxBuffer: 16 * 1024 * 1024 },
    );
    let currentTs = new Date().toISOString();
    for (const line of out.split("\n")) {
      const trimmed = line.trim();
      if (!trimmed) continue;
      if (trimmed.startsWith("COMMIT_TS:")) {
        currentTs = trimmed.slice("COMMIT_TS:".length).trim();
      } else if (trimmed.startsWith("skills/")) {
        const parts = trimmed.split("/");
        const slug = parts[1];
        if (slug && !existing[slug]) {
          existing[slug] = currentTs;
        }
      }
    }
  } catch {
    // ignore git log errors
  }

  const nowIso = new Date().toISOString();
  const result = {};
  for (const slug of slugs) {
    if (existing[slug]) {
      result[slug] = existing[slug];
    } else {
      const mdPath = path.join(SKILLS_DIR, slug, "SKILL.md");
      result[slug] = fs.existsSync(mdPath) ? fs.statSync(mdPath).mtime.toISOString() : nowIso;
    }
  }
  return result;
}

async function main() {
  const slugs = fs
    .readdirSync(SKILLS_DIR, { withFileTypes: true })
    .filter((d) => d.isDirectory() && fs.existsSync(path.join(SKILLS_DIR, d.name, "SKILL.md")))
    .map((d) => d.name)
    .sort();

  fs.mkdirSync(path.dirname(SUMMARIES_FILE), { recursive: true });

  // 1. Update timestamps
  const timestamps = buildTimestamps(slugs);
  fs.writeFileSync(TIMESTAMPS_FILE, `${JSON.stringify(timestamps, null, 2)}\n`, "utf8");
  console.log(`[timestamps] Saved ${Object.keys(timestamps).length} skill timestamps.`);

  // 2. Generate missing ZH summaries
  const summaries = loadJsonMap(SUMMARIES_FILE);
  const missing = [];

  for (const slug of slugs) {
    if (summaries[slug] && hasChinese(summaries[slug])) continue;
    const raw = fs.readFileSync(path.join(SKILLS_DIR, slug, "SKILL.md"), "utf8");
    const meta = extractMeta(raw, slug);
    if (hasChinese(meta.description) && meta.description.length <= 95) {
      summaries[slug] = meta.description;
    } else {
      missing.push(meta);
    }
  }

  console.log(
    `[summaries] Total: ${slugs.length}, already localized: ${slugs.length - missing.length}, to generate: ${missing.length}`,
  );

  const BATCH_SIZE = 16;
  const CONCURRENCY = 3;
  const batches = [];
  for (let i = 0; i < missing.length; i += BATCH_SIZE) {
    batches.push(missing.slice(i, i + BATCH_SIZE));
  }

  for (let i = 0; i < batches.length; i += CONCURRENCY) {
    const group = batches.slice(i, i + CONCURRENCY);
    const results = await Promise.all(group.map((b) => translateBatch(b)));
    for (const map of results) {
      for (const [k, v] of Object.entries(map)) {
        if (typeof v === "string" && v.trim()) {
          summaries[k] = v.trim();
        }
      }
    }
    console.log(
      `[summaries] Progress: ${Math.min(batches.length, i + CONCURRENCY)}/${batches.length} batches done`,
    );
  }

  // Ordered cleanly by slug
  const ordered = {};
  for (const slug of slugs) {
    if (summaries[slug]) ordered[slug] = summaries[slug];
  }
  fs.writeFileSync(SUMMARIES_FILE, `${JSON.stringify(ordered, null, 2)}\n`, "utf8");
  console.log(`[summaries] Saved ${Object.keys(ordered).length} Chinese summaries.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
