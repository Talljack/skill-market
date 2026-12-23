---
name: gemini-to-deepseek
description: "DeepSeek V4 Pro coding handoff: Gemini owns product UX, visual layout, and architecture spec, then dispatches implementation exclusively to DeepSeek V4 Pro (Medium reasoning) via T3 Code. Trigger only when DeepSeek V4 Pro is requested as the implementer."
---

# Gemini to DeepSeek V4 Pro

## 主 agent 负责设计

由当前 Gemini 会话负责设计。由主 agent 直接阅读需求、现有页面与代码、设计系统及用户提供的参考。Gemini 负责产品方案、交互和视觉 UI，也负责制定技术实现方案，并决定交付给实现者的范围。只要求设计或处于 Plan 模式时，完成相应的设计交付，由用户授权后再进入实现。

在委派前，把设计写成可执行的说明。覆盖本任务实际需要的内容：

- 用户目标、操作流程、主要页面或组件，以及改动范围。
- 布局、排版、配色、组件样式和应沿用的现有组件或设计令牌。
- 适用的响应式行为、交互细节与加载、空白、错误、禁用等状态。
- 实现方案包括模块与文件改动、现有组件的复用、适用的数据流和接口、实现顺序，以及回归验证方法。
- 参考图或现有文件路径、必须保留的行为、验收条件与验证方法。

常规设计决定由主 agent 完成。用户明确要求先看设计时，按要求确认后再实现。需要调整已定设计时，由主 agent 做决定，再把更新后的说明交给实现者。

## 实现委派给 DeepSeek V4 Pro

需要实现时，在 T3 Code 环境先用 `orchestrator_capabilities` 核对 provider、模型 ID 和 Medium，确认目标可用后调用 `delegate_task`。

```json
{
  "role": "implementation",
  "target": {
    "driverKind": "claudeAgent",
    "providerInstanceId": "claudeAgent_deepseek",
    "model": "deepseek-v4-pro[1m]",
    "options": {
      "effort": "medium"
    }
  }
}
```

实现者按照 Gemini 给出的方案编写代码并验证。若发现需要实质性调整方案，把问题和建议交回 Gemini 决定。委派时遵守当前环境对模型服务连接的要求。若当前 Antigravity 会话没有 T3 Code 的委派工具，或指定目标在当前环境不可用，交付设计说明并指出缺少的能力。更换实现目标需用户授权。

子任务只收到 `task`，所以在其中写入设计说明、必要文件路径、修改范围和验收条件。指定实现者负责的文件或模块，提醒它工作区可能有他人编辑，保留现有改动。若用单独的 worktree，把设计摘要直接写入 `task`，并确保所需文件在该 checkout 可读。要求实现者反馈改动、验证结果及仍需主 agent 决定的设计问题。

## Gemini 验收

按 T3 返回的后续指令推进。实现完成后，由 Gemini 按设计核对主要流程、交互、UI 和验收条件。需要重新委派时沿用指定模型与 Medium，最终报告实际改动、验证结果和剩余限制。
