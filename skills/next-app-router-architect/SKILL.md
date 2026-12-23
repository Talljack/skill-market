---

name: "Next.js App Router Architect"
description: "Architecture and implementation guide for Next.js 16 App Router, React 19 Server/Client boundaries, and production verification."
category: "architecture"
version: "1.0.0"
author: "talljack81"
license: "MIT"
tags: ["nextjs", "react", "app-router", "typescript"]
compatibility: ["Claude Code", "Codex", "Antigravity", "Cursor"]
---

# Next.js App Router Architect

## When to Use

- Activate when designing or refactoring pages, layouts, and API routes in a Next.js App Router project.

## Core Principles

1. **Server Components by Default**: Fetch data on the server and pass serialized props to small `"use client"` interactive islands.
2. **Typed Environment Boundaries**: Validate server env vars centrally via Zod; never scatter raw `process.env.X!` assertions.
3. **Explicit Route Contracts**: Export `runtime = "nodejs"` for routes using Node built-ins or SDKs, and validate request bodies with Zod before any side effect.
4. **Zero-Warning Verification**: Always run lint, `tsc --noEmit`, unit tests, and `next build` before finishing.
