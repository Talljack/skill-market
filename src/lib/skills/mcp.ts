import { siteConfig } from "../../config/site.ts";
import { listSkillBundledFiles, readSkillBundledFile } from "./bundled-files.ts";
import {
  type CandidateStatus,
  loadCandidateStore,
  reviewCandidate,
  verifyAdminToken,
} from "./candidates.ts";
import { deletePublishedSkill, importAndPublishFullSkill } from "./directory-sync.ts";
import { loadMcpCandidateStore, type McpCandidateStatus } from "./mcp-candidates.ts";
import { resolveSkillPackCommand, SKILL_PACKS } from "./packs.ts";
import {
  CATEGORY_LABELS,
  SKILL_CATEGORIES,
  SKILL_SLUG_REGEX,
  type SkillCategory,
} from "./parser.ts";
import { getSkillBySlug, getSkillMarketConfig, listSkills } from "./registry.ts";

export interface JsonRpcRequest {
  jsonrpc?: string;
  id?: string | number | null;
  method?: string;
  params?: Record<string, unknown>;
}

export interface JsonRpcResponse {
  jsonrpc: "2.0";
  id: string | number | null;
  result?: unknown;
  error?: {
    code: number;
    message: string;
    data?: unknown;
  };
}

export interface McpRequestContext {
  adminToken?: string | null;
}

const SUPPORTED_PROTOCOLS = new Set(["2025-06-18", "2025-03-26", "2024-11-05"]);

export const MCP_PUBLIC_TOOLS = [
  {
    name: "search_skills",
    description:
      "Search SkillMarket's curated AI Agent Skills registry (214+ skills across 12 engineering, design, architecture, DevOps, data, security, and growth categories). Supports English or Chinese keywords.",
    inputSchema: {
      type: "object",
      properties: {
        query: {
          type: "string",
          description:
            "Keyword to search across skill name, slug, English description, Chinese summary, author, or tags (e.g. 'first principles', 'Next.js', '反 AI 味', 'Postgres').",
        },
        category: {
          type: "string",
          enum: [...SKILL_CATEGORIES],
          description: "Optional category filter.",
        },
        sort: {
          type: "string",
          enum: ["hot", "recommended", "new", "name"],
          description: "Sort order (default: 'hot').",
        },
        limit: {
          type: "number",
          description: "Maximum number of skills to return (1-30, default: 10).",
        },
      },
    },
  },
  {
    name: "get_skill",
    description:
      "Fetch the full SKILL.md instructions (or a specific bundled file like references/* or scripts/*) for a skill by slug, plus its bundled file list and 1-line npx install command.",
    inputSchema: {
      type: "object",
      properties: {
        slug: {
          type: "string",
          description:
            "Kebab-case skill slug returned by search_skills (e.g. 'first-principles', 'taste-skill').",
        },
        file: {
          type: "string",
          description:
            "Optional relative file path inside the skill folder (defaults to 'SKILL.md'; e.g. 'references/elon-musk-examples.md').",
        },
      },
      required: ["slug"],
    },
  },
  {
    name: "list_skill_packs",
    description:
      "List curated multi-skill Starter Packs (Next.js Full-Stack, Anti-Slop Taste Design, First-Principles Architecture, Indie Launch & Growth) with ready-to-run batch `npx skills add` commands.",
    inputSchema: {
      type: "object",
      properties: {
        packId: {
          type: "string",
          description:
            "Optional starter pack ID ('nextjs-fullstack', 'anti-slop-design', 'architecture-mastery', 'indie-growth').",
        },
      },
    },
  },
] as const;

