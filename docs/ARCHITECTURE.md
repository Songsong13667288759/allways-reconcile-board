# Architecture & API — AllWays Reconcile Board v6.0.0

## One sentence

AllWays Reconcile Board is a **DeepSeek Harness bundle** registered through its standard Cordis bundle patch. It contributes one native conversation view (`AllWays Board`) with five panels, one authenticated HTTP namespace, and six model-facing tools — all backed by the current conversation's workspace.

## Runtime topology

```
DSH host (Cordis)
 ├─ webServer ── prefix /allways/api (auth: required) ── lib/server.js
 │                                                      ├─ /state
 │                                                      ├─ /context/composition
 │                                                      ├─ /context/ledger  → modules/ctx_ledger.py
 │                                                      ├─ /reconcile/run   → skills/.../six_check.py
 │                                                      ├─ /reconcile/verify-audit → verify_audit.py
 │                                                      ├─ /workspace/{list,read,write}
 │                                                      ├─ /market/search → public dsh-plugin-catalog
 │                                                      └─ /security/{review,export} → lib/security.js
 ├─ sessions  ── session.header.cwd (workspace confinement)
 ├─ tokenMeter ── live context pressure
 ├─ tools     ── allways_status / allways_reconcile / allways_context_ledger
 │              allways_security_review / allways_market_info / allways_market_search
 └─ client runtime
    └─ client.js  (slot: conversation.view, id: allways-board, order: 40)
         └─ #awb-root  five tabs: Reconcile · Context · Workbench · Market · Security
```

The UI never talks to files or to the network directly: every action goes through the authenticated `/allways/api` namespace. Model tools call the very same `lib/*` functions in-process. There is one implementation of each rule.

## Files

| File | Responsibility |
|---|---|
| `package.json` | npm metadata, DSH bundle/client declarations, files whitelist, test script |
| `cordis.patch.yml` | inserts one DSH plugin row: `allways-reconcile-board` |
| `index.js` | host entry: registers the `/allways/api` prefix route and the six tools |
| `client.js` | native React UI using `window.__ModuleLoader__.load`; no external imports beyond host-supplied `react` |
| `lib/server.js` | API handler (fetch `Request`/`Response`) and Node HTTP bridge for the WebRoute handler |
| `lib/tools.js` | ToolDefinition schemas, descriptions, output renderers and handlers |
| `lib/workspace.js` | path confinement, directory listing, bounded text read/write, Git snapshot |
| `lib/reconcile.js` | Python discovery + fixed-argv `execFile` wrappers for `six_check.py`, `verify_audit.py`, profiles |
| `lib/context.js` | deterministic composition scanner, token estimate, ledger wrapper/bounds |
| `lib/capabilities.js` | capability matrix and installed upstream version detection |
| `lib/market.js` | catalog fetch (unpkg → jsDelivr), 10-minute cache, search/enrichment |
| `lib/security.js` | offline security review: weighted controls, masked pattern findings, score, 16 bilingual recommendations, report export |
| `locale/{zh,en}.json` | title, description and detail document for DSH plugin metadata |
| `profiles/industries.json` | universal + 10 industry profiles with honest `status` fields |
| `skills/six-way-reconcile-dashboard/` | the existing six-way engine, CLI and HTML dashboard |
| `modules/` | legacy standalone Python modules (ctx ledger/inspect/workbench/catalog) |
| `mcp/server.py` | optional legacy read-only MCP stdio server |
| `marketplace/` | CN/Global listing JSON, benchmark, submission guide and reviewer notes |

## UI contract

- Client entry is loaded by DSH as `./client`; it calls `window.__ModuleLoader__.load({ id: 'allways-reconcile-board', factory(require) { ... } })` and returns a Cordis plugin object with `inject: ['slots', 'locale']`.
- It registers exactly one view:
  `ctx.slots.register({ name: 'conversation.view', id: 'allways-board', order: 40, label: () => ... }, Board)`
  through `ctx.slots.inject('conversation.view', ...)`.
- No plugin page is an iframe. The CSS uses only the 14 DSH alias tokens: `--dsw-alias-bg-base`, `bg-layer-1`, `bg-layer-2`, `bg-overlay`, `border-l1`, `border-l2`, `brand-primary`, `label-primary`, `label-secondary`, `state-error-primary`, `state-idle-primary`, `state-success-primary`, `state-warn-primary`, `specific-sidebar-fill`.
- Text is bilingual: the UI reads `ctx.locale.getSnapshot().active` (falling back to `en`), subscribes to locale changes, and has an in-view 中文/EN switch. Locale service `subscribe` cleanup is handled by an effect.
- Responsive layout uses CSS **container** queries because DSH sidebars can leave the view only ~500 px wide even in a 1440 px viewport. The root is a size container; at narrower widths the hero stacks, the metrics become 2×2 and the tab cards become two columns.
- The view has no privileged action: all mutations are server calls validated on the host.

