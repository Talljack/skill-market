import type { Metadata } from "next";
import type React from "react";

export const metadata: Metadata = {
  title: "AI Studio",
  description:
    "Multi-provider streaming AI workflow studio with credit metering and Markdown export.",
};

export default function StudioLayout({ children }: { children: React.ReactNode }) {
  return children;
}
