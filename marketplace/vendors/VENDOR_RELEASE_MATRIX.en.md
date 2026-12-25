# All-vendor AI marketplace release matrix — English overview

> Checked 2026-12-25. This is a release dossier, **not evidence that any listing exists**.
> OpenAI (GPT) and ChatGPT are one vendor; 16 unique vendors after de-duplication.

| # | Vendor / products | Primary official market | Form | Stage | Vendor edition available now |
|---|---|---|---|---|---|
| 1 | Anthropic — Claude | [Claude Directory（plugin bundle + MCP connector）](https://claude.ai/directory) | Claude plugin bundle / remote MCP connector | **R1** | 未构建 — 目标：Claude plugin bundle + 可选 remote MCP |
| 2 | OpenAI — GPT / ChatGPT | [ChatGPT App Directory（OpenAI Apps SDK）](https://chatgpt.com/) | Apps SDK app + MCP server | **R1** | 未构建 — 目标：remote MCP Apps SDK app |
| 3 | Google DeepMind — Gemini | [Gemini CLI Extension Gallery / Gemini app Connected Apps Platform（预览）](https://geminicli.com/extensions/browse) | Gemini CLI extension（gemini-extension.json）/ remote MCP | **R1** | 未构建 — 目标：Gemini CLI extension + Connected App |
| 4 | xAI — Grok | [Grok Build Plugin Marketplace / Grok connector catalog](https://grok.com/news/grok-plugin-marketplace) | Grok Build plugin bundle / OAuth connector | **R1** | 未构建 — 目标：Grok Build plugin bundle |
| 5 | 阿里巴巴 — 通义千问 Qwen / Qwen Code | [Qwen Code 插件市场（主）；千问办公『应用』（企业生态）](https://qwenlm.github.io/qwen-code-docs/1.x/zh/users/plugins/) | Qwen Code plugin（.qwen-plugin/plugin.json）/ 千问办公 SaaS 应用 | **R1** | 未构建 — 目标：Qwen Code plugin |
| 6 | 深度求索 — DeepSeek（DSH） | [DSH 原生 Bundle / DSH 社区插件目录（awesome-dsh-plugin）](https://github.com/awesome-dsh-plugin/awesome-dsh-plugin) | DSH Bundle（Cordis patch + AllWays Board 视图 + 6 个 allways_* 工具，含离线安全体检） | **R0** | v6.0.0 已构建：CN / Global 两个 ZIP（本地验收入口；尚未提交） |
| 7 | 字节跳动 — 豆包 / Doubao | [豆包开放平台 · Skill / 插件公开上架](https://open.feishu.cn/document/doubao-developer-guide/skill-integration-guide) | Agent Skill ZIP（SKILL.md）/ MCP 或 CLI 插件 / Doubao Dev CLI（dbx） | **R1** | 未构建 — 目标：豆包公开 Skill 包（需企业认证） |
| 8 | 月之暗面 — Kimi | [Kimi API 开放平台 · 托管智能体（Beta）](https://platform.kimi.com/docs/hosted-agents/plugins) | Hosted Agents：Skills / MCP / Plugins / Tools | **R2** | 未构建 — 目标：Kimi 托管智能体 + Skill |
| 9 | 智谱 AI — GLM / 智谱清言 | [智谱清言 · 智能体中心](https://zhipu-ai.feishu.cn/wiki/NB9YwCtFuixF0LkGoWGc0IRmns6) | 平台内创建智能体（配置型） | **R2** | 未构建 — 目标：智谱清言智能体（配置型） |
| 10 | 腾讯 — 混元 / 元宝 | [腾讯元宝开放平台 · 技能；腾讯云 ADP Agent 市场](https://www.tencentcloud.com/zh/document/product/1310/83984) | 元宝：Skill ZIP；ADP：Agent API（A2A / Dify） | **R2** | 未构建 — 目标：元宝技能 ZIP / ADP Agent |
| 11 | 百度 — 文心 / ERNIE | [文心智能体平台 / 百度千帆 AppBuilder 应用广场](https://agents.baidu.com/) | 平台内智能体/应用（配置型）；多渠道分发 | **R2** | 未构建 — 目标：文心智能体 / 千帆应用 |
| 12 | 华为 — 盘古 / Pangu | [小艺开放平台 · 小艺智能体](https://developer.huawei.com/consumer/cn/doc/doccenter-celia/publish-0000002763023667) | 小艺智能体（平台内构建；上传/上架审核） | **R2** | 未构建 — 目标：小艺智能体 |
| 13 | Meta — Llama / Muse | [Meta Muse Connector Platform（Muse Directory）](https://platform.muse.ai/) | Remote MCP / API connector | **R1** | 未构建 — 目标：Muse connector（remote MCP） |
| 14 | Mistral AI — Mistral / Le Chat | [Le Chat / Work Connectors（curated directory + Custom MCP Connector）](https://docs.mistral.ai/le-chat/knowledge-integrations/connectors/mcp-connectors) | Remote MCP connector | **R3** | 未构建 — 无公开自助发行路径 |
| 15 | NVIDIA — Nemotron | [NVIDIA build.nvidia.com Blueprints / NGC Catalog](https://build.nvidia.com/blueprints) | NVIDIA Blueprint / NGC 容器 / NIM | **R3** | 未构建 — 无 DSH 对应发行形态 |
| 16 | Amazon — Nova | [AWS Marketplace · AI Agents and Tools（商业目录）](https://aws.amazon.com/marketplace) | AI agent or tool product；Container-based；Bedrock/AgentCore | **R1** | 未构建 — 目标：AWS Marketplace AI Agent 容器 |

## Stage definitions

- **R0:** R0 · Local release candidate
- **R1:** R1 · Public platform spec exists — adapter required
- **R2:** R2 · Console build / enterprise review required
- **R3:** R3 · No public self-serve release path found

## Vendor notes

### Anthropic — Claude (R1)

Claude Directory lists reviewed plugin bundles and MCP connectors. A paid Claude plan and an organization account are required. Our local skills/scripts are reusable, but a Claude plugin bundle and, for a connector listing, a hosted remote MCP server are still needed.

Blocker: 尚无 Claude plugin 包与 validate 结果; 无付费 Claude 组织账号或提交权限; 无远程 MCP 托管域名与 OAuth
Next: 打 .claude-plugin/plugin.json + skills + 可选 MCP；用 claude plugin validate 验证；再到 claude.ai/directory/manage 提交。
Sources: [Publish to the directory — Claude Docs](https://claude.com/docs/directory/publish) · [Publish Claude Code plugins](https://code.claude.com/docs/zh-CN/plugins/publish)

### OpenAI — GPT / ChatGPT (R1)

OpenAI accepts Apps SDK apps into the ChatGPT App Directory through a verified OpenAI Platform organization. Our existing local stdio MCP server is not directly a ChatGPT App; a hosted Apps SDK/MCP deployment and review are required.

Blocker: 尚无 remote MCP / Apps SDK app; 无已验证的 OpenAI 组织账号; 未做 ChatGPT 审核与目录提交
Next: 先部署 remote MCP 并做 Apps SDK 壳；用已验证组织账号在 platform.openai.com 提交 App Review。
Sources: [Submitting apps to the ChatGPT App Directory — OpenAI Help Center](https://help.openai.com/en/articles/20001040-submitting-apps-to-the-chatgpt-app-directory) · [Plugins in ChatGPT and Codex — OpenAI Help Center](https://help.openai.com/en/articles/20001256-plugins-in-chatgpt-and-codex)

### Google DeepMind — Gemini (R1)

Gemini CLI extensions can bundle prompts, MCP servers, commands, themes, hooks, sub-agents and skills; public repos with a valid manifest are indexed by the extension gallery. Google's Connected Apps Platform (preview, Oct 2026) connects Gemini app and Search through remote MCP.

Blocker: 尚无 gemini-extension.json / Gemini CLI extension 包; 无 Connected Apps 预览资格与托管 MCP
Next: 先做 Gemini CLI extension：manifest + 现有 SKILL 与 scripts；Connected Apps 走预览申请和远程 MCP 方案。
Sources: [Gemini CLI extensions](https://geminicli.com/docs/extensions) · [Gemini CLI extension gallery](https://geminicli.com/extensions/browse) · [Connected Apps Platform — Android Developers Blog](https://developer.android.com/blog/posts/android-intelligence-system-in-app-agents-ads?auto_signin=false&hl=zh-cn)

### xAI — Grok (R1)

Grok Build has a built-in plugin marketplace where one package can bundle skills, slash commands, agents, hooks, MCP servers and LSPs. Grok also has an OAuth connector catalog. A public self-serve submission path is not clearly documented yet.

Blocker: 尚未确认 Grok Build 第三方自助提交入口; 无 Grok Build plugin bundle
Next: 按官方发布页的 bundle 组成做适配，并查清提交路径；connector 路线另做远程 MCP。
Sources: [Grok Build Plugin Marketplace](https://grok.com/news/grok-plugin-marketplace) · [Grok Connectors](https://docs.grok.com/grok/connectors)

### 阿里巴巴 — 通义千问 Qwen / Qwen Code (R1)

Qwen Code has the closest analogue to our DSH bundle: .qwen-plugin/plugin.json plus commands, skills, agents, hooks and MCP resources, with local/Git/URL marketplaces and a validate command. Alibaba's Qwen Work 'apps' launched on 2026-12-14 with 20+ SaaS partners; no public self-serve submission documentation was found.

Blocker: 尚无 .qwen-plugin 结构与 qwen validate 结果; 千问办公『应用』无公开自助入口
Next: 优先做 Qwen Code plugin 适配并发布到 Git 市场；千问办公走生态合作询问。
Sources: [Qwen Code — 插件与市场](https://qwenlm.github.io/qwen-code-docs/1.x/zh/users/plugins/) · [千问办公『应用』上线 — 雷峰网](https://www.leiphone.com/category/industrynews/EO5vygnC3Ehj3srO.html) · [千问办公应用与生态开放平台 — InfoQ](https://www.infoq.cn/article/ScrTKwjx6j7iA5guWtl6)

### 深度求索 — DeepSeek（DSH） (R0)

This is the only channel with a complete release candidate. AllWays Reconcile Board v6.0.0 is built, locally validated in DSH 0.3.0-rc.5 with five panels (including the offline security review), six tools, an HTTP API, automated tests and build verification, and is ready for the community directory. A public GitHub repository, real icon/Release URLs and the awesome-dsh-plugin PR remain publisher actions.

Blocker: 无公开 GitHub 仓库 / 发布主体账号; 无真实发布 URL 与 Release tarball; 尚未提交 PR，更未上架
Next: 先发布公开仓库与 Release；填 marketplace/awesome-dsh-plugin.yml；向 awesome-dsh-plugin 提 PR，再观察 DSH Market 自动索引。
Sources: [awesome-dsh-plugin 社区目录](https://github.com/awesome-dsh-plugin/awesome-dsh-plugin) · [DSH Market（DSH 内社区插件市场）](https://dshmarket.com/)

### 字节跳动 — 豆包 / Doubao (R1)

Doubao Open Platform supports Agent Skills (SKILL.md packages), MCP/CLI plugins, and a store publishing path reviewed by platform operations. ISV enterprise qualification is required, and the release scope is fixed when the draft is created.

Blocker: 无豆包 ISV 企业资质与开放平台账号; 尚未按豆包 SKILL 规范重打包; 无平台审核/评测
Next: 按豆包 SKILL 规范重打 Agent Skill 包，完成企业认证后通过 Doubao Dev CLI 上传提审；插件/MCP 路线另评。
Sources: [豆包 — 技能接入指南（飞书开放平台）](https://open.feishu.cn/document/doubao-developer-guide/skill-integration-guide) · [豆包 — 从控制台提交插件发布](https://open.feishu.cn/document/doubao-developer-guide/plugin-integration-guide) · [豆包 — 技能开发规范](https://open.feishu.cn/document/doubao-developer-guide/skill-development-specification) · [豆包 — ISV 企业资质认证](https://open.larkenterprise.com/document/doubao-developer-guide/enterprise-qualification-certification)

### 月之暗面 — Kimi (R2)

Kimi's Hosted Agents (Beta) platform documents skills, MCP, plugins and tools. Its plugin page shows a catalog of official plugins and describes custom plugin management; no public self-serve third-party storefront was found.

Blocker: 无公开自助上架入口证据; 托管智能体平台账号与权限; 未做 Kimi skills / MCP 适配
Next: 先查托管智能体控制台的私有/团队发布能力；按 skills + MCP 适配一份可运行候选，再向平台申请公开目录。
Sources: [Kimi — 托管智能体：插件](https://platform.kimi.com/docs/hosted-agents/plugins) · [Kimi — Hosted Agents 文档总览](https://platform.kimi.com/docs/hosted-agents/overview)

### 智谱 AI — GLM / 智谱清言 (R2)

Zhipu's Qingyan agent center is populated by user-created agents: choose 'public' when creating an agent to submit it, with popularity-based ranking. We found no code-package plugin marketplace; this needs a console-built agent rather than our DSH bundle.

Blocker: 无第三方新应用的上架入口; 无智谱清言账号/认证; 配置型智能体尚未构建
Next: 在智谱清言创建 AllWays 智能体，把对账规则/行业说明/样例数据做成知识与工作流，再提交公开。
Sources: [智谱清言 — 如何加入智能体中心](https://zhipu-ai.feishu.cn/wiki/NB9YwCtFuixF0LkGoWGc0IRmns6) · [智谱清言 — 创作智能体标准流程](https://zhipu-ai.feishu.cn/wiki/FWA1w5YIOilJnJkKWrQcEt91n9e)

### 腾讯 — 混元 / 元宝 (R2)

Tencent's Yuanbao open platform launched on 2026-10-30 for brand and enterprise skill integrations, with enterprise verification, ZIP upload, validation, testing and listing review. Tencent Cloud ADP also has an Agent marketplace controlled by administrators for A2A/Dify agents.

Blocker: 无企业账号/资质; 未按元宝 Skill 规范打包或提交评测; ADP 的可见性需要管理员发布
Next: 先以企业身份向元宝开放平台申请技能接入，按规范打包；另外评估把对账服务部署为 A2A Agent 发布到 ADP 市场。
Sources: [腾讯云 ADP — Agent 市场](https://www.tencentcloud.com/zh/document/product/1310/83984) · [腾讯元宝开放平台上线 — 今日头条](https://www.toutiao.com/article/7702328321152926262/) · [腾讯元宝开放平台上线 — EET-China](https://www.eet-china.com/mp/a535638.html)

### 百度 — 文心 / ERNIE (R2)

Baidu offers the Wenxin agent platform and Qianfan AppBuilder app square (now 'template cases'), both configured inside the platform with multi-channel distribution, including a one-click route to Xiaomi's app store. No DSH-bundle plugin marketplace was found.

Blocker: 无平台内智能体/应用已构建; 无百度账号与渠道配置; 无公开代码包插件市场可投递
Next: 在文心智能体平台创建 AllWays Agent；或创建千帆 AppBuilder 应用并发布到模板案例/应用广场。
Sources: [百度 AI — 发布配置](https://ai.baidu.com/ai-doc/AppBuilder/Zm0kk6zyd) · [百度千帆 — 模板案例](https://cloud.baidu.cn/doc/qianfan/s/Qmh4stqwg?tab=guide) · [文心智能体平台 — AI 混剪权益说明（含上架）](https://agents.baidu.com/docs/develop/agent/equity/AI_Collage/)

### 华为 — 盘古 / Pangu (R2)

Huawei's Xiaoyi open platform lets developers build, test and submit agents for review, with basic info, privacy and content compliance. It supports Pangu/DeepSeek models for agents. We found no public marketplace for uploading a third-party code bundle.

Blocker: 无华为开发者账号/上架资质; 无配置好的小艺智能体; 无公开的代码包投递市场
Next: 以企业/开发者身份加入小艺开放平台，先做平台内 AllWays 智能体；插件化路径需向平台确认。
Sources: [小艺开放平台 — 上架](https://developer.huawei.com/consumer/cn/doc/doccenter-celia/publish-0000002763023667) · [华为 — 智能体场景开发案例（最佳实践）](https://developer.huawei.com/consumer/cn/doc/doccenter-advanced-features/bpta-agent)

### Meta — Llama / Muse (R1)

Meta Muse accepts connector submissions at platform.muse.ai; Meta reviews functionality, security, legal compliance and runs end-to-end testing. A remote MCP/API endpoint, OAuth or API key, and a test account are required. No comparable first-party consumer marketplace was found for Llama itself.

Blocker: 无 remote MCP/API 托管; 无 Meta Muse 提交账号/测试账号; 未做 connector 安全与隐私资料
Next: 先把 MCP 服务部署到 HTTPS 并配 OAuth，再去 platform.muse.ai 提交 connector；先按官方 connector guidelines 自查。
Sources: [Meta Muse Connector Platform](https://platform.muse.ai/) · [Meta Muse connector guidelines](https://platform.muse.ai/docs)

### Mistral AI — Mistral / Le Chat (R3)

Mistral's Le Chat/Work offers connectors and Custom MCP Connectors. It acts as an MCP client with a curated catalogue and user-configured custom MCP; no public self-serve third-party storefront submission was found.

Blocker: 未发现公开自助上架入口或审核规则; 无 remote MCP 托管与 OAuth; 无 Mistral 合作伙伴关系
Next: 先确保 remote MCP 可被 Le Chat 的 Custom MCP 添加；随后向 Mistral 合作渠道询问 curated directory 收录。
Sources: [Mistral — Le Chat connectors](https://docs.mistral.ai/le-chat/knowledge-integrations/connectors) · [Mistral — Custom MCP Connectors](https://docs.mistral.ai/le-chat/knowledge-integrations/connectors/mcp-connectors) · [awesome-mistral-connectors（社区整理）](https://github.com/rdmgator12/awesome-mistral-connectors)

### NVIDIA — Nemotron (R3)

NVIDIA's build.nvidia.com hosts Blueprints and NIM APIs, and NGC hosts container/Helm blueprint catalogs. Nemotron is a model family. These are developer blueprints/model catalogs, not a consumer plugin marketplace; AllWays currently has no container or NVIDIA-stack build.

Blocker: 没有 GPU/容器形态的 AllWays 产品; 无 NVIDIA 开发者/合作伙伴账号; 不是可直接上架的插件市场
Next: 如要进入 NVIDIA 渠道，先把对账逻辑做成无 GPU 依赖的容器服务，再评估 Blueprint 包；短期不把此渠道列为发行目标。
Sources: [NVIDIA Blueprints](https://build.nvidia.com/blueprints) · [NVIDIA NGC — AI-Q Blueprint](https://catalog.ngc.nvidia.com/orgs/nvidia/blueprint/helm-charts/aiq2-web)

### Amazon — Nova (R1)

AWS Marketplace has a commercial AI agents and tools category (container-based), submitted from the Seller console and reviewed for policy compliance. Amazon Nova is a Bedrock model family, not a standalone app store. Our DSH plugin would first need to become a deployable containerized agent or tool.

Blocker: 无 AWS Seller 账号/商业 listing; 没有容器化 Agent 产品; 未做 AWS 政策与定价审核
Next: 先把对账工具做成容器化 Agent 并完成 AWS Marketplace AI agent/tool listing 清单，再提交 Seller 审核。
Sources: [AWS Marketplace User Guide — AI agents and tools](https://docs.aws.amazon.com/pdfs/marketplace/latest/userguide/aws-marketplace-ug.pdf) · [AWS — Agentic AI solutions](https://aws.amazon.com/ai/agentic-ai/)

All Chinese detail, requirements, and per-vendor editions are in `VENDOR_RELEASE_MATRIX.md` and `editions/`.
