# AllWays Reconcile Board

**Native DeepSeek Harness bundle · v6.0.0 · four ledgers × four layers × six-way reconciliation × context ledger × workbench × public plugin index × security review**

> One screen puts the books, the assets, the evidence trail and the conversation context on the same auditable record.

[中文 README](README.md) · [Architecture & API](docs/ARCHITECTURE.md) · [Verification](docs/VERIFICATION.md) · [Marketplace kit](marketplace/SUBMISSION_GUIDE.md) · [All-vendor release dossier](marketplace/vendors/VENDOR_RELEASE_MATRIX.en.md)

![AllWays Reconcile Board overview](docs/screenshots/board-overview.png)

## Five panels, one native surface

| Panel | What it gives you | Local engine |
|---|---|---|
| **01 Reconcile** | Six-way check, optional SHA-256 deep verify, baseline drift, hash-chained audit trail, row-by-row PASS / WARN / FAIL | `lib/reconcile.js` → bundled `six_check.py` |
| **02 Context** | Live session token pressure, workspace composition, source-cited layered extractive ledger inside a token budget | DSH `tokenMeter` + `lib/context.js` + `modules/ctx_ledger.py` |
| **03 Workbench** | Session-cwd-bounded file tree and text editor with save / revert / reload plus a read-only Git status | `lib/workspace.js` |
| **04 Market** | Read-only search over the 9,000+ plugin public `dsh-plugin-catalog` index | `lib/market.js` → unpkg / jsDelivr |
| **05 Security** | Offline security review: 13 weighted controls, masked credential/personal-data findings, a 0–100 score and 16 network-security and data-resilience recommendations; exportable report | `lib/security.js` |

The same host registers **six model tools**: `allways_status`, `allways_reconcile`, `allways_context_ledger`, `allways_security_review`, `allways_market_info`, `allways_market_search`. The human view and the model tools share one backend and one workspace.

> **Relationship to the upstream plugins.** v6 fuses the *capability classes* represented by Billion Context (layered context ledger), dsh-context (context insight), Better Sidebar (workspace workbench) and DSH Market (public plugin index) into one native DSH bundle, then adds a self-built offline security review in v6.0.0. The upstream plugins remain untouched and keep working. This is an independent implementation, not an iframe wrapper and not an official successor; source and brands remain with their authors. The earlier standalone Python capability modules stay bundled as optional CLI tools.

## What is new in 6.0.0

- **Native DSH bundle** (`package.json` + `cordis.patch.yml` + `index.js` + `client.js`) registering an `AllWays Board` conversation view that follows DSH theme tokens and the host locale.
- **One host, one state, five panels**: Reconcile / Context / Workbench / Market / Security share the active session and its working directory.
- **Six agent tools** with JSON Schema, registered through `ctx.tools.register`.
- **Authenticated API**: `/allways/api/*` is mounted on DSH `webServer` with `auth: required`; it inherits DSH login protection.
- **Context that can act**: live `tokenMeter` pressure, a session-cwd composition scan, and a budgeted extractive ledger with source-line citations.
- **Bounded Workbench**: cwd-confined paths, symlink / traversal rejection, 512 KiB read limit, 2 MiB write cap, text only, read-only Git snapshot. No terminal.
- **Read-only Market search** over `dsh-plugin-catalog` index format 1 via unpkg (fallback: jsDelivr); ten-minute cache; the panel shows at most 24 results (the model tool is capped at 12). Install and upgrade remain the job of DSH Market.
- **Security review**: `lib/security.js` adds 13 weighted controls across access boundaries, data privacy, audit evidence, network egress, supply chain and governance; masked pattern hits for credentials and personal data; a 0–100 score and 16 bilingual, actionable recommendations; the report is written only on explicit export.
- **Verifiable delivery**: Node tests, Python regression, a real DSH 0.3.0-rc.5 live load, authenticated API smoke tests, a five-panel browser walkthrough, and CN / Global listing kits with checksums.

## Install and open

**Requirements**: DeepSeek Harness `>=0.3.0-rc.1 <0.4.0` (verified on `0.3.0-rc.5`, macOS); Node 20+; Python 3.8+ on PATH for the Reconcile / ledger engines (standard library only). Windows is untested.

1. In DSH **Plugins → install local plugin**, choose the extracted `allways-reconcile-board/` directory; or use the plugin manager `install_bundle` with the absolute path as `target`.
2. After the host reloads the bundle, open **More conversation views (`…`) → AllWays Board** in a chat header. Once opened it becomes a conversation tab.
3. No API key or configuration is required. Existing upstream plugins can stay enabled; AllWays does not modify them.

The first conversation must have a working directory (`cwd`). Reconcile reads evidence snapshots only inside it; Workbench may read/write text files only inside it; Context scans only that directory.

## Panel details

### 01 · Reconcile

