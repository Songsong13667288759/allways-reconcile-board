// Authenticated, workspace-scoped local HTTP surface for the AllWays board.
// No caller-chosen absolute workspace is accepted: every request resolves the
// live DSH session and uses that session's cwd.
import path from 'node:path';
import {
  HttpError, listDirectory, readTextFile, writeTextFile, getGitSnapshot,
} from './workspace.js';
import {
  reconcileArtifacts, runReconcile, verifyAudit, getIndustryProfiles, scopedIndustry, findPython,
} from './reconcile.js';
import { computeComposition, buildContextLedger, CONTEXT_BUDGET_DEFAULT, LEDGER_BUDGET_DEFAULT, clampBudget } from './context.js';
import { CAPABILITIES, LINKS, INSTALLED_BUNDLE_VERSIONS, PRODUCT_VERSION } from './capabilities.js';
import { searchPublicMarket } from './market.js';
import { buildSecurityReview, writeSecurityReport } from './security.js';

// The webServer requires an absolute pathname without a trailing slash.
// `prefix` then matches both the bare prefix and everything below it.
export const API_PREFIX = '/allways/api';
export const BOARD_VERSION = PRODUCT_VERSION;

const runningReconciles = new Set();
const runningSecurityReviews = new Set();

function json(status, value) {
  return new Response(JSON.stringify(value), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
      'x-content-type-options': 'nosniff',
    },
  });
}

function getSession(ctx, sessionId) {
  if (typeof sessionId !== 'string' || !sessionId) throw new HttpError(400, 'A sessionId is required.');
  let session;
  try { session = ctx.sessions.get(sessionId); } catch (err) { throw new HttpError(503, `Session lookup failed: ${err?.message || err}`); }
  if (!session) throw new HttpError(404, 'This conversation session is no longer available. Reopen the board from the conversation.');
  const cwd = session.header?.cwd;
  if (typeof cwd !== 'string' || !cwd) throw new HttpError(409, 'This conversation has no working directory.');
  return { session, root: path.resolve(cwd) };
}

function dshContextOf(ctx, session) {
  const result = { available: false, pressure: null, measurement: null };
  try {
    const meter = (typeof ctx.get === 'function' && ctx.get('tokenMeter')) || ctx.tokenMeter;
    if (!meter) return { ...result, reason: 'The token meter service is unavailable.' };
    result.available = true;
    try {
      const pressure = meter.contextPressure(session);
      result.pressure = pressure ? {
        pressureTokens: pressure.pressureTokens ?? null,
        contextWindow: pressure.contextWindow ?? null,
      } : null;
    } catch (err) { result.pressureError = String(err?.message || err); }
    try {
      const measurement = meter.measure(session);
      result.measurement = measurement ? {
        totalTokens: measurement.totalTokens ?? null,
        surfaceTokens: measurement.surfaceTokens ?? null,
        surfaceDeltaTokens: measurement.surfaceDeltaTokens ?? null,
        baseline: measurement.baseline ? { kind: measurement.baseline.kind || '', tokens: measurement.baseline.tokens ?? null } : null,
        logRevision: measurement.logRevision ?? null,
        nodeCount: Array.isArray(measurement.nodes) ? measurement.nodes.length : null,
      } : null;
    } catch (err) { result.measurementError = String(err?.message || err); }
    return result;
  } catch (err) {
    return { ...result, reason: String(err?.message || err) };
  }
}

async function jsonBody(request) {
  if (!String(request.headers.get('content-type') || '').toLowerCase().includes('application/json')) {
    throw new HttpError(415, 'Send application/json.');
  }
  const text = await request.text();
  if (text.length > 1024 * 1024) throw new HttpError(413, 'Request body is too large.');
  if (!text.trim()) return {};
  try {
    const value = JSON.parse(text);
    if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('not an object');
    return value;
  } catch { throw new HttpError(400, 'Request body must be a JSON object.'); }
}

