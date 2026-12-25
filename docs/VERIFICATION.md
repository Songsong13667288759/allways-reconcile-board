# Verification record — AllWays Reconcile Board v6.0.0

Date: 2026-12-25 (Asia/Shanghai) · Host: macOS 26.5.2 (Darwin 25.5.0, arm64)
DSH: 0.3.0-rc.5 · Node 24.x bundled with DSH Desktop · Python 3.9.6 (`/usr/bin/python3`)

This is a factual record of what was actually run. It is not a promise about other
platforms or future versions. Everything in this file can be re-checked with the
commands in the repository.

## 1. Automated tests (re-run after the last code change)

| Command | Result | Notes |
|---|---|---|
| `node --test tests/test_dsh.mjs` | **8 pass / 0 fail** | Manifest, workspace confinement, composition, ledger, reconcile+audit+tools, authenticated API handler, capability matrix, **v6 security review (masked secrets + report export)**. Uses isolated temp dirs; does not read user data. |
| `/usr/bin/python3 tests/test_plugin.py` | **11 pass / 0 fail** | Source hygiene, v6 version stamps, 11 profiles honesty, Python AST parse, temporary-workspace `six_check.py` run, listing fields, 16-vendor matrix completeness/honesty. |

The Node suite is run with DSH Desktop's bundled runtime
(`DSH_DESKTOP_NODE_EXECUTABLE=/Applications/DeepSeek Harness.app/Contents/MacOS/DeepSeek Harness`
and `/Applications/DeepSeek Harness.app/Contents/Resources/runtime/bin/node`); the
portable command is `npm test` on a machine with Node 20+ and Python 3.

Selected measured assertions:

- Workspace confinement rejects traversal, symlink escape, binaries and non-text writes;
  text write is temp-file + atomic rename; no temp file remains on success.
- `computeComposition` estimates tokens deterministically and reports
  `allways-context-composition/1`; explicit budgets are clamped to 1,000–500,000.
- `buildContextLedger` returns schema `allways-context-ledger/1`, preserves the source
  files byte-for-byte, and cites sources/line numbers.
- `six_check.py` on an empty evidence directory returns 6 rows with WARN, never a
  fabricated PASS, and writes summary with `plugin_version: "6.0.0"`.
- API handler rejects missing session, unknown session, wrong content type and malformed
  JSON; JSON post bodies are bounded at 1 MiB.
- `python3 tools/build_vendor_editions.py` produced 16 vendor rows (R0=1, R1=8,
  R2=5, R3=2) and the per-vendor dossiers; the Python acceptance suite checks all
  16 IDs, required fields, https sources, DeepSeek-only R0 status and that every
  non-DeepSeek row is labelled `未构建`.
- The v6 security-review test places a synthetic API key and a synthetic email in a
  temp workspace. The review cites file/line, returns only a masked preview (raw
  values never appear in review text or report), scores 13 weighted controls (0–100),
  exposes 16 advice items, and explicit export writes the localized report through
  the authenticated API handler.

## 2. Real DSH 0.3.0-rc.5 load (desktop profile)

- Profile: `/Users/maca/.dsh/profiles/desktop` (DSH desktop, 0.3.0-rc.5).
- Installed as the local bundle `allways-reconcile-board@6.0.0` through
  `plugin_manager.install_bundle`; profile bundle list includes
  `allways-reconcile-board`; plugin entry id `include:allways-reconcile-board` was
  observed with `enabled: true` and `fiberPhase: active` after final reload.
- The original four upstream plugins (dshmarket 1.88.8, dsh-better-sidebar 0.36.0,
  dsh-context 0.99.1, billion-context 0.1.219) remained installed. v6 did not modify,
  disable, or embed them.
- Client entry loaded in the DSH web UI as the **AllWays Board** conversation view,
  with five in-view tabs: Reconcile / Context / Workbench / Market / Security. The
  locale strings were bound to the DSH locale service.
- `GET /allways/api/state` after reload: product 6.0.0, capability ids
  `ledger,context,workbench,market,security`, summary `plugin_version: 6.0.0`; installed
  upstream versions unchanged.

### End-to-end UI walkthrough (headless Chromium via CDP, 1440×1120 viewport)

The real DSH page was opened with its authenticated browser session, then the existing
`AllWays Reconcile Board` conversation was selected. Screenshots are in
`docs/screenshots/` (cropped to the board region for documentation; all six were
re-captured against the v6 build).