- Runs the bundled `six_check.py` with a fixed argv and `shell: false`; supports `auto`, `universal`, `music`, `ecommerce`, `finance`, `saas`, `logistics`, `healthcare`, `content`, `manufacturing`, `education`, `government`.
- Options: deep SHA-256 verification, baseline compare, save baseline, append audit, report language `zh|en`.
- Reads `_six_check_summary.json` and shows the six measured rows, PASS/WARN/FAIL counts, industry status and artifacts.
- **Missing evidence produces WARN, never a fabricated PASS.** With `audit` enabled, each run appends one hash-chained event to `六相符_审计日志.jsonl`, verified offline by `verify_audit.py`.

### 02 · Context

- **Live pressure** from DSH `tokenMeter`: pressure tokens, context window, total/surface tokens, surface delta and node count. If the host cannot provide it, the panel degrades gracefully.
- **Workspace composition** for the session cwd: files, bytes, characters and deterministic `est_tokens` in `rules / references / scripts / data / assets / docs / other`, with top contributors.
- **Layered extractive ledger** over selected files (`paths`, budget 400–40,000, default 4,000): L3 digest / L1 facts / L2 narrative with source and line citations and drop counts. No model call, no rewriting, no invented facts.

### 03 · Workbench

- Session-cwd directory tree, breadcrumbs, filter, text editor, reload, revert, save (⌘/Ctrl+S).
- 512 KiB read cap, 2 MiB write cap; binary files are not editable; `..`, absolute paths and symlink escapes are rejected after `realpath`.
- Git branch/dirty count is read-only context. No terminal, no command execution, no Git mutation.

### 04 · Market

- Source: `https://unpkg.com/dsh-plugin-catalog/index.json`, fallback `https://cdn.jsdelivr.net/npm/dsh-plugin-catalog/index.json`.
- Searches name, descriptions, category and keywords; default order follows popularity; each card shows title, category, version, description and links; the panel shows at most 24 results.
- **Read-only browsing, never auto-install.** Use DSH Market for installation and updates. Search needs network; if both sources fail the UI shows a retryable error and invents nothing.

### 05 · Security

![Security review](docs/screenshots/security-review.png)

- **Offline, read-only review** of text in the current session workspace: high-confidence credential patterns (API keys, private keys, cloud keys, access tokens) and personal-data patterns. Findings show file, line and a masked preview only — never the raw value.
- **13 weighted controls** across access boundaries (AC-01–03), data privacy (DA-01–03), audit evidence (EV-01–02), network egress (NV-01–02), supply chain (SC-01) and governance (GV-01, DQ-01). It reads the current six-way summary, audit chain and baseline state automatically.
- **16 actionable recommendations** (P0–P2) covering data classification, key rotation, loopback-only APIs, TLS, least privilege, hash-chain audit, 3-2-1 backup, SBOM/CVE tracking, incident response and third-party data transfer, each with bilingual how-to steps.
- **A score, not a certification**: PASS earns full weight, WARN half, FAIL zero. The result explicitly says it is not a penetration test, vulnerability scan, MLPS assessment or compliance certification, and not legal advice.
- **Hard caps**: 2,000 files, 1 MB per file, 32 MB total, at most 60 findings (8 per rule/file); truncation is reported. Workspace files are never executed, no LLM is called, and no data leaves the machine.
- **Report**: clicking Export report (or `POST /allways/api/security/export`) writes `Security_Review_Report.md` or `网络安全体检报告.md` into the workspace. `review` is read-only; only export writes.

## Model tools

| Tool | Purpose | Key parameters |
|---|---|---|
| `allways_status` | Latest six-way summary and artifact state | none |
| `allways_reconcile` | Run the six-way check and return the fresh summary | `industry?`, `deep?`, `compareBaseline?`, `saveBaseline?`, `audit?`, `locale?` |
| `allways_context_ledger` | Build a source-cited extractive ledger inside a budget | `paths?: string[]`, `budget?: 400..40000`, `locale?` |
| `allways_security_review` | Run the offline network/data security review on this workspace | `locale?: zh|en`, `exportReport?: boolean` |
| `allways_market_info` | Capability matrix and installed upstream versions | none |
| `allways_market_search` | Read-only public catalog search | `query?`, `limit?: 1..12` |

## HTTP API (same-origin, DSH login required)

| Method | Path | Purpose |
|---|---|---|
| GET | `/allways/api/state?sessionId=…` | Product, session cwd, pressure, summary, artifacts, capabilities |
| GET | `/allways/api/context/composition?sessionId=…&budget=…` | Workspace composition |
| POST | `/allways/api/context/ledger` | `{sessionId, paths[], budget, locale}` → ledger |
| POST | `/allways/api/reconcile/run` | `{sessionId, industry, deep, compareBaseline, saveBaseline, audit, locale}` |
| POST | `/allways/api/reconcile/verify-audit` | Verify the local audit chain |
| POST | `/allways/api/workspace/list` | `{sessionId, path}` |
| POST | `/allways/api/workspace/read` | `{sessionId, path}` |
| POST | `/allways/api/workspace/write` | `{sessionId, path, content}` |
| POST | `/allways/api/security/review` | `{sessionId, locale}` → security review (read-only) |
| POST | `/allways/api/security/export` | `{sessionId, locale}` → security review and write a report |
| POST | `/allways/api/market/search` | `{sessionId, query, limit}` |

