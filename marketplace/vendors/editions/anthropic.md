# Anthropic（Claude）— 应用市场发行档案

> **发行状态：R1 · 有公开平台规范，需适配。** 本页是发行档案，不是已上架证明。核对日期：2026-12-25。

## 市场与渠道

- 官方市场/目录：Claude Directory（plugin bundle + MCP connector）
- 市场入口：<https://claude.ai/directory>
- 提交入口：<https://claude.ai/directory/manage>
- 发行形态：Claude plugin bundle / remote MCP connector
- 开放方式：公开目录，逐项审核；Claude Marketplace 与目录同源

## AllWays v6.0.0 版本状态

- 本厂商的发行级版本：未构建 — 目标：Claude plugin bundle + 可选 remote MCP
- 现有可复用资产：DSH v6.0.0 源码、六相符引擎、skills、MCP stdio server、截图与测试。
- 尚缺：尚无 Claude plugin 包与 validate 结果；无付费 Claude 组织账号或提交权限；无远程 MCP 托管域名与 OAuth

## 平台要求 / 发行前置

- 付费 Claude 计划（Pro、Max、Ultra、Team 或 Enterprise）与组织提交权限
- Claude plugin bundle，或单独提交的 remote MCP connector
- 通过 Anthropic 审核；准备测试账号、隐私与安全信息

## 建议下一步

打 .claude-plugin/plugin.json + skills + 可选 MCP；用 claude plugin validate 验证；再到 claude.ai/directory/manage 提交。

## 核实来源（2026-12-25）

- [Publish to the directory — Claude Docs](https://claude.com/docs/directory/publish) — official
- [Publish Claude Code plugins](https://code.claude.com/docs/zh-CN/plugins/publish) — official
