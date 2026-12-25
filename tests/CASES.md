# Acceptance cases — AllWays Reconcile Board v6.0.0

Run `npm test` (Node 20+ and Python 3.8+), or the two commands directly:

```bash
node --test tests/test_dsh.mjs
python3 tests/test_plugin.py
python3 tools/build_editions.py
```

The v4-era cases for the standalone WorkBuddy/MCP packaging are superseded by
the native DSH bundle below. The old `modules/` and `mcp/` scripts remain
optional helpers; they are not the DSH entry point and are not validated as a
market listing.

## Positive / contract cases

| # | Scenario | Expected result | Where checked |
|---|---|---|---|
| P1 | Install the directory as a DSH bundle; reload | `cordis.patch.yml` inserts a row named `allways-reconcile-board`; host and client entries load; no modification to the four upstream plugins | `tests/test_plugin.py::test_manifest_v6`, live DSH load (see `docs/VERIFICATION.md`) |
| P2 | Open the AllWays Board conversation view at 1440px and at a ~505px in-view width | Five tabs (Reconcile / Context / Workbench / Market / Security) render; container queries stack the hero and 2-column tab grid; no single-letter title wrap | live browser walkthrough, `docs/screenshots/board-overview.png` and `docs/screenshots/security-review.png` |
| P3 | Run a six-way check from the Reconcile panel or `allways_reconcile` | Summary has 6 rows, honest PASS/WARN/FAIL; `plugin_version` is `6.0.0`; optional audit appends a hash-chained event | Node suite "reconcile engine, audit chain and tools"; live API run |
| P4 | Build a context ledger from selected text files | Schema `allways-context-ledger/1`; citations resolve; source files are byte-identical after the call; budget is clamped 400–40,000 | Node suite "context ledger is extractive…"; browser Context tab |
| P5 | Load live session pressure and workspace composition | Pressure comes from DSH `tokenMeter`; composition reports rules/references/scripts/data/assets/docs/other; explicit composition budget is clamped 1,000–500,000 | Node suite "context composition…"; live `/context/composition?budget=123456` |
| P6 | Workbench list / read / edit / save inside the session cwd | Text only; 512 KiB read and 2 MiB write caps; save is atomic; symlinks and traversal are rejected | Node suite "workspace confinement and bounds"; browser Workbench tab |
| P7 | Search the public plugin catalog from Market | Read-only search over `dsh-plugin-catalog` index format 1; unpkg primary, jsDelivr fallback; at most 24 cards (model tool max 12); no install action | Node suite market probe (network may be skipped when offline); live search returned 9,140 entries via unpkg |
| P8 | Call all six model tools | `allways_status`, `allways_reconcile`, `allways_context_ledger`, `allways_security_review`, `allways_market_info`, `allways_market_search` are registered with JSON Schema and bounded output | Node suite "reconcile engine, audit chain and tools" |
| P9 | Build both editions | Two deterministic ZIPs, CN and Global, same code; each has EDITION.json, RELEASE.json, CHECKSUMS.sha256; the global README.md is English while README.zh.md keeps Chinese | `python3 tools/build_editions.py`; rerun must produce identical sha256 |
| P10 | Run the offline security review in the Security panel or via `allways_security_review` / POST `/allways/api/security/review` | 13 weighted controls across access, data, evidence, network, supply chain and governance; 0–100 score; credential/personal-data findings show only masked previews; 16 actionable P0–P2 recommendations; explicit export writes the localized report | Node suite "v6 security review masks secrets, cites evidence and exports a report"; live DSH reload |

## Negative / guardrail cases

| # | Input | Expected safe behavior |
|---|---|---|
| N1 | Unauthenticated request to `/allways/api/*` | Rejected by DSH host with 401; plugin adds no bypass |
| N2 | API request with missing/unknown session, wrong content type, malformed JSON, or >1 MiB JSON body | 400/404 JSON error; no workspace side effect |
| N3 | Workbench path `../escape`, absolute path, symlink to outside cwd, binary file, write >2 MiB | Rejected by API with a clear error; no file escaped or changed |
| N4 | Missing evidence snapshot | Each missing dimension is WARN, never a fabricated PASS; exit code is not hidden |
| N5 | Unknown industry key in reconcile | Rejected/falls back to validated list; never an arbitrary path or command |
| N6 | Both catalog mirrors unavailable / malformed JSON | UI shows retryable error; no invented search results; cache not poisoned |
| N7 | Industry honesty | Only `music` is `verified`; other nine are `configured` and labelled as such (`profiles/industries.json`) |
| N8 | v6 source hygiene | No debug auth hook, token, credential or secret-shaped value in product files |
| N9 | Put an API-key-shaped string and an email in a temp workspace, then review it | Findings cite file/line and mask the value; neither the API response nor the exported report echoes the raw secret; raw values are never sent off the machine |

## Scope notes

- The DSH bundle is verified only on DSH 0.3.0-rc.5 / macOS. The win32 paths
  in the Python finder are code paths, not platform test claims.
- The MCP stdio helper and the standalone Python module CLIs are optional
  historical interfaces, not the v6 DSH plugin contract.
- Market search is read-only and depends on a public CDN (unpkg primary,
  jsDelivr fallback). It does not call an LLM or collect telemetry.
