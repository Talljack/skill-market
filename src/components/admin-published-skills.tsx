"use client";

import { Check, ExternalLink, Pencil, Search, Trash2, X } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { CATEGORY_LABELS } from "@/components/skill-catalog";
import { useI18n } from "@/lib/i18n/provider";
import {
  matchesSkillSearchQuery,
  SKILL_CATEGORIES,
  type SkillCategory,
  type SkillSummary,
} from "@/lib/skills/parser";

export function AdminPublishedSkills({ token }: { token: string }) {
  const { locale } = useI18n();
  const isZh = locale === "zh";

  const [skills, setSkills] = useState<SkillSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [visibleCount, setVisibleCount] = useState(30);
  const [editingSlug, setEditingSlug] = useState<string | null>(null);
  const [editSummaryZh, setEditSummaryZh] = useState("");
  const [editCategory, setEditCategory] = useState<SkillCategory>("workflow");
  const [confirmDeleteSlug, setConfirmDeleteSlug] = useState<string | null>(null);
  const [busySlug, setBusySlug] = useState<string | null>(null);
  const [message, setMessage] = useState<{ kind: "ok" | "err"; text: string } | null>(null);

  const loadSkills = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/skills", {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
      });
      if (!res.ok) return;
      const json = (await res.json()) as { skills?: SkillSummary[] };
      setSkills(json.skills || []);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void loadSkills();
  }, [loadSkills]);

  const filtered = useMemo(() => {
    return skills.filter((s) => {
      if (categoryFilter !== "all" && s.category !== categoryFilter) return false;
      if (!query.trim()) return true;
      const hay = `${s.slug} ${s.name} ${s.author} ${s.descriptionZh || ""} ${s.description} ${s.tags.join(" ")}`;
      return matchesSkillSearchQuery(hay, query);
    });
  }, [skills, categoryFilter, query]);

  const startEdit = (skill: SkillSummary) => {
    setEditingSlug(skill.slug);
    setEditSummaryZh(skill.descriptionZh || "");
    setEditCategory(skill.category);
    setConfirmDeleteSlug(null);
    setMessage(null);
  };

  const handleSave = async (slug: string) => {
    setBusySlug(slug);
    setMessage(null);
    try {
      const res = await fetch(`/api/admin/skills/${encodeURIComponent(slug)}`, {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          category: editCategory,
          ...(editSummaryZh.trim().length >= 6 ? { summaryZh: editSummaryZh.trim() } : {}),
        }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !json.ok) {
        setMessage({ kind: "err", text: json.error || (isZh ? "保存失败" : "Save failed") });
        return;
      }
      setSkills((prev) =>
        prev.map((s) =>
          s.slug === slug
            ? {
                ...s,
                category: editCategory,
                descriptionZh: editSummaryZh.trim() || s.descriptionZh,
              }
            : s,
        ),
      );
      setEditingSlug(null);
      setMessage({
        kind: "ok",
        text: isZh ? `已更新「${slug}」并同步提交到主分支。` : `Updated "${slug}" on main.`,
      });
    } finally {
      setBusySlug(null);
    }
  };

  const handleDelete = async (slug: string) => {
    setBusySlug(slug);
    setMessage(null);
    try {
      const res = await fetch(`/api/admin/skills/${encodeURIComponent(slug)}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = (await res.json()) as { ok?: boolean; deletedFiles?: number; error?: string };
      if (!res.ok || !json.ok) {
        setMessage({ kind: "err", text: json.error || (isZh ? "删除失败" : "Delete failed") });
        return;
      }
      setSkills((prev) => prev.filter((s) => s.slug !== slug));
      setConfirmDeleteSlug(null);
      setMessage({
        kind: "ok",
        text: isZh
          ? `已下架并原子删除「${slug}」（${json.deletedFiles ?? 1} 个文件）。`
          : `Removed "${slug}" (${json.deletedFiles ?? 1} files).`,
      });
    } finally {
      setBusySlug(null);
    }
  };

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--text-secondary)]" />
          <input
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setVisibleCount(30);
            }}
            placeholder={
              isZh
                ? `搜索已上架 ${skills.length} 个 Skills（slug、名称、中文简介…）`
                : `Search ${skills.length} published skills...`
            }
            className="h-10 w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] pr-3 pl-9 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--border-strong)]"
          />
        </div>

        <select
          value={categoryFilter}
          onChange={(e) => {
            setCategoryFilter(e.target.value);
            setVisibleCount(30);
          }}
          aria-label={isZh ? "按分类筛选" : "Filter by category"}
          className="h-10 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 text-xs font-medium text-[var(--text-primary)] outline-none"
        >
          <option value="all">
            {isZh ? `全部分类 (${skills.length})` : `All Categories (${skills.length})`}
          </option>
          {SKILL_CATEGORIES.map((cat) => (
            <option key={cat} value={cat}>
              {CATEGORY_LABELS[cat]?.[locale] || cat}
            </option>
          ))}
        </select>
      </div>

      {message && (
        <div
          className={
            message.kind === "ok"
              ? "rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs font-medium text-emerald-700 dark:text-emerald-300"
              : "rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-xs font-medium text-red-600 dark:text-red-400"
          }
        >
          {message.text}
        </div>
      )}

      {loading ? (
        <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-10 text-center text-xs text-[var(--text-secondary)]">
          {isZh ? "正在加载已上架 Skills…" : "Loading published skills..."}
        </div>
      ) : (
        <div className="divide-y divide-[var(--border-hairline)] rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
          {filtered.slice(0, visibleCount).map((skill) => {
            const isEditing = editingSlug === skill.slug;
            const isConfirmingDelete = confirmDeleteSlug === skill.slug;
            const isBusy = busySlug === skill.slug;

            return (
              <div key={skill.slug} className="p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/skills/${skill.slug}`}
                        target="_blank"
                        className="inline-flex items-center gap-1 text-sm font-bold text-[var(--text-primary)] hover:text-[var(--accent)]"
                      >
                        <span>{skill.name}</span>
                        <ExternalLink className="h-3 w-3 opacity-60" />
                      </Link>
                      <code className="rounded bg-[var(--bg-subtle)] px-1.5 py-0.5 font-mono text-[11px] text-[var(--text-secondary)]">
                        {skill.slug}
                      </code>
                      <span className="rounded bg-[var(--bg-subtle)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-secondary)]">
                        {CATEGORY_LABELS[skill.category]?.[locale] || skill.category}
                      </span>
                      <span className="font-mono text-[11px] text-[var(--text-secondary)]">
                        {skill.author} · {skill.fileCount} {isZh ? "文件" : "files"}
                      </span>
                    </div>

                    {!isEditing && (
                      <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                        {skill.descriptionZh || skill.description}
                      </p>
                    )}
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5">
                    {isConfirmingDelete ? (
                      <>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleDelete(skill.slug)}
                          className="inline-flex h-8 items-center rounded-lg bg-red-600 px-3 text-xs font-semibold text-white hover:bg-red-500 disabled:opacity-50"
                        >
                          {isBusy
                            ? isZh
                              ? "删除中…"
                              : "Deleting…"
                            : isZh
                              ? "确认下架"
                              : "Confirm"}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteSlug(null)}
                          aria-label={isZh ? "取消删除" : "Cancel delete"}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => (isEditing ? setEditingSlug(null) : startEdit(skill))}
                          aria-label={isZh ? `编辑 ${skill.name}` : `Edit ${skill.name}`}
                          title={isZh ? "编辑中文简介与分类" : "Edit summary & category"}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
                        >
                          {isEditing ? (
                            <X className="h-3.5 w-3.5" />
                          ) : (
                            <Pencil className="h-3.5 w-3.5" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setConfirmDeleteSlug(skill.slug);
                            setEditingSlug(null);
                          }}
                          aria-label={isZh ? `下架删除 ${skill.name}` : `Delete ${skill.name}`}
                          title={isZh ? "下架删除" : "Delete skill"}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:border-red-500/40 hover:text-red-500"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {isEditing && (
                  <div className="mt-3 space-y-2.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3.5">
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-[1fr_200px]">
                      <input
                        type="text"
                        value={editSummaryZh}
                        onChange={(e) => setEditSummaryZh(e.target.value)}
                        placeholder={
                          isZh ? "输入精炼中文一句话简介（30-65字）…" : "Concise Chinese summary..."
                        }
                        className="h-9 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--border-strong)]"
                      />
                      <select
                        value={editCategory}
                        onChange={(e) => setEditCategory(e.target.value as SkillCategory)}
                        aria-label={isZh ? "分类" : "Category"}
                        className="h-9 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 text-xs text-[var(--text-primary)] outline-none"
                      >
                        {SKILL_CATEGORIES.map((cat) => (
                          <option key={cat} value={cat}>
                            {CATEGORY_LABELS[cat]?.[locale] || cat}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingSlug(null)}
                        className="h-8 rounded-lg border border-[var(--border-hairline)] px-3 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                      >
                        {isZh ? "取消" : "Cancel"}
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleSave(skill.slug)}
                        className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[var(--cta-bg)] px-3 text-xs font-semibold text-[var(--cta-text)] hover:opacity-90 disabled:opacity-50"
                      >
                        <Check className="h-3.5 w-3.5" />
                        <span>
                          {isBusy ? (isZh ? "保存中…" : "Saving…") : isZh ? "保存并提交" : "Save"}
                        </span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {filtered.length > visibleCount && (
        <div className="flex justify-center">
          <button
            type="button"
            onClick={() => setVisibleCount((prev) => prev + 30)}
            className="inline-flex h-9 items-center rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
          >
            {isZh
              ? `加载更多（还剩 ${filtered.length - visibleCount} 个）`
              : `Load more (${filtered.length - visibleCount} left)`}
          </button>
        </div>
      )}
    </div>
  );
}
