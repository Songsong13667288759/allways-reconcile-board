# 字节跳动（豆包 / Doubao）— 应用市场发行档案

> **发行状态：R1 · 有公开平台规范，需适配。** 本页是发行档案，不是已上架证明。核对日期：2026-12-25。

## 市场与渠道

- 官方市场/目录：豆包开放平台 · Skill / 插件公开上架
- 市场入口：<https://open.feishu.cn/document/doubao-developer-guide/skill-integration-guide>
- 提交入口：<https://open.feishu.cn/document/skills-and-plugins/development-process/overview>
- 发行形态：Agent Skill ZIP（SKILL.md）/ MCP 或 CLI 插件 / Doubao Dev CLI（dbx）
- 开放方式：公开上架由豆包平台运营审核；另有企业专属范围，草稿范围不可切换

## AllWays v6.0.0 版本状态

- 本厂商的发行级版本：未构建 — 目标：豆包公开 Skill 包（需企业认证）
- 现有可复用资产：DSH v6.0.0 源码、六相符引擎、skills、MCP stdio server、截图与测试。
- 尚缺：无豆包 ISV 企业资质与开放平台账号；尚未按豆包 SKILL 规范重打包；无平台审核/评测

## 平台要求 / 发行前置

- 豆包 ISV 企业资质认证（营业执照等）
- SKILL.md 包（目录名与 name 一致，metadata 用 YAML frontmatter）或 MCP/CLI 插件
- 通过安全校验、评测、审核；发布范围（公开/企业专属）初选后不可切换

## 建议下一步

按豆包 SKILL 规范重打 Agent Skill 包，完成企业认证后通过 Doubao Dev CLI 上传提审；插件/MCP 路线另评。

## 核实来源（2026-12-25）

- [豆包 — 技能接入指南（飞书开放平台）](https://open.feishu.cn/document/doubao-developer-guide/skill-integration-guide) — official
- [豆包 — 从控制台提交插件发布](https://open.feishu.cn/document/doubao-developer-guide/plugin-integration-guide) — official
- [豆包 — 技能开发规范](https://open.feishu.cn/document/doubao-developer-guide/skill-development-specification) — official
- [豆包 — ISV 企业资质认证](https://open.larkenterprise.com/document/doubao-developer-guide/enterprise-qualification-certification) — official
