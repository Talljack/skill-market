"use client";

import {
  Activity,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  ExternalLink,
  KeyRound,
  Layers,
  Link2,
  Lock,
  LogOut,
  Play,
  Plus,
  RefreshCw,
  Server,
  ShieldCheck,
  Sparkles,
  Star,
  Terminal,
  X,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { AdminPublishedSkills } from "@/components/admin-published-skills";
import { CATEGORY_LABELS } from "@/components/skill-catalog";
import { siteConfig } from "@/config/site";
import { useI18n } from "@/lib/i18n/provider";
import type { CandidateStatus, SkillCandidate } from "@/lib/skills/candidates";
import type { McpCandidate, McpCandidateStatus } from "@/lib/skills/mcp-candidates";
import { SKILL_CATEGORIES, type SkillCategory } from "@/lib/skills/parser";
import { cn, formatDateTime } from "@/lib/utils";

interface CandidatesResponse {
  source: "github" | "local";
  updatedAt: string;
  counts: {
    pending: number;
    approved: number;
    rejected: number;
  };
  candidates: SkillCandidate[];
}

interface McpToolMeta {
  name: string;
  description: string;
  inputSchema?: {
    required?: string[];
    properties?: Record<string, { type?: string; description?: string }>;
  };
}

interface McpCandidatesResponse {
  source: "github" | "local";
  updatedAt: string;
  counts: {
    pending: number;
    bookmarked: number;
    rejected: number;
  };
  candidates: McpCandidate[];
}

type AdminSection = "candidates" | "published" | "mcp";

const ADMIN_TOKEN_SESSION_KEY = "skill_market_admin_token";

const DEFAULT_TOOL_ARGS: Record<string, string> = {
  search_skills: JSON.stringify({ query: "第一性原理", limit: 3 }, null, 2),
  get_skill: JSON.stringify({ slug: "first-principles" }, null, 2),
  list_skill_packs: JSON.stringify({ packId: "architecture-mastery" }, null, 2),
  admin_list_candidates: JSON.stringify({ status: "pending", limit: 10 }, null, 2),
  admin_list_mcp_candidates: JSON.stringify({ status: "pending", limit: 10 }, null, 2),
  admin_quick_add_skill: JSON.stringify(
    {
      url: "https://github.com/owner/repo/blob/main/skills/example/SKILL.md",
      category: "workflow",
    },
    null,
    2,
  ),
  admin_review_candidate: JSON.stringify({ id: "candidate-slug", action: "approve" }, null, 2),
  admin_delete_skill: JSON.stringify({ slug: "demo-skill", confirmSlug: "demo-skill" }, null, 2),
};

export default function AdminPage() {
  const { locale } = useI18n();
  const isZh = locale === "zh";

  const [section, setSection] = useState<AdminSection>("candidates");
  const [token, setToken] = useState("");
  const [tokenInput, setTokenInput] = useState("");
  const [data, setData] = useState<CandidatesResponse | null>(null);
  const [tab, setTab] = useState<CandidateStatus>("pending");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; href?: string } | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [categoryOverrides, setCategoryOverrides] = useState<Record<string, SkillCategory>>({});
  const [quickUrl, setQuickUrl] = useState("");
  const [quickCategory, setQuickCategory] = useState<SkillCategory | "auto">("auto");
  const [quickAdding, setQuickAdding] = useState(false);

  // MCP Console state
  const [mcpStatus, setMcpStatus] = useState<{
    online: boolean;
    protocolVersion: string;
    serverName: string;
    latencyMs: number;
    tools: McpToolMeta[];
  } | null>(null);
  const [probingMcp, setProbingMcp] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [selectedTool, setSelectedTool] = useState<string>("admin_list_candidates");
  const [toolArgsText, setToolArgsText] = useState<string>(DEFAULT_TOOL_ARGS.admin_list_candidates);
  const [sendWithAuth, setSendWithAuth] = useState(true);
  const [runningTool, setRunningTool] = useState(false);
  const [toolOutput, setToolOutput] = useState<{
    latencyMs: number;
    isError: boolean;
    text: string;
  } | null>(null);
  const [mcpRadar, setMcpRadar] = useState<McpCandidatesResponse | null>(null);
  const [mcpRadarTab, setMcpRadarTab] = useState<McpCandidateStatus | "all">("bookmarked");
  const [mcpBusyId, setMcpBusyId] = useState<string | null>(null);

  const mcpEndpoint = useMemo(() => {
    const base =
      typeof window !== "undefined" && window.location.origin
        ? window.location.origin.includes("127.0.0.1") ||
          window.location.origin.includes("localhost")
          ? siteConfig.brand.domain
          : window.location.origin
        : siteConfig.brand.domain;
    return `${base.replace(/\/+$/, "")}/api/mcp`;
  }, []);

  const fetchCandidates = useCallback(
    async (adminToken: string) => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch("/api/admin/candidates", {
          headers: { Authorization: `Bearer ${adminToken}` },
          cache: "no-store",
        });
        if (res.status === 401) {
          sessionStorage.removeItem(ADMIN_TOKEN_SESSION_KEY);
          setToken("");
          setData(null);
          setError(
            isZh
              ? "Admin Token 无效或未配置，请检查 SKILL_MARKET_ADMIN_TOKEN。"
              : "Invalid Admin Token. Check SKILL_MARKET_ADMIN_TOKEN.",
          );
          return false;
        }
        if (!res.ok) {
          setError(isZh ? "加载候选列表失败，请稍后重试。" : "Failed to load candidates.");
          return false;
        }
        const json = (await res.json()) as CandidatesResponse;
        setData(json);
        setToken(adminToken);
        sessionStorage.setItem(ADMIN_TOKEN_SESSION_KEY, adminToken);
        return true;
      } finally {
        setLoading(false);
      }
    },
    [isZh],
  );

  const probeMcpServer = useCallback(async (adminToken: string) => {
    if (!adminToken) return;
    setProbingMcp(true);
    const t0 = performance.now();
    try {
      const res = await fetch("/api/mcp", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify([
          {
            jsonrpc: "2.0",
            id: 1,
            method: "initialize",
            params: { protocolVersion: "2025-03-26" },
          },
          {
            jsonrpc: "2.0",
            id: 2,
            method: "tools/list",
          },
        ]),
      });
      const latencyMs = Math.max(1, Math.round(performance.now() - t0));
      if (!res.ok) {
        setMcpStatus(null);
        return;
      }
      const batch = (await res.json()) as Array<{
        id: number;
        result?: {
          protocolVersion?: string;
          serverInfo?: { name?: string };
          tools?: McpToolMeta[];
        };
      }>;
      const initRes = batch.find((item) => item.id === 1)?.result;
      const toolsRes = batch.find((item) => item.id === 2)?.result;
      setMcpStatus({
        online: true,
        protocolVersion: initRes?.protocolVersion || "2025-03-26",
        serverName: initRes?.serverInfo?.name || "skill-market (admin)",
        latencyMs,
        tools: toolsRes?.tools || [],
      });
    } catch {
      setMcpStatus(null);
    } finally {
      setProbingMcp(false);
    }
  }, []);

  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(ADMIN_TOKEN_SESSION_KEY);
      if (saved) {
        void fetchCandidates(saved);
      }
    } catch {
      // ignore storage errors
    }
  }, [fetchCandidates]);

  const fetchMcpRadar = useCallback(async (adminToken: string) => {
    if (!adminToken) return;
    try {
      const res = await fetch("/api/admin/mcp-candidates", {
        headers: { Authorization: `Bearer ${adminToken}` },
        cache: "no-store",
      });
      if (res.ok) {
        setMcpRadar((await res.json()) as McpCandidatesResponse);
      }
    } catch {
      // ignore
    }
  }, []);

  const handleReviewMcpCandidate = async (
    candidate: McpCandidate,
    action: "bookmark" | "reject",
  ) => {
    if (!token) return;
    setMcpBusyId(candidate.id);
    try {
      const res = await fetch("/api/admin/mcp-candidates", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ id: candidate.id, action }),
      });
      if (res.ok) {
        await fetchMcpRadar(token);
      }
    } finally {
      setMcpBusyId(null);
    }
  };

  useEffect(() => {
    if (token && section === "mcp") {
      if (!mcpStatus && !probingMcp) {
        void probeMcpServer(token);
      }
      if (!mcpRadar) {
        void fetchMcpRadar(token);
      }
    }
  }, [token, section, mcpStatus, probingMcp, probeMcpServer, mcpRadar, fetchMcpRadar]);

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tokenInput.trim()) return;
    await fetchCandidates(tokenInput.trim());
  };

  const handleLock = () => {
    sessionStorage.removeItem(ADMIN_TOKEN_SESSION_KEY);
    setToken("");
    setTokenInput("");
    setData(null);
    setMcpStatus(null);
    setToast(null);
  };

  const handleCopySnippet = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      // ignore
    }
  };

  const handleSelectTool = (toolName: string) => {
    setSelectedTool(toolName);
    setToolArgsText(DEFAULT_TOOL_ARGS[toolName] || "{}");
    setToolOutput(null);
  };

  const handleRunMcpTool = async (e: React.FormEvent) => {
    e.preventDefault();
    let parsedArgs: Record<string, unknown> = {};
    try {
      const raw = toolArgsText.trim() ? JSON.parse(toolArgsText) : {};
      if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
        setToolOutput({
          latencyMs: 0,
          isError: true,
          text: isZh ? "参数必须是 JSON 对象（例如 {}）" : "Arguments must be a JSON object",
        });
        return;
      }
      parsedArgs = raw as Record<string, unknown>;
    } catch (err) {
      setToolOutput({
        latencyMs: 0,
        isError: true,
        text: `JSON Parse Error: ${err instanceof Error ? err.message : String(err)}`,
      });
      return;
    }

    setRunningTool(true);
    const t0 = performance.now();
    try {
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };
      if (sendWithAuth && token) {
        headers.Authorization = `Bearer ${token}`;
      }
      const res = await fetch("/api/mcp", {
        method: "POST",
        headers,
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: Date.now(),
          method: "tools/call",
          params: {
            name: selectedTool,
            arguments: parsedArgs,
          },
        }),
      });
      const latencyMs = Math.max(1, Math.round(performance.now() - t0));
      const json = (await res.json()) as {
        result?: { isError?: boolean; content?: Array<{ text?: string }> };
        error?: { code: number; message: string };
      };

      if (json.error) {
        setToolOutput({
          latencyMs,
          isError: true,
          text: `JSON-RPC Error (${json.error.code}): ${json.error.message}`,
        });
        return;
      }

      const text =
        json.result?.content?.map((c) => c.text || "").join("\n") || JSON.stringify(json, null, 2);
      setToolOutput({
        latencyMs,
        isError: Boolean(json.result?.isError),
        text,
      });

      if (
        !json.result?.isError &&
        (selectedTool === "admin_quick_add_skill" || selectedTool === "admin_review_candidate")
      ) {
        void fetchCandidates(token);
      }
    } catch (err) {
      setToolOutput({
        latencyMs: Math.max(1, Math.round(performance.now() - t0)),
        isError: true,
        text: err instanceof Error ? err.message : "Network error",
      });
    } finally {
      setRunningTool(false);
    }
  };

  const handleQuickAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !quickUrl.trim()) return;
    setQuickAdding(true);
    setToast(null);
    setError(null);
    try {
      const res = await fetch("/api/admin/quick-add", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          url: quickUrl.trim(),
          ...(quickCategory !== "auto" ? { category: quickCategory } : {}),
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        slug?: string;
        name?: string;
        fileCount?: number;
        url?: string;
        error?: string;
      };
      if (!res.ok || !json.ok) {
        setError(json.error || (isZh ? "一键添加失败" : "Quick add failed"));
        return;
      }
      setQuickUrl("");
      setQuickCategory("auto");
      const filesLabel =
        json.fileCount && json.fileCount > 1 ? `（完整同步 ${json.fileCount} 个文件）` : "";
      const filesLabelEn =
        json.fileCount && json.fileCount > 1 ? ` (${json.fileCount} files synced)` : "";
      setToast({
        message: isZh
          ? `已一键上架「${json.name || json.slug}」${filesLabel}，无需操作 GitHub，直接在线生效。`
          : `Published "${json.name || json.slug}"${filesLabelEn} directly — live now.`,
        href: json.url,
      });
    } finally {
      setQuickAdding(false);
    }
  };

  const handleReview = async (candidate: SkillCandidate, action: "approve" | "reject") => {
    if (!token) return;
    setBusyId(candidate.id);
    setToast(null);
    setError(null);
    try {
      const chosenCategory = categoryOverrides[candidate.id] || candidate.category;
      const res = await fetch(`/api/admin/candidates/${encodeURIComponent(candidate.id)}`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          action,
          category: chosenCategory,
          slug: candidate.slug,
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        publishedSlug?: string;
        fileCount?: number;
        url?: string;
        error?: string;
      };
      if (!res.ok || !json.ok) {
        setError(json.error || (isZh ? "操作失败" : "Action failed"));
        return;
      }
      if (action === "approve") {
        const filesNote =
          json.fileCount && json.fileCount > 1 ? `（含目录内 ${json.fileCount} 个文件）` : "";
        setToast({
          message: isZh
            ? `已确认加入「${candidate.name}」${filesNote}，Skill 已原子提交到主分支并上线。`
            : `Approved "${candidate.name}" (${json.fileCount ?? 1} files) and published to main.`,
          href: json.url,
        });
      } else {
        setToast({
          message: isZh ? `已忽略「${candidate.name}」。` : `Rejected "${candidate.name}".`,
        });
      }
      await fetchCandidates(token);
    } finally {
      setBusyId(null);
    }
  };

  if (!token || !data) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 sm:px-6 sm:py-24">
        <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 sm:p-8">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--bg-subtle)] text-[var(--accent)]">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight text-[var(--text-primary)]">
                {isZh ? "SkillMarket 管理控制台" : "SkillMarket Admin Console"}
              </h1>
              <p className="text-xs text-[var(--text-secondary)]">
                {isZh
                  ? "输入站长 Admin Token 解锁候选审核与 MCP 管理"
                  : "Enter Admin Token to unlock Candidate Review & MCP Console"}
              </p>
            </div>
          </div>

          <form onSubmit={handleUnlock} className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="admin-token-input"
                className="mb-1.5 block text-xs font-semibold text-[var(--text-secondary)]"
              >
                SKILL_MARKET_ADMIN_TOKEN
              </label>
              <div className="relative">
                <KeyRound className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--text-secondary)]" />
                <input
                  id="admin-token-input"
                  type="password"
                  value={tokenInput}
                  onChange={(e) => setTokenInput(e.target.value)}
                  placeholder={isZh ? "粘贴站长密钥…" : "Paste maintainer token…"}
                  className="h-10 w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] pr-3 pl-9 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--border-strong)]"
                  autoComplete="off"
                />
              </div>
            </div>

            {error && (
              <p className="rounded-lg bg-red-500/10 px-3 py-2 text-xs font-medium text-red-600 dark:text-red-400">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading || !tokenInput.trim()}
              className="inline-flex h-10 w-full items-center justify-center rounded-xl bg-[var(--cta-bg)] px-4 text-sm font-semibold text-[var(--cta-text)] hover:opacity-90 disabled:opacity-50 transition-opacity"
            >
              {loading
                ? isZh
                  ? "验证中…"
                  : "Verifying…"
                : isZh
                  ? "解锁管理后台"
                  : "Unlock Console"}
            </button>
          </form>
        </div>
      </div>
    );
  }

  const visible = data.candidates.filter((c) => c.status === tab);

  const tabs: Array<{ id: CandidateStatus; label: string; count: number }> = [
    { id: "pending", label: isZh ? "待审核" : "Pending", count: data.counts.pending },
    { id: "approved", label: isZh ? "已加入" : "Approved", count: data.counts.approved },
    { id: "rejected", label: isZh ? "已忽略" : "Rejected", count: data.counts.rejected },
  ];

  // Masked vs real MCP config snippets (never display plaintext token on screen)
  const adminClaudeMasked = `claude mcp add --transport http skill-market-admin ${mcpEndpoint} --header "Authorization: Bearer ••••••••••••"`;
  const adminClaudeReal = `claude mcp add --transport http skill-market-admin ${mcpEndpoint} --header "Authorization: Bearer ${token}"`;
  const adminCursorReal = JSON.stringify(
    {
      mcpServers: {
        "skill-market-admin": {
          url: mcpEndpoint,
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      },
    },
    null,
    2,
  );
  const publicClaudeCmd = `claude mcp add --transport http skill-market ${mcpEndpoint}`;
  const publicCursorJson = JSON.stringify(
    {
      mcpServers: {
        "skill-market": {
          url: mcpEndpoint,
        },
      },
    },
    null,
    2,
  );

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      {/* Header + Section Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-6">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-6 w-6 text-[var(--accent)]" />
            <h1 className="text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl">
              {isZh ? "SkillMarket 管理控制台" : "SkillMarket Admin Console"}
            </h1>
          </div>
          <p className="text-sm text-[var(--text-secondary)]">
            {isZh
              ? "一站管理每日 AI 候选审核、贴链接整目录原子直发，以及带写权限的站长 MCP 服务。"
              : "Manage daily AI skill candidates, atomic directory quick-add, and authenticated Admin MCP tools."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="tablist"
            aria-label={isZh ? "管理后台分区" : "Admin sections"}
            className="inline-flex items-center rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={section === "candidates"}
              onClick={() => setSection("candidates")}
              className={cn(
                "inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-colors duration-150",
                section === "candidates"
                  ? "bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]",
              )}
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>{isZh ? "候选审核与直发" : "Candidates & Add"}</span>
              {data.counts.pending > 0 && (
                <span className="rounded-full bg-amber-500/15 px-1.5 py-0.2 font-mono text-[11px] font-bold text-amber-600 dark:text-amber-400">
                  {data.counts.pending}
                </span>
              )}
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={section === "published"}
              onClick={() => setSection("published")}
              className={cn(
                "inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-colors duration-150",
                section === "published"
                  ? "bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]",
              )}
            >
              <Layers className="h-3.5 w-3.5" />
              <span>{isZh ? "已上架管理" : "Published"}</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={section === "mcp"}
              onClick={() => setSection("mcp")}
              className={cn(
                "inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-colors duration-150",
                section === "mcp"
                  ? "bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]",
              )}
            >
              <Server className="h-3.5 w-3.5" />
              <span>{isZh ? "MCP 服务管理" : "MCP Console"}</span>
              <span className="font-mono text-[11px] opacity-75">8</span>
            </button>
          </div>

          <button
            type="button"
            onClick={handleLock}
            aria-label={isZh ? "锁定后台" : "Lock console"}
            title={isZh ? "锁定后台" : "Lock console"}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>{isZh ? "锁定" : "Lock"}</span>
          </button>
        </div>
      </div>

      {section === "published" ? (
        <AdminPublishedSkills token={token} />
      ) : section === "mcp" ? (
        <div className="space-y-6">
          {/* 1. Live MCP Health & Auth Status Strip */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4">
              <div className="flex items-center justify-between">
                <p className="text-xs text-[var(--text-secondary)]">
                  {isZh ? "MCP 协议状态" : "MCP Status"}
                </p>
                <button
                  type="button"
                  onClick={() => probeMcpServer(token)}
                  aria-label={isZh ? "重新探测 MCP 状态" : "Re-probe MCP"}
                  title={isZh ? "刷新探测" : "Refresh probe"}
                  className="inline-flex h-6 w-6 items-center justify-center rounded-md text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
                >
                  <RefreshCw className={cn("h-3.5 w-3.5", probingMcp && "animate-spin")} />
                </button>
              </div>
              <div className="mt-1.5 flex items-center gap-2">
                <Activity className="h-4 w-4 text-emerald-500" />
                <span className="text-base font-bold text-[var(--text-primary)]">
                  {probingMcp
                    ? isZh
                      ? "探测中…"
                      : "Probing…"
                    : mcpStatus?.online
                      ? isZh
                        ? `在线 · ${mcpStatus.latencyMs}ms`
                        : `Online · ${mcpStatus.latencyMs}ms`
                      : isZh
                        ? "就绪"
                        : "Ready"}
                </span>
              </div>
              <p className="mt-1 font-mono text-[11px] text-[var(--text-secondary)]">
                Streamable HTTP · {mcpStatus?.protocolVersion || "2025-03-26"}
              </p>
            </div>

            <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4">
              <p className="text-xs text-[var(--text-secondary)]">
                {isZh ? "权限隔离模式" : "Permission Tier"}
              </p>
              <p className="mt-1.5 text-base font-bold text-emerald-600 dark:text-emerald-400">
                {isZh ? "管理员读写已解锁" : "Maintainer Read/Write"}
              </p>
              <p className="mt-1 text-[11px] text-[var(--text-secondary)]">
                {isZh
                  ? "未带 Token 仅暴露 3 个公开检索工具；带 Token 解锁 4 个管理写工具"
                  : "Public sees 3 read tools; Admin Token unlocks 4 write/review tools"}
              </p>
            </div>

            <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4">
              <p className="text-xs text-[var(--text-secondary)]">
                {isZh ? "远程接入端点" : "Remote Endpoint"}
              </p>
              <p className="mt-1.5 truncate font-mono text-sm font-bold text-[var(--text-primary)]">
                {mcpEndpoint}
              </p>
              <button
                type="button"
                onClick={() => handleCopySnippet("endpoint", mcpEndpoint)}
                className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--accent)] hover:underline"
              >
                {copiedKey === "endpoint" ? (
                  <>
                    <Check className="h-3 w-3 text-emerald-500" />
                    <span>{isZh ? "已复制端点 URL" : "Copied URL"}</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3" />
                    <span>{isZh ? "复制端点 URL" : "Copy endpoint URL"}</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* 2. Client Connection Configs: Admin Mode vs Public Mode */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {/* Maintainer Admin MCP Config */}
            <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-1.5">
                    <Lock className="h-4 w-4 text-emerald-500" />
                    <h2 className="text-sm font-bold text-[var(--text-primary)]">
                      {isZh
                        ? "站长管理接入（在 Claude / Cursor 对话里直接上架与审核）"
                        : "Maintainer Admin MCP Setup (Manage via Chat)"}
                    </h2>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                    {isZh
                      ? "自动附带当前已验证的 Admin Token（界面脱敏防泄露，复制时写入真实请求头）。接入后可直接对 AI 说：「看看今天有哪些待审核候选」「把这个 GitHub 链接上架到 skill-market」。"
                      : "Includes your verified Admin Token header (masked on screen, real token copied to clipboard)."}
                  </p>
                </div>
              </div>

              <div className="overflow-x-auto rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3 font-mono text-xs text-[var(--text-primary)]">
                <code>{adminClaudeMasked}</code>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleCopySnippet("admin-claude", adminClaudeReal)}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[var(--cta-bg)] px-3 text-xs font-semibold text-[var(--cta-text)] hover:opacity-90 transition-opacity"
                >
                  {copiedKey === "admin-claude" ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-400" />
                      <span>{isZh ? "已复制站长 Claude 命令" : "Copied Admin CLI"}</span>
                    </>
                  ) : (
                    <>
                      <Terminal className="h-3.5 w-3.5" />
                      <span>{isZh ? "复制 Claude 管理接入命令" : "Copy Claude Admin CLI"}</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => handleCopySnippet("admin-cursor", adminCursorReal)}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors"
                >
                  {copiedKey === "admin-cursor" ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-500" />
                      <span>{isZh ? "已复制 mcp.json" : "Copied mcp.json"}</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      <span>{isZh ? "复制 Cursor / Windsurf JSON" : "Copy Cursor JSON"}</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Public Read-Only MCP Config */}
            <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 space-y-3">
              <div>
                <div className="flex items-center gap-1.5">
                  <Server className="h-4 w-4 text-[var(--accent)]" />
                  <h2 className="text-sm font-bold text-[var(--text-primary)]">
                    {isZh ? "公开只读接入（分享给普通开发者使用）" : "Public Read-Only MCP Setup"}
                  </h2>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                  {isZh
                    ? "无需任何密钥，仅开放 search_skills、get_skill、list_skill_packs 三个按需检索工具，管理类工具对公开访客完全隐藏。"
                    : "Zero-config public endpoint exposing search_skills, get_skill, and list_skill_packs only."}
                </p>
              </div>

              <div className="overflow-x-auto rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3 font-mono text-xs text-[var(--text-primary)]">
                <code>{publicClaudeCmd}</code>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleCopySnippet("pub-claude", publicClaudeCmd)}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors"
                >
                  {copiedKey === "pub-claude" ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-500" />
                      <span>{isZh ? "已复制公开命令" : "Copied Public CLI"}</span>
                    </>
                  ) : (
                    <>
                      <Terminal className="h-3.5 w-3.5" />
                      <span>{isZh ? "复制公开 Claude 命令" : "Copy Public CLI"}</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => handleCopySnippet("pub-cursor", publicCursorJson)}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors"
                >
                  {copiedKey === "pub-cursor" ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-500" />
                      <span>{isZh ? "已复制公开 JSON" : "Copied Public JSON"}</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      <span>{isZh ? "复制公开 mcp.json" : "Copy Public JSON"}</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* 3. Registered Tools Inventory + Live JSON-RPC Playground */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            {/* Tool List */}
            <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 lg:col-span-5">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-sm font-bold text-[var(--text-primary)]">
                  {isZh ? "已注册 MCP 工具清单（点击载入测试）" : "Registered MCP Tools"}
                </h2>
                <span className="font-mono text-xs text-[var(--text-secondary)]">
                  {(mcpStatus?.tools.length || 7).toString()} tools
                </span>
              </div>

              <div className="divide-y divide-[var(--border-hairline)]">
                {(
                  mcpStatus?.tools || [
                    {
                      name: "search_skills",
                      description: "中英文分词检索 214+ Skills 目录",
                    },
                    {
                      name: "get_skill",
                      description: "按需读取 SKILL.md 或 references/* 附属文件",
                    },
                    {
                      name: "list_skill_packs",
                      description: "获取 4 大场景组合包及批量安装命令",
                    },
                    {
                      name: "admin_list_candidates",
                      description: "[管理] 查看每日 DeepSeek 发现的待审核候选列表",
                    },
                    {
                      name: "admin_quick_add_skill",
                      description: "[管理] 贴 GitHub 链接整目录原子同步并直接上架",
                    },
                    {
                      name: "admin_review_candidate",
                      description: "[管理] 按 ID 或 slug 一键通过/忽略候选 Skill",
                    },
                    {
                      name: "admin_delete_skill",
                      description: "[管理] 原子删除已上架的指定 Skill 目录",
                    },
                  ]
                ).map((tool) => {
                  const isAdminTool = tool.name.startsWith("admin_");
                  const active = selectedTool === tool.name;
                  return (
                    <button
                      key={tool.name}
                      type="button"
                      onClick={() => handleSelectTool(tool.name)}
                      className={cn(
                        "flex w-full flex-col items-start gap-1 rounded-xl px-3 py-2.5 text-left transition-colors duration-150",
                        active ? "bg-[var(--bg-subtle)]" : "hover:bg-[var(--bg-subtle)]/60",
                      )}
                    >
                      <div className="flex w-full items-center justify-between gap-2">
                        <code className="font-mono text-xs font-bold text-[var(--text-primary)]">
                          {tool.name}
                        </code>
                        <span
                          className={cn(
                            "font-mono text-[10px] font-semibold",
                            isAdminTool
                              ? "text-amber-600 dark:text-amber-400"
                              : "text-emerald-600 dark:text-emerald-400",
                          )}
                        >
                          {isAdminTool
                            ? isZh
                              ? "管理员读写"
                              : "Admin Write"
                            : isZh
                              ? "公开只读"
                              : "Public Read"}
                        </span>
                      </div>
                      <p className="line-clamp-2 text-xs text-[var(--text-secondary)]">
                        {tool.description}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Live JSON-RPC 2.0 Tool Tester */}
            <form
              onSubmit={handleRunMcpTool}
              className="flex flex-col justify-between rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 lg:col-span-7 space-y-4"
            >
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-bold text-[var(--text-primary)]">
                      {isZh ? "MCP 在线联调测试台（JSON-RPC 2.0）" : "Live MCP Tool Debugger"}
                    </h2>
                    <p className="text-xs text-[var(--text-secondary)]">
                      {isZh
                        ? "直接向 /api/mcp 发送真实 tools/call 请求，验证工具返回与权限隔离"
                        : "Send live tools/call requests to /api/mcp and inspect responses"}
                    </p>
                  </div>

                  <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)]">
                    <input
                      type="checkbox"
                      checked={sendWithAuth}
                      onChange={(e) => setSendWithAuth(e.target.checked)}
                      className="rounded border-[var(--border-hairline)]"
                    />
                    <span>{isZh ? "携带 Admin Token" : "Send Admin Token"}</span>
                  </label>
                </div>

                <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                  <select
                    value={selectedTool}
                    onChange={(e) => handleSelectTool(e.target.value)}
                    aria-label={isZh ? "选择测试工具" : "Select MCP tool"}
                    className="h-9 flex-1 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 font-mono text-xs font-semibold text-[var(--text-primary)] outline-none focus:border-[var(--border-strong)]"
                  >
                    {Object.keys(DEFAULT_TOOL_ARGS).map((name) => (
                      <option key={name} value={name}>
                        {name}
                      </option>
                    ))}
                  </select>

                  <button
                    type="submit"
                    disabled={runningTool}
                    className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[var(--cta-bg)] px-4 text-xs font-semibold text-[var(--cta-text)] hover:opacity-90 disabled:opacity-50 transition-opacity"
                  >
                    <Play className="h-3.5 w-3.5" />
                    <span>
                      {runningTool
                        ? isZh
                          ? "调用中…"
                          : "Calling…"
                        : isZh
                          ? "发送 tools/call"
                          : "Run tools/call"}
                    </span>
                  </button>
                </div>

                <div>
                  <label
                    htmlFor="mcp-tool-args"
                    className="mb-1 block font-mono text-[11px] text-[var(--text-secondary)]"
                  >
                    arguments (JSON)
                  </label>
                  <textarea
                    id="mcp-tool-args"
                    rows={5}
                    value={toolArgsText}
                    onChange={(e) => setToolArgsText(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3 font-mono text-xs leading-relaxed text-[var(--text-primary)] outline-none focus:border-[var(--border-strong)]"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between font-mono text-[11px] text-[var(--text-secondary)]">
                  <span>{isZh ? "响应结果" : "Response"}</span>
                  {toolOutput && (
                    <span
                      className={
                        toolOutput.isError
                          ? "text-red-500"
                          : "text-emerald-600 dark:text-emerald-400"
                      }
                    >
                      {toolOutput.isError ? "ERROR" : "OK"} · {toolOutput.latencyMs}ms
                    </span>
                  )}
                </div>
                <pre
                  className={cn(
                    "max-h-72 min-h-28 overflow-auto rounded-xl border p-3.5 font-mono text-xs leading-relaxed whitespace-pre-wrap",
                    toolOutput?.isError
                      ? "border-red-500/30 bg-red-500/10 text-red-600 dark:text-red-400"
                      : "border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-primary)]",
                  )}
                >
                  {toolOutput
                    ? toolOutput.text
                    : isZh
                      ? "点击上方「发送 tools/call」查看实时返回…"
                      : "Click 'Run tools/call' above to execute a live MCP request..."}
                </pre>
              </div>
            </form>
          </div>

          {/* 4. Daily DeepSeek Discovered Trending MCP Servers Radar */}
          <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-bold text-[var(--text-primary)]">
                  {isZh
                    ? "每日热门 MCP 挖掘雷达（GitHub Action + DeepSeek）"
                    : "Daily Discovered Trending MCP Servers"}
                </h2>
                <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                  {isZh
                    ? "每日 09:00 与 Skill 挖掘共用同一 GitHub Action 自动搜集高星 MCP Server 并打分，一键复制接入命令或收藏备用。"
                    : "Runs daily in the unified GitHub Action alongside Skill discovery."}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {(["bookmarked", "pending", "all", "rejected"] as const).map((st) => {
                  const label =
                    st === "all"
                      ? isZh
                        ? "全部"
                        : "All"
                      : st === "pending"
                        ? isZh
                          ? "新发现"
                          : "New"
                        : st === "bookmarked"
                          ? isZh
                            ? "已收藏"
                            : "Saved"
                          : isZh
                            ? "已忽略"
                            : "Ignored";
                  const count =
                    st === "all" ? (mcpRadar?.candidates.length ?? 0) : (mcpRadar?.counts[st] ?? 0);
                  return (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setMcpRadarTab(st)}
                      className={cn(
                        "inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-colors",
                        mcpRadarTab === st
                          ? "bg-[var(--cta-bg)] text-[var(--cta-text)]"
                          : "border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]",
                      )}
                    >
                      <span>{label}</span>
                      <span className="tabular-nums opacity-75">{count}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {(() => {
              const radarItems = (mcpRadar?.candidates || []).filter((c) =>
                mcpRadarTab === "all" ? true : c.status === mcpRadarTab,
              );
              if (radarItems.length === 0) {
                return (
                  <p className="rounded-xl border border-dashed border-[var(--border-hairline)] py-8 text-center text-xs text-[var(--text-secondary)]">
                    {isZh
                      ? "暂无记录 — 每日 09:00 GitHub Action 将自动挖掘并推送高分 MCP Server，也可在 GitHub Actions 中手动触发运行。"
                      : "No items yet — runs daily at 01:00 UTC via GitHub Actions."}
                  </p>
                );
              }
              return (
                <div className="space-y-3">
                  {radarItems.map((item) => {
                    const isBusy = mcpBusyId === item.id;
                    return (
                      <div
                        key={item.id}
                        className="flex flex-wrap items-start justify-between gap-4 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-4"
                      >
                        <div className="min-w-0 flex-1 space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-bold text-[var(--text-primary)]">
                              {item.name}
                            </span>
                            <span className="rounded bg-[var(--bg-subtle)] px-1.5 py-0.5 font-mono text-[11px] uppercase text-[var(--text-secondary)]">
                              {item.transport}
                            </span>
                            <span className="inline-flex items-center gap-1 rounded bg-emerald-500/10 px-2 py-0.5 font-mono text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                              <Sparkles className="h-3 w-3" />
                              {item.qualityScore}/100
                            </span>
                            <a
                              href={item.repoUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 font-mono text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                            >
                              <Star className="h-3 w-3 text-amber-500" />
                              <span>
                                {item.repo} · {item.stars.toLocaleString()}
                              </span>
                              <ExternalLink className="h-3 w-3" />
                            </a>
                          </div>

                          <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                            {isZh ? item.summaryZh : item.summaryEn}
                          </p>

                          <div className="flex items-center gap-2 pt-1">
                            <code className="max-w-full truncate rounded-lg bg-[var(--bg-surface)] px-2.5 py-1 font-mono text-[11px] text-[var(--text-primary)]">
                              {item.installCmd}
                            </code>
                            <button
                              type="button"
                              onClick={() => handleCopySnippet(`mcp-${item.id}`, item.installCmd)}
                              aria-label={isZh ? "复制 MCP 安装命令" : "Copy MCP install command"}
                              className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                            >
                              {copiedKey === `mcp-${item.id}` ? (
                                <Check className="h-3.5 w-3.5 text-emerald-500" />
                              ) : (
                                <Copy className="h-3.5 w-3.5" />
                              )}
                            </button>
                          </div>
                        </div>

                        {item.status === "pending" && (
                          <div className="flex shrink-0 items-center gap-2">
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleReviewMcpCandidate(item, "bookmark")}
                              className="inline-flex h-8 items-center gap-1 rounded-lg bg-emerald-600 px-3 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-50"
                            >
                              <Check className="h-3.5 w-3.5" />
                              <span>{isZh ? "收藏" : "Save"}</span>
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleReviewMcpCandidate(item, "reject")}
                              className="inline-flex h-8 items-center gap-1 rounded-lg border border-[var(--border-hairline)] px-2.5 text-xs font-semibold text-[var(--text-secondary)] hover:border-red-500/40 hover:text-red-500 disabled:opacity-50"
                            >
                              <X className="h-3.5 w-3.5" />
                              <span>{isZh ? "忽略" : "Ignore"}</span>
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              );
            })()}
          </div>
        </div>
      ) : (
        <>
          {/* KPI Strip */}
          <div className="grid grid-cols-2 gap-3 pb-6 sm:grid-cols-4">
            <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4">
              <p className="text-xs text-[var(--text-secondary)]">{isZh ? "待审核" : "Pending"}</p>
              <p className="mt-1 font-mono text-2xl font-bold text-amber-500">
                {data.counts.pending}
              </p>
            </div>
            <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4">
              <p className="text-xs text-[var(--text-secondary)]">{isZh ? "已加入" : "Approved"}</p>
              <p className="mt-1 font-mono text-2xl font-bold text-emerald-500">
                {data.counts.approved}
              </p>
            </div>
            <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4">
              <p className="text-xs text-[var(--text-secondary)]">{isZh ? "已忽略" : "Rejected"}</p>
              <p className="mt-1 font-mono text-2xl font-bold text-[var(--text-secondary)]">
                {data.counts.rejected}
              </p>
            </div>
            <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4">
              <p className="text-xs text-[var(--text-secondary)]">
                {isZh ? "最近更新" : "Last Updated"}
              </p>
              <p className="mt-2 truncate font-mono text-xs text-[var(--text-primary)]">
                {formatDateTime(data.updatedAt, locale)}
              </p>
            </div>
          </div>

          {/* Quick-Add by URL */}
          <form
            onSubmit={handleQuickAdd}
            className="mb-6 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 sm:p-5"
          >
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Plus className="h-4 w-4 text-[var(--accent)]" />
                <h2 className="text-sm font-bold text-[var(--text-primary)]">
                  {isZh ? "管理员一键添加（贴链接直发）" : "Admin 1-Click Add by URL"}
                </h2>
              </div>
              <span className="text-xs text-[var(--text-secondary)]">
                {isZh
                  ? "无需打开 GitHub、无需提 PR，自动拉取 SKILL.md 及同目录 references/scripts 完整上架"
                  : "Atomically syncs SKILL.md + bundled references/scripts straight to the live catalog"}
              </span>
            </div>

            <div className="flex flex-col gap-2.5 sm:flex-row">
              <div className="relative flex-1">
                <Link2 className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--text-secondary)]" />
                <input
                  type="url"
                  required
                  value={quickUrl}
                  onChange={(e) => setQuickUrl(e.target.value)}
                  placeholder={
                    isZh
                      ? "粘贴 GitHub 仓库 / 目录 / SKILL.md 链接…"
                      : "Paste GitHub repo, directory, or SKILL.md URL…"
                  }
                  className="h-10 w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] pr-3 pl-9 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--border-strong)]"
                />
              </div>

              <select
                value={quickCategory}
                onChange={(e) => setQuickCategory(e.target.value as SkillCategory | "auto")}
                aria-label={isZh ? "选择分类" : "Select category"}
                className="h-10 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-xs font-medium text-[var(--text-primary)] outline-none"
              >
                <option value="auto">{isZh ? "分类：自动识别" : "Category: Auto"}</option>
                {SKILL_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {CATEGORY_LABELS[cat]?.[locale] || cat}
                  </option>
                ))}
              </select>

              <button
                type="submit"
                disabled={quickAdding || !quickUrl.trim()}
                className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[var(--cta-bg)] px-4 text-xs font-semibold text-[var(--cta-text)] hover:opacity-90 disabled:opacity-50 transition-opacity"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>
                  {quickAdding ? (isZh ? "上架中…" : "Publishing…") : isZh ? "一键添加" : "Add Now"}
                </span>
              </button>
            </div>
          </form>

          {toast && (
            <div className="mb-5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-700 dark:text-emerald-300">
              <span>{toast.message}</span>
              {toast.href && (
                <Link
                  href={toast.href}
                  className="inline-flex items-center gap-1 font-semibold underline"
                >
                  <span>{isZh ? "查看上线页面" : "View Skill"}</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </Link>
              )}
            </div>
          )}

          {error && (
            <div className="mb-5 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-600 dark:text-red-400">
              {error}
            </div>
          )}

          {/* Status Tabs */}
          <div className="mb-6 flex flex-wrap items-center gap-2">
            {tabs.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={cn(
                  "inline-flex h-9 items-center gap-1.5 rounded-lg px-3.5 text-xs font-semibold transition-colors",
                  tab === t.id
                    ? "bg-[var(--cta-bg)] text-[var(--cta-text)]"
                    : "border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]",
                )}
              >
                <span>{t.label}</span>
                <span className="tabular-nums opacity-75">{t.count}</span>
              </button>
            ))}
          </div>

          {/* Candidate List */}
          {visible.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)] p-12 text-center">
              <Sparkles className="mx-auto h-8 w-8 text-[var(--text-secondary)]" />
              <p className="mt-3 text-sm font-semibold text-[var(--text-primary)]">
                {tab === "pending"
                  ? isZh
                    ? "当前没有待审核的候选 Skill"
                    : "No pending skill candidates"
                  : isZh
                    ? "暂无记录"
                    : "No items in this view"}
              </p>
              <p className="mt-1 text-xs text-[var(--text-secondary)]">
                {isZh
                  ? "GitHub Action 每日 09:00 自动运行 DeepSeek 发现任务，也可以在 GitHub Actions 中手动触发。"
                  : "Daily GitHub Action queues new candidates at 01:00 UTC, or trigger workflow_dispatch manually."}
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {visible.map((candidate) => {
                const isBusy = busyId === candidate.id;
                const isExpanded = expandedId === candidate.id;
                const selectedCategory = categoryOverrides[candidate.id] || candidate.category;

                return (
                  <article
                    key={candidate.id}
                    className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div className="min-w-0 flex-1 space-y-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="text-base font-bold text-[var(--text-primary)]">
                            {candidate.name}
                          </h2>
                          <code className="rounded bg-[var(--bg-subtle)] px-1.5 py-0.5 font-mono text-xs text-[var(--text-secondary)]">
                            {candidate.slug}
                          </code>
                          <span className="inline-flex items-center gap-1 rounded-md bg-emerald-500/10 px-2 py-0.5 font-mono text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                            <Sparkles className="h-3 w-3" />
                            <span>DeepSeek {candidate.qualityScore}/100</span>
                          </span>
                          <a
                            href={candidate.repoUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 rounded-md border border-[var(--border-hairline)] px-2 py-0.5 font-mono text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                          >
                            <Star className="h-3 w-3 text-amber-500" />
                            <span>
                              {candidate.repo} · {candidate.stars.toLocaleString()}
                            </span>
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        </div>

                        <p className="text-sm leading-relaxed text-[var(--text-primary)]">
                          {isZh ? candidate.summaryZh : candidate.summaryEn}
                        </p>

                        <div className="flex flex-wrap items-center gap-2 pt-1">
                          {candidate.tags.map((tag) => (
                            <span
                              key={tag}
                              className="rounded-md bg-[var(--bg-subtle)] px-2 py-0.5 font-mono text-[11px] text-[var(--text-secondary)]"
                            >
                              #{tag}
                            </span>
                          ))}
                          <button
                            type="button"
                            onClick={() => setExpandedId(isExpanded ? null : candidate.id)}
                            className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent)] hover:underline"
                          >
                            <span>{isZh ? "预览 SKILL.md" : "Preview SKILL.md"}</span>
                            {isExpanded ? (
                              <ChevronUp className="h-3.5 w-3.5" />
                            ) : (
                              <ChevronDown className="h-3.5 w-3.5" />
                            )}
                          </button>
                        </div>
                      </div>

                      {/* Review Controls */}
                      {candidate.status === "pending" ? (
                        <div className="flex flex-wrap items-center gap-2">
                          <select
                            value={selectedCategory}
                            onChange={(e) =>
                              setCategoryOverrides((prev) => ({
                                ...prev,
                                [candidate.id]: e.target.value as SkillCategory,
                              }))
                            }
                            aria-label={isZh ? "选择分类" : "Select category"}
                            className="h-9 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2.5 text-xs font-medium text-[var(--text-primary)] outline-none"
                          >
                            {SKILL_CATEGORIES.map((cat) => (
                              <option key={cat} value={cat}>
                                {CATEGORY_LABELS[cat]?.[locale] || cat}
                              </option>
                            ))}
                          </select>

                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleReview(candidate, "approve")}
                            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-50"
                          >
                            <Check className="h-3.5 w-3.5" />
                            <span>
                              {isBusy
                                ? isZh
                                  ? "提交中…"
                                  : "Working…"
                                : isZh
                                  ? "确认加入"
                                  : "Approve"}
                            </span>
                          </button>

                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleReview(candidate, "reject")}
                            aria-label={isZh ? "忽略" : "Reject"}
                            title={isZh ? "忽略" : "Reject"}
                            className="inline-flex h-9 items-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-xs font-semibold text-[var(--text-secondary)] hover:border-red-500/40 hover:text-red-500 disabled:opacity-50"
                          >
                            <X className="h-3.5 w-3.5" />
                            <span>{isZh ? "忽略" : "Reject"}</span>
                          </button>
                        </div>
                      ) : candidate.status === "approved" && candidate.publishedSlug ? (
                        <Link
                          href={`/skills/${candidate.publishedSlug}`}
                          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 text-xs font-semibold text-emerald-600 dark:text-emerald-400"
                        >
                          <span>{isZh ? "已上线" : "Published"}</span>
                          <ExternalLink className="h-3.5 w-3.5" />
                        </Link>
                      ) : (
                        <span className="rounded-lg bg-[var(--bg-subtle)] px-2.5 py-1 text-xs font-medium text-[var(--text-secondary)]">
                          {isZh ? "已忽略" : "Rejected"}
                        </span>
                      )}
                    </div>

                    {isExpanded && (
                      <pre className="mt-4 max-h-72 overflow-auto rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-4 font-mono text-xs leading-relaxed text-[var(--text-secondary)] whitespace-pre-wrap">
                        {candidate.rawPreview}
                      </pre>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
}
