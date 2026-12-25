// v6.0.0 acceptance tests for the native DSH bundle.
// Run with: node --test tests/test_dsh.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fsp from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { buildToolDefinitions } from '../lib/tools.js';
import { createApiHandler, API_PREFIX } from '../lib/server.js';
import {
  safeResolve, listDirectory, readTextFile, writeTextFile, HttpError,
  MAX_READ_BYTES, MAX_WRITE_BYTES,
} from '../lib/workspace.js';
import {
  computeComposition, categorizeContextFile, estimateTokens, clampBudget, buildContextLedger,
  CONTEXT_CATEGORY_KEYS,
} from '../lib/context.js';
import { runReconcile, reconcileArtifacts, verifyAudit, getIndustryProfiles } from '../lib/reconcile.js';
import { CAPABILITIES, INSTALLED_BUNDLE_VERSIONS } from '../lib/capabilities.js';
import {
  buildSecurityReview, writeSecurityReport, SECURITY_SCHEMA, SECURITY_VERSION,
} from '../lib/security.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pkg = JSON.parse(await fsp.readFile(path.join(ROOT, 'package.json'), 'utf8'));
const temporaryRoots = [];
process.on('exit', () => { /* best-effort cleanup is in each test's finally block */ });

async function makeWorkspace(t) {
  const dir = await fsp.mkdtemp(path.join(os.tmpdir(), 'allways-v6-'));
  temporaryRoots.push(dir);
  t.after(async () => { await fsp.rm(dir, { recursive: true, force: true }); });
  return dir;
}

function fakeCtx(root) {
  const session = {
    id: 'session-test',
    header: { cwd: root, agentPreset: 'standard', createdAt: '2026-12-25T00:00:00.000Z' },
  };
  return {
    sessions: { get(id) { return id === session.id ? session : undefined; } },
    get(name) {
      if (name !== 'tokenMeter') return undefined;
      return {
        contextPressure() { return { pressureTokens: 1000, contextWindow: 8000 }; },
        measure() {
          return {
            totalTokens: 1000, surfaceTokens: 950, surfaceDeltaTokens: 3,
            baseline: { kind: 'estimated', tokens: 1000 }, logRevision: 7,
            nodes: [{}, {}, {}],
          };
        },
      };
    },
  };
}

async function apiCall(handler, route, { method = 'GET', body } = {}) {
  const headers = {};
  let payload;
  if (body !== undefined) {
    headers['content-type'] = 'application/json';
    payload = JSON.stringify(body);
  }
  const res = await handler(new Request(`http://localhost${API_PREFIX}${route}`, { method, headers, body: payload }));
  return { status: res.status, data: await res.json() };
}

test('v6 package manifest is a native DSH bundle', async () => {
  assert.equal(pkg.name, 'allways-reconcile-board');
  assert.equal(pkg.version, '6.0.0');
  assert.equal(pkg.dsh.bundle.patch, './cordis.patch.yml');
  assert.equal(pkg.dsh.client.platform, 'web');
  assert.ok(pkg.dsh.client.inject.includes('@deepseek-ai/dsh-client-ui-conversation'));
  assert.ok(pkg.dsh.client.inject.includes('@deepseek-ai/dsh-client-locale'));
  assert.equal(pkg.exports['./client'], './client.js');
  assert.equal(pkg.exports['./icon'], './icon.svg');
  for (const file of ['index.js', 'client.js', 'cordis.patch.yml', 'icon.svg', 'locale/zh.json', 'locale/en.json', 'docs/ARCHITECTURE.md', 'docs/VERIFICATION.md', 'docs/THREAT_MODEL.md', 'PRIVACY.md', 'SECURITY.md']) {
    await fsp.access(path.join(ROOT, file));
  }
  const host = await import('../index.js');
  assert.equal(host.name, 'allways-reconcile-board');
  assert.deepEqual(host.inject, ['webServer', 'sessions', 'tools']);
  assert.equal(typeof host.apply, 'function');
  const patch = await fsp.readFile(path.join(ROOT, 'cordis.patch.yml'), 'utf8');
  assert.match(patch, /id: allways-reconcile-board/);
  assert.match(patch, /name: allways-reconcile-board/);
});

