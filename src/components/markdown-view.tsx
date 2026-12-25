"use client";

import { Check, Copy } from "lucide-react";
import React, { useState } from "react";
import { slugifyHeading } from "@/lib/skills/parser";

interface ListItem {
  text: string;
  children: string[];
}

interface Block {
  type: "code" | "heading" | "list" | "ordered-list" | "blockquote" | "table" | "hr" | "paragraph";
  lang?: string;
  level?: number;
  id?: string;
  content: string;
  listItems?: ListItem[];
  headers?: string[];
  rows?: string[][];
}

function isTableSeparator(line: string): boolean {
  const trimmed = line.trim();
  if (!trimmed.includes("|")) return false;
  const cells = trimmed
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    .split("|")
    .map((c) => c.trim());
  return cells.length >= 2 && cells.every((c) => /^:?-{3,}:?$/.test(c));
}

function splitTableRow(line: string): string[] {
  return line
    .trim()
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    .split("|")
    .map((c) => c.trim());
}

function parseMarkdown(source: string): Block[] {
  const blocks: Block[] = [];
  const seenHeadings = new Map<string, number>();
  const lines = source.replace(/\r\n/g, "\n").split("\n");
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    // Fenced code block
    if (trimmed.startsWith("```")) {
      const lang = trimmed.slice(3).trim() || "text";
      const codeLines: string[] = [];
      i += 1;
      while (i < lines.length && !lines[i].trim().startsWith("```")) {
        codeLines.push(lines[i]);
        i += 1;
      }
      i += 1;
      blocks.push({ type: "code", lang, content: codeLines.join("\n") });
      continue;
    }

    if (!trimmed) {
      i += 1;
      continue;
    }

    if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      blocks.push({ type: "hr", content: "" });
      i += 1;
      continue;
    }

    // Heading (tracks duplicate IDs identically to extractMarkdownHeadings)
    const headingMatch = line.match(/^(#{1,4})\s+(.*)$/);
    if (headingMatch) {
      const level = headingMatch[1].length;
      const content = headingMatch[2].trim();
      const baseId = slugifyHeading(content);
      let id: string | undefined;
      if (baseId) {
        const count = (seenHeadings.get(baseId) ?? 0) + 1;
        seenHeadings.set(baseId, count);
        id = count === 1 ? baseId : `${baseId}-${count}`;
      }
      blocks.push({
        type: "heading",
        level,
        id,
        content,
      });
      i += 1;
      continue;
    }

    // GFM Table
    if (trimmed.includes("|") && i + 1 < lines.length && isTableSeparator(lines[i + 1])) {
      const headers = splitTableRow(trimmed);
      i += 2;
      const rows: string[][] = [];
      while (
        i < lines.length &&
        lines[i].trim().includes("|") &&
        !lines[i].trim().startsWith("```")
      ) {
        rows.push(splitTableRow(lines[i]));
        i += 1;
      }
      blocks.push({ type: "table", content: "", headers, rows });
      continue;
    }

    // Blockquote
    if (trimmed.startsWith(">")) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith(">")) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ""));
        i += 1;
      }
      blocks.push({ type: "blockquote", content: quoteLines.join(" ") });
      continue;
    }

    // Unordered list (supports 1-level indented nested bullets)
    if (/^[-*]\s+/.test(trimmed)) {
      const listItems: ListItem[] = [];
      while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) {
        const raw = lines[i];
        const indent = raw.match(/^(\s*)/)?.[1].length ?? 0;
        const text = raw.trim().replace(/^[-*]\s+/, "");
        if (indent >= 2 && listItems.length > 0) {
          listItems[listItems.length - 1].children.push(text);
        } else {
          listItems.push({ text, children: [] });
        }
        i += 1;
      }
      blocks.push({ type: "list", content: "", listItems });
      continue;
    }

    // Ordered list (supports indented sub-bullets under numbered steps)
    if (/^\d+\.\s+/.test(trimmed)) {
      const listItems: ListItem[] = [];
      while (
        i < lines.length &&
        (/^\s*\d+\.\s+/.test(lines[i]) || (listItems.length > 0 && /^\s{2,}[-*]\s+/.test(lines[i])))
      ) {
        const raw = lines[i];
        const indent = raw.match(/^(\s*)/)?.[1].length ?? 0;
        if (indent >= 2 && /^\s*[-*]\s+/.test(raw) && listItems.length > 0) {
          listItems[listItems.length - 1].children.push(raw.trim().replace(/^[-*]\s+/, ""));
        } else {
          listItems.push({ text: raw.trim().replace(/^\d+\.\s+/, ""), children: [] });
        }
        i += 1;
      }
      blocks.push({ type: "ordered-list", content: "", listItems });
      continue;
    }

    // Paragraph
    const paraLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !lines[i].trim().startsWith("```") &&
      !/^(-{3,}|\*{3,}|_{3,})$/.test(lines[i].trim()) &&
      !/^#{1,4}\s+/.test(lines[i]) &&
      !lines[i].trim().startsWith(">") &&
      !/^\s*[-*]\s+/.test(lines[i]) &&
      !/^\d+\.\s+/.test(lines[i].trim()) &&
      !(lines[i].trim().includes("|") && i + 1 < lines.length && isTableSeparator(lines[i + 1]))
    ) {
      paraLines.push(lines[i].trim());
      i += 1;
    }
    blocks.push({ type: "paragraph", content: paraLines.join(" ") });
  }

  return blocks;
}

