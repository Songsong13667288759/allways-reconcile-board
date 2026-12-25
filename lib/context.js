// Context capabilities for the native bundle:
//  - a v5 composition scanner inspired by DSH Context's inspection surface;
//  - a bridge to the v4.2 extractive, offline context-ledger engine.
import fsp from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { walkWorkspace } from './workspace.js';
import { PACKAGE_ROOT, findPython } from './reconcile.js';

const execFileP = promisify(execFile);
export const CONTEXT_BUDGET_DEFAULT = 100000;
export const LEDGER_BUDGET_DEFAULT = 4000;
export const LEDGER_BUDGET_MIN = 400;
export const LEDGER_BUDGET_MAX = 40000;
export const COMPOSITION_MAX_FILES = 5000;
export const COMPOSITION_TEXT_MAX_BYTES = 4 * 1024 * 1024;

export const CONTEXT_SKIP_DIRS = ['.git', '__pycache__', 'node_modules', '.workbuddy'];
export const CONTEXT_CATEGORY_KEYS = ['rules', 'references', 'scripts', 'data', 'assets', 'docs', 'other'];
const SELF_FILES = new Set(['_ctx_snapshot.json', '_ctx_inspect.json']);
const TEXT_EXTS = new Set([
  '.md', '.txt', '.py', '.json', '.jsonl', '.csv', '.tsv', '.html', '.svg', '.yml', '.yaml', '.log',
  '.js', '.mjs', '.cjs', '.jsx', '.ts', '.tsx', '.css', '.xml', '.toml', '.ini', '.sh', '.sql', '.rst',
]);
const ASSET_EXTS = new Set([
  '.wav', '.mp3', '.flac', '.m4a', '.aac', '.ogg', '.mp4', '.mov', '.mkv', '.webm', '.png', '.jpg',
  '.jpeg', '.gif', '.webp', '.bmp', '.tif', '.tiff', '.pdf', '.zip', '.tar', '.gz', '.7z', '.rar',
  '.xlsx', '.xls', '.docx', '.doc', '.pptx', '.ppt', '.csv', '.tsv',
]);
const DATA_EXTS = new Set(['.json', '.jsonl', '.csv', '.tsv']);
const SCRIPT_EXTS = new Set(['.py']);
const DOC_EXTS = new Set(['.md', '.txt']);

export function clampBudget(value, fallback = LEDGER_BUDGET_DEFAULT) {
  const number = Number.parseInt(value, 10);
  if (!Number.isFinite(number)) return fallback;
  return Math.max(LEDGER_BUDGET_MIN, Math.min(LEDGER_BUDGET_MAX, number));
}

export function estimateTokens(text) {
  const input = String(text || '');
  const cjk = (input.match(/[\u3400-\u9fff\u3040-\u30ff\uac00-\ud7af]/g) || []).length;
  const words = input.match(/[A-Za-z0-9_][A-Za-z0-9_./:%+\-]*/g) || [];
  const wordChars = words.reduce((total, word) => total + word.length, 0);
  return cjk + Math.ceil(wordChars / 4);
}

export function categorizeContextFile(rel) {
  const p = String(rel).toLowerCase();
  const base = path.posix.basename(p);
  if (/(^|\/)(skill\.md|plugin\.json|mcp\.json|cli\.json)$/.test(p) || /schema|contract|规范|契约/.test(base)) return 'rules';
  if (/(^|\/)(references?\/|reference\/)/.test(p) || /(guide|readme|changelog|terms|policy|指南|说明)/.test(base)) return 'references';
  const ext = path.posix.extname(p);
  if (SCRIPT_EXTS.has(ext)) return 'scripts';
  if (DATA_EXTS.has(ext)) return 'data';
  if (ASSET_EXTS.has(ext)) return 'assets';
  if (DOC_EXTS.has(ext)) return 'docs';
  return 'other';
}

