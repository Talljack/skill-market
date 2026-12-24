# Install — Codex (OpenAI)

## Method 1: AGENTS.md (recommended)

Prepend the contents of `cognitive-protocol.md` to your project's `AGENTS.md` file. Codex reads `AGENTS.md` at the start of every session.

```bash
cat cognitive-protocol.md AGENTS.md > AGENTS.md.tmp && mv AGENTS.md.tmp AGENTS.md
```

## Method 2: System prompt

If using the Codex API, include `cognitive-protocol.md` content in the system prompt:

```python
system_prompt = open("cognitive-protocol.md").read() + "\n\n" + your_existing_prompt
```

## Method 3: Custom instructions

Paste the contents of `cognitive-protocol.md` into Codex's custom instructions field in the UI.

## What to include

- **Always include**: `cognitive-protocol.md` — the core rules (~30 lines, minimal token cost)
- **Include if context allows**: `SKILL.md` — full framework (~120 lines, adds anti-patterns and composition guidance)
- **Include for training/calibration**: `examples.md` — before/after demonstrations
- **Skip for production**: `anti-patterns.md` — useful for review but not needed at runtime

## Stacking

If you also use Tacit Knowledge or other cognitive bases, prepend them all to `AGENTS.md` in this order:
1. Tacit Knowledge (output quality layer)
2. Systems Thinking (structural reasoning layer)
3. Domain-specific instructions