test('workspace confinement and bounds', async (t) => {
  const root = await makeWorkspace(t);
  await fsp.mkdir(path.join(root, 'notes'));
  await fsp.writeFile(path.join(root, 'hello.md'), '# Hello\n中文\n');
  await fsp.writeFile(path.join(root, 'notes', 'sub.py'), 'print(1)\n');
  const outside = await fsp.mkdtemp(path.join(os.tmpdir(), 'allways-outside-'));
  t.after(() => fsp.rm(outside, { recursive: true, force: true }));
  await fsp.writeFile(path.join(outside, 'secret.md'), 'outside secret');
  await fsp.symlink(path.join(outside, 'secret.md'), path.join(root, 'escape.md'));

  const listing = await listDirectory(root, '');
  assert.equal(listing.entries.find((entry) => entry.name === 'notes').kind, 'directory');
  assert.ok(listing.entries.find((entry) => entry.name === 'hello.md').size > 0);
  assert.equal(listing.entries.find((entry) => entry.name === 'escape.md').kind, 'symlink');
  assert.equal((await readTextFile(root, 'notes/sub.py')).content, 'print(1)\n');
  assert.equal((await readTextFile(root, 'hello.md')).content, '# Hello\n中文\n');

  assert.throws(() => safeResolve(root, '../outside.md'), (err) => err instanceof HttpError && err.status === 403);
  assert.throws(() => safeResolve(root, '/etc/passwd'), (err) => err instanceof HttpError && err.status === 400);
  assert.throws(() => safeResolve(root, 'bad\0name'), (err) => err instanceof HttpError && err.status === 400);
  await assert.rejects(readTextFile(root, 'escape.md'), (err) => err.status === 403);
  await assert.rejects(readTextFile(root, '../outside.md'), (err) => err.status === 403);
  await assert.rejects(writeTextFile(root, 'escape.md', 'rewritten'), (err) => err.status === 403);
  await assert.rejects(writeTextFile(root, 'notes/out.bin', 'x'), (err) => err.status === 415);

  const written = await writeTextFile(root, 'notes/result.md', 'one\n');
  assert.equal(written.size, 4);
  assert.equal((await readTextFile(root, 'notes/result.md')).content, 'one\n');
  await assert.rejects(writeTextFile(root, 'notes/result.md', 'x'.repeat(MAX_WRITE_BYTES + 1)), (err) => err.status === 413);

  const big = 'a'.repeat(MAX_READ_BYTES + 100);
  await fsp.writeFile(path.join(root, 'big.txt'), big);
  const partial = await readTextFile(root, 'big.txt');
  assert.equal(partial.truncated, true);
  assert.equal(partial.content.length, MAX_READ_BYTES);
});

test('context composition and deterministic estimates', async (t) => {
  const root = await makeWorkspace(t);
  await fsp.mkdir(path.join(root, 'notes'));
  await fsp.writeFile(path.join(root, 'README.md'), 'AllWays Reconcile Board guide\n');
  await fsp.writeFile(path.join(root, 'notes', 'guide.md'), 'Guide text.\n');
  await fsp.writeFile(path.join(root, 'schema.json'), '{"type":"object"}\n');
  await fsp.writeFile(path.join(root, 'data.csv'), 'a,b\n1,2\n');
  await fsp.writeFile(path.join(root, 'tool.py'), 'print("ok")\n');
  await fsp.writeFile(path.join(root, 'assets.png'), Buffer.from([0, 1, 2, 3]));
  await fsp.mkdir(path.join(root, 'node_modules'));
  await fsp.writeFile(path.join(root, 'node_modules', 'ignored.js'), 'ignored');

  assert.equal(estimateTokens('你好 abc'), 3);
  assert.equal(categorizeContextFile('README.md'), 'references');
  assert.equal(categorizeContextFile('schema.json'), 'rules');
  assert.equal(categorizeContextFile('tool.py'), 'scripts');
  assert.equal(categorizeContextFile('data.csv'), 'data');
  assert.equal(categorizeContextFile('assets.png'), 'assets');
  assert.equal(clampBudget(1), 400);
  assert.equal(clampBudget(999999), 40000);
  assert.equal(clampBudget('nope', 4000), 4000);

  const comp = await computeComposition(root, { budget: 5000 });
  assert.equal(comp.schema, 'allways-context-composition/1');
  assert.equal(comp.total.files, 6);
  assert.equal(comp.total.textFiles, 5);
  assert.equal(comp.categories.references.files, 2);
  assert.deepEqual(Object.keys(comp.categories), CONTEXT_CATEGORY_KEYS);
  assert.ok(comp.topFiles.length >= 1);
  assert.ok(comp.topFiles.every((item) => item.path && item.est_tokens >= 0));
  assert.equal(comp.total.withinBudget, comp.total.est_tokens <= 5000);
});

