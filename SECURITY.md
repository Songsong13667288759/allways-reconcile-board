# Security Policy — AllWays Reconcile Board v6.0.0

## Scope

This package is a DeepSeek Harness bundle: a host plugin (`index.js`,
`lib/*.js`), a browser client (`client.js`), and bundled local Python engines
and optional legacy tools. It ships no credentials or certificates.

## Trust model

- The plugin runs with the privileges of the local DSH host process. It is not a
  multi-tenant sandbox or an OS-level boundary.
- `/allways/api/*` is registered on DSH `webServer` with `auth: 'required'`, so
  it inherits the host's login/session protection. It is not bound to a public
  interface by this plugin.
- Browser input is untrusted. Every route validates its method, content type,
  JSON body, session id, workspace path, enum and numeric bounds on the host.
- File operations are confined to the current conversation's `cwd`
  (`session.header.cwd`). The browser cannot choose an arbitrary root path.
- Symlinks, `..`, absolute paths, NUL bytes and paths that resolve outside the
  cwd are rejected with an HTTP error.

## Controls implemented in v6

| Area | Control |
|---|---|
| Authentication | API prefix registered with DSH `auth: 'required'`; no API key or secret inside the package |
| Path safety | Normalize → `realpath` → containment check with path separator; reject symlinks/non-regular files |
| Size limits | Workspace read 512 KiB, write 2 MiB, JSON body size limit, catalog response < 64 MB, budget clamp 400–40000 |
| Process execution | `execFile` with fixed bundled script paths and argv; `shell: false`; industry and locale are allow-listed |
| No dynamic code | No `eval`/`new Function` in host code; client uses React without remote imports |
| Output escaping | React text rendering; Markdown/dashboard files written by existing Python engines; no `innerHTML` with user content in the v6 UI |
| Auditability | Existing SHA-256 hash-chained audit log; verification is an explicit user action |
| Security review (v6) | Offline deterministic pattern + boundary review over the session cwd; secret findings are masked before display/export; 2,000-file / 1 MB-file / 32 MB-total / 60-finding caps; explicit export only; not a certification or penetration test (`docs/THREAT_MODEL.md`) |
| Network | Market search only; fixed HTTPS catalog sources; no telemetry; query and files never sent |
| Dependencies | No third-party runtime npm dependencies; Python uses standard library only |

## Known boundaries

- The bundled Python scripts are local code, not a sandbox. Their own CLI
  features and optional legacy tools are documented in the repository; use them
  only on data you trust.
- DSH `tokenMeter` reading is optional; absent readings degrade to a message.
- Market search relies on public CDN availability and the correctness of the
  community-maintained catalog. The plugin validates shape but does not audit
  upstream plugins. It does not install anything.
- The `music` industry profile is the only one validated on real data; the
  other profiles are configured, not field-verified. This is surfaced in the UI.
- The package has been exercised on DSH 0.3.0-rc.5 on macOS. Windows/Linux hosts
  are designed for but not directly tested here.

## Responsible disclosure

Report suspected vulnerabilities privately through the support channel attached
to the marketplace listing. Include the plugin version, affected route or tool,
reproduction steps with synthetic data, and expected vs observed impact. Do not
include real user data or credentials. Security fixes follow SemVer and are
recorded in `CHANGELOG.md`.

## Supported versions

| Version | Support |
|---|---|
| 6.0.x | Current — security review + security and functional fixes |
| 5.0.x | Previous — supported for upgrade |
| 4.x and earlier | Legacy, unsupported |
