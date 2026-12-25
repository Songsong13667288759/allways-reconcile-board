# 全部厂商应用市场 · 发行级版本矩阵

> **核对日期：2026-12-25。** 这份矩阵整理的是官方市场入口、发行规则和 AllWays v6.0.0 的真实差距；**没有一条记录代表已经提交、通过审核或出现在市场上。** 规则会变，提交前请重新打开所附官方链接。

**范围：** 用户点名的全部厂商。`OpenAI（GPT）` 与 `ChatGPT` 是同一发行主体 OpenAI，去重后共 **16 家**。`Meta` 行涵盖 Llama 与 Muse；`Amazon` 行涵盖 Nova；`NVIDIA` 行涵盖 Nemotron。

## 先看结论

- **R0（唯一有本地发行候选）：DeepSeek Harness。** 有 v6.0.0 CN / Global ZIP、测试与截图，但尚未提交社区目录。
- **R1（有公开规范，需适配）：8 家** — Anthropic、OpenAI、Google DeepMind、xAI、阿里巴巴、字节跳动、Meta、Amazon。
- **R2（平台内构建 / 企业审核）：5 家** — 月之暗面、智谱 AI、腾讯、百度、华为。
- **R3（未发现公开自助发行入口）：2 家** — Mistral AI、NVIDIA。
- **不能把 DSH 的 v6.0.0 ZIP 改名后当作 16 个市场的发行级版本。** 除 DSH 外，当前没有可提交的厂商专用包；本文提供的是逐厂商发行档案与缺口清单。

## 等级定义

| 级别 | 中文 | 英文 | 含义 |
|---|---|---|---|
| R0 | R0 · 本地发行候选 | R0 · Local release candidate | 已有可构建、可测试的本地方案；仍未经市场审核或提交。 |
| R1 | R1 · 有公开平台规范，需适配 | R1 · Public platform spec exists — adapter required | 有公开规范或提交入口；需要平台专用包装、账号或远程托管。 |
| R2 | R2 · 需平台内构建 / 企业审核 | R2 · Console build / enterprise review required | 主要在厂商平台内配置智能体，通常需要企业资质、审核或邀请。 |
| R3 | R3 · 未发现公开自助发行入口 | R3 · No public self-serve release path found | 是开发者目录/合作伙伴渠道，或公开资料不足以确认自助上架。 |

## 总表

