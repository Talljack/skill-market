import assert from "node:assert/strict";
import test from "node:test";
import { loadCandidateStore, verifyAdminToken } from "../src/lib/skills/candidates.ts";
import {
  buildCommunityBranchName,
  buildInstallCommands,
  buildSkillMarkdown,
  buildSubmissionPrPayload,
  computeSkillHotScore,
  parseSkillMarkdown,
  publishSkillSchema,
  resolveSkillImportUrl,
} from "../src/lib/skills/parser.ts";
import { getSkillBySlug, listSkills, recordSkillEngagement } from "../src/lib/skills/registry.ts";

test("parseSkillMarkdown extracts frontmatter, tags, headings, and word count", () => {
  const raw = [
    "---",
    'name: "Demo Skill"',
    'description: "Verify parser behavior with frontmatter and headings."',
    'category: "engineering"',
    'version: "1.2.0"',
    'tags: ["ts", "testing"]',
    "---",
    "",
    "# Demo Skill",
    "",
    "## When to Use",
    "- Run during unit tests.",
    "",
    "### Guardrails",
    "- Keep it clean.",
  ].join("\n");

  const parsed = parseSkillMarkdown(raw, "demo-skill");
  assert.equal(parsed.name, "Demo Skill");
  assert.equal(parsed.category, "code-review");
  assert.equal(parsed.version, "1.2.0");
  assert.deepEqual(parsed.tags, ["ts", "testing"]);
  assert.equal(parsed.headings.length, 2);
  assert.equal(parsed.headings[0].id, "when-to-use");
  assert.ok(parsed.wordCount >= 10);
});

test("parseSkillMarkdown handles YAML folded multiline descriptions (>-)", () => {
  const raw = [
    "---",
    "name: multiline-skill",
    "description: >-",
    "  First line of description",
    "  second line of description.",
    "---",
    "",
    "# Body",
  ].join("\n");

  const parsed = parseSkillMarkdown(raw, "multiline-skill");
  assert.equal(parsed.name, "multiline-skill");
  assert.equal(parsed.description, "First line of description second line of description.");
});

test("buildSkillMarkdown round-trips cleanly through publishSkillSchema and parseSkillMarkdown", () => {
  const input = publishSkillSchema.parse({
    slug: "roundtrip-skill",
    name: "Roundtrip Skill",
    description: "Validates round-trip serialization of SKILL.md frontmatter.",
    category: "workflow",
    version: "1.0.0",
    author: "@Talljack",
    tags: ["workflow", "ci"],
    compatibility: ["Claude Code", "Codex"],
    body: "## When to Use\n- Run before merge.\n\n## Step-by-Step SOP\n1. Run lint.\n2. Run tests.\n\n## Guardrails\n- Never skip verification.",
  });

  const md = buildSkillMarkdown(input);
  const parsed = parseSkillMarkdown(md, input.slug);
  assert.equal(parsed.name, "Roundtrip Skill");
  assert.equal(parsed.category, "workflow");
  assert.equal(parsed.author, "@Talljack");
  assert.deepEqual(parsed.tags, ["workflow", "ci"]);
});

test("buildInstallCommands generates curl, npx, raw, and git sparse commands", () => {
  const cmds = buildInstallCommands({
    slug: "context-session-hygiene",
    githubRepo: "Talljack/skill-market",
    branch: "main",
    skillsPath: "skills",
    appUrl: "https://skills.indiehackers.cv",
  });

  assert.ok(cmds.curlLocal.includes("~/.agents/skills/context-session-hygiene/SKILL.md"));
  assert.equal(
    cmds.npxSkills,
    "npx skills add Talljack/skill-market --skill context-session-hygiene",
  );
  assert.equal(
    cmds.rawUrl,
    "https://skills.indiehackers.cv/api/skills/context-session-hygiene/raw",
  );
});

test("listSkills and getSkillBySlug load seeded skills cleanly", async () => {
  const res = await listSkills({ refresh: true });
  assert.ok(res.skills.length >= 20);

  const detail = await getSkillBySlug("context-session-hygiene");
  assert.ok(detail !== null);
  assert.equal(detail.slug, "context-session-hygiene");
  assert.ok(detail.rawMarkdown.includes("Context & Session Hygiene"));
});

