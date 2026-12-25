#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Context composition inspector.

Capability class: context dashboard (comparable to DSH ecosystem plugins such as
dsh-context). Independent Python standard-library implementation for AllWays
Reconcile Board; no third-party code is bundled and no affiliation is claimed.

Shows what a context bundle is actually made of: file count, characters,
estimated tokens and share per category, biggest contributors, budget fit,
reconciliation verdict and audit actors, plus snapshot-to-snapshot evolution.

Read-only on the inspected workspace; writes only the declared outputs you ask
for (--out, --json, --save-snapshot).

Usage:
    python3 ctx_inspect.py <workspace> [--paths ...] [--budget 100000]
                           [--format md|json] [--out FILE] [--json FILE]
                           [--save-snapshot] [--compare]

Exit codes: 0 ok; 2 workspace missing.
"""
import argparse
import datetime
import json
import os
import re
import sys

SCHEMA = "allways-context-inspect/1"
PLUGIN_VERSION = "6.0.0"
SNAPSHOT = "_ctx_snapshot.json"
CJK = re.compile(r"[\u4e00-\u9fff\u3400-\u4dbf]")
ASCII_WORD = re.compile(r"[A-Za-z0-9_][A-Za-z0-9_./:%+\-]*")
TEXT_EXTS = {".md", ".txt", ".py", ".json", ".jsonl", ".csv", ".tsv", ".html", ".svg", ".yml", ".yaml", ".log"}
SKIP_DIRS = {".git", "__pycache__", "node_modules", ".workbuddy"}
SELF_FILES = {"_ctx_snapshot.json", "_ctx_inspect.json"}

CATEGORY_RULES = (
    ("rules", ("skill.md", "plugin.json", "mcp.json", "cli.json", "schema", "contract")),
    ("references", ("references/", "reference/", "guide", "readme", "changelog", "terms", "policy")),
    ("scripts", (".py",)),
    ("data", (".json", ".jsonl", ".csv", ".tsv")),
    ("assets", (".wav", ".mp3", ".png", ".jpg", ".jpeg", ".svg", ".mp4", ".pdf", ".zip", ".flac")),
    ("docs", (".md", ".txt")),
)


def est_tokens_text(text):
    if not text:
        return 0
    cjk = len(CJK.findall(text))
    rest = CJK.sub(" ", text)
    ascii_chars = sum(len(w) for w in ASCII_WORD.findall(rest))
    return cjk + (ascii_chars + 3) // 4


def classify(rel):
    low = rel.lower()
    for cat, cues in CATEGORY_RULES:
        if any(cue in low for cue in cues):
            return cat
    return "other"


def gather(workspace, paths, exclude):
    targets = []
    for p in paths or ["."]:
        full = os.path.abspath(os.path.join(workspace, os.path.expanduser(p)))
        if os.path.isfile(full):
            targets.append(full)
        elif os.path.isdir(full):
            for root, dirs, names in os.walk(full):
                dirs[:] = sorted(d for d in dirs if d not in SKIP_DIRS)
                for n in sorted(names):
                    targets.append(os.path.join(root, n))
    files, seen = [], set()
    for full in sorted(set(targets)):
        rel = os.path.relpath(full, workspace).replace(os.sep, "/")
        if rel.startswith("..") or rel in SELF_FILES or os.path.basename(rel) in SELF_FILES:
            continue
        if any(rel == ex or rel.startswith(ex.rstrip("/") + "/") for ex in exclude):
            continue
        real = os.path.realpath(full)
        if real in seen:
            continue
        seen.add(real)
        ext = os.path.splitext(rel)[1].lower()
        size = os.path.getsize(full)
        tokens = 0
        chars = 0
        if ext in TEXT_EXTS and size <= 4 * 1024 * 1024:
            try:
                with open(full, encoding="utf-8", errors="ignore") as f:
                    txt = f.read()
                chars = len(txt)
                tokens = est_tokens_text(txt)
            except OSError:
                pass
        files.append({"path": rel, "category": classify(rel), "bytes": size,
                      "chars": chars, "est_tokens": tokens, "ext": ext or "(none)"})
    return files


def load_optional_json(path):
    try:
        with open(path, encoding="utf-8") as f:
            return json.load(f)
    except (OSError, ValueError):
        return None


def audit_summary(workspace):
    path = os.path.join(workspace, "六相符_审计日志.jsonl")
    if not os.path.isfile(path):
        return None
    actors, tools, count, last = {}, {}, 0, ""
    with open(path, encoding="utf-8") as f:
        for line in f:
            line = line.strip()
            if not line:
                continue
            try:
                ev = json.loads(line)
            except ValueError:
                continue
            count += 1
            actor = str(ev.get("actor", "unknown"))
            tool = str(ev.get("tool", "unknown"))
            actors[actor] = actors.get(actor, 0) + 1
            tools[tool] = tools.get(tool, 0) + 1
            last = str(ev.get("ts", last))
    return {"events": count, "actors": actors, "tools": tools, "lastTs": last}


def build(workspace, paths, budget, exclude):
    files = gather(workspace, paths, exclude)
    cats = {}
    for f in files:
        c = cats.setdefault(f["category"], {"files": 0, "bytes": 0, "chars": 0, "est_tokens": 0})
        c["files"] += 1
        c["bytes"] += f["bytes"]
        c["chars"] += f["chars"]
        c["est_tokens"] += f["est_tokens"]
    total_tokens = sum(f["est_tokens"] for f in files)
    total_bytes = sum(f["bytes"] for f in files)
    for c in cats.values():
        c["share"] = round(c["est_tokens"] * 100.0 / total_tokens, 1) if total_tokens else 0.0
    top = sorted(files, key=lambda f: (-f["est_tokens"], f["path"]))[:10]
    ext = {}
    for f in files:
        e = ext.setdefault(f["ext"], {"files": 0, "bytes": 0})
        e["files"] += 1
        e["bytes"] += f["bytes"]
    six = load_optional_json(os.path.join(workspace, "_six_check_summary.json"))
    verdict = None
    if isinstance(six, dict):
        verdict = {"summary": six.get("summary"), "pass": six.get("pass"), "warn": six.get("warn"),
                   "fail": six.get("fail"), "industry": six.get("industry"),
                   "industry_status": six.get("industry_status"),
                   "baseline": six.get("baseline") or None}
    return {
        "schema": SCHEMA, "plugin_version": PLUGIN_VERSION, "workspace": workspace,
        "budget": budget,
        "total": {"files": len(files), "bytes": total_bytes, "est_tokens": total_tokens,
                  "budgetShare": round(total_tokens * 100.0 / budget, 1) if budget else None,
                  "withinBudget": total_tokens <= budget},
        "categories": dict(sorted(cats.items())),
        "topFiles": top,
        "extensions": dict(sorted(ext.items())),
        "verdict": verdict,
        "audit": audit_summary(workspace),
        "files": files,
    }


def snapshot_of(report):
    return {"schema": "allways-context-snapshot/1", "checked_at":
            datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
            "budget": report["budget"], "total": report["total"],
            "categories": report["categories"],
            "files": {f["path"]: {"est_tokens": f["est_tokens"], "bytes": f["bytes"]} for f in report["files"]}}


def compare_snapshots(old, new):
    old_files = old.get("files", {})
    new_files = {f["path"]: {"est_tokens": f["est_tokens"], "bytes": f["bytes"]} for f in new["files"]}
    added = sorted(set(new_files) - set(old_files))
    removed = sorted(set(old_files) - set(new_files))
    grown, shrunk = [], []
    for path in sorted(set(old_files) & set(new_files)):
        delta = new_files[path]["est_tokens"] - int(old_files[path].get("est_tokens", 0))
        if delta > 0:
            grown.append({"path": path, "deltaTokens": delta})
        elif delta < 0:
            shrunk.append({"path": path, "deltaTokens": delta})
    return {"comparedTo": old.get("checked_at"), "added": added, "removed": removed,
            "grown": grown, "shrunk": shrunk,
            "deltaTokens": new["total"]["est_tokens"] - int(old.get("total", {}).get("est_tokens", 0)),
            "deltaFiles": len(new_files) - len(old_files)}


def render_md(r, locale, drift):
    zh = locale == "zh"
    t = r["total"]
    L = []
    if zh:
        L += ["# 上下文构成透视（" + SCHEMA + "）", "",
              f"> 工作区 `{r['workspace']}` · 预算 {r['budget']} tokens · 估算占用 {t['est_tokens']} tokens（{t['budgetShare']}%）· "
              f"{'预算内' if t['withinBudget'] else '超出预算'} · {t['files']} 个文件 / {t['bytes']} 字节", "",
              "## 分类占用", "", "| 分类 | 文件数 | 字符 | 估算 tokens | 占比 |", "|---|---|---|---|---|"]
        for name, c in r["categories"].items():
            L.append(f"| {name} | {c['files']} | {c['chars']} | {c['est_tokens']} | {c['share']}% |")
        L += ["", "## 占用最高的文件", "", "| 文件 | 分类 | 字节 | 估算 tokens |", "|---|---|---|---|"]
        for f in r["topFiles"]:
            L.append(f"| {f['path']} | {f['category']} | {f['bytes']} | {f['est_tokens']} |")
        if r["verdict"]:
            v = r["verdict"]
            L += ["", "## 最近一次六相符核对", "",
                  f"- 结论：{v['summary']}（PASS {v['pass']} / WARN {v['warn']} / FAIL {v['fail']}），行业 `{v['industry']}`，状态 `{v['industry_status']}`"]
            if v["baseline"] and v["baseline"].get("compared"):
                L.append(f"- 基线漂移：新增 FAIL {len(v['baseline'].get('new_fail', []))} / 新增 WARN {len(v['baseline'].get('new_warn', []))} / 已消除 {len(v['baseline'].get('resolved', []))}")
        if r["audit"]:
            a = r["audit"]
            L += ["", "## 审计主体与工具（多主体视图）", "",
                  f"- 事件数 {a['events']} · 最近时间 {a['lastTs']}",
                  f"- 主体：{', '.join(f'{k}×{v}' for k, v in a['actors'].items()) or '—'}",
                  f"- 工具：{', '.join(f'{k}×{v}' for k, v in a['tools'].items()) or '—'}"]
        if drift:
            growth = ", ".join("{0} (+{1})".format(g["path"], g["deltaTokens"]) for g in drift["grown"][:5]) or ("无" if zh else "none")
            L += ["", "## 相对上次快照的变化", "",
                  f"- 对比快照：{drift['comparedTo']}；tokens 变化 {drift['deltaTokens']:+d}，文件数变化 {drift['deltaFiles']:+d}",
                  f"- 新增文件：{', '.join(drift['added'][:8]) or '无'}",
                  f"- 移除文件：{', '.join(drift['removed'][:8]) or '无'}",
                  f"- 增长最大：{growth}"]
        L += ["", "边界：token 为确定性估算（CJK 字符计 1、ASCII 每 4 字符计 1），非目标模型分词器实测值；二进制文件只计字节不计 token。", ""]
    else:
        L += ["# Context Composition Inspector (" + SCHEMA + ")", "",
              f"> Workspace `{r['workspace']}` · budget {r['budget']} tokens · est. usage {t['est_tokens']} tokens ({t['budgetShare']}%) · "
              f"{'within budget' if t['withinBudget'] else 'over budget'} · {t['files']} files / {t['bytes']} bytes", "",
              "## Usage by category", "", "| Category | Files | Chars | Est. tokens | Share |", "|---|---|---|---|---|"]
        for name, c in r["categories"].items():
            L.append(f"| {name} | {c['files']} | {c['chars']} | {c['est_tokens']} | {c['share']}% |")
        L += ["", "## Largest contributors", "", "| File | Category | Bytes | Est. tokens |", "|---|---|---|---|"]
        for f in r["topFiles"]:
            L.append(f"| {f['path']} | {f['category']} | {f['bytes']} | {f['est_tokens']} |")
        if r["verdict"]:
            v = r["verdict"]
            L += ["", "## Latest six-way verdict", "",
                  f"- {v['summary']} (PASS {v['pass']} / WARN {v['warn']} / FAIL {v['fail']}), industry `{v['industry']}`, status `{v['industry_status']}`"]
        if r["audit"]:
            a = r["audit"]
            L += ["", "## Audit actors and tools", "",
                  f"- {a['events']} events · last {a['lastTs']}",
                  f"- actors: {', '.join(f'{k}x{v}' for k, v in a['actors'].items()) or '—'}",
                  f"- tools: {', '.join(f'{k}x{v}' for k, v in a['tools'].items()) or '—'}"]
        if drift:
            growth = ", ".join("{0} (+{1})".format(g["path"], g["deltaTokens"]) for g in drift["grown"][:5]) or "none"
            L += ["", "## Change versus previous snapshot", "",
                  f"- Compared to {drift['comparedTo']}; token delta {drift['deltaTokens']:+d}, file delta {drift['deltaFiles']:+d}",
                  f"- Added: {', '.join(drift['added'][:8]) or 'none'}",
                  f"- Removed: {', '.join(drift['removed'][:8]) or 'none'}",
                  f"- Largest growth: {growth}"]
        L += ["", "Boundary: token counts are deterministic estimates (1 per CJK character, 1 per 4 ASCII characters), not a target model tokenizer; binaries are counted in bytes only.", ""]
    return "\n".join(L)


def main():
    ap = argparse.ArgumentParser(description="Context composition inspector")
    ap.add_argument("workspace", nargs="?", default=".")
    ap.add_argument("--paths", nargs="*", help="Sub-paths inside the workspace to inspect (default: whole workspace)")
    ap.add_argument("--exclude", nargs="*", default=[], help="Relative paths to exclude")
    ap.add_argument("--budget", type=int, default=100000)
    ap.add_argument("--locale", choices=("zh", "en"), default="zh")
    ap.add_argument("--format", choices=("md", "json"), default="md")
    ap.add_argument("--out", help="Write the Markdown report to this file")
    ap.add_argument("--json", dest="json_out", help="Write the JSON report to this file")
    ap.add_argument("--save-snapshot", action="store_true", help=f"Write {SNAPSHOT} in the workspace")
    ap.add_argument("--compare", action="store_true", help="Compare with the saved snapshot")
    A = ap.parse_args()
    workspace = os.path.abspath(A.workspace)
    if not os.path.isdir(workspace):
        print(f"ERROR: workspace not found: {workspace}", file=sys.stderr)
        return 2
    report = build(workspace, A.paths, A.budget, A.exclude)
    snap_path = os.path.join(workspace, SNAPSHOT)
    drift = None
    if A.compare and os.path.isfile(snap_path):
        old = load_optional_json(snap_path)
        if isinstance(old, dict) and "files" in old:
            drift = compare_snapshots(old, report)
            report["drift"] = drift
    if A.format == "json":
        text = json.dumps(report, ensure_ascii=False, indent=2) + "\n"
    else:
        text = render_md(report, A.locale, drift)
    if A.out:
        with open(os.path.abspath(A.out), "w", encoding="utf-8") as f:
            f.write(text if A.format == "md" else render_md(report, A.locale, drift))
    if A.json_out:
        with open(os.path.abspath(A.json_out), "w", encoding="utf-8") as f:
            f.write(json.dumps(report, ensure_ascii=False, indent=2) + "\n")
    if A.save_snapshot:
        with open(snap_path, "w", encoding="utf-8") as f:
            f.write(json.dumps(snapshot_of(report), ensure_ascii=False, indent=2) + "\n")
    if not A.out and A.format == "md":
        sys.stdout.write(text)
    t = report["total"]
    print(f"CTX-INSPECT files={t['files']} tokens={t['est_tokens']} budget={A.budget} "
          f"within={'yes' if t['withinBudget'] else 'no'} drift={'yes' if drift else 'no'}", file=sys.stderr)
    return 0


if __name__ == "__main__":
    sys.exit(main())