test('context ledger is extractive, bounded and does not edit sources', async (t) => {
  const root = await makeWorkspace(t);
  const sourceA = '# Alpha\n\n' + 'Reconciliation facts belong to the ledger. '.repeat(20) + '\n';
  const sourceB = '# Beta\n\n' + '上下文账本必须保留来源和行号。'.repeat(20) + '\n';
  await fsp.writeFile(path.join(root, 'a.md'), sourceA);
  await fsp.writeFile(path.join(root, 'b.md'), sourceB);
  const result = await buildContextLedger(root, { paths: ['a.md', 'b.md'], budget: 400, locale: 'en' });
  assert.equal(result.ok, true, result.error || 'ledger failed');
  assert.equal(result.ledger.schema, 'allways-context-ledger/1');
  assert.ok(result.ledger.est_tokens_out <= 400);
  assert.ok(result.ledger.est_tokens_in > result.ledger.est_tokens_out);
  assert.equal(result.ledger.sources.length, 2);
  assert.ok(result.ledger.layers.factsTotal >= 1);
  assert.ok(result.ledger.layers.digest.length >= 1);
  assert.equal(await fsp.readFile(path.join(root, 'a.md'), 'utf8'), sourceA);
  assert.equal(await fsp.readFile(path.join(root, 'b.md'), 'utf8'), sourceB);
  await assert.rejects(buildContextLedger(root, { paths: ['../outside.md'], budget: 400 }), /relative paths inside the workspace/);
});

test('reconcile engine, audit chain and tools', async (t) => {
  const root = await makeWorkspace(t);
  await fsp.writeFile(path.join(root, 'README.md'), '# Audit test workspace\n\nOnly a README; the engine should WARN, not invent evidence.\n');
  const before = await reconcileArtifacts(root);
  assert.equal(before.summary, null);

  const summaries = await getIndustryProfiles();
  assert.ok(summaries.list.length >= 10);
  assert.equal(summaries.list[0].key, 'auto');
  assert.ok(summaries.list.some((item) => item.key === 'music'));

  const run = await runReconcile(root, { industry: 'auto', locale: 'en', audit: true });
  assert.ok(run.artifacts.summary, run.stderr || run.error || 'no summary');
  assert.equal(run.artifacts.summary.plugin, 'AllWays Reconcile Board');
  assert.equal(run.artifacts.summary.plugin_version, '6.0.0');
  assert.ok(Array.isArray(run.artifacts.summary.rows));
  assert.equal(run.artifacts.auditExists, true);
  const verified = await verifyAudit(root);
  assert.equal(verified.ok, true, verified.stderr || verified.stdout);
  assert.match(verified.stdout || '', /AUDIT OK/);

  const ctx = fakeCtx(root);
  const tools = buildToolDefinitions(ctx);
  assert.deepEqual(tools.map((tool) => tool.name), [
    'allways_status', 'allways_reconcile', 'allways_context_ledger', 'allways_security_review',
    'allways_market_info', 'allways_market_search',
  ]);
  for (const tool of tools) {
    assert.ok(tool.description && tool.parameters && tool.output?.schema && typeof tool.output.render === 'function');
  }
  const exec = { agent: { id: 'a', session: { id: 'session-test' } }, signal: { throwIfAborted() {} } };
  const status = await tools[0].execute({}, exec);
  assert.equal(status.ok, true);
  assert.equal(status.summaryAvailable, true);
  assert.equal(status.summary.plugin_version, '6.0.0');

  const ledgerTool = tools.find((tool) => tool.name === 'allways_context_ledger');
  const ledgerResult = await ledgerTool.execute({ paths: ['README.md'], budget: 400, locale: 'en' }, exec);
  assert.equal(ledgerResult.ok, true);
  assert.equal(ledgerResult.ledger.schema, 'allways-context-ledger/1');

  const info = await tools.find((tool) => tool.name === 'allways_market_info').execute({}, exec);
  assert.equal(info.version, '6.0.0');
  assert.equal(info.capabilities.length, 5);
  const securityTool = tools.find((tool) => tool.name === 'allways_security_review');
  const securityResult = await securityTool.execute({ locale: 'en' }, exec);
  assert.equal(securityResult.ok, true);
  assert.equal(securityResult.review.schema, SECURITY_SCHEMA);
  assert.equal(securityResult.review.product.version, SECURITY_VERSION);
  assert.equal(securityResult.review.advice.length, 16);
  assert.equal(securityResult.review.controls.length, 13);
  assert.equal(securityResult.report, null);
  assert.equal(Object.keys(INSTALLED_BUNDLE_VERSIONS).length, 4);
});

