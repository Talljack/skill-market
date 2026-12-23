import type { Metadata } from "next";
import type React from "react";

export const metadata: Metadata = {
  title: "Agent Search",
  description:
    "Multi-step AI research agent with source retrieval, inline citations, and follow-up threads.",
};

export default function SearchLayout({ children }: { children: React.ReactNode }) {
  return children;
}
