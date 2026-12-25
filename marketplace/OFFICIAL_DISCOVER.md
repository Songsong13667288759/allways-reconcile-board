# DeepSeek Harness 官方 Discover 索引上线测试

**核对日期：2026-12-25。** 以下依据官方文档
<https://deepseek-harness.github.io/deepseek-harness/en/guide/plugin-market>。
DeepSeek Harness 本身**不自带任何插件索引源**，目前也没有一个“账号登录的官方开发者门户”或接受外部 PR 的官方中心市场。官方给出的发布方式是：作者发布一个 **format 1 的 JSON 插件索引**，用户在官方 **Custom plugin indexes → Discover** 中添加索引源后浏览、确认并安装。

## 本次已做的官方步骤

- 已通过 `plugin_manager install_bundle` 安装官方实验 bundle
  `@deepseek-ai/dsh-experimental-plugin-market-bundle`（实际包版本 `0.2.1-alpha.4`，bundle 声明版本 `0.3.0-rc.5`）。
- 结果为 `application: "restart-required"`：**需要退出并重新打开 DSH 后才会出现 Discover 标签**。
- 目前没有提交任何 PR，没有上架到任何中心市场，也不能把这一步说成“官方审核通过”。

## 重启 DSH 后

1. 打开 **Plugins**。在 **Experimental plugins** 下确认 **Custom plugin indexes** 已开启。
2. 进入 **Discover** 标签，选择 **Add index source**。
3. 填入我们的索引地址（GitHub Pages 部署完成后）：
   `https://<owner>.github.io/allways-reconcile-board/dsh/index.json`
4. 在卡片的确认框里核对来源：GitHub 仓库 `https://github.com/<owner>/allways-reconcile-board`、commit 为索引中写的 40 位 SHA、路径为仓库根目录。
5. 确认安装 v6.0.0，检查 Plugins 页出现 AllWays Reconcile Board 且启用。

## 重启后实测记录（2026-12-25 18:14–18:17，Asia/Shanghai）

- 用户重启 DSH 后，Plugins 页已出现 `Installed` / `Plugin Market` / `Discover`，并可见
  `Custom plugin indexes` 设置项。
- 为只验证官方索引**格式与 Discover 入口**，用占位 owner `local-preview` 生成了
  本地预览索引（commit `593cee2c312680466bd92f24a318db7ccfde0680`），仅经
  `http://127.0.0.1:5099/dsh/index.json` 回环地址提供。
- 在 Discover → **Add index source** 填入该地址后，出现来源
  “AllWays Reconcile Board · Plugin index”，并显示插件卡：
  **AllWays Reconcile Board · 6.0.0 · A你很陋室铭·私迎 · Dec 25, 2026**，状态
  **Installed**。打开详情可见 Versions / Homepage / Source code / Commit 等字段。
- 证据截图：`docs/screenshots/official-discover-preview.png`。
- **这是 localhost 的本地预览，owner 是占位值、GitHub 仓库尚不存在、没有 HTTPS
  站点；不是真实公开上线。** 真实 owner 确定后必须重新运行
  `configure_public_urls.py` 与 `build_discover_index.py` 并替换此预览索引。

## 生成与验证索引

```bash
# 在真实 GitHub owner 确定后，先填官网/支持/隐私/条款 URL
python3 tools/configure_public_urls.py --github-owner <owner>

# 把当前 commit 做成官方 format 1 索引（site/dsh/index.json + icons/icon.svg）
python3 tools/build_discover_index.py --github-owner <owner>
```

索引只含本地 Git 来源：仓库 `/`，commit 必须是包含 `package.json` 和 DSH
bundle 的真实 40 位 SHA；`engines.dsh` 为 `>=0.3.0-rc.1 <0.4.0`。没有 npm 包，也未向任何 npm registry 发布。索引不能代替安装时的 DSH 兼容性检查和来源确认。

索引规则要点（官方文档）：utf-8、最大 128 MiB、HTTP 2xx 且无重定向；必须
`format: 1`、`plugins[].name` 与 `plugins[].versions[]` 必填；版本有
`version`、`publishTimestamp`（Unix 秒）、`source` 和可选 `engines.dsh`；
相对图标 URL 按索引 URL 解析。任何一条规则违反都会导致整份索引被拒绝。

## 仍未完成的外部门户动作

1. 真实 GitHub 账号 + 公开仓库（用户完成或提供登录授权）。
2. 真实 GitHub Pages HTTPS：官网、`support.html`、`privacy.html`、`terms.html`。
3. GitHub Release v6.0.0 附件（用于社区目录的 tarball）。
4. 社区目录 `awesome-dsh-plugin/awesome-dsh-plugin` 的 PR（需要 GitHub 身份；不是 DeepSeek 官方门户）。

在以上完成前，所有 listing `urls.*` 必须保持 `null`（目前正是如此），不能编造“真实 HTTPS 地址”。
