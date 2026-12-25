#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Render a self-contained HTML dashboard from _six_check_summary.json (v6.0.0).

Cross-industry: the universal six-way layout stays constant; the active industry
profile is shown as a badge so music is clearly one category among many.
"""
import argparse
import html
import json
import os

p = argparse.ArgumentParser()
p.add_argument("workspace", nargs="?", default=".")
p.add_argument("--locale", choices=("zh", "en", "bilingual"), default="zh")
p.add_argument("--output", default="六相符_看板.html", help="Output HTML filename inside workspace")
A = p.parse_args()
BASE = os.path.abspath(A.workspace)
SUM = os.path.join(BASE, "_six_check_summary.json")
if not os.path.isfile(SUM):
    raise SystemExit("Run six_check.py first to generate _six_check_summary.json")

d = json.load(open(SUM, encoding="utf-8"))
esc = lambda x: html.escape(str(x))
rows = d.get("rows", [])
layers = d.get("layers", {})
acc = d.get("account", {})
en_mode = A.locale == "en"
bi = A.locale == "bilingual"
industry = d.get("industry", "universal")
ind_label = d.get("industry_label", industry)

DIM_EN = {
    "一 · 账号连接": "1 · Connection", "二 · 实体索引": "2 · Entity Index",
    "三 · 资产实物": "3 · Asset Integrity", "四 · 清单报表": "4 · Reports",
    "五 · 口径分层": "5 · Scope Layers", "六 · 内容权属": "6 · Ownership",
}
SUM_EN = {
    "六相符全部通过": "All six dimensions reconciled",
    "六相符通过，含已知边界": "Reconciled with known boundaries",
    "存在不符项，需处理": "Variances require action",
}

TITLE = "Real-Time Six-Way Reconcile Board" if en_mode else "实时清 · 实时结 · 实时六相符"
SUB = (f"AllWays Reconcile Board v6.0.0 · Cross-Industry Overseas Release Grade · Industry profile: {industry}") if en_mode else \
      ("AllWays Reconcile Board v6.0.0 · 跨行业海外发行级 · 适用行业：" + f"{ind_label}（{industry}）")
HEADLINE = "Ledger-to-ledger · Ledger-to-asset · Evidence-backed" if en_mode else "账账相符 · 账实相符 · 凭证可解释"
DESC = ("Universal six-way core — connection, entity index, asset integrity, reports, scope layers, "
        "ownership & compliance. Any industry plugs in via configuration; music is the first verified category. "
        "No fabricated data, no unverified platform capability claims.") if en_mode else \
       ("通用六相符内核 —— 账号连接、实体索引、资产实物、清单报表、口径分层、内容权属；"
        "任意行业通过配置接入，音乐是首个已验证类别。不伪造数据、不把平台侧未开放的能力写成已生效。")
K1 = "persisted files / size" if en_mode else "全量落盘文件 / 体积"
K2 = "registered asset entries" if en_mode else "资产登记条目"
K3 = "scope layers (no double count)" if en_mode else "口径分层（不重复计数）"
K4 = "reconciled dimensions" if en_mode else "六相符通过维度"
SIX = "Six-Way Cross-Verification" if en_mode else "六相符 · 六维账账与账实互证"
LOGIC = "Financial Logic · Four Ledgers × Four Layers" if en_mode else "财务逻辑 · 四账 × 四层"
FLOW = ("Real-Time Clear (idempotent events · reversal) → Reconcile (six-way) → "
        "Real-Time Settle (persist & write-back) → Evidence (100% variance explained)") if en_mode else \
       "实时清（幂等事件归集 · 异常冲正） → 对账（六维互证） → 实时结（秒级落盘回写） → 凭证（差异 100% 可解释）"
APIS = "Platform Interface Recommendations (P0–P2, industry-agnostic)" if en_mode else "平台接口建议（P0–P2，跨行业通用）"
ACCEPT = ("Acceptance: six-way PASS 100% · event-to-persist P95 < 1s · duplicate charges 0 · "
          "variances 0 or 100% evidenced.") if en_mode else \
         "验收口径：六相符 PASS 100% · 事件到落盘 P95 小于 1s · 重复扣费 0 · 账实差异 0 或 100% 有凭证解释。"
BOUND = ("Boundary: one-command second-level verification is supported locally; event-driven auto-persistence "
         "requires platform event stream, inventory and entitlement ledger APIs. Every industry shares the same "
         "honest boundary statement.") if en_mode else \
        "边界声明：可做到一键秒级复核已落盘数据与增量发现；平台事件驱动的新增对象自动秒级落盘，需平台开放只读事件流、全量对象与资产清单、逐笔权益账本接口后方能达成。各行业共用同一诚实边界口径。"
AUDIT = "Tamper-evident chained SHA-256 audit log · offline verifiable via verify_audit.py" if en_mode else \
        "防篡改链式 SHA-256 审计日志 · 可用 verify_audit.py 离线验证"
SUMMARY = SUM_EN.get(d.get("summary", ""), d.get("summary", "")) if en_mode else d.get("summary", "")

color = {"PASS": "#00A87A", "WARN": "#D97706", "FAIL": "#DC2626"}
bg = {"PASS": "#E6F9F3", "WARN": "#FEF3C7", "FAIL": "#FEE2E2"}

cards = []
for r in rows:
    st = r["status"]
    dim = DIM_EN.get(r["dimension"], r["dimension"]) if en_mode else r["dimension"]
    if bi:
        dim = f"{r['dimension']} / {DIM_EN.get(r['dimension'], '')}"
    cards.append(f"""
      <div class="card">
        <div class="card-head"><span class="dim">{esc(dim)}</span><span class="pill" style="color:{color.get(st,'#64748B')};background:{bg.get(st,'#F1F5F9')}">{esc(st)}</span></div>
        <div class="item">{esc(r['item'])}</div>
        <div class="measured">{esc(r['measured'])}</div>
        <div class="note">{esc(r['note'])}</div>
      </div>""")

ledgers = [
    ("权益账 / Entitlement Ledger", "可用 / 赠送 / 冻结 · 逐笔流水 · 冲正凭证" if not en_mode else "Available / granted / frozen · event ledger · reversal evidence"),
    ("业务对象账 / Entity Ledger", "创建 / 删除 / 状态机 · 主键 ID" if not en_mode else "Create / delete / state machine · primary keys"),
    ("资产账 / Asset Ledger", "任意资产类型 · SHA 与跨端映射" if not en_mode else "Any asset type · SHA and cross-platform mapping"),
    ("合规账 / Compliance Ledger", "权属预检 · 审核状态 · 整改留痕" if not en_mode else "Rights pre-check · review state · remediation trail"),
]
ledger_html = "".join(
    f'<div class="ledger"><div class="lname">{esc(a)}</div><div class="ldesc">{esc(b)}</div></div>'
    for a, b in ledgers)

apis = [
    ("P0-1", "只读事件流 / Webhook：对象创建、删除、状态变更、权益变动、产物就绪" if not en_mode else
     "Read-only event stream / Webhook: entity create, delete, state change, entitlement movement, artifact ready"),
    ("P0-2", "全量业务对象与资产清单 API：一次枚举主键、状态与下载直链" if not en_mode else
     "Full entity and asset inventory API: enumerate keys, states and downloadable URLs"),
    ("P0-3", "逐笔权益/积分/资金账本 API：可用 / 赠送 / 冻结，返回前后余额与冲正记录" if not en_mode else
     "Per-entry entitlement/points/funds ledger API: available / granted / frozen with balances and reversals"),
    ("P1-4", "跨端资产映射 API：主键 ↔ 门户条目 ↔ 跨系统对象 ↔ 衍生任务" if not en_mode else
     "Cross-platform mapping API: key ↔ portal entry ↔ external object ↔ derived task"),
    ("P1-5", "发布/流转前合规预检：拦截禁填字段、违规署名与越权内容" if not en_mode else
     "Pre-release compliance check: block forbidden fields, improper attribution and unauthorized content"),
    ("P2-6", "同步幂等与去重：事件 ID 全局唯一，重放不重复扣费、不重复入库" if not en_mode else
     "Sync idempotency: globally unique event IDs, replay-safe without duplicate charges or rows"),
]
api_html = "".join(
    f'<div class="api-row"><span class="tag">{esc(a)}</span><span>{esc(b)}</span></div>'
    for a, b in apis)

doc = f"""<!DOCTYPE html>
<html lang="{'en' if en_mode else 'zh-CN'}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{esc(TITLE)} · {esc(d['now'])}</title>
<style>
:root{{--ink:#0F172A;--muted:#64748B;--line:#E5E7EB;--blue:#2563EB;--green:#00A87A;--bg:#F8F9FA}}
*{{box-sizing:border-box}}
body{{margin:0;background:var(--bg);color:var(--ink);font-family:-apple-system,BlinkMacSystemFont,"PingFang SC","Microsoft YaHei",sans-serif}}
.wrap{{max-width:1200px;margin:0 auto;padding:36px 28px 60px}}
.head{{display:flex;justify-content:space-between;align-items:flex-start;gap:20px;flex-wrap:wrap}}
h1{{margin:0 0 8px;font-size:32px;letter-spacing:-.02em}}
.sub{{color:var(--muted);font-size:14px;line-height:22px}}
.badge{{padding:10px 16px;border-radius:10px;background:#E6F9F3;color:var(--green);font-weight:700;font-size:14px;white-space:nowrap}}
.ind{{display:inline-block;margin-top:8px;padding:4px 10px;border-radius:999px;background:#EFF6FF;color:var(--blue);font-size:12px;font-weight:700}}
.hero{{margin-top:26px;padding:28px 32px;border-radius:16px;background:#fff;border:1px solid var(--line);display:flex;align-items:center;justify-content:space-between;gap:24px;flex-wrap:wrap}}
.big{{font-size:72px;font-weight:800;color:var(--blue);line-height:1;font-variant-numeric:tabular-nums}}
.unit{{color:var(--muted);font-size:14px;margin-top:6px}}
.hero-r{{flex:1;min-width:280px}}
.hero-r h2{{margin:0 0 8px;font-size:20px}}
.hero-r p{{margin:0;color:var(--muted);font-size:13px;line-height:20px}}
.kpis{{margin-top:20px;display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:16px}}
.kpi{{background:#fff;border:1px solid var(--line);border-radius:12px;padding:18px 20px}}
.kpi .n{{font-size:26px;font-weight:800;color:var(--blue);font-variant-numeric:tabular-nums}}
.kpi .l{{margin-top:6px;color:var(--muted);font-size:12px}}
section{{margin-top:34px}}
h3{{margin:0 0 16px;font-size:19px}}
.grid{{display:grid;grid-template-columns:repeat(auto-fit,minmax(340px,1fr));gap:16px}}
.card{{background:#fff;border:1px solid var(--line);border-radius:12px;padding:18px 20px}}
.card-head{{display:flex;justify-content:space-between;align-items:center;gap:10px}}
.dim{{font-weight:700;font-size:15px}}
.pill{{padding:3px 10px;border-radius:999px;font-size:11px;font-weight:700}}
.item{{color:var(--blue);font-size:12px;margin-top:8px;font-weight:600}}
.measured{{margin-top:8px;font-size:13px;line-height:20px}}
.note{{margin-top:6px;color:var(--muted);font-size:12px;line-height:18px}}
.ledgers{{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:14px}}
.ledger{{background:#fff;border:1px solid var(--line);border-radius:12px;padding:16px 18px}}
.lname{{font-weight:700;color:var(--blue);font-size:15px}}
.ldesc{{color:var(--muted);font-size:12px;line-height:18px;margin-top:6px}}
.flow{{margin-top:14px;padding:16px;border-radius:12px;background:#E6F9F3;color:var(--ink);font-weight:600;font-size:13px;text-align:center;line-height:22px}}
.api-row{{display:flex;gap:14px;align-items:center;background:#fff;border:1px solid var(--line);border-radius:8px;padding:12px 16px;margin-bottom:8px;font-size:13px;line-height:20px}}
.tag{{min-width:52px;font-weight:800;color:var(--blue);font-family:ui-monospace,Menlo,monospace}}
.foot{{margin-top:30px;background:#fff;border:1px solid var(--line);border-radius:12px;padding:18px 20px;color:var(--muted);font-size:12px;line-height:20px}}
.foot strong{{color:var(--ink)}}
</style></head><body><div class="wrap">
<div class="head">
  <div><h1>{esc(TITLE)}</h1>
  <div class="sub">{esc(SUB)}</div>
  <div class="sub">Check at {esc(d['checked_at'])} · <code>{esc(d['base'])}</code></div>
  <span class="ind">{'Industry' if en_mode else '行业'}: {esc(industry)} · {esc(ind_label)}</span></div>
  <div class="badge">{esc(SUMMARY)} · PASS {d['pass']} / WARN {d['warn']} / FAIL {d['fail']}</div>
</div>
<div class="hero">
  <div><div class="big">{d['elapsed']}</div><div class="unit">{'s / one-command check' if en_mode else '秒 / 一键六维复核'}</div></div>
  <div class="hero-r"><h2>{esc(HEADLINE)}</h2>
  <p>{esc(DESC)} {('Account: ' + esc(acc.get('nickname','')) + ' · balance ' + esc(acc.get('availablePoints','—'))) if acc else ''}</p></div>
</div>
<div class="kpis">
  <div class="kpi"><div class="n">{d['file_total']} / {d['size_mb']} MB</div><div class="l">{esc(K1)}</div></div>
  <div class="kpi"><div class="n">{d['asset_total']}</div><div class="l">{esc(K2)}</div></div>
  <div class="kpi"><div class="n">A {layers.get('A',0)} / B3 {layers.get('B3',0)} / C {layers.get('C',0)} / D {layers.get('D',0)}</div><div class="l">{esc(K3)}</div></div>
  <div class="kpi"><div class="n">{d['pass']} / {len(rows)}</div><div class="l">{esc(K4)}</div></div>
</div>
<section><h3>{esc(SIX)}</h3><div class="grid">{''.join(cards)}</div></section>
<section><h3>{esc(LOGIC)}</h3><div class="ledgers">{ledger_html}</div>
<div class="flow">{esc(FLOW)}</div></section>
<section><h3>{esc(APIS)}</h3>{api_html}</section>
<div class="foot"><strong>{esc(ACCEPT)}</strong><br>
{esc(BOUND)}<br>{esc(AUDIT)}</div>
</div></body></html>"""

out = os.path.join(BASE, os.path.basename(A.output))
if os.path.commonpath([os.path.realpath(BASE), os.path.realpath(out)]) != os.path.realpath(BASE):
    raise SystemExit("Output path escapes workspace root")
open(out, "w", encoding="utf-8").write(doc)
print("DASHBOARD", out, round(len(doc) / 1024, 1), "KB", "locale=" + A.locale, "industry=" + industry)
