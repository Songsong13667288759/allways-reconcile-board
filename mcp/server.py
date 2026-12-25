#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Read-only MCP stdio server for AllWays Reconcile Board v6.0.0.

Transport: JSON-RPC 2.0 over stdin/stdout, newline-delimited JSON (MCP stdio
transport, protocol revision 2025-06-18). Zero third-party dependencies, zero
network calls, zero credentials.

Tools (all local, all bounded to the workspace the caller passes):
  - six_way_reconcile     : run the six-dimension check (writes only declared outputs)
  - render_dashboard      : render the self-contained HTML dashboard
  - verify_audit_chain    : verify the chained SHA-256 audit log offline
  - list_industry_profiles: list built-in industry profiles and their status

The server spawns only the bundled scripts in this plugin with a fixed argv
list (no shell). Logs go to stderr; stdout carries JSON-RPC frames only.
"""
import json
import os
import re
import subprocess
import sys

SERVER_NAME = "six-way-reconcile"
SERVER_VERSION = "6.0.0"
DEFAULT_PROTOCOL = "2025-06-18"

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SCRIPTS = os.path.join(ROOT, "skills", "six-way-reconcile-dashboard", "scripts")
PROFILES = os.path.join(ROOT, "profiles", "industries.json")
INDUSTRY_KEY = re.compile(r"^[a-z0-9][a-z0-9_-]{0,31}$")
TIMEOUT_S = 600

WRITE_ANNOTATIONS = {
    "readOnlyHint": False,
    "destructiveHint": False,
    "idempotentHint": True,
    "openWorldHint": False,
}
READ_ANNOTATIONS = {
    "readOnlyHint": True,
    "destructiveHint": False,
    "idempotentHint": True,
    "openWorldHint": False,
}

TOOLS = [
    {
        "name": "six_way_reconcile",
        "title": "Six-way reconciliation check",
        "description": (
            "Run a local, six-dimension reconciliation on a workspace directory "
            "(connection, entity index, asset integrity, reports, scope layers, "
            "ownership & compliance). Writes only the four declared report/audit "
            "outputs inside the workspace; never modifies source files; no network. "
            "Pass save_baseline=true to snapshot this run, compare_baseline=true to "
            "report drift against the previous snapshot. Returns exit code, verdict "
            "counts and the per-dimension table."
        ),
        "inputSchema": {
            "type": "object",
            "properties": {
                "workspace": {"type": "string", "description": "Absolute path of the workspace directory to reconcile."},
                "industry": {"type": "string", "default": "auto",
                             "description": "Industry profile key, 'universal', or 'auto' (default)."},
                "deep": {"type": "boolean", "default": False,
                         "description": "Also compute and compare SHA-256 digests (slower)."},
                "strict": {"type": "boolean", "default": False,
                           "description": "Treat WARN as a non-zero exit (CI gate)."},
                "locale": {"type": "string", "enum": ["en", "zh"], "default": "en"},
                "format": {"type": "string", "enum": ["md", "csv", "json"], "default": "md"},
                "save_baseline": {"type": "boolean", "default": False},
                "compare_baseline": {"type": "boolean", "default": False},
                "no_audit": {"type": "boolean", "default": False}
            },
            "required": ["workspace"],
            "additionalProperties": False
        },
        "annotations": dict(WRITE_ANNOTATIONS, title="Six-way reconciliation check"),
    },
    {
        "name": "render_dashboard",
        "title": "Render HTML reconcile board",
        "description": (
            "Render a self-contained HTML dashboard from the latest reconciliation "
            "summary in the workspace (no external fonts, scripts or CDN). Requires "
            "six_way_reconcile to have run first. Writes only 六相符_看板.html."
        ),
        "inputSchema": {
            "type": "object",
            "properties": {
                "workspace": {"type": "string", "description": "Absolute path of the workspace directory."},
                "locale": {"type": "string", "enum": ["zh", "en", "bilingual"], "default": "en"},
                "output": {"type": "string", "description": "Output HTML filename inside the workspace.",
                           "default": "六相符_看板.html"}
            },
            "required": ["workspace"],
            "additionalProperties": False
        },
        "annotations": dict(WRITE_ANNOTATIONS, title="Render HTML reconcile board"),
    },
    {
        "name": "verify_audit_chain",
        "title": "Verify audit hash chain",
        "description": (
            "Verify offline that the chained SHA-256 audit log "
            "(六相符_审计日志.jsonl) is intact and ordered. Strictly read-only. "
            "Returns intact=true/false plus the verifier message."
        ),
        "inputSchema": {
            "type": "object",
            "properties": {
                "workspace": {"type": "string", "description": "Absolute path of the workspace directory."}
            },
            "required": ["workspace"],
            "additionalProperties": False
        },
        "annotations": dict(READ_ANNOTATIONS, title="Verify audit hash chain"),
    },
    {
        "name": "list_industry_profiles",
        "title": "List industry profiles",
        "description": (
            "List the built-in cross-industry profiles with their entity key and "
            "verification status: 'verified' (backed by real reconciled data, "
            "currently music only), 'configured' (untested), or 'framework' for "
            "the universal fallback. Read-only."
        ),
        "inputSchema": {"type": "object", "properties": {}, "additionalProperties": False},
        "annotations": dict(READ_ANNOTATIONS, title="List industry profiles"),
    },
]

TOOL_NAMES = {t["name"] for t in TOOLS}


def _log(*parts):
    print("[six-way-mcp]", *parts, file=sys.stderr)


def _workspace(args, key="workspace"):
    raw = args.get(key)
    if not isinstance(raw, str) or not raw.strip():
        raise ValueError("'workspace' is required and must be a non-empty absolute path")
    path = os.path.abspath(os.path.expanduser(raw.strip()))
    if not os.path.isdir(path):
        raise ValueError(f"workspace does not exist or is not a directory: {path}")
    return path


def _run(argv):
    """Run a bundled script with a fixed argv list (no shell), return (rc, text)."""
    proc = subprocess.run(argv, capture_output=True, text=True, timeout=TIMEOUT_S,
                          shell=False, cwd=ROOT)
    text = (proc.stdout or "") + (proc.stderr or "")
    return proc.returncode, text.strip()


def _result(text, is_error=False):
    return {"content": [{"type": "text", "text": text}], "isError": bool(is_error)}


def tool_six_way_reconcile(args):
    ws = _workspace(args)
    cmd = [sys.executable, os.path.join(SCRIPTS, "six_check.py"), ws]
    industry = args.get("industry", "auto")
    if industry != "auto":
        if not isinstance(industry, str) or (industry != "universal" and not INDUSTRY_KEY.match(industry)):
            raise ValueError("'industry' must be 'auto', 'universal' or a lowercase profile key")
        cmd += ["--industry", industry]
    for flag, name in (("--deep", "deep"), ("--strict", "strict"),
                       ("--save-baseline", "save_baseline"),
                       ("--compare-baseline", "compare_baseline"),
                       ("--no-audit", "no_audit")):
        if args.get(name):
            cmd.append(flag)
    locale = args.get("locale", "en")
    if locale not in ("en", "zh"):
        raise ValueError("'locale' must be 'en' or 'zh'")
    cmd += ["--locale", locale]
    fmt = args.get("format", "md")
    if fmt not in ("md", "csv", "json"):
        raise ValueError("'format' must be 'md', 'csv' or 'json'")
    cmd += ["--format", fmt]

    rc, text = _run(cmd)
    summary = {}
    summary_p = os.path.join(ws, "_six_check_summary.json")
    if os.path.isfile(summary_p):
        try:
            with open(summary_p, encoding="utf-8") as f:
                data = json.load(f)
            summary = {k: data.get(k) for k in (
                "plugin_version", "industry", "industry_status", "summary",
                "pass", "warn", "fail", "elapsed", "baseline", "rows")}
        except ValueError:
            summary = {}
    body = text + "\n\nexit_code=" + str(rc)
    structured = {"exit_code": rc}
    structured.update(summary)
    return {
        "content": [{"type": "text", "text": body}],
        "structuredContent": structured,
        "isError": rc == 2,
    }


def tool_render_dashboard(args):
    ws = _workspace(args)
    locale = args.get("locale", "en")
    if locale not in ("zh", "en", "bilingual"):
        raise ValueError("'locale' must be 'zh', 'en' or 'bilingual'")
    output = args.get("output", "六相符_看板.html")
    if not isinstance(output, str) or not output.strip() or os.path.basename(output) != output:
        raise ValueError("'output' must be a plain filename inside the workspace")
    rc, text = _run([sys.executable, os.path.join(SCRIPTS, "render_dashboard.py"), ws,
                     "--locale", locale, "--output", output])
    return {"content": [{"type": "text", "text": text + "\nexit_code=" + str(rc)}],
            "isError": rc != 0}


def tool_verify_audit_chain(args):
    ws = _workspace(args)
    rc, text = _run([sys.executable, os.path.join(SCRIPTS, "verify_audit.py"), ws])
    return {"content": [{"type": "text", "text": text}],
            "structuredContent": {"intact": rc == 0, "exit_code": rc},
            "isError": False}


def tool_list_industry_profiles(_args):
    with open(PROFILES, encoding="utf-8") as f:
        data = json.load(f)
    unis = data.get("universal", {})
    out = {
        "framework": {
            "key": "universal", "label": unis.get("label"), "status": unis.get("status", "framework"),
            "entityKey": unis.get("entityKey"),
        },
        "industries": [
            {"key": k, "label": v.get("label"), "labelEn": v.get("labelEn"),
             "status": v.get("status", "configured"), "entityKey": v.get("entityKey")}
            for k, v in data.get("industries", {}).items()
        ],
        "honestLabelRule": "Only 'verified' profiles have real reconciled evidence (music today); "
                           "'configured' profiles are untested and must never be reported as verified.",
    }
    return {"content": [{"type": "text", "text": json.dumps(out, ensure_ascii=False, indent=2)}],
            "structuredContent": out, "isError": False}


HANDLERS = {
    "six_way_reconcile": tool_six_way_reconcile,
    "render_dashboard": tool_render_dashboard,
    "verify_audit_chain": tool_verify_audit_chain,
    "list_industry_profiles": tool_list_industry_profiles,
}


def _error(msg_id, code, message):
    return {"jsonrpc": "2.0", "id": msg_id, "error": {"code": code, "message": message}}


def handle(message):
    """Handle one decoded JSON-RPC message; return a response dict or None."""
    if not isinstance(message, dict) or message.get("jsonrpc") != "2.0" or "method" not in message:
        return _error(message.get("id") if isinstance(message, dict) else None,
                      -32600, "Invalid Request")
    msg_id = message.get("id")
    method = message.get("method")
    params = message.get("params") if isinstance(message.get("params"), dict) else {}
    is_notification = "id" not in message

    if method == "initialize":
        proto = params.get("protocolVersion")
        result = {
            "protocolVersion": proto if isinstance(proto, str) and proto else DEFAULT_PROTOCOL,
            "capabilities": {"tools": {"listChanged": False}},
            "serverInfo": {"name": SERVER_NAME, "title": "AllWays Reconcile Board",
                           "version": SERVER_VERSION},
            "instructions": (
                "Local, read-only-on-source reconciliation server. Call "
                "six_way_reconcile on an absolute workspace path, then "
                "render_dashboard to produce the HTML board. Never claim platform-side "
                "auto-sync: event-driven persistence requires platform APIs that this "
                "server does not have. Industry profiles labelled 'configured' are "
                "untested; only 'verified' profiles have real evidence."
            ),
        }
        return None if is_notification else {"jsonrpc": "2.0", "id": msg_id, "result": result}
    if method == "notifications/initialized":
        return None
    if method == "ping":
        return None if is_notification else {"jsonrpc": "2.0", "id": msg_id, "result": {}}
    if method == "tools/list":
        result = {"tools": TOOLS}
        return None if is_notification else {"jsonrpc": "2.0", "id": msg_id, "result": result}
    if method == "tools/call":
        name = params.get("name")
        arguments = params.get("arguments") if isinstance(params.get("arguments"), dict) else {}
        if name not in HANDLERS:
            return None if is_notification else _error(msg_id, -32602, f"unknown tool: {name}")
        try:
            result = HANDLERS[name](arguments)
        except ValueError as exc:
            result = {"content": [{"type": "text", "text": f"invalid arguments: {exc}"}],
                      "isError": True}
        except subprocess.TimeoutExpired:
            result = {"content": [{"type": "text", "text": "tool timed out"}], "isError": True}
        except Exception as exc:  # never leak a stack trace to the client
            _log("tool error:", type(exc).__name__, str(exc))
            result = {"content": [{"type": "text", "text": f"tool error: {type(exc).__name__}"}],
                      "isError": True}
        return None if is_notification else {"jsonrpc": "2.0", "id": msg_id, "result": result}
    return None if is_notification else _error(msg_id, -32601, f"method not found: {method}")


def main():
    _log("starting", SERVER_NAME, SERVER_VERSION, "root=" + ROOT)
    for raw in sys.stdin.buffer:
        line = raw.decode("utf-8-sig", errors="replace").strip()
        if not line:
            continue
        try:
            message = json.loads(line)
        except ValueError:
            response = _error(None, -32700, "Parse error")
        else:
            response = handle(message)
        if response is not None:
            sys.stdout.write(json.dumps(response, ensure_ascii=False) + "\n")
            sys.stdout.flush()


if __name__ == "__main__":
    main()
