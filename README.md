# AllWays Reconcile Board

**DeepSeek Harness 原生 Bundle · v6.0.0 · 四账 × 四层 × 六相符 × 上下文账本 × 工作台 × 公开插件目录 × 网络安全体检**

> 一屏把「账、实、凭据、上下文」放进同一条可追溯的证据链。

[English README](README.en.md) · [架构与 API](docs/ARCHITECTURE.md) · [验证记录](docs/VERIFICATION.md) · [上架材料](marketplace/SUBMISSION_GUIDE.md) · [全厂商发行档案](marketplace/vendors/VENDOR_RELEASE_MATRIX.md)

![AllWays Reconcile Board 概览](docs/screenshots/board-overview.png)

## 30 秒看懂

| 面板 | 你得到什么 | 本地实现 |
|---|---|---|
| **01 Reconcile** | 一键六维核对；可选深校验、基线漂移、链式 SHA-256 审计；逐项 PASS / WARN / FAIL | `lib/reconcile.js` → `skills/six-way-reconcile-dashboard/scripts/*.py` |
| **02 Context** | 当前会话实时 token 压力、工作区上下文构成、带出处的分层账本 | DSH `tokenMeter` + `lib/context.js` + `modules/ctx_ledger.py` |
| **03 Workbench** | 被限定在当前会话工作区内的文件树、文本编辑器、保存/回滚与只读 Git 状态 | `lib/workspace.js` |
| **04 Market** | 检索 dsh-plugin-catalog 的 9,000+ 公开插件；只读浏览、不代装 | `lib/market.js` → unpkg / jsDelivr |
| **05 Security** | 离线安全体检：13 项带权重控制、脱敏的凭据/个人信息发现、0–100 分与 16 条网络与数据韧性建议；可导出报告 | `lib/security.js` |

一个原生界面同时向模型开放 **6 个工具**（`allways_status`、`allways_reconcile`、`allways_context_ledger`、`allways_security_review`、`allways_market_info`、`allways_market_search`），人类看到什么，模型就能读到什么。

> **与上游的关系**：v6 把 Billion Context（分层上下文账本）、dsh-context（上下文透视）、Better Sidebar（工作台）、DSH Market（公开目录）这四类 DSH 插件能力，按同一宿主、同一数据面、同一 UI 语言**原生融合**进 AllWays Reconcile Board；v6.0.0 再加一套自研离线网络安全体检。上游四个插件保持原样安装，本插件不修改它们的文件、不把它们嵌成 iframe，也不声称是任何一个上游项目的官方续作。旧版留下的独立 Python 能力模块与 CLI 仍随包保留；具体边界见下文。

## v6.0.0 的新增

- **DSH 原生 Bundle**：`package.json` + `cordis.patch.yml` + `index.js` + `client.js`，在对话顶部注册 `AllWays Board` 会话视图，支持 DSH 主题 token 与中/英双语。
- **五合一界面**：Reconcile / Context / Workbench / Market / Security 五个面板共享一个宿主、一次状态拉取和同一套会话工作区。
- **模型工具**：六个带 JSON Schema 的 `allways_*` 工具，由 `ctx.tools.register` 注册，复用与界面完全相同的 HTTP 后端。
- **真实 API**：`/allways/api/*` 由 DSH `webServer` 托管，继承 DSH 的登录保护（`auth: required`）。浏览器不改 DSH 配置、不绕过认证。
- **Context 可操作**：读取 DSH `tokenMeter` 的真实会话压力；浏览当前会话 cwd 的上下文构成；对选中的文件按预算生成可追溯抽取式账本。
- **Workbench 安全边界**：路径限死在当前会话 cwd；拒绝符号链接逃逸；读上限 512 KiB、写上限 2 MiB；只对文本文件开放编辑；Git 状态只读。
- **Market 直连公开目录**：`dsh-plugin-catalog` 的 `index.json` 经 unpkg 优先、jsDelivr 回退拉取，结果缓存 10 分钟，支持中文/英文搜索，界面一次显示最多 24 条（模型工具上限 12 条）。它只读浏览；**安装/升级仍由 DSH 插件市场 / Better Sidebar 负责**。
- **Security 安全体检**：新增 `lib/security.js`，13 项带权重控制覆盖访问边界、数据隐私、审计证据、网络出口、供应链与治理；模式命中只显示脱敏预览；给出 0–100 分与 16 条中英双语可执行建议；用户主动导出才写入工作区报告。
- **可验证的交付**：Node 测试、Python 回归、真实 DSH 0.3.0-rc.5 加载、五面板浏览器走查、CN / Global 两套上架包与校验和。