function isSafeHref(href: string): boolean {
  const trimmed = href.trim().toLowerCase();
  if (trimmed.startsWith("javascript:") || trimmed.startsWith("data:")) return false;
  return true;
}

function renderInline(text: string): React.ReactNode[] {
  const tokens = text.split(
    /(\[[^\]]+\]\([^)]+\)|\*\*[^*]+\*\*|`[^`]+`|\*[^*\s][^*]*[^*\s]\*|\*[^*\s]\*)/g,
  );
  return tokens.map((token, idx) => {
    const linkMatch = token.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    if (linkMatch) {
      const [, label, href] = linkMatch;
      if (isSafeHref(href)) {
        const external = /^https?:\/\//i.test(href);
        return (
          <a
            key={idx}
            href={href}
            target={external ? "_blank" : undefined}
            rel={external ? "noreferrer" : undefined}
            className="font-medium text-[var(--accent)] underline decoration-[var(--accent)]/40 underline-offset-2 hover:decoration-[var(--accent)]"
          >
            {label}
          </a>
        );
      }
      return <React.Fragment key={idx}>{label}</React.Fragment>;
    }
    if (token.startsWith("**") && token.endsWith("**") && token.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-[var(--text-primary)]">
          {token.slice(2, -2)}
        </strong>
      );
    }
    if (token.startsWith("`") && token.endsWith("`") && token.length > 2) {
      return (
        <code
          key={idx}
          className="break-words rounded-md border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-1.5 py-0.5 font-mono text-[0.85em] text-[var(--text-primary)]"
        >
          {token.slice(1, -1)}
        </code>
      );
    }
    if (token.startsWith("*") && token.endsWith("*") && token.length > 2) {
      return (
        <em key={idx} className="italic text-[var(--text-primary)]">
          {token.slice(1, -1)}
        </em>
      );
    }
    return <React.Fragment key={idx}>{token}</React.Fragment>;
  });
}

function CodeBlock({ lang, content }: { lang: string; content: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // ignore
    }
  };

  return (
    <div className="overflow-hidden rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)]">
      <div className="flex items-center justify-between border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3.5 py-1.5">
        <span className="font-mono text-xs text-[var(--text-secondary)]">{lang}</span>
        <button
          type="button"
          onClick={handleCopy}
          aria-label="Copy code"
          className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[var(--text-secondary)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)] transition-colors duration-150"
        >
          {copied ? (
            <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
          ) : (
            <Copy className="h-3.5 w-3.5" />
          )}
        </button>
      </div>
      <pre className="overflow-x-auto p-3.5 font-mono text-xs leading-relaxed text-[var(--text-primary)] sm:text-[13px]">
        <code>{content}</code>
      </pre>
    </div>
  );
}

export function MarkdownView({
  content,
  streaming = false,
}: {
  content: string;
  streaming?: boolean;
}) {
  const blocks = parseMarkdown(content);

  return (
    <div className="space-y-4 text-[15px] leading-relaxed text-[var(--text-secondary)]">
      {blocks.map((block, idx) => {
        if (block.type === "code") {
          return <CodeBlock key={idx} lang={block.lang || "text"} content={block.content} />;
        }
        if (block.type === "hr") {
          return <hr key={idx} className="my-6 border-[var(--border-hairline)]" />;
        }
        if (block.type === "heading") {
          if (block.level === 1) {
            return (
              <h2
                key={idx}
                id={block.id}
                className="scroll-mt-24 pt-1 text-xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-2xl"
              >
                {renderInline(block.content)}
              </h2>
            );
          }
          if (block.level === 2) {
            return (
              <h2
                key={idx}
                id={block.id}
                className="scroll-mt-24 border-t border-[var(--border-hairline)] pt-5 mt-6 first:border-t-0 first:pt-0 first:mt-0 text-lg font-bold tracking-tight text-[var(--text-primary)]"
              >
                {renderInline(block.content)}
              </h2>
            );
          }
          return (
            <h3
              key={idx}
              id={block.id}
              className="scroll-mt-24 pt-2 text-base font-bold tracking-tight text-[var(--text-primary)]"
            >
              {renderInline(block.content)}
            </h3>
          );
        }
        if (block.type === "table" && block.headers) {
          return (
            <div
              key={idx}
              className="overflow-x-auto rounded-xl border border-[var(--border-hairline)]"
            >
              <table className="w-full min-w-[480px] border-collapse text-left text-xs sm:text-sm">
                <thead className="bg-[var(--bg-subtle)] text-[var(--text-primary)]">
                  <tr>
                    {block.headers.map((header, hIdx) => (
                      <th
                        key={hIdx}
                        className="border-b border-[var(--border-hairline)] px-3.5 py-2.5 font-semibold"
                      >
                        {renderInline(header)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-hairline)]">
                  {(block.rows || []).map((row, rIdx) => (
                    <tr key={rIdx} className="bg-[var(--bg-canvas)]/50">
                      {block.headers?.map((_, cIdx) => (
                        <td
                          key={cIdx}
                          className="px-3.5 py-2.5 align-top text-[var(--text-primary)]"
                        >
                          {renderInline(row[cIdx] || "")}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        }
        if (block.type === "blockquote") {
          return (
            <blockquote
              key={idx}
              className="rounded-r-xl border-l-2 border-[var(--accent)] bg-[var(--bg-subtle)]/70 px-4 py-3 text-sm text-[var(--text-primary)]"
            >
              {renderInline(block.content)}
            </blockquote>
          );
        }
        if (block.type === "list" && block.listItems) {
          return (
            <ul
              key={idx}
              className="space-y-1.5 pl-5 list-disc marker:text-[var(--text-secondary)]"
            >
              {block.listItems.map((item, itemIdx) => (
                <li key={itemIdx} className="text-[var(--text-primary)]/90">
                  {renderInline(item.text)}
                  {item.children.length > 0 && (
                    <ul className="mt-1.5 space-y-1 pl-5 list-circle text-sm text-[var(--text-secondary)]">
                      {item.children.map((sub, subIdx) => (
                        <li key={subIdx}>{renderInline(sub)}</li>
                      ))}
                    </ul>
                  )}
                </li>
              ))}
            </ul>
          );
        }
        if (block.type === "ordered-list" && block.listItems) {
          return (
            <ol
              key={idx}
              className="space-y-1.5 pl-5 list-decimal marker:font-semibold marker:text-[var(--text-secondary)]"
            >
              {block.listItems.map((item, itemIdx) => (
                <li key={itemIdx} className="text-[var(--text-primary)]/90">
                  {renderInline(item.text)}
                  {item.children.length > 0 && (
                    <ul className="mt-1.5 space-y-1 pl-5 list-disc text-sm text-[var(--text-secondary)]">
                      {item.children.map((sub, subIdx) => (
                        <li key={subIdx}>{renderInline(sub)}</li>
                      ))}
                    </ul>
                  )}
                </li>
              ))}
            </ol>
          );
        }
        return (
          <p key={idx} className="text-[var(--text-primary)]/90">
            {renderInline(block.content)}
          </p>
        );
      })}
      {streaming && (
        <span
          aria-hidden="true"
          className="inline-block h-4 w-1.5 animate-pulse rounded-xs bg-[var(--accent)] align-middle"
        />
      )}
    </div>
  );
}
