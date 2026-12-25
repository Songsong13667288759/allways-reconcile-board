#!/usr/bin/env python3
"""Build the official DSH plugin-index (format 1) for the Discover tab.

After the public GitHub repository exists and `configure_public_urls.py` has
filled the owner, run:

    python3 tools/build_discover_index.py --github-owner OWNER

It writes `site/dsh/index.json` and `site/dsh/icons/icon.svg`. The index does
not install anything; it only publishes a source manifest DSH can validate.
"""
from __future__ import annotations

import argparse
import json
import re
import shutil
import subprocess
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OWNER_RE = re.compile(r"^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})$")
SHA_RE = re.compile(r"^[0-9a-f]{40}$")


def git_head() -> str:
    result = subprocess.run(["git", "-C", str(ROOT), "rev-parse", "HEAD"],
                            capture_output=True, text=True, check=True)
    return result.stdout.strip()


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--github-owner", required=True)
    parser.add_argument("--repo", default="allways-reconcile-board")
    parser.add_argument("--commit", default=None,
                        help="40-hex commit containing the plugin package; defaults to git HEAD")
    args = parser.parse_args()
    owner = args.github_owner
    if not OWNER_RE.match(owner):
        raise SystemExit("invalid GitHub owner")
    commit = args.commit or git_head()
    if not SHA_RE.match(commit):
        raise SystemExit("--commit must be a full 40-character lowercase git SHA")

    package = json.loads((ROOT / "package.json").read_text(encoding="utf-8"))
    listings = {}
    for name in ("listing.cn.json", "listing.global.json"):
        listings[name] = json.loads((ROOT / "marketplace" / name).read_text(encoding="utf-8"))
    cn, en = listings["listing.cn.json"], listings["listing.global.json"]
    base = f"https://github.com/{owner}/{args.repo}"
    site = f"https://{owner.lower()}.github.io/{args.repo}/"
    stamp = int(datetime(2026, 12, 25, tzinfo=timezone.utc).timestamp())
    out_dir = ROOT / "site" / "dsh"
    (out_dir / "icons").mkdir(parents=True, exist_ok=True)
    icon_src = ROOT / "icon.svg"
    shutil.copyfile(icon_src, out_dir / "icons" / "icon.svg")
    index = {
        "format": 1,
        "title": {"en": "AllWays Reconcile Board · Plugin index", "zh": "AllWays Reconcile Board · 插件索引"},
        "description": {
            "en": "A self-published plugin index for AllWays Reconcile Board (not a DeepSeek-operated source).",
            "zh": "AllWays Reconcile Board 自发布的插件索引（非 DeepSeek 运营的官方源）。",
        },
        "plugins": [{
            "name": package["name"],
            "title": {"en": "AllWays Reconcile Board", "zh": "AllWays Reconcile Board · 全能对账中枢"},
            "description": {"en": en["shortDescription"], "zh": cn["shortDescription"]},
            "icon": "icons/icon.svg",
            "author": en["developerName"],
            "homepage": site,
            "repository": {"url": base},
            "versions": [{
                "version": package["version"],
                "publishTimestamp": stamp,
                "source": {"type": "git", "url": base, "commit": commit},
                "engines": {"dsh": package["engines"]["dsh"]},
            }],
        }],
    }
    target = out_dir / "index.json"
    target.write_text(json.dumps(index, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print("wrote", target.relative_to(ROOT))
    print("index URL:", site + "dsh/index.json")
    print("plugin source commit:", commit)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

