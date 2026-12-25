// Model-facing tools. They reuse the same pure host modules as the visual
// board, so the agent and the human read one truth.
import path from 'node:path';
import { runReconcile, reconcileArtifacts, scopedIndustry } from './reconcile.js';
import { computeComposition, buildContextLedger, CONTEXT_BUDGET_DEFAULT, LEDGER_BUDGET_DEFAULT } from './context.js';
import { CAPABILITIES, INSTALLED_BUNDLE_VERSIONS } from './capabilities.js';
import { searchPublicMarket } from './market.js';
import { buildSecurityReview, writeSecurityReport } from './security.js';

const summaryText = (summary) => {
  if (!summary) return 'No six-way summary is available in this workspace yet.';
  const failing = Array.isArray(summary.rows)
    ? summary.rows.filter((row) => row.status === 'FAIL').map((row) => `${row.dimension}: ${row.note || row.item || ''}`).slice(0, 4)
    : [];
  return `${summary.plugin || 'AllWays Reconcile Board'} v${summary.plugin_version || '?'} · ${summary.industry_label || summary.industry || '?'} · ${summary.pass ?? '?'} PASS / ${summary.warn ?? '?'} WARN / ${summary.fail ?? '?'} FAIL · ${summary.file_total ?? '?'} files · ${summary.size_mb ?? '?'} MB · checked ${summary.checked_at || '?'}${failing.length ? ` · FAIL: ${failing.join('; ')}` : ''}`;
};

function sessionIdOf(exec) {
  const fromAgent = exec?.agent?.session?.id;
  if (typeof fromAgent === 'string' && fromAgent) return fromAgent;
  const direct = exec?.sessionId ?? exec?.session?.id;
  return typeof direct === 'string' && direct ? direct : null;
}

function workspaceFor(ctx, exec) {
  const id = sessionIdOf(exec);
  if (id) {
    const session = ctx.sessions?.get?.(id);
    if (session?.header?.cwd) return path.resolve(session.header.cwd);
  }
  return process.cwd();
}

const outputSchema = {
  type: 'object',
  additionalProperties: true,
  properties: {
    ok: { type: 'boolean', required: true, description: 'Whether the operation completed.' },
    brief: { type: 'string', required: true, description: 'Short model-readable summary.' },
  },
};

const textRender = (fn) => (_args, value) => [{ type: 'text', text: fn(value) }];

// A tiny local equivalent of dsh-tools' defineTool for the subset we use:
// property-level `required: true` becomes the JSON Schema `required` array.
// Keeping this dependency-free makes the plugin runnable/testable outside DSH
// while still producing the raw ToolDefinition shape ctx.tools.register wants.
function normalizeSchema(spec) {
  if (!spec || typeof spec !== 'object') return spec;
  if (Array.isArray(spec)) return spec.map(normalizeSchema);
  const copy = {};
  let required;
  for (const [key, value] of Object.entries(spec)) {
    if (key === 'required') continue;
    if (key === 'properties' && value && typeof value === 'object') {
      copy.properties = {};
      for (const [name, property] of Object.entries(value)) {
        if (property && typeof property === 'object' && property.required === true) {
          (required ||= []).push(name);
        }
        copy.properties[name] = normalizeSchema(property);
      }
    } else if (key === 'items') {
      copy.items = normalizeSchema(value);
    } else {
      copy[key] = value;
    }
  }
  if (Array.isArray(spec.required)) required = spec.required;
  if (required && required.length) copy.required = required;
  return copy;
}

function defineTool(options) {
  return {
    ...options,
    parameters: normalizeSchema({ type: 'object', properties: options.parameters || {} }),
    output: { ...options.output, schema: normalizeSchema(options.output.schema) },
  };
}

