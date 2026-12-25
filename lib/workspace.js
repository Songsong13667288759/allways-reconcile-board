// Workspace primitives shared by the host routes, tools and tests.
// Every caller-supplied relative path is checked twice: lexically and after
// resolving symlinks, so a link inside a workspace cannot escape its root.
import fsp from 'node:fs/promises';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const execFileP = promisify(execFile);

export const TEXT_EXTS = new Set([
  '.md', '.mdx', '.txt', '.text', '.log', '.py', '.js', '.mjs', '.cjs', '.jsx', '.ts', '.tsx',
  '.json', '.jsonl', '.ndjson', '.csv', '.tsv', '.html', '.htm', '.xml', '.svg', '.css', '.scss',
  '.yml', '.yaml', '.toml', '.ini', '.cfg', '.conf', '.sh', '.zsh', '.fish', '.ps1', '.sql',
  '.diff', '.patch',
]);

export const MAX_READ_BYTES = 512 * 1024;
export const MAX_WRITE_BYTES = 2 * 1024 * 1024;

export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
  }
}

export function normalizeLocale(value) {
  return String(value || '').toLowerCase().startsWith('en') ? 'en' : 'zh';
}

export function isTextPath(file) {
  const base = path.posix.basename(String(file)).toLowerCase();
  if (['license', 'readme', 'changelog', 'makefile', 'dockerfile', 'authors', 'notice', '.gitignore', '.dockerignore', '.env'].includes(base)) return true;
  return TEXT_EXTS.has(path.posix.extname(base));
}

export function toPosix(value) {
  return String(value).replaceAll('\\', '/');
}

/** Lexically resolve a workspace-relative path; reject absolute paths and `..`. */
export function safeResolve(root, rel = '') {
  if (typeof rel !== 'string') throw new HttpError(400, 'Path must be a string.');
  if (rel.includes('\0')) throw new HttpError(400, 'Path contains a NUL byte.');
  if (path.isAbsolute(rel)) throw new HttpError(400, 'Path must be relative to the workspace.');
  const base = path.resolve(root);
  const abs = path.resolve(base, rel || '.');
  const back = path.relative(base, abs);
  if (back.startsWith('..') || path.isAbsolute(back)) throw new HttpError(403, 'Path leaves the workspace.');
  return abs;
}

async function realRoot(root) {
  return fsp.realpath(path.resolve(root));
}

async function assertWithinRealRoot(realBase, abs) {
  const real = await fsp.realpath(abs).catch((err) => {
    if (err.code === 'ENOENT') throw new HttpError(404, 'Path does not exist.');
    if (err.code === 'EACCES') throw new HttpError(403, 'Path is not readable.');
    throw err;
  });
  const back = path.relative(realBase, real);
  if (back.startsWith('..') || path.isAbsolute(back)) throw new HttpError(403, 'Path leaves the workspace through a symlink.');
  return real;
}

export async function listDirectory(root, rel = '') {
  const abs = safeResolve(root, rel);
  const realBase = await realRoot(root);
  const real = await assertWithinRealRoot(realBase, abs);
  const stat = await fsp.stat(real);
  if (!stat.isDirectory()) throw new HttpError(400, 'Not a directory.');
  const entries = await fsp.readdir(real, { withFileTypes: true });
  const output = [];
  for (const entry of entries) {
    if (entry.isSymbolicLink()) {
      output.push({ name: entry.name, path: toPosix(path.posix.join(toPosix(rel), entry.name)), kind: 'symlink', size: 0 });
      continue;
    }
    let kind = entry.isDirectory() ? 'directory' : entry.isFile() ? 'file' : 'other';
    let size = 0;
    if (kind === 'file') {
      try { size = (await fsp.stat(path.join(real, entry.name))).size; } catch { size = 0; }
    }
    output.push({ name: entry.name, path: toPosix(path.posix.join(toPosix(rel), entry.name)), kind, size });
  }
  output.sort((a, b) => (a.kind === 'directory' ? 0 : 1) - (b.kind === 'directory' ? 0 : 1) || a.name.localeCompare(b.name));
  return { path: toPosix(rel), entries: output };
}

export async function readTextFile(root, rel, { maxBytes = MAX_READ_BYTES } = {}) {
  const abs = safeResolve(root, rel);
  const realBase = await realRoot(root);
  const real = await assertWithinRealRoot(realBase, abs);
  const stat = await fsp.stat(real);
  if (stat.isDirectory()) throw new HttpError(400, 'This path is a directory.');
  if (!stat.isFile()) throw new HttpError(400, 'This path is not a regular file.');
  const handle = await fsp.open(real, 'r');
  let buffer;
  try {
    const length = Math.min(stat.size, maxBytes);
    buffer = Buffer.alloc(length);
    if (length > 0) await handle.read(buffer, 0, length, 0);
  } finally {
    await handle.close();
  }
  const probe = buffer.subarray(0, Math.min(buffer.length, 8192));
  const binary = probe.includes(0);
  if (binary) {
    return { path: toPosix(rel), size: stat.size, binary: true, truncated: false, content: '', ext: path.posix.extname(rel).toLowerCase() };
  }
  return {
    path: toPosix(rel), size: stat.size, binary: false, truncated: stat.size > maxBytes,
    content: buffer.toString('utf8'), ext: path.posix.extname(rel).toLowerCase(),
  };
}