| Surface | Observed |
|---|---|
| Board header | `DSH NATIVE BUNDLE · V6.0.0`, six-way verdict, live context pressure, file count and **five tabs** (Reconcile / Context / Workbench / Market / Security); container queries stack the layout when the in-view width is ~505 px |
| Reconcile | A real run on the session cwd returned a six-row summary (PASS 1 / WARN 5 / FAIL 0 after the evidence-current state); missing evidence produced WARN, never a fabricated PASS. The audit chain was intact and `verify_audit.py` returned `AUDIT OK`. |
| Context | Live token pressure rendered from DSH `tokenMeter` (the session was ~17–18% at capture time; values drift as the conversation grows). Composition scanned 1,600+ files / ~540 text files. Selecting materials and clicking **Build context ledger** returned a cited extractive ledger (`allways-context-ledger/1`). |
| Workbench | File tree loaded the real cwd (5 folders + 4 files at root) with cwd confinement; the editor, atomic save, reload/rollback and read-only Git state were exercised. The earlier invisible-list bracket bug was fixed and re-tested in the real UI at both 1153 px and ~505 px container widths. |
| Market | A live search loaded 9,140 public `dsh-plugin-catalog` entries via unpkg after jsDelivr returned connection resets. The UI capped at 24 cards, the tool at 12; installation buttons were absent by design (read-only). |
| Security | The v6 **05 Security** tab ran the offline review: score **90/100 (Strong)**, 13 controls = **10 PASS / 3 WARN / 0 FAIL**, **585 text files of 1,735** scanned, **6.36 MB** within cap, **3 masked findings**, context budget 1.06M / 100.0K flagged as over budget, six-way 1 pass / 5 warn / 0 fail, hash-chain audit verified, no baseline. 16 recommendations and the compliance/limits sections rendered. The explicit **Export report** button wrote `Security_Review_Report.md` (English UI locale) into the session cwd. |
| Responsive layout | Container queries convert the header to a stacked layout at narrow in-view widths while the DSH viewport stays 1440 px; the earlier single-letter title wrap was fixed and re-checked. |
| Runtime errors | No uncaught client exception during the v6 board walkthrough. Console warnings from the surrounding DSH UI were not from this bundle. |

### Live HTTP evidence (all through DSH `webServer`, `auth: required`)

- `GET /allways/api/state?sessionId=…` → 200 JSON with product 6.0.0, cwd, DSH token
  pressure (`pressureTokens`/`contextWindow` + measurement fields), profiles, five-item
  capability matrix and artifact status.
- `GET /allways/api/context/composition?sessionId=…` → 200 composition object.
- `POST /allways/api/context/ledger` → 200 `{ok:true, ledger}` (schema
  `allways-context-ledger/1`).
- `POST /allways/api/reconcile/run` → 200 summary with `plugin_version: 6.0.0`
  (PASS 1 / WARN 5 / FAIL 0, 6 rows); repeated calls are serialized by a per-session lock.
- `POST /allways/api/reconcile/verify-audit` → 200 `ok:true` with stdout from
  `verify_audit.py` for the local audit chain.
- `POST /allways/api/market/search` → 200 from unpkg fallback; jsDelivr failure was
  observed as `fetch failed`/ECONNRESET and is covered by the fallback.
- `POST /allways/api/security/review` → 200 review with score 90, 13 controls,
  masked findings and 16 advice items. `POST /allways/api/security/export` wrote the
  localized report. `allways_security_review` is the sixth model tool, registered by
  `index.js` via `ctx.tools.register`.
- Unauthenticated requests are rejected by the DSH host with 401 (the plugin does not
  bypass DSH authentication; `/allways/api/*` is not an anonymous server).

### Official Discover preview (after DSH restart)

- After restarting DSH, the Plugins page showed `Installed`, `Plugin Market` and
  `Discover`; `Custom plugin indexes` was present. The experimental bundle
  `@deepseek-ai/dsh-experimental-plugin-market-bundle` had been installed before the
  restart and took effect afterward.
- The official format-1 index flow was exercised against a **loopback preview**
  (`http://127.0.0.1:5099/dsh/index.json`, placeholder owner `local-preview`, commit
  `593cee2c312680466bd92f24a318db7ccfde0680`). Discover → Add index source accepted
  it without errors; the listing showed “AllWays Reconcile Board · Plugin index” and
  a card with version 6.0.0 and the status **Installed**.
- Screenshot: `docs/screenshots/official-discover-preview.png`.
- This is **not a public listing**: the URL is HTTP on localhost, the owner is a
  placeholder and no GitHub repository exists yet. It proves the official Discover
  ingestion path and our format-1 index are accepted; it does not claim official
  review or publication. The preview index must be regenerated after a real owner
  is configured.

## 3. Known defects found during verification and their fixes

