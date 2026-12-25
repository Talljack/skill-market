import { NextResponse } from "next/server";
import { siteConfig } from "@/config/site";
import { extractAdminTokenFromRequest, verifyAdminToken } from "@/lib/skills/candidates";
import { handleMcpJsonRpc, MCP_ADMIN_TOOLS, MCP_PUBLIC_TOOLS } from "@/lib/skills/mcp";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const CORS_HEADERS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
  "Access-Control-Allow-Headers":
    "Content-Type, Accept, Authorization, X-Admin-Token, Mcp-Session-Id, MCP-Protocol-Version, Last-Event-ID",
};

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

export async function DELETE() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

export async function GET(request: Request) {
  const accept = request.headers.get("accept") || "";
  if (accept.includes("text/event-stream") && !accept.includes("text/html")) {
    return new NextResponse(null, {
      status: 405,
      headers: {
        ...CORS_HEADERS,
        Allow: "POST, OPTIONS",
      },
    });
  }

  const adminToken = extractAdminTokenFromRequest(request);
  const isAdmin = verifyAdminToken(adminToken);
  const endpoint = `${siteConfig.brand.domain}/api/mcp`;

  return NextResponse.json(
    {
      name: "skill-market",
      version: "1.0.0",
      mode: isAdmin ? "admin" : "public",
      transport: "streamable-http",
      protocolVersion: "2025-03-26",
      endpoint,
      description:
        "Zero-install Remote HTTP MCP Server for SkillMarket — public read-only search/fetch by default, plus full maintainer skill & candidate management when authenticated with SKILL_MARKET_ADMIN_TOKEN.",
      setup: {
        claudeCodePublic: `claude mcp add --transport http skill-market ${endpoint}`,
        claudeCodeAdmin: `claude mcp add --transport http skill-market-admin ${endpoint} --header "Authorization: Bearer <SKILL_MARKET_ADMIN_TOKEN>"`,
        cursorMcpJson: {
          mcpServers: {
            "skill-market": {
              url: endpoint,
            },
          },
        },
      },
      publicTools: MCP_PUBLIC_TOOLS.map((t) => ({
        name: t.name,
        description: t.description,
      })),
      adminTools: MCP_ADMIN_TOOLS.map((t) => ({
        name: t.name,
        description: t.description,
      })),
    },
    { status: 200, headers: CORS_HEADERS },
  );
}

export async function POST(request: Request) {
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json(
      {
        jsonrpc: "2.0",
        id: null,
        error: { code: -32700, message: "Parse error: invalid JSON" },
      },
      { status: 400, headers: CORS_HEADERS },
    );
  }

  const adminToken = extractAdminTokenFromRequest(request);
  const result = await handleMcpJsonRpc(payload, { adminToken });
  if (result.status === 202 || result.body === null) {
    return new NextResponse(null, { status: 202, headers: CORS_HEADERS });
  }

  return NextResponse.json(result.body, {
    status: result.status,
    headers: CORS_HEADERS,
  });
}
