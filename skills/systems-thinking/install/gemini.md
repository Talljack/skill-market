# Install — Gemini

## Method 1: System instruction (API)

Include `cognitive-protocol.md` in the `system_instruction` field:

```python
import google.generativeai as genai

with open("cognitive-protocol.md") as f:
    systems_thinking_rules = f.read()

model = genai.GenerativeModel(
    model_name="gemini-2.0-flash",
    system_instruction=systems_thinking_rules + "\n\n" + your_existing_instructions
)
```

## Method 2: Google AI Studio

1. Open Google AI Studio
2. Go to System Instructions
3. Paste the contents of `cognitive-protocol.md`
4. Save as a preset for reuse

## Method 3: CLI / Framework integration

For frameworks like LangChain, LlamaIndex, or custom pipelines:

```python
# LangChain example
from langchain_google_genai import ChatGoogleGenerativeAI

with open("cognitive-protocol.md") as f:
    system_rules = f.read()

llm = ChatGoogleGenerativeAI(
    model="gemini-2.0-flash",
    system_instruction=system_rules
)
```

## What to include

- **Always include**: `cognitive-protocol.md` — core rules, ~30 lines
- **Include if context budget allows**: `SKILL.md` — full framework with composition and calibration guidance
- **Skip for production**: `anti-patterns.md` and `examples.md` — useful for testing, not needed at runtime

## Stacking

Concatenate cognitive bases in system_instruction:
1. Tacit Knowledge rules
2. Systems Thinking rules
3. Domain-specific instructions
