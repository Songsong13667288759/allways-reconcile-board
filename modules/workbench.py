#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Offline sidebar workbench builder.

Capability class: sidebar workbench with file preview, reconciliation view,
audit trail, Git panel and third-party tab registration (comparable to DSH
ecosystem plugins such as Better Sidebar). Independent implementation for
AllWays Reconcile Board: one self-contained HTML file, no network resources,
no terminal execution; no third-party code is bundled and no affiliation is
claimed.

Tabs produced:
  overview   workspace stats + latest six-way verdict
  files      file tree with inline text preview (bounded by --embed-limit)
  reconcile  six-way rows and baseline drift from _six_check_summary.json
  audit      last 20 chained audit events
  git        branch, last 5 commits, status (read-only git commands)
  ext        third-party tabs registered in sidebar.tabs.json

Usage:
    python3 workbench.py <workspace> [--out 工作台侧栏.html] [--max-files 2000]
                         [--embed-limit 16384] [--locale zh|en]

Exit codes: 0 ok; 2 workspace missing or output outside workspace.
"""
import argparse
import datetime
import json
import os
import subprocess
import sys

PLUGIN_VERSION = "6.0.0"
TEXT_EXTS = {".md", ".txt", ".py", ".json", ".jsonl", ".csv", ".tsv", ".html", ".svg",
             ".yml", ".yaml", ".log", ".ini", ".cfg", ".sql", ".css", ".js", ".sh"}
SKIP_DIRS = {".git", "__pycache__", "node_modules", ".workbuddy"}
MAX_PREVIEW_CHARS = 4000
MAX_EXT_TABS = 20


def run_git(base, argv):
    try:
        proc = subprocess.run(["git", "-C", base] + argv, capture_output=True, text=True,
                              timeout=10, shell=False)
        return proc.returncode, proc.stdout.strip()
    except (OSError, subprocess.SubprocessError):
        return -1, ""


def git_panel(base):
    code, inside = run_git(base, ["rev-parse", "--is-inside-work-tree"])
    if code != 0 or inside != "true":
        return {"repo": False}
    _, branch = run_git(base, ["branch", "--show-current"])
    _, log = run_git(base, ["log", "-5", "--pretty=%h|%ad|%s", "--date=short"])
    _, status = run_git(base, ["status", "--porcelain"])
    commits = []
    for line in log.splitlines():
        parts = line.split("|", 2)
        if len(parts) == 3:
            commits.append({"hash": parts[0], "date": parts[1], "subject": parts[2]})
    changes = []
    for line in status.splitlines()[:60]:
        if len(line) >= 3:
            changes.append({"code": line[:2].strip() or "?", "path": line[3:]})
    return {"repo": True, "branch": branch or "(detached)", "commits": commits,
            "status": changes, "dirty": bool(changes)}


def load_json(path):
    try:
        with open(path, encoding="utf-8") as f:
            return json.load(f)
    except (OSError, ValueError):
        return None


def load_ext_tabs(base):
    path = os.path.join(base, "sidebar.tabs.json")
    raw = load_json(path)
    tabs = []
    if isinstance(raw, list):
        for i, item in enumerate(raw[:MAX_EXT_TABS]):
            if not isinstance(item, dict):
                continue
            title = str(item.get("title", ""))[:80] or f"Tab {i + 1}"
            kind = "link" if item.get("kind") == "link" else "text"
            entry = {"title": title, "kind": kind}
            if kind == "link":
                href = str(item.get("href", ""))
                entry["href"] = href if href.startswith(("http://", "https://")) else ""
            else:
                entry["content"] = str(item.get("content", ""))[:20000]
            tabs.append(entry)
    return tabs


def collect_files(base, out_path, max_files):
    rows = []
    out_real = os.path.realpath(out_path)
    for root, dirs, names in os.walk(base):
        dirs[:] = sorted(d for d in dirs if d not in SKIP_DIRS)
        for name in sorted(names):
            full = os.path.join(root, name)
            if os.path.realpath(full) == out_real:
                continue
            rel = os.path.relpath(full, base).replace(os.sep, "/")
            try:
                size = os.path.getsize(full)
            except OSError:
                continue
            rows.append((rel, full, size))
            if len(rows) >= max_files:
                return rows
    return rows


def build_data(base, out_path, max_files, embed_limit):
    files = []
    for rel, full, size in collect_files(base, out_path, max_files):
        ext = os.path.splitext(rel)[1].lower()
        preview = None
        if ext in TEXT_EXTS and 0 < size <= embed_limit:
            try:
                with open(full, encoding="utf-8", errors="ignore") as f:
                    preview = f.read(MAX_PREVIEW_CHARS)
            except OSError:
                preview = None
        files.append({"path": rel, "size": size, "ext": ext or "(none)", "preview": preview})
    audit = []
    audit_path = os.path.join(base, "六相符_审计日志.jsonl")
    if os.path.isfile(audit_path):
        with open(audit_path, encoding="utf-8", errors="ignore") as f:
            lines = [ln for ln in f if ln.strip()]
        for line in lines[-20:]:
            try:
                ev = json.loads(line)
            except ValueError:
                continue
            audit.append({"seq": ev.get("seq"), "ts": ev.get("ts"), "actor": ev.get("actor"),
                          "tool": ev.get("tool"), "plugin": ev.get("plugin_version"),
                          "hash": str(ev.get("hash", ""))[:12],
                          "summary": str((ev.get("output") or {}).get("summary", ""))})
    summary = load_json(os.path.join(base, "_six_check_summary.json"))
    if isinstance(summary, dict):
        summary = {k: summary.get(k) for k in ("summary", "pass", "warn", "fail", "elapsed",
                                               "industry", "industry_label", "industry_status",
                                               "checked_at", "rows", "baseline")}
    total_bytes = sum(f["size"] for f in files)
    return {
        "pluginVersion": PLUGIN_VERSION,
        "generatedAt": datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
        "workspace": base,
        "stats": {"files": len(files), "bytes": total_bytes,
                  "fileCap": max_files, "truncated": len(files) >= max_files},
        "files": files,
        "summary": summary if isinstance(summary, dict) else None,
        "audit": audit,
        "git": git_panel(base),
        "extTabs": load_ext_tabs(base),
    }


HTML = r"""<!DOCTYPE html>
<html lang="__LANG__"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>__TITLE__</title>
<style>
:root{--bg:#0F172A;--panel:#111C33;--line:#1E2A44;--ink:#E2E8F0;--muted:#94A3B8;--blue:#2563EB;--ok:#00A87A;--warn:#D97706;--bad:#DC2626;--soft:#F8FAFC}
*{box-sizing:border-box}html,body{margin:0;height:100%}
body{font-family:-apple-system,BlinkMacSystemFont,"PingFang SC","Microsoft YaHei",sans-serif;background:var(--soft);color:#0F172A}
.shell{display:grid;grid-template-columns:260px 1fr;height:100vh}
.side{background:var(--bg);color:var(--ink);padding:20px 14px;display:flex;flex-direction:column;gap:6px}
.brand{font-weight:800;font-size:16px;letter-spacing:-.01em;padding:0 8px 12px}
.brand small{display:block;color:var(--muted);font-weight:500;font-size:11px;margin-top:4px}
.tab{display:flex;align-items:center;justify-content:space-between;width:100%;text-align:left;background:transparent;border:0;color:var(--ink);padding:10px 10px;border-radius:8px;font-size:13px;cursor:pointer}
.tab:hover{background:var(--panel)}.tab.active{background:var(--blue);color:#fff}
.tab .n{font-size:11px;color:var(--muted)}.tab.active .n{color:#DBEAFE}
.foot{margin-top:auto;color:var(--muted);font-size:11px;line-height:16px;padding:8px}
.main{overflow:auto;padding:26px 30px 60px}
h1{margin:0 0 4px;font-size:22px}h2{font-size:15px;margin:22px 0 10px}
.sub{color:#64748B;font-size:12px;margin-bottom:18px}
.kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:12px;margin-bottom:18px}
.kpi{background:#fff;border:1px solid #E5E7EB;border-radius:12px;padding:14px 16px}
.kpi .v{font-size:22px;font-weight:800;color:var(--blue);font-variant-numeric:tabular-nums}
.kpi .l{font-size:11px;color:#64748B;margin-top:4px}
.card{background:#fff;border:1px solid #E5E7EB;border-radius:12px;padding:14px 16px;margin-bottom:10px}
table{width:100%;border-collapse:collapse;font-size:12px;background:#fff}
th,td{text-align:left;padding:8px 10px;border-bottom:1px solid #EEF2F7;vertical-align:top}
th{color:#64748B;font-weight:600;font-size:11px;text-transform:uppercase;letter-spacing:.03em}
.pill{display:inline-block;padding:2px 8px;border-radius:999px;font-size:10px;font-weight:700}
.PASS{color:var(--ok);background:#E6F9F3}.WARN{color:var(--warn);background:#FEF3C7}.FAIL{color:var(--bad);background:#FEE2E2}
.split{display:grid;grid-template-columns:300px 1fr;gap:14px}
.tree{background:#fff;border:1px solid #E5E7EB;border-radius:12px;padding:8px;max-height:72vh;overflow:auto}
.file{display:flex;justify-content:space-between;gap:8px;width:100%;border:0;background:transparent;text-align:left;font-size:12px;padding:7px 8px;border-radius:6px;cursor:pointer;color:#0F172A}
.file:hover{background:#F1F5F9}.file.sel{background:#EFF6FF;color:var(--blue);font-weight:700}
.file .s{color:#94A3B8;font-size:11px;white-space:nowrap}
pre{background:#0F172A;color:#E2E8F0;border-radius:12px;padding:14px 16px;font-size:12px;line-height:18px;overflow:auto;max-height:72vh;margin:0;white-space:pre-wrap;word-break:break-word}
.empty{color:#94A3B8;font-size:12px;padding:16px}
input.search{width:100%;padding:9px 12px;border:1px solid #E5E7EB;border-radius:8px;font-size:12px;margin-bottom:10px;outline:none}
input.search:focus{border-color:var(--blue)}
a{color:var(--blue)}
.hide{display:none}
code{font-family:ui-monospace,Menlo,monospace;font-size:11px;background:#F1F5F9;padding:1px 5px;border-radius:4px}
@media(max-width:900px){.shell{grid-template-columns:1fr}.side{flex-direction:row;flex-wrap:wrap}.split{grid-template-columns:1fr}}
</style></head><body><div class="shell">
<aside class="side">
  <div class="brand">__BRAND__<small id="ws"></small></div>
  <button class="tab" data-tab="overview">__T_OVERVIEW__<span class="n" id="n-overview"></span></button>
  <button class="tab" data-tab="files">__T_FILES__<span class="n" id="n-files"></span></button>
  <button class="tab" data-tab="reconcile">__T_RECONCILE__<span class="n" id="n-reconcile"></span></button>
  <button class="tab" data-tab="audit">__T_AUDIT__<span class="n" id="n-audit"></span></button>
  <button class="tab" data-tab="git">__T_GIT__<span class="n" id="n-git"></span></button>
  <button class="tab" data-tab="ext">__T_EXT__<span class="n" id="n-ext"></span></button>
  <div class="foot" id="foot"></div>
</aside>
<main class="main">
  <h1 id="pageTitle"></h1>
  <div class="sub" id="pageSub"></div>
  <section id="tab-overview"></section>
  <section id="tab-files" class="hide">
    <input class="search" id="fileSearch" placeholder="__T_FILTER__">
    <div class="split"><div class="tree" id="tree"></div><div><pre id="preview">__T_PICK__</pre></div></div>
  </section>
  <section id="tab-reconcile" class="hide"></section>
  <section id="tab-audit" class="hide"></section>
  <section id="tab-git" class="hide"></section>
  <section id="tab-ext" class="hide"></section>
</main></div>
<script id="wb-data" type="application/json">__DATA__</script>
<script>
(function(){
  var D=JSON.parse(document.getElementById('wb-data').textContent);
  var L=__LANG_JSON__;
  var T={
    zh:{overview:'总览',files:'文件',reconcile:'六相符',audit:'审计链',git:'Git',ext:'扩展 Tab',
        brand:'AllWays 工作台',sub:'离线侧栏工作台 · 生成于 ',filesN:'文件',bytes:'总字节',tabs:'扩展 Tab',auditN:'审计事件',
        verdict:'最近一次六相符核对',noVerdict:'尚未运行 six_check.py，暂无核对结论。',runHint:'提示：先执行 six_check.py 生成 _six_check_summary.json，再重建本页。',
        dim:'维度',item:'核对项',status:'结果',measured:'实测',note:'说明',drift:'基线漂移',
        noAudit:'暂无审计日志（六相符_审计日志.jsonl）。',seq:'序号',ts:'时间',actor:'主体',tool:'工具',sum:'摘要',hash:'哈希前12位',
        noGit:'当前工作区不是 Git 仓库，或本机未安装 git。',branch:'分支',clean:'工作区干净',dirty:'未提交变更',commits:'最近提交',changes:'状态变更',
        noExt:'未注册扩展 Tab。在工作区放置 sidebar.tabs.json 即可注册（示例见 modules/README.md）。',
        previewHint:'选择左侧文件查看预览（文本文件嵌入前 4000 字符）。',binary:'该文件为二进制或超出嵌入上限，未内嵌预览。',
        truncated:'文件数量达到上限，列表已截断。',searchPh:'按路径筛选文件…',footer:'全本地 · 无网络 · 无外部资源',total:'合计'},
    en:{overview:'Overview',files:'Files',reconcile:'Reconcile',audit:'Audit',git:'Git',ext:'Ext Tabs',
        brand:'AllWays Workbench',sub:'Offline sidebar workbench · generated ',filesN:'files',bytes:'total bytes',tabs:'extension tabs',auditN:'audit events',
        verdict:'Latest six-way verdict',noVerdict:'six_check.py has not run yet; no verdict available.',runHint:'Tip: run six_check.py first to write _six_check_summary.json, then rebuild this page.',
        dim:'Dimension',item:'Check',status:'Status',measured:'Measured',note:'Note',drift:'Baseline drift',
        noAudit:'No audit log (六相符_审计日志.jsonl) yet.',seq:'Seq',ts:'Time',actor:'Actor',tool:'Tool',sum:'Summary',hash:'Hash (12)',
        noGit:'This workspace is not a Git repository, or git is not installed.',branch:'Branch',clean:'clean',dirty:'uncommitted changes',commits:'Recent commits',changes:'Status changes',
        noExt:'No extension tabs registered. Drop sidebar.tabs.json in the workspace (see modules/README.md).',
        previewHint:'Pick a file on the left to preview (first 4000 chars of text files are embedded).',binary:'Binary file or above the embed limit; no preview embedded.',
        truncated:'File list reached the cap and was truncated.',searchPh:'Filter files by path…',footer:'Local only · no network · no external resources',total:'total'}
  }[L];
  function el(tag,cls,text){var e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined&&text!==null)e.textContent=String(text);return e;}
  function fmt(n){return (n||0).toLocaleString('en-US');}
  document.getElementById('ws').textContent=D.workspace;
  document.getElementById('foot').textContent=T.footer+' · v'+D.pluginVersion+' · '+D.generatedAt;
  document.getElementById('n-overview').textContent=D.stats.files+' '+T.filesN;
  document.getElementById('n-files').textContent=D.stats.files;
  document.getElementById('n-reconcile').textContent=D.summary&&D.summary.rows?D.summary.rows.length:0;
  document.getElementById('n-audit').textContent=D.audit.length;
  document.getElementById('n-git').textContent=D.git.repo?(D.git.dirty?D.git.status.length:0):'-';
  document.getElementById('n-ext').textContent=D.extTabs.length;
  var titles={overview:T.overview,files:T.files,reconcile:T.reconcile,audit:T.audit,git:T.git,ext:T.ext};
  function show(tab){
    var secs=document.querySelectorAll('main section');
    for(var i=0;i<secs.length;i++){secs[i].classList.add('hide');}
    document.getElementById('tab-'+tab).classList.remove('hide');
    var btns=document.querySelectorAll('.tab');
    for(var j=0;j<btns.length;j++){btns[j].classList.toggle('active',btns[j].getAttribute('data-tab')===tab);}
    document.getElementById('pageTitle').textContent=titles[tab]||tab;
    document.getElementById('pageSub').textContent=tab+' · '+D.workspace+' · '+D.generatedAt;
  }
  document.querySelectorAll('.tab').forEach(function(b){b.addEventListener('click',function(){show(b.getAttribute('data-tab'));});});

  // overview
  (function(){
    var root=document.getElementById('tab-overview');
    var k=el('div','kpis');
    [['v',fmt(D.stats.files),T.filesN],['v',fmt(D.stats.bytes),T.bytes],['v',String(D.audit.length),T.auditN],['v',String(D.extTabs.length),T.tabs]].forEach(function(p){
      var c=el('div','kpi');c.appendChild(el('div',p[0],p[1]));c.appendChild(el('div','l',p[2]));k.appendChild(c);});
    root.appendChild(k);
    if(D.stats.truncated){root.appendChild(el('div','empty',T.truncated));}
    root.appendChild(el('h2',null,T.verdict));
    if(!D.summary){var e=el('div','card',T.noVerdict+' '+T.runHint);root.appendChild(e);return;}
    var s=D.summary;
    var card=el('div','card');
    card.appendChild(el('div',null,s.summary+'  ·  PASS '+s.pass+' / WARN '+s.warn+' / FAIL '+s.fail+'  ·  '+s.elapsed+' s  ·  '+s.industry+' ('+s.industry_status+')'));
    root.appendChild(card);
  })();

  // files
  (function(){
    var files=D.files, tree=document.getElementById('tree'), pre=document.getElementById('preview');
    document.getElementById('fileSearch').placeholder=T.searchPh;
    function render(q){
      tree.innerHTML='';
      var n=0;
      files.forEach(function(f){
        if(q && f.path.toLowerCase().indexOf(q)<0) return;
        n++;
        var b=el('button','file');b.appendChild(el('span',null,f.path));b.appendChild(el('span','s',fmt(f.size)+' B'));
        b.addEventListener('click',function(){
          var sel=tree.querySelectorAll('.file');for(var i=0;i<sel.length;i++)sel[i].classList.remove('sel');
          b.classList.add('sel');pre.textContent=(f.preview===null)?T.binary:f.preview;
        });
        tree.appendChild(b);
      });
      if(!n){tree.appendChild(el('div','empty','—'));}
    }
    render('');
    document.getElementById('fileSearch').addEventListener('input',function(e){render(e.target.value.trim().toLowerCase());});
  })();

  // reconcile
  (function(){
    var root=document.getElementById('tab-reconcile');var s=D.summary;
    if(!s||!s.rows){root.appendChild(el('div','empty',T.noVerdict+' '+T.runHint));return;}
    var t=el('table');var head=el('tr');[T.dim,T.item,T.status,T.measured,T.note].forEach(function(h){head.appendChild(el('th',null,h));});t.appendChild(head);
    s.rows.forEach(function(r){var tr=el('tr');tr.appendChild(el('td',null,r.dimension));tr.appendChild(el('td',null,r.item));
      var td=el('td');td.appendChild(el('span','pill '+r.status,r.status));tr.appendChild(td);
      tr.appendChild(el('td',null,r.measured));tr.appendChild(el('td',null,r.note));t.appendChild(tr);});
    root.appendChild(t);
    if(s.baseline&&s.baseline.compared){
      root.appendChild(el('h2',null,T.drift));
      var d=s.baseline;var c=el('div','card','new FAIL '+d.new_fail.length+' / new WARN '+d.new_warn.length+' / resolved '+d.resolved.length+'  ·  drift '+d.drift_count);
      root.appendChild(c);
    }
  })();

  // audit
  (function(){
    var root=document.getElementById('tab-audit');
    if(!D.audit.length){root.appendChild(el('div','empty',T.noAudit));return;}
    var t=el('table');var head=el('tr');[T.seq,T.ts,T.actor,T.tool,T.sum,T.hash].forEach(function(h){head.appendChild(el('th',null,h));});t.appendChild(head);
    D.audit.slice().reverse().forEach(function(e){var tr=el('tr');
      [e.seq,e.ts,e.actor,e.tool,e.summary,e.hash].forEach(function(v){tr.appendChild(el('td',null,v));});t.appendChild(tr);});
    root.appendChild(t);
  })();

  // git
  (function(){
    var root=document.getElementById('tab-git');var g=D.git;
    if(!g.repo){root.appendChild(el('div','empty',T.noGit));return;}
    var c=el('div','card',T.branch+': '+g.branch+'  ·  '+(g.dirty?g.status.length+' '+T.dirty:T.clean));
    root.appendChild(c);
    root.appendChild(el('h2',null,T.commits));
    var t=el('table');
    g.commits.forEach(function(cm){var tr=el('tr');tr.appendChild(el('td',null,cm.hash));tr.appendChild(el('td',null,cm.date));tr.appendChild(el('td',null,cm.subject));t.appendChild(tr);});
    if(!g.commits.length){root.appendChild(el('div','empty','—'));}else{root.appendChild(t);}
    if(g.status.length){root.appendChild(el('h2',null,T.changes));var t2=el('table');
      g.status.forEach(function(s){var tr=el('tr');tr.appendChild(el('td',null,s.code));tr.appendChild(el('td',null,s.path));t2.appendChild(tr);});
      root.appendChild(t2);}
  })();

  // ext tabs
  (function(){
    var root=document.getElementById('tab-ext');
    if(!D.extTabs.length){root.appendChild(el('div','empty',T.noExt));return;}
    D.extTabs.forEach(function(x){
      var c=el('div','card');c.appendChild(el('div',null,x.title));
      if(x.kind==='link'&&x.href){var a=el('a',null,x.href);a.href=x.href;a.target='_blank';a.rel='noopener noreferrer';c.appendChild(a);}
      else{var p=el('pre',null,x.content||'');p.style.maxHeight='320px';c.appendChild(p);}
      root.appendChild(c);
    });
  })();

  show('overview');
})();
</script></body></html>
"""


def render_html(data, locale):
    zh = locale == "zh"
    lang_json = json.dumps(locale if locale in ("zh", "en") else "zh")
    blob = json.dumps(data, ensure_ascii=False)
    blob = blob.replace("<", "\\u003c").replace(">", "\\u003e").replace("&", "\\u0026")
    return (HTML
            .replace("__LANG__", "zh-CN" if zh else "en")
            .replace("__LANG_JSON__", lang_json)
            .replace("__TITLE__", "AllWays 工作台侧栏" if zh else "AllWays Sidebar Workbench")
            .replace("__BRAND__", "AllWays 工作台" if zh else "AllWays Workbench")
            .replace("__T_OVERVIEW__", "总览" if zh else "Overview")
            .replace("__T_FILES__", "文件" if zh else "Files")
            .replace("__T_RECONCILE__", "六相符" if zh else "Reconcile")
            .replace("__T_AUDIT__", "审计链" if zh else "Audit")
            .replace("__T_GIT__", "Git" if zh else "Git")
            .replace("__T_EXT__", "扩展 Tab" if zh else "Ext Tabs")
            .replace("__T_FILTER__", "按路径筛选文件…" if zh else "Filter files by path…")
            .replace("__T_PICK__", "选择左侧文件查看预览（文本文件嵌入前 4000 字符）。" if zh else "Pick a file on the left to preview (first 4000 chars of text files are embedded).")
            .replace("__DATA__", blob))


def main():
    ap = argparse.ArgumentParser(description="Build the offline sidebar workbench HTML")
    ap.add_argument("workspace", nargs="?", default=".")
    ap.add_argument("--out", default="工作台侧栏.html", help="Output HTML filename inside the workspace")
    ap.add_argument("--max-files", type=int, default=2000)
    ap.add_argument("--embed-limit", type=int, default=16384, help="Max file size in bytes to embed a preview for")
    ap.add_argument("--locale", choices=("zh", "en"), default="zh")
    A = ap.parse_args()
    base = os.path.abspath(A.workspace)
    if not os.path.isdir(base):
        print(f"ERROR: workspace not found: {base}", file=sys.stderr)
        return 2
    if os.path.basename(A.out) != A.out:
        print("ERROR: --out must be a plain filename inside the workspace", file=sys.stderr)
        return 2
    out = os.path.join(base, A.out)
    data = build_data(base, out, max(50, A.max_files), max(1024, A.embed_limit))
    with open(out, "w", encoding="utf-8") as f:
        f.write(render_html(data, A.locale))
    print(f"WORKBENCH {out} files={data['stats']['files']} bytes={data['stats']['bytes']} "
          f"tabs={6 + len(data['extTabs'])} locale={A.locale} size={round(os.path.getsize(out) / 1024, 1)}KB")
    return 0


if __name__ == "__main__":
    sys.exit(main())