test("buildCommunityBranchName and buildSubmissionPrPayload format reviewable PR metadata", () => {
  const branch = buildCommunityBranchName("my-new-skill", 1_760_000_000_000);
  assert.ok(branch.startsWith("community/my-new-skill-"));

  const input = publishSkillSchema.parse({
    slug: "my-new-skill",
    name: "My New Skill",
    description: "Helps engineers audit Postgres indexes before deployment.",
    category: "data",
    version: "1.0.0",
    author: "@alice",
    tags: ["postgres", "sql"],
    compatibility: ["Claude Code", "Cursor"],
    body: "## When to Use\n- Before applying schema migrations.\n\n## Step-by-Step SOP\n1. Check missing indexes.\n2. Run EXPLAIN ANALYZE.\n\n## Guardrails\n- Never lock large tables.",
  });

  const pr = buildSubmissionPrPayload(input, "skills/my-new-skill/SKILL.md");
  assert.equal(pr.title, "feat(skills): submit my-new-skill (My New Skill)");
  assert.ok(pr.body.includes("@alice"));
  assert.ok(pr.body.includes("skills/my-new-skill/SKILL.md"));
  assert.ok(pr.body.includes("Maintainer Review Checklist"));

  const missingSectionsResult = publishSkillSchema.safeParse({
    slug: "bad-skill",
    name: "Bad Skill",
    description: "Missing required body sections and tags should fail validation.",
    category: "workflow",
    version: "1.0.0",
    author: "@alice",
    tags: [],
    compatibility: ["Claude Code"],
    body: "Just a plain paragraph without required headings or structure at all.",
  });
  assert.equal(missingSectionsResult.success, false);
});

test("resolveSkillImportUrl normalizes GitHub URLs and blocks private/non-HTTPS hosts", () => {
  const blob = resolveSkillImportUrl(
    "https://github.com/Talljack/my-skills/blob/main/skills/context-session-hygiene/SKILL.md",
  );
  assert.ok(blob !== null);
  assert.equal(
    blob.rawUrls[0],
    "https://raw.githubusercontent.com/Talljack/my-skills/main/skills/context-session-hygiene/SKILL.md",
  );
  assert.equal(blob.inferredSlug, "context-session-hygiene");
  assert.equal(blob.inferredAuthor, "@Talljack");

  const tree = resolveSkillImportUrl(
    "https://github.com/Talljack/my-skills/tree/main/skills/keybox-secrets",
  );
  assert.ok(tree !== null);
  assert.equal(
    tree.rawUrls[0],
    "https://raw.githubusercontent.com/Talljack/my-skills/main/skills/keybox-secrets/SKILL.md",
  );
  assert.equal(tree.inferredSlug, "keybox-secrets");

  assert.equal(resolveSkillImportUrl("http://github.com/Talljack/my-skills"), null);
  assert.equal(resolveSkillImportUrl("https://127.0.0.1/SKILL.md"), null);
  assert.equal(resolveSkillImportUrl("https://169.254.169.254/latest/meta-data"), null);
});

test("computeSkillHotScore and listSkills return hot ranking and featured picks", async () => {
  const base = computeSkillHotScore({
    wordCount: 400,
    fileCount: 1,
    featured: false,
    installCopies: 0,
    upvotes: 0,
  });
  const boosted = computeSkillHotScore({
    wordCount: 400,
    fileCount: 3,
    featured: true,
    installCopies: 2,
    upvotes: 1,
  });
  assert.ok(boosted > base);

  const res = await listSkills({ refresh: true });
  assert.ok(res.hotRanking.length === 6);
  assert.ok(res.featuredSkills.length >= 5);
  assert.ok(res.hotRanking[0].hotScore >= res.hotRanking[res.hotRanking.length - 1].hotScore);

  const before = (await getSkillBySlug("context-session-hygiene"))?.hotScore ?? 0;
  recordSkillEngagement("context-session-hygiene", "upvote");
  const after = (await getSkillBySlug("context-session-hygiene"))?.hotScore ?? 0;
  assert.equal(after, before + 5);
});

test("verifyAdminToken uses exact timing-safe match and loadCandidateStore reads store", async () => {
  const prev = process.env.SKILL_MARKET_ADMIN_TOKEN;
  process.env.SKILL_MARKET_ADMIN_TOKEN = "test-secret-admin-token-123";
  try {
    assert.equal(verifyAdminToken("test-secret-admin-token-123"), true);
    assert.equal(verifyAdminToken("wrong-token"), false);
    assert.equal(verifyAdminToken(""), false);
    assert.equal(verifyAdminToken(null), false);
  } finally {
    if (prev === undefined) {
      delete process.env.SKILL_MARKET_ADMIN_TOKEN;
    } else {
      process.env.SKILL_MARKET_ADMIN_TOKEN = prev;
    }
  }

  const loaded = await loadCandidateStore();
  assert.ok(Array.isArray(loaded.store.candidates));
  assert.ok(typeof loaded.store.updatedAt === "string");
});

test("extractMarkdownHeadings strips inline markdown and deduplicates repeated heading IDs", async () => {
  const { extractMarkdownHeadings } = await import("../src/lib/skills/parser.ts");
  const headings = extractMarkdownHeadings(
    "## **Quick Start**\n### `npx` Example\n### `npx` Example\n## [Links](https://example.com)",
  );
  assert.deepEqual(headings, [
    { id: "quick-start", text: "Quick Start", level: 2 },
    { id: "npx-example", text: "npx Example", level: 3 },
    { id: "npx-example-2", text: "npx Example", level: 3 },
    { id: "links", text: "Links", level: 2 },
  ]);
});
