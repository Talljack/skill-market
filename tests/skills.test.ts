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

test("buildBatchInstallCommand quotes skill names with spaces and deduplicates entries", async () => {
  const { buildBatchInstallCommand } = await import("../src/lib/skills/parser.ts");
  const cmd = buildBatchInstallCommand("Talljack/skill-market", [
    "archify",
    "First Principles Thinking",
    "archify",
    "vite",
  ]);
  assert.equal(
    cmd,
    'npx skills add Talljack/skill-market --skill archify "First Principles Thinking" vite',
  );
});

test("SKILL_PACKS resolve valid skills and Chinese summaries + sort:new work", async () => {
  const { SKILL_PACKS, resolveSkillPackCommand } = await import("../src/lib/skills/packs.ts");
  const res = await listSkills({ sort: "new" });
  assert.ok(res.skills.length >= 200);

  const fp = res.skills.find((s) => s.slug === "first-principles");
  assert.ok(fp, "first-principles should exist");
  assert.ok(fp.descriptionZh && fp.descriptionZh.length >= 10, "descriptionZh should be populated");
  assert.ok(fp.addedAt, "addedAt timestamp should be populated");

  const zhSearch = await listSkills({ q: "第一性原理" });
  assert.ok(zhSearch.skills.some((s) => s.slug === "first-principles"));

  for (const pack of SKILL_PACKS) {
    const resolved = resolveSkillPackCommand(pack, res.skills, res.repo);
    assert.ok(resolved.matched.length >= 5, `pack ${pack.id} should match >= 5 skills`);
    assert.ok(resolved.command.startsWith("npx skills add "));
  }
});

test("parseGitHubSkillDirectory and bundled files reader handle nested files safely", async () => {
  const { parseGitHubSkillDirectory } = await import("../src/lib/skills/directory-sync.ts");
  const { isPreviewableSkillFile, listSkillBundledFiles, readSkillBundledFile } = await import(
    "../src/lib/skills/bundled-files.ts"
  );

  const loc = parseGitHubSkillDirectory(
    "https://github.com/vercel-labs/agent-skills/blob/main/skills/react-best-practices/SKILL.md",
  );
  assert.deepEqual(loc, {
    owner: "vercel-labs",
    repo: "agent-skills",
    branch: "main",
    dirPath: "skills/react-best-practices",
  });

  assert.equal(isPreviewableSkillFile("SKILL.md"), true);
  assert.equal(isPreviewableSkillFile("references/elon-algorithm.md"), true);
  assert.equal(isPreviewableSkillFile("../secret.env"), false);
  assert.equal(isPreviewableSkillFile(".env"), false);

  const files = await listSkillBundledFiles("first-principles");
  assert.ok(files.includes("SKILL.md"));
  assert.ok(files.length > 1, "first-principles should list bundled reference files");

  const subFile = files.find((f) => f !== "SKILL.md");
  assert.ok(subFile);
  const content = await readSkillBundledFile("first-principles", subFile);
  assert.ok(content && content.content.length > 20);
});

