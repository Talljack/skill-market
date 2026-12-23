import { ImageResponse } from "next/og";
import { siteConfig } from "@/config/site";

export const alt = `${siteConfig.brand.name} — Open-Source AI Agent Skills Marketplace`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    <div
      style={{
        height: "100%",
        width: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        backgroundColor: "#000000",
        color: "#fafafa",
        padding: "72px",
        fontFamily: "sans-serif",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: "18px" }}>
        <div
          style={{
            width: "52px",
            height: "52px",
            borderRadius: "14px",
            backgroundColor: "#fafafa",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: "28px",
            fontWeight: 800,
            color: "#09090b",
          }}
        >
          {siteConfig.brand.name.slice(0, 1)}
        </div>
        <span style={{ fontSize: "30px", fontWeight: 700, letterSpacing: "-0.02em" }}>
          {siteConfig.brand.name}
        </span>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: "20px", maxWidth: "960px" }}>
        <div
          style={{
            fontSize: "64px",
            fontWeight: 800,
            lineHeight: 1.08,
            letterSpacing: "-0.03em",
          }}
        >
          Discover, preview, and one-click install AI Agent Skills.
        </div>
        <div style={{ fontSize: "26px", color: "#94a3b8" }}>
          Claude Code · Codex · Cursor · OpenCode · Antigravity · GitHub-Backed Registry
        </div>
      </div>

      <div style={{ fontSize: "22px", color: "#a1a1aa" }}>{siteConfig.brand.domain}</div>
    </div>,
    { ...size },
  );
}
