#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""AllWays Reconcile Board v6.0.0 — Python-side acceptance checks.

These checks cover the files and engines that complement tests/test_dsh.mjs:
source hygiene, version stamps, honest industry profiles, and a real invocation
of the bundled six_check.py on a throw-away empty workspace.
"""
import ast
import json
import os
import subprocess
import sys
import tempfile
import unittest

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SCRIPTS = os.path.join(ROOT, "skills", "six-way-reconcile-dashboard", "scripts")


def read(path):
    with open(os.path.join(ROOT, path), encoding="utf-8") as handle:
        return handle.read()


class TestV6Package(unittest.TestCase):
    def test_manifest_v6(self):
        pkg = json.loads(read("package.json"))
        self.assertEqual(pkg["name"], "allways-reconcile-board")
        self.assertEqual(pkg["version"], "6.0.0")
        self.assertEqual(pkg["dsh"]["bundle"]["patch"], "./cordis.patch.yml")
        self.assertEqual(pkg["dsh"]["client"]["platform"], "web")
        self.assertIn("@deepseek-ai/dsh-client-locale", pkg["dsh"]["client"]["inject"])
        self.assertEqual(pkg["exports"]["."], "./index.js")
        self.assertEqual(pkg["exports"]["./client"], "./client.js")
        self.assertTrue(os.path.isfile(os.path.join(ROOT, "cordis.patch.yml")))
        self.assertTrue(os.path.isfile(os.path.join(ROOT, "icon.svg")))

    def test_locale_metadata(self):
        for locale in ("zh", "en"):
            data = json.loads(read("locale/%s.json" % locale))
            meta = data.get("meta", {})
            self.assertTrue(meta.get("title"), locale)
            self.assertTrue(meta.get("description"), locale)
            self.assertEqual(meta.get("detail"), "docs/DETAIL.md")
        self.assertIn("AllWays", read("locale/zh.json"))
        self.assertIn("AllWays", read("locale/en.json"))
        self.assertTrue(os.path.isfile(os.path.join(ROOT, "docs", "DETAIL.md")))

    def test_required_docs_and_review_materials(self):
        for rel in (
            "README.md", "README.en.md", "LICENSE", "PRIVACY.md", "SECURITY.md",
            "CHANGELOG.md", "RELEASE.json", "CHECKSUMS.sha256",
            "docs/ARCHITECTURE.md", "docs/VERIFICATION.md", "docs/DETAIL.md",
            "marketplace/listing.json", "marketplace/listing.global.json",
            "marketplace/SUBMISSION_GUIDE.md", "marketplace/listing.cn.json",
            "tests/CASES.md", "tests/test_dsh.mjs",
            "profiles/industries.json",
            "skills/six-way-reconcile-dashboard/scripts/six_check.py",
            "skills/six-way-reconcile-dashboard/scripts/verify_audit.py",
            "skills/six-way-reconcile-dashboard/scripts/render_dashboard.py",
            "modules/ctx_ledger.py", "modules/ctx_inspect.py", "modules/workbench.py",
            "modules/catalog.py", "mcp/server.py",
        ):
            self.assertTrue(os.path.isfile(os.path.join(ROOT, rel)), "missing %s" % rel)

    def test_no_debug_tokens_or_secret_material_left(self):
        bad_markers = ("allways-debug-auth", "allways-entry-url")
        secret_shapes = ("sk-" + "A" * 20, "ghp_" + "A" * 20, "AIza" + "A" * 30)
        for base, dirs, names in os.walk(ROOT):
            dirs[:] = [d for d in dirs if d not in ("__pycache__", "node_modules", "dist")]
            for name in names:
                if not name.endswith((".js", ".mjs", ".py", ".json", ".md", ".yml", ".yaml", ".html", ".txt")):
                    continue
                path = os.path.join(base, name)
                if os.path.abspath(path) == os.path.abspath(__file__):
                    # This test defines the forbidden markers; it is not product code.
                    continue
                with open(path, encoding="utf-8", errors="ignore") as handle:
                    text = handle.read()
                for marker in bad_markers:
                    self.assertNotIn(marker, text, "%s in %s" % (marker, path))
                for shape in secret_shapes:
                    self.assertNotIn(shape, text, "secret-shaped string in %s" % path)

    def test_listing_editions_are_v6(self):
        for rel in ("marketplace/listing.cn.json", "marketplace/listing.global.json"):
            data = json.loads(read(rel))
            self.assertEqual(data["pluginVersion"], "6.0.0")
            self.assertEqual(data["pluginIdentifier"], "allways-reconcile-board")
            self.assertTrue(data["displayName"])
            self.assertTrue(data["longDescription"])
            self.assertIn("capabilities", data)
            self.assertIn("compliance", data)
            self.assertIn("networkCalls", data["compliance"])
        listing = json.loads(read("marketplace/listing.json"))
        self.assertEqual(listing["pluginVersion"], "6.0.0")
        self.assertIn("schemaVersion", listing)

    def test_vendor_release_matrix_is_complete_and_honest(self):
        data = json.loads(read("marketplace/vendors/vendor-release-matrix.json"))
        vendors = data["vendors"]
        self.assertEqual(len(vendors), 16)
        self.assertEqual(data["sourceVersion"], "6.0.0")
        self.assertEqual(data["counts"], {"R0": 1, "R1": 8, "R2": 5, "R3": 2})
        ids = {v["id"] for v in vendors}
        self.assertEqual(ids, {
            "anthropic", "openai", "google", "xai", "alibaba", "deepseek",
            "bytedance", "moonshot", "zhipu", "tencent", "baidu", "huawei",
            "meta", "mistral", "nvidia", "amazon",
        })
        required_fields = (
            "vendor", "products", "market", "marketUrl", "submitUrl", "channel",
            "mode", "stage", "edition", "summaryZh", "summaryEn", "requirements",
            "blockers", "next", "sources",
        )
        for vendor in vendors:
            for field in required_fields:
                self.assertTrue(vendor.get(field), "%s missing %s" % (vendor["id"], field))
            self.assertTrue(vendor["marketUrl"].startswith("https://"))
            self.assertTrue(vendor["submitUrl"].startswith("https://"))
            self.assertTrue(vendor["sources"])
            self.assertTrue(all(source["url"].startswith("https://") for source in vendor["sources"]))
        stages = {vendor["id"]: vendor["stage"] for vendor in vendors}
        self.assertEqual(stages["deepseek"], "R0")
        self.assertEqual(sum(1 for value in stages.values() if value == "R0"), 1)
        self.assertTrue(all(
            vendor["edition"].startswith("未构建")
            for vendor in vendors if vendor["id"] != "deepseek"
        ))
        total_text = json.dumps(data, ensure_ascii=False)
        for alias in ("ChatGPT", "Gemini", "Grok", "Qwen", "DeepSeek", "豆包",
                      "Kimi", "GLM", "混元", "文心", "盘古", "Muse", "Mistral",
                      "Nemotron", "Nova"):
            self.assertIn(alias, total_text, alias)
        self.assertIn("没有一条记录代表已经提交", read("marketplace/vendors/VENDOR_RELEASE_MATRIX.md"))
        for vendor_id in ids:
            self.assertTrue(os.path.isfile(os.path.join(
                ROOT, "marketplace", "vendors", "editions", vendor_id + ".md")))


class TestEngines(unittest.TestCase):
    def test_all_python_files_parse(self):
        for base, dirs, names in os.walk(ROOT):
            dirs[:] = [d for d in dirs if d not in ("__pycache__", "node_modules")]
            for name in names:
                if name.endswith(".py"):
                    path = os.path.join(base, name)
                    with open(path, encoding="utf-8") as handle:
                        ast.parse(handle.read(), filename=path)

    def test_version_stamps_are_v6(self):
        for rel in (
            "skills/six-way-reconcile-dashboard/scripts/six_check.py",
            "skills/six-way-reconcile-dashboard/scripts/render_dashboard.py",
            "modules/ctx_ledger.py", "modules/ctx_inspect.py",
            "modules/workbench.py", "modules/catalog.py", "mcp/server.py",
        ):
            text = read(rel)
            self.assertIn("6.0.0", text, rel)

    def test_industry_status_is_honest(self):
        data = json.loads(read("profiles/industries.json"))
        self.assertEqual(data["universal"]["status"], "framework")
        industries = data["industries"]
        self.assertEqual(len(industries), 10)
        self.assertEqual(industries["music"]["status"], "verified")
        for key, value in industries.items():
            self.assertIn(value["status"], ("verified", "configured"), key)
            if key != "music":
                self.assertEqual(value["status"], "configured", key)

    def test_six_check_on_temporary_workspace(self):
        with tempfile.TemporaryDirectory(prefix="allways-py-test-") as tmp:
            with open(os.path.join(tmp, "README.md"), "w", encoding="utf-8") as handle:
                handle.write("# Empty evidence workspace\n")
            proc = subprocess.run(
                [sys.executable, os.path.join(SCRIPTS, "six_check.py"), tmp,
                 "--industry", "auto", "--no-audit", "--locale", "en"],
                capture_output=True, text=True, timeout=120,
            )
            self.assertEqual(proc.returncode, 0, proc.stderr[-2000:])
            with open(os.path.join(tmp, "_six_check_summary.json"), encoding="utf-8") as handle:
                summary = json.load(handle)
            self.assertEqual(summary["plugin"], "AllWays Reconcile Board")
            self.assertEqual(summary["plugin_version"], "6.0.0")
            self.assertEqual(len(summary["rows"]), 6)
            self.assertGreaterEqual(summary["warn"], 1)

    def test_no_telemetry_network_keys_in_listing(self):
        data = json.loads(read("marketplace/listing.cn.json"))
        compliance = data["compliance"]
        self.assertEqual(compliance["telemetry"], "none")
        self.assertEqual(compliance["personalDataCollected"], "none")
        joined = json.dumps(compliance, ensure_ascii=False).lower()
        self.assertIn("catalog", joined)


if __name__ == "__main__":
    unittest.main(verbosity=2)