test("handleMcpJsonRpc implements MCP Streamable HTTP JSON-RPC 2.0 protocol and tools", async () => {
  const { handleMcpJsonRpc } = await import("../src/lib/skills/mcp.ts");

  const initRes = await handleMcpJsonRpc({
    jsonrpc: "2.0",
    id: 1,
    method: "initialize",
    params: { protocolVersion: "2025-03-26" },
  });
  assert.equal(initRes.status, 200);
  assert.ok(!Array.isArray(initRes.body) && initRes.body?.result);

  const notifRes = await handleMcpJsonRpc({
    jsonrpc: "2.0",
    method: "notifications/initialized",
  });
  assert.equal(notifRes.status, 202);
  assert.equal(notifRes.body, null);

  const toolsRes = await handleMcpJsonRpc({
    jsonrpc: "2.0",
    id: 2,
    method: "tools/list",
  });
  assert.equal(toolsRes.status, 200);
  const toolsBody = toolsRes.body as { result?: { tools?: Array<{ name: string }> } };
  assert.deepEqual(
    toolsBody.result?.tools?.map((t) => t.name),
    ["search_skills", "get_skill", "list_skill_packs"],
  );

  const searchCall = await handleMcpJsonRpc({
    jsonrpc: "2.0",
    id: 3,
    method: "tools/call",
    params: { name: "search_skills", arguments: { query: "第一性原理", limit: 3 } },
  });
  assert.equal(searchCall.status, 200);
  const searchText = (searchCall.body as { result?: { content?: Array<{ text: string }> } }).result
    ?.content?.[0]?.text;
  assert.ok(searchText?.includes("first-principles"));

  const getCall = await handleMcpJsonRpc({
    jsonrpc: "2.0",
    id: 4,
    method: "tools/call",
    params: { name: "get_skill", arguments: { slug: "first-principles" } },
  });
  assert.equal(getCall.status, 200);
  const getText = (getCall.body as { result?: { content?: Array<{ text: string }> } }).result
    ?.content?.[0]?.text;
  assert.ok(getText?.includes("First Principles"));
  assert.ok(getText?.includes("npx skills add"));

  const packsCall = await handleMcpJsonRpc({
    jsonrpc: "2.0",
    id: 5,
    method: "tools/call",
    params: { name: "list_skill_packs", arguments: { packId: "architecture-mastery" } },
  });
  assert.equal(packsCall.status, 200);
  const packsText = (packsCall.body as { result?: { content?: Array<{ text: string }> } }).result
    ?.content?.[0]?.text;
  assert.ok(packsText?.includes("First-Principles Architecture Pack"));

  const prevAdminToken = process.env.SKILL_MARKET_ADMIN_TOKEN;
  process.env.SKILL_MARKET_ADMIN_TOKEN = "mcp-admin-secret-999";
  try {
    const pubTools = await handleMcpJsonRpc({ jsonrpc: "2.0", id: 6, method: "tools/list" });
    const pubToolNames = (
      pubTools.body as { result?: { tools?: Array<{ name: string }> } }
    ).result?.tools?.map((t) => t.name);
    assert.deepEqual(pubToolNames, ["search_skills", "get_skill", "list_skill_packs"]);

    const unauthAdminCall = await handleMcpJsonRpc({
      jsonrpc: "2.0",
      id: 7,
      method: "tools/call",
      params: { name: "admin_list_candidates", arguments: {} },
    });
    const unauthResult = (
      unauthAdminCall.body as { result?: { isError?: boolean; content?: Array<{ text: string }> } }
    ).result;
    assert.equal(unauthResult?.isError, true);
    assert.ok(unauthResult?.content?.[0]?.text.includes("Unauthorized"));

    const adminTools = await handleMcpJsonRpc(
      { jsonrpc: "2.0", id: 8, method: "tools/list" },
      { adminToken: "mcp-admin-secret-999" },
    );
    const adminToolNames = (
      adminTools.body as { result?: { tools?: Array<{ name: string }> } }
    ).result?.tools?.map((t) => t.name);
    assert.deepEqual(adminToolNames, [
      "search_skills",
      "get_skill",
      "list_skill_packs",
      "admin_quick_add_skill",
      "admin_list_candidates",
      "admin_review_candidate",
      "admin_delete_skill",
      "admin_list_mcp_candidates",
    ]);

    const authCandidatesCall = await handleMcpJsonRpc(
      {
        jsonrpc: "2.0",
        id: 9,
        method: "tools/call",
        params: { name: "admin_list_candidates", arguments: { status: "pending" } },
      },
      { adminToken: "mcp-admin-secret-999" },
    );
    const authCandidatesRes = (
      authCandidatesCall.body as {
        result?: { isError?: boolean; content?: Array<{ text: string }> };
      }
    ).result;
    assert.ok(!authCandidatesRes?.isError);
    assert.ok(authCandidatesRes?.content?.[0]?.text.includes("Candidate Queue"));

    const mismatchDelete = await handleMcpJsonRpc(
      {
        jsonrpc: "2.0",
        id: 10,
        method: "tools/call",
        params: {
          name: "admin_delete_skill",
          arguments: { slug: "first-principles", confirmSlug: "wrong" },
        },
      },
      { adminToken: "mcp-admin-secret-999" },
    );
    const mismatchRes = (
      mismatchDelete.body as { result?: { isError?: boolean; content?: Array<{ text: string }> } }
    ).result;
    assert.equal(mismatchRes?.isError, true);
    assert.ok(mismatchRes?.content?.[0]?.text.includes("confirmSlug"));
  } finally {
    if (prevAdminToken === undefined) {
      delete process.env.SKILL_MARKET_ADMIN_TOKEN;
    } else {
      process.env.SKILL_MARKET_ADMIN_TOKEN = prevAdminToken;
    }
  }
});

test("buildMcpJsonConfig generates clean http and stdio mcpServers JSON", async () => {
  const { buildMcpJsonConfig } = await import("../src/lib/skills/mcp-config.ts");
  const jsonText = buildMcpJsonConfig([
    {
      slug: "supabase-mcp",
      transport: "http",
      installCmd: "claude mcp add --transport http supabase https://mcp.supabase.com/mcp",
    },
    {
      slug: "playwright-mcp",
      transport: "stdio",
      installCmd: "claude mcp add playwright -- npx -y @playwright/mcp@latest",
    },
  ]);
  const parsed = JSON.parse(jsonText) as {
    mcpServers: Record<string, { url?: string; command?: string; args?: string[] }>;
  };
  assert.deepEqual(parsed.mcpServers["supabase-mcp"], { url: "https://mcp.supabase.com/mcp" });
  assert.deepEqual(parsed.mcpServers["playwright-mcp"], {
    command: "npx",
    args: ["-y", "@playwright/mcp@latest"],
  });
});
