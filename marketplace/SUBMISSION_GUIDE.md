# AllWays Reconcile Board v6.0.0 — 上架提交指南 / Submission guide

**状态 / Status: 材料已备妥，尚未对外提交 (prepared, not yet submitted).**

本目录是上架材料，不代表已经通过任何审核、已经出现在某个市场，或与任何上游插件存在官方关系。
This directory holds submission materials only. It is not evidence of acceptance, a live listing,
or affiliation with any upstream plugin.

## 1. 上架对象与边界 / What this is ready for

AllWays Reconcile Board 是一个 **DeepSeek Harness 原生 Bundle**（package name
`allways-reconcile-board`，v6.0.0）。最直接的首次上架渠道是 DSH 社区插件目录
[awesome-dsh-plugin](https://github.com/awesome-dsh-plugin/awesome-dsh-plugin)，它同时为
DSH 插件市场和社区网站供数。其他支持 DeepSeek Harness 插件/Bundle 的分发页面可以使用同一份
`listing.global.json` 或 `listing.cn.json`；非 DSH 平台需要各自的移植与审核，不能把本包当作
已经在那些平台可用。

用户点名的 16 家厂商（OpenAI GPT 与 ChatGPT 合并为同一主体）均已整理在
[`marketplace/vendors/VENDOR_RELEASE_MATRIX.md`](vendors/VENDOR_RELEASE_MATRIX.md)：
官方入口、发行形态、平台要求、当前阻塞与最短下一步逐厂商列明。该矩阵是**发行档案**，
不是“已经在各市场上架”的证明；R1/R2/R3 厂商目前没有可提交的厂商专用包。

- **国内版 (CN)**: `listing.cn.json`, 中文首屏文案，`locales: ["zh-CN", "en"]`；适用于接受中文本地化
  listing 的渠道。当前没有提供某个具体国内门户的账号或审核入口，不编造“已上架”。
- **海外版 (Global)**: `listing.global.json`, English-first，`locales: ["en", "zh-CN"]`。
- `listing.json` 是 CN 的标准 listing 镜像；两份分版文件字段一致、版本一致 v6.0.0。
- 两个构建包（见 §4）是**同一个功能版本**的两套交付：
  - CN 版：`README.md` 保持中文首选，`EDITION.json` 标记 `edition=cn`。
  - Global 版：`README.md` 使用英文内容，`EDITION.json` 标记 `edition=global`。
  功能、安全、代码、截图完全相同，安全声明不变。

## 2. 上架前必须由发布主体补全的信息

这些是**发布者身份和真实网络地址**，不能由本包伪造：

1. 公开的 GitHub（或同等）源码仓库 URL，仓库名建议 `allways-reconcile-board`。
2. `marketplace/awesome-dsh-plugin.yml` 里的 `REPLACE_ME` 仓库所有者；改成真实 owner 后，
   再将文件复制到目录仓库的 `data/plugins/<owner>__allways-reconcile-board.yml`。
3. 真实的支持链接、隐私政策 URL、服务条款 URL（如果采用的渠道要求）。可以先把仓库内
   `PRIVACY.md` / `SECURITY.md` 的 GitHub 页面地址填进去，但必须是发布后真实可达的 URL。
4. GitHub Release 的 `.tgz`/`.zip` 附件 URL（若渠道接受/需要 tarball 字段）。
5. 发布主体实名信息、平台账号与必要的权限——本包不包含账号、令牌或凭据。

在未完成上述步骤前，请将 `urls.*` 保持 `null`，不要填写占位地址，也不要提交 PR。

## 3. DSH 社区目录提交步骤 (awesome-dsh-plugin)

截至 2026-12-25 查到的公共目录规则摘要（提交前仍应以仓库当日 CONTRIBUTING 准）：

- 目录条目是仓库 `data/plugins/` 下的单个 YAML 文件，命名应为 `<owner>__<repo>.yml`，
  且须与条目里的仓库 URL 相符。
- 字段样例与推荐值见同级目录的 `marketplace/awesome-dsh-plugin.yml`。
- `icon` 应由 GitHub 托管的**栅格**图片（png/jpg/jpeg/webp），不建议 SVG；本包附带
  `marketplace/icon-512.png`（512×512）供上传到发布仓库的 `main` 分支后引用。
- 可选 `tarball` 应指向 GitHub Release 的压缩包；如果还没 Release，请不要填。
- 提交通常是向 awesome-dsh-plugin 仓库开一个仅新增该 YAML 的 PR；机器人会在合并后生成
  自动索引并同步到网站/市场。**是否被接收、何时生效由维护者决定。**

Agent 本次没有 GitHub 账号授权、没有公开仓库，因此**没有执行 PR 或发布操作**。这是一项需要
发布主体的操作，不是“已完成上架”。

```bash
# 在 https://github.com/awesome-dsh-plugin/awesome-dsh-plugin 的 fork 中：
cp marketplace/awesome-dsh-plugin.yml \
   data/plugins/<YOUR_OWNER>__allways-reconcile-board.yml
# 用真实 owner / GitHub raw 图标 URL / Release tarball URL 替换 REPLACE_ME
# 只提交新增的这个 YAML，然后向主仓库发起 PR。
```

## 4. 构建产物与复核 / Build artifacts and checks

本地一次完整构建（发布前由 `tools/build_editions.py` 重新生成）：

- `dist/AllWays_Reconcile_Board_v6.0.0_cn.zip`
- `dist/AllWays_Reconcile_Board_v6.0.0_global.zip`
- 两个 zip 均为**自包含 DSH Bundle**（解压后用其中的目录安装）；不应在安装时运行外部脚本。
- 构建脚本按固定时间戳写入 zip，输出可复现；校验和见 `CHECKSUMS.sha256` / `dist/SHA256SUMS.txt`。
- 上架前请运行：
  ```bash
  npm test
  python3 tools/build_editions.py
  python3 tools/build_editions.py --check   # 校验 dist/SHA256SUMS.txt
  ```
  并把当次结果与日期写入 `docs/VERIFICATION.md`。

## 5. 审核员会看到的事实（不要过度宣称）

- **功能**: 5 个面板（Reconcile / Context / Workbench / Market / Security）+ 6 个 `allways_*` 工具；
  一个 `AllWays Board` 会话视图。所有事务通过 DSH 同源 `webServer` 的登录保护 (`auth: required`)。
- **真实来源**: Context 的 token 数字来自 DSH `tokenMeter`；剩余预算扫描是确定性估算。
- **权限与安全**: Security 面板是纯本地、离线、只读的确定性体检：13 项带权重控制、6 个安全域、0–100 分、脱敏凭据/个人信息发现与 16 条可操作建议。它不是渗透测试、漏洞扫描或等保/合规认证；报告只在用户明确导出时写入工作区。
- **唯一网络行为**: 用户主动搜索公开目录时，服务端 GET `dsh-plugin-catalog` 的 index
  （unpkg 优先，jsDelivr 回退，10 分钟缓存）。**不发送**用户文件、路径、会话内容或 prompt。
- **零遥测**: 无个人数据收集，无账号，无自有 API key，无 LLM 调用用于扫描/账本。
- **行业诚实**: 11 个档位只有 `music` 有真实数据验证；其余 9 个是 `configured`。
- **不是上游官方版**: Billion Context / DSH Context / Better Sidebar / DSH Market 是独立实现的
  灵感来源；本包不修改或禁用上游插件，也不使用它们的代码作为自有实现。与任何上游无从属关系。
- **平台诚实**: 只在 DSH 0.3.0-rc.5 / macOS 上真实加载过；Windows 未测，Linux 未测。
  不要在其他 AI 平台的插件市场承诺“即装即用”，除非另做了平台移植和审核。

## 6. 截图 / Review material

- `docs/screenshots/board-overview.png` — Reconcile 初始视图（五面板标签）
- `docs/screenshots/reconcile-audit.png` — 真实六相符结果 + 审计链验证
- `docs/screenshots/context-ledger.png` — 上下文构成 + 生成的带引用账本
- `docs/screenshots/workbench.png` — 会话 cwd 内工作台
- `docs/screenshots/market.png` — 已加载的公开目录搜索
- `docs/screenshots/security-review.png` — 离线网络安全体检（评分、控制矩阵、脱敏发现与建议）

截图来自本机 DSH 0.3.0-rc.5 实际运行（无 demo 数据伪造）。`docs/VERIFICATION.md` 记录了
本次验证与测试的真实结果和已知不足。