export async function computeComposition(root, { budget = CONTEXT_BUDGET_DEFAULT } = {}) {
  const numericBudget = Math.max(1000, Math.min(500000, Number(budget) || CONTEXT_BUDGET_DEFAULT));
  const scan = await walkWorkspace(root, { maxFiles: COMPOSITION_MAX_FILES, skipDirs: CONTEXT_SKIP_DIRS, includeSizes: true });
  const categories = Object.fromEntries(CONTEXT_CATEGORY_KEYS.map((key) => [key, { files: 0, bytes: 0, chars: 0, est_tokens: 0, share: 0 }]));
  const extensionStats = new Map();
  let totalFiles = 0;
  let totalBytes = 0;
  let budgetShared = 0;
  let scannedChars = 0;
  let scannedTokens = 0;
  const files = [];
  for (const file of scan.files) {
    if (SELF_FILES.has(path.posix.basename(file.path)) || path.posix.basename(file.path).startsWith('allways-selftest-')) continue;
    totalFiles += 1;
    totalBytes += file.size || 0;
    if ((file.size || 0) > COMPOSITION_TEXT_MAX_BYTES) continue;
    const ext = path.posix.extname(file.path).toLowerCase();
    if (!TEXT_EXTS.has(ext)) continue;
    let text;
    try { text = await fsp.readFile(path.join(root, file.path), 'utf8'); } catch { continue; }
    const chars = text.length;
    const tokens = estimateTokens(text);
    const category = categorizeContextFile(file.path);
    budgetShared += tokens;
    scannedChars += chars;
    scannedTokens += tokens;
    const bucket = categories[category];
    bucket.files += 1;
    bucket.bytes += file.size || chars;
    bucket.chars += chars;
    bucket.est_tokens += tokens;
    files.push({ path: file.path, category, bytes: file.size || chars, chars, est_tokens: tokens, ext: ext || '(none)' });
    extensionStats.set(ext || '(none)', (extensionStats.get(ext || '(none)') || 0) + tokens);
  }
  for (const bucket of Object.values(categories)) bucket.share = budgetShared > 0 ? bucket.est_tokens / budgetShared : 0;
  files.sort((a, b) => b.est_tokens - a.est_tokens || a.path.localeCompare(b.path));
  const extensions = [...extensionStats.entries()]
    .map(([ext, tokens]) => ({ ext, est_tokens: tokens, share: budgetShared > 0 ? tokens / budgetShared : 0 }))
    .sort((a, b) => b.est_tokens - a.est_tokens)
    .slice(0, 8);
  return {
    schema: 'allways-context-composition/1',
    scannedAt: new Date().toISOString(),
    budget: numericBudget,
    total: {
      files: totalFiles, textFiles: files.length, bytes: totalBytes, chars: scannedChars,
      est_tokens: scannedTokens, budgetShare: numericBudget > 0 ? scannedTokens / numericBudget : 0,
      withinBudget: scannedTokens <= numericBudget,
    },
    categories,
    topFiles: files.slice(0, 8),
    extensions,
    truncated: scan.truncated,
    scanLimit: COMPOSITION_MAX_FILES,
  };
}

export async function buildContextLedger(root, { paths, budget = LEDGER_BUDGET_DEFAULT, locale = 'zh' } = {}) {
  if (!Array.isArray(paths) || paths.length === 0) throw new Error('Select at least one workspace file or directory.');
  if (paths.length > 24) throw new Error('Please choose at most 24 files or directories.');
  const cleanPaths = paths.map((entry) => String(entry)).filter((entry) => entry.length > 0);
  if (cleanPaths.some((entry) => path.isAbsolute(entry) || entry.includes('\0') || entry.split(/[\\/]/).includes('..'))) {
    throw new Error('Context inputs must be relative paths inside the workspace.');
  }
  const outDir = await fsp.mkdtemp(path.join(os.tmpdir(), 'allways-ledger-'));
  const outBase = path.join(outDir, 'ledger');
  const py = await findPython();
  const script = path.join(PACKAGE_ROOT, 'modules', 'ctx_ledger.py');
  const args = [script, ...cleanPaths, '--budget', String(clampBudget(budget)), '--locale', locale === 'en' ? 'en' : 'zh', '--format', 'json', '--out', outBase];
  try {
    let stdout = '';
    let stderr = '';
    try {
      const run = await execFileP(py, args, { cwd: root, timeout: 60000, maxBuffer: 8 * 1024 * 1024, encoding: 'utf8', windowsHide: true });
      stdout = run.stdout || '';
      stderr = run.stderr || '';
    } catch (err) {
      return { ok: false, error: err.stderr?.trim() || err.message, stdout: err.stdout || '', stderr: err.stderr || '' };
    }
    const json = JSON.parse(await fsp.readFile(`${outBase}.json`, 'utf8'));
    return {
      ok: true, stdout, stderr, generatedAt: new Date().toISOString(),
      ledger: {
        schema: json.schema, method: json.method, budget: json.budget, locale: json.locale,
        est_tokens_in: json.est_tokens_in, est_tokens_out: json.est_tokens_out, compression_ratio: json.compression_ratio,
        sources: json.sources || [], dropped: json.dropped || {},
        layers: {
          digest: (json.layers?.digest || []).slice(0, 12),
          facts: (json.layers?.facts || []).slice(0, 10),
          narrative: (json.layers?.narrative || []).slice(0, 3),
          factsTotal: (json.layers?.facts || []).length,
          narrativeTotal: (json.layers?.narrative || []).length,
        },
        notes: json.notes || '',
      },
    };
  } catch (err) {
    return { ok: false, error: String(err.message || err), stdout: '', stderr: '' };
  } finally {
    fs_rm(outDir).catch(() => {});
  }
}

async function fs_rm(target) {
  try { await fsp.rm(target, { recursive: true, force: true }); } catch { /* temp cleanup best effort */ }
}
