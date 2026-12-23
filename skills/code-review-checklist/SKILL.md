---

name: "Code Review Checklist"
description: "Systematic PR and diff review checklist covering correctness, security boundaries, edge cases, and maintainability."
category: "engineering"
version: "1.0.0"
author: "talljack81"
license: "MIT"
tags: ["code-review", "pr", "quality", "engineering"]
compatibility: ["Claude Code", "Codex", "Antigravity", "Cursor"]
---

# Code Review Checklist

## When to Use

- Activate when asked to review a pull request, inspect a `git diff`, or run a pre-merge self-audit.

## Review Dimensions

### 1. Correctness & Edge Cases

- Verify null/undefined handling, empty arrays, timezone/UTC assumptions, and boundary values.
- Check async error paths: are rejected promises caught and surfaced cleanly?
- Ensure state mutations or retries are idempotent where side effects occur.

### 2. Security & Permissions

- Confirm all mutating API routes enforce authentication and authorization server-side.
- Verify no secrets, tokens, or connection strings are logged or exposed to client bundles.
- Check input validation schemas (e.g., Zod) at every trust boundary.

### 3. Performance & Maintainability

- Spot N+1 database queries, unbounded loops, or missing pagination limits.
- Keep diffs tightly scoped; flag unrelated formatting noise or dead code.

## Output Format

Rank findings by severity (`P0 Blocker`, `P1 Important`, `P2 Suggestion`) with file path, line reference, risk, and minimal fix.