test('authenticated API handler validation and session scoping', async (t) => {
  const root = await makeWorkspace(t);
  await fsp.writeFile(path.join(root, 'start.md'), 'start\n');
  const ctx = fakeCtx(root);
  const handler = createApiHandler(ctx);

  const noSession = await apiCall(handler, '/state');
  assert.equal(noSession.status, 400);
  const badSession = await apiCall(handler, '/state?sessionId=missing');
  assert.equal(badSession.status, 404);
  assert.equal((await apiCall(handler, '/nope?sessionId=session-test')).status, 404);

  const state = await apiCall(handler, '/state?sessionId=session-test');
  assert.equal(state.status, 200);
  assert.equal(state.data.ok, true);
  assert.equal(state.data.product.version, '6.0.0');
  assert.equal(state.data.workspace.path, path.resolve(root));
  assert.equal(state.data.dshContext.available, true);
  assert.equal(state.data.dshContext.pressure.pressureTokens, 1000);
  assert.equal(state.data.dshContext.measurement.nodeCount, 3);
  assert.equal(state.data.summary, null);
  assert.ok(state.data.profiles.list.length >= 10);

  const comp = await apiCall(handler, '/context/composition?sessionId=session-test&budget=123456');
  assert.equal(comp.status, 200);
  assert.equal(comp.data.composition.budget, 123456);
  assert.equal(comp.data.composition.schema, 'allways-context-composition/1');
  const tooBigComp = await apiCall(handler, '/context/composition?sessionId=session-test&budget=9999999');
  assert.equal(tooBigComp.data.composition.budget, 500000);

  const wrongType = await handler(new Request(`http://localhost${API_PREFIX}/workspace/write`, {
    method: 'POST', headers: { 'content-type': 'text/plain' }, body: JSON.stringify({ sessionId: 'session-test', path: 'x.md', content: 'x' }),
  }));
  assert.equal(wrongType.status, 415);
  const badJson = await handler(new Request(`http://localhost${API_PREFIX}/workspace/write`, {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: '{broken',
  }));
  assert.equal(badJson.status, 400);

  const emptyList = await apiCall(handler, '/workspace/list', { method: 'POST', body: { sessionId: 'session-test', path: '' } });
  assert.equal(emptyList.status, 200);
  assert.ok(emptyList.data.entries.some((entry) => entry.name === 'start.md'));

  const wrote = await apiCall(handler, '/workspace/write', { method: 'POST', body: { sessionId: 'session-test', path: 'start.md', content: 'updated\n' } });
  assert.equal(wrote.status, 200);
  assert.equal(wrote.data.size, 8);
  const read = await apiCall(handler, '/workspace/read', { method: 'POST', body: { sessionId: 'session-test', path: 'start.md' } });
  assert.equal(read.status, 200);
  assert.equal(read.data.content, 'updated\n');

  const escaped = await apiCall(handler, '/workspace/read', { method: 'POST', body: { sessionId: 'session-test', path: '../outside.md' } });
  assert.equal(escaped.status, 403);
  const absolute = await apiCall(handler, '/workspace/write', { method: 'POST', body: { sessionId: 'session-test', path: '/tmp/evil.md', content: 'no' } });
  assert.equal(absolute.status, 400);
  const badIndustry = await apiCall(handler, '/reconcile/run', { method: 'POST', body: { sessionId: 'session-test', industry: '../../etc' } });
  assert.equal(badIndustry.status, 400);

  const toolNames = tools => tools.map((tool) => tool.name);
  assert.ok(toolNames(buildToolDefinitions(ctx)).includes('allways_reconcile'));
});