## 安装、启用、打开

**环境要求**：DeepSeek Harness `>=0.3.0-rc.1 <0.4.0`（已在 `0.3.0-rc.5` / macOS 实测）；Node 20+；用到 Reconcile / Context 账本时需系统自带或 PATH 中可用的 Python 3（标准库即可）。Windows 未实测。

1. 在 DSH 的 **Plugins → 安装本地插件** 中选中本目录；或让 DSH 的插件管理器以本地目录安装（`plugin_manager.install_bundle` 的 `target` 指向解压后的 `allways-reconcile-board/` 绝对路径）。
2. 安装完成、宿主重载插件后，在任一对话的顶部标签栏中打开 **更多会话视图（`…`）→ AllWays Board**；打开过一次后它会成为对话标签页。也可以直接用地址 `http://<host>/allways/api/state?sessionId=<当前会话>` 自查（需要已登录 DSH 的浏览器 Cookie）。
3. 无需填写 API Key、无需额外配置。四个上游插件如仍启用，与 AllWays 和平共存；本插件不会关闭它们。

> 首次打开的对话必须有 `cwd`（会话工作目录）。Reconcile 只读该目录内的证据快照；Workbench 只允许读写该目录内的文本文件；Context 只扫描该目录。没有 `cwd` 时会在界面中明确提示。

## 五个面板

### 01 · Reconcile — 把六相符变成当下的证据

- 调用包内的 `six_check.py`（`execFile` 固定 argv，`shell: false`），支持 `auto | universal | music | ecommerce | finance | saas | logistics | healthcare | content | manufacturing | education | government` 共 11 个行业档位。
- 选项：深度 SHA-256 校验（`deep`）、基线比对（`compareBaseline`）、保存基线（`saveBaseline`）、追加审计（`audit`）、报告语言 `zh|en`。
- 运行后读取 `_six_check_summary.json` 并呈现 6 行实测表、PASS/WARN/FAIL 计数、行业状态、差异说明和产物（summary / baseline / audit / report）。
- **证据不足只给 WARN，不伪造 PASS**。`audit` 开启时每次运行向 `六相符_审计日志.jsonl` 追加一条链式 SHA-256 事件，并由 `verify_audit.py` 独立离线验证。
- v4.2 的 `--save-baseline` / `--compare-baseline` 漂移对比、`--deep`、`--strict` 完整保留。

### 02 · Context — 给上下文做一本可追溯的账

![Context ledger 已生成](docs/screenshots/context-ledger.png)

- **Live pressure**：从 DSH `tokenMeter` 读取当前会话的 `pressureTokens / contextWindow / totalTokens / surfaceTokens / surfaceDeltaTokens / nodes`；读不到时降级为“无上下文数据”，不会阻塞其他面板。
- **Workspace composition**：扫描当前会话 cwd，按 `rules / references / scripts / data / assets / docs / other` 分类统计文件数、字节数、字符数与确定性 `est_tokens`；显示占比和占用最大的文件。
- **Layered extractive ledger**：从上方候选文件勾选材料（或由工具指定 `paths`），预算 400–40,000（默认 4,000），调用随包的 `modules/ctx_ledger.py`，产出 L3 摘要 / L1 事实 / L2 叙述、来源与行号、丢弃统计。**不调用模型、不改写原文、不编造事实**。
- 估算采用确定性规则（CJK 每字符 1 token，拉丁/ASCII 约每 4 字符 1 token），不等同于任一模型 tokenizer。

### 03 · Workbench — 工作区里的轻量编辑器

![Workbench](docs/screenshots/workbench.png)

