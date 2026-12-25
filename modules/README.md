# Capability Modules — optional v4-era CLI suite (bundled with v6.0.0)

Four additional capability classes are bundled as independent, Python
standard-library implementations. Each one is local-only, deterministic where it
produces artifacts, read-only on source files, and writes only the outputs named
on the command line.

> These modules are the earlier standalone CLI suite. In v6.0.0 the four
> capabilities are also implemented natively inside the DSH bundle
> (Reconcile, Context, Workbench and Market panels + five `allways_*` tools).
> The files here stay optional; they are not the DSH plugin entry point.

> **No affiliation, no copied code.** The `parityOf` fields in
> `catalog/catalog.json` name the DSH (DeepSeek Harness) ecosystem plugin whose
> *capability class* is independently re-implemented here: `billion-context`
> (long-session context compression), `dsh-context` (context dashboard),
> `Better Sidebar` (sidebar workbench) and `dsh-market` (plugin market browse).
> None of their source is bundled, none of them is required at runtime, and
> their behaviour inside DSH is not claimed to be reproduced — the DSH plugin
> protocol, UI runtime and remote registries are out of scope.

## 1. `ctx_ledger.py` — layered context ledger (Billion Context class)

Extractive compression of long notes/transcripts into a layered digest inside a
token budget: L3 digest → L1 facts (must / never / 结论 / 决定 / 金额 / 截止 /
IDs / dates) → L2 narrative. Every kept line keeps `[source:line]` provenance.

```bash
python3 modules/ctx_ledger.py notes/ report.md --budget 4000 --locale zh --out 上下文账本
# writes 上下文账本.md and 上下文账本.json
```

Guarantees: output token estimate ≤ budget; no rewriting or generation (so no
hallucinated facts); source files untouched; identical inputs + budget → identical
JSON. Boundary: compression is extractive, not semantic — dropped material stays
in the sources, never in the ledger.

## 2. `ctx_inspect.py` — context composition inspector (dsh-context class)

Shows what the workspace actually carries: files, chars and estimated tokens per
category, top contributors, budget fit, latest six-way verdict, audit actors and
tools, and evolution between snapshots.

```bash
python3 modules/ctx_inspect.py . --budget 100000 --save-snapshot
python3 modules/ctx_inspect.py . --compare --locale en --out 上下文构成.md
```

Token counts are deterministic estimates (1 per CJK char, 1 per 4 ASCII chars),
not a target model's tokenizer. Snapshot file: `_ctx_snapshot.json`.

## 3. `workbench.py` — offline sidebar workbench (Better Sidebar class)

Builds one self-contained `工作台侧栏.html` (no external fonts/scripts/CDN) with
tabs: Overview, Files (tree + text preview for files ≤ `--embed-limit`),
Reconcile (six-way rows + baseline drift), Audit (last 20 chained events), Git
(branch, last 5 commits, status via read-only `git` commands) and Ext Tabs.

```bash
python3 modules/workbench.py . --out 工作台侧栏.html --locale zh
```

Third-party tab registration: drop a `sidebar.tabs.json` in the workspace:

```json
[
  {"title": "Release notes", "kind": "text", "content": "Plain text shown inside the tab."},
  {"title": "Project site", "kind": "link", "href": "https://example.com/project"}
]
```

Boundary: the HTML never executes shell commands and never performs terminal or
file writes — previews are embedded text only. A browser-side terminal is
deliberately **not** implemented.

## 4. `catalog.py` — capability catalog (dsh-market class)

Browse, search, integrity-check and export the bundled capability catalog
(`catalog/catalog.json`): modules, surfaces, tags, and honest capability-class
mapping. No remote downloads, no installs from the network.

```bash
python3 modules/catalog.py list --tag context
python3 modules/catalog.py search context compress
python3 modules/catalog.py info ctx-ledger
python3 modules/catalog.py check
python3 modules/catalog.py export --edition global --out listing_excerpt.json
```

`export --edition cn` intentionally omits the `mcp-server` entry, mirroring the
Domestic edition's zero-local-process-connector stance.

## Exit codes (all modules)

| Code | Meaning |
|---|---|
| 0 | Success |
| 1 | Catalog integrity failure (missing entry / unknown id) |
| 2 | Bad path, no readable input, output escaping the workspace, invalid budget |
