# Privacy Policy — AllWays Reconcile Board v6.0.0

## Summary

AllWays Reconcile Board runs inside your local DeepSeek Harness host. It does
not operate a server, create an account, sell data, use analytics, or send
telemetry. The only outbound request is a **read-only fetch of the public
dsh-plugin-catalog index** when you use the Market panel or the
`allways_market_search` tool.

## Data the plugin processes

| Data | Why | Where it stays |
|---|---|---|
| Current session id and `cwd` | Scope all file access to the conversation that opened the board | Host memory / local HTTP response |
| DSH token-meter readings for the current session | Show live context pressure | Host memory / local HTTP response |
| Text files in the current session cwd, when you open Context or Workbench | Composition estimate, ledger input, file preview/edit | Local process memory; ledger output is returned to the UI |
| Reconciliation evidence files in the current cwd | Six-way checks and reports | Local workspace; generated artifacts remain under your control |
| Your Market search text | Filter the catalog index already downloaded into memory | **Not sent anywhere** — filtering happens locally |
| Public catalog JSON | Search results | In-memory cache up to 10 minutes |

The plugin does **not** read chat message bodies, model memory, prompts or
unrelated files. It does not send workspace paths or file content to any remote
service. It does not require an API key or credentials.

## Network requests

- Market search / `allways_market_search` downloads:
  `https://unpkg.com/dsh-plugin-catalog/index.json`,
  then (on failure) `https://cdn.jsdelivr.net/npm/dsh-plugin-catalog/index.json`.
- No other network request is made by the plugin. It does not contact the
  authors' servers and installs no updates.
- Your normal DeepSeek Harness network traffic (model calls, UI, etc.) is
  governed by DSH and your model provider, not by this plugin.

## Local writes

- Reconcile may write the declared artifacts inside the session cwd:
  `_six_check_summary.json`, `六相符_逐项核对.csv`, `六相符_同步看板.md`,
  optionally `_six_check_baseline.json`, `六相符_审计日志.jsonl`, and the legacy
  HTML dashboard if you run `render_dashboard.py`.
- Workbench saves only a text file you opened, after validation that its real
  path is inside the session cwd. Max 2 MiB per write.
- Context ledger generation writes temporary output (in the system temp
  directory) and returns it to the caller; source files are not modified.
- The audit chain stores event metadata (time, plugin/policy version, counts,
  elapsed time, input option summary) and a hash chain. It does not store
  conversation text or credentials.

## Retention and deletion

You control all generated files. Delete them at any time from your workspace.
The in-memory market catalog cache expires after ten minutes and disappears
when the host restarts. The plugin has no remote storage and no database.

## Children, tracking, third parties

No tracking pixels, cookies, fingerprinting, advertising or data brokers. The
Market links go to third-party sites (homepages, repositories); their privacy
practices are outside this plugin's control.

## Contact

Use the support/contact channel attached to the marketplace listing where you
obtained the plugin. For vulnerability reports, follow [SECURITY.md](SECURITY.md).
