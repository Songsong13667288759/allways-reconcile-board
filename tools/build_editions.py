#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Build the two v6 editions of AllWays Reconcile Board.

Both editions contain the same native DSH bundle code. The only differences are
the first README language, EDITION.json / RELEASE.json labels and the generated
checksum listing. ZIP entries are sorted and use a fixed timestamp so two clean
builds produce identical archive hashes.

This script never publishes anything. It refreshes the repository's top-level
RELEASE.json / CHECKSUMS.sha256 and writes self-contained ZIPs under dist/.
"""
import argparse
import hashlib
import json
import os
import shutil
import sys
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
FIXED_ZIP_TIME = (2026, 12, 25, 0, 0, 0)
SKIP_DIRS = {"__pycache__", ".git", "node_modules", ".DS_Store"}
MANAGED_NAMES = ("RELEASE.json", "CHECKSUMS.sha256")

EDITIONS = {
    "cn": {
        "label": "国内版 / Domestic (CN)",
        "readme": "README.md",
        "short": "cn",
    },
    "global": {
        "label": "Global / English-first",
        "readme": "README.en.md",
        "short": "global",
    },
}


def sha256_bytes(data):
    return hashlib.sha256(data).hexdigest()


def sha256_file(path):
    digest = hashlib.sha256()
    with open(path, "rb") as handle:
        for chunk in iter(lambda: handle.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def selected_files(package):
    """Resolve package.json#files to a sorted list of relative POSIX paths."""
    found = {}
    for pattern in package.get("files", []):
        direct = ROOT / pattern
        if any(char in pattern for char in "*?["):
            matches = sorted(ROOT.glob(pattern))
        else:
            matches = [direct] if direct.exists() else []
        for match in matches:
            if match.is_file():
                candidates = [match]
            elif match.is_dir():
                candidates = sorted(path for path in match.rglob("*") if path.is_file())
            else:
                continue
            for path in candidates:
                rel = path.relative_to(ROOT).as_posix()
                parts = path.relative_to(ROOT).parts
                if any(part in SKIP_DIRS for part in parts):
                    continue
                if path.name == ".DS_Store":
                    continue
                found[rel] = path
    return found


def build_payload(edition):
    package = json.loads((ROOT / "package.json").read_text(encoding="utf-8"))
    version = package["version"]
    files = {}
    for rel, path in selected_files(package).items():
        if rel in MANAGED_NAMES:
            continue
        files[rel] = path.read_bytes()

    # The global archive presents the English README as its primary README but
    # keeps the Chinese text under a separate name so the bilingual links remain
    # meaningful.
    if edition == "global":
        zh = files.get("README.md")
        en = files.get("README.en.md")
        if not zh or not en:
            raise SystemExit("both README.md and README.en.md are required")
        files["README.zh.md"] = zh
        files["README.md"] = en.replace(b"(README.md)", b"(README.zh.md)")

    label = EDITIONS[edition]["label"]
    files["EDITION.json"] = (json.dumps({
        "schemaVersion": "allways-edition/1",
        "edition": edition,
        "editionLabel": label,
        "package": package["name"],
        "pluginIdentifier": package["name"],
        "version": version,
        "pluginVersion": version,
        "readme": EDITIONS[edition]["readme"],
        "builtBy": "tools/build_editions.py",
        "buildDate": "2026-12-25",
    }, ensure_ascii=False, indent=2) + "\n").encode("utf-8")

    # Checksums cover every archive file except the checksum file itself.
    lines = []
    for rel in sorted(files):
        lines.append("%s  %s" % (sha256_bytes(files[rel]), rel))
    checksums = ("\n".join(lines) + "\n").encode("utf-8")
    files["CHECKSUMS.sha256"] = checksums
    release = {
        "edition": edition,
        "editionLabel": label,
        "package": package["name"],
        "pluginIdentifier": package["name"],
        "version": version,
        "pluginVersion": version,
        "builtBy": "tools/build_editions.py",
        "buildDate": "2026-12-25",
        "payloadFiles": len(files) + 1,
        "checksumsSha256": sha256_bytes(checksums),
        "connectors": [],
        "mcpWired": False,
    }
    files["RELEASE.json"] = (json.dumps(release, ensure_ascii=False, indent=2) + "\n").encode("utf-8")
    return version, files, release


