#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Capability catalog — local market browse, search, integrity check, listing export.

Capability class: in-client plugin market browse/search (comparable to DSH
ecosystem plugins such as dsh-market). Independent Python standard-library
implementation for AllWays Reconcile Board; it lists only capabilities bundled
with this plugin, downloads nothing and claims no affiliation with dsh-market.

Usage:
    python3 catalog.py list [--tag TAG] [--kind module] [--json]
    python3 catalog.py search <terms...> [--json]
    python3 catalog.py info <id>
    python3 catalog.py check
    python3 catalog.py export --edition cn|global [--out FILE]

Exit codes: 0 ok; 1 integrity failure or unknown id; 2 bad usage.
"""
import argparse
import json
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CATALOG = os.path.join(ROOT, "modules", "catalog", "catalog.json")
PLUGIN_VERSION = "6.0.0"


def load_catalog():
    with open(CATALOG, encoding="utf-8") as f:
        return json.load(f)


def text_blob(entry):
    parts = [entry.get("id", ""), entry.get("name", ""), entry.get("nameZh", ""),
             entry.get("summary", ""), entry.get("summaryZh", ""), entry.get("parityOf") or ""]
    parts.extend(entry.get("tags", []))
    return " ".join(parts).lower()


def score(entry, terms):
    blob = text_blob(entry)
    total = 0
    for term in terms:
        t = term.lower()
        if not t:
            continue
        if t == entry.get("id", "").lower():
            total += 6
        if t in entry.get("tags", []) or t in [x.lower() for x in entry.get("tags", [])]:
            total += 4
        if t in entry.get("id", "").lower():
            total += 3
        total += blob.count(t)
    return total


def print_table(entries, as_json, locale):
    if as_json:
        print(json.dumps(entries, ensure_ascii=False, indent=2))
        return
    zh = locale == "zh"
    print("| id | " + ("名称" if zh else "Name") + " | " + ("类型" if zh else "Kind") + " | "
          + ("入口" if zh else "Entry") + " | " + ("说明" if zh else "Summary") + " |")
    print("|---|---|---|---|---|")
    for e in entries:
        name = e.get("nameZh") if zh else e.get("name")
        summary = e.get("summaryZh") if zh else e.get("summary")
        print(f"| `{e['id']}` | {name} | {e.get('kind', '')} | `{e.get('entry', '')}` | {summary} |")


def cmd_list(args):
    cat = load_catalog()
    entries = cat.get("entries", [])
    if args.tag:
        tag = args.tag.lower()
        entries = [e for e in entries if tag in [t.lower() for t in e.get("tags", [])]]
    if args.kind:
        entries = [e for e in entries if e.get("kind") == args.kind]
    print_table(entries, args.json, args.locale)
    return 0


def cmd_search(args):
    cat = load_catalog()
    terms = args.terms
    ranked = []
    for e in cat.get("entries", []):
        s = score(e, terms)
        if s > 0:
            ranked.append((s, e))
    ranked.sort(key=lambda pair: (-pair[0], pair[1]["id"]))
    hits = [dict(e, _score=s) for s, e in ranked]
    if args.json:
        print(json.dumps(hits, ensure_ascii=False, indent=2))
    elif not hits:
        print("no capability matched:", " ".join(terms))
    else:
        print_table(hits, False, args.locale)
        print("\ntop match: " + hits[0]["id"] + f" (score {hits[0]['_score']})")
    return 0


def cmd_info(args):
    cat = load_catalog()
    for e in cat.get("entries", []):
        if e.get("id") == args.id:
            exists = os.path.isfile(os.path.join(ROOT, e.get("entry", "")))
            out = dict(e)
            out["entryExists"] = exists
            print(json.dumps(out, ensure_ascii=False, indent=2))
            return 0 if exists else 1
    print(f"ERROR: unknown capability id: {args.id}", file=sys.stderr)
    return 1


def cmd_check(_args):
    cat = load_catalog()
    entries = cat.get("entries", [])
    ids, problems = set(), []
    for e in entries:
        cid = e.get("id")
        if not cid or cid in ids:
            problems.append(f"missing or duplicate id: {cid!r}")
        ids.add(cid)
        entry = e.get("entry", "")
        if not os.path.isfile(os.path.join(ROOT, entry)):
            problems.append(f"{cid}: entry missing: {entry}")
        if not e.get("summary") or not e.get("nameZh"):
            problems.append(f"{cid}: missing bilingual summary/nameZh")
    print(f"CATALOG check: {len(entries)} capabilities, {len(problems)} problem(s)")
    for p in problems:
        print("  -", p)
    return 1 if problems else 0


def cmd_export(args):
    cat = load_catalog()
    locale = "zh-CN" if args.edition == "cn" else "en"
    capabilities = []
    for e in cat.get("entries", []):
        if args.edition == "cn" and e.get("surface") == "mcp":
            continue  # Domestic edition is skill-only: zero local-process connectors
        capabilities.append({
            "id": e["id"],
            "name": e.get("nameZh") if args.edition == "cn" else e.get("name"),
            "kind": e.get("kind"),
            "surface": e.get("surface"),
            "status": e.get("status"),
            "entry": e.get("entry"),
            "summary": e.get("summaryZh") if args.edition == "cn" else e.get("summary"),
        })
    out = {
        "schema": "allways-market-listing-excerpt/1",
        "edition": args.edition,
        "locale": locale,
        "pluginIdentifier": cat.get("pluginIdentifier"),
        "pluginVersion": PLUGIN_VERSION,
        "capabilityCount": len(capabilities),
        "capabilities": capabilities,
        "note": "Generated from modules/catalog/catalog.json; attach to an edition listing or submit with reviewer notes.",
    }
    payload = json.dumps(out, ensure_ascii=False, indent=2) + "\n"
    if args.out:
        with open(os.path.abspath(args.out), "w", encoding="utf-8") as f:
            f.write(payload)
        print(f"CATALOG export {args.edition}: {len(capabilities)} capabilities -> {args.out}")
    else:
        sys.stdout.write(payload)
    return 0


def main():
    ap = argparse.ArgumentParser(description="AllWays capability catalog")
    ap.add_argument("--locale", choices=("zh", "en"), default="zh")
    sub = ap.add_subparsers(dest="cmd", required=True)

    p = sub.add_parser("list")
    p.add_argument("--tag")
    p.add_argument("--kind")
    p.add_argument("--json", action="store_true")
    p.set_defaults(func=cmd_list)

    p = sub.add_parser("search")
    p.add_argument("terms", nargs="+")
    p.add_argument("--json", action="store_true")
    p.set_defaults(func=cmd_search)

    p = sub.add_parser("info")
    p.add_argument("id")
    p.set_defaults(func=cmd_info)

    p = sub.add_parser("check")
    p.set_defaults(func=cmd_check)

    p = sub.add_parser("export")
    p.add_argument("--edition", choices=("cn", "global"), required=True)
    p.add_argument("--out")
    p.set_defaults(func=cmd_export)

    A = ap.parse_args()
    return A.func(A)


if __name__ == "__main__":
    sys.exit(main())