- 以会话 cwd 为根的目录树 + 面包屑 + 过滤；只列当前目录，文本文件可打开；二进制文件明确拒编辑。
- 支持读取（≤512 KiB）、编辑、⌘/Ctrl+S 保存、回滚、重新载入；写文件上限 2 MiB；保存前提示冲突/脏状态。
- 所有路径经过 `realpath` 边界校验；`..`、绝对路径、符号链接逃逸和指向目录外的路径一律拒绝。不会跳出会话工作区。
- 只读的 Git 快照（分支、脏文件数）只是旁路提示；不提供终端、不执行用户命令、不提交或改写 Git。
- v4.2 的离线 `modules/workbench.py` 仍作为无 DSH 环境的单文件备用工作台保留。

### 04 · Market — 公开插件目录的只读望远镜

![Market](docs/screenshots/market.png)

- 数据源：`dsh-plugin-catalog` 的 `index.json`（npm 包，index format 1），优先 `https://unpkg.com/dsh-plugin-catalog/index.json`，失败后回退 `https://cdn.jsdelivr.net/npm/dsh-plugin-catalog/index.json`。
- 读取后按 name / description / category / keywords 搜索；按默认热度（星标/下载等）排序；每条显示标题、分类、版本、简介、链接与已安装基线。界面一次显示最多 24 条。
- **只读浏览，不执行安装**。安装、升/降级和卸载请用 DSH Market / Better Sidebar 或 DSH 自带插件管理器。搜索需要联网；两个源都不可用时会显示可重试的错误提示，不编造结果。
- 页面上的“已安装基线”来自本地安装的上游包版本；搜索结果来自即时公开目录，两者可能不同版本。

### 05 · Security — 数据之外，再看安全证据

![Security review](docs/screenshots/security-review.png)

- **离线只读体检**：扫描当前会话工作区文本，检测高置信度凭据（API Key、私钥、云密钥、访问令牌等）与个人信息模式；命中只展示文件、行号与打码预览，不回显原值。
- **13 项带权重控制**：访问边界（AC-01–03）、数据隐私（DA-01–03）、审计证据（EV-01–02）、网络出口（NV-01–02）、供应链（SC-01）与治理响应（GV-01、DQ-01）；自动读取当前六相符摘要、审计链与基线状态。
- **可执行建议**：16 条 P0–P2 建议，覆盖数据分类、密钥轮换、回环端口、TLS、最小权限、哈希链审计、3-2-1 备份、SBOM/CVE、事件响应、供应商数据转移等，每条带中英双语落实步骤。
- **评分不是认证**：PASS 满分、WARN 半分、FAIL 零分；结果明确说明它不是渗透测试、漏洞扫描、等保测评或合规认证，也不构成法律意见。
- **硬上限**：2,000 个文件、1 MB/文件、32 MB 总量、最多 60 条发现（每个规则/文件 8 条）；超出会截断并提示。文件永不执行，不调用 LLM，不外发数据。
- **报告**：点击“导出报告”或调用 `POST /allways/api/security/export`，在工作区写出 `网络安全体检报告.md` 或 `Security_Review_Report.md`。`review` 只读；只有导出会写文件。

## 模型工具

| 工具 | 作用 | 参数要点 |
|---|---|---|
| `allways_status` | 读当前工作区的最新六相符摘要与产物状态 | 无 |
| `allways_reconcile` | 运行六相符核对，返回最新摘要与失败行 | `industry?`, `deep?`, `compareBaseline?`, `saveBaseline?`, `audit?`, `locale?` |
| `allways_context_ledger` | 为当前工作区材料生成预算内分层上下文账本 | `paths?: string[]`, `budget?: 400..40000`, `locale?` |
| `allways_security_review` | 对当前工作区做离线网络安全体检 | `locale?: zh|en`, `exportReport?: boolean` |
| `allways_market_info` | 返回本插件能力矩阵与已安装上游版本 | 无 |
| `allways_market_search` | 搜索公开 DSH 插件目录（只读） | `query?`, `limit?: 1..12` |

写入类工具（`allways_reconcile` 保存基线/写审计、`allways_context_ledger` 生成本地临时账本）会在说明中标注副作用；`allways_reconcile` 默认 `audit: false`，只有显式要求或界面勾选时才追加审计。

