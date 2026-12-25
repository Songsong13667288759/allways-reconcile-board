# Optional MCP Surface — `mcp/server.py`

Read-only-on-source MCP stdio server for AllWays Reconcile Board. It ships in
every edition, but is **wired up only in the Global edition** via `mcp.json` +
`extensions["ai.workbuddy"].connectors[]`. The Domestic (CN) edition runs
skill-only with zero local-process connectors.

## Run manually

```bash
python3 mcp/server.py
```

The process speaks JSON-RPC 2.0 over stdin/stdout with newline-delimited JSON
(MCP stdio transport, protocol revision `2025-06-18`). It needs only the Python
3 standard library, makes no network requests, and asks for no credentials.
Logs are written to stderr; stdout carries JSON-RPC frames only.

## Tools

| Tool | Source writes | Annotations | Purpose |
|---|---|---|---|
| `six_way_reconcile` | 4 declared report/audit outputs inside the workspace | `readOnlyHint=false`, `destructiveHint=false`, `idempotentHint=true`, `openWorldHint=false` | Run the six-dimension check; optional `save_baseline` / `compare_baseline` |
| `render_dashboard` | `六相符_看板.html` inside the workspace | same as above | Render the self-contained HTML board |
| `verify_audit_chain` | none (strictly read-only) | `readOnlyHint=true` | Verify the chained SHA-256 audit log offline |
| `list_industry_profiles` | none (strictly read-only) | `readOnlyHint=true` | List profiles with honest `verified` / `configured` / `framework` status |

Every tool validates its arguments first: `workspace` must be an existing
absolute directory; `output` must be a plain filename (no path separators);
`industry` and `locale` are restricted to known values. Child processes are
always the bundled scripts in this plugin, invoked with a fixed argv list and
`shell=False`.

## Manual handshake check

```bash
printf '%s\n' \
  '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-06-18"}}' \
  '{"jsonrpc":"2.0","id":2,"method":"tools/list"}' \
  | python3 mcp/server.py
```

## Boundaries

- No writes outside the workspace passed by the caller; no source file edits.
- No platform sync is implied: event-driven auto-persistence still requires
  platform P0 APIs that this server does not have and does not fake.
- The `bilingual` dashboard locale is intentionally not offered here; use
  `zh` or `en`.
