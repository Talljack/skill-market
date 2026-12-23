import { ImageResponse } from "next/og";
import { siteConfig } from "@/config/site";

export const size = { width: 32, height: 32 };
export const contentType = "image/png";

export default function Icon() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: "#09090b",
        color: "#fafafa",
        borderRadius: "8px",
        fontSize: "18px",
        fontWeight: 800,
        fontFamily: "sans-serif",
      }}
    >
      {siteConfig.brand.icon.letter || siteConfig.brand.name.slice(0, 1)}
    </div>,
    { ...size },
  );
}