def write_zip(path, files, top="allways-reconcile-board"):
    path.parent.mkdir(parents=True, exist_ok=True)
    with zipfile.ZipFile(path, "w", compression=zipfile.ZIP_DEFLATED) as archive:
        for rel in sorted(files):
            info = zipfile.ZipInfo(top + "/" + rel, date_time=FIXED_ZIP_TIME)
            info.compress_type = zipfile.ZIP_DEFLATED
            info.external_attr = (0o644 & 0xFFFF) << 16
            archive.writestr(info, files[rel])


def refresh_root_metadata():
    """Refresh top-level RELEASE.json and CHECKSUMS.sha256 for the source tree."""
    package = json.loads((ROOT / "package.json").read_text(encoding="utf-8"))
    version = package["version"]
    rels = sorted(rel for rel in selected_files(package) if rel != "CHECKSUMS.sha256")
    # RELEASE.json records checksumsSha256 (of this file), so it cannot itself be
    # listed inside the checksum file without a circular hash.
    rels = [rel for rel in rels if rel != "RELEASE.json"]
    lines = []
    for rel in rels:
        path = ROOT / rel
        if path.is_file():
            lines.append("%s  %s" % (sha256_file(path), rel))
    checksums = ROOT / "CHECKSUMS.sha256"
    checksums.write_text("\n".join(lines) + "\n", encoding="utf-8")
    release = {
        "edition": "cn",
        "editionLabel": EDITIONS["cn"]["label"],
        "package": package["name"],
        "pluginIdentifier": package["name"],
        "version": version,
        "pluginVersion": version,
        "builtBy": "tools/build_editions.py",
        "buildDate": "2026-12-25",
        "payloadFiles": len(rels) + 2,
        "checksumsSha256": sha256_file(checksums),
        "connectors": [],
        "mcpWired": False,
    }
    (ROOT / "RELEASE.json").write_text(
        json.dumps(release, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )


def verify_dist(dist):
    """Verify the SHA256SUMS.txt next to the built archives."""
    sums = dist / "SHA256SUMS.txt"
    if not sums.is_file():
        raise SystemExit("missing %s — run the build first" % sums)
    for line in sums.read_text(encoding="utf-8").splitlines():
        if not line.strip():
            continue
        digest, name = line.split(None, 1)
        target = dist / name.lstrip("*")
        actual = sha256_file(target)
        if actual != digest:
            raise SystemExit("checksum mismatch: %s" % target)
    print("All archives in %s match SHA256SUMS.txt" % dist)


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--out", default=str(ROOT / "dist"), help="output directory (default: dist/)")
    parser.add_argument("--check", action="store_true", help="only verify the existing dist sums")
    args = parser.parse_args(argv)
    dist = Path(args.out).resolve()
    if args.check:
        verify_dist(dist)
        return 0

    # Make sure the generated metadata directories/files are not copied into an
    # installation by accident. package.json#files controls the selection.
    dist.mkdir(parents=True, exist_ok=True)
    version = None
    summaries = []
    for edition in ("cn", "global"):
        version, files, release = build_payload(edition)
        short = EDITIONS[edition]["short"]
        filename = "AllWays_Reconcile_Board_v%s_%s.zip" % (version, short)
        zip_path = dist / filename
        write_zip(zip_path, files)
        (dist / ("RELEASE.%s.json" % short)).write_text(
            json.dumps(release, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
        )
        summaries.append((filename, sha256_file(zip_path), len(files), release["payloadFiles"]))
        print("built %s (%d files, sha256 %s)" % (zip_path, len(files), sha256_file(zip_path)))

    (dist / "SHA256SUMS.txt").write_text(
        "".join("%s  %s\n" % (digest, name) for name, digest, _, _ in summaries),
        encoding="utf-8",
    )
    (dist / "build-report.json").write_text(
        json.dumps({
            "version": version,
            "schema": "allways-build-report/1",
            "buildDate": "2026-12-25",
            "archives": [
                {"name": name, "sha256": digest, "files": count}
                for name, digest, count, _ in summaries
            ],
        }, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )
    refresh_root_metadata()
    print("refreshed RELEASE.json and CHECKSUMS.sha256")
    verify_dist(dist)
    return 0


if __name__ == "__main__":
    sys.exit(main())