## HTTP API（宿主同源，需 DSH 登录）

| 方法 | 路径 | 说明 |
|---|---|---|
| GET | `/allways/api/state?sessionId=…` | 产品、会话工作区、上下文压力、摘要、产物、行业与能力状态 |
| GET | `/allways/api/context/composition?sessionId=…&budget=…` | 当前会话工作区上下文构成 |
| POST | `/allways/api/context/ledger` | `{sessionId, paths[], budget, locale}` → 分层账本 |
| POST | `/allways/api/reconcile/run` | `{sessionId, industry, deep, compareBaseline, saveBaseline, audit, locale}` → 运行并返回摘要 |
| POST | `/allways/api/reconcile/verify-audit` | 校验当前工作区审计链 |
| POST | `/allways/api/workspace/list` | `{sessionId, path}` → 目录条目 |
| POST | `/allways/api/workspace/read` | `{sessionId, path}` → 文本/二进制描述 |
| POST | `/allways/api/workspace/write` | `{sessionId, path, content}` → 原子写入并回报大小/时间 |
| POST | `/allways/api/security/review` | `{sessionId, locale}` → 安全体检结果（只读，不写文件） |
| POST | `/allways/api/security/export` | `{sessionId, locale}` → 安全体检并写出报告 |
| POST | `/allways/api/market/search` | `{sessionId, query, limit}` → 公开目录结果 |

实现位于 `lib/server.js` 与 `index.js`，路由通过 `ctx.webServer.register({kind: 'prefix', path: '/allways/api', auth: 'required', handler})` 注册。所有 JSON 请求体须为 `application/json`，接口有输入长度/路径/预算校验。

## 安全、隐私与边界

- **安装边界**：本包不包含凭据、令牌、密钥或用户数据；不会改 DSH profile 配置；不会自动安装/升级上游插件。
- **网络**：日常对账、Context 扫描、账本、工作台全部本地完成。唯一对外请求是你在 Market 发起搜索时，向 unpkg/jsDelivr 获取公开 `dsh-plugin-catalog` 索引；不发送会话内容、文件路径或查询以外的信息。无遥测。
- **文件边界**：只读取当前对话的 cwd；Workspace 写操作在 realpath 解析后必须仍位于 cwd 内。`ctx_ledger.py`/`six_check.py` 的 Python 子进程固定 argv、无 shell；结果只写入 cwd 中声明的文件名（或系统临时目录中的账本输出）。
- **模型边界**：Context 扫描与上下文账本不会调用 LLM；六相符是确定性检查；不把平台尚未开放的“自动事件同步”说成已有。
- **安全体检边界**：`lib/security.js` 离线、确定性；模式匹配不能证明“没有秘密”，不受限文件会标为截断；报告可能包含敏感文件路径与打码预览，转发前请人工复核。
- **诚实边界**：行业档位里只有音乐（`music`）有真实数据验证；其余 9 个为配置就绪（`configured`），行业状态在摘要和 UI 中都如实标注。Context 与 Ledger 的 token 数为估算；抽取式账本不是语义摘要。
- **上游边界**：四个上游插件的代码、名称与商标归各自作者；本插件是独立实现。它们被卸载/禁用不影响本插件，但“已安装版本”会显示为未检测到。

完整说明见 [PRIVACY.md](PRIVACY.md)、[SECURITY.md](SECURITY.md) 与 [威胁模型](docs/THREAT_MODEL.md)。

## 快速 CLI（可选的后台/CI 用法）

```bash
# 六相符核对 + 保存基线 / 漂移比对
python3 skills/six-way-reconcile-dashboard/scripts/six_check.py <workspace> --industry auto --save-baseline
python3 skills/six-way-reconcile-dashboard/scripts/six_check.py <workspace> --compare-baseline --deep
python3 skills/six-way-reconcile-dashboard/scripts/render_dashboard.py <workspace> --locale zh
python3 skills/six-way-reconcile-dashboard/scripts/verify_audit.py <workspace>

# 旧版单文件工具（可选）
python3 modules/ctx_ledger.py docs/ README.md --budget 4000 --out 上下文账本
python3 modules/workbench.py . --out 工作台侧栏.html --locale zh
```

