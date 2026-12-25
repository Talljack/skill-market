import { ImageResponse } from "next/og";
import { siteConfig } from "@/config/site";
import { listSkillBundledFiles } from "@/lib/skills/bundled-files";
import { CATEGORY_LABELS } from "@/lib/skills/parser";
import { getSkillBySlug } from "@/lib/skills/registry";

export const runtime = "nodejs";
export const alt = "SkillMarket — AI Agent Skill";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

function toAsciiSafe(input: string, fallback: string, maxLen: number): string {
  const normalized = input
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/[^\x20-\x7E]/g, " ")
    .replace(/"\s*"|'\s*'/g, "")
    .replace(/(?:,\s*){2,}/g, ", ")
    .replace(/\(\s*\)|\[\s*\]/g, "")
    .replace(/\s+,/g, ",")
    .replace(/,\s*(?=[.?!;:]|$)/g, "")
    .replace(/\s+/g, " ")
    .trim();
  const text = normalized.length >= 6 ? normalized : fallback;
  return text.length > maxLen ? `${text.slice(0, maxLen - 3).trim()}...` : text;
}

export default async function SkillOpenGraphImage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [skill, bundledFiles] = await Promise.all([
    getSkillBySlug(slug),
    listSkillBundledFiles(slug),
  ]);

  const title = skill ? toAsciiSafe(skill.name, skill.slug, 48) : "SkillMarket";
  const category = skill
    ? CATEGORY_LABELS[skill.category]?.en || skill.category
    : "AI Agent Skills";
  const author = skill ? toAsciiSafe(skill.author, "Talljack/skill-market", 44) : "Talljack";
  const summary = skill
    ? toAsciiSafe(
        skill.description,
        `Open-source AI Agent Skill (${skill.slug}) for Claude Code, Codex, Cursor, and Antigravity.`,
        175,
      )
    : "Discover, preview, and one-click install open-source AI Agent Skills.";
  const installCmd = skill
    ? toAsciiSafe(
        skill.install.npxSkills,
        `npx skills add Talljack/skill-market --skill ${slug}`,
        78,
      )
    : "npx skills add Talljack/skill-market";
  const hotScore = skill?.hotScore ?? 50;
  const fileCount = bundledFiles.length > 0 ? bundledFiles.length : (skill?.fileCount ?? 1);
  const domainHost = siteConfig.brand.domain.replace(/^https?:\/\//, "");

  return new ImageResponse(
    <div
      style={{
        height: "100%",
        width: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        backgroundColor: "#09090b",
        backgroundImage:
          "radial-gradient(circle at 86% 14%, rgba(16, 185, 129, 0.20), transparent 46%), radial-gradient(circle at 12% 88%, rgba(56, 189, 248, 0.16), transparent 44%)",
        color: "#fafafa",
        padding: "56px 68px",
        fontFamily: "sans-serif",
      }}
    >
      {/* Top Bar */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          width: "100%",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
          <div
            style={{
              width: "44px",
              height: "44px",
              borderRadius: "12px",
              backgroundColor: "#fafafa",
              color: "#09090b",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "24px",
              fontWeight: 800,
            }}
          >
            S
          </div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <span style={{ fontSize: "24px", fontWeight: 700, letterSpacing: "-0.02em" }}>
              {siteConfig.brand.name}
            </span>
            <span style={{ fontSize: "15px", color: "#a1a1aa" }}>{domainHost}</span>
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              padding: "8px 16px",
              borderRadius: "999px",
              backgroundColor: "rgba(255, 255, 255, 0.08)",
              border: "1px solid rgba(255, 255, 255, 0.14)",
              fontSize: "18px",
              fontWeight: 600,
              color: "#e4e4e7",
            }}
          >
            {category}
          </div>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              padding: "8px 16px",
              borderRadius: "999px",
              backgroundColor: "rgba(239, 68, 68, 0.16)",
              border: "1px solid rgba(239, 68, 68, 0.35)",
              fontSize: "18px",
              fontWeight: 700,
              color: "#fca5a5",
            }}
          >
            {`HOT ${hotScore}`}
          </div>
        </div>
      </div>

      {/* Main Skill Title & Summary */}
      <div style={{ display: "flex", flexDirection: "column", gap: "16px", maxWidth: "1040px" }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "12px",
            fontSize: "20px",
            color: "#34d399",
            fontWeight: 600,
          }}
        >
          <span>{author}</span>
          <span style={{ color: "#52525b" }}>·</span>
          <span style={{ color: "#a1a1aa" }}>
            {`${fileCount} ${fileCount === 1 ? "bundled file" : "bundled files"}`}
          </span>
        </div>

        <div
          style={{
            fontSize: title.length > 28 ? "54px" : "64px",
            fontWeight: 800,
            lineHeight: 1.06,
            letterSpacing: "-0.035em",
            color: "#ffffff",
          }}
        >
          {title}
        </div>

        <div
          style={{
            fontSize: "25px",
            lineHeight: 1.42,
            color: "#a1a1aa",
            maxWidth: "980px",
          }}
        >
          {summary}
        </div>
      </div>

      {/* Bottom Terminal Command Bar */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          width: "100%",
          padding: "20px 26px",
          borderRadius: "18px",
          backgroundColor: "#121215",
          border: "1px solid rgba(255, 255, 255, 0.14)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
          <span style={{ fontSize: "22px", fontWeight: 700, color: "#10b981" }}>$</span>
          <span
            style={{
              fontSize: "22px",
              fontWeight: 600,
              color: "#f4f4f5",
              letterSpacing: "-0.01em",
            }}
          >
            {installCmd}
          </span>
        </div>

        <span style={{ fontSize: "17px", fontWeight: 600, color: "#71717a" }}>
          Claude Code · Codex · Cursor
        </span>
      </div>
    </div>,
    { ...size },
  );
}
