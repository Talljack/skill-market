---

name: "Git Conventional Commit"
description: "Enforce clean branching, atomic staging, and Conventional Commits messages across personal and team repositories."
category: "workflow"
version: "1.0.0"
author: "talljack81"
license: "MIT"
tags: ["git", "commits", "workflow", "ci"]
compatibility: ["Claude Code", "Codex", "Antigravity", "Cursor"]
---

# Git Conventional Commit

## When to Use

- Activate before creating git commits, opening pull requests, or cleaning up branch history.

## Format

`<type>(<optional-scope>): <concise imperative summary>`

- Allowed types: `feat`, `fix`, `refactor`, `perf`, `test`, `docs`, `chore`, `ci`, `build`, `revert`.
- Keep the subject line under 72 characters with no trailing period.

## Guardrails

- Run `git status` and `git diff --staged` before committing to ensure `.env.local` or secrets are never staged.
- Never run `git push --force` on `main` or shared branches.
