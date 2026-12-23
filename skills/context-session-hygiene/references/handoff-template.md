# 跨对话接力模板（HANDOFF.md & Boot Prompt）

> **文件命名建议**：`.ai/handoff-<topic-or-branch>.md`（放入 `.gitignore` 或 scratch 目录，避免误提交到主分支，同时避免并行会话互相覆盖）。
> **篇幅红线**：控制在 **40~80 行以内**。交接单是“此刻的状态快照”，不是流水账日记。

---

## 一、`HANDOFF.md` 标准模板

```markdown
# Handoff: <简短任务名>

- **Updated**: YYYY-MM-DD HH:MM
- **Repo / Branch**: `<repo>` / `<branch-name>`
- **Base / HEAD Commit**: `<base-sha>` → `<head-sha>` (dirty: yes/no)
- **Related PR / Issue**: <URL 或无>

## 1. Current Objective & Scope

- **目标**：<1~2 句话说明当前要完成的精确目标>
- **明确不做（Out of Scope）**：<列出不要碰的模块、需求或重构，防止新会话发散>

## 2. Verified State（仅写已验证的客观事实）

- **已完成**：
  - [x] `<改动简述>`（见 `path/to/file.ts:L42-L88`）
- **未完成**：
  - [ ] `<待完成事项>`
- **关键改动文件**：
  - `path/to/file1` — <一句话说明改了什么>
  - `path/to/file2` — <一句话说明改了什么>

## 3. Decisions & Rejected Approaches（最值钱的避坑区）

- **已定方案**：选用了 X 方案，因为 <核心理由>。
- **已排除死胡同（切勿重试）**：
  - ❌ 尝试过 `<方案 A>` → 失败原因：`<具体报错/限制>`。
  - ❌ 尝试过 `<方案 B>` → 放弃原因：`<性能/耦合/兼容性问题>`。
- **待确认假设（Assumptions）**：
  - ⚠️ `<尚未实测验证的推测，新会话动手前需先核实>`

## 4. Verification Status（精确命令 + 结果）

- ✅ PASS: `<精确测试/lint 命令>`（例如 `go test ./pkg/foo -run TestBar` — 6/6 pass）
- ❌ FAIL / NOT RUN: `<精确命令>`（当前报错：`<1~2 行核心错误>`）
- **环境/依赖状态**：<例如：测试环境已部署 / dev server 未启动 / 需先执行 make gen>

## 5. Next Immediate Action（下一步原子动作）

1. `<第一步具体要改哪里、验证什么>`
2. `<第二步>`
```

---

## 二、新对话冷启动 Boot Prompt（直接复制使用）

```text
请先阅读 `.ai/handoff-<topic>.md`，然后执行 `git status` 和 `git log -n 3 --oneline` 核对当前磁盘与分支真实状态。

在修改任何代码之前，请先用不超过 6 句话向我复述：
1. 你对当前目标、边界和已完成状态的确认；
2. 需要避开的已知死胡同；
3. 你准备执行的第 1 个原子动作与验证命令。

等我确认后再开始动手。
```

---

## 三、生成后 10 秒人工自检清单

在关掉旧对话之前，快速扫 4 眼：

1. **有没有把“推测”写成“已验证”？**（尤其关注测试是否真的跑过、测试/线上环境是否真的验证过）
2. **有没有漏掉“为什么放弃方案 A”？**（漏了这条，新会话大概率会把你刚踩过的坑再踩一遍）
3. **文件路径和 Commit SHA 是否准确？**
4. **是不是写成流水账了？**（如果超过 100 行，砍掉历史过程，只保留当前真相）