export const MCP_ADMIN_TOOLS = [
  {
    name: "admin_quick_add_skill",
    description:
      "[Maintainer Admin] Import and atomically publish a full skill directory (SKILL.md + bundled references/* and scripts/*) straight to SkillMarket from a public GitHub repo, directory, or SKILL.md URL.",
    inputSchema: {
      type: "object",
      properties: {
        url: {
          type: "string",
          description:
            "HTTPS GitHub repository, skill directory, or raw SKILL.md URL to import and publish.",
        },
        slug: {
          type: "string",
          description: "Optional custom kebab-case slug override.",
        },
        category: {
          type: "string",
          enum: [...SKILL_CATEGORIES],
          description: "Optional category override (auto-inferred if omitted).",
        },
        summaryZh: {
          type: "string",
          description: "Optional concise 1-sentence Chinese summary (30-65 chars).",
        },
      },
      required: ["url"],
    },
  },
  {
    name: "admin_list_candidates",
    description:
      "[Maintainer Admin] List daily DeepSeek-discovered GitHub skill candidates in the review queue (pending, approved, or rejected).",
    inputSchema: {
      type: "object",
      properties: {
        status: {
          type: "string",
          enum: ["pending", "approved", "rejected"],
          description: "Candidate queue filter (default: 'pending').",
        },
        limit: {
          type: "number",
          description: "Maximum number of candidates to return (1-50, default: 20).",
        },
      },
    },
  },
  {
    name: "admin_review_candidate",
    description:
      "[Maintainer Admin] Approve or reject a discovered skill candidate by candidate ID or slug. Approving atomically syncs the full upstream skill directory into SkillMarket.",
    inputSchema: {
      type: "object",
      properties: {
        id: {
          type: "string",
          description: "Candidate ID or candidate slug from admin_list_candidates.",
        },
        action: {
          type: "string",
          enum: ["approve", "reject"],
          description: "Review decision: 'approve' to publish live, or 'reject' to ignore.",
        },
        category: {
          type: "string",
          enum: [...SKILL_CATEGORIES],
          description: "Optional category override when approving.",
        },
        slug: {
          type: "string",
          description: "Optional target slug override when approving.",
        },
      },
      required: ["id", "action"],
    },
  },
  {
    name: "admin_delete_skill",
    description:
      "[Maintainer Admin] Remove a published skill directory from SkillMarket in a single atomic commit. Requires confirmSlug matching slug.",
    inputSchema: {
      type: "object",
      properties: {
        slug: {
          type: "string",
          description: "Kebab-case slug of the skill to delete.",
        },
        confirmSlug: {
          type: "string",
          description: "Must exactly match slug to confirm deletion.",
        },
      },
      required: ["slug", "confirmSlug"],
    },
  },
  {
    name: "admin_list_mcp_candidates",
    description:
      "[Maintainer Admin] List trending GitHub MCP Servers discovered daily by the GitHub Action + DeepSeek radar (pending, bookmarked, or rejected).",
    inputSchema: {
      type: "object",
      properties: {
        status: {
          type: "string",
          enum: ["pending", "bookmarked", "rejected"],
          description: "MCP candidate queue filter (default: 'pending').",
        },
        limit: {
          type: "number",
          description: "Maximum number of MCP servers to return (1-30, default: 15).",
        },
      },
    },
  },
] as const;

export const MCP_TOOLS_DEFINITION = MCP_PUBLIC_TOOLS;

const ADMIN_TOOL_NAMES = new Set<string>(MCP_ADMIN_TOOLS.map((t) => t.name));

