---
name: six-way-reconcile-dashboard
description: Use when the user needs cross-industry reconciliation of local data, audit of persisted asset/manifest snapshots, baseline drift comparison, or a "AllWays Reconcile Board" / "Real-Time Clear, Real-Time Settle, Real-Time Six-Way Reconcile" dashboard — for music, e-commerce, finance, SaaS, logistics, healthcare, manufacturing, education, government or any of the 360 lines. Typical Chinese prompts: 「跑一下六相符核对」「按电商/金融/物流口径做对账」「保存基线，对比上次差异」「生成实时六相符看板」「核对一下资产和清单有没有对上」「验证审计日志有没有被篡改」「做一份跨行业清分结算看板」「把长会话压到预算内并保留出处」「看看上下文被什么占满了」「生成离线侧栏工作台」「搜一下上下文压缩能力」. Typical English prompts: "run a six-way reconciliation", "save a baseline and compare drift", "reconcile with industry ecommerce", "generate the English reconcile board", "verify the audit chain", "compress these notes within a token budget", "inspect what the context is made of", "build the offline sidebar workbench", "search bundled capabilities".
---

# AllWays Reconcile Board — Cross-Industry Six-Way Reconciliation Skill (v6.0.0)

Follow the financial control model of **four ledgers** (Entitlement / Entity /
Asset / Compliance) × **four layers** (Real-Time Clear → Reconcile → Real-Time
Settle → Evidence). The six dimensions are industry-agnostic; industry profiles
only supply naming, entity keys, asset types and compliance cues. **Music is the
first verified category, never a prerequisite.**

This skill is local-only: no external connector, no CLI installer, no credentials,
no network calls, and no access to chat history or model memory. If the user
mentions "authorization", "API not connected", or "auto-sync", stop retrying and
state the platform-side boundary honestly. Never fabricate a PASS or a sync claim.

## Steps

1. **Resolve the workspace and industry**: default to the current workspace and
   `--industry auto` (auto-detects `music` for music/audio snapshots, otherwise
   `universal`). Supported explicit keys live in `profiles/industries.json`
   (`music`, `ecommerce`, `finance`, `saas`, `logistics`, `healthcare`, `content`,
   `manufacturing`, `education`, `government`, or `universal`).
2. **Capture live status (optional, recommended)**: if a live account/connection
   query is available, write `_realtime_state.json` with `checked_at`, `status`
   (`ok`, `credentialAvailable`) and `account` (`nickname`, `availablePoints`).
   Do not invent values; absence produces a WARN.
3. **Run the six-way check**:
   ```bash
   python3 scripts/six_check.py <workspace> [--industry auto|universal|<key>] [--deep] [--strict] [--locale zh|en] [--format md|csv|json] [--save-baseline] [--compare-baseline]
   ```
   Auto-discovers entity index (`*_index.json`), sync report/verification CSVs,
   inventory, asset manifest, portal entries, ownership document and sync dir.
   Outputs `六相符_逐项核对.csv`, `六相符_同步看板.md`, `_six_check_summary.json`,
   and appends one chained SHA-256 event to `六相符_审计日志.jsonl`.
   Use `--deep` for SHA-256 verification, `--strict` as a CI gate.
4. **Baseline drift (optional)**: `--save-baseline` writes
   `_six_check_baseline.json`; a later `--compare-baseline` run reports
   `new_fail`, `new_warn`, `resolved` and `drift_count` in JSON, the Markdown
   result table and stdout. A missing baseline degrades to a note, never a FAIL.
5. **Render the dashboard**:
   ```bash
   python3 scripts/render_dashboard.py <workspace> [--locale zh|en|bilingual]
   ```
   Outputs self-contained `六相符_看板.html` with an industry badge.
6. **Verify the audit chain**: `python3 scripts/verify_audit.py <workspace>`
   (exit 0 intact, exit 1 tampered).
7. **One-command CI gate**: `python3 scripts/run_checks.py <workspace>`.
8. **MCP surface (Global edition only)**: when the workspace client exposes the
   `reconcile` MCP server (`mcp/server.py`), the same operations are available as
   tools `six_way_reconcile`, `render_dashboard`, `verify_audit_chain` and
   `list_industry_profiles`. Skill invocation stays the default in the base and
   Domestic editions, where no MCP connector is declared.
10. **Capability modules (`modules/`, v4 suite)** — use when the user asks beyond
    reconciliation itself:
    - `python3 modules/ctx_ledger.py <inputs...> [--budget 100000] [--locale zh|en] [--out 上下文账本]`
      — extractive layered compression inside the budget, `[source:line]`
      provenance; never a semantic rewrite, never edits sources;
    - `python3 modules/ctx_inspect.py <workspace> [--budget N] [--save-snapshot] [--compare] [--json FILE]`
      — context composition by category, top files, verdict, audit actors, evolution;
    - `python3 modules/workbench.py <workspace> [--out 工作台侧栏.html] [--locale zh|en]`
      — offline single-file sidebar workbench (files, reconcile, audit, read-only
      Git, third-party tabs from `sidebar.tabs.json`); no shell or terminal;
    - `python3 modules/catalog.py list|search|info|check|export --edition cn|global`
      — browse and verify bundled capabilities, export listing excerpts.
    These are independent Python implementations mapped to capability classes of
    DSH ecosystem plugins (`parityOf` in `modules/catalog/catalog.json`); state
    the no-affiliation rule if the user asks, and never claim to run DSH plugins.
11. **Report**: PASS/WARN/FAIL counts, elapsed time, active industry and its
   status (`verified` / `configured` / `framework`), every variance, any drift
   versus the baseline, and the explicit boundary: local second-level
   verification and drift detection are supported; event-driven automatic
   persistence of new objects requires platform P0 event stream, inventory and
   entitlement-ledger APIs. Entries without an entity key require a share link
   or primary key.

## Discovery Rules (generic, not audio-specific)

Missing snapshots produce WARN instead of crashing: `_realtime_state.json`,
`*_index.json`, `*_sync_report.csv` / `*同步报表*.csv`, `*_sync_verify.csv` /
`*校验*.csv`, `*总清单*.csv`, `*落盘总索引*.csv`, `*资产落盘总清单*.csv` /
`*资产清单*.csv`, `*逐屏录入*.csv`, `*权属定稿*.md` / `*合规定稿*.md`, `*_sync/`.

## Constraints

- Never fabricate data, statuses, or platform capabilities.
- Never label a `configured` industry profile as `verified`; only music has live
  verified evidence so far.
- Keep A / B / B3 / C / D scope layers separate; never double-count.
- Light mode checks size and magic headers (wav, mp3, png, jpg, pdf, zip, xlsx,
  docx, pptx, mp4, m4a, flac, ogg; unknown formats are size-checked only);
  `--deep` opts into SHA-256.
- Only write declared dashboard/audit/baseline outputs and the outputs named on
  the command line (`--out`, `--json`, snapshot, workbench HTML); never modify
  source files.
- Capability modules are extractive / deterministic / local: no LLM calls, no
  network, no downloads; the workbench never executes commands; `catalog.py`
  lists bundled capabilities only.
- The MCP server, when present, is read-only on source data, requires no
  authorization, and spawns only the bundled scripts with a fixed argv list.
- See `references/tool-contract.md` for side effects, MCP annotations, retry
  semantics and exit codes.
- See `../../references/财务逻辑与接口建议.md` and `../../references/360行业适配指南.md`
  (Global edition ships the English equivalents under `references/`).