export async function writeTextFile(root, rel, content) {
  if (typeof content !== 'string') throw new HttpError(400, 'Content must be a string.');
  if (Buffer.byteLength(content, 'utf8') > MAX_WRITE_BYTES) throw new HttpError(413, 'The editor accepts files up to 2 MB.');
  if (!isTextPath(rel)) throw new HttpError(415, 'Only text files can be saved from this editor.');
  const abs = safeResolve(root, rel);
  const realBase = await realRoot(root);
  const parent = path.dirname(abs);
  const realParent = await assertWithinRealRoot(realBase, parent);
  let target = abs;
  try {
    const stat = await fsp.lstat(abs);
    if (stat.isSymbolicLink()) throw new HttpError(403, 'Refusing to write through a symlink.');
    if (!stat.isFile()) throw new HttpError(400, 'This path is not a regular file.');
    target = await assertWithinRealRoot(realBase, abs);
  } catch (err) {
    if (!(err instanceof HttpError) && err.code !== 'ENOENT') throw err;
    if (err instanceof HttpError) throw err;
    target = path.join(realParent, path.basename(abs));
  }
  // Write beside the target, then rename into place: a reader never sees a
  // half-written document (same-filesystem rename is atomic on POSIX).
  const temp = path.join(path.dirname(target), `.${path.basename(target)}.allways-${process.pid}-${Date.now()}.tmp`);
  try {
    await fsp.writeFile(temp, content, 'utf8');
    await fsp.rename(temp, target);
  } catch (err) {
    await fsp.rm(temp, { force: true }).catch(() => {});
    throw err;
  }
  const stat = await fsp.stat(target);
  return { path: toPosix(rel), size: stat.size, savedAt: new Date().toISOString() };
}

export async function walkWorkspace(root, { maxFiles = 6000, skipDirs = null, includeSizes = false } = {}) {
  const realBase = await realRoot(root);
  const skip = new Set(skipDirs || []);
  const files = [];
  let dirs = 0;
  let truncated = false;
  let visited = 0;
  const stack = [{ rel: '', abs: realBase }];
  while (stack.length > 0 && !truncated) {
    const current = stack.pop();
    let entries;
    try { entries = await fsp.readdir(current.abs, { withFileTypes: true }); } catch { continue; }
    entries.sort((a, b) => a.name.localeCompare(b.name));
    for (const entry of entries) {
      if (entry.isSymbolicLink()) continue;
      const rel = current.rel ? `${current.rel}/${entry.name}` : entry.name;
      const abs = path.join(current.abs, entry.name);
      if (entry.isDirectory()) {
        if (skip.has(entry.name)) continue;
        dirs += 1;
        stack.push({ rel, abs });
        continue;
      }
      if (!entry.isFile()) continue;
      visited += 1;
      if (files.length >= maxFiles) { truncated = true; break; }
      let size = 0;
      if (includeSizes) {
        try { size = (await fsp.stat(abs)).size; } catch { size = 0; }
      }
      files.push({ path: rel, size });
    }
  }
  return { files, dirs, truncated, visited };
}

export async function getGitSnapshot(root, { maxChanges = 200 } = {}) {
  try {
    const opts = { cwd: root, timeout: 8000, maxBuffer: 2 * 1024 * 1024, encoding: 'utf8', env: { ...process.env, GIT_OPTIONAL_LOCKS: '0' } };
    const top = (await execFileP('git', ['rev-parse', '--show-toplevel'], opts)).stdout.trim();
    if (!top) return { isRepo: false };
    const branch = (await execFileP('git', ['rev-parse', '--abbrev-ref', 'HEAD'], opts)).stdout.trim();
    const status = await execFileP('git', ['status', '--porcelain=v1', '-z', '--untracked-files=normal'], opts).catch(() => ({ stdout: '' }));
    const tokens = status.stdout.split('\0');
    const changes = [];
    for (let index = 0; index < tokens.length; index += 1) {
      const token = tokens[index];
      if (!token) continue;
      const code = token.slice(0, 2);
      let file = token.slice(3);
      if (code[0] === 'R' || code[0] === 'C') file = tokens[++index] || file;
      changes.push({ code: code.trim(), path: file, staged: code[0] !== ' ' && code[0] !== '?' });
      if (changes.length >= maxChanges) break;
    }
    let head = '';
    try {
      head = (await execFileP('git', ['log', '-1', '--format=%h%x09%s'], opts)).stdout.trim();
    } catch { /* unborn branch */ }
    return { isRepo: true, branch, changes, head: head || '', truncated: changes.length >= maxChanges };
  } catch (err) {
    return { isRepo: false, reason: err.code === 'ENOENT' ? 'Git is not installed on this machine.' : 'Not a git repository.' };
  }
}

export async function pathExists(file) {
  try { await fsp.access(file); return true; } catch { return false; }
}

export async function directoryStats(root) {
  const info = await walkWorkspace(root, { maxFiles: 6000, skipDirs: ['.git', 'node_modules', '__pycache__', '.workbuddy'] });
  let total = 0;
  for (const file of info.files) {
    try { total += (await fsp.stat(path.join(root, file.path))).size; } catch { /* vanished */ }
  }
  return { fileCount: info.files.length, dirCount: info.dirs, truncated: info.truncated, bytes: total };
}
