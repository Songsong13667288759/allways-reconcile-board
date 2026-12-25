# 全厂商应用市场发行级版本（Vendor release dossiers）

**核对日期：2026-12-25；去重后 16 家（OpenAI GPT 与 ChatGPT 合并），覆盖用户点名的全部厂商。**

先读：[VENDOR_RELEASE_MATRIX.md](VENDOR_RELEASE_MATRIX.md)（中文完整矩阵） ·
[VENDOR_RELEASE_MATRIX.en.md](VENDOR_RELEASE_MATRIX.en.md)（English overview）。

| 等级 | 数量 | 厂商 |
|---|---|---|
| R0 本地发行候选 | 1 | 深度求索 |
| R1 有公开规范，需适配 | 8 | Anthropic、OpenAI、Google DeepMind、xAI、阿里巴巴、字节跳动、Meta、Amazon |
| R2 平台内构建 / 企业审核 | 5 | 月之暗面、智谱 AI、腾讯、百度、华为 |
| R3 未发现公开自助入口 | 2 | Mistral AI、NVIDIA |

## 重要声明

本目录不是“16 家均已发行”的声明。**没有任何家厂商已经提交、审核通过或对外上架。**
唯一有本地可安装 ZIP 的渠道是 DeepSeek Harness 的 v6.0.0 CN / Global 构建（R0，尚未提交社区目录）。
其他渠道均为待适配、待企业认证或未发现公开自助入口；具体缺口与最短下一步逐厂商列在矩阵中。

## 文件

- [VENDOR_RELEASE_MATRIX.md](VENDOR_RELEASE_MATRIX.md) — 总表 + 逐厂商详细信息 + 发行级门槛
- [VENDOR_RELEASE_MATRIX.en.md](VENDOR_RELEASE_MATRIX.en.md) — English overview
- `vendor-release-matrix.json` — 机器可读矩阵
- `vendor-release-matrix.csv` — 表格（UTF-8 BOM，可直接 Excel 打开）
- `editions/<vendor-id>.md` — 16 份逐厂商发行档案

## 生成与校验

```bash
python3 tools/build_vendor_editions.py
python3 -m unittest tests/test_plugin.py
```

> 官方规则会更新。任何提交前先重新打开厂商的官方链接；本矩阵只核对到 2026-12-25。
