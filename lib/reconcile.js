// Host-side bridge to the unchanged, offline Python reconciliation engine.
// It never imports a user module: only the four audited scripts shipped with
// this package are executed, with the workspace as their working directory.
import fsp from 'node:fs/promises';
import { constants as fsConstants } from 'node:fs';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';

const execFileP = promisify(execFile);
const HERE = path.dirname(fileURLToPath(import.meta.url));
export const PACKAGE_ROOT = path.resolve(HERE, '..');
export const SCRIPTS_DIR = path.join(PACKAGE_ROOT, 'skills', 'six-way-reconcile-dashboard', 'scripts');
export const SUMMARY_FILE = '_six_check_summary.json';
export const BASELINE_FILE = '_six_check_baseline.json';
export const AUDIT_FILE = '六相符_审计日志.jsonl';

let pythonPromise;

export async function findPython() {
  if (!pythonPromise) {
    pythonPromise = (async () => {
      const candidates = [
        process.env.ALLWAYS_PYTHON,
        process.platform === 'darwin' ? '/usr/bin/python3' : null,
        process.platform === 'win32' ? 'python' : null,
        'python3',
      ].filter(Boolean);
      for (const candidate of candidates) {
        try {
          if (candidate.includes('/')) await fsp.access(candidate, fsConstants.X_OK);
          const result = await execFileP(candidate, ['-c', 'import sys; print(sys.version_info[0])'], { timeout: 5000 });
          if (String(result.stdout).trim() === '3') return candidate;
        } catch { /* try the next candidate */ }
      }
      const error = new Error('Python 3 was not found. Install Python 3 or set ALLWAYS_PYTHON to its executable.');
      error.code = 'NO_PYTHON';
      throw error;
    })();
    pythonPromise.catch(() => { pythonPromise = undefined; });
  }
  return pythonPromise;
}

async function runPython(scriptName, args, { cwd, timeout = 120000 } = {}) {
  const python = await findPython();
  const script = path.join(SCRIPTS_DIR, scriptName);
  await fsp.access(script, fsConstants.R_OK);
  try {
    const result = await execFileP(python, [script, ...args], {
      cwd, timeout, maxBuffer: 8 * 1024 * 1024, encoding: 'utf8', windowsHide: true,
    });
    return { ok: true, exitCode: 0, stdout: result.stdout || '', stderr: result.stderr || '' };
  } catch (err) {
    if (err.code === 'ENOENT' && !err.stdout && !err.stderr) throw err;
    const exitCode = typeof err.code === 'number' ? err.code : null;
    const message = exitCode !== null
      ? `${scriptName} exited with code ${exitCode}.`
      : err.killed ? `${scriptName} timed out.` : err.message;
    return {
      ok: false, exitCode, stdout: err.stdout || '', stderr: err.stderr || '',
      error: message,
    };
  }
}

export async function readReconcileSummary(root) {
  const file = path.join(root, SUMMARY_FILE);
  try {
    const [text, stat] = await Promise.all([fsp.readFile(file, 'utf8'), fsp.stat(file)]);
    let summary;
    try { summary = JSON.parse(text); } catch { summary = null; }
    return {
      summary, exists: true, path: SUMMARY_FILE, mtime: stat.mtime.toISOString(), error: summary ? null : 'The summary file is not valid JSON.',
    };
  } catch (err) {
    return { summary: null, exists: false, path: SUMMARY_FILE, error: err.code === 'ENOENT' ? null : String(err.message || err) };
  }
}

export async function exists(root, name) {
  try { await fsp.access(path.join(root, name)); return true; } catch { return false; }
}

export async function reconcileArtifacts(root) {
  const [read, baseline, audit, reportZh, reportEn] = await Promise.all([
    readReconcileSummary(root),
    exists(root, BASELINE_FILE),
    exists(root, AUDIT_FILE),
    exists(root, '六相符_同步看板.md'),
    exists(root, 'SixWay_Reconcile_Report.md'),
  ]);
  return { ...read, baselineExists: baseline, auditExists: audit, reportExists: reportZh || reportEn };
}

export async function runReconcile(root, options = {}) {
  const args = [root];
  if (options.locale === 'en') args.push('--locale', 'en');
  if (options.industry && options.industry !== 'auto') args.push('--industry', String(options.industry));
  if (options.deep) args.push('--deep');
  if (options.saveBaseline) args.push('--save-baseline');
  if (options.compareBaseline) args.push('--compare-baseline');
  if (options.audit === false) args.push('--no-audit');
  const run = await runPython('six_check.py', args, { cwd: root, timeout: 180000 });
  const artifacts = await reconcileArtifacts(root);
  return { ...run, artifacts, ranAt: new Date().toISOString() };
}

export async function verifyAudit(root) {
  const run = await runPython('verify_audit.py', [root], { cwd: root, timeout: 30000 });
  return { ...run, ok: run.exitCode === 0 && !run.error };
}

let profilesCache;
export async function getIndustryProfiles() {
  if (!profilesCache) {
    profilesCache = (async () => {
      try {
        const text = await fsp.readFile(path.join(PACKAGE_ROOT, 'profiles', 'industries.json'), 'utf8');
        const data = JSON.parse(text);
        const list = [{ key: 'auto', zh: '自动识别', en: 'Auto detect' }, { key: 'universal', zh: data.universal?.label || '通用', en: data.universal?.labelEn || 'Universal' }];
        for (const [key, value] of Object.entries(data.industries || {})) {
          list.push({ key, zh: value.label || key, en: value.labelEn || key });
        }
        return { default: 'auto', list, raw: data };
      } catch (err) {
        return { default: 'auto', list: [{ key: 'auto', zh: '自动识别', en: 'Auto detect' }], error: String(err.message || err) };
      }
    })();
  }
  return profilesCache;
}

export function scopedIndustry(value) {
  if (value === undefined || value === null || value === '') return 'auto';
  if (typeof value !== 'string' || !/^[a-z0-9_-]{1,32}$/i.test(value)) return null;
  return value;
}
