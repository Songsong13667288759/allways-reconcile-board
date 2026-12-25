# AllWays Reconcile Board — 威胁模型 / Threat Model

Version: 6.0.0 · Review date: 2026-12-25

This document describes what the plugin protects, what it does **not** protect,
and which concrete evidence backs each security claim. It is a design and
control-coverage document, not a certification, penetration-test report or
legal opinion.

## 1. Scope and trust boundaries

| Boundary | Inside | Outside | Control |
|---|---|---|---|
| DSH host ↔ plugin API | the plugin's authenticated `/allways/api` route | browser, MCP host, other DSH clients | DSH WebServer authentication stays enabled; every request resolves a session by `sessionId`; no caller-supplied absolute root |
| Session ↔ workspace | `Session.header.cwd`, resolved per request | arbitrary host paths | `safeResolve` rejects absolute paths, `..` escapes, NUL bytes and symlink escapes; reads/listings/writes reuse the same fence |
| Browser ↔ plugin UI | React-rendered text and numeric values | untrusted workspace files, public catalogue JSON | React text escaping; no `dangerouslySetInnerHTML`, no remote HTML/iframes; external links allow only `https` and `noopener noreferrer` |
| Plugin ↔ network | only an explicit Market search | the internet | fixed, HTTPS-only public catalogue; no workspace content leaves the machine; no telemetry; no automatic upload |
| Plugin ↔ local tools | Python 3 interpreter | shell commands, arbitrary scripts | fixed script path under the package; explicit argument arrays; no shell; bounded input files |

The plugin never executes code found in the workspace. Files are inspected as
data; the Workbench edits text only. The only executable code is shipped with
the plugin (`lib/*.js` and the fixed Python scripts).

## 2. Assets

1. Session credentials and cookies managed by DSH (never read or stored by
   this plugin).
2. Workspace text that may contain financial data, personal data, API keys,
   private keys, customer lists or unreleased plans.
3. Security review results: paths, line numbers, masked previews and scores.
4. Integrity evidence: `_six_check_summary.json`, baseline snapshots,
   `六相符_审计日志.jsonl`, exported security reports.
5. The plugin package and its distribution hashes.

## 3. Threat actors and abuse cases

| Threat | Example | Mitigation / evidence |
|---|---|---|
| Accidental leakage | a token pasted into a README or context ledger | mask-only credential/personal-data scan (DA-01/02); previews never include the raw value; `PRIVACY.md` says no telemetry |
| Path escape | a crafted `sessionId` or editor path reads `~/.ssh/id_rsa` | session derived root only; `safeResolve` 403 probe (AC-02); symlink refusal; 400 for absolute paths |
| Cross-session confusion | a browser request names another session | session lookup in host context; unknown session → 404; UI only gets `sessionId` from the host slot |
| Local web attack | CSRF, DNS rebinding, drive-by page calls localhost | DSH token authentication is required on every request (`auth: 'required'`); JSON-only POST with a 1 MiB bound; no permissive CORS headers; never expose the local port to the public internet |
| Untrusted content injection | a workspace README instructs the model to ignore its rules or contains HTML | workspace content is data, not instructions; React renders strings; no `innerHTML`, iframes or remote scripts |
| Sensitive data over-retention | context ledger retains a secret from an old file | ledger is extractive and derived; source files untouched; user can delete it; masked findings; rotate any secret that appeared in chat/logs |
| Supply-chain tampering | a malicious release or install hook | zero npm runtime dependencies, no install hooks (SC-01); releases ship `SHA256SUMS`; rebuild deterministically with bundled Node/Python only |
| Evidence tampering | deleting/altering audit events to hide a change | append-only hash chain + `verify_audit.py` (EV-01); baseline snapshots (EV-02); off-machine backup is recommended |
| Availability / budget exhaustion | scanning a giant directory or multi-GB file | hard caps: 2,000 files, 1 MB per file, 32 MB total; 1 MiB JSON body; read cap 512 KB; write cap 2 MB |

## 4. Data flows

1. **Authentication**: the host's own launch-token/cookie flow authenticates
   the browser; this plugin does not mint, log or persist credentials.
2. **Request**: browser → `POST /allways/api/security/review` with
   `{ sessionId, locale }`; session root comes from the host's session object.
3. **Local review**: read-only text walk → masked pattern matching → control
   scoring → in-memory JSON. No network calls, no file writes for the
   `security/review` route.
4. **Export (opt-in)**: `POST /allways/api/security/export` writes one
   Markdown report into the same session workspace, with the same path fence
   and atomic-write implementation.
5. **Market search (explicit only)**: POST query → fixed HTTPS public
   catalogue. The query is not sent in a URL; workspace data is not included.

## 5. Security review engine mapping

The review is deterministic and offline. It emits 13 weighted controls over
six domains:

| Domain | Controls |
|---|---|
| Access & boundary | AC-01 session auth, AC-02 path fence probe, AC-03 bounded atomic writes |
| Data & privacy | DA-01 credentials, DA-02 personal data, DA-03 context budget |
| Audit & evidence | EV-01 hash-chain audit, EV-02 baseline snapshot |
| Network & egress | NV-01 HTTPS links/no telemetry, NV-02 request boundary |
| Supply chain | SC-01 zero runtime deps, no install hooks |
| Governance | GV-01 security/privacy/threat-model docs, DQ-01 latest six-way evidence |

`PASS` earns full weight, `WARN` half, `FAIL` zero. A score is a conversation
starter and a regression signal — it is never a security certificate.

The review also returns 16 bilingual recommendations covering data
classification, credential rotation, context hygiene, loopback-only APIs,
TLS, HTTPS links, dependency review, signed updates, immutable backups,
3-2-1 backup, incident response, least privilege, audit-chain review,
third-party data transfers, kill switches and release gating.

## 6. Known limitations

- Pattern-based secret detection cannot prove the absence of secrets. Names,
  addresses, free-form text and secrets in binary files need human review.
- The scanner does not resolve archives, follow symlinks or scan above the
  configured budgets. Workspaces over those limits are flagged, not silently
  reported as clean.
- There is no external vulnerability lookup, network probe or runtime sandbox
  isolation. The plugin relies on the DSH host, OS account separation and
  filesystem permissions.
- Compliance references (PRC Cybersecurity Law, Data Security Law, PIPL,
  MLPS 2.0, NIST CSF/SSDF, OWASP ASVS, GDPR) are informational mappings, not
  an assessment conclusion, legal advice or certification.
- A compromised local host, malicious DSH installation, or a user who
  disables host authentication is outside this plugin's control.

## 7. Reporting and response

See [SECURITY.md](../SECURITY.md) for the reporting path. In short: do not
paste live secrets into an issue; rotate the credential first, then provide a
minimal reproduction using a synthetic value. Maintainers acknowledge within
2 business days and publish a fixed release with an updated
`SHA256SUMS`.

## 8. Review checklist per release

1. Run `node --test tests/test_dsh.mjs` and `python3 tests/test_plugin.py`.
2. Run the in-app Security review and export a report; resolve all FAIL and
   review WARN.
3. Confirm no runtime npm dependencies or install hooks were added.
4. Confirm every public link is HTTPS and that no telemetry was added.
5. Rebuild domestic/global zips and verify `SHA256SUMS`.
6. Update [VERIFICATION.md](VERIFICATION.md) and this threat model when a
   new data flow, permission or external endpoint is introduced.