## HTTP API

Base prefix: `/allways/api` (no trailing slash in registration). Auth: `required` (DSH session cookie). JSON POST bodies must carry `Content-Type: application/json` and are size bounded. Any session-scoped call needs `sessionId` (GET query or JSON body).

| Endpoint | Input | Output highlights |
|---|---|---|
| `GET /state` | `sessionId` | `{ok, product, session:{id,cwd,...}, workspace, summary, artifactInfo, profiles, capabilities, installedUpstream, dshContext, composition, links, runtime}` |
| `GET /context/composition` | `sessionId`, optional `budget` (default 100000) | `{ok, composition:{total:{files,textFiles,bytes,est_tokens,withinBudget}, categories, topFiles, scannedAt, budget}, dshContext}` |
| `POST /context/ledger` | `{sessionId, paths?, budget? (400..40000), locale?}` | `{ok, generatedAt, ledger, stdout, stderr}`; ledger produced by `ctx_ledger.py` |
| `POST /reconcile/run` | `{sessionId, industry?, deep?, compareBaseline?, saveBaseline?, audit?, locale?}` | `{ok, summary, stdout, stderr, summaryPath, ...}` |
| `POST /reconcile/verify-audit` | `{sessionId}` | `{ok, output, returncode}` (AUDIT OK / AUDIT FAIL) |
| `POST /workspace/list` | `{sessionId, path?}` | `{ok, path, parent, entries:[{name,path,kind,size}], limited, total}` |
| `POST /workspace/read` | `{sessionId, path}` | `{ok, path, kind:'text'|'binary'|'directory', size, truncated?, content?, ext}` |
| `POST /workspace/write` | `{sessionId, path, content}` | `{ok, path, size, savedAt}` |
| `POST /market/search` | `{sessionId, query?, limit? 1..12}` | `{ok, query, total, elapsedMs, source, results:[...], note}` |
| `POST /security/review` | `{sessionId, locale? zh|en}` | `{ok, workspace, review, brief, report?}`; read-only, 0–100 score, 13 controls, masked findings, 16 recommendations |
| `POST /security/export` | `{sessionId, locale? zh|en}` | same plus `report` written to the workspace (`网络安全体检报告.md` / `Security_Review_Report.md`) |

Out-of-workspace paths return an HTTP error JSON shape; invalid JSON or content type returns 400/415. Error responses do not include secrets.

## Workspace confinement

`lib/workspace.js` resolves `sessionId` → `session.header.cwd`. The root is captured from the host, not from a browser-supplied path. For every requested path:

1. Reject absolute paths, NULs and paths escaping with `..` after normalisation.
2. `realpath()` the candidate (or its nearest existing ancestor for write) and ensure it is inside the realpath of the cwd with a path-separator boundary check.
3. Reject symlinks and non-regular files for read/write.
4. For reads: only known text extensions and ≤ 512 KiB. For writes: only text extensions, ≤ 2 MiB, UTF-8 content, atomic temp-file rename inside the target directory.

`/workspace/list` never descends automatically; the UI asks for a directory at a time. It shows entries with kind/size and limits large directories.

## Reconcile engine

`lib/reconcile.js` locates a Python 3 interpreter (`DSH_PYTHON`, workspace override, `/usr/bin/python3`, `python3`, `py -3` on win32) and invokes only fixed scripts under `skills/six-way-reconcile-dashboard/scripts/` using `execFile(..., {shell:false})`.

- `six_check.py` writes `_six_check_summary.json`, `六相符_逐项核对.csv`, `六相符_同步看板.md` and (when audit on) `六相符_审计日志.jsonl`.
- `verify_audit.py` checks the hash chain.
- `render_dashboard.py` renders the legacy self-contained HTML dashboard.
- The 11 profiles live in `profiles/industries.json`; `music` is the only `verified` profile, the other nine are `configured`, and `universal` is the framework profile. The UI displays the status verbatim.
- `deep` computes SHA-256; `compareBaseline`/`saveBaseline` manage `_six_check_baseline.json`.
- Failures in the engine return structured error info; unavailable evidence is WARN in the summary, never a fabricated PASS.

## Context engine

