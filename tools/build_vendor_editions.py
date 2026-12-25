#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Generate the checked all-vendor marketplace release dossier for v6.0.0.

The matrix is a release *dossier*, not a claim that a listing exists. Only the
DeepSeek Harness channel has a locally built and tested distribution candidate.
All other vendor rows are explicitly marked as adapter / console / partner work.
Official sources were checked on 2026-12-25; marketplace rules change often.
"""
from __future__ import annotations

import csv
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "marketplace" / "vendors"
DATE = "2026-12-25"

STAGES = {
    "R0": {
        "zh": "R0 · 本地发行候选",
        "en": "R0 · Local release candidate",
        "meaning": "已有可构建、可测试的本地方案；仍未经市场审核或提交。",
    },
    "R1": {
        "zh": "R1 · 有公开平台规范，需适配",
        "en": "R1 · Public platform spec exists — adapter required",
        "meaning": "有公开规范或提交入口；需要平台专用包装、账号或远程托管。",
    },
    "R2": {
        "zh": "R2 · 需平台内构建 / 企业审核",
        "en": "R2 · Console build / enterprise review required",
        "meaning": "主要在厂商平台内配置智能体，通常需要企业资质、审核或邀请。",
    },
    "R3": {
        "zh": "R3 · 未发现公开自助发行入口",
        "en": "R3 · No public self-serve release path found",
        "meaning": "是开发者目录/合作伙伴渠道，或公开资料不足以确认自助上架。",
    },
}


def src(label, url, kind="official"):
    return {"label": label, "url": url, "kind": kind}


VENDORS = [
    {
        "id": "anthropic",
        "vendor": "Anthropic",
        "products": "Claude",
        "region": "global",
        "market": "Claude Directory（plugin bundle + MCP connector）",
        "marketUrl": "https://claude.ai/directory",
        "submitUrl": "https://claude.ai/directory/manage",
        "channel": "Claude plugin bundle / remote MCP connector",
        "mode": "公开目录，逐项审核；Claude Marketplace 与目录同源",
        "stage": "R1",
        "edition": "未构建 — 目标：Claude plugin bundle + 可选 remote MCP",
        "summaryZh": "Claude Directory 同时收录 plugin bundle 与 MCP connector。付费 Claude 计划的组织账号可提交，Anthropic 会逐项审核；Claude Marketplace 没有另一套提交入口。本地 skill/脚本可复用，但必须先做 Claude plugin 包装；若走 connector，还需要 HTTPS 的远程 MCP。",
        "summaryEn": "Claude Directory lists reviewed plugin bundles and MCP connectors. A paid Claude plan and an organization account are required. Our local skills/scripts are reusable, but a Claude plugin bundle and, for a connector listing, a hosted remote MCP server are still needed.",
        "requirements": [
            "付费 Claude 计划（Pro、Max、Ultra、Team 或 Enterprise）与组织提交权限",
            "Claude plugin bundle，或单独提交的 remote MCP connector",
            "通过 Anthropic 审核；准备测试账号、隐私与安全信息",
        ],
        "blockers": ["尚无 Claude plugin 包与 validate 结果", "无付费 Claude 组织账号或提交权限", "无远程 MCP 托管域名与 OAuth"],
        "next": "打 .claude-plugin/plugin.json + skills + 可选 MCP；用 claude plugin validate 验证；再到 claude.ai/directory/manage 提交。",
        "sources": [
            src("Publish to the directory — Claude Docs", "https://claude.com/docs/directory/publish"),
            src("Publish Claude Code plugins", "https://code.claude.com/docs/zh-CN/plugins/publish"),
        ],
    },
    {
        "id": "openai",
        "vendor": "OpenAI",
        "products": "GPT / ChatGPT",
        "region": "global",
        "market": "ChatGPT App Directory（OpenAI Apps SDK）",
        "marketUrl": "https://chatgpt.com/",
        "submitUrl": "https://platform.openai.com/",
        "channel": "Apps SDK app + MCP server",
        "mode": "需已验证的 OpenAI Platform 组织；提交后审核",
        "stage": "R1",
        "edition": "未构建 — 目标：remote MCP Apps SDK app",
        "summaryZh": "OpenAI 通过 ChatGPT App Directory 接受 Apps SDK 应用提交；需已验证的 OpenAI Platform 组织账号（官方 FAQ 明确公司主体要求），经审核后可上架。我们现有的本地 stdio MCP 不能直接等同于 ChatGPT App。",
        "summaryEn": "OpenAI accepts Apps SDK apps into the ChatGPT App Directory through a verified OpenAI Platform organization. Our existing local stdio MCP server is not directly a ChatGPT App; a hosted Apps SDK/MCP deployment and review are required.",
        "requirements": [
            "已验证的 OpenAI Platform 组织/公司账号",
            "用 OpenAI Apps SDK 构建并部署的 app + MCP server",
            "通过 App Review；准备隐私、安全、测试账号资料",
        ],
        "blockers": ["尚无 remote MCP / Apps SDK app", "无已验证的 OpenAI 组织账号", "未做 ChatGPT 审核与目录提交"],
        "next": "先部署 remote MCP 并做 Apps SDK 壳；用已验证组织账号在 platform.openai.com 提交 App Review。",
        "sources": [
            src("Submitting apps to the ChatGPT App Directory — OpenAI Help Center", "https://help.openai.com/en/articles/20001040-submitting-apps-to-the-chatgpt-app-directory"),
            src("Plugins in ChatGPT and Codex — OpenAI Help Center", "https://help.openai.com/en/articles/20001256-plugins-in-chatgpt-and-codex"),
        ],
    },
    {
        "id": "google",
        "vendor": "Google DeepMind",
        "products": "Gemini",
        "region": "global",
        "market": "Gemini CLI Extension Gallery / Gemini app Connected Apps Platform（预览）",
        "marketUrl": "https://geminicli.com/extensions/browse",
        "submitUrl": "https://geminicli.com/docs/extensions",
        "channel": "Gemini CLI extension（gemini-extension.json）/ remote MCP",
        "mode": "CLI：公开仓库清单被 Gallery 索引；Gemini App：Connected Apps Platform 预览",
        "stage": "R1",
        "edition": "未构建 — 目标：Gemini CLI extension + Connected App",
        "summaryZh": "Gemini CLI extension 可把 prompts、MCP servers、commands、themes、hooks、sub-agents、skills 打包；公开仓库的有效 manifest 会被 Gemini CLI extension gallery 自动索引。Gemini app 与 Google Search 的 Connected Apps Platform 于 2026-10-28 预览，面向远程 MCP 连接器。",
        "summaryEn": "Gemini CLI extensions can bundle prompts, MCP servers, commands, themes, hooks, sub-agents and skills; public repos with a valid manifest are indexed by the extension gallery. Google's Connected Apps Platform (preview, Oct 2026) connects Gemini app and Search through remote MCP.",
        "requirements": [
            "Gemini CLI：在公开仓库根放 gemini-extension.json，并遵守扩展清单规范",
            "Connected Apps：加入预览并通过 remote MCP 接入 Google 的发布评审",
            "准备测试账号、隐私/安全与支持信息",
        ],
        "blockers": ["尚无 gemini-extension.json / Gemini CLI extension 包", "无 Connected Apps 预览资格与托管 MCP"],
        "next": "先做 Gemini CLI extension：manifest + 现有 SKILL 与 scripts；Connected Apps 走预览申请和远程 MCP 方案。",
        "sources": [
            src("Gemini CLI extensions", "https://geminicli.com/docs/extensions"),
            src("Gemini CLI extension gallery", "https://geminicli.com/extensions/browse"),
            src("Connected Apps Platform — Android Developers Blog", "https://developer.android.com/blog/posts/android-intelligence-system-in-app-agents-ads?auto_signin=false&hl=zh-cn"),
        ],
    },
    {
        "id": "xai",
        "vendor": "xAI",
        "products": "Grok",
        "region": "global",
        "market": "Grok Build Plugin Marketplace / Grok connector catalog",
        "marketUrl": "https://grok.com/news/grok-plugin-marketplace",
        "submitUrl": "https://docs.grok.com/grok/connectors",
        "channel": "Grok Build plugin bundle / OAuth connector",
        "mode": "Terminal 内置 plugin marketplace；connector 为官方目录",
        "stage": "R1",
        "edition": "未构建 — 目标：Grok Build plugin bundle",
        "summaryZh": "Grok Build 已内置插件市场，插件可以把 skills、slash commands、agents、hooks、MCP servers、LSPs 打包成一个可安装单元。Grok 另有 connector 目录（预配置 OAuth 连接器）。目前公开页没有给出清晰的自助提交细则，需先向官方确认。",
        "summaryEn": "Grok Build has a built-in plugin marketplace where one package can bundle skills, slash commands, agents, hooks, MCP servers and LSPs. Grok also has an OAuth connector catalog. A public self-serve submission path is not clearly documented yet.",
        "requirements": [
            "Grok Build 可用 plugin bundle 规范与本地验证",
            "Grok connector 需要 OAuth/远程服务与官方目录准入",
            "发布入口、审核主体与测试账号规则需先确认",
        ],
        "blockers": ["尚未确认 Grok Build 第三方自助提交入口", "无 Grok Build plugin bundle"],
        "next": "按官方发布页的 bundle 组成做适配，并查清提交路径；connector 路线另做远程 MCP。",
        "sources": [
            src("Grok Build Plugin Marketplace", "https://grok.com/news/grok-plugin-marketplace"),
            src("Grok Connectors", "https://docs.grok.com/grok/connectors"),
        ],
    },
    {
        "id": "alibaba",
        "vendor": "阿里巴巴",
        "products": "通义千问 Qwen / Qwen Code",
        "region": "cn",
        "market": "Qwen Code 插件市场（主）；千问办公『应用』（企业生态）",
        "marketUrl": "https://qwenlm.github.io/qwen-code-docs/1.x/zh/users/plugins/",
        "submitUrl": "https://qwenlm.github.io/qwen-code-docs/1.x/zh/users/plugins/",
        "channel": "Qwen Code plugin（.qwen-plugin/plugin.json）/ 千问办公 SaaS 应用",
        "mode": "Qwen Code：本地/URL/Git 市场；千问办公：企业生态合作",
        "stage": "R1",
        "edition": "未构建 — 目标：Qwen Code plugin",
        "summaryZh": "Qwen Code 有最接近 DSH Bundle 的插件机制：.qwen-plugin/plugin.json，配套 commands、skills、agents、hooks、MCP 等资源目录；市场来源可用本地路径、URL、Git 或 owner/repo，并可 qwen plugins validate。千问办公于 2026-12-14 上线『应用』（首批 20+ 第三方 SaaS），属企业生态接入，未查到公开自助上架文档。",
        "summaryEn": "Qwen Code has the closest analogue to our DSH bundle: .qwen-plugin/plugin.json plus commands, skills, agents, hooks and MCP resources, with local/Git/URL marketplaces and a validate command. Alibaba's Qwen Work 'apps' launched on 2026-12-14 with 20+ SaaS partners; no public self-serve submission documentation was found.",
        "requirements": [
            "Qwen Code：.qwen-plugin/plugin.json + 约定资源目录，通过 qwen plugins validate",
            "市场通过本地路径、URL、Git 或 owner/repo 分发",
            "千问办公：企业资质/商务合作，不能视为公开插件商店",
        ],
        "blockers": ["尚无 .qwen-plugin 结构与 qwen validate 结果", "千问办公『应用』无公开自助入口"],
        "next": "优先做 Qwen Code plugin 适配并发布到 Git 市场；千问办公走生态合作询问。",
        "sources": [
            src("Qwen Code — 插件与市场", "https://qwenlm.github.io/qwen-code-docs/1.x/zh/users/plugins/"),
            src("千问办公『应用』上线 — 雷峰网", "https://www.leiphone.com/category/industrynews/EO5vygnC3Ehj3srO.html", "media"),
            src("千问办公应用与生态开放平台 — InfoQ", "https://www.infoq.cn/article/ScrTKwjx6j7iA5guWtl6", "media"),
        ],
    },
    {
        "id": "deepseek",
        "vendor": "深度求索",
        "products": "DeepSeek（DSH）",
        "region": "cn",
        "market": "DSH 原生 Bundle / DSH 社区插件目录（awesome-dsh-plugin）",
        "marketUrl": "https://github.com/awesome-dsh-plugin/awesome-dsh-plugin",
        "submitUrl": "https://github.com/awesome-dsh-plugin/awesome-dsh-plugin",
        "channel": "DSH Bundle（Cordis patch + AllWays Board 视图 + 6 个 allways_* 工具，含离线安全体检）",
        "mode": "本地安装；社区目录经 GitHub PR，机器人生成索引",
        "stage": "R0",
        "edition": "v6.0.0 已构建：CN / Global 两个 ZIP（本地验收入口；尚未提交）",
        "summaryZh": "这是目前唯一有完整发行候选包的渠道。AllWays Reconcile Board v6.0.0 已在 DSH 0.3.0-rc.5 真机加载；五个面板（含离线网络安全体检）、六个工具、HTTP API、自动测试和构建校验均通过。尚缺发布主体的公开 GitHub 仓库、真实图标/Release URL 和 awesome-dsh-plugin PR。",
        "summaryEn": "This is the only channel with a complete release candidate. AllWays Reconcile Board v6.0.0 is built, locally validated in DSH 0.3.0-rc.5 with five panels (including the offline security review), six tools, an HTTP API, automated tests and build verification, and is ready for the community directory. A public GitHub repository, real icon/Release URLs and the awesome-dsh-plugin PR remain publisher actions.",
        "requirements": [
            "DSH 0.3.0-rc.5（已实测）；package install 原生 Bundle",
            "公开 GitHub 仓库、真实 owner、图标/Release URL，更新 awesome-dsh-plugin.yml 的 REPLACE_ME",
            "向 awesome-dsh-plugin 提 PR；是否接收与索引时点由维护者决定",
        ],
        "blockers": ["无公开 GitHub 仓库 / 发布主体账号", "无真实发布 URL 与 Release tarball", "尚未提交 PR，更未上架"],
        "next": "先发布公开仓库与 Release；填 marketplace/awesome-dsh-plugin.yml；向 awesome-dsh-plugin 提 PR，再观察 DSH Market 自动索引。",
        "sources": [
            src("awesome-dsh-plugin 社区目录", "https://github.com/awesome-dsh-plugin/awesome-dsh-plugin", "community"),
            src("DSH Market（DSH 内社区插件市场）", "https://dshmarket.com/", "community"),
        ],
    },
    {
        "id": "bytedance",
        "vendor": "字节跳动",
        "products": "豆包 / Doubao",
        "region": "cn",
        "market": "豆包开放平台 · Skill / 插件公开上架",
        "marketUrl": "https://open.feishu.cn/document/doubao-developer-guide/skill-integration-guide",
        "submitUrl": "https://open.feishu.cn/document/skills-and-plugins/development-process/overview",
        "channel": "Agent Skill ZIP（SKILL.md）/ MCP 或 CLI 插件 / Doubao Dev CLI（dbx）",
        "mode": "公开上架由豆包平台运营审核；另有企业专属范围，草稿范围不可切换",
        "stage": "R1",
        "edition": "未构建 — 目标：豆包公开 Skill 包（需企业认证）",
        "summaryZh": "豆包开放平台已支持 Skill（Agent Skills 的 SKILL.md 包格式）以及 MCP、CLI 插件。发布先选范围，公开上架由豆包平台运营审核，展示在豆包/豆包工作；需 ISV 企业资质认证。平台提供 Doubao Dev CLI 做打包、上传、提审。",
        "summaryEn": "Doubao Open Platform supports Agent Skills (SKILL.md packages), MCP/CLI plugins, and a store publishing path reviewed by platform operations. ISV enterprise qualification is required, and the release scope is fixed when the draft is created.",
        "requirements": [
            "豆包 ISV 企业资质认证（营业执照等）",
            "SKILL.md 包（目录名与 name 一致，metadata 用 YAML frontmatter）或 MCP/CLI 插件",
            "通过安全校验、评测、审核；发布范围（公开/企业专属）初选后不可切换",
        ],
        "blockers": ["无豆包 ISV 企业资质与开放平台账号", "尚未按豆包 SKILL 规范重打包", "无平台审核/评测"],
        "next": "按豆包 SKILL 规范重打 Agent Skill 包，完成企业认证后通过 Doubao Dev CLI 上传提审；插件/MCP 路线另评。",
        "sources": [
            src("豆包 — 技能接入指南（飞书开放平台）", "https://open.feishu.cn/document/doubao-developer-guide/skill-integration-guide"),
            src("豆包 — 从控制台提交插件发布", "https://open.feishu.cn/document/doubao-developer-guide/plugin-integration-guide"),
            src("豆包 — 技能开发规范", "https://open.feishu.cn/document/doubao-developer-guide/skill-development-specification"),
            src("豆包 — ISV 企业资质认证", "https://open.larkenterprise.com/document/doubao-developer-guide/enterprise-qualification-certification"),
        ],
    },
    {
        "id": "moonshot",
        "vendor": "月之暗面",
        "products": "Kimi",
        "region": "cn",
        "market": "Kimi API 开放平台 · 托管智能体（Beta）",
        "marketUrl": "https://platform.kimi.com/docs/hosted-agents/plugins",
        "submitUrl": "https://platform.kimi.com/",
        "channel": "Hosted Agents：Skills / MCP / Plugins / Tools",
        "mode": "平台内托管智能体；插件文档称官方插件目录，未查到公开自助上架规则",
        "stage": "R2",
        "edition": "未构建 — 目标：Kimi 托管智能体 + Skill",
        "summaryZh": "Kimi API 开放平台的托管智能体（Beta）已有技能、MCP、插件与工具。插件的文档页面展示的是已上架官方插件卡片目录，并描述了自定义插件的创建/管理；没有找到公开自助的第三方插件商店或提交审核入口。",
        "summaryEn": "Kimi's Hosted Agents (Beta) platform documents skills, MCP, plugins and tools. Its plugin page shows a catalog of official plugins and describes custom plugin management; no public self-serve third-party storefront was found.",
        "requirements": [
            "Kimi 开放平台账号与 Hosted Agents 控制台",
            "使用其 skills / MCP / plugin 配置格式重构现有能力",
            "若公开发行，需向平台确认官方插件目录准入",
        ],
        "blockers": ["无公开自助上架入口证据", "托管智能体平台账号与权限", "未做 Kimi skills / MCP 适配"],
        "next": "先查托管智能体控制台的私有/团队发布能力；按 skills + MCP 适配一份可运行候选，再向平台申请公开目录。",
        "sources": [
            src("Kimi — 托管智能体：插件", "https://platform.kimi.com/docs/hosted-agents/plugins"),
            src("Kimi — Hosted Agents 文档总览", "https://platform.kimi.com/docs/hosted-agents/overview"),
        ],
    },
    {
        "id": "zhipu",
        "vendor": "智谱 AI",
        "products": "GLM / 智谱清言",
        "region": "cn",
        "market": "智谱清言 · 智能体中心",
        "marketUrl": "https://zhipu-ai.feishu.cn/wiki/NB9YwCtFuixF0LkGoWGc0IRmns6",
        "submitUrl": "https://zhipu-ai.feishu.cn/wiki/NB9YwCtFuixF0LkGoWGc0IRmns6",
        "channel": "平台内创建智能体（配置型）",
        "mode": "创建时选『公开』提交智能体中心，按热度排名",
        "stage": "R2",
        "edition": "未构建 — 目标：智谱清言智能体（配置型）",
        "summaryZh": "智谱清言的智能体中心由公开智能体构成；创建智能体时选『公开』即可提交，按热度排名。公开资料没有显示可上传代码包的第三方插件市场；适合把对账流程做成平台内智能体 + 知识/工作流，而非直接安装 v6 DSH Bundle。",
        "summaryEn": "Zhipu's Qingyan agent center is populated by user-created agents: choose 'public' when creating an agent to submit it, with popularity-based ranking. We found no code-package plugin marketplace; this needs a console-built agent rather than our DSH bundle.",
        "requirements": ["智谱清言账号，平台内创建智能体", "创建时选『公开』提交智能体中心", "按平台的内容、隐私和审核规则配置"],
        "blockers": ["无第三方新应用的上架入口", "无智谱清言账号/认证", "配置型智能体尚未构建"],
        "next": "在智谱清言创建 AllWays 智能体，把对账规则/行业说明/样例数据做成知识与工作流，再提交公开。",
        "sources": [
            src("智谱清言 — 如何加入智能体中心", "https://zhipu-ai.feishu.cn/wiki/NB9YwCtFuixF0LkGoWGc0IRmns6"),
            src("智谱清言 — 创作智能体标准流程", "https://zhipu-ai.feishu.cn/wiki/FWA1w5YIOilJnJkKWrQcEt91n9e"),
        ],
    },
    {
        "id": "tencent",
        "vendor": "腾讯",
        "products": "混元 / 元宝",
        "region": "cn",
        "market": "腾讯元宝开放平台 · 技能；腾讯云 ADP Agent 市场",
        "marketUrl": "https://www.tencentcloud.com/zh/document/product/1310/83984",
        "submitUrl": "https://www.tencent.com/",
        "channel": "元宝：Skill ZIP；ADP：Agent API（A2A / Dify）",
        "mode": "企业资质、安全校验与评测后由平台上架；ADP 管理员控制市场可见性",
        "stage": "R2",
        "edition": "未构建 — 目标：元宝技能 ZIP / ADP Agent",
        "summaryZh": "腾讯元宝开放平台在 2026-10-30 上线，面向品牌方与企业技术团队开放技能接入，流程含企业资料审核、上传 ZIP、自动校验、测试与上架。腾讯云 ADP 另有 Agent 市场，管理员可发布 A2A/Dify 协议的 Agent API。",
        "summaryEn": "Tencent's Yuanbao open platform launched on 2026-10-30 for brand and enterprise skill integrations, with enterprise verification, ZIP upload, validation, testing and listing review. Tencent Cloud ADP also has an Agent marketplace controlled by administrators for A2A/Dify agents.",
        "requirements": [
            "元宝：企业资质/品牌方身份，上传技能 ZIP 并通过平台评测与上架审核",
            "ADP：企业管理员发布 A2A 或 Dify 协议 Agent API，控制可见范围",
            "需按腾讯技能规范打包，当前没有任何上传包",
        ],
        "blockers": ["无企业账号/资质", "未按元宝 Skill 规范打包或提交评测", "ADP 的可见性需要管理员发布"],
        "next": "先以企业身份向元宝开放平台申请技能接入，按规范打包；另外评估把对账服务部署为 A2A Agent 发布到 ADP 市场。",
        "sources": [
            src("腾讯云 ADP — Agent 市场", "https://www.tencentcloud.com/zh/document/product/1310/83984"),
            src("腾讯元宝开放平台上线 — 今日头条", "https://www.toutiao.com/article/7702328321152926262/", "media"),
            src("腾讯元宝开放平台上线 — EET-China", "https://www.eet-china.com/mp/a535638.html", "media"),
        ],
    },
    {
        "id": "baidu",
        "vendor": "百度",
        "products": "文心 / ERNIE",
        "region": "cn",
        "market": "文心智能体平台 / 百度千帆 AppBuilder 应用广场",
        "marketUrl": "https://agents.baidu.com/",
        "submitUrl": "https://cloud.baidu.cn/doc/qianfan/s/Qmh4stqwg?tab=guide",
        "channel": "平台内智能体/应用（配置型）；多渠道分发",
        "mode": "发布到文心智能体平台、千帆应用广场/模板案例等；可一键分发至小米应用商店",
        "stage": "R2",
        "edition": "未构建 — 目标：文心智能体 / 千帆应用",
        "summaryZh": "百度有文心智能体平台（agents.baidu.com，零代码/配置型）和千帆 AppBuilder 应用广场（原应用广场，现称模板案例）。发布是平台内配置，支持多渠道分发；还有文心智能体一键上架小米应用商店的合作。未发现可上传 DSH Bundle 的插件目录。",
        "summaryEn": "Baidu offers the Wenxin agent platform and Qianfan AppBuilder app square (now 'template cases'), both configured inside the platform with multi-channel distribution, including a one-click route to Xiaomi's app store. No DSH-bundle plugin marketplace was found.",
        "requirements": [
            "百度账号，平台内创建智能体/应用并完成调试",
            "按『发布配置』选择应用广场/模板案例等渠道；部分渠道需要额外信息",
            "公开上架需符合平台审核与内容规则",
        ],
        "blockers": ["无平台内智能体/应用已构建", "无百度账号与渠道配置", "无公开代码包插件市场可投递"],
        "next": "在文心智能体平台创建 AllWays Agent；或创建千帆 AppBuilder 应用并发布到模板案例/应用广场。",
        "sources": [
            src("百度 AI — 发布配置", "https://ai.baidu.com/ai-doc/AppBuilder/Zm0kk6zyd"),
            src("百度千帆 — 模板案例", "https://cloud.baidu.cn/doc/qianfan/s/Qmh4stqwg?tab=guide"),
            src("文心智能体平台 — AI 混剪权益说明（含上架）", "https://agents.baidu.com/docs/develop/agent/equity/AI_Collage/"),
        ],
    },
    {
        "id": "huawei",
        "vendor": "华为",
        "products": "盘古 / Pangu",
        "region": "cn",
        "market": "小艺开放平台 · 小艺智能体",
        "marketUrl": "https://developer.huawei.com/consumer/cn/doc/doccenter-celia/publish-0000002763023667",
        "submitUrl": "https://developer.huawei.com/consumer/cn/doc/doccenter-celia/publish-0000002763023667",
        "channel": "小艺智能体（平台内构建；上传/上架审核）",
        "mode": "提交上架审核，通过后在小艺平台使用；支持设备与系统受控",
        "stage": "R2",
        "edition": "未构建 — 目标：小艺智能体",
        "summaryZh": "华为小艺开放平台支持创建智能体、测试、上架与升级审核；上架需填写基础信息、隐私协议和内容合规，并可配置支持的设备系统。公开问答显示其 LLM 支持盘古和 DeepSeek 系列；未发现可上传第三方代码 bundle 的公开市场。",
        "summaryEn": "Huawei's Xiaoyi open platform lets developers build, test and submit agents for review, with basic info, privacy and content compliance. It supports Pangu/DeepSeek models for agents. We found no public marketplace for uploading a third-party code bundle.",
        "requirements": [
            "华为开发者账号与小艺开放平台准入",
            "平台内 Agent 配置、测试、隐私协议与内容合规",
            "通过『上架』审核；按设备和系统范围发布",
        ],
        "blockers": ["无华为开发者账号/上架资质", "无配置好的小艺智能体", "无公开的代码包投递市场"],
        "next": "以企业/开发者身份加入小艺开放平台，先做平台内 AllWays 智能体；插件化路径需向平台确认。",
        "sources": [
            src("小艺开放平台 — 上架", "https://developer.huawei.com/consumer/cn/doc/doccenter-celia/publish-0000002763023667"),
            src("华为 — 智能体场景开发案例（最佳实践）", "https://developer.huawei.com/consumer/cn/doc/doccenter-advanced-features/bpta-agent"),
        ],
    },
    {
        "id": "meta",
        "vendor": "Meta",
        "products": "Llama / Muse",
        "region": "global",
        "market": "Meta Muse Connector Platform（Muse Directory）",
        "marketUrl": "https://platform.muse.ai/",
        "submitUrl": "https://platform.muse.ai/docs",
        "channel": "Remote MCP / API connector",
        "mode": "在 platform.muse.ai 提交 connector，审核后进入目录",
        "stage": "R1",
        "edition": "未构建 — 目标：Muse connector（remote MCP）",
        "summaryZh": "Meta 的 Muse 面向开发者开放 connector 提交：在 platform.muse.ai 描述产品并提交，Meta 会审功能、安全、法律与端到端测试。需要远程 MCP/API、OAuth/API key、测试账号。Llama 模型没有找到同等的第一方消费者插件市场。",
        "summaryEn": "Meta Muse accepts connector submissions at platform.muse.ai; Meta reviews functionality, security, legal compliance and runs end-to-end testing. A remote MCP/API endpoint, OAuth or API key, and a test account are required. No comparable first-party consumer marketplace was found for Llama itself.",
        "requirements": [
            "remote MCP server 或 API；OAuth/PKCE 或 API key",
            "产品或业务说明、测试账号、隐私/安全/法律材料",
            "Meta 的功能、安全、法律和端到端测试审核",
        ],
        "blockers": ["无 remote MCP/API 托管", "无 Meta Muse 提交账号/测试账号", "未做 connector 安全与隐私资料"],
        "next": "先把 MCP 服务部署到 HTTPS 并配 OAuth，再去 platform.muse.ai 提交 connector；先按官方 connector guidelines 自查。",
        "sources": [
            src("Meta Muse Connector Platform", "https://platform.muse.ai/"),
            src("Meta Muse connector guidelines", "https://platform.muse.ai/docs"),
        ],
    },
    {
        "id": "mistral",
        "vendor": "Mistral AI",
        "products": "Mistral / Le Chat",
        "region": "global",
        "market": "Le Chat / Work Connectors（curated directory + Custom MCP Connector）",
        "marketUrl": "https://docs.mistral.ai/le-chat/knowledge-integrations/connectors/mcp-connectors",
        "submitUrl": "https://docs.mistral.ai/le-chat/knowledge-integrations/connectors/mcp-connectors",
        "channel": "Remote MCP connector",
        "mode": "官方精选 connectors；custom MCP 由用户/组织配置；未发现公开自助上架",
        "stage": "R3",
        "edition": "未构建 — 无公开自助发行路径",
        "summaryZh": "Mistral 的 Le Chat/Work 有 connectors 与 Custom MCP Connector；公开资料显示它作为 MCP 客户端，官方精选目录由 Mistral 侧提供，用户可配置自定义 MCP。没有找到公开自助提交第三方插件/应用目录的入口，只能走合作伙伴或自定义 MCP 路线。",
        "summaryEn": "Mistral's Le Chat/Work offers connectors and Custom MCP Connectors. It acts as an MCP client with a curated catalogue and user-configured custom MCP; no public self-serve third-party storefront submission was found.",
        "requirements": [
            "remote MCP endpoint，支持 OAuth 或鉴权",
            "用户/组织管理员可在 Le Chat 配置 Custom MCP Connector",
            "进官方精选目录需联系 Mistral 合作伙伴渠道",
        ],
        "blockers": ["未发现公开自助上架入口或审核规则", "无 remote MCP 托管与 OAuth", "无 Mistral 合作伙伴关系"],
        "next": "先确保 remote MCP 可被 Le Chat 的 Custom MCP 添加；随后向 Mistral 合作渠道询问 curated directory 收录。",
        "sources": [
            src("Mistral — Le Chat connectors", "https://docs.mistral.ai/le-chat/knowledge-integrations/connectors"),
            src("Mistral — Custom MCP Connectors", "https://docs.mistral.ai/le-chat/knowledge-integrations/connectors/mcp-connectors"),
            src("awesome-mistral-connectors（社区整理）", "https://github.com/rdmgator12/awesome-mistral-connectors", "community"),
        ],
    },
    {
        "id": "nvidia",
        "vendor": "NVIDIA",
        "products": "Nemotron",
        "region": "global",
        "market": "NVIDIA build.nvidia.com Blueprints / NGC Catalog",
        "marketUrl": "https://build.nvidia.com/blueprints",
        "submitUrl": "https://build.nvidia.com/",
        "channel": "NVIDIA Blueprint / NGC 容器 / NIM",
        "mode": "开发者蓝图目录；不是终端插件应用市场",
        "stage": "R3",
        "edition": "未构建 — 无 DSH 对应发行形态",
        "summaryZh": "NVIDIA 的 build.nvidia.com 有 Blueprints 与 build/NIM API，NGC 有容器/Helm Blueprint 目录。Nemotron 是模型家族；这些是面向开发者的蓝图/模型目录，不是消费者或办公插件市场。当前 AllWays 是本地 DSH 插件，没有 GPU 容器或 NVIDIA 栈形态。",
        "summaryEn": "NVIDIA's build.nvidia.com hosts Blueprints and NIM APIs, and NGC hosts container/Helm blueprint catalogs. Nemotron is a model family. These are developer blueprints/model catalogs, not a consumer plugin marketplace; AllWays currently has no container or NVIDIA-stack build.",
        "requirements": [
            "NVIDIA 开发者/合作伙伴账号",
            "将能力实现为 NVIDIA Blueprint、NIM 或 NGC 容器",
            "面向 GPU/AI Factory 场景的安全与合规评估",
        ],
        "blockers": ["没有 GPU/容器形态的 AllWays 产品", "无 NVIDIA 开发者/合作伙伴账号", "不是可直接上架的插件市场"],
        "next": "如要进入 NVIDIA 渠道，先把对账逻辑做成无 GPU 依赖的容器服务，再评估 Blueprint 包；短期不把此渠道列为发行目标。",
        "sources": [
            src("NVIDIA Blueprints", "https://build.nvidia.com/blueprints"),
            src("NVIDIA NGC — AI-Q Blueprint", "https://catalog.ngc.nvidia.com/orgs/nvidia/blueprint/helm-charts/aiq2-web"),
        ],
    },
    {
        "id": "amazon",
        "vendor": "Amazon",
        "products": "Nova",
        "region": "global",
        "market": "AWS Marketplace · AI Agents and Tools（商业目录）",
        "marketUrl": "https://aws.amazon.com/marketplace",
        "submitUrl": "https://aws.amazon.com/marketplace/management/",
        "channel": "AI agent or tool product；Container-based；Bedrock/AgentCore",
        "mode": "AWS Seller 提交 AI agent/tool 产品，政策与上架审核；仅商业目录",
        "stage": "R1",
        "edition": "未构建 — 目标：AWS Marketplace AI Agent 容器",
        "summaryZh": "AWS Marketplace 有 AI agents and tools 品类（Container-based），可用 Seller 管理控制台创建产品并提交审核；只支持商业 AWS Marketplace 目录。Amazon Nova 是 Bedrock 的模型系列，不是独立的应用插件商店。我们的本地 DSH 插件需要先变成可部署的容器化 Agent/工具。",
        "summaryEn": "AWS Marketplace has a commercial AI agents and tools category (container-based), submitted from the Seller console and reviewed for policy compliance. Amazon Nova is a Bedrock model family, not a standalone app store. Our DSH plugin would first need to become a deployable containerized agent or tool.",
        "requirements": [
            "AWS Seller 账号（企业、税务与收款资料）",
            "AI agent or tool 产品 listing：Container-based，配产品描述/定价/支持",
            "通过 AWS Marketplace 政策审核；Bedrock/AgentCore 集成另行部署",
        ],
        "blockers": ["无 AWS Seller 账号/商业 listing", "没有容器化 Agent 产品", "未做 AWS 政策与定价审核"],
        "next": "先把对账工具做成容器化 Agent 并完成 AWS Marketplace AI agent/tool listing 清单，再提交 Seller 审核。",
        "sources": [
            src("AWS Marketplace User Guide — AI agents and tools", "https://docs.aws.amazon.com/pdfs/marketplace/latest/userguide/aws-marketplace-ug.pdf"),
            src("AWS — Agentic AI solutions", "https://aws.amazon.com/ai/agentic-ai/"),
        ],
    },
]


def validate():
    assert len(VENDORS) == 16, "16 unique companies (OpenAI GPT and ChatGPT are one vendor)"
    ids = [v["id"] for v in VENDORS]
    assert len(ids) == len(set(ids))
    for v in VENDORS:
        for key in ("id", "vendor", "products", "market", "marketUrl", "submitUrl",
                    "channel", "mode", "stage", "edition", "summaryZh", "summaryEn",
                    "requirements", "blockers", "next", "sources"):
            assert v.get(key), "%s missing %s" % (v["id"], key)
        assert v["stage"] in STAGES, v["id"]
        for link in [v["marketUrl"], v["submitUrl"]] + [s["url"] for s in v["sources"]]:
            assert link.startswith("https://"), link
    return True


def matrix():
    counts = {stage: sum(1 for v in VENDORS if v["stage"] == stage) for stage in STAGES}
    return {
        "schemaVersion": "allways-vendor-release-matrix/1",
        "generatedAt": DATE,
        "sourcePlugin": "allways-reconcile-board",
        "sourceVersion": "6.0.0",
        "scope": "16 unique companies; OpenAI (GPT) and ChatGPT are merged as one vendor",
        "truthfulness": "No marketplace listing or review has been completed. DSH is the only R0 local release candidate; all others are unfiled adapters or plans.",
        "stageLegend": STAGES,
        "counts": counts,
        "vendors": VENDORS,
    }


def md_escape(text):
    return str(text).replace("|", "\\|").replace("\n", " ")


def emit_master():
    lines = []
    lines.append("# 全部厂商应用市场 · 发行级版本矩阵")
    lines.append("")
    lines.append("> **核对日期：%s。** 这份矩阵整理的是官方市场入口、发行规则和 AllWays v6.0.0 的真实差距；**没有一条记录代表已经提交、通过审核或出现在市场上。** 规则会变，提交前请重新打开所附官方链接。" % DATE)
    lines.append("")
    lines.append("**范围：** 用户点名的全部厂商。`OpenAI（GPT）` 与 `ChatGPT` 是同一发行主体 OpenAI，去重后共 **16 家**。`Meta` 行涵盖 Llama 与 Muse；`Amazon` 行涵盖 Nova；`NVIDIA` 行涵盖 Nemotron。")
    lines.append("")
    lines.append("## 先看结论")
    lines.append("")
    lines.append("- **R0（唯一有本地发行候选）：DeepSeek Harness。** 有 v6.0.0 CN / Global ZIP、测试与截图，但尚未提交社区目录。")
    lines.append("- **R1（有公开规范，需适配）：8 家** — Anthropic、OpenAI、Google DeepMind、xAI、阿里巴巴、字节跳动、Meta、Amazon。")
    lines.append("- **R2（平台内构建 / 企业审核）：5 家** — 月之暗面、智谱 AI、腾讯、百度、华为。")
    lines.append("- **R3（未发现公开自助发行入口）：2 家** — Mistral AI、NVIDIA。")
    lines.append("- **不能把 DSH 的 v6.0.0 ZIP 改名后当作 16 个市场的发行级版本。** 除 DSH 外，当前没有可提交的厂商专用包；本文提供的是逐厂商发行档案与缺口清单。")
    lines.append("")
    lines.append("## 等级定义")
    lines.append("")
    lines.append("| 级别 | 中文 | 英文 | 含义 |")
    lines.append("|---|---|---|---|")
    for key, stage in STAGES.items():
        lines.append("| %s | %s | %s | %s |" % (key, stage["zh"], stage["en"], stage["meaning"]))
    lines.append("")
    lines.append("## 总表")
    lines.append("")
    lines.append("| # | 厂商（产品） | 官方主入口 | 发行形态 | 状态 | 当前厂商版本 | 最短下一步 |")
    lines.append("|---|---|---|---|---|---|---|")
    for i, v in enumerate(VENDORS, 1):
        label = "[%s](%s)" % (md_escape(v["market"]), v["marketUrl"])
        lines.append("| %d | %s（%s） | %s | %s | **%s** | %s | %s |" % (
            i, md_escape(v["vendor"]), md_escape(v["products"]), label,
            md_escape(v["channel"]), v["stage"], md_escape(v["edition"]), md_escape(v["next"])))
    lines.append("")
    lines.append("## 逐厂商发行档案")
    lines.append("")
    for i, v in enumerate(VENDORS, 1):
        lines.append("### %d. %s — %s" % (i, v["vendor"], v["products"]))
        lines.append("")
        lines.append("- **状态：** %s" % STAGES[v["stage"]]["zh"])
        lines.append("- **市场入口：** [%s](%s)" % (v["market"], v["marketUrl"]))
        lines.append("- **提交/入口：** %s" % v["submitUrl"])
        lines.append("- **发行形态：** %s" % v["channel"])
        lines.append("- **开放方式：** %s" % v["mode"])
        lines.append("- **当前 AllWays 厂商版：** %s" % v["edition"])
        lines.append("- **要点：** %s" % v["summaryZh"])
        lines.append("- **发行前置：**")
        for req in v["requirements"]:
            lines.append("  - %s" % req)
        lines.append("- **当前阻塞：** %s" % "；".join(v["blockers"]))
        lines.append("- **最短下一步：** %s" % v["next"])
        lines.append("- **来源：** " + " · ".join("[%s](%s)" % (s["label"], s["url"]) for s in v["sources"]))
        lines.append("")
    lines.append("## 怎样才算“发行级”")
    lines.append("")
    lines.append("本矩阵把“发行级”拆成四道必须通过的关卡；任何一关未过，就不应对外称“已发行/已上架”：")
    lines.append("")
    lines.append("1. **产物可安装**：有该厂商认可的 manifest/包结构，能在该厂商的官方运行时或平台里启动。")
    lines.append("2. **测试通过**：在该平台做真实加载、权限/隐私/安全审查，保留测试结果与版本号。")
    lines.append("3. **发布主体与账号**：企业认证、开发者账号、税务/收款、支持渠道和测试账号真实可查。")
    lines.append("4. **平台审核并入目录**：提交后通过平台审核，取得可公开验证的 listing URL。")
    lines.append("")
    lines.append("目前只有 DeepSeek Harness 渠道通过第 1、2 关并有可打的 ZIP；其他渠道的第 1 关就需要另做适配或平台内配置。")
    lines.append("")
    lines.append("## 相关文件")
    lines.append("")
    lines.append("- 机器可读：`marketplace/vendors/vendor-release-matrix.json`")
    lines.append("- 表格：`marketplace/vendors/vendor-release-matrix.csv`")
    lines.append("- 英文概览：`marketplace/vendors/VENDOR_RELEASE_MATRIX.en.md`")
    lines.append("- DSH 提交指南：`marketplace/SUBMISSION_GUIDE.md`")
    lines.append("")
    (OUT / "VENDOR_RELEASE_MATRIX.md").write_text("\n".join(lines), encoding="utf-8")


def emit_english():
    lines = [
        "# All-vendor AI marketplace release matrix — English overview",
        "",
        "> Checked 2026-12-25. This is a release dossier, **not evidence that any listing exists**.",
        "> OpenAI (GPT) and ChatGPT are one vendor; 16 unique vendors after de-duplication.",
        "",
        "| # | Vendor / products | Primary official market | Form | Stage | Vendor edition available now |",
        "|---|---|---|---|---|---|",
    ]
    for i, v in enumerate(VENDORS, 1):
        lines.append("| %d | %s — %s | [%s](%s) | %s | **%s** | %s |" % (
            i, md_escape(v["vendor"]), md_escape(v["products"]), md_escape(v["market"]), v["marketUrl"],
            md_escape(v["channel"]), v["stage"], md_escape(v["edition"])))
    lines.extend(["", "## Stage definitions", ""])
    for key, stage in STAGES.items():
        lines.append("- **%s:** %s" % (key, stage["en"]))
    lines.extend(["", "## Vendor notes", ""])
    for v in VENDORS:
        lines.append("### %s — %s (%s)" % (v["vendor"], v["products"], v["stage"]))
        lines.append("")
        lines.append(v["summaryEn"])
        lines.append("")
        lines.append("Blocker: " + "; ".join(v["blockers"]))
        lines.append("Next: " + v["next"])
        lines.append("Sources: " + " · ".join("[%s](%s)" % (s["label"], s["url"]) for s in v["sources"]))
        lines.append("")
    lines.append("All Chinese detail, requirements, and per-vendor editions are in `VENDOR_RELEASE_MATRIX.md` and `editions/`.")
    lines.append("")
    (OUT / "VENDOR_RELEASE_MATRIX.en.md").write_text("\n".join(lines), encoding="utf-8")


def emit_edition_files():
    edir = OUT / "editions"
    edir.mkdir(parents=True, exist_ok=True)
    # Remove old generated edition pages (only *.md, keep directory safe).
    for old in edir.glob("*.md"):
        old.unlink()
    for v in VENDORS:
        lines = []
        lines.append("# %s（%s）— 应用市场发行档案" % (v["vendor"], v["products"]))
        lines.append("")
        lines.append("> **发行状态：%s。** 本页是发行档案，不是已上架证明。核对日期：%s。" % (STAGES[v["stage"]]["zh"], DATE))
        lines.append("")
        lines.append("## 市场与渠道")
        lines.append("")
        lines.append("- 官方市场/目录：%s" % v["market"])
        lines.append("- 市场入口：<%s>" % v["marketUrl"])
        lines.append("- 提交入口：<%s>" % v["submitUrl"])
        lines.append("- 发行形态：%s" % v["channel"])
        lines.append("- 开放方式：%s" % v["mode"])
        lines.append("")
        lines.append("## AllWays v6.0.0 版本状态")
        lines.append("")
        lines.append("- 本厂商的发行级版本：%s" % v["edition"])
        lines.append("- 现有可复用资产：DSH v6.0.0 源码、六相符引擎、skills、MCP stdio server、截图与测试。")
        lines.append("- 尚缺：%s" % "；".join(v["blockers"]))
        lines.append("")
        lines.append("## 平台要求 / 发行前置")
        lines.append("")
        for req in v["requirements"]:
            lines.append("- %s" % req)
        lines.append("")
        lines.append("## 建议下一步")
        lines.append("")
        lines.append(v["next"])
        lines.append("")
        lines.append("## 核实来源（%s）" % DATE)
        lines.append("")
        for src_item in v["sources"]:
            lines.append("- [%s](%s) — %s" % (src_item["label"], src_item["url"], src_item["kind"]))
        lines.append("")
        (edir / (v["id"] + ".md")).write_text("\n".join(lines), encoding="utf-8")


def emit_csv():
    path = OUT / "vendor-release-matrix.csv"
    with open(path, "w", encoding="utf-8-sig", newline="") as handle:
        writer = csv.writer(handle)
        writer.writerow([
            "vendor_id", "vendor", "products", "region", "stage", "market", "market_url",
            "submit_url", "channel", "mode", "current_vendor_edition", "blockers",
            "next_action", "sources",
        ])
        for v in VENDORS:
            writer.writerow([
                v["id"], v["vendor"], v["products"], v["region"], v["stage"], v["market"],
                v["marketUrl"], v["submitUrl"], v["channel"], v["mode"], v["edition"],
                "; ".join(v["blockers"]), v["next"], " | ".join(s["url"] for s in v["sources"]),
            ])


def emit_readme():
    counts = {s: sum(1 for v in VENDORS if v["stage"] == s) for s in STAGES}
    lines = [
        "# 全厂商应用市场发行级版本（Vendor release dossiers）",
        "",
        "**核对日期：%s；去重后 16 家（OpenAI GPT 与 ChatGPT 合并），覆盖用户点名的全部厂商。**" % DATE,
        "",
        "先读：[VENDOR_RELEASE_MATRIX.md](VENDOR_RELEASE_MATRIX.md)（中文完整矩阵） ·",
        "[VENDOR_RELEASE_MATRIX.en.md](VENDOR_RELEASE_MATRIX.en.md)（English overview）。",
        "",
        "| 等级 | 数量 | 厂商 |",
        "|---|---|---|",
        "| R0 本地发行候选 | %d | %s |" % (counts["R0"], "、".join(v["vendor"] for v in VENDORS if v["stage"] == "R0")),
        "| R1 有公开规范，需适配 | %d | %s |" % (counts["R1"], "、".join(v["vendor"] for v in VENDORS if v["stage"] == "R1")),
        "| R2 平台内构建 / 企业审核 | %d | %s |" % (counts["R2"], "、".join(v["vendor"] for v in VENDORS if v["stage"] == "R2")),
        "| R3 未发现公开自助入口 | %d | %s |" % (counts["R3"], "、".join(v["vendor"] for v in VENDORS if v["stage"] == "R3")),
        "",
        "## 重要声明",
        "",
        "本目录不是“16 家均已发行”的声明。**没有任何家厂商已经提交、审核通过或对外上架。**",
        "唯一有本地可安装 ZIP 的渠道是 DeepSeek Harness 的 v6.0.0 CN / Global 构建（R0，尚未提交社区目录）。",
        "其他渠道均为待适配、待企业认证或未发现公开自助入口；具体缺口与最短下一步逐厂商列在矩阵中。",
        "",
        "## 文件",
        "",
        "- [VENDOR_RELEASE_MATRIX.md](VENDOR_RELEASE_MATRIX.md) — 总表 + 逐厂商详细信息 + 发行级门槛",
        "- [VENDOR_RELEASE_MATRIX.en.md](VENDOR_RELEASE_MATRIX.en.md) — English overview",
        "- `vendor-release-matrix.json` — 机器可读矩阵",
        "- `vendor-release-matrix.csv` — 表格（UTF-8 BOM，可直接 Excel 打开）",
        "- `editions/<vendor-id>.md` — 16 份逐厂商发行档案",
        "",
        "## 生成与校验",
        "",
        "```bash",
        "python3 tools/build_vendor_editions.py",
        "python3 -m unittest tests/test_plugin.py",
        "```",
        "",
        "> 官方规则会更新。任何提交前先重新打开厂商的官方链接；本矩阵只核对到 %s。" % DATE,
        "",
    ]
    (OUT / "README.md").write_text("\n".join(lines), encoding="utf-8")


def main():
    validate()
    OUT.mkdir(parents=True, exist_ok=True)
    data = matrix()
    (OUT / "vendor-release-matrix.json").write_text(
        json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    emit_csv()
    emit_master()
    emit_english()
    emit_edition_files()
    emit_readme()
    print("vendors:", len(VENDORS), "stages:", data["counts"])
    print("wrote", OUT)
    return 0


if __name__ == "__main__":
    sys.exit(main())