async function executeMcpToolCall(
  toolName: string,
  args: Record<string, unknown>,
  isAdmin: boolean,
): Promise<{ content: Array<{ type: "text"; text: string }>; isError?: boolean }> {
  if (ADMIN_TOOL_NAMES.has(toolName) && !isAdmin) {
    return {
      isError: true,
      content: [
        {
          type: "text",
          text: `Unauthorized: "${toolName}" requires maintainer SKILL_MARKET_ADMIN_TOKEN via Authorization: Bearer <token> header.`,
        },
      ],
    };
  }

  if (toolName === "search_skills") {
    const query = typeof args.query === "string" ? args.query.trim() : undefined;
    const category = typeof args.category === "string" ? args.category.trim() : undefined;
    const sortRaw = typeof args.sort === "string" ? args.sort : "hot";
    const sort =
      sortRaw === "hot" || sortRaw === "recommended" || sortRaw === "new" || sortRaw === "name"
        ? sortRaw
        : "hot";
    const rawLimit = typeof args.limit === "number" ? args.limit : 10;
    const limit = Math.max(1, Math.min(30, Math.floor(rawLimit)));

    const res = await listSkills({ q: query, category, sort });
    const slice = res.skills.slice(0, limit);

    if (slice.length === 0) {
      return {
        content: [
          {
            type: "text",
            text: `No skills matched query="${query || ""}" category="${category || "all"}". Try broader keywords or list_skill_packs.`,
          },
        ],
      };
    }

    const lines: string[] = [
      `Found ${res.skills.length} matching skill(s) in ${res.repo} (showing top ${slice.length}):`,
      "",
    ];
    for (const s of slice) {
      const catEn = CATEGORY_LABELS[s.category]?.en || s.category;
      const cliName = /\s/.test(s.name) ? `"${s.name}"` : s.name;
      lines.push(
        `- **${s.name}** (slug: \`${s.slug}\`, category: ${catEn}, hot: ${s.hotScore}, files: ${s.fileCount}, author: ${s.author})`,
        ...(s.descriptionZh ? [`  - Summary (ZH): ${s.descriptionZh}`] : []),
        `  - Trigger (EN): ${s.description}`,
        `  - Install: \`npx skills add ${res.repo} --skill ${cliName}\``,
      );
    }
    lines.push(
      "",
      "Call `get_skill` with `{ slug }` to load full SKILL.md instructions or bundled reference files.",
    );

    return { content: [{ type: "text", text: lines.join("\n") }] };
  }

  if (toolName === "get_skill") {
    const slug = typeof args.slug === "string" ? args.slug.trim().toLowerCase() : "";
    const file = typeof args.file === "string" && args.file.trim() ? args.file.trim() : "SKILL.md";

    if (!SKILL_SLUG_REGEX.test(slug)) {
      return {
        isError: true,
        content: [
          {
            type: "text",
            text: `Invalid skill slug "${slug}". Pass a kebab-case slug from search_skills.`,
          },
        ],
      };
    }

    const [skill, bundledFiles] = await Promise.all([
      getSkillBySlug(slug),
      listSkillBundledFiles(slug),
    ]);
    if (!skill) {
      return {
        isError: true,
        content: [{ type: "text", text: `Skill "${slug}" not found in SkillMarket.` }],
      };
    }

    if (file !== "SKILL.md") {
      const subFile = await readSkillBundledFile(slug, file);
      if (!subFile) {
        return {
          isError: true,
          content: [
            {
              type: "text",
              text: `Bundled file "${file}" not found in skill "${slug}". Available files: ${bundledFiles.join(", ")}`,
            },
          ],
        };
      }
      return {
        content: [
          {
            type: "text",
            text: [
              `# ${skill.name} — ${file}`,
              `- Slug: \`${skill.slug}\``,
              `- Bundled files: ${bundledFiles.map((f) => `\`${f}\``).join(", ")}`,
              "",
              subFile.content,
            ].join("\n"),
          },
        ],
      };
    }

    const header = [
      `# ${skill.name} (\`${skill.slug}\`)`,
      `- Category: ${CATEGORY_LABELS[skill.category]?.en || skill.category} (${CATEGORY_LABELS[skill.category]?.zh || skill.category})`,
      `- Author: ${skill.author} | Hot Score: ${skill.hotScore} | License: ${skill.license}`,
      ...(skill.descriptionZh ? [`- Summary (ZH): ${skill.descriptionZh}`] : []),
      `- Install locally: \`${skill.install.npxSkills}\``,
      `- Web URL: ${siteConfig.brand.domain}/skills/${skill.slug}`,
      `- Bundled files (${bundledFiles.length}): ${bundledFiles.map((f) => `\`${f}\``).join(", ")}`,
      ...(bundledFiles.length > 1
        ? [
            `  (Call \`get_skill\` with \`{ "slug": "${skill.slug}", "file": "<path>" }\` to read any bundled reference or script.)`,
          ]
        : []),
      "",
      "---",
      "",
      skill.rawMarkdown,
    ].join("\n");

    return { content: [{ type: "text", text: header }] };
  }

  if (toolName === "list_skill_packs") {
    const packId = typeof args.packId === "string" ? args.packId.trim() : "";
    const [{ skills }, cfg] = await Promise.all([
      listSkills(),
      Promise.resolve(getSkillMarketConfig()),
    ]);
    const targetPacks = packId ? SKILL_PACKS.filter((p) => p.id === packId) : [...SKILL_PACKS];

    if (targetPacks.length === 0) {
      return {
        isError: true,
        content: [
          {
            type: "text",
            text: `Starter pack "${packId}" not found. Available IDs: ${SKILL_PACKS.map((p) => p.id).join(", ")}`,
          },
        ],
      };
    }

    const lines: string[] = ["# SkillMarket Curated Starter Packs", ""];
    for (const pack of targetPacks) {
      const resolved = resolveSkillPackCommand(pack, skills, cfg.githubRepo);
      lines.push(
        `## ${pack.title.en} / ${pack.title.zh} (\`${pack.id}\`)`,
        `${pack.subtitle.en}`,
        `- Batch Install: \`${resolved.command}\``,
        `- Included Skills (${resolved.matched.length}):`,
      );
      for (const s of resolved.matched) {
        lines.push(`  - \`${s.slug}\` (${s.name}): ${s.descriptionZh || s.description}`);
      }
      lines.push("");
    }
    return { content: [{ type: "text", text: lines.join("\n") }] };
  }

  // --- Maintainer Admin Tools ---
  if (toolName === "admin_quick_add_skill") {
    const url = typeof args.url === "string" ? args.url.trim() : "";
    const slug = typeof args.slug === "string" && args.slug.trim() ? args.slug.trim() : undefined;
    const rawCat = typeof args.category === "string" ? args.category.trim() : "";
    const category = (SKILL_CATEGORIES as readonly string[]).includes(rawCat)
      ? (rawCat as SkillCategory)
      : undefined;
    const summaryZh =
      typeof args.summaryZh === "string" && args.summaryZh.trim()
        ? args.summaryZh.trim()
        : undefined;

    if (!url) {
      return {
        isError: true,
        content: [{ type: "text", text: "Missing required argument `url`." }],
      };
    }

    const res = await importAndPublishFullSkill({
      sourceUrl: url,
      slug,
      category,
      summaryZh,
      commitMessage: `feat(skills): mcp admin quick-add ${slug || url}`,
    });

    if (!res.ok) {
      return {
        isError: true,
        content: [{ type: "text", text: `Failed to import skill: ${res.error}` }],
      };
    }

    return {
      content: [
        {
          type: "text",
          text: [
            `Published **${res.name || res.slug}** (\`${res.slug}\`) to SkillMarket (${res.mode}).`,
            `- Category: ${res.category}`,
            `- Synced files: ${res.fileCount ?? 1}`,
            `- Live URL: ${siteConfig.brand.domain}${res.url}`,
          ].join("\n"),
        },
      ],
    };
  }

  if (toolName === "admin_list_candidates") {
    const rawStatus = typeof args.status === "string" ? args.status.trim() : "pending";
    const statusFilter: CandidateStatus =
      rawStatus === "approved" || rawStatus === "rejected" ? rawStatus : "pending";
    const rawLimit = typeof args.limit === "number" ? args.limit : 20;
    const limit = Math.max(1, Math.min(50, Math.floor(rawLimit)));

    const { store, source } = await loadCandidateStore();
    const counts = {
      pending: store.candidates.filter((c) => c.status === "pending").length,
      approved: store.candidates.filter((c) => c.status === "approved").length,
      rejected: store.candidates.filter((c) => c.status === "rejected").length,
    };

    const filtered = store.candidates
      .filter((c) => c.status === statusFilter)
      .sort((a, b) => b.qualityScore - a.qualityScore || b.stars - a.stars)
      .slice(0, limit);

    const lines: string[] = [
      `# SkillMarket Candidate Queue (${source})`,
      `- Counts: pending=${counts.pending}, approved=${counts.approved}, rejected=${counts.rejected}`,
      `- Updated: ${store.updatedAt}`,
      "",
    ];

    if (filtered.length === 0) {
      lines.push(`No candidates with status="${statusFilter}".`);
    } else {
      for (const c of filtered) {
        lines.push(
          `- **${c.name}** (id: \`${c.id}\`, slug: \`${c.slug}\`, score: ${c.qualityScore}/100, stars: ${c.stars}, category: \`${c.category}\`)`,
          `  - Repo: ${c.repo} (${c.sourceUrl})`,
          `  - Summary (ZH): ${c.summaryZh}`,
        );
      }
      if (statusFilter === "pending") {
        lines.push(
          "",
          "Call `admin_review_candidate` with `{ id, action: 'approve' | 'reject' }` to publish or dismiss.",
        );
      }
    }

    return { content: [{ type: "text", text: lines.join("\n") }] };
  }

  if (toolName === "admin_review_candidate") {
    const id = typeof args.id === "string" ? args.id.trim() : "";
    const action = args.action === "approve" || args.action === "reject" ? args.action : null;
    const rawCat = typeof args.category === "string" ? args.category.trim() : "";
    const category = (SKILL_CATEGORIES as readonly string[]).includes(rawCat)
      ? (rawCat as SkillCategory)
      : undefined;
    const slug = typeof args.slug === "string" && args.slug.trim() ? args.slug.trim() : undefined;

    if (!id || !action) {
      return {
        isError: true,
        content: [
          {
            type: "text",
            text: "Both `id` (candidate id or slug) and `action` ('approve' | 'reject') are required.",
          },
        ],
      };
    }

    const res = await reviewCandidate({ id, action, category, slug });
    if (!res.ok) {
      return {
        isError: true,
        content: [{ type: "text", text: `Review failed: ${res.error}` }],
      };
    }

    if (action === "reject") {
      return {
        content: [{ type: "text", text: `Rejected candidate "${id}".` }],
      };
    }

    return {
      content: [
        {
          type: "text",
          text: [
            `Approved and published \`${res.publishedSlug}\` (${res.fileCount ?? 1} file(s) synced).`,
            `- Live URL: ${siteConfig.brand.domain}${res.url}`,
            ...(res.error ? [`- Note: ${res.error}`] : []),
          ].join("\n"),
        },
      ],
    };
  }

  if (toolName === "admin_delete_skill") {
    const slug = typeof args.slug === "string" ? args.slug.trim().toLowerCase() : "";
    const confirmSlug =
      typeof args.confirmSlug === "string" ? args.confirmSlug.trim().toLowerCase() : "";

    if (!slug || slug !== confirmSlug) {
      return {
        isError: true,
        content: [
          {
            type: "text",
            text: "Safety check failed: `confirmSlug` must exactly match `slug` to delete a published skill.",
          },
        ],
      };
    }

    const res = await deletePublishedSkill({
      slug,
      commitMessage: `chore(skills): mcp admin remove ${slug}`,
    });
    if (!res.ok) {
      return {
        isError: true,
        content: [{ type: "text", text: `Delete failed: ${res.error}` }],
      };
    }

    return {
      content: [
        {
          type: "text",
          text: `Removed skill \`${res.slug}\` (${res.deletedFiles ?? 1} file(s)) from SkillMarket (${res.mode}).`,
        },
      ],
    };
  }

  if (toolName === "admin_list_mcp_candidates") {
    const rawStatus = typeof args.status === "string" ? args.status.trim() : "pending";
    const statusFilter: McpCandidateStatus =
      rawStatus === "bookmarked" || rawStatus === "rejected" ? rawStatus : "pending";
    const rawLimit = typeof args.limit === "number" ? args.limit : 15;
    const limit = Math.max(1, Math.min(30, Math.floor(rawLimit)));

    const { store, source } = await loadMcpCandidateStore();
    const counts = {
      pending: store.candidates.filter((c) => c.status === "pending").length,
      bookmarked: store.candidates.filter((c) => c.status === "bookmarked").length,
      rejected: store.candidates.filter((c) => c.status === "rejected").length,
    };
    const filtered = store.candidates
      .filter((c) => c.status === statusFilter)
      .sort((a, b) => b.qualityScore - a.qualityScore || b.stars - a.stars)
      .slice(0, limit);

    const lines: string[] = [
      `# Daily Discovered MCP Servers (${source})`,
      `- Counts: pending=${counts.pending}, bookmarked=${counts.bookmarked}, rejected=${counts.rejected}`,
      `- Updated: ${store.updatedAt}`,
      "",
    ];
    if (filtered.length === 0) {
      lines.push(`No MCP candidates with status="${statusFilter}".`);
    } else {
      for (const item of filtered) {
        lines.push(
          `- **${item.name}** (\`${item.repo}\`, ${item.stars}★, score: ${item.qualityScore}/100, transport: ${item.transport})`,
          `  - Summary (ZH): ${item.summaryZh}`,
          `  - Install: \`${item.installCmd}\``,
          `  - Repo: ${item.repoUrl}`,
        );
      }
    }
    return { content: [{ type: "text", text: lines.join("\n") }] };
  }

  return {
    isError: true,
    content: [{ type: "text", text: `Unknown tool "${toolName}".` }],
  };
}

