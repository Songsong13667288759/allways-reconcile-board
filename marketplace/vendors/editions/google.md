# Google DeepMind（Gemini）— 应用市场发行档案

> **发行状态：R1 · 有公开平台规范，需适配。** 本页是发行档案，不是已上架证明。核对日期：2026-12-25。

## 市场与渠道

- 官方市场/目录：Gemini CLI Extension Gallery / Gemini app Connected Apps Platform（预览）
- 市场入口：<https://geminicli.com/extensions/browse>
- 提交入口：<https://geminicli.com/docs/extensions>
- 发行形态：Gemini CLI extension（gemini-extension.json）/ remote MCP
- 开放方式：CLI：公开仓库清单被 Gallery 索引；Gemini App：Connected Apps Platform 预览

## AllWays v6.0.0 版本状态

- 本厂商的发行级版本：未构建 — 目标：Gemini CLI extension + Connected App
- 现有可复用资产：DSH v6.0.0 源码、六相符引擎、skills、MCP stdio server、截图与测试。
- 尚缺：尚无 gemini-extension.json / Gemini CLI extension 包；无 Connected Apps 预览资格与托管 MCP

## 平台要求 / 发行前置

- Gemini CLI：在公开仓库根放 gemini-extension.json，并遵守扩展清单规范
- Connected Apps：加入预览并通过 remote MCP 接入 Google 的发布评审
- 准备测试账号、隐私/安全与支持信息

## 建议下一步

先做 Gemini CLI extension：manifest + 现有 SKILL 与 scripts；Connected Apps 走预览申请和远程 MCP 方案。

## 核实来源（2026-12-25）

- [Gemini CLI extensions](https://geminicli.com/docs/extensions) — official
- [Gemini CLI extension gallery](https://geminicli.com/extensions/browse) — official
- [Connected Apps Platform — Android Developers Blog](https://developer.android.com/blog/posts/android-intelligence-system-in-app-agents-ads?auto_signin=false&hl=zh-cn) — official