| # | 厂商（产品） | 官方主入口 | 发行形态 | 状态 | 当前厂商版本 | 最短下一步 |
|---|---|---|---|---|---|---|
| 1 | Anthropic（Claude） | [Claude Directory（plugin bundle + MCP connector）](https://claude.ai/directory) | Claude plugin bundle / remote MCP connector | **R1** | 未构建 — 目标：Claude plugin bundle + 可选 remote MCP | 打 .claude-plugin/plugin.json + skills + 可选 MCP；用 claude plugin validate 验证；再到 claude.ai/directory/manage 提交。 |
| 2 | OpenAI（GPT / ChatGPT） | [ChatGPT App Directory（OpenAI Apps SDK）](https://chatgpt.com/) | Apps SDK app + MCP server | **R1** | 未构建 — 目标：remote MCP Apps SDK app | 先部署 remote MCP 并做 Apps SDK 壳；用已验证组织账号在 platform.openai.com 提交 App Review。 |
| 3 | Google DeepMind（Gemini） | [Gemini CLI Extension Gallery / Gemini app Connected Apps Platform（预览）](https://geminicli.com/extensions/browse) | Gemini CLI extension（gemini-extension.json）/ remote MCP | **R1** | 未构建 — 目标：Gemini CLI extension + Connected App | 先做 Gemini CLI extension：manifest + 现有 SKILL 与 scripts；Connected Apps 走预览申请和远程 MCP 方案。 |
| 4 | xAI（Grok） | [Grok Build Plugin Marketplace / Grok connector catalog](https://grok.com/news/grok-plugin-marketplace) | Grok Build plugin bundle / OAuth connector | **R1** | 未构建 — 目标：Grok Build plugin bundle | 按官方发布页的 bundle 组成做适配，并查清提交路径；connector 路线另做远程 MCP。 |
| 5 | 阿里巴巴（通义千问 Qwen / Qwen Code） | [Qwen Code 插件市场（主）；千问办公『应用』（企业生态）](https://qwenlm.github.io/qwen-code-docs/1.x/zh/users/plugins/) | Qwen Code plugin（.qwen-plugin/plugin.json）/ 千问办公 SaaS 应用 | **R1** | 未构建 — 目标：Qwen Code plugin | 优先做 Qwen Code plugin 适配并发布到 Git 市场；千问办公走生态合作询问。 |
| 6 | 深度求索（DeepSeek（DSH）） | [DSH 原生 Bundle / DSH 社区插件目录（awesome-dsh-plugin）](https://github.com/awesome-dsh-plugin/awesome-dsh-plugin) | DSH Bundle（Cordis patch + AllWays Board 视图 + 6 个 allways_* 工具，含离线安全体检） | **R0** | v6.0.0 已构建：CN / Global 两个 ZIP（本地验收入口；尚未提交） | 先发布公开仓库与 Release；填 marketplace/awesome-dsh-plugin.yml；向 awesome-dsh-plugin 提 PR，再观察 DSH Market 自动索引。 |
| 7 | 字节跳动（豆包 / Doubao） | [豆包开放平台 · Skill / 插件公开上架](https://open.feishu.cn/document/doubao-developer-guide/skill-integration-guide) | Agent Skill ZIP（SKILL.md）/ MCP 或 CLI 插件 / Doubao Dev CLI（dbx） | **R1** | 未构建 — 目标：豆包公开 Skill 包（需企业认证） | 按豆包 SKILL 规范重打 Agent Skill 包，完成企业认证后通过 Doubao Dev CLI 上传提审；插件/MCP 路线另评。 |
| 8 | 月之暗面（Kimi） | [Kimi API 开放平台 · 托管智能体（Beta）](https://platform.kimi.com/docs/hosted-agents/plugins) | Hosted Agents：Skills / MCP / Plugins / Tools | **R2** | 未构建 — 目标：Kimi 托管智能体 + Skill | 先查托管智能体控制台的私有/团队发布能力；按 skills + MCP 适配一份可运行候选，再向平台申请公开目录。 |
| 9 | 智谱 AI（GLM / 智谱清言） | [智谱清言 · 智能体中心](https://zhipu-ai.feishu.cn/wiki/NB9YwCtFuixF0LkGoWGc0IRmns6) | 平台内创建智能体（配置型） | **R2** | 未构建 — 目标：智谱清言智能体（配置型） | 在智谱清言创建 AllWays 智能体，把对账规则/行业说明/样例数据做成知识与工作流，再提交公开。 |
| 10 | 腾讯（混元 / 元宝） | [腾讯元宝开放平台 · 技能；腾讯云 ADP Agent 市场](https://www.tencentcloud.com/zh/document/product/1310/83984) | 元宝：Skill ZIP；ADP：Agent API（A2A / Dify） | **R2** | 未构建 — 目标：元宝技能 ZIP / ADP Agent | 先以企业身份向元宝开放平台申请技能接入，按规范打包；另外评估把对账服务部署为 A2A Agent 发布到 ADP 市场。 |
| 11 | 百度（文心 / ERNIE） | [文心智能体平台 / 百度千帆 AppBuilder 应用广场](https://agents.baidu.com/) | 平台内智能体/应用（配置型）；多渠道分发 | **R2** | 未构建 — 目标：文心智能体 / 千帆应用 | 在文心智能体平台创建 AllWays Agent；或创建千帆 AppBuilder 应用并发布到模板案例/应用广场。 |
| 12 | 华为（盘古 / Pangu） | [小艺开放平台 · 小艺智能体](https://developer.huawei.com/consumer/cn/doc/doccenter-celia/publish-0000002763023667) | 小艺智能体（平台内构建；上传/上架审核） | **R2** | 未构建 — 目标：小艺智能体 | 以企业/开发者身份加入小艺开放平台，先做平台内 AllWays 智能体；插件化路径需向平台确认。 |
| 13 | Meta（Llama / Muse） | [Meta Muse Connector Platform（Muse Directory）](https://platform.muse.ai/) | Remote MCP / API connector | **R1** | 未构建 — 目标：Muse connector（remote MCP） | 先把 MCP 服务部署到 HTTPS 并配 OAuth，再去 platform.muse.ai 提交 connector；先按官方 connector guidelines 自查。 |
| 14 | Mistral AI（Mistral / Le Chat） | [Le Chat / Work Connectors（curated directory + Custom MCP Connector）](https://docs.mistral.ai/le-chat/knowledge-integrations/connectors/mcp-connectors) | Remote MCP connector | **R3** | 未构建 — 无公开自助发行路径 | 先确保 remote MCP 可被 Le Chat 的 Custom MCP 添加；随后向 Mistral 合作渠道询问 curated directory 收录。 |
| 15 | NVIDIA（Nemotron） | [NVIDIA build.nvidia.com Blueprints / NGC Catalog](https://build.nvidia.com/blueprints) | NVIDIA Blueprint / NGC 容器 / NIM | **R3** | 未构建 — 无 DSH 对应发行形态 | 如要进入 NVIDIA 渠道，先把对账逻辑做成无 GPU 依赖的容器服务，再评估 Blueprint 包；短期不把此渠道列为发行目标。 |
| 16 | Amazon（Nova） | [AWS Marketplace · AI Agents and Tools（商业目录）](https://aws.amazon.com/marketplace) | AI agent or tool product；Container-based；Bedrock/AgentCore | **R1** | 未构建 — 目标：AWS Marketplace AI Agent 容器 | 先把对账工具做成容器化 Agent 并完成 AWS Marketplace AI agent/tool listing 清单，再提交 Seller 审核。 |

## 逐厂商发行档案

### 1. Anthropic — Claude

- **状态：** R1 · 有公开平台规范，需适配
- **市场入口：** [Claude Directory（plugin bundle + MCP connector）](https://claude.ai/directory)
- **提交/入口：** https://claude.ai/directory/manage
- **发行形态：** Claude plugin bundle / remote MCP connector
- **开放方式：** 公开目录，逐项审核；Claude Marketplace 与目录同源
- **当前 AllWays 厂商版：** 未构建 — 目标：Claude plugin bundle + 可选 remote MCP
- **要点：** Claude Directory 同时收录 plugin bundle 与 MCP connector。付费 Claude 计划的组织账号可提交，Anthropic 会逐项审核；Claude Marketplace 没有另一套提交入口。本地 skill/脚本可复用，但必须先做 Claude plugin 包装；若走 connector，还需要 HTTPS 的远程 MCP。
- **发行前置：**
  - 付费 Claude 计划（Pro、Max、Ultra、Team 或 Enterprise）与组织提交权限
  - Claude plugin bundle，或单独提交的 remote MCP connector
  - 通过 Anthropic 审核；准备测试账号、隐私与安全信息
- **当前阻塞：** 尚无 Claude plugin 包与 validate 结果；无付费 Claude 组织账号或提交权限；无远程 MCP 托管域名与 OAuth
- **最短下一步：** 打 .claude-plugin/plugin.json + skills + 可选 MCP；用 claude plugin validate 验证；再到 claude.ai/directory/manage 提交。
- **来源：** [Publish to the directory — Claude Docs](https://claude.com/docs/directory/publish) · [Publish Claude Code plugins](https://code.claude.com/docs/zh-CN/plugins/publish)

### 2. OpenAI — GPT / ChatGPT

- **状态：** R1 · 有公开平台规范，需适配
- **市场入口：** [ChatGPT App Directory（OpenAI Apps SDK）](https://chatgpt.com/)
- **提交/入口：** https://platform.openai.com/
- **发行形态：** Apps SDK app + MCP server
- **开放方式：** 需已验证的 OpenAI Platform 组织；提交后审核
- **当前 AllWays 厂商版：** 未构建 — 目标：remote MCP Apps SDK app
- **要点：** OpenAI 通过 ChatGPT App Directory 接受 Apps SDK 应用提交；需已验证的 OpenAI Platform 组织账号（官方 FAQ 明确公司主体要求），经审核后可上架。我们现有的本地 stdio MCP 不能直接等同于 ChatGPT App。
- **发行前置：**
  - 已验证的 OpenAI Platform 组织/公司账号
  - 用 OpenAI Apps SDK 构建并部署的 app + MCP server
  - 通过 App Review；准备隐私、安全、测试账号资料
- **当前阻塞：** 尚无 remote MCP / Apps SDK app；无已验证的 OpenAI 组织账号；未做 ChatGPT 审核与目录提交
- **最短下一步：** 先部署 remote MCP 并做 Apps SDK 壳；用已验证组织账号在 platform.openai.com 提交 App Review。
- **来源：** [Submitting apps to the ChatGPT App Directory — OpenAI Help Center](https://help.openai.com/en/articles/20001040-submitting-apps-to-the-chatgpt-app-directory) · [Plugins in ChatGPT and Codex — OpenAI Help Center](https://help.openai.com/en/articles/20001256-plugins-in-chatgpt-and-codex)

### 3. Google DeepMind — Gemini

- **状态：** R1 · 有公开平台规范，需适配
- **市场入口：** [Gemini CLI Extension Gallery / Gemini app Connected Apps Platform（预览）](https://geminicli.com/extensions/browse)
- **提交/入口：** https://geminicli.com/docs/extensions
- **发行形态：** Gemini CLI extension（gemini-extension.json）/ remote MCP
- **开放方式：** CLI：公开仓库清单被 Gallery 索引；Gemini App：Connected Apps Platform 预览
- **当前 AllWays 厂商版：** 未构建 — 目标：Gemini CLI extension + Connected App
- **要点：** Gemini CLI extension 可把 prompts、MCP servers、commands、themes、hooks、sub-agents、skills 打包；公开仓库的有效 manifest 会被 Gemini CLI extension gallery 自动索引。Gemini app 与 Google Search 的 Connected Apps Platform 于 2026-10-28 预览，面向远程 MCP 连接器。
- **发行前置：**
  - Gemini CLI：在公开仓库根放 gemini-extension.json，并遵守扩展清单规范
  - Connected Apps：加入预览并通过 remote MCP 接入 Google 的发布评审
  - 准备测试账号、隐私/安全与支持信息
- **当前阻塞：** 尚无 gemini-extension.json / Gemini CLI extension 包；无 Connected Apps 预览资格与托管 MCP
- **最短下一步：** 先做 Gemini CLI extension：manifest + 现有 SKILL 与 scripts；Connected Apps 走预览申请和远程 MCP 方案。
- **来源：** [Gemini CLI extensions](https://geminicli.com/docs/extensions) · [Gemini CLI extension gallery](https://geminicli.com/extensions/browse) · [Connected Apps Platform — Android Developers Blog](https://developer.android.com/blog/posts/android-intelligence-system-in-app-agents-ads?auto_signin=false&hl=zh-cn)

### 4. xAI — Grok

- **状态：** R1 · 有公开平台规范，需适配
- **市场入口：** [Grok Build Plugin Marketplace / Grok connector catalog](https://grok.com/news/grok-plugin-marketplace)
- **提交/入口：** https://docs.grok.com/grok/connectors
- **发行形态：** Grok Build plugin bundle / OAuth connector
- **开放方式：** Terminal 内置 plugin marketplace；connector 为官方目录
- **当前 AllWays 厂商版：** 未构建 — 目标：Grok Build plugin bundle
- **要点：** Grok Build 已内置插件市场，插件可以把 skills、slash commands、agents、hooks、MCP servers、LSPs 打包成一个可安装单元。Grok 另有 connector 目录（预配置 OAuth 连接器）。目前公开页没有给出清晰的自助提交细则，需先向官方确认。
- **发行前置：**
  - Grok Build 可用 plugin bundle 规范与本地验证
  - Grok connector 需要 OAuth/远程服务与官方目录准入
  - 发布入口、审核主体与测试账号规则需先确认
- **当前阻塞：** 尚未确认 Grok Build 第三方自助提交入口；无 Grok Build plugin bundle
- **最短下一步：** 按官方发布页的 bundle 组成做适配，并查清提交路径；connector 路线另做远程 MCP。
- **来源：** [Grok Build Plugin Marketplace](https://grok.com/news/grok-plugin-marketplace) · [Grok Connectors](https://docs.grok.com/grok/connectors)

### 5. 阿里巴巴 — 通义千问 Qwen / Qwen Code

- **状态：** R1 · 有公开平台规范，需适配
- **市场入口：** [Qwen Code 插件市场（主）；千问办公『应用』（企业生态）](https://qwenlm.github.io/qwen-code-docs/1.x/zh/users/plugins/)
- **提交/入口：** https://qwenlm.github.io/qwen-code-docs/1.x/zh/users/plugins/
- **发行形态：** Qwen Code plugin（.qwen-plugin/plugin.json）/ 千问办公 SaaS 应用
- **开放方式：** Qwen Code：本地/URL/Git 市场；千问办公：企业生态合作
- **当前 AllWays 厂商版：** 未构建 — 目标：Qwen Code plugin
- **要点：** Qwen Code 有最接近 DSH Bundle 的插件机制：.qwen-plugin/plugin.json，配套 commands、skills、agents、hooks、MCP 等资源目录；市场来源可用本地路径、URL、Git 或 owner/repo，并可 qwen plugins validate。千问办公于 2026-12-14 上线『应用』（首批 20+ 第三方 SaaS），属企业生态接入，未查到公开自助上架文档。
- **发行前置：**
  - Qwen Code：.qwen-plugin/plugin.json + 约定资源目录，通过 qwen plugins validate
  - 市场通过本地路径、URL、Git 或 owner/repo 分发
  - 千问办公：企业资质/商务合作，不能视为公开插件商店
- **当前阻塞：** 尚无 .qwen-plugin 结构与 qwen validate 结果；千问办公『应用』无公开自助入口
- **最短下一步：** 优先做 Qwen Code plugin 适配并发布到 Git 市场；千问办公走生态合作询问。
- **来源：** [Qwen Code — 插件与市场](https://qwenlm.github.io/qwen-code-docs/1.x/zh/users/plugins/) · [千问办公『应用』上线 — 雷峰网](https://www.leiphone.com/category/industrynews/EO5vygnC3Ehj3srO.html) · [千问办公应用与生态开放平台 — InfoQ](https://www.infoq.cn/article/ScrTKwjx6j7iA5guWtl6)

### 6. 深度求索 — DeepSeek（DSH）

- **状态：** R0 · 本地发行候选
- **市场入口：** [DSH 原生 Bundle / DSH 社区插件目录（awesome-dsh-plugin）](https://github.com/awesome-dsh-plugin/awesome-dsh-plugin)
- **提交/入口：** https://github.com/awesome-dsh-plugin/awesome-dsh-plugin
- **发行形态：** DSH Bundle（Cordis patch + AllWays Board 视图 + 6 个 allways_* 工具，含离线安全体检）
- **开放方式：** 本地安装；社区目录经 GitHub PR，机器人生成索引
- **当前 AllWays 厂商版：** v6.0.0 已构建：CN / Global 两个 ZIP（本地验收入口；尚未提交）
- **要点：** 这是目前唯一有完整发行候选包的渠道。AllWays Reconcile Board v6.0.0 已在 DSH 0.3.0-rc.5 真机加载；五个面板（含离线网络安全体检）、六个工具、HTTP API、自动测试和构建校验均通过。尚缺发布主体的公开 GitHub 仓库、真实图标/Release URL 和 awesome-dsh-plugin PR。
- **发行前置：**
  - DSH 0.3.0-rc.5（已实测）；package install 原生 Bundle
  - 公开 GitHub 仓库、真实 owner、图标/Release URL，更新 awesome-dsh-plugin.yml 的 REPLACE_ME
  - 向 awesome-dsh-plugin 提 PR；是否接收与索引时点由维护者决定
- **当前阻塞：** 无公开 GitHub 仓库 / 发布主体账号；无真实发布 URL 与 Release tarball；尚未提交 PR，更未上架
- **最短下一步：** 先发布公开仓库与 Release；填 marketplace/awesome-dsh-plugin.yml；向 awesome-dsh-plugin 提 PR，再观察 DSH Market 自动索引。
- **来源：** [awesome-dsh-plugin 社区目录](https://github.com/awesome-dsh-plugin/awesome-dsh-plugin) · [DSH Market（DSH 内社区插件市场）](https://dshmarket.com/)

### 7. 字节跳动 — 豆包 / Doubao

- **状态：** R1 · 有公开平台规范，需适配
- **市场入口：** [豆包开放平台 · Skill / 插件公开上架](https://open.feishu.cn/document/doubao-developer-guide/skill-integration-guide)
- **提交/入口：** https://open.feishu.cn/document/skills-and-plugins/development-process/overview
- **发行形态：** Agent Skill ZIP（SKILL.md）/ MCP 或 CLI 插件 / Doubao Dev CLI（dbx）
- **开放方式：** 公开上架由豆包平台运营审核；另有企业专属范围，草稿范围不可切换
- **当前 AllWays 厂商版：** 未构建 — 目标：豆包公开 Skill 包（需企业认证）
- **要点：** 豆包开放平台已支持 Skill（Agent Skills 的 SKILL.md 包格式）以及 MCP、CLI 插件。发布先选范围，公开上架由豆包平台运营审核，展示在豆包/豆包工作；需 ISV 企业资质认证。平台提供 Doubao Dev CLI 做打包、上传、提审。
- **发行前置：**
  - 豆包 ISV 企业资质认证（营业执照等）
  - SKILL.md 包（目录名与 name 一致，metadata 用 YAML frontmatter）或 MCP/CLI 插件
  - 通过安全校验、评测、审核；发布范围（公开/企业专属）初选后不可切换
- **当前阻塞：** 无豆包 ISV 企业资质与开放平台账号；尚未按豆包 SKILL 规范重打包；无平台审核/评测
- **最短下一步：** 按豆包 SKILL 规范重打 Agent Skill 包，完成企业认证后通过 Doubao Dev CLI 上传提审；插件/MCP 路线另评。
- **来源：** [豆包 — 技能接入指南（飞书开放平台）](https://open.feishu.cn/document/doubao-developer-guide/skill-integration-guide) · [豆包 — 从控制台提交插件发布](https://open.feishu.cn/document/doubao-developer-guide/plugin-integration-guide) · [豆包 — 技能开发规范](https://open.feishu.cn/document/doubao-developer-guide/skill-development-specification) · [豆包 — ISV 企业资质认证](https://open.larkenterprise.com/document/doubao-developer-guide/enterprise-qualification-certification)

### 8. 月之暗面 — Kimi

- **状态：** R2 · 需平台内构建 / 企业审核
- **市场入口：** [Kimi API 开放平台 · 托管智能体（Beta）](https://platform.kimi.com/docs/hosted-agents/plugins)
- **提交/入口：** https://platform.kimi.com/
- **发行形态：** Hosted Agents：Skills / MCP / Plugins / Tools
- **开放方式：** 平台内托管智能体；插件文档称官方插件目录，未查到公开自助上架规则
- **当前 AllWays 厂商版：** 未构建 — 目标：Kimi 托管智能体 + Skill
- **要点：** Kimi API 开放平台的托管智能体（Beta）已有技能、MCP、插件与工具。插件的文档页面展示的是已上架官方插件卡片目录，并描述了自定义插件的创建/管理；没有找到公开自助的第三方插件商店或提交审核入口。
- **发行前置：**
  - Kimi 开放平台账号与 Hosted Agents 控制台
  - 使用其 skills / MCP / plugin 配置格式重构现有能力
  - 若公开发行，需向平台确认官方插件目录准入
- **当前阻塞：** 无公开自助上架入口证据；托管智能体平台账号与权限；未做 Kimi skills / MCP 适配
- **最短下一步：** 先查托管智能体控制台的私有/团队发布能力；按 skills + MCP 适配一份可运行候选，再向平台申请公开目录。
- **来源：** [Kimi — 托管智能体：插件](https://platform.kimi.com/docs/hosted-agents/plugins) · [Kimi — Hosted Agents 文档总览](https://platform.kimi.com/docs/hosted-agents/overview)

### 9. 智谱 AI — GLM / 智谱清言

- **状态：** R2 · 需平台内构建 / 企业审核
- **市场入口：** [智谱清言 · 智能体中心](https://zhipu-ai.feishu.cn/wiki/NB9YwCtFuixF0LkGoWGc0IRmns6)
- **提交/入口：** https://zhipu-ai.feishu.cn/wiki/NB9YwCtFuixF0LkGoWGc0IRmns6
- **发行形态：** 平台内创建智能体（配置型）
- **开放方式：** 创建时选『公开』提交智能体中心，按热度排名
- **当前 AllWays 厂商版：** 未构建 — 目标：智谱清言智能体（配置型）
- **要点：** 智谱清言的智能体中心由公开智能体构成；创建智能体时选『公开』即可提交，按热度排名。公开资料没有显示可上传代码包的第三方插件市场；适合把对账流程做成平台内智能体 + 知识/工作流，而非直接安装 v6 DSH Bundle。
- **发行前置：**
  - 智谱清言账号，平台内创建智能体
  - 创建时选『公开』提交智能体中心
  - 按平台的内容、隐私和审核规则配置
- **当前阻塞：** 无第三方新应用的上架入口；无智谱清言账号/认证；配置型智能体尚未构建
- **最短下一步：** 在智谱清言创建 AllWays 智能体，把对账规则/行业说明/样例数据做成知识与工作流，再提交公开。
- **来源：** [智谱清言 — 如何加入智能体中心](https://zhipu-ai.feishu.cn/wiki/NB9YwCtFuixF0LkGoWGc0IRmns6) · [智谱清言 — 创作智能体标准流程](https://zhipu-ai.feishu.cn/wiki/FWA1w5YIOilJnJkKWrQcEt91n9e)

### 10. 腾讯 — 混元 / 元宝

- **状态：** R2 · 需平台内构建 / 企业审核
- **市场入口：** [腾讯元宝开放平台 · 技能；腾讯云 ADP Agent 市场](https://www.tencentcloud.com/zh/document/product/1310/83984)
- **提交/入口：** https://www.tencent.com/
- **发行形态：** 元宝：Skill ZIP；ADP：Agent API（A2A / Dify）
- **开放方式：** 企业资质、安全校验与评测后由平台上架；ADP 管理员控制市场可见性
- **当前 AllWays 厂商版：** 未构建 — 目标：元宝技能 ZIP / ADP Agent
- **要点：** 腾讯元宝开放平台在 2026-10-30 上线，面向品牌方与企业技术团队开放技能接入，流程含企业资料审核、上传 ZIP、自动校验、测试与上架。腾讯云 ADP 另有 Agent 市场，管理员可发布 A2A/Dify 协议的 Agent API。
- **发行前置：**
  - 元宝：企业资质/品牌方身份，上传技能 ZIP 并通过平台评测与上架审核
  - ADP：企业管理员发布 A2A 或 Dify 协议 Agent API，控制可见范围
  - 需按腾讯技能规范打包，当前没有任何上传包
- **当前阻塞：** 无企业账号/资质；未按元宝 Skill 规范打包或提交评测；ADP 的可见性需要管理员发布
- **最短下一步：** 先以企业身份向元宝开放平台申请技能接入，按规范打包；另外评估把对账服务部署为 A2A Agent 发布到 ADP 市场。
- **来源：** [腾讯云 ADP — Agent 市场](https://www.tencentcloud.com/zh/document/product/1310/83984) · [腾讯元宝开放平台上线 — 今日头条](https://www.toutiao.com/article/7702328321152926262/) · [腾讯元宝开放平台上线 — EET-China](https://www.eet-china.com/mp/a535638.html)

### 11. 百度 — 文心 / ERNIE

- **状态：** R2 · 需平台内构建 / 企业审核
- **市场入口：** [文心智能体平台 / 百度千帆 AppBuilder 应用广场](https://agents.baidu.com/)
- **提交/入口：** https://cloud.baidu.cn/doc/qianfan/s/Qmh4stqwg?tab=guide
- **发行形态：** 平台内智能体/应用（配置型）；多渠道分发
- **开放方式：** 发布到文心智能体平台、千帆应用广场/模板案例等；可一键分发至小米应用商店
- **当前 AllWays 厂商版：** 未构建 — 目标：文心智能体 / 千帆应用
- **要点：** 百度有文心智能体平台（agents.baidu.com，零代码/配置型）和千帆 AppBuilder 应用广场（原应用广场，现称模板案例）。发布是平台内配置，支持多渠道分发；还有文心智能体一键上架小米应用商店的合作。未发现可上传 DSH Bundle 的插件目录。
- **发行前置：**
  - 百度账号，平台内创建智能体/应用并完成调试
  - 按『发布配置』选择应用广场/模板案例等渠道；部分渠道需要额外信息
  - 公开上架需符合平台审核与内容规则
- **当前阻塞：** 无平台内智能体/应用已构建；无百度账号与渠道配置；无公开代码包插件市场可投递
- **最短下一步：** 在文心智能体平台创建 AllWays Agent；或创建千帆 AppBuilder 应用并发布到模板案例/应用广场。
- **来源：** [百度 AI — 发布配置](https://ai.baidu.com/ai-doc/AppBuilder/Zm0kk6zyd) · [百度千帆 — 模板案例](https://cloud.baidu.cn/doc/qianfan/s/Qmh4stqwg?tab=guide) · [文心智能体平台 — AI 混剪权益说明（含上架）](https://agents.baidu.com/docs/develop/agent/equity/AI_Collage/)

### 12. 华为 — 盘古 / Pangu

- **状态：** R2 · 需平台内构建 / 企业审核
- **市场入口：** [小艺开放平台 · 小艺智能体](https://developer.huawei.com/consumer/cn/doc/doccenter-celia/publish-0000002763023667)
- **提交/入口：** https://developer.huawei.com/consumer/cn/doc/doccenter-celia/publish-0000002763023667
- **发行形态：** 小艺智能体（平台内构建；上传/上架审核）
- **开放方式：** 提交上架审核，通过后在小艺平台使用；支持设备与系统受控
- **当前 AllWays 厂商版：** 未构建 — 目标：小艺智能体
- **要点：** 华为小艺开放平台支持创建智能体、测试、上架与升级审核；上架需填写基础信息、隐私协议和内容合规，并可配置支持的设备系统。公开问答显示其 LLM 支持盘古和 DeepSeek 系列；未发现可上传第三方代码 bundle 的公开市场。
- **发行前置：**
  - 华为开发者账号与小艺开放平台准入
  - 平台内 Agent 配置、测试、隐私协议与内容合规
  - 通过『上架』审核；按设备和系统范围发布
- **当前阻塞：** 无华为开发者账号/上架资质；无配置好的小艺智能体；无公开的代码包投递市场
- **最短下一步：** 以企业/开发者身份加入小艺开放平台，先做平台内 AllWays 智能体；插件化路径需向平台确认。
- **来源：** [小艺开放平台 — 上架](https://developer.huawei.com/consumer/cn/doc/doccenter-celia/publish-0000002763023667) · [华为 — 智能体场景开发案例（最佳实践）](https://developer.huawei.com/consumer/cn/doc/doccenter-advanced-features/bpta-agent)

### 13. Meta — Llama / Muse

- **状态：** R1 · 有公开平台规范，需适配
- **市场入口：** [Meta Muse Connector Platform（Muse Directory）](https://platform.muse.ai/)
- **提交/入口：** https://platform.muse.ai/docs
- **发行形态：** Remote MCP / API connector
- **开放方式：** 在 platform.muse.ai 提交 connector，审核后进入目录
- **当前 AllWays 厂商版：** 未构建 — 目标：Muse connector（remote MCP）
- **要点：** Meta 的 Muse 面向开发者开放 connector 提交：在 platform.muse.ai 描述产品并提交，Meta 会审功能、安全、法律与端到端测试。需要远程 MCP/API、OAuth/API key、测试账号。Llama 模型没有找到同等的第一方消费者插件市场。
- **发行前置：**
  - remote MCP server 或 API；OAuth/PKCE 或 API key
  - 产品或业务说明、测试账号、隐私/安全/法律材料
  - Meta 的功能、安全、法律和端到端测试审核
- **当前阻塞：** 无 remote MCP/API 托管；无 Meta Muse 提交账号/测试账号；未做 connector 安全与隐私资料
- **最短下一步：** 先把 MCP 服务部署到 HTTPS 并配 OAuth，再去 platform.muse.ai 提交 connector；先按官方 connector guidelines 自查。
- **来源：** [Meta Muse Connector Platform](https://platform.muse.ai/) · [Meta Muse connector guidelines](https://platform.muse.ai/docs)

### 14. Mistral AI — Mistral / Le Chat

- **状态：** R3 · 未发现公开自助发行入口
- **市场入口：** [Le Chat / Work Connectors（curated directory + Custom MCP Connector）](https://docs.mistral.ai/le-chat/knowledge-integrations/connectors/mcp-connectors)
- **提交/入口：** https://docs.mistral.ai/le-chat/knowledge-integrations/connectors/mcp-connectors
- **发行形态：** Remote MCP connector
- **开放方式：** 官方精选 connectors；custom MCP 由用户/组织配置；未发现公开自助上架
- **当前 AllWays 厂商版：** 未构建 — 无公开自助发行路径
- **要点：** Mistral 的 Le Chat/Work 有 connectors 与 Custom MCP Connector；公开资料显示它作为 MCP 客户端，官方精选目录由 Mistral 侧提供，用户可配置自定义 MCP。没有找到公开自助提交第三方插件/应用目录的入口，只能走合作伙伴或自定义 MCP 路线。
- **发行前置：**
  - remote MCP endpoint，支持 OAuth 或鉴权
  - 用户/组织管理员可在 Le Chat 配置 Custom MCP Connector
  - 进官方精选目录需联系 Mistral 合作伙伴渠道
- **当前阻塞：** 未发现公开自助上架入口或审核规则；无 remote MCP 托管与 OAuth；无 Mistral 合作伙伴关系
- **最短下一步：** 先确保 remote MCP 可被 Le Chat 的 Custom MCP 添加；随后向 Mistral 合作渠道询问 curated directory 收录。
- **来源：** [Mistral — Le Chat connectors](https://docs.mistral.ai/le-chat/knowledge-integrations/connectors) · [Mistral — Custom MCP Connectors](https://docs.mistral.ai/le-chat/knowledge-integrations/connectors/mcp-connectors) · [awesome-mistral-connectors（社区整理）](https://github.com/rdmgator12/awesome-mistral-connectors)

### 15. NVIDIA — Nemotron

- **状态：** R3 · 未发现公开自助发行入口
- **市场入口：** [NVIDIA build.nvidia.com Blueprints / NGC Catalog](https://build.nvidia.com/blueprints)
- **提交/入口：** https://build.nvidia.com/
- **发行形态：** NVIDIA Blueprint / NGC 容器 / NIM
- **开放方式：** 开发者蓝图目录；不是终端插件应用市场
- **当前 AllWays 厂商版：** 未构建 — 无 DSH 对应发行形态
- **要点：** NVIDIA 的 build.nvidia.com 有 Blueprints 与 build/NIM API，NGC 有容器/Helm Blueprint 目录。Nemotron 是模型家族；这些是面向开发者的蓝图/模型目录，不是消费者或办公插件市场。当前 AllWays 是本地 DSH 插件，没有 GPU 容器或 NVIDIA 栈形态。
- **发行前置：**
  - NVIDIA 开发者/合作伙伴账号
  - 将能力实现为 NVIDIA Blueprint、NIM 或 NGC 容器
  - 面向 GPU/AI Factory 场景的安全与合规评估
- **当前阻塞：** 没有 GPU/容器形态的 AllWays 产品；无 NVIDIA 开发者/合作伙伴账号；不是可直接上架的插件市场
- **最短下一步：** 如要进入 NVIDIA 渠道，先把对账逻辑做成无 GPU 依赖的容器服务，再评估 Blueprint 包；短期不把此渠道列为发行目标。
- **来源：** [NVIDIA Blueprints](https://build.nvidia.com/blueprints) · [NVIDIA NGC — AI-Q Blueprint](https://catalog.ngc.nvidia.com/orgs/nvidia/blueprint/helm-charts/aiq2-web)

### 16. Amazon — Nova

- **状态：** R1 · 有公开平台规范，需适配
- **市场入口：** [AWS Marketplace · AI Agents and Tools（商业目录）](https://aws.amazon.com/marketplace)
- **提交/入口：** https://aws.amazon.com/marketplace/management/
- **发行形态：** AI agent or tool product；Container-based；Bedrock/AgentCore
- **开放方式：** AWS Seller 提交 AI agent/tool 产品，政策与上架审核；仅商业目录
- **当前 AllWays 厂商版：** 未构建 — 目标：AWS Marketplace AI Agent 容器
- **要点：** AWS Marketplace 有 AI agents and tools 品类（Container-based），可用 Seller 管理控制台创建产品并提交审核；只支持商业 AWS Marketplace 目录。Amazon Nova 是 Bedrock 的模型系列，不是独立的应用插件商店。我们的本地 DSH 插件需要先变成可部署的容器化 Agent/工具。
- **发行前置：**
  - AWS Seller 账号（企业、税务与收款资料）
  - AI agent or tool 产品 listing：Container-based，配产品描述/定价/支持
  - 通过 AWS Marketplace 政策审核；Bedrock/AgentCore 集成另行部署
- **当前阻塞：** 无 AWS Seller 账号/商业 listing；没有容器化 Agent 产品；未做 AWS 政策与定价审核
- **最短下一步：** 先把对账工具做成容器化 Agent 并完成 AWS Marketplace AI agent/tool listing 清单，再提交 Seller 审核。
- **来源：** [AWS Marketplace User Guide — AI agents and tools](https://docs.aws.amazon.com/pdfs/marketplace/latest/userguide/aws-marketplace-ug.pdf) · [AWS — Agentic AI solutions](https://aws.amazon.com/ai/agentic-ai/)

## 怎样才算“发行级”

本矩阵把“发行级”拆成四道必须通过的关卡；任何一关未过，就不应对外称“已发行/已上架”：

1. **产物可安装**：有该厂商认可的 manifest/包结构，能在该厂商的官方运行时或平台里启动。
2. **测试通过**：在该平台做真实加载、权限/隐私/安全审查，保留测试结果与版本号。
3. **发布主体与账号**：企业认证、开发者账号、税务/收款、支持渠道和测试账号真实可查。
4. **平台审核并入目录**：提交后通过平台审核，取得可公开验证的 listing URL。

目前只有 DeepSeek Harness 渠道通过第 1、2 关并有可打的 ZIP；其他渠道的第 1 关就需要另做适配或平台内配置。

## 相关文件

- 机器可读：`marketplace/vendors/vendor-release-matrix.json`
- 表格：`marketplace/vendors/vendor-release-matrix.csv`
- 英文概览：`marketplace/vendors/VENDOR_RELEASE_MATRIX.en.md`
- DSH 提交指南：`marketplace/SUBMISSION_GUIDE.md`
