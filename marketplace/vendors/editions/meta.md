# Meta（Llama / Muse）— 应用市场发行档案

> **发行状态：R1 · 有公开平台规范，需适配。** 本页是发行档案，不是已上架证明。核对日期：2026-12-25。

## 市场与渠道

- 官方市场/目录：Meta Muse Connector Platform（Muse Directory）
- 市场入口：<https://platform.muse.ai/>
- 提交入口：<https://platform.muse.ai/docs>
- 发行形态：Remote MCP / API connector
- 开放方式：在 platform.muse.ai 提交 connector，审核后进入目录

## AllWays v6.0.0 版本状态

- 本厂商的发行级版本：未构建 — 目标：Muse connector（remote MCP）
- 现有可复用资产：DSH v6.0.0 源码、六相符引擎、skills、MCP stdio server、截图与测试。
- 尚缺：无 remote MCP/API 托管；无 Meta Muse 提交账号/测试账号；未做 connector 安全与隐私资料

## 平台要求 / 发行前置

- remote MCP server 或 API；OAuth/PKCE 或 API key
- 产品或业务说明、测试账号、隐私/安全/法律材料
- Meta 的功能、安全、法律和端到端测试审核

## 建议下一步

先把 MCP 服务部署到 HTTPS 并配 OAuth，再去 platform.muse.ai 提交 connector；先按官方 connector guidelines 自查。

## 核实来源（2026-12-25）

- [Meta Muse Connector Platform](https://platform.muse.ai/) — official
- [Meta Muse connector guidelines](https://platform.muse.ai/docs) — official
