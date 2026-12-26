export interface McpConfigItem {
  slug: string;
  transport: "http" | "stdio";
  installCmd: string;
}

export type McpServerJsonEntry = { url: string } | { command: string; args: string[] };

function tokenizeCommand(raw: string): string[] {
  const tokens: string[] = [];
  let current = "";
  let quote: '"' | "'" | null = null;
  for (let i = 0; i < raw.length; i += 1) {
    const ch = raw[i];
    if (quote) {
      if (ch === quote) {
        quote = null;
      } else {
        current += ch;
      }
    } else if (ch === '"' || ch === "'") {
      quote = ch;
    } else if (/\s/.test(ch)) {
      if (current) {
        tokens.push(current);
        current = "";
      }
    } else {
      current += ch;
    }
  }
  if (current) tokens.push(current);
  return tokens;
}

export function parseMcpServerEntry(item: McpConfigItem): McpServerJsonEntry {
  const cmd = item.installCmd.trim();
  const urlMatch = cmd.match(/https?:\/\/[^\s"']+/i);
  if (item.transport === "http" && urlMatch) {
    return { url: urlMatch[0] };
  }

  // Strip "claude mcp add <name> -- " prefix if present
  const afterDashDash = cmd.includes(" -- ") ? cmd.split(" -- ").slice(1).join(" -- ").trim() : cmd;
  const parts = tokenizeCommand(afterDashDash);
  if (parts.length === 0) {
    return { command: "npx", args: ["-y", item.slug] };
  }
  return {
    command: parts[0],
    args: parts.slice(1),
  };
}

export function buildMcpJsonConfig(items: McpConfigItem[]): string {
  const mcpServers: Record<string, McpServerJsonEntry> = {};
  for (const item of items) {
    mcpServers[item.slug] = parseMcpServerEntry(item);
  }
  return JSON.stringify({ mcpServers }, null, 2);
}

export function buildMcpCliBatch(items: McpConfigItem[]): string {
  return items
    .map((item) => item.installCmd.trim())
    .filter(Boolean)
    .join("\n");
}