export function buildToolDefinitions(ctx) {
  return [
    defineTool({
      name: 'allways_status',
      description: 'Read the AllWays Reconcile Board status for the current conversation workspace: latest six-way reconciliation summary (PASS/WARN/FAIL, industry, evidence counts), and whether baseline/audit artifacts exist. Read-only; use this before deciding whether to run a fresh reconciliation.',
      parameters: {},
      output: { schema: outputSchema, render: textRender((value) => value.brief) },
      execute: async (_args, exec) => {
        exec?.signal?.throwIfAborted?.();
        const root = workspaceFor(ctx, exec);
        const artifacts = await reconcileArtifacts(root);
        const summary = artifacts.summary;
        return {
          ok: true,
          workspace: root,
          summaryAvailable: Boolean(summary),
          summary,
          baselineExists: artifacts.baselineExists,
          auditExists: artifacts.auditExists,
          brief: summary
            ? summaryText(summary)
            : `AllWays: no _six_check_summary.json in ${root}. Run allways_reconcile to create one.`,
        };
      },
    }),
    defineTool({
      name: 'allways_reconcile',
      description: 'Run the offline AllWays six-way reconciliation engine on the current conversation workspace. It reads evidence CSVs/JSON in that workspace and writes a report, CSV, summary JSON and (unless audit=false) an append-only hash-chained audit event. Use after asking the user when the action would overwrite artifacts. Returns the fresh summary and failing rows.',
      parameters: {
        industry: { type: 'string', description: 'Industry profile key such as auto, universal, music, ecommerce, finance, saas, logistics, healthcare, content, manufacturing, education, government. Default auto.' },
        deep: { type: 'boolean', description: 'Also compute SHA-256 for registered assets. Slower; default false.' },
        compareBaseline: { type: 'boolean', description: 'Compare results with _six_check_baseline.json if present. Default false.' },
        saveBaseline: { type: 'boolean', description: 'Write a new _six_check_baseline.json snapshot. Use only when intended. Default false.' },
        audit: { type: 'boolean', description: 'Append a hash-chained audit event. Default false (pass --no-audit for a read-mostly run).' },
        locale: { type: 'string', enum: ['zh', 'en'], description: 'Report language. Default zh.' },
      },
      output: { schema: outputSchema, render: textRender((value) => value.brief) },
      execute: async (args, exec) => {
        exec?.signal?.throwIfAborted?.();
        const root = workspaceFor(ctx, exec);
        const industry = scopedIndustry(args.industry || 'auto');
        if (!industry) throw new Error('Industry must be a short lowercase profile key (letters, digits, _ or -).');
        const run = await runReconcile(root, {
          industry, deep: Boolean(args.deep), compareBaseline: Boolean(args.compareBaseline),
          saveBaseline: Boolean(args.saveBaseline), audit: Boolean(args.audit), locale: args.locale === 'en' ? 'en' : 'zh',
        });
        const summary = run.artifacts.summary;
        if (!run.ok && !summary) {
          return { ok: false, workspace: root, error: run.error || 'six_check.py failed', stderr: (run.stderr || '').slice(-2000), brief: `AllWays reconciliation failed: ${run.error || 'engine error'}. ${(run.stderr || '').slice(-600)}` };
        }
        const failures = summary?.rows?.filter((row) => row.status === 'FAIL') || [];
        return {
          ok: Boolean(summary), workspace: root, exitCode: run.exitCode,
          summary, failures, artifacts: { baselineExists: run.artifacts.baselineExists, auditExists: run.artifacts.auditExists, reportExists: run.artifacts.reportExists },
          brief: `${summaryText(summary)}. Fresh run; exit ${run.exitCode ?? 0}.`,
        };
      },
    }),
    defineTool({
      name: 'allways_context_ledger',
      description: 'Build an offline, extractive, evidence-cited context ledger for chosen workspace files/directories, with a token budget. This is the Billion Context-style compression surface fused with DSH context visibility. It does not modify sources and does not call a model. If paths are omitted, it scans the workspace and uses the three largest text files.',
      parameters: {
        paths: { type: 'array', items: { type: 'string' }, description: 'Workspace-relative files or directories to compress. Omit to choose the largest text files automatically.' },
        budget: { type: 'number', description: 'Token budget for the ledger, between 400 and 40000. Default 4000.' },
        locale: { type: 'string', enum: ['zh', 'en'], description: 'Ledger language. Default zh.' },
      },
      output: { schema: outputSchema, render: textRender((value) => value.brief) },
      execute: async (args, exec) => {
        exec?.signal?.throwIfAborted?.();
        const root = workspaceFor(ctx, exec);
        let paths = Array.isArray(args.paths) ? args.paths.map(String).filter(Boolean) : [];
        let pickedAutomatically = false;
        if (paths.length === 0) {
          const composition = await computeComposition(root, { budget: CONTEXT_BUDGET_DEFAULT });
          paths = composition.topFiles.slice(0, 3).map((file) => file.path);
          pickedAutomatically = true;
        }
        if (paths.length === 0) return { ok: false, brief: 'AllWays ledger: no readable text files found in the workspace.' };
        const result = await buildContextLedger(root, { paths, budget: args.budget || LEDGER_BUDGET_DEFAULT, locale: args.locale === 'en' ? 'en' : 'zh' });
        if (!result.ok) return { ok: false, error: result.error, brief: `AllWays ledger failed: ${result.error}` };
        const ledger = result.ledger;
        return {
          ok: true, workspace: root, paths, pickedAutomatically, ledger,
          brief: `AllWays ledger: ${ledger.sources?.length || paths.length} source(s), ~${ledger.est_tokens_in} → ${ledger.est_tokens_out} tokens (${ledger.compression_ratio}x), ${ledger.layers.factsTotal} extractive facts, ${ledger.layers.digest.length} digest lines. Sources: ${paths.slice(0, 6).join(', ')}. Extractive only; nothing modified.`,
        };
      },
    }),
    defineTool({
      name: 'allways_security_review',
      description: 'Run the offline data + cyber-security review of the current conversation workspace: mask-only credential and personal-data findings, 13 weighted control checks, 16 actionable network-security and data-resilience recommendations, and compliance references (not a certification or penetration test). It scans text up to 1 MB per file / 32 MB total and never sends workspace data anywhere. Set export=true to also write the localized Markdown report into the workspace.',
      parameters: {
        locale: { type: 'string', enum: ['zh', 'en'], description: 'Report and advice language. Default zh.' },
        exportReport: { type: 'boolean', description: 'Also write the report file into the workspace (网络安全体检报告.md for zh, Security_Review_Report.md for en). Default false.' },
      },
      output: { schema: outputSchema, render: textRender((value) => value.brief) },
      execute: async (args, exec) => {
        exec?.signal?.throwIfAborted?.();
        const root = workspaceFor(ctx, exec);
        const locale = args.locale === 'en' ? 'en' : 'zh';
        const review = await buildSecurityReview(root, { locale });
        let report = null;
        if (args.exportReport) report = await writeSecurityReport(root, review, locale);
        return {
          ok: true, workspace: root, review, report,
          brief: `AllWays security review: ${review.score}/100 (${review.grade}) · ${review.stats.pass} PASS / ${review.stats.warn} WARN / ${review.stats.fail} FAIL · ${review.findingCount} masked finding(s) · ${review.advice.length} recommendations.${report ? ` Report saved: ${report.filename}.` : ''} Not a penetration test or compliance certification.`,
        };
      },
    }),
    defineTool({
      name: 'allways_market_info',
      description: 'Show the capabilities fused into AllWays Reconcile Board v6, the installed upstream plugin versions, and the public marketplace links. Use when the user asks what the upgrade includes or where to publish it.',
      parameters: {},
      output: { schema: outputSchema, render: textRender((value) => value.brief) },
      execute: async () => ({
        ok: true, version: '6.0.0', capabilities: CAPABILITIES, installedUpstream: INSTALLED_BUNDLE_VERSIONS,
        links: { market: 'https://dshmarket.com/', awesome: 'https://awesome-dsh-plugin.com/', catalog: 'https://cdn.jsdelivr.net/npm/dsh-plugin-catalog/index.json' },
        brief: 'AllWays Reconcile Board v6.0.0 fuses five capabilities: six-way reconciliation, layered context ledger, sidebar workbench, a read-only marketplace hub, and an offline data + cyber-security review. It composes concepts from four upstream building blocks. Upstream versions present: ' + Object.entries(INSTALLED_BUNDLE_VERSIONS).map(([name, version]) => `${name} ${version}`).join(', ') + '. Install/update stays in DSH Market.',
      }),
    }),
    defineTool({
      name: 'allways_market_search',
      description: 'Search the public dsh-plugin-catalog index (read-only, community plugins). Returns top results by 30-day downloads. Install or update with DSH Market; this tool never edits the profile.',
      parameters: {
        query: { type: 'string', description: 'Search words, e.g. context, terminal, browser. Empty shows the most downloaded plugins.' },
        limit: { type: 'number', description: 'How many results to return, 1–12. Default 8.' },
      },
      output: { schema: outputSchema, render: textRender((value) => value.brief) },
      execute: async (args, exec) => {
        exec?.signal?.throwIfAborted?.();
        const limit = Math.max(1, Math.min(12, Math.trunc(Number(args.limit) || 8)));
        const result = await searchPublicMarket({ query: args.query || '', limit });
        if (!result.ok) return { ok: false, error: result.error, brief: `Public catalog search failed: ${result.error}` };
        return {
          ...result,
          brief: `Public catalog: ${result.total} matches for "${result.query || '*'}". ` + result.results.map((item) => `${item.name}${item.version ? '@' + item.version : ''} (${item.category || 'n/a'}, ↓${item.downloads})`).join('; '),
        };
      },
    }),
  ];
}

export function registerAllTools(ctx) {
  const disposers = [];
  for (const tool of buildToolDefinitions(ctx)) {
    try {
      disposers.push(ctx.tools.register(tool));
    } catch (err) {
      console.warn(`[allways-reconcile-board] Could not register tool ${tool.name}: ${err?.message || err}`);
    }
  }
  return () => {
    for (const dispose of disposers.splice(0)) {
      try { dispose(); } catch { /* plugin is unloading */ }
    }
  };
}
