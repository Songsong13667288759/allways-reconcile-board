#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""One-command CI gate: manifest validation + unit tests + live check + editions."""
import argparse
import glob
import os
import subprocess
import sys
import tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
SCRIPTS = os.path.join(ROOT, "skills", "six-way-reconcile-dashboard", "scripts")
TESTS = os.path.join(ROOT, "tests", "test_plugin.py")
BUILD = os.path.join(ROOT, "tools", "build_editions.py")

VALIDATOR_PATTERNS = (
    os.path.expanduser("~/.workbuddy/plugins/cache/workbuddy-builtin/skill-plugin-creator/*/scripts/validate_plugin.py"),
    os.path.expanduser("~/.workbuddy/plugins/cache/workbuddy-builtin/*/skills/plugin-creator/scripts/validate_plugin.py"),
    "/Applications/WorkBuddy.app/Contents/Resources/app.asar.unpacked/resources/plugins/"
    "workbuddy-builtin/skills/plugin-creator/scripts/validate_plugin.py",
)

p = argparse.ArgumentParser()
p.add_argument("workspace", nargs="?", default=os.getcwd())
p.add_argument("--locale", choices=("zh", "en", "bilingual"), default="zh")
A = p.parse_args()

steps = []
validator = None
for pattern in VALIDATOR_PATTERNS:
    for hit in sorted(glob.glob(pattern)):
        if os.path.isfile(hit):
            validator = hit
            break
    if validator:
        break
if validator:
    steps.append(("manifest validation", [sys.executable, validator, ROOT]))
steps.append(("unit + integration tests", [sys.executable, TESTS]))
steps.append(("six-way reconciliation", [sys.executable, os.path.join(SCRIPTS, "six_check.py"), A.workspace,
                                         "--locale", A.locale]))
steps.append(("HTML dashboard", [sys.executable, os.path.join(SCRIPTS, "render_dashboard.py"), A.workspace,
                                 "--locale", A.locale]))
steps.append(("audit chain verification", [sys.executable, os.path.join(SCRIPTS, "verify_audit.py"), A.workspace]))

failed = []
for name, cmd in steps:
    print(f"\n=== {name} ===")
    r = subprocess.run(cmd, capture_output=True, text=True)
    out = (r.stdout + r.stderr).strip()
    if out:
        print(out[-3000:])
    if r.returncode != 0:
        failed.append((name, r.returncode))

print("\n=== dual-edition build (domestic CN + global) ===")
with tempfile.TemporaryDirectory(prefix="allways-ci-") as tmp:
    r = subprocess.run([sys.executable, BUILD, "--out", tmp], capture_output=True, text=True)
    out = (r.stdout + r.stderr).strip()
    print(out[-2000:])
    if r.returncode != 0:
        failed.append(("dual-edition build", r.returncode))
    else:
        import json
        rep = json.load(open(os.path.join(tmp, "release_report.json"), encoding="utf-8"))
        for ed in rep["editions"]:
            v = ed["validation"]
            if not v["ran"]:
                print(f"warning: validator unavailable for {ed['edition']} edition")
            elif v["errors"]:
                failed.append((f"{ed['edition']} edition validation", 1))
total = len(steps) + 1
print("\nCI SUMMARY:", "PASS" if not failed else "FAIL", f"({total - len(failed)}/{total})")
if failed:
    print("FAILED:", failed)
    sys.exit(1)