export function createApiHandler(ctx) {
  return async function allwaysApiHandler(request) {
    let url;
    try { url = new URL(request.url, 'http://localhost'); } catch { return json(400, { ok: false, error: 'Bad URL.' }); }
    if (url.pathname !== API_PREFIX && !url.pathname.startsWith(`${API_PREFIX}/`)) return json(404, { ok: false, error: 'Not found.' });
    const route = url.pathname.slice(API_PREFIX.length).replace(/^\/+|\/+$/gu, '');
    try {
      if (request.method === 'GET' && route === 'state') {
        const { session, root } = getSession(ctx, url.searchParams.get('sessionId'));
        const [artifacts, git, profiles, python] = await Promise.all([
          reconcileArtifacts(root), getGitSnapshot(root), getIndustryProfiles(),
          findPython().catch(() => null),
        ]);
        return json(200, {
          ok: true,
          product: { name: 'AllWays Reconcile Board', version: BOARD_VERSION },
          workspace: { name: path.basename(root) || root, path: root },
          session: {
            id: session.id, cwd: root, agentPreset: session.header?.agentPreset || '',
            createdAt: session.header?.createdAt || null,
          },
          dshContext: dshContextOf(ctx, session),
          artifactInfo: {
            summaryExists: artifacts.exists, summaryMtime: artifacts.mtime || null, summaryError: artifacts.error || null,
            baselineExists: artifacts.baselineExists, auditExists: artifacts.auditExists, reportExists: artifacts.reportExists,
          },
          summary: artifacts.summary,
          git,
          profiles: { default: profiles.default, list: profiles.list },
          capabilities: CAPABILITIES,
          upstream: INSTALLED_BUNDLE_VERSIONS,
          links: LINKS,
          runtime: { python: python || null },
        });
      }

      if (request.method === 'GET' && route === 'context/composition') {
        const { session, root } = getSession(ctx, url.searchParams.get('sessionId'));
        const requested = Number.parseInt(url.searchParams.get('budget') ?? '', 10);
        const composition = await computeComposition(root, {
          budget: Number.isFinite(requested) ? requested : CONTEXT_BUDGET_DEFAULT,
        });
        return json(200, { ok: true, composition, dshContext: dshContextOf(ctx, session) });
      }

      if (request.method === 'POST' && route === 'context/ledger') {
        const body = await jsonBody(request);
        const { root } = getSession(ctx, body.sessionId);
        try {
          const result = await buildContextLedger(root, {
            paths: body.paths, budget: clampBudget(body.budget, LEDGER_BUDGET_DEFAULT), locale: body.locale === 'en' ? 'en' : 'zh',
          });
          if (!result.ok) return json(422, { ok: false, error: result.error || 'Ledger generation failed.', stdout: result.stdout || '', stderr: result.stderr || '' });
          return json(200, { ok: true, ...result });
        } catch (err) {
          throw new HttpError(400, String(err?.message || err));
        }
      }

      if (request.method === 'POST' && route === 'reconcile/run') {
        const body = await jsonBody(request);
        const { root } = getSession(ctx, body.sessionId);
        const industry = scopedIndustry(body.industry ?? 'auto');
        if (!industry) throw new HttpError(400, 'Industry must be a short lowercase profile key.');
        if (runningReconciles.has(root)) throw new HttpError(409, 'A reconciliation is already running for this workspace. Please wait for it to finish.');
        runningReconciles.add(root);
        try {
          const run = await runReconcile(root, {
            industry, deep: Boolean(body.deep), compareBaseline: Boolean(body.compareBaseline),
            saveBaseline: Boolean(body.saveBaseline), audit: Boolean(body.audit),
            locale: body.locale === 'en' ? 'en' : 'zh',
          });
          return json(run.ok || run.artifacts?.summary ? 200 : 500, {
            ok: Boolean(run.ok), ...run, summary: run.artifacts?.summary || null,
          });
        } finally {
          runningReconciles.delete(root);
        }
      }

      if (request.method === 'POST' && route === 'reconcile/verify-audit') {
        const body = await jsonBody(request);
        const { root } = getSession(ctx, body.sessionId);
        const run = await verifyAudit(root);
        return json(200, { ...run });
      }

      if (request.method === 'POST' && route === 'workspace/list') {
        const body = await jsonBody(request);
        const { root } = getSession(ctx, body.sessionId);
        return json(200, { ok: true, ...(await listDirectory(root, body.path || '')) });
      }

      if (request.method === 'POST' && route === 'workspace/read') {
        const body = await jsonBody(request);
        const { root } = getSession(ctx, body.sessionId);
        try {
          return json(200, { ok: true, ...(await readTextFile(root, body.path || '')) });
        } catch (err) {
          if (err instanceof HttpError) return json(err.status, { ok: false, error: err.message, binary: /not a regular|directory/i.test(err.message) ? undefined : undefined });
          throw err;
        }
      }

      if (request.method === 'POST' && route === 'workspace/write') {
        const body = await jsonBody(request);
        const { root } = getSession(ctx, body.sessionId);
        return json(200, { ok: true, ...(await writeTextFile(root, body.path || '', body.content)) });
      }

      if (request.method === 'POST' && route === 'market/search') {
        const body = await jsonBody(request);
        getSession(ctx, body.sessionId);
        const result = await searchPublicMarket({ query: body.query || '', limit: body.limit || 24 });
        return json(result.ok ? 200 : 502, result);
      }

      if (request.method === 'POST' && route === 'security/review') {
        const body = await jsonBody(request);
        const { root } = getSession(ctx, body.sessionId);
        if (runningSecurityReviews.has(root)) {
          throw new HttpError(409, 'A security review is already running for this workspace. Please wait for it to finish.');
        }
        runningSecurityReviews.add(root);
        try {
          const review = await buildSecurityReview(root, { locale: body.locale === 'en' ? 'en' : 'zh' });
          return json(200, { ok: true, review });
        } finally {
          runningSecurityReviews.delete(root);
        }
      }

      if (request.method === 'POST' && route === 'security/export') {
        const body = await jsonBody(request);
        const { root } = getSession(ctx, body.sessionId);
        if (runningSecurityReviews.has(root)) {
          throw new HttpError(409, 'A security review is already running for this workspace. Please wait for it to finish.');
        }
        runningSecurityReviews.add(root);
        try {
          const locale = body.locale === 'en' ? 'en' : 'zh';
          const review = await buildSecurityReview(root, { locale });
          const report = await writeSecurityReport(root, review, locale);
          return json(200, { ok: true, review, report });
        } finally {
          runningSecurityReviews.delete(root);
        }
      }

      return json(404, { ok: false, error: 'Unknown AllWays API route.' });
    } catch (err) {
      if (err instanceof HttpError) return json(err.status, { ok: false, error: err.message });
      console.error('[allways-reconcile-board] API error:', err);
      const message = process.env.ALLWAYS_DEBUG === '1' ? String(err?.stack || err) : 'The AllWays host encountered an unexpected error.';
      return json(500, { ok: false, error: message });
    }
  };
}

