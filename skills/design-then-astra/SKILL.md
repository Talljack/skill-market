---
name: design-then-astra
description: Use when a UI or product feature needs both design and implementation, and the user wants the current main agent to own the plan, interaction, and visual design while Codex GPT-6.2 Astra at Medium implements it in T3 Code.
---

# Design then Astra

## 主 agent 负责设计

沿用当前会话的 agent 和模型。由主 agent 直接阅读需求、现有页面与代码、设计系统及用户提供的参考。主 agent 负责方案、交互和视觉设计，并决定交付给实现者的范围。只要求设计或处于 Plan 模式时，完成相应的设计交付，由用户授权后再进入实现。

在委派前，把设计写成可执行的说明。覆盖本任务实际需要的内容：

- 用户目标、操作流程、主要页面或组件，以及改动范围。
- 布局、排版、配色、组件样式和应沿用的现有组件或设计令牌。
- 适用的响应式行为、交互细节与加载、空白、错误、禁用等状态。
- 参考图或现有文件路径、必须保留的行为、验收条件与验证方法。

常规设计决定由主 agent 完成。用户明确要求先看设计时，按要求确认后再实现。需要调整已定设计时，由主 agent 做决定，再把更新后的说明交给实现者。

## 委派给 Codex 6.2 Astra

用 T3 Code 的 `delegate_task` 委派实现。按当前 T3 会话的编排规则先查 `orchestrator_capabilities`，确认目标是名为 **Codex** 的实例、模型 ID 为 `gpt-6.2-astra`，且开放 `medium`。当前环境的目标配置示例如下：

```json
{
  "role": "implementation",
  "target": {
    "driverKind": "codex",
    "providerInstanceId": "codex",
    "model": "gpt-6.2-astra",
    "options": { "reasoningEffort": "medium" }
  }
}
```

以当前会话的能力查询结果为准。若该 Codex 实例、模型或推理档位不可用，交付已完成的设计并说明实现受阻；更换执行目标需用户授权。

子任务只收到 `task`，所以在其中写入设计说明、必要文件路径、修改范围和验收条件。指定实现者负责的文件或模块，提醒它工作区可能有他人编辑，保留现有改动。若用单独的 worktree，把设计摘要直接写入 `task`，并确保所需文件在该 checkout 可读。要求实现者反馈改动、验证结果及仍需主 agent 决定的设计问题。

## 主 agent 验收

按 T3 委派任务返回的后续指令推进。实现完成后，由主 agent 按原设计核对主要流程、交互和 UI，并验证用户要求的入口与状态。小幅修正依照当前会话的编排规则处理；需要重新委派实现时，继续使用相同的 Codex 目标和 Medium 档。向用户报告实际交付、已验证内容和剩余限制。