1. **Composition budget was double-clamped** to 40,000 by reusing the ledger clamp.
   Fixed: composition now passes the raw request budget to `computeComposition`, which
   clamps 1,000–500,000; ledger still clamps 400–40,000. Regression test added.
2. **Workspace writes were not atomic** despite the docs claiming so. Fixed: write to a
   sibling temp file and rename into place; the API test confirms containment and
   successful save.
3. **Workbench bracket nesting bug** (a missed `)` in generated JSX-like React code)
   placed the file list inside the breadcrumb and made it invisible. Fixed and
   re-tested in the real UI at both wide and narrow widths.
4. **Market fetch to jsDelivr reset** in the host environment. Fixed with unpkg primary
   and jsDelivr fallback, error-cause detail, 10-minute cache, 32 MiB cap. Live search
   test now returns results through unpkg.
5. **Temporary authentication debug hook** used during development was removed. A test
   now fails if any debug markers reappear in product files.
6. **v6 SecurityPanel syntax gap** (a missing closing parenthesis in the controls
   renderer) was caught by `node --check` and fixed; the Node suite now exercises the
   full review/export path. Version claims exposed by the test run (5.0.0 → 6.0.0)
   were updated across package, listings, locale, docs and tests.
7. **Security-panel i18n bug** — localized review objects initially rendered as raw
   objects; `L()` now selects the active language for controls, findings, advice,
   limitations and disclaimer.

## 4. What is NOT verified

- Windows and Linux were not run; only macOS 0.3.0-rc.5. The package engines declare
  Node >=20 and DSH 0.3.0-rc.1–0.4.0, but those are requirements, not test claims.
- Only the `music` industry profile has validation against a real evidence corpus.
  Other profiles are configuration-complete (`configured`) and should be treated as
  templates; missing evidence is WARN, not PASS.
- The context ledger is deterministic/extractive, not a semantic summarizer; token
  numbers are deterministic estimates and can differ from the model tokenizer.
- **Security review is not a certification or penetration test.** It is an offline,
  deterministic, pattern-based control review over the workspace; it does not probe
  the network, look up CVEs, run a vulnerability scanner or provide legal advice.
  Pattern matching cannot prove the absence of secrets; human review is still
  required and report contents should be reviewed before sharing.
- The public catalog search depends on external CDNs and was tested in this network
  environment; both sources can fail offline (the UI shows a retryable error).
- No public marketplace acceptance or listing exists yet. The prepared CN/Global listing
  files and submission guide are materials, not evidence of approval. The 16 vendor
  market dossiers are a research/navigation matrix, not submissions.
- A full automated visual/pixel-diff suite was not added; screenshots are an observed
  walkthrough and can be re-taken with a browser.

## 5. Reference benchmark (separate, synthetic)

`marketplace/BENCHMARK.md` records a synthetic 2,000-asset run (500 groups / 1,000
entities / 2,000 manifest rows, 7.86 MB): light six-way check 1.383 s, deep 2.59 s,
materialised dashboard 0.158 s, empty-workspace smoke earlier ~0.031 s. Synthetic data
is generated by a throw-away script and contains no user data; treat it as a smoke
benchmark, not a production SLA. It is retained as an order-of-magnitude reference only.

## 6. Packaging and final reload

- `python3 tools/build_editions.py` produced the v6 self-contained CN (88 files) and Global (89 files) bundles
  and refreshed `RELEASE.json` / `CHECKSUMS.sha256`; a second build produces identical
  ZIP SHA-256 values, and `--check` verifies `dist/SHA256SUMS.txt`. It does not publish
  anything. Final SHA-256 values are in `dist/SHA256SUMS.txt`.
- After the last source change the plugin was reloaded with
  `plugin_manager.set_plugin` (`enabled:true`, `application:applied`) and
  `GET /allways/api/state` returned product 6.0.0 with summary plugin_version
  6.0.0 and capability id `security`. A fresh `POST /allways/api/reconcile/run`
  returned 200 with `summary` present (plugin_version 6.0.0, PASS 1 / WARN 5 / FAIL 0).
- Build is local-only. No GitHub account, public repository, PR or marketplace
  submission was available/performed; see `marketplace/SUBMISSION_GUIDE.md` for
  the exact next steps and the required real-owner fields.

## 7. Reproduce

```bash
cd allways-reconcile-board
npm test                         # Node suite then Python suite
python3 tools/build_editions.py --check
python3 skills/six-way-reconcile-dashboard/scripts/six_check.py <workspace> --industry auto --no-audit
# In DSH: install the directory, open AllWays Board, run the five panels.
```

Last verified: 2026-12-25.
