#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""AllWays Reconcile Board v6.0.0 — cross-industry, six-dimension reconciliation.

Universal core (industry-agnostic): connection, entity index, asset integrity,
reports, scope layers, ownership & compliance. Industry profiles only supply
naming, entity keys, asset types and compliance cues; music is the first
verified category, not a prerequisite.

v4 adds baseline snapshots and drift comparison (--save-baseline /
--compare-baseline) so consecutive runs can prove new variances, resolved
variances and unchanged results.

Read-only on source data. Writes only declared reports and a chained audit log.
No network access, no subprocesses, no credential handling.
"""
import argparse
import csv
import datetime
import glob
import hashlib
import json
import os
import sys
import time
import uuid

PLUGIN_VERSION = "6.0.0"
POLICY_VERSION = "six-way-2.0"
SELF = {"六相符_逐项核对.csv", "六相符_同步看板.md", "六相符_看板.html",
        "_six_check_summary.json", "六相符_审计日志.jsonl",
        "_six_check_baseline.json"}
BASELINE_FILE = "_six_check_baseline.json"

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
PROFILE_FILE = os.path.join(ROOT, "profiles", "industries.json")

# Magic-header rules for common asset types (extension -> validator on first 12 bytes)
ASSET_MAGIC = {
    "wav": lambda h: h[:4] == b"RIFF" and h[8:12] == b"WAVE",
    "mp3": lambda h: h[:3] == b"ID3" or h[:2] in (b"\xff\xfb", b"\xff\xf3", b"\xff\xf2", b"\xff\xfa"),
    "png": lambda h: h[:8] == b"\x89PNG\r\n\x1a\n",
    "jpg": lambda h: h[:3] == b"\xff\xd8\xff",
    "jpeg": lambda h: h[:3] == b"\xff\xd8\xff",
    "gif": lambda h: h[:6] in (b"GIF87a", b"GIF89a"),
    "pdf": lambda h: h[:5] == b"%PDF-",
    "zip": lambda h: h[:4] in (b"PK\x03\x04", b"PK\x05\x06"),
    "xlsx": lambda h: h[:4] in (b"PK\x03\x04", b"PK\x05\x06"),
    "docx": lambda h: h[:4] in (b"PK\x03\x04", b"PK\x05\x06"),
    "pptx": lambda h: h[:4] in (b"PK\x03\x04", b"PK\x05\x06"),
    "mp4": lambda h: h[4:8] == b"ftyp",
    "m4a": lambda h: h[4:8] == b"ftyp",
    "flac": lambda h: h[:4] == b"fLaC",
    "ogg": lambda h: h[:4] == b"OggS",
}


def parse_args():
    p = argparse.ArgumentParser(description="Cross-industry six-way reconciliation check")
    p.add_argument("workspace", nargs="?", default=".", help="Workspace directory to reconcile")
    p.add_argument("--deep", action="store_true", help="Also compute SHA-256 for registered assets")
    p.add_argument("--strict", action="store_true", help="Exit 1 on WARN as well as FAIL (CI gate)")
    p.add_argument("--format", choices=("md", "csv", "json"), default="md", help="Report output format")
    p.add_argument("--locale", choices=("zh", "en"), default="zh", help="Report language")
    p.add_argument("--industry", default="auto", help="Industry profile key, 'universal' or 'auto'")
    p.add_argument("--no-audit", action="store_true", help="Skip chained audit log append")
    p.add_argument("--save-baseline", action="store_true",
                   help="Write _six_check_baseline.json snapshot for later drift comparison")
    p.add_argument("--compare-baseline", action="store_true",
                   help="Compare this run against _six_check_baseline.json and report drift")
    return p.parse_args()


A = parse_args()
T0 = time.perf_counter()
BASE = os.path.abspath(A.workspace)
if not os.path.isdir(BASE):
    print(f"ERROR: workspace does not exist or is not a directory: {BASE}", file=sys.stderr)
    sys.exit(2)

NOW = datetime.datetime.now().strftime("%Y-%m-%d %H:%M")
STAMP = datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S")


def rd_json(path):
    with open(path, encoding="utf-8") as f:
        return json.load(f)


def rd_csv(path):
    with open(path, encoding="utf-8-sig", newline="") as f:
        return list(csv.DictReader(f))


def raw_csv(path):
    with open(path, encoding="utf-8-sig", newline="") as f:
        return list(csv.reader(f))


def find_one(patterns):
    for pat in patterns:
        hits = sorted(glob.glob(os.path.join(BASE, pat)))
        for h in hits:
            if os.path.isfile(h):
                return h
    return None


def find_sync_dir():
    cands = ["_mainstation_sync"]
    for pat in ("*_sync", "*同步目录*"):
        cands += [os.path.basename(x) for x in sorted(glob.glob(os.path.join(BASE, pat))) if os.path.isdir(x)]
    for d in cands:
        if os.path.isdir(os.path.join(BASE, d)):
            return d
    return None


def safe_join(rel):
    """Resolve a relative path and confirm it stays inside BASE."""
    if not rel or os.path.isabs(rel):
        return None
    p = os.path.realpath(os.path.join(BASE, rel))
    root = os.path.realpath(BASE)
    if p != root and not p.startswith(root + os.sep):
        return None
    return p


def sha256_file(path):
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(1024 * 1024), b""):
            h.update(chunk)
    return h.hexdigest()


def load_profiles():
    try:
        with open(PROFILE_FILE, encoding="utf-8") as f:
            return json.load(f)
    except Exception:
        return {"universal": {}, "industries": {}}


def detect_industry(idx_p):
    if A.industry != "auto":
        return A.industry
    for pat in ("_mainstation_index.json", "全版本音频落盘总清单*.csv", "*音频落盘总清单*.csv"):
        if glob.glob(os.path.join(BASE, pat)):
            return "music"
    if idx_p:
        try:
            if "groups" in rd_json(idx_p):
                return "music"
        except Exception:
            pass
    return "universal"


PROFILES = load_profiles()
UNI = PROFILES.get("universal", {})
IND = PROFILES.get("industries", {})
idx_p = find_one(["_mainstation_index.json", "*_index.json", "*索引*.json"])
INDUSTRY = detect_industry(idx_p)
PROFILE = UNI if INDUSTRY == "universal" else IND.get(INDUSTRY, UNI)
IND_LABEL_ZH = PROFILE.get("label", INDUSTRY)
IND_LABEL_EN = PROFILE.get("labelEn", IND_LABEL_ZH)
IND_STATUS = PROFILE.get("status", "framework" if INDUSTRY == "universal" else "configured")
CUES = PROFILE.get("complianceCues", UNI.get("complianceCues", []))

rt_p = find_one(["_realtime_state.json"])
rep_p = find_one(["_mainstation_sync_report.csv", "*_sync_report.csv", "*同步报表*.csv"])
ver_p = find_one(["_mainstation_sync_verify.csv", "*_sync_verify.csv", "*校验*.csv"])
inv_p = find_one(["现有版本总清单*.csv", "*总清单*.csv"])
all_p = find_one(["全量落盘总索引*.csv", "*落盘总索引*.csv"])
aud_p = find_one(["*资产落盘总清单*.csv", "*音频落盘总清单*.csv", "*资产清单*.csv"])
man_p = find_one(["*逐屏录入*.csv"])
ly_p = find_one(["*权属定稿*.md", "*歌词与曲风定稿*.md", "*合规定稿*.md"])
SYNC_DIR = find_sync_dir()
sync_dir = os.path.join(BASE, SYNC_DIR) if SYNC_DIR else None

ZH = {
    "title": "实时清 · 实时结 · 实时六相符",
    "sub": "四账（权益账 / 业务对象账 / 资产账 / 合规账）× 四层（实时清 → 对账 → 实时结 → 凭证）",
    "def": "标准定义", "word": "字诀", "meaning": "落地含义",
    "clear": "幂等事件归集、异常实时冲正，重复扣费为 0",
    "settle": "秒级落盘与状态回写，差异 100% 有凭证解释",
    "six": "账号连接、实体索引、资产实物、清单报表、口径分层、内容权属六维持续互证",
    "result": "本次核对结论", "item": "项目", "value": "结果",
    "status": "状态", "elapsed": "核对耗时", "dir": "工作目录",
    "total": "落盘总量", "layers": "口径分层", "detail": "六相符逐项实测",
    "dim": "相符维度", "check": "核对项", "measured": "实测", "note": "说明",
    "ind": "适配行业",
    "boundary": "收口与边界（如实记录，不冒充已同步）",
    "b1": "可做到：一键秒级复核已落盘数据、增量发现新增/缺失/字节变化、生成可重复执行的看板与凭证。",
    "b2": "做不到（平台侧无接口时）：平台事件驱动的新增对象自动秒级落盘；需平台开放只读事件流、全量对象与资产清单、逐笔权益账本接口后方能端到端达成。",
    "b3": "待补数据：缺少主键 ID 的条目需提供分享链接或主键 ID 方可纳入下一轮核对。",
    "b4": "轻量策略：默认核对文件大小与文件头，不重复计算 GB 级 SHA；使用 --deep 开启深度 SHA-256 校验。",
    "audit": "防篡改审计：每次核对追加链式 SHA-256 事件，可用 verify_audit.py 离线验证。",
    "drift": "基线漂移（对比 _six_check_baseline.json）",
    "nodrift": "未找到基线文件，已跳过漂移对比",
    "nofail": "新增 FAIL 0 / 新增 WARN 0 / 已消除 0",
}
EN = {
    "title": "Real-Time Clear · Real-Time Settle · Real-Time Six-Way Reconcile",
    "sub": "Four ledgers (Entitlement / Entity / Asset / Compliance) × four layers (Clear → Reconcile → Settle → Evidence)",
    "def": "Standard Definition", "word": "Term", "meaning": "Operational meaning",
    "clear": "Idempotent event collection and real-time reversal; duplicate charges = 0",
    "settle": "Second-level persistence and status write-back; 100% of variances explained by evidence",
    "six": "Continuous six-way cross-verification: connection, entity index, asset integrity, reports, scope layers, ownership & compliance",
    "result": "Reconciliation Result", "item": "Item", "value": "Value",
    "status": "Status", "elapsed": "Elapsed", "dir": "Workspace",
    "total": "Persisted total", "layers": "Scope layers", "detail": "Six-Way Itemized Results",
    "dim": "Dimension", "check": "Check", "measured": "Measured", "note": "Note",
    "ind": "Industry profile",
    "boundary": "Close-Out and Boundaries (no fabricated synchronization)",
    "b1": "Supported: one-command second-level verification of persisted data, incremental drift detection, reproducible dashboards and evidence.",
    "b2": "Not supported without platform APIs: event-driven automatic persistence of newly created objects. Requires read-only event stream, full entity/asset inventory and per-entry entitlement ledger APIs.",
    "b3": "Missing data: entries without an entity key require a share link or primary key to be included in the next check.",
    "b4": "Light mode checks size and magic headers; use --deep for SHA-256 digests.",
    "audit": "Tamper-evident audit: each check appends a chained SHA-256 event verifiable offline via verify_audit.py.",
    "drift": "Baseline drift vs _six_check_baseline.json",
    "nodrift": "No baseline file found; drift comparison skipped",
    "nofail": "new FAIL 0 / new WARN 0 / resolved 0",
}
T = ZH if A.locale == "zh" else EN

D1 = "一 · 账号连接" if A.locale == "zh" else "1 · Connection"
D2 = "二 · 实体索引" if A.locale == "zh" else "2 · Entity Index"
D3 = "三 · 资产实物" if A.locale == "zh" else "3 · Asset Integrity"
D4 = "四 · 清单报表" if A.locale == "zh" else "4 · Reports"
D5 = "五 · 口径分层" if A.locale == "zh" else "5 · Scope Layers"
D6 = "六 · 内容权属" if A.locale == "zh" else "6 · Ownership"

S = []


def rec(dim, item, status, got, note=""):
    S.append({"dimension": dim, "item": item, "status": status, "measured": got, "note": note})


# 一 · 账号与连接相符
if rt_p:
    rt = rd_json(rt_p)
    st = rt.get("status", {})
    acc = rt.get("account", {})
    ok1 = bool(st.get("ok")) and bool(st.get("credentialAvailable")) and bool(acc.get("nickname"))
    rec(D1,
        "连接 / 凭据 / 主体身份与权益快照" if A.locale == "zh" else "Connection / credentials / identity / entitlement snapshot",
        "PASS" if ok1 else "WARN",
        f"连接{st.get('ok')}, 凭据{st.get('credentialAvailable')}, {acc.get('nickname','未记录')}, 积分/权益{acc.get('availablePoints','—')}" if A.locale == "zh" else
        f"ok={st.get('ok')}, credential={st.get('credentialAvailable')}, {acc.get('nickname','n/a')}, balance={acc.get('availablePoints','—')}",
        f"实时查询于 {rt.get('checked_at','未记录')}；来源 {rt.get('source','未记录')}" if A.locale == "zh" else
        f"checked_at={rt.get('checked_at','n/a')}; source={rt.get('source','n/a')}")
else:
    rec(D1,
        "连接 / 凭据 / 主体身份与权益快照" if A.locale == "zh" else "Connection / credentials / identity / entitlement snapshot",
        "WARN", "未找到 _realtime_state.json" if A.locale == "zh" else "_realtime_state.json not found",
        "请先在会话中实时查询账号与连接状态并写入快照，勿手工编造" if A.locale == "zh" else "Query live status first; do not fabricate a snapshot")

# 二 · 实体索引相符
if idx_p:
    idx = rd_json(idx_p)
    groups = idx.get("groups", [])
    songs = [s for g in groups for s in g.get("songs", [])]
    live = [s for s in songs if not s.get("deleted")]
    deleted = [s for s in songs if s.get("deleted")]
    by_task = {g.get("task_id"): g for g in groups}
    sid_bad = []
    a_rows = []
    if inv_p:
        inv_probe = rd_csv(inv_p)
        if inv_probe and "任务ID/链接ID" in inv_probe[0]:
            a_rows = [r for r in inv_probe if str(r.get("分类", "")).startswith("A·")]
            for r in a_rows:
                tid = r.get("任务ID/链接ID")
                g = by_task.get(tid)
                exp = " / ".join(s.get("song_id", "") for s in g.get("songs", [])) if g else ""
                if r.get("文件") != exp:
                    sid_bad.append(tid)
    ok2 = not sid_bad and (not inv_p or not a_rows or len(a_rows) == len(groups))
    rec(D2,
        "对象/实体、可同步/已删、主键逐条互证" if A.locale == "zh" else "Objects / entities / active / deleted / key cross-check",
        "PASS" if ok2 else "FAIL",
        f"{len(groups)}组 / {len(songs)}实体 / {len(live)}可同步 / {len(deleted)}已删；A区{len(a_rows)}行主键差{len(sid_bad)}" if A.locale == "zh" else
        f"{len(groups)} groups / {len(songs)} entities / {len(live)} active / {len(deleted)} deleted; A rows {len(a_rows)}, key mismatch {len(sid_bad)}",
        "索引与总清单逐条互证" if inv_p else "未找到总清单，仅按索引自身完整性核对")
else:
    rec(D2,
        "对象/实体、可同步/已删、主键逐条互证" if A.locale == "zh" else "Objects / entities / active / deleted / key cross-check",
        "WARN", "未找到实体索引快照 (*_index.json)" if A.locale == "zh" else "entity index snapshot (*_index.json) not found",
        "缺少实体索引，无法核对实体数与主键" if A.locale == "zh" else "Missing entity index; cannot cross-check counts and keys")

# 三 · 资产实物相符（通用资产类型）
bad3 = []
n_rep = n_aud = n_deep = 0
if rep_p and sync_dir and os.path.isdir(sync_dir):
    for r in rd_csv(rep_p):
        fn = r.get("文件", "")
        sz = r.get("字节", "")
        fmt = str(r.get("格式", "")).lower().lstrip(".")
        if not fn or not sz:
            continue
        n_rep += 1
        p = safe_join(os.path.join(SYNC_DIR, fn))
        if not p or not os.path.isfile(p) or os.path.getsize(p) != int(sz):
            bad3.append(fn)
            continue
        with open(p, "rb") as f:
            h = f.read(12)
        rule = ASSET_MAGIC.get(fmt)
        if rule and not rule(h):
            bad3.append(fn + ":" + fmt.upper() + "头")
        if A.deep:
            n_deep += 1
            digest = sha256_file(p)
            expect = r.get("SHA256") or r.get("SHA256前12") or ""
            if expect and not digest.lower().startswith(expect.lower()):
                bad3.append(fn + ":SHA256")
if aud_p:
    for r in rd_csv(aud_p):
        rel = r.get("相对路径", "")
        sz = r.get("字节", "")
        if not rel or not sz:
            continue
        n_aud += 1
        p = safe_join(rel)
        if not p or not os.path.isfile(p) or os.path.getsize(p) != int(sz):
            bad3.append(rel)
        elif A.deep:
            n_deep += 1
            digest = sha256_file(p)
            expect = r.get("SHA256") or r.get("SHA256前12") or ""
            if expect and not digest.lower().startswith(expect.lower()):
                bad3.append(rel + ":SHA256")
if n_rep or n_aud:
    mode = "sha256+size+header" if A.deep else "size+header"
    rec(D3,
        "同步目录字节/文件头 + 资产清单字节" if A.locale == "zh" else "Sync directory and asset inventory integrity",
        "PASS" if not bad3 else "FAIL",
        f"同步报表{n_rep}条、资产清单{n_aud}条，深度校验{n_deep}条，差异{len(bad3)}" if A.locale == "zh" else
        f"sync rows {n_rep}, asset rows {n_aud}, deep checks {n_deep}, variances {len(bad3)}",
        (f"{mode}；异常示例：{', '.join(bad3[:3])}" if bad3 else f"{mode} verification") if A.locale == "zh" else
        (f"{mode}; examples: {', '.join(bad3[:3])}" if bad3 else f"{mode} verification"))
else:
    rec(D3,
        "同步目录字节/文件头 + 资产清单字节" if A.locale == "zh" else "Sync directory and asset inventory integrity",
        "WARN", "未找到同步报表与资产清单" if A.locale == "zh" else "sync report and asset inventory not found",
        "无可核对的资产登记数据" if A.locale == "zh" else "No registered asset data to verify")

# 四 · 清单与报表相符
dup = 0
ver_ok = ver_n = 0
miss = []
if inv_p:
    dup += max(0, sum(1 for r in raw_csv(inv_p) if r and r[0] == "分类") - 1)
if rep_p:
    dup += sum(1 for r in raw_csv(rep_p) if r and r[0] == "任务ID")
if ver_p:
    vrows = rd_csv(ver_p)
    ver_n = len(vrows)
    ver_ok = sum(1 for r in vrows if str(r.get("校验", "")).upper() == "OK")
if all_p:
    idx_paths = {r.get("相对路径") for r in rd_csv(all_p)}
    actual = []
    for root, dirs, names in os.walk(BASE):
        dirs[:] = [d for d in dirs if d not in (".workbuddy", "__pycache__", ".codebuddy-plugin", ".git")]
        for n in names:
            actual.append(os.path.relpath(os.path.join(root, n), BASE))
    miss = sorted(set(actual) - idx_paths - SELF)
if ver_n or all_p:
    ok4 = dup == 0 and not miss and (ver_n == 0 or ver_ok == ver_n)
    rec(D4,
        "校验标记 / 重复表头 / 总索引漏登" if A.locale == "zh" else "Check flags / duplicate headers / index drift",
        "PASS" if ok4 else "FAIL",
        f"校验OK {ver_ok}/{ver_n}, 重复表头{dup}, 索引漏登{len(miss)}" if A.locale == "zh" else
        f"checks OK {ver_ok}/{ver_n}, duplicate headers {dup}, index gaps {len(miss)}",
        ("总索引与实物路径逐条比对" if A.locale == "zh" else "Index compared against actual files")
        + (f"；漏登示例：{', '.join(miss[:3])}" if miss else ""))
else:
    rec(D4,
        "校验标记 / 重复表头 / 总索引漏登" if A.locale == "zh" else "Check flags / duplicate headers / index drift",
        "WARN", "未找到校验表与全量索引" if A.locale == "zh" else "verification table and full index not found",
        "缺少报表与总索引，无法验证账账相符" if A.locale == "zh" else "Missing reports and index; cannot verify ledger-to-ledger")

# 五 · 口径与分层相符
inv_rows = rd_csv(inv_p) if inv_p else []
a_n = sum(1 for r in inv_rows if str(r.get("分类", "")).startswith("A·"))
b_n = sum(1 for r in inv_rows if str(r.get("分类", "")).startswith("B·"))
d_n = sum(1 for r in inv_rows if str(r.get("分类", "")).startswith("D·"))
b3_n = len(os.listdir(sync_dir)) if sync_dir and os.path.isdir(sync_dir) else 0
c_n = len(rd_csv(man_p)) if man_p else 0
has_any = any((a_n, b_n, b3_n, c_n, d_n))
rec(D5,
    "A 站内 / B 本地 / B3 同步 / C 逐屏录入 / D 分享链接（可按行业重定义）" if A.locale == "zh" else
    "A internal / B local / B3 sync / C portal / D share link (redefinable per industry)",
    "PASS" if has_any else "WARN",
    f"A{a_n}组 / B{b_n} + B3 {b3_n} / C{c_n} / D{d_n}",
    "各类口径分列不相加；缺少主键的条目按已知边界单列，不冒充已同步" if A.locale == "zh" else
    "Layers listed separately without double counting; unkeyed entries disclosed as boundaries")

# 六 · 内容与权属相符
ly_ok = False
ly_note = "未找到权属定稿文档，按路径唯一性与文件头互证" if A.locale == "zh" else "No ownership document; relying on path uniqueness"
if ly_p:
    txt = open(ly_p, encoding="utf-8").read()
    markers = [k for k in (CUES or ["定稿", "权属", "审核", "SHA"]) if k in txt]
    ly_ok = len(txt) > 200 and len(markers) >= 2
    ly_note = (f"定稿{len(txt)}字符，命中权属标记：{'、'.join(markers) if markers else '无'}" if A.locale == "zh" else
               f"ownership doc {len(txt)} chars; cues hit: {', '.join(markers) if markers else 'none'}")
paths = [r.get("相对路径") for r in rd_csv(all_p)] if all_p else []
dup_paths = len(paths) - len(set(paths))
ok6 = dup_paths == 0 and (not ly_p or ly_ok)
rec(D6,
    "权属/合规定稿留痕 + 索引路径唯一性" if A.locale == "zh" else "Ownership/compliance evidence + path uniqueness",
    "PASS" if ok6 else "WARN",
    f"索引路径{dup_paths}处重复；{ly_note}" if A.locale == "zh" else f"{dup_paths} duplicate paths; {ly_note}",
    "权属文档与账实记录互证；不把未取得授权的内容写成已同步" if A.locale == "zh" else
    "Ownership evidence cross-checked; unauthorized content never reported as synced")

elapsed = round(time.perf_counter() - T0, 3)
pass_n = sum(1 for r in S if r["status"] == "PASS")
warn_n = sum(1 for r in S if r["status"] == "WARN")
fail_n = sum(1 for r in S if r["status"] == "FAIL")
if fail_n == 0 and warn_n == 0:
    summary = "六相符全部通过" if A.locale == "zh" else "All six dimensions reconciled"
elif fail_n == 0:
    summary = "六相符通过，含已知边界" if A.locale == "zh" else "Reconciled with known boundaries"
else:
    summary = "存在不符项，需处理" if A.locale == "zh" else "Variances require action"

aud_n = len(rd_csv(aud_p)) if aud_p else 0
file_n = len(rd_csv(all_p)) if all_p else 0
size_mb = round(sum(os.path.getsize(safe_join(r["相对路径"])) or 0
                    for r in rd_csv(all_p) if safe_join(r.get("相对路径", ""))) / 1024 / 1024, 2) if all_p else 0

# Baseline drift (optional): compare current statuses with a saved snapshot.
drift = None
drift_text = ""
baseline_p = os.path.join(BASE, BASELINE_FILE)
if A.compare_baseline:
    old_rows = None
    if os.path.isfile(baseline_p):
        try:
            old = rd_json(baseline_p)
            old_rows = {(r.get("dimension"), r.get("item")): r for r in old.get("rows", [])}
            old_ts = old.get("checked_at")
        except (ValueError, AttributeError, TypeError):
            old_rows = None
    if old_rows is None:
        drift = {"compared": False, "reason": "baseline missing or unreadable; run with --save-baseline first"}
        drift_text = T["nodrift"]
    else:
        def _label(key):
            return f"{key[0]} | {key[1]}"
        cur_rows = {(x["dimension"], x["item"]): x for x in S}
        new_fail = sorted(_label(k) for k, r in cur_rows.items()
                          if r["status"] == "FAIL" and old_rows.get(k, {}).get("status") != "FAIL")
        new_warn = sorted(_label(k) for k, r in cur_rows.items()
                          if r["status"] == "WARN" and old_rows.get(k, {}).get("status") not in ("WARN", "FAIL"))
        resolved = sorted(_label(k) for k, r in cur_rows.items()
                          if r["status"] == "PASS" and old_rows.get(k, {}).get("status") in ("WARN", "FAIL"))
        drift = {"compared": True, "baseline_checked_at": old_ts,
                 "new_fail": new_fail, "new_warn": new_warn, "resolved": resolved,
                 "drift_count": len(new_fail) + len(new_warn)}
        drift_text = (f"新增 FAIL {len(new_fail)} / 新增 WARN {len(new_warn)} / 已消除 {len(resolved)}"
                      if A.locale == "zh" else
                      f"new FAIL {len(new_fail)} / new WARN {len(new_warn)} / resolved {len(resolved)}")

if A.format in ("md", "csv"):
    with open(os.path.join(BASE, "六相符_逐项核对.csv"), "w", encoding="utf-8-sig", newline="") as f:
        w = csv.writer(f)
        w.writerow(["相符维度", "核对项", "结果", "实测", "说明"])
        for r in S:
            w.writerow([r["dimension"], r["item"], r["status"], r["measured"], r["note"]])

if A.format == "md":
    ind_show = IND_LABEL_ZH if A.locale == "zh" else IND_LABEL_EN
    L = [f"# 「{T['title']}」（{NOW}）", "", f"> {T['sub']}", "",
         f"> {T['ind']}: **{ind_show}** (`{INDUSTRY}`) · Policy `{POLICY_VERSION}` · Plugin v{PLUGIN_VERSION}", "",
         f"## 一、{T['def']}", "", f"| {T['word']} | {T['meaning']} |", "|---|---|",
         f"| **实时清 / Clear** | {T['clear']} |",
         f"| **实时结 / Settle** | {T['settle']} |",
         f"| **实时六相符 / Six-Way** | {T['six']} |", "",
         f"## 二、{T['result']}", "", f"| {T['item']} | {T['value']} |", "|---|---|",
         f"| {T['status']} | **{summary}**（PASS {pass_n} / WARN {warn_n} / FAIL {fail_n}） |",
         f"| {T['elapsed']} | **{elapsed} 秒**（{STAMP}） |",
         f"| {T['dir']} | `{BASE}` |",
         f"| {T['total']} | **{file_n} 文件 / {size_mb} MB**；资产登记 {aud_n} 条 |",
         f"| {T['layers']} | A {a_n} / B {b_n} + B3 {b3_n} / C {c_n} / D {d_n} |"]
    if drift is not None:
        L.append(f"| {T['drift']} | **{drift_text}** |")
    L += ["", f"## 三、{T['detail']}", "",
         f"| {T['dim']} | {T['check']} | {T['status']} | {T['measured']} | {T['note']} |", "|---|---|---|---|---|"]
    for r in S:
        L.append(f"| {r['dimension']} | {r['item']} | **{r['status']}** | {r['measured']} | {r['note']} |")
    L += ["", f"## 四、{T['boundary']}", "",
          f"1. {T['b1']}", f"2. {T['b2']}", f"3. {T['b3']}", f"4. {T['b4']}", f"5. {T['audit']}", ""]
    open(os.path.join(BASE, "六相符_同步看板.md"), "w", encoding="utf-8").write("\n".join(L))

out = {
    "plugin": "AllWays Reconcile Board",     "plugin_version": PLUGIN_VERSION,
    "policy_version": POLICY_VERSION, "industry": INDUSTRY,
    "industry_label": IND_LABEL_ZH if A.locale == "zh" else IND_LABEL_EN,
    "industry_status": IND_STATUS,
    "base": BASE, "checked_at": STAMP, "now": NOW,
    "elapsed": elapsed, "summary": summary, "pass": pass_n, "warn": warn_n, "fail": fail_n,
    "rows": S, "file_total": file_n, "size_mb": size_mb, "audio_total": aud_n, "asset_total": aud_n,
    "layers": {"A": a_n, "B": b_n, "B3": b3_n, "C": c_n, "D": d_n},
    "account": rd_json(rt_p).get("account", {}) if rt_p else {},
    "deep": A.deep, "locale": A.locale,
    "baseline": drift or {},
}
json_p = os.path.join(BASE, "_six_check_summary.json")
open(json_p, "w", encoding="utf-8").write(json.dumps(out, ensure_ascii=False, indent=2))

if A.save_baseline:
    baseline = {
        "plugin_version": PLUGIN_VERSION, "policy_version": POLICY_VERSION,
        "industry": INDUSTRY, "industry_status": IND_STATUS, "checked_at": STAMP,
        "summary": {"summary": summary, "pass": pass_n, "warn": warn_n, "fail": fail_n},
        "rows": [{"dimension": r["dimension"], "item": r["item"],
                  "status": r["status"], "measured": r["measured"]} for r in S],
    }
    open(baseline_p, "w", encoding="utf-8").write(json.dumps(baseline, ensure_ascii=False, indent=2))

# Chained SHA-256 audit log (tamper-evident, offline verifiable)
if not A.no_audit:
    audit_p = os.path.join(BASE, "六相符_审计日志.jsonl")
    prev = "0" * 64
    seq = 1
    if os.path.isfile(audit_p):
        with open(audit_p, encoding="utf-8") as f:
            for line in f:
                line = line.strip()
                if not line:
                    continue
                try:
                    last = json.loads(line)
                    prev = last.get("hash", prev)
                    seq = int(last.get("seq", 0)) + 1
                except (ValueError, AttributeError):
                    continue
    event = {
        "seq": seq,
        "event_id": str(uuid.uuid4()),
        "ts": STAMP,
        "actor": "local-user",
        "tool": "six_check.py",
        "plugin_version": PLUGIN_VERSION,
        "policy_version": POLICY_VERSION,
        "input": {"workspace": BASE, "industry": INDUSTRY, "deep": A.deep, "strict": A.strict, "format": A.format, "locale": A.locale},
        "output": {"summary": summary, "pass": pass_n, "warn": warn_n, "fail": fail_n, "elapsed": elapsed},
        "prev_hash": prev,
    }
    event["hash"] = hashlib.sha256(json.dumps(event, sort_keys=True, ensure_ascii=False).encode("utf-8")).hexdigest()
    with open(audit_p, "a", encoding="utf-8") as f:
        f.write(json.dumps(event, ensure_ascii=False) + "\n")

print("SIX-CHECK v" + PLUGIN_VERSION, f"[{INDUSTRY}]", summary, "PASS", pass_n, "WARN", warn_n, "FAIL", fail_n, "in", elapsed, "s")
for r in S:
    print(" ", r["status"], r["dimension"], "|", r["measured"])
if drift is not None:
    print("BASELINE", f"[{INDUSTRY}/{IND_STATUS}]", drift_text)
    if drift.get("compared"):
        for k in drift.get("new_fail", []):
            print("  NEW FAIL", k)
        for k in drift.get("new_warn", []):
            print("  NEW WARN", k)
        for k in drift.get("resolved", []):
            print("  RESOLVED", k)
if fail_n or (A.strict and warn_n):
    sys.exit(1)