async function handleSingleRpc(
  req: JsonRpcRequest,
  isAdmin: boolean,
): Promise<JsonRpcResponse | null> {
  const isNotification = req.id === undefined;
  const id = req.id ?? null;

  if (req.jsonrpc !== "2.0" || typeof req.method !== "string") {
    return {
      jsonrpc: "2.0",
      id,
      error: { code: -32600, message: "Invalid JSON-RPC 2.0 request" },
    };
  }

  if (isNotification || req.method.startsWith("notifications/")) {
    return null;
  }

  switch (req.method) {
    case "initialize": {
      const requestedVersion =
        typeof req.params?.protocolVersion === "string" ? req.params.protocolVersion : "";
      const protocolVersion = SUPPORTED_PROTOCOLS.has(requestedVersion)
        ? requestedVersion
        : "2025-03-26";
      return {
        jsonrpc: "2.0",
        id,
        result: {
          protocolVersion,
          capabilities: {
            tools: { listChanged: false },
          },
          serverInfo: {
            name: isAdmin ? "skill-market (admin)" : "skill-market",
            version: "1.0.0",
          },
          instructions: isAdmin
            ? "Maintainer Admin MCP session active: use search_skills/get_skill/list_skill_packs to browse, and admin_quick_add_skill, admin_list_candidates, admin_review_candidate, or admin_delete_skill to manage SkillMarket live."
            : "Use search_skills to discover curated AI Agent Skills across 12 engineering/design categories, get_skill to read full SKILL.md SOPs or bundled references/scripts on demand, and list_skill_packs for multi-skill batch install commands.",
        },
      };
    }

    case "ping":
      return { jsonrpc: "2.0", id, result: {} };

    case "tools/list":
      return {
        jsonrpc: "2.0",
        id,
        result: {
          tools: isAdmin ? [...MCP_PUBLIC_TOOLS, ...MCP_ADMIN_TOOLS] : MCP_PUBLIC_TOOLS,
        },
      };

    case "resources/list":
      return { jsonrpc: "2.0", id, result: { resources: [] } };

    case "prompts/list":
      return { jsonrpc: "2.0", id, result: { prompts: [] } };

    case "tools/call": {
      const toolName = typeof req.params?.name === "string" ? req.params.name : "";
      const rawArgs = req.params?.arguments;
      const toolArgs =
        rawArgs && typeof rawArgs === "object" && !Array.isArray(rawArgs)
          ? (rawArgs as Record<string, unknown>)
          : {};
      if (!toolName) {
        return {
          jsonrpc: "2.0",
          id,
          error: { code: -32602, message: "Missing tool name in tools/call" },
        };
      }
      const result = await executeMcpToolCall(toolName, toolArgs, isAdmin);
      return { jsonrpc: "2.0", id, result };
    }

    default:
      return {
        jsonrpc: "2.0",
        id,
        error: { code: -32601, message: `Method not found: ${req.method}` },
      };
  }
}

export async function handleMcpJsonRpc(
  payload: unknown,
  ctx: McpRequestContext = {},
): Promise<{ status: 200 | 202 | 400; body: JsonRpcResponse | JsonRpcResponse[] | null }> {
  const isAdmin = verifyAdminToken(ctx.adminToken);

  if (Array.isArray(payload)) {
    if (payload.length === 0) {
      return {
        status: 400,
        body: {
          jsonrpc: "2.0",
          id: null,
          error: { code: -32600, message: "Empty JSON-RPC batch" },
        },
      };
    }
    const responses = (
      await Promise.all(payload.map((item) => handleSingleRpc(item as JsonRpcRequest, isAdmin)))
    ).filter((r): r is JsonRpcResponse => r !== null);

    if (responses.length === 0) {
      return { status: 202, body: null };
    }
    return { status: 200, body: responses };
  }

  if (!payload || typeof payload !== "object") {
    return {
      status: 400,
      body: {
        jsonrpc: "2.0",
        id: null,
        error: { code: -32600, message: "Invalid JSON-RPC payload" },
      },
    };
  }

  const single = await handleSingleRpc(payload as JsonRpcRequest, isAdmin);
  if (!single) {
    return { status: 202, body: null };
  }
  return { status: 200, body: single };
}
