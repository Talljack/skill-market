---

name: "Prompt to Skill Author"
description: "Convert repeatable workflows, runbooks, or ad-hoc prompts into crisp, low-bloat SKILL.md files."
category: "ai-agents"
version: "1.0.0"
author: "talljack81"
license: "MIT"
tags: ["skills", "prompt-engineering", "agents", "sop"]
compatibility: ["Claude Code", "Codex", "Antigravity", "Cursor"]
---

# Prompt to Skill Author

## When to Use

- Activate when packaging a recurring task, CLI workflow, or domain SOP into a reusable Agent Skill.

## Authoring Rules

1. **Sharp Frontmatter**: Include `name`, `description` (explicit trigger conditions), `category`, `version`, and `tags`.
2. **Concise & Deterministic**: Keep instructions under 150 lines whenever possible; prefer numbered steps and concrete commands over vague prose.
3. **Explicit Guardrails**: Document what the agent must NOT do (e.g., never leak secrets, never skip verification).
4. **Cross-Client Neutral**: Avoid tying instructions to one IDE when standard CLI/filesystem steps work everywhere.