Python 3 标准库即可，零第三方依赖。v4.2 的 `tests/test_plugin.py` 已换成 v6 版本：`npm test` 同时跑 Node 静态/API 测试与 Python 引擎测试。

## 目录结构

```
allways-reconcile-board/
├─ package.json / cordis.patch.yml / index.js
├─ client.js                      # 五面板原生 React UI + 主题/响应式 CSS
├─ lib/                           # workspace / reconcile / context / market / tools / server
├─ locale/{zh,en}.json            # 插件元数据与详情
├─ profiles/industries.json       # 11 个行业档位
├─ skills/six-way-reconcile-dashboard/   # six_check / dashboard / audit / skill
├─ modules/                       # v4 独立 Python 能力模块（ctx_ledger、ctx_inspect…）
├─ mcp/server.py                  # 可选只读 MCP stdio 服务（历史兼容）
├─ docs/{ARCHITECTURE,VERIFICATION}.md + screenshots/
├─ marketplace/                   # CN / Global listing、审核材料、提交指南
├─ marketplace/vendors/           # 16 家厂商发行矩阵、逐厂商档案、JSON / CSV
├─ tests/                         # v6 Node + Python 测试
├─ tools/build_editions.py        # 可复现 CN / Global 双版本构建
├─ tools/build_vendor_editions.py # 全厂商发行矩阵生成与校验
├─ README.md / README.en.md
└─ LICENSE / PRIVACY.md / SECURITY.md / CHANGELOG.md / RELEASE.json
```

## 构建双版本（上架包）

```bash
python3 tools/build_editions.py
python3 tools/build_editions.py --check
```

输出 `dist/AllWays_Reconcile_Board_v6.0.0_cn.zip`、
`dist/AllWays_Reconcile_Board_v6.0.0_global.zip` 及 SHA-256 校验和。
两个 zip 都是自包含的原生 DSH Bundle；海外版用英文 README 作首屏（中文保留为
`README.zh.md`），代码完全相同。构建只在本地执行，不是提交或发布。

## 全厂商应用市场（16 家）

完整总表与逐厂商官方入口、要求、缺口：[marketplace/vendors/VENDOR_RELEASE_MATRIX.md](marketplace/vendors/VENDOR_RELEASE_MATRIX.md)（另有 [英文概览](marketplace/vendors/VENDOR_RELEASE_MATRIX.en.md)、[JSON](marketplace/vendors/vendor-release-matrix.json)、[CSV](marketplace/vendors/vendor-release-matrix.csv) 和 16 份 `editions/*.md`）。

用户点名的厂商已全部纳入；`OpenAI（GPT）` 与 `ChatGPT` 是同一发行主体，去重后 16 家。分级结果：**R0 本地发行候选 1 家（DeepSeek Harness）**、**R1 有公开规范需适配 8 家**、**R2 需平台内构建 / 企业审核 5 家**、**R3 未发现公开自助入口 2 家**。

这张矩阵记录的是发行前置与真实差距：**没有一条记录代表已经提交、通过审核或已上架**。目前只有 DSH 渠道有本地构建并验过的 v6.0.0 CN / Global ZIP（尚未提交社区目录）；其他厂商没有已完成的可提交发行包，不能把 DSH ZIP 改个名当作它们的发行版。

## 验证与版本

- `npm test`：见 [docs/VERIFICATION.md](docs/VERIFICATION.md) 的最近一次运行记录。
- 已在 DSH 0.3.0-rc.5 上真实加载（`include:allways-reconcile-board` 活跃），并通过带认证的 HTTP 冒烟、五面板浏览器走查（2026-12-25）。
- 当前 v6.0.0；历史见 [CHANGELOG.md](CHANGELOG.md)。旧版 CLI 的工具契约仍见 `skills/six-way-reconcile-dashboard/references/tool-contract.md`。

**许可**：MIT（见 [LICENSE](LICENSE)）。作者：A你很陋室铭·私迎。