All JSON request bodies require `application/json`; path, size and budget checks apply.

## Security & privacy

- The package contains no credentials, tokens, keys or user data and does not edit DSH profiles.
- Everything except Market search is local. The only outbound request is the public catalog fetch on a Market search (or via the market tool); no session content, file paths or telemetry are sent.
- File access is confined to the current conversation cwd; writes go only to declared artifact files or workspace text files. Python helpers use fixed argv and no shell.
- Context scanning and ledger generation never call an LLM. Only the `music` industry profile has real-data verification; the other profiles are `configured` and labelled honestly.
- Security review is offline and deterministic; pattern matching cannot prove the absence of secrets and truncated scans are labelled. Reports may contain sensitive paths and masked previews — review before sharing.
- Full text: [PRIVACY.md](PRIVACY.md), [SECURITY.md](SECURITY.md) and the [threat model](docs/THREAT_MODEL.md).

## Optional CLI

```bash
python3 skills/six-way-reconcile-dashboard/scripts/six_check.py <workspace> --industry auto --save-baseline
python3 skills/six-way-reconcile-dashboard/scripts/six_check.py <workspace> --compare-baseline --deep
python3 skills/six-way-reconcile-dashboard/scripts/render_dashboard.py <workspace> --locale en
python3 skills/six-way-reconcile-dashboard/scripts/verify_audit.py <workspace>

python3 modules/ctx_ledger.py docs/ README.md --budget 4000 --out context-ledger
python3 modules/workbench.py . --out workbench-sidebar.html --locale en
```

`npm test` runs the Node and Python test suites. See [docs/VERIFICATION.md](docs/VERIFICATION.md) for the recorded run.

## Repository layout

```
allways-reconcile-board/
├─ package.json / cordis.patch.yml / index.js
├─ client.js                      # native five-panel React UI, theme CSS and container queries
├─ lib/                           # workspace, reconcile, context, market, tools, server
├─ locale/{zh,en}.json            # plugin metadata and detail documents
├─ profiles/industries.json       # 11 industry profiles
├─ skills/six-way-reconcile-dashboard/   # six_check, dashboard, audit, skill
├─ modules/                       # v4 standalone Python capability modules
├─ mcp/server.py                  # optional read-only MCP stdio helper (legacy)
├─ docs/{ARCHITECTURE,VERIFICATION}.md + screenshots/
├─ marketplace/                   # CN / Global listings, review materials, submission guide
├─ marketplace/vendors/           # 16-vendor release matrix, per-vendor dossiers, JSON / CSV
├─ tests/                         # v6 Node + Python tests
├─ tools/build_editions.py        # deterministic CN / Global bundle build
├─ tools/build_vendor_editions.py # all-vendor dossier generator and validator
└─ LICENSE / PRIVACY.md / SECURITY.md / CHANGELOG.md / RELEASE.json
```

## Build both editions (submission packages)

```bash
python3 tools/build_editions.py
python3 tools/build_editions.py --check
```

This writes `dist/AllWays_Reconcile_Board_v6.0.0_cn.zip`,
`dist/AllWays_Reconcile_Board_v6.0.0_global.zip` and their SHA-256 sums.
Both are self-contained native DSH bundles; the Global archive promotes the
English README, keeps the Chinese text as `README.zh.md`, and both share the
same code. Building is local only — it does not submit or publish anything.

## All-vendor marketplace release dossier

See [marketplace/vendors/VENDOR_RELEASE_MATRIX.en.md](marketplace/vendors/VENDOR_RELEASE_MATRIX.en.md) for the full English overview, and the Chinese master [VENDOR_RELEASE_MATRIX.md](marketplace/vendors/VENDOR_RELEASE_MATRIX.md) for per-vendor details, requirements and blockers. Machine-readable copies live in `vendor-release-matrix.json` and `vendor-release-matrix.csv`; 16 one-page dossiers are under `editions/`.

All named companies are covered; OpenAI (GPT) and ChatGPT are one vendor, so there are **16 unique companies**. Stages: R0 local release candidate 1 (DeepSeek Harness), R1 public spec / adapter required 8, R2 console build / enterprise review 5, R3 no public self-serve path found 2. **No entry means a submission, review approval, or live listing.** Only DSH has a locally built v6.0.0 CN / Global candidate (not yet submitted); there are no vendor-specific packages for the other platforms.

**License**: MIT ([LICENSE](LICENSE)). Author: A你很陋室铭·私迎.