test('capability matrix stays honest and references the four upstream version keys', () => {
  assert.equal(CAPABILITIES.length, 5);
  assert.deepEqual(CAPABILITIES.map((item) => item.id), ['ledger', 'context', 'workbench', 'market', 'security']);
  for (const key of ['dshmarket', 'dsh-better-sidebar', 'dsh-context', 'billion-context']) {
    assert.equal(typeof INSTALLED_BUNDLE_VERSIONS[key], 'string');
  }
});

test('v6 security review masks secrets, cites evidence and exports a report', async (t) => {
  const root = await makeWorkspace(t);
  await fsp.writeFile(path.join(root, 'README.md'), '# A small safe workspace\n\nNothing sensitive here.\n');
  const clean = await buildSecurityReview(root, { locale: 'en' });
  assert.equal(clean.schema, SECURITY_SCHEMA);
  assert.equal(clean.product.version, SECURITY_VERSION);
  assert.equal(clean.locale, 'en');
  assert.equal(clean.controls.length, 13);
  assert.equal(clean.stats.pass + clean.stats.warn + clean.stats.fail, 13);
  assert.equal(clean.advice.length, 16);
  assert.equal(clean.findingCount, 0);
  assert.ok(clean.score >= 0 && clean.score <= 100);
  assert.ok(['strong', 'good', 'fair', 'attention'].includes(clean.grade));
  assert.equal(clean.dataset.summary.available, false);
  const zh = await buildSecurityReview(root, { locale: 'zh' });
  assert.equal(zh.advice.length, 16);
  assert.ok(typeof zh.disclaimer.zh === 'string');

  // Build a fake token at runtime so this source file itself never contains a
  // contiguous credential-shaped literal.
  const fakeSecret = ['sk', 'ant', 'Q'.repeat(30)].join('-');
  await fsp.writeFile(path.join(root, 'danger.md'), `token: ${fakeSecret}\ncontact: alice@example.com\n`);
  const hits = await buildSecurityReview(root, { locale: 'en' });
  assert.ok(hits.findingCount >= 2);
  assert.ok(hits.findings.some((item) => item.kind === 'credential'));
  assert.ok(hits.findings.some((item) => item.kind === 'personal'));
  assert.equal(JSON.stringify(hits).includes(fakeSecret), false, 'raw credential must never appear in review JSON');
  assert.ok(hits.findings.every((item) => item.preview && item.preview !== fakeSecret));
  assert.ok(hits.dataset.scan.findingsByKind.credential >= 1);

  const report = await writeSecurityReport(root, hits, 'en');
  assert.equal(report.filename, 'Security_Review_Report.md');
  const text = await fsp.readFile(path.join(root, report.filename), 'utf8');
  assert.match(text, /Security Review Report/);
  assert.equal(text.includes(fakeSecret), false);
  assert.equal(text.includes('alice@example.com'), false, 'raw email must not appear in exported report');
  assert.match(text, /ali…om/);

  const ctx = fakeCtx(root);
  const handler = createApiHandler(ctx);
  const apiReview = await apiCall(handler, '/security/review', { method: 'POST', body: { sessionId: 'session-test', locale: 'en' } });
  assert.equal(apiReview.status, 200);
  assert.equal(apiReview.data.ok, true);
  assert.equal(apiReview.data.review.schema, SECURITY_SCHEMA);
  const apiExport = await apiCall(handler, '/security/export', { method: 'POST', body: { sessionId: 'session-test', locale: 'zh' } });
  assert.equal(apiExport.status, 200);
  assert.equal(apiExport.data.report.filename, '网络安全体检报告.md');
  const zhReport = await fsp.readFile(path.join(root, '网络安全体检报告.md'), 'utf8');
  assert.match(zhReport, /网络安全体检报告/);
});