- **Pressure** comes from DSH's `tokenMeter` service (`contextPressure(session)` / `measure(session)`), not from a re-tokenised estimate. `lib/context.js` only formats and falls back when the service is absent.
- **Composition** is a deterministic scan of the session cwd's text files: categories use path/name rules (`rules`, `references`, `scripts`, `data`, `assets`, `docs`, `other`), with skip lists for `.git`, `node_modules`, `.workbuddy`, etc. Token estimate: one per CJK codepoint plus `ceil(ascii length / 4)`.
- **Ledger** invokes `modules/ctx_ledger.py` via fixed argv, passing only workspace-relative paths chosen by the UI or the tool. Budget is clamped to 400–40000. Output is read from the returned temporary directory and kept in memory for the response; the source files are untouched.
- `ctx_ledger` is extractive only (digest/facts/narrative + `[source:line]`). No model, no network call.

## Market engine

`lib/market.js`:

- Primary source `https://unpkg.com/dsh-plugin-catalog/index.json`, secondary `https://cdn.jsdelivr.net/npm/dsh-plugin-catalog/index.json`.
- 25 s request timeout, in-memory cache for 10 minutes, response `< 64 MB`, checks `data.plugins` is an array.
- Search is a case-insensitive includes over name, title, category, keywords, descriptions. Results include `name,title,description,homepage,repository,category,keywords,version,stars,downloads`.
- On both sources failing, returns `ok:false` with a descriptive network error; the UI shows the message and a retry button. It never silently falls back to fake results.
- This is the only outbound network flow in the plugin, and it sends no user content beyond the search query in memory (no query is sent to the catalog server either — the index is downloaded wholly and filtered locally).

## Security engine

`lib/security.js` is a deterministic, offline, read-only review of text in the current
session workspace. It never executes workspace files, never calls an LLM and never
opens a network connection.

- **Scope caps**: 2,000 files, 1 MB per file, 32 MB total, at most 60 findings
  (8 per rule per file); caps and truncation are reported in the result.
- **Dimensions** (`DOMAINS`): access boundary, data privacy, audit evidence, network
  egress, supply chain and governance.
- **13 weighted controls** (`AC-01..03`, `DA-01..03`, `EV-01..02`, `NV-01..02`,
  `SC-01`, `GV-01`, `DQ-01`): PASS earns full weight, WARN half, FAIL zero; the
  0–100 score and grade are explicitly labelled advisory, not a penetration test,
  vulnerability scan, MLPS assessment or compliance certification.
- **Secrets and personal data**: high-confidence credential patterns (API keys,
  private keys, cloud keys, access tokens) and personal-data patterns produce
  file/line citations with a **masked preview only**. Raw values are never returned
  in the review, the tool output or the exported report.
- **Context signals**: it reads the current six-way summary, audit-chain verification,
  baseline state and context budget from the same `lib/*` functions as the other
  panels; missing or unverified evidence is WARN, not a fabricated PASS.
- **16 recommendations** (`SECURITY_ADVICE`, localized zh/en, P0–P2) cover data
  classification, key rotation, loopback-only APIs, TLS, least privilege, hash-chain
  audit, 3-2-1 backups, SBOM/CVE tracking, incident response, third-party transfer,
  retention and recovery.
- **Explicit write**: `/security/review` and the tool's default `exportReport:false`
  are read-only. Only `/security/export` (or `exportReport:true`) writes a localized
  report into the workspace. No report is written implicitly.

## Versioning and compatibility

- Bundle name: `allways-reconcile-board`, semver 6.0.0; plugin row id is identical to the package name.
- DSH engines: `>=0.3.0-rc.1 <0.4.0`; tested on 0.3.0-rc.5.
- Node >= 20, ESM, no third-party npm runtime dependencies.
- The v4-era Python modules and MCP server remain optional files. They are not required for the DSH view, and their own CLIs are unchanged except for version stamps.

## Design decisions

- **One host, one data path** instead of embedding four third-party plugins’ UIs: avoids iframe opacity, duplicate state, and brittle DOM coupling while still delivering each capability class natively.
- **No dependency on upstream packages** at runtime: they can be absent or upgraded independently; the installed-version baseline is informational.
- **Read-mostly defaults**: reconcile writes only through explicit user action; audit is opt-in; market is read-only; workbench edit/save is explicit with before/after and save confirmation.
- **Security is advisory, offline and explainable**: the review must never claim to be
  a certification; secrets stay masked in every response; report export is the only
  security write path.
- **Container queries** over media queries for the board layout because DSH’s sidebar widths change content width without changing viewport width.
- **Honest status**: industry status, missing evidence, over-budget composition, failed catalog fetch and untested platforms are surfaced rather than hidden.
