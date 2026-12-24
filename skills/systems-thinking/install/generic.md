# Install — Generic (Any Agent / Framework)

## Universal principle

Systems Thinking is a cognitive base — it changes HOW the agent reasons, not WHAT it does. Installation means injecting the core rules into the agent's system prompt or instructions file so they are active on every interaction.

## Platform mapping

| Platform / Framework | Where to inject |
|---|---|
| Claude Code | `~/.claude/CLAUDE.md` (reference `@~/.claude/systems-thinking.md`) |
| Codex | `AGENTS.md` or system prompt |
| Gemini | `system_instruction` field |
| Cursor | `.cursorrules` file |
| Windsurf | `.windsurfrules` file |
| ChatGPT | Custom Instructions or system prompt |
| LangChain | `SystemMessage` content |
| AutoGen | Agent `system_message` parameter |
| CrewAI | Agent `backstory` or `system_prompt` |
| Custom agent | Prepend to system prompt |

## Step-by-step

1. **Copy `cognitive-protocol.md`** to the platform's instructions location (see table above)
2. **Test**: Ask the agent a question about a recurring problem. Check for feedback loops, stock/flow distinction, delay awareness, and leverage hierarchy in the response.
3. **Optionally add `SKILL.md`** for detailed guidance — include it as an additional context file or append it to the system prompt if context budget allows.

## File selection guide

| Your need | Files to include | Token cost |
|---|---|---|
| Minimal (just change reasoning) | `cognitive-protocol.md` | ~500 tokens |
| Standard (reasoning + reference) | `cognitive-protocol.md` + `SKILL.md` | ~2,000 tokens |
| Full (including examples) | All files | ~4,000 tokens |
| Calibration only | `examples.md` | ~1,500 tokens |

## Troubleshooting

**Agent still produces linear cause-effect chains**: The rules may be too far down in the system prompt. Move `cognitive-protocol.md` content to the TOP of the instructions — most agents weight earlier instructions more heavily.

**Agent over-applies systems thinking to simple questions**: Check the Intensity Calibration section in `SKILL.md`. For simple, single-component questions, the protocol should detect that no loops exist and proceed without forcing a systems frame.

**Agent uses systems vocabulary without substance**: This is the "Vocabulary Compliance" anti-pattern. Add `anti-patterns.md` to the context — the detection signals help the agent self-correct.

## Stacking with other cognitive bases

Systems Thinking stacks cleanly with:
- **Tacit Knowledge** (output quality) — load first
- **First Principles** (component verification) — load in any order relative to Systems Thinking
- **Cross-Domain Connector** (structural pattern matching) — load after Systems Thinking

No conflicts between these bases. They operate on different axes of reasoning.
