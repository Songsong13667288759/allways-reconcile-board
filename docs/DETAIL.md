# AllWays Reconcile Board v6.0.0

**One native DeepSeek Harness board for the books, the receipts, and the context that proves them.**

AllWays Reconcile Board turns four complementary plugin ideas into one local-first
conversation view, and v6.0.0 adds an offline security review:

| Panel | What you can do | Runs where |
|---|---|---|
| **Reconcile** | Run a six-dimension reconciliation; see PASS / WARN / FAIL, industry status, baseline drift, evidence files and an optional hash-chained audit | Bundled offline Python engine |
| **Context** | Read the DSH session's live token pressure, scan workspace composition, and build a budgeted, cited, extractive context ledger | DSH `tokenMeter` + bundled Python |
| **Workbench** | Browse, filter, edit, save and roll back a text file inside the current session's working directory; read-only Git status | Host filesystem with path confinement |
| **Market** | Search the public `dsh-plugin-catalog` index read-only; install and update stay in DSH Market | Server-side fetch, cached 10 min |
| **Security** | Run an offline review: 13 weighted controls, masked credential/personal-data findings, a 0–100 advisory score, 16 bilingual recommendations and explicit report export | Pure local scan of the session cwd |

It registers one `AllWays Board` conversation view and six `allways_*` tools. The
tools share the exact same backend as the panels, so a model can inspect exactly
what a person sees.

## Native Harness contract

- A DSH bundle: `package.json`, `cordis.patch.yml`, `index.js`, `client.js`,
  `locale/{zh,en}.json`.
- Supports DeepSeek Harness `>=0.3.0-rc.1 <0.4.0`; verified on `0.3.0-rc.5`.
- The HTTP surface lives in `lib/server.js` and is registered with
  `auth: 'required'` through `ctx.webServer`. It is not an unauthenticated local
  server.
- Resource limits: workspace text reads 512 KiB, writes 2 MiB, context ledger
  400–40,000 budget, composition scan max 5,000 files, security scan 2,000 files /
  32 MB / 60 findings.
- No API keys, no account, no telemetry, no LLM calls from the context scanner or
  security review.

## The four upstream ideas, honestly composed

v6 is an **independent native implementation**. It does not copy code, modify,
or claim affiliation with the four upstream plugins, and it does not disable
them. Their packages stay installed and any DSH Market actions remain with DSH
Market.

- **DSH Context / Billion Context** → live token pressure, composition view and a
  locally run extractive ledger with citations. The ledger is *not* a semantic
  summary and its token counts are deterministic estimates, not a model
  tokenizer.
- **Better Sidebar** → an in-view workspace file tree, safe editor, filter and
  read-only Git hint. This is a focused workbench, not a terminal or a general
  IDE.
- **DSH Market** → read-only search over the public community catalog with an
  installed-baseline card. It never installs or updates another plugin.
- **v6 Security (new)** → an original offline review, not an upstream clone: weighted
  controls, masked secret/personal-data findings, evidence-backed score and 16
  actionable P0–P2 recommendations. It advises rather than certifies and writes a
  report only when explicitly exported.

**Scope honesty**: industry profiles cover 11 choices, but only `music` has been
validated against real data; the other nine are marked `configured`. Missing
evidence produces WARN, never a fabricated PASS.

## Quick start

1. Install the `allways-reconcile-board/` directory with DSH's local plugin
   installer (or `plugin_manager.install_bundle` pointing at its absolute path).
2. Open a conversation and choose **More conversation views (… ) → AllWays Board**.
3. No API key or configuration is required. The conversation must have a `cwd`.

See [README.md](../README.md) for the full Chinese guide,
[README.en.md](../README.en.md) for English, [ARCHITECTURE.md](ARCHITECTURE.md)
for internals, [VERIFICATION.md](VERIFICATION.md) for measured results, and
[../marketplace/SUBMISSION_GUIDE.md](../marketplace/SUBMISSION_GUIDE.md) for
listing materials.

## Privacy and security in one sentence

Everything except a user-initiated public catalog search is local; file, ledger,
context and security-review operations are confined to the session working
directory, and the package contains no credentials or user data. Security reports
show masked previews only. Details: [PRIVACY.md](../PRIVACY.md),
[SECURITY.md](../SECURITY.md) and [THREAT_MODEL.md](THREAT_MODEL.md).

**License**: MIT · **Version**: 6.0.0