/**
 * WebServer's WebResource route answers GET/HEAD and in-process reads only.
 * POST endpoints therefore use a WebRoute handler; this small bridge turns the
 * Node request into the same Fetch Request that the API handler already uses,
 * then writes the Fetch Response back to the Node response.
 */
export function createNodeHandler(ctx) {
  const api = createApiHandler(ctx);
  return async function allwaysNodeHandler(req, res) {
    try {
      const headers = new Headers();
      for (const [key, value] of Object.entries(req.headers)) {
        if (Array.isArray(value)) for (const item of value) headers.append(key, item);
        else if (value !== undefined) headers.set(key, value);
      }
      let body;
      if (req.method !== 'GET' && req.method !== 'HEAD') {
        const chunks = [];
        let size = 0;
        for await (const chunk of req) {
          size += chunk.length;
          if (size > 1024 * 1024 + 4096) {
            res.writeHead(413, { 'content-type': 'application/json; charset=utf-8' });
            res.end(JSON.stringify({ ok: false, error: 'Request body is too large.' }));
            return;
          }
          chunks.push(chunk);
        }
        body = Buffer.concat(chunks);
      }
      const request = new Request(`http://localhost${req.url || '/'}`, {
        method: req.method, headers, ...(body && body.length ? { body } : {}),
      });
      const response = await api(request);
      res.statusCode = response.status;
      for (const [key, value] of response.headers) res.setHeader(key, value);
      const buffer = Buffer.from(await response.arrayBuffer());
      res.end(buffer);
    } catch (err) {
      console.error('[allways-reconcile-board] node handler error:', err);
      if (!res.headersSent) {
        res.writeHead(500, { 'content-type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ ok: false, error: 'The AllWays host could not read the request.' }));
      } else {
        res.end();
      }
    }
  };
}
