# 5 种宣传型 README 视觉风格（基于 100 个 500+ Star 开源仓库实测提炼）

> 实测基线（100 个公开仓库，2.1k–507k Stars，中位数 28.5k Stars）：**86%** 在前 50 行放视觉证明（模板类 **100%**、Agent 类 **93%**）、中位 **4 张非徽章图**、**69%** 居中 Hero、**72%** 首屏带 Demo/文档 CTA、**57%** 含对比/"Why X" 叙事、**49%** 含 GIF/视频、**33%** 支持 Dark/Light `<picture>`。

写作前，根据产品调性与宣传目标，从以下 **5 种风格** 中明确选定 1 种（可在提示词中直接指定，例如“用产品秀场风写”或“用极简编辑风写”）：

---

## 1. Visual Product Showcase（产品秀场风）

- **最适合**：Web SaaS、Native iOS/macOS App、带 UI 的 Starter 模板、浏览器扩展。
- **宣传抓手**：让访客 3 秒看到真实界面质感，立刻产生“我也想要这个”的冲动。
- **标配结构**：
  1. 居中 `<picture>` 深浅双色定制 SVG Hero Banner + 一句话价值主张 + ≤ 5 枚 `flat-square` 徽章 + 锚点导航栏
  2. 全宽 `<picture>` Dark/Light 真实界面主图（**严禁用抽象装饰图替代真实界面**）
  3. 2 栏或 3 栏 HTML `<table>` 界面实拍展示墙（配 1 行粗体功能名 + 1 行 `<sub>` 说明）
  4. **Why X / 竞品对比表**（直观对比付费替代品或原生裸方案）
  5. 1 分钟上手命令 + 折叠 `<details>` 工程/环境变量区 + License

---

## 2. Editorial Minimalist（极简编辑风）

- **最适合**：设计驱动的独立工具、Vercel / Linear / Resend 审美风格的 App 或开源框架。
- **宣传抓手**：靠克制排版、大留白与一张极高质感的主图建立高级感，零视觉噪音。
- **标配结构**：
  1. 极简标题或纯黑白 Wordmark + 1 句锋利定位 + 最多 2–3 枚徽章（或纯文字链接行）
  2. 1 张高分辨率深浅自适应主图
  3. 3–5 条短促的 Bullets（每条不超过 2 行，无大表格堆砌）
  4. 极简安装/运行代码块 + License

---

## 3. Terminal / Hacker-First（极客命令行风）

- **最适合**：Rust / Go / Node CLI 工具、MCP Server、构建插件、性能工具。
- **宣传抓手**：工程师最看重“装起来快、跑起来快、比旧工具强在哪”。
- **标配结构**：
  1. 紧凑标题 + 徽章（版本号 / 下载量 / CI / License）
  2. **1 行安装命令置顶**（`brew` / `pnpm dlx` / `cargo` / `curl`）
  3. 终端录制 GIF / 真实 stdout 输出截图（证明开箱效果）
  4. **Benchmark 或与同类工具对比表**（实测数字，禁止编造）
  5. 高频子命令与 Flag 速查表 + 折叠高级配置

---

## 4. Ecosystem & Docs Hub（生态门户风）

- **最适合**：SDK、开发框架、多平台 AI Agent / Skill 集合。
- **宣传抓手**：证明生态完整、上手门槛低、社区活跃。
- **标配结构**：
  1. 居中 Logo + 精简徽章 + Docs / Playground / Discord / X 直达入口
  2. 30 秒最小可运行代码（带完整 TypeScript/Python 类型）
  3. 平台/适配器/模型兼容矩阵表
  4. 轻量架构图（Mermaid ≤ 8 节点，或静态 SVG）
  5. 生态插件清单 + Contributors / Star History（可选）+ License

---

## 5. Indie Launch / Build-in-Public（独立开发宣传风）

- **最适合**：独立开发者首发、Product Hunt / X / Show HN / 小红书同步引流项目。
- **宣传抓手**：真诚故事 + 痛点前后对比 + 明确下载/试用转化按钮 + 透明隐私承诺。
- **标配结构**：
  1. 居中 Hero + 醒目主 CTA（`Try Live Demo →` / `Download macOS DMG ↓` / `App Store →`）
  2. **痛点 → 解法（Why I built this）**：3 行讲清自己踩的坑与产品解法
  3. Before / After 对比图或 5–10 秒核心流程 GIF
  4. 隐私/本地优先/定价透明声明（打消独立产品信任顾虑）
  5. 公开 Roadmap + 作者其他作品互推链接 + License

> **无图/无源码兜底原则**：所有风格均服从“零幻觉红线”——若仓库为无界面 CLI/MCP、或尚处 `v0.1` 设计规范阶段，严禁编造安装命令、Benchmark 或路线图；用 Mermaid 架构图、真实终端流或 Before/After 表格替代缺失视觉素材，并明确标注当前阶段。

---

## 风格 × 原型速配表

| 产品原型 | 首选宣传风格 | 备选风格 |
| :--- | :--- | :--- |
| **A. Native App** | Visual Product Showcase | Indie Launch / Editorial Minimalist |
| **B. Web SaaS** | Visual Product Showcase | Indie Launch |
| **C. CLI 工具** | Terminal / Hacker-First | Editorial Minimalist |
| **D. SDK / 库** | Ecosystem & Docs Hub | Editorial Minimalist |
| **E. AI Agent / MCP** | Ecosystem & Docs Hub | Terminal / Hacker-First |
| **F. 扩展 / 插件** | Visual Product Showcase | Indie Launch |
| **G. Starter / 模板** | Visual Product Showcase | Editorial Minimalist |
