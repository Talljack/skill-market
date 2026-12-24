# Install — Claude Code

## Quick install

```bash
# 1. Copy core rules to Claude config
cp cognitive-protocol.md ~/.claude/systems-thinking.md

# 2. Copy skill files (including extended protocol)
mkdir -p ~/.claude/skills/systems-thinking
cp extended-protocol.md SKILL.md anti-patterns.md examples.md ~/.claude/skills/systems-thinking/

# 3. Add reference in CLAUDE.md
echo '@~/.claude/systems-thinking.md' >> ~/.claude/CLAUDE.md
```

## What gets loaded where

| File | Destination | When loaded |
|---|---|---|
| `cognitive-protocol.md` | `~/.claude/systems-thinking.md` | Every conversation (always-on via CLAUDE.md reference) |
| `extended-protocol.md` | `~/.claude/skills/systems-thinking/` | When the skill is invoked, or for deep analysis |
| `SKILL.md` | `~/.claude/skills/systems-thinking/` | When the skill is invoked or referenced |
| `anti-patterns.md` | `~/.claude/skills/systems-thinking/` | When the skill is invoked or referenced |
| `examples.md` | `~/.claude/skills/systems-thinking/` | When the skill is invoked or referenced |

## Three-layer architecture

- **Layer 1 (always-on)**: `cognitive-protocol.md` — ~30 lines of core rules injected into every conversation via `CLAUDE.md`. Feedback loops, stocks/flows, delays, boundaries, leverage hierarchy.
- **Layer 2 (extended, on-demand)**: `extended-protocol.md` — ~60 lines loaded when deeper analysis is needed. Meta-domain diagnosis, driving tensions, qualitative transformation, hidden dynamics, analysis self-audit, practice verification.
- **Layer 3 (reference)**: `SKILL.md`, `anti-patterns.md`, `examples.md` — full framework documentation.

## Verify installation

After installing, start a new Claude Code session and ask:

> "A project keeps missing deadlines despite adding more engineers. What's happening?"

Check that the response:
- Identifies at least one feedback loop (e.g., Brooks's Law as a reinforcing loop)
- Distinguishes stocks from flows (e.g., project progress as stock, productivity as flow)
- Names a delay (e.g., onboarding delay before new engineers become productive)
- Classifies the intervention on the leverage hierarchy

## Uninstall

```bash
rm ~/.claude/systems-thinking.md
rm -rf ~/.claude/skills/systems-thinking/
# Remove the @~/.claude/systems-thinking.md line from ~/.claude/CLAUDE.md
```

## Stacking with other cognitive bases

If you also have Tacit Knowledge, First Principles, or Cross-Domain Connector installed, no conflicts arise. Load order in `CLAUDE.md`:

```
@~/.claude/tacit-knowledge.md
@~/.claude/first-principles.md
@~/.claude/systems-thinking.md
@~/.claude/cross-domain-connector.md
```

Tacit Knowledge first (shapes all output), then reasoning-layer bases in any order.
