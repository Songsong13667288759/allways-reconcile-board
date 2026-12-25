# Benchmark — AllWays Reconcile Board v6.0.0

Historical synthetic smoke measurement (2026-12-25, earlier v4-era
environment; synthetic data only, temporary directory removed after the run).
The exact throw-away fixture generator was not retained, and this was not
re-run for the final v6.0.0 native DSH bundle. Use it only as an
order-of-magnitude reference, not as a reproducible SLA.

## Environment

| Item | Value |
|---|---|
| Platform | Darwin 25.5.0 (x86_64) |
| Python | 3.13.12 |
| CPU cores | 8 |
| Plugin version | 6.0.0 |

## Synthetic dataset

| Item | Count |
|---|---|
| Entity groups | 500 |
| Entities (songs) | 1000 |
| Sync directory asset files | 2000 |
| Asset manifest rows | 2000 |
| Full-disk index rows | 2009 |
| Total dataset size | 7.86 MB |

## Results (wall-clock, includes Python interpreter start-up)

| Operation | Time | Exit | Verdict |
|---|---|---|---|
| Light six-way check (size + magic header, 2000 assets) | **1.383 s** | 0 | PASS 6 / WARN 0 / FAIL 0 |
| Deep six-way check (adds SHA-256 for every manifest row) | **2.59 s** | 0 | PASS 6 / WARN 0 / FAIL 0 |
| Baseline compare run (--compare-baseline) | **1.483 s** | 0 | drift = 0 (expected 0) |
| HTML dashboard render (self-contained) | **0.158 s** | 0 | 10.0 KB output |
| Audit chain verify (1 event(s)) | **0.234 s** | 0 | intact |

Internal check timers reported by `_six_check_summary.json`: light 0.949 s, deep 2.194 s.

For current measurements, run the real checker on a workspace you own (or
reuse `tests/test_plugin.py` / `tests/test_dsh.mjs`). Numbers depend on
hardware, OS file cache and Python build.
