/* AllWays Reconcile Board v6.0.0 — native DSH conversation view.
 * Plain React.createElement (no build step, no bundled third-party code).
 * All UI copy is selected through the live DSH client locale service.
 */
(function () {
  'use strict';

  window.__ModuleLoader__.load({
    id: 'allways-reconcile-board',
    factory(require) {
      const React = require('react');
      const h = React.createElement;
      const { useState, useEffect, useMemo, useRef, useCallback } = React;

      const API = '/allways/api/';
      const CB = 'AllWays';

      // ---------- language + formatting helpers ----------
      const tx = (lang, zh, en) => (lang === 'zh' ? zh : en);
      const statusKey = (value) => String(value || '').trim().toUpperCase();
      const safeHref = (value) => (typeof value === 'string' && /^https?:\/\//i.test(value) ? value : '');
      const fmtNumber = (value) => {
        const n = Number(value);
        return Number.isFinite(n) ? n.toLocaleString('en-US') : '—';
      };
      const fmtTokens = (value) => {
        const n = Number(value);
        if (!Number.isFinite(n)) return '—';
        if (n >= 1000000) return `${(n / 1000000).toFixed(2)}M`;
        if (n >= 10000) return `${(n / 1000).toFixed(1)}K`;
        return n.toLocaleString('en-US');
      };
      const fmtBytes = (value) => {
        const n = Number(value);
        if (!Number.isFinite(n) || n < 0) return '—';
        if (n < 1024) return `${n} B`;
        if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
        if (n < 1024 * 1024 * 1024) return `${(n / 1024 / 1024).toFixed(2)} MB`;
        return `${(n / 1024 / 1024 / 1024).toFixed(2)} GB`;
      };
      const clampNumber = (value, min, max, fallback) => {
        const n = Number.parseInt(value, 10);
        return Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : fallback;
      };
      const asList = (value) => (Array.isArray(value) ? value : []);
      const shortText = (value, max = 280) => {
        const text = String(value || '').replace(/\s+/g, ' ').trim();
        return text.length > max ? `${text.slice(0, max - 1)}…` : text;
      };

      async function apiJson(pathname, options = {}) {
        const method = options.method || 'GET';
        const init = {
          method,
          credentials: 'same-origin',
          headers: { accept: 'application/json' },
        };
        if (options.body !== undefined) {
          init.headers['content-type'] = 'application/json';
          init.body = JSON.stringify(options.body);
        }
        let response;
        try {
          response = await fetch(`${API}${pathname}`, init);
        } catch (err) {
          throw new Error('无法连接 AllWays 主机。请确认插件已启用并刷新页面。 / Cannot reach the AllWays host — confirm the bundle is enabled, then refresh.');
        }
        let data = null;
        try { data = await response.json(); } catch { /* non-JSON error page */ }
        if (!response.ok) {
          const message = data && data.error ? data.error : `HTTP ${response.status}`;
          const error = new Error(message);
          error.status = response.status;
          error.data = data;
          throw error;
        }
        if (data && data.ok === false && options.allowNotOk !== true) {
          throw new Error(data.error || 'request failed');
        }
        return data;
      }

      // ---------- tiny original icon set ----------
      const ICON_PATHS = {
        shield: ['M12 3l7 3v5c0 4.4-2.9 8.4-7 9.8C7.9 19.4 5 15.4 5 11V6l7-3z', 'M9 12.2l2 2 4-4.2'],
        layers: ['M12 3l9 5-9 5-9-5 9-5z', 'M3 13l9 5 9-5', 'M3 17l9 4.5 9-4.5'],
        folder: ['M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7z'],
        store: ['M3 9l2-5h14l2 5', 'M4 9v11h16V9', 'M4 9a3 3 0 0 0 5 1.6A3 3 0 0 0 12 12a3 3 0 0 0 3-1.4A3 3 0 0 0 20 9', 'M9 20v-5h6v5'],
        refresh: ['M20 11a8 8 0 0 0-14.9-3', 'M4 4v4h4', 'M4 13a8 8 0 0 0 14.9 3', 'M20 20v-4h-4'],
        play: ['M8 5l11 7-11 7V5z'],
        alert: ['M12 4l9.5 16.5H2.5L12 4z', 'M12 10v4.2', 'M12 17.4h.01'],
        checkCircle: ['M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z', 'M8.2 12.2l2.5 2.5 5-5.3'],
        xCircle: ['M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z', 'M9 9l6 6', 'M15 9l-6 6'],
        circle: ['M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z'],
        search: ['M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14z', 'M20 20l-4-4'],
        external: ['M14 4h6v6', 'M20 4l-9 9', 'M10 6H5a1 1 0 0 0-1 1v12a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-5'],
        file: ['M6 3h8l4 4v14H6z', 'M14 3v5h5', 'M9 13h6', 'M9 17h6'],
        chevronLeft: ['M15 5l-7 7 7 7'],
        save: ['M5 4h11l3 3v13H5z', 'M8 4v5h7V4', 'M8 20v-7h8v7'],
        undo: ['M4 10h10a5 5 0 0 1 0 10H9', 'M4 10l4-4', 'M4 10l4 4'],
        sparkles: ['M12 3l1.6 4.4L18 9l-4.4 1.6L12 15l-1.6-4.4L6 9l4.4-1.6L12 3z', 'M19 15l.7 1.8 1.8.7-1.8.7L19 20l-.7-1.8-1.8-.7 1.8-.7L19 15z'],
        lock: ['M6 11h12v9H6z', 'M8.5 11V8a3.5 3.5 0 0 1 7 0v3'],
        audit: ['M7 4h10l3 3v13H7z', 'M10 10h5', 'M10 14h5', 'M10 18h3', 'M4 8H2v14h2'],
        info: ['M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z', 'M12 11v6', 'M12 7.6h.01'],
        brush: ['M4 20c4 0 5-2 5-5l8-9 2 2-9 8c-3 0-5 1-6 4z', 'M15 7l2 2'],
      };

      function Icon({ name, size = 18, className = '' }) {
        const paths = ICON_PATHS[name] || ICON_PATHS.circle;
        return h('svg', {
          className: `awb-icon ${className}`.trim(), width: size, height: size, viewBox: '0 0 24 24',
          fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round',
          strokeLinejoin: 'round', 'aria-hidden': 'true', focusable: 'false',
        }, paths.map((d) => h('path', { key: d, d })));
      }

      function BrandMark({ size = 52 }) {
        return h('svg', {
          className: 'awb-brandmark', width: size, height: size, viewBox: '0 0 64 64',
          role: 'img', 'aria-label': 'AllWays Reconcile Board',
        },
        h('rect', { width: 64, height: 64, rx: 18, fill: 'var(--dsw-alias-brand-primary)' }),
        h('g', { stroke: 'var(--dsw-alias-bg-base)', strokeWidth: 2.2, opacity: 0.42, fill: 'none' },
          h('path', { d: 'M16 22h32M16 32h32M16 42h32M24 14v36M32 14v36M40 14v36' })),
        h('g', { stroke: 'var(--dsw-alias-bg-base)', strokeWidth: 3.4, strokeLinecap: 'round', strokeLinejoin: 'round', fill: 'none' },
          h('path', { d: 'M22 25l10 10 10-10', opacity: 0.92 }),
          h('path', { d: 'M32 35v13' })),
        h('circle', { cx: 32, cy: 35, r: 3.2, fill: 'var(--dsw-alias-bg-base)' }));
      }

      function StatusPill({ status, lang, small = false }) {
        const key = statusKey(status);
        const kind = key === 'PASS' || key === 'OK' || key === 'SUCCESS' ? 'pass'
          : key === 'WARN' || key === 'WARNING' ? 'warn'
            : key === 'FAIL' || key === 'ERROR' ? 'fail' : 'idle';
        const word = kind === 'pass' ? tx(lang, '通过', 'PASS')
          : kind === 'warn' ? tx(lang, '关注', 'WARN')
            : kind === 'fail' ? tx(lang, '未通过', 'FAIL') : key || '—';
        const icon = kind === 'pass' ? 'checkCircle' : kind === 'warn' ? 'alert' : kind === 'fail' ? 'xCircle' : 'circle';
        return h('span', { className: `awb-status awb-status-${kind}${small ? ' awb-status-sm' : ''}` },
          h(Icon, { name: icon, size: small ? 13 : 14 }),
          h('span', null, word));
      }

      function Spinner({ size = 16, label = '' }) {
        return h('span', { className: 'awb-spin-wrap', role: label ? 'status' : undefined },
          h('span', { className: 'awb-spin', style: { width: size, height: size } }),
          label ? h('span', { className: 'awb-sr' }, label) : null);
      }

      function EmptyState({ icon = 'sparkles', title, text, children }) {
        return h('div', { className: 'awb-empty' },
          h('div', { className: 'awb-empty-icon' }, h(Icon, { name: icon, size: 22 })),
          h('div', { className: 'awb-empty-title' }, title),
          text ? h('div', { className: 'awb-empty-text' }, text) : null,
          children || null);
      }

      function LinkButton({ href, children, className = '' }) {
        const url = safeHref(href);
        if (!url) return null;
        return h('a', { className: `awb-linkbtn ${className}`, href: url, target: '_blank', rel: 'noreferrer noopener' },
          children, h(Icon, { name: 'external', size: 13 }));
      }

      function PanelHead({ eyebrow, title, text, right }) {
        return h('div', { className: 'awb-panel-head' },
          h('div', { className: 'awb-panel-head-main' },
            eyebrow ? h('div', { className: 'awb-eyebrow' }, eyebrow) : null,
            h('h2', { className: 'awb-panel-title' }, title),
            text ? h('p', { className: 'awb-panel-text' }, text) : null),
          right ? h('div', { className: 'awb-panel-head-right' }, right) : null);
      }

      function Notice({ kind = 'success', children, onClose }) {
        return h('div', { className: `awb-notice awb-notice-${kind}`, role: kind === 'error' ? 'alert' : 'status' },
          h('span', { className: 'awb-notice-icon' },
            h(Icon, { name: kind === 'success' ? 'checkCircle' : kind === 'error' ? 'xCircle' : 'info', size: 16 })),
          h('div', { className: 'awb-notice-text' }, children),
          onClose ? h('button', { type: 'button', className: 'awb-xbtn', onClick: onClose, 'aria-label': 'Close' }, h(Icon, { name: 'xCircle', size: 16 })) : null);
      }

      function ReconcilePanel({ sessionId, lang, state, refreshState, refreshComposition, notify }) {
        const [industry, setIndustry] = useState('auto');
        const [deep, setDeep] = useState(false);
        const [compareBaseline, setCompareBaseline] = useState(false);
        const [saveBaseline, setSaveBaseline] = useState(false);
        const [audit, setAudit] = useState(false);
        const [running, setRunning] = useState(false);
        const [runMessage, setRunMessage] = useState(null);
        const [auditChecking, setAuditChecking] = useState(false);
        const [auditResult, setAuditResult] = useState(null);

        const summary = state.summary;
        const artifacts = state.artifactInfo || {};
        const profiles = state.profiles || { list: [] };
        const rows = asList(summary && summary.rows);
        const totalChecks = summary ? Number(summary.pass || 0) + Number(summary.warn || 0) + Number(summary.fail || 0) : 0;
        const keep = summary ? (Number(summary.pass || 0) * 100 / Math.max(1, totalChecks)).toFixed(0) : null;
        const T = (zh, en) => (lang === 'zh' ? zh : en);

        async function handleRun(event) {
          if (event) event.preventDefault();
          if (running) return;
          setRunning(true);
          setRunMessage(null);
          setAuditResult(null);
          try {
            const data = await apiJson('reconcile/run', {
              method: 'POST', allowNotOk: true,
              body: { sessionId, industry, deep, compareBaseline, saveBaseline, audit, locale: lang },
            });
            await refreshState(true);
            refreshComposition(true);
            const result = data && data.artifacts && data.artifacts.summary;
            if (result) {
              const fail = Number(result.fail || 0);
              const warn = Number(result.warn || 0);
              setRunMessage({
                kind: fail ? 'warn' : 'success',
                text: fail
                  ? T(`核验完成：${result.pass || 0} 项通过，${fail} 项未通过，请查看逐项证据。`, `Run finished: ${result.pass || 0} passed, ${fail} failed — review the evidence rows.`)
                  : warn
                    ? T(`核验完成：${result.pass || 0} 项通过，${warn} 项需要关注。`, `Run finished: ${result.pass || 0} passed, ${warn} need attention.`)
                    : T('核验完成：六项核验全部通过。', 'Run finished: all six checks passed.'),
              });
            } else {
              setRunMessage({ kind: 'error', text: data && data.error ? data.error : T('核验没有返回可读取的汇总。', 'The run returned no readable summary.') });
            }
          } catch (err) {
            setRunMessage({ kind: 'error', text: err.message || String(err) });
          } finally {
            setRunning(false);
          }
        }

        async function handleAudit() {
          if (auditChecking) return;
          setAuditChecking(true);
          setAuditResult(null);
          try {
            const data = await apiJson('reconcile/verify-audit', { method: 'POST', allowNotOk: true, body: { sessionId } });
            setAuditResult(data);
          } catch (err) {
            setAuditResult({ ok: false, error: err.message || String(err) });
          } finally {
            setAuditChecking(false);
          }
        }

        return h('div', { className: 'awb-stack awb-tab-panel' },
          h(PanelHead, {
            eyebrow: T('01 · RECONCILE', '01 · RECONCILE'),
            title: T('六相符，让每一个数字都有出处', 'Six ways to agree. Every number has a receipt.'),
            text: T('账号、实体、资产、报表、口径、权属——用同一组证据链逐项互证，差异保留可见。',
              'Account, entity, asset, report, layer and ownership — cross-proven by one evidence chain, with differences kept visible.'),
          }),
          runMessage ? h(Notice, { kind: runMessage.kind, onClose: () => setRunMessage(null) }, runMessage.text) : null,
          h('div', { className: 'awb-grid-2' },
            h('div', { className: 'awb-stack' },
              h('section', { className: 'awb-card awb-verdict-card' },
                summary
                  ? h(React.Fragment, null,
                    h('div', { className: 'awb-verdict-top' },
                      h('div', null,
                        h('div', { className: 'awb-card-kicker' }, T('CURRENT VERDICT', 'CURRENT VERDICT')),
                        h('div', { className: 'awb-verdict-title' }, summary.summary || T('核验结果已载入', 'Summary loaded')),
                        h('div', { className: 'awb-verdict-sub' },
                          `${summary.industry_label || summary.industry || '—'} · ${summary.checked_at || '—'}`)),
                      h('div', { className: 'awb-verdict-score' },
                        h('div', { className: 'awb-verdict-num' }, `${summary.pass || 0}`, h('span', null, ` / ${totalChecks}`)),
                        h('div', { className: 'awb-verdict-caption' }, T('通过率 ', 'PASS RATE '), `${keep}%`))),
                    h('div', { className: 'awb-verdict-strip' },
                      h(StatusPill, { status: 'PASS', lang, small: true }), h('span', null, `${summary.pass || 0}`),
                      h(StatusPill, { status: 'WARN', lang, small: true }), h('span', null, `${summary.warn || 0}`),
                      h(StatusPill, { status: 'FAIL', lang, small: true }), h('span', null, `${summary.fail || 0}`),
                      h('span', { className: 'awb-verdict-time' }, T('耗时 ', 'in '), `${summary.elapsed ?? '—'} s`)),
                    h('div', { className: 'awb-check-list' },
                      rows.map((row, index) => {
                        const key = statusKey(row.status);
                        const tone = key === 'PASS' ? 'pass' : key === 'FAIL' ? 'fail' : 'warn';
                        return h('article', { key: `${index}-${row.dimension}`, className: `awb-check awb-check-${tone}` },
                          h('div', { className: 'awb-check-index' }, h(Icon, { name: tone === 'pass' ? 'checkCircle' : tone === 'fail' ? 'xCircle' : 'alert', size: 18 })),
                          h('div', { className: 'awb-check-body' },
                            h('div', { className: 'awb-check-head' },
                              h('span', { className: 'awb-check-dim' }, row.dimension || `#${index + 1}`),
                              h(StatusPill, { status: row.status, lang, small: true })),
                            h('div', { className: 'awb-check-item' }, row.item || ''),
                            h('div', { className: 'awb-check-measured' }, row.measured || ''),
                            row.note ? h('div', { className: 'awb-check-note' }, row.note) : null));
                      })))
                  : h(EmptyState, {
                    icon: 'shield',
                    title: T('还没有核验汇总', 'No summary yet'),
                    text: T('在当前工作区运行一次核验，结果会写入 _six_check_summary.json，并在这里逐项展开。',
                      'Run a check in this workspace. Its result lands in _six_check_summary.json and opens here, row by row.'),
                  }),
              ),
              summary ? h('section', { className: 'awb-card awb-layer-card' },
                h('div', { className: 'awb-card-head' },
                  h('div', null,
                    h('div', { className: 'awb-card-kicker' }, T('LEDGERS AT A GLANCE', 'LEDGERS AT A GLANCE')),
                    h('h3', { className: 'awb-card-title' }, T('口径分层', 'Ledger layers'))),
                  h('span', { className: 'awb-card-note' }, T('各类分列，不相加', 'Shown separately — never summed'))),
                h('div', { className: 'awb-layer-row' },
                  asList(Object.entries(summary.layers || {})).map(([key, count]) => h('div', { className: 'awb-layer', key },
                    h('div', { className: 'awb-layer-key' }, key),
                    h('div', { className: 'awb-layer-count' }, fmtNumber(count)),
                    h('div', { className: 'awb-layer-label' },
                      key === 'A' ? T('站内', 'On-site')
                        : key === 'B' ? T('本地', 'Local')
                          : key === 'B3' ? T('已同步', 'Synced')
                            : key === 'C' ? T('逐屏录入', 'Manual')
                              : key === 'D' ? T('分享链接', 'Shared') : T('其他', 'Other'))))),
                h('div', { className: 'awb-layer-summary' },
                  h('span', null, h('b', null, fmtNumber(summary.file_total)), T(' 个文件', ' files')),
                  h('span', null, h('b', null, `${summary.size_mb ?? '—'} MB`), T(' 落盘体量', ' on disk')),
                  h('span', null, h('b', null, fmtNumber(summary.audio_total)), T(' 条音频', ' audio')),
                  h('span', null, h('b', null, fmtNumber(summary.asset_total)), T(' 项资产', ' assets')),
                  summary.account && summary.account.nickname
                    ? h('span', null, T('账户 ', 'Account '), h('b', null, summary.account.nickname))
                    : null),
              ) : null,
            ),
            h('div', { className: 'awb-stack' },
              h('form', { className: 'awb-card awb-run-card', onSubmit: handleRun },
                h('div', { className: 'awb-card-head' },
                  h('div', null,
                    h('div', { className: 'awb-card-kicker' }, T('LOCAL ENGINE', 'LOCAL ENGINE')),
                    h('h3', { className: 'awb-card-title' }, T('运行六相符核验', 'Run the six-way check'))),
                  h('span', { className: 'awb-mini-chip' }, T('离线引擎', 'Offline'))),
                h('div', { className: 'awb-field' },
                  h('label', { className: 'awb-field-label', htmlFor: 'awb-industry' }, T('行业配置', 'Industry profile')),
                  h('select', {
                    id: 'awb-industry', className: 'awb-select', value: industry, disabled: running,
                    onChange: (event) => setIndustry(event.target.value),
                  }, asList(profiles.list).map((profile) => h('option', { key: profile.key, value: profile.key },
                    lang === 'zh' ? profile.zh : profile.en)))),
                h('div', { className: 'awb-toggle-grid' },
                  [
                    [deep, setDeep, T('深度校验', 'Deep verify'), T('追加 SHA-256 检查', 'Add SHA-256 checks'), 'awb-t1'],
                    [compareBaseline, setCompareBaseline, T('对比基线', 'Compare baseline'), T('查看漂移', 'See drift'), 'awb-t2'],
                    [saveBaseline, setSaveBaseline, T('保存基线', 'Save baseline'), T('记录当前快照', 'Snapshot now'), 'awb-t3'],
                    [audit, setAudit, T('追加审计', 'Append audit'), T('哈希链留痕', 'Hash-chain trail'), 'awb-t4'],
                  ].map(([checked, set, title, hint, id]) => h('label', { className: 'awb-toggle', key: id, htmlFor: id, title: hint },
                    h('input', { id, type: 'checkbox', checked, disabled: running, onChange: (event) => set(event.target.checked), className: 'awb-checkbox' }),
                    h('span', { className: 'awb-toggle-text' }, title),
                    h('span', { className: 'awb-toggle-hint' }, hint)))),
                h('button', { type: 'submit', className: 'awb-btn awb-btn-primary awb-btn-wide', disabled: running },
                  running ? h(Spinner, { size: 15 }) : h(Icon, { name: 'play', size: 14 }),
                  h('span', null, running ? T('正在核验…', 'Checking…') : T('运行六相符核验', 'Run six-way check'))),
                h('p', { className: 'awb-form-note' },
                  T('会在当前工作区读取证据，并更新 _six_check_summary.json、同步看板与报告。默认不追加审计日志。',
                    'Reads evidence in this workspace and updates _six_check_summary.json, the dashboard and report. Audit is opt-in.')),
                !artifacts.baselineExists && (compareBaseline || saveBaseline)
                  ? h('p', { className: 'awb-form-hint' }, T('当前还没有基线：对比会提示不存在，保存会在本次核验后写入基线。',
                    'No baseline yet: compare will report that, save will write one after this check.'))
                  : null),
              h('section', { className: 'awb-card' },
                h('div', { className: 'awb-card-head' },
                  h('div', null,
                    h('div', { className: 'awb-card-kicker' }, T('PROOF TRAIL', 'PROOF TRAIL')),
                    h('h3', { className: 'awb-card-title' }, T('核验产物', 'Check artifacts'))),
                  h('span', { className: 'awb-card-note awb-mono' },
                    `${[artifacts.summaryExists, artifacts.reportExists, artifacts.baselineExists, artifacts.auditExists].filter(Boolean).length} / 4`)),
                h('div', { className: 'awb-artifacts' },
                  [
                    [artifacts.summaryExists, T('汇总 JSON', 'Summary JSON'), '_six_check_summary.json'],
                    [artifacts.reportExists, T('同步看板 / 报告', 'Dashboard / report'), '六相符_同步看板.md'],
                    [artifacts.baselineExists, T('基线快照', 'Baseline'), '_six_check_baseline.json'],
                    [artifacts.auditExists, T('哈希链审计日志', 'Hash-chain audit'), '六相符_审计日志.jsonl'],
                  ].map(([exists, label, file]) => h('div', { className: 'awb-artifact', key: file },
                    h('span', { className: `awb-dot ${exists ? 'awb-dot-on' : ''}` }, exists ? h(Icon, { name: 'checkCircle', size: 15 }) : h(Icon, { name: 'circle', size: 15 })),
                    h('div', { className: 'awb-artifact-main' },
                      h('div', { className: 'awb-artifact-label' }, label),
                      h('div', { className: 'awb-artifact-file awb-mono' }, file))))),
                h('div', { className: 'awb-artifacts-foot' },
                  h('button', {
                    type: 'button', className: 'awb-btn awb-btn-small', disabled: !artifacts.auditExists || auditChecking, onClick: handleAudit,
                  }, auditChecking ? h(Spinner, { size: 13 }) : h(Icon, { name: 'audit', size: 14 }),
                  h('span', null, auditChecking ? T('校验中…', 'Verifying…') : T('校验审计链', 'Verify audit chain'))),
                  h('span', { className: 'awb-card-note' }, artifacts.auditExists
                    ? T('逐条核对事件哈希', 'Re-hashes every event')
                    : T('勾选「追加审计」后再运行', 'Enable “Append audit” and run once'))),
                auditResult ? h('div', { className: 'awb-audit-result' },
                  h(StatusPill, { status: auditResult.ok ? 'PASS' : 'FAIL', lang, small: true }),
                  h('code', null, shortText(auditResult.stdout || auditResult.stderr || auditResult.error || '', 360))) : null),
              h('section', { className: 'awb-card awb-calm-card' },
                h('div', { className: 'awb-calm-head' }, h(Icon, { name: 'lock', size: 16 }), T('证据留在你的工作区', 'Evidence stays in your workspace')),
                h('p', null, T('六相符引擎只读取当前会话的工作区；所有脚本随插件离线执行，不上传文件、不调用外部模型。每一行结论都带着可复核的 measured 与 note。',
                  'The engine only reads this session’s workspace. Its scripts run offline with the bundle: no uploads, no external model. Every verdict carries reproducible measured evidence and a note.'))),
            )));
      }

      const CATEGORY_LABELS = {
        rules: ['规则', 'Rules'], references: ['参考', 'References'], scripts: ['脚本', 'Scripts'],
        data: ['数据', 'Data'], assets: ['资产', 'Assets'], docs: ['文档', 'Docs'], other: ['其他', 'Other'],
      };
      const CATEGORY_ORDER = ['rules', 'references', 'scripts', 'data', 'assets', 'docs', 'other'];

      function StatTile({ label, value, hint }) {
        return h('div', { className: 'awb-stat' },
          h('div', { className: 'awb-stat-label' }, label),
          h('div', { className: 'awb-stat-value' }, value),
          hint ? h('div', { className: 'awb-stat-hint' }, hint) : null);
      }

      function ContextPanel({ sessionId, lang, state, composition, compLoading, compError, refreshComposition }) {
        const T = (zh, en) => (lang === 'zh' ? zh : en);
        const dsh = state.dshContext || { available: false };
        const comp = composition && composition.composition ? composition.composition : null;
        const dshPressure = dsh.pressure || null;
        const measure = dsh.measurement || null;
        const used = dshPressure && dshPressure.pressureTokens != null ? Number(dshPressure.pressureTokens) : null;
        const limit = dshPressure && dshPressure.contextWindow != null ? Number(dshPressure.contextWindow) : null;
        const pressurePct = used != null && limit ? Math.max(0, Math.min(100, Math.round(used * 100 / limit))) : null;
        const pressureTone = pressurePct == null ? '' : pressurePct >= 95 ? 'critical' : pressurePct >= 80 ? 'high' : 'calm';
        const topFiles = asList(comp && comp.topFiles);

        const [selected, setSelected] = useState([]);
        const [budget, setBudget] = useState('4000');
        const [ledger, setLedger] = useState(null);
        const [ledgerBusy, setLedgerBusy] = useState(false);
        const [ledgerError, setLedgerError] = useState('');

        useEffect(() => {
          if (comp && selected.length === 0) setSelected(topFiles.slice(0, 3).map((file) => file.path));
          // eslint-disable-next-line react-hooks/exhaustive-deps
        }, [comp]);

        const toggle = (path) => {
          setSelected((previous) => (previous.includes(path) ? previous.filter((entry) => entry !== path) : [...previous, path]));
          setLedgerError('');
        };

        async function generateLedger(event) {
          if (event) event.preventDefault();
          if (ledgerBusy) return;
          if (selected.length === 0) {
            setLedgerError(T('请先选择至少一个文件，再生成账本。', 'Select at least one file before building a ledger.'));
            return;
          }
          setLedgerBusy(true);
          setLedgerError('');
          try {
            const numericBudget = clampNumber(budget, 400, 40000, 4000);
            setBudget(String(numericBudget));
            const result = await apiJson('context/ledger', {
              method: 'POST', body: { sessionId, paths: selected, budget: numericBudget, locale: lang },
            });
            if (!result || !result.ledger) throw new Error((result && result.error) || T('账本没有返回内容。', 'The ledger returned no data.'));
            setLedger({ ...result.ledger, generatedAt: result.generatedAt || null });
          } catch (err) {
            setLedgerError(err.message || String(err));
          } finally {
            setLedgerBusy(false);
          }
        }

        const ledgerLayers = ledger && ledger.layers ? ledger.layers : null;
        const digest = asList(ledgerLayers && ledgerLayers.digest);
        const facts = asList(ledgerLayers && ledgerLayers.facts);
        const narrative = asList(ledgerLayers && ledgerLayers.narrative);
        const ledgersSources = asList(ledger && ledger.sources);

        return h('div', { className: 'awb-stack awb-tab-panel' },
          h(PanelHead, {
            eyebrow: T('02 · CONTEXT', '02 · CONTEXT'),
            title: T('上下文不是黑盒，是一本可追溯的账', 'Context is not a black box. It is a traceable ledger.'),
            text: T('先看 DSH 当前会话的 token 压力与工作区构成，再把选中的材料压成带出处、可回查的分层摘要。',
              'See this DSH session’s live token pressure and the workspace composition first, then fold selected material into a sourced, layered ledger.'),
            right: h('button', {
              type: 'button', className: 'awb-btn awb-btn-small', onClick: () => refreshComposition(true), disabled: compLoading,
            }, compLoading ? h(Spinner, { size: 13 }) : h(Icon, { name: 'refresh', size: 14 }),
            h('span', null, T('重新扫描', 'Rescan'))),
          }),
          h('div', { className: 'awb-grid-2' },
            h('section', { className: 'awb-card awb-pressure-card' },
              h('div', { className: 'awb-card-head' },
                h('div', null,
                  h('div', { className: 'awb-card-kicker' }, T('LIVE · DSH TOKEN METER', 'LIVE · DSH TOKEN METER')),
                  h('h3', { className: 'awb-card-title' }, T('当前会话上下文', 'This session’s context'))),
                h('span', { className: 'awb-mini-chip' }, dsh.available ? T('实时投影', 'Live projection') : T('不可用', 'Unavailable'))),
              dsh.available
                ? h(React.Fragment, null,
                  h('div', { className: 'awb-pressure-main' },
                    h('div', { className: `awb-pressure-num awb-pressure-${pressureTone}` }, pressurePct == null ? '—' : `${pressurePct}%`),
                    h('div', { className: 'awb-pressure-cap' },
                      h('div', null, T('压力占用', 'Pressure usage')),
                      h('div', { className: 'awb-pressure-figure' }, `${fmtTokens(used)} / ${fmtTokens(limit)} tokens`))),
                  h('div', { className: 'awb-bar', role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': pressurePct == null ? undefined : pressurePct },
                    h('div', { className: `awb-bar-fill awb-bar-${pressureTone}`, style: { width: `${pressurePct == null ? 0 : Math.max(3, pressurePct)}%` } })),
                  h('div', { className: 'awb-stat-grid awb-stat-grid-4' },
                    h(StatTile, { label: T('总估算', 'Total'), value: fmtTokens(measure && measure.totalTokens) }),
                    h(StatTile, { label: T('表层上下文', 'Surface'), value: fmtTokens(measure && measure.surfaceTokens) }),
                    h(StatTile, { label: T('表层增量', 'Surface Δ'), value: measure && measure.surfaceDeltaTokens != null ? `+${fmtNumber(measure.surfaceDeltaTokens)}` : '—' }),
                    h(StatTile, { label: T('节点数', 'Nodes'), value: fmtNumber(measure && measure.nodeCount) })),
                  h('p', { className: 'awb-small-note' },
                    T(`基线 ${measure && measure.baseline ? measure.baseline.kind || '—' : '—'} · ${fmtNumber(measure && measure.baseline && measure.baseline.tokens)} tokens · log rev ${measure && measure.logRevision != null ? fmtNumber(measure.logRevision) : '—'}`,
                      `Baseline ${measure && measure.baseline ? measure.baseline.kind || '—' : '—'} · ${fmtNumber(measure && measure.baseline && measure.baseline.tokens)} tokens · log rev ${measure && measure.logRevision != null ? fmtNumber(measure.logRevision) : '—'}`)))
                : h(EmptyState, { icon: 'layers', title: T('Token Meter 暂不可用', 'Token Meter unavailable'),
                  text: dsh.reason || T('当前 DSH 会话没有返回 token 压力数据；工作区构成仍可正常扫描。', 'This DSH session returned no token-pressure data; workspace composition still works.') }),
              h('div', { className: 'awb-card-footnote' }, h(Icon, { name: 'info', size: 13 }),
                h('span', null, T('来自 DSH tokenMeter 的当前会话投影；这是窗口压力，不等同于计费 token。',
                  'A live projection from DSH tokenMeter — window pressure, not billing tokens.')))),
            h('section', { className: 'awb-card awb-compo-card' },
              h('div', { className: 'awb-card-head' },
                h('div', null,
                  h('div', { className: 'awb-card-kicker' }, T('WORKSPACE COMPOSITION', 'WORKSPACE COMPOSITION')),
                  h('h3', { className: 'awb-card-title' }, T('工作区上下文构成', 'Workspace context composition'))),
                comp ? h('span', { className: 'awb-mini-chip' }, comp.total.withinBudget ? T('预算内', 'Within budget') : T('超预算', 'Over budget')) : null),
              comp
                ? h(React.Fragment, null,
                  h('div', { className: 'awb-compo-total' },
                    h('strong', null, fmtTokens(comp.total.est_tokens)), h('span', null, ' tokens · '),
                    h('span', null, `${fmtNumber(comp.total.textFiles)} ${T('个文本', 'text files')} / ${fmtNumber(comp.total.files)} ${T('个文件', 'files')}`)),
                  h('div', { className: 'awb-compo-meta' },
                    h('span', null, `${T('扫描预算', 'Budget')} ${fmtTokens(comp.budget)}`),
                    h('span', null, `· ${fmtBytes(comp.total.bytes)}`),
                    h('span', null, `· ${T('扫描于', 'Scanned')} ${new Date(comp.scannedAt).toLocaleTimeString('en-GB')}`),
                    comp.truncated ? h('span', { className: 'awb-warn-text' }, ' · truncated') : null),
                  h('div', { className: 'awb-compo-bar', 'aria-hidden': 'true' },
                    CATEGORY_ORDER.map((key) => {
                      const bucket = comp.categories && comp.categories[key];
                      if (!bucket || !bucket.est_tokens) return null;
                      return h('div', { key, className: `awb-compo-seg awb-compo-${key}`, style: { width: `${Math.max(0.7, bucket.share * 100)}%` },
                        title: `${tx(lang, CATEGORY_LABELS[key][0], CATEGORY_LABELS[key][1])}: ${(bucket.share * 100).toFixed(1)}%` });
                    })),
                  h('div', { className: 'awb-legend' },
                    CATEGORY_ORDER.map((key) => {
                      const bucket = comp.categories && comp.categories[key];
                      if (!bucket) return null;
                      return h('div', { className: 'awb-legend-item', key },
                        h('span', { className: `awb-swatch awb-compo-${key}` }),
                        h('span', { className: 'awb-legend-label' }, tx(lang, CATEGORY_LABELS[key][0], CATEGORY_LABELS[key][1])),
                        h('span', { className: 'awb-legend-value' }, `${((bucket.share || 0) * 100).toFixed(1)}%`));
                    })),
                  h('p', { className: 'awb-small-note' },
                    T('只统计工作区中 ≤4MB 的文本类文件；跳过 .git、node_modules、__pycache__、.workbuddy。',
                      'Counts text-like workspace files up to 4 MB; skips .git, node_modules, __pycache__ and .workbuddy.')))
                : compError
                  ? h(Notice, { kind: 'error' }, compError)
                  : h('div', { className: 'awb-skeleton-block' }, h(Spinner, { size: 18 }), h('span', null, T('正在扫描工作区…', 'Scanning workspace…')))),
          ),
          h('section', { className: 'awb-card awb-ledger-card' },
            h('div', { className: 'awb-card-head awb-ledger-head' },
              h('div', null,
                h('div', { className: 'awb-card-kicker' }, T('EXTRACTIVE · OFFLINE · CITED', 'EXTRACTIVE · OFFLINE · CITED')),
                h('h3', { className: 'awb-card-title' }, T('上下文账本', 'Context ledger')),
                h('p', { className: 'awb-card-desc' }, T('从选中的文本中抽取分层摘要：digest → facts → narrative，全部带来源行，原文件不动。',
                  'Digest → facts → narrative, extracted with source lines. The original files never change.'))),
              h('div', { className: 'awb-budget-box' },
                h('label', { htmlFor: 'awb-ledger-budget', className: 'awb-field-label' }, T('预算 tokens', 'Budget tokens')),
                h('input', {
                  id: 'awb-ledger-budget', type: 'number', min: 400, max: 40000, step: 100,
                  className: 'awb-input awb-budget-input', value: budget, disabled: ledgerBusy,
                  onChange: (event) => setBudget(event.target.value),
                  onBlur: () => setBudget(String(clampNumber(budget, 400, 40000, 4000))),
                }),
                h('span', { className: 'awb-small-note' }, '400 – 40,000'))),
            h('div', { className: 'awb-ledger-grid' },
              h('div', { className: 'awb-ledger-picker' },
                h('div', { className: 'awb-subhead-row' },
                  h('strong', null, T('选择材料', 'Pick material')),
                  h('span', { className: 'awb-small-note' }, `${selected.length} / ${topFiles.length}`),
                  h('span', { className: 'awb-subhead-actions' },
                    h('button', { type: 'button', className: 'awb-textbtn', onClick: () => setSelected(topFiles.slice(0, 3).map((file) => file.path)) }, T('前3条', 'Top 3')),
                    h('button', { type: 'button', className: 'awb-textbtn', onClick: () => setSelected(topFiles.map((file) => file.path)) }, T('全选', 'All')),
                    h('button', { type: 'button', className: 'awb-textbtn', onClick: () => { setSelected([]); setLedgerError(''); } }, T('清空', 'Clear')))),
                comp && topFiles.length > 0
                  ? h('div', { className: 'awb-context-files' }, topFiles.map((file) => {
                    const on = selected.includes(file.path);
                    return h('label', { className: `awb-context-file ${on ? 'is-on' : ''}`, key: file.path, title: file.path },
                      h('input', { type: 'checkbox', className: 'awb-checkbox', checked: on, onChange: () => toggle(file.path) }),
                      h('span', { className: `awb-cat-dot awb-compo-${file.category}` }),
                      h('span', { className: 'awb-context-path' }, file.path),
                      h('span', { className: 'awb-context-tok' }, `${fmtTokens(file.est_tokens)} tok`));
                  }))
                  : h('div', { className: 'awb-small-note' }, compLoading ? T('正在扫描…', 'Scanning…') : T('没有可选的文本文件。', 'No text files to select.')),
                h('div', { className: 'awb-ledger-actions' },
                  h('button', {
                    type: 'button', className: 'awb-btn awb-btn-primary awb-btn-wide', onClick: generateLedger,
                    disabled: ledgerBusy || selected.length === 0,
                  }, ledgerBusy ? h(Spinner, { size: 15 }) : h(Icon, { name: 'layers', size: 15 }),
                  h('span', null, ledgerBusy ? T('正在抽取账本…', 'Extracting ledger…') : T('生成上下文账本', 'Build context ledger')))),
                h('p', { className: 'awb-small-note' },
                  T('离线、抽取式，不调用外部模型。最多选择 24 个输入；本次选择来自当前扫描的前 8 个文本文件。',
                    'Offline and extractive — no external model. Up to 24 inputs; this picker offers the scan’s top eight text files.')),
                ledgerError ? h(Notice, { kind: 'error' }, ledgerError) : null),
              h('div', { className: 'awb-ledger-result', 'aria-live': 'polite' },
                ledgerBusy
                  ? h('div', { className: 'awb-skeleton-block' }, h(Spinner, { size: 20 }), h('span', null, T('正在读取来源、排出证据层…', 'Reading sources and layering evidence…')))
                  : ledger
                    ? h(React.Fragment, null,
                      h('div', { className: 'awb-ledger-metrics' },
                        h('div', { className: 'awb-ledger-metric' }, h('span', null, T('输入', 'In')), h('b', null, fmtNumber(ledger.est_tokens_in))),
                        h('div', { className: 'awb-ledger-arrow' }, '→'),
                        h('div', { className: 'awb-ledger-metric' }, h('span', null, T('输出', 'Out')), h('b', null, fmtNumber(ledger.est_tokens_out))),
                        h('div', { className: 'awb-ledger-metric' }, h('span', null, T('压缩比', 'Ratio')), h('b', null, `${Number(ledger.compression_ratio || 0).toFixed(2)}×`)),
                        h('div', { className: 'awb-ledger-metric' }, h('span', null, T('来源', 'Sources')), h('b', null, ledgersSources.length))),
                      digest.length > 0 ? h('div', { className: 'awb-ledger-layer' },
                        h('div', { className: 'awb-ledger-layer-title' }, T('摘要层', 'Digest'), h('span', { className: 'awb-small-note' }, ` ${digest.length}`)),
                        h('ul', { className: 'awb-digest-list' }, digest.map((line, index) => h('li', { key: index }, typeof line === 'string' ? line : JSON.stringify(line))))) : null,
                      facts.length > 0 ? h('div', { className: 'awb-ledger-layer' },
                        h('div', { className: 'awb-ledger-layer-title' }, T('事实层', 'Facts'), h('span', { className: 'awb-small-note' }, ` ${facts.length} / ${ledgerLayers.factsTotal ?? facts.length}`)),
                        h('ol', { className: 'awb-fact-list' }, facts.map((fact, index) => h('li', { key: index },
                          h('div', { className: 'awb-fact-text' }, fact.text),
                          h('div', { className: 'awb-fact-source' },
                            h('span', null, `${fact.source || ''}${fact.line ? `:${fact.line}` : ''}`),
                            fact.score != null ? h('span', null, ` · score ${fact.score}`) : null))))) : null,
                      narrative.length > 0 ? h('div', { className: 'awb-ledger-layer' },
                        h('div', { className: 'awb-ledger-layer-title' }, T('叙述层', 'Narrative')),
                        h('div', { className: 'awb-narrative-list' }, narrative.map((item, index) => h('blockquote', { key: index },
                          h('div', null, typeof item === 'string' ? item : item.text),
                          typeof item === 'object' && item.source ? h('div', { className: 'awb-fact-source' }, `${item.source}${item.line ? `:${item.line}` : ''}`) : null)))) : null,
                      h('div', { className: 'awb-ledger-foot' },
                        h('span', null, `${T('方法', 'Method')} ${ledger.method || '—'}`),
                        ledger.dropped ? h('span', null, `${T('保留', 'Kept')} ${facts.length + narrative.length} · ${T('舍弃', 'Dropped')} ${fmtNumber((ledger.dropped.facts || 0) + (ledger.dropped.narrative || 0))}`) : null),
                      ledger.notes ? h('p', { className: 'awb-small-note' }, ledger.notes) : null)
                    : h(EmptyState, { icon: 'layers', title: T('账本还在等待材料', 'The ledger is waiting for material'),
                      text: T('选好材料与预算，点击「生成上下文账本」。你会得到带来源行的摘要、事实和叙述三层结果。',
                        'Choose material and a budget, then build the ledger. You get digest, facts and narrative — each with source lines.') })))));
      }

      function WorkbenchPanel({ sessionId, lang, state }) {
        const T = (zh, en) => (lang === 'zh' ? zh : en);
        const [dirPath, setDirPath] = useState('');
        const [listing, setListing] = useState(null);
        const [listBusy, setListBusy] = useState(false);
        const [listError, setListError] = useState('');
        const [filter, setFilter] = useState('');
        const [file, setFile] = useState(null);
        const [draft, setDraft] = useState('');
        const [fileBusy, setFileBusy] = useState(false);
        const [fileError, setFileError] = useState('');
        const [saveBusy, setSaveBusy] = useState(false);
        const [savedAt, setSavedAt] = useState('');
        const dirty = Boolean(file && !file.binary && !file.truncated && draft !== file.content);

        async function loadDirectory(target) {
          if (listBusy) return;
          setListBusy(true);
          setListError('');
          try {
            const data = await apiJson('workspace/list', { method: 'POST', body: { sessionId, path: target || '' } });
            setListing(data);
            setDirPath(data.path || '');
            setFilter('');
          } catch (err) {
            setListError(err.message || String(err));
          } finally {
            setListBusy(false);
          }
        }

        useEffect(() => {
          void loadDirectory('');
          // eslint-disable-next-line react-hooks/exhaustive-deps
        }, [sessionId]);

        async function openFile(rel, skipConfirm = false) {
          if (fileBusy) return;
          if (!skipConfirm && dirty && typeof window !== 'undefined' && typeof window.confirm === 'function') {
            const ok = window.confirm(T('当前文件有未保存的修改。打开另一个文件会丢失这些修改，继续吗？',
              'The current file has unsaved changes. Opening another file will discard them. Continue?'));
            if (!ok) return;
          }
          setFileBusy(true);
          setFileError('');
          setSavedAt('');
          try {
            const data = await apiJson('workspace/read', { method: 'POST', body: { sessionId, path: rel } });
            setFile(data);
            setDraft(data.binary ? '' : (data.content || ''));
          } catch (err) {
            setFileError(err.message || String(err));
          } finally {
            setFileBusy(false);
          }
        }

        async function saveFile() {
          if (!file || file.binary || file.truncated || saveBusy || !dirty) return;
          setSaveBusy(true);
          setFileError('');
          try {
            const result = await apiJson('workspace/write', {
              method: 'POST', body: { sessionId, path: file.path, content: draft },
            });
            setFile((previous) => (previous && previous.path === file.path
              ? { ...previous, content: draft, size: result.size != null ? result.size : previous.size } : previous));
            setSavedAt(result.savedAt || new Date().toISOString());
            void loadDirectory(dirPath);
          } catch (err) {
            setFileError(err.message || String(err));
          } finally {
            setSaveBusy(false);
          }
        }

        useEffect(() => {
          function onKeyDown(event) {
            if ((event.metaKey || event.ctrlKey) && String(event.key).toLowerCase() === 's' && file) {
              if (dirty) {
                event.preventDefault();
                void saveFile();
              }
            }
          }
          window.addEventListener('keydown', onKeyDown);
          return () => window.removeEventListener('keydown', onKeyDown);
          // eslint-disable-next-line react-hooks/exhaustive-deps
        }, [file, draft, dirty, saveBusy]);

        const entries = listing ? asList(listing.entries) : [];
        const needle = filter.trim().toLowerCase();
        const shown = needle ? entries.filter((entry) => String(entry.name || '').toLowerCase().includes(needle)) : entries;
        const dirCount = entries.filter((entry) => entry.kind === 'directory').length;
        const fileCount = entries.filter((entry) => entry.kind === 'file').length;
        const crumbs = [{ label: state.workspace.name || T('工作区', 'Workspace'), path: '' }];
        let accumulated = '';
        for (const segment of (dirPath ? dirPath.split('/').filter(Boolean) : [])) {
          accumulated = accumulated ? `${accumulated}/${segment}` : segment;
          crumbs.push({ label: segment, path: accumulated });
        }
        const parentDir = dirPath.includes('/') ? dirPath.split('/').slice(0, -1).join('/') : '';
        const git = state.git || {};
        const gitCount = asList(git.changes).length;
        const lineCount = file && !file.binary ? draft.split('\n').length : 0;

        return h('div', { className: 'awb-stack awb-tab-panel' },
          h(PanelHead, {
            eyebrow: T('03 · WORKBENCH', '03 · WORKBENCH'),
            title: T('在边界之内，直接改这份工作区', 'Edit this workspace — inside its boundary.'),
            text: T('左侧文件树，右侧文本编辑器。路径被限制在当前会话的工作区里，软链接不跟随；保存前你始终看得见差异。',
              'File tree on the left, editor on the right. Paths stay inside this session’s workspace, symlinks are refused, and every change is visible before saving.'),
            right: h('span', { className: 'awb-git-chip', title: git.isRepo ? (git.head || '') : (git.reason || '') },
              h(Icon, { name: 'audit', size: 13 }),
              git.isRepo
                ? `${git.branch || 'HEAD'}${gitCount ? ` · ${gitCount} ${T('处变更', 'changes')}` : ''}`
                : T('非 Git 工作区', 'No git repo')),
          }),
          h('div', { className: 'awb-workbench-grid' },
            h('aside', { className: 'awb-card awb-files-card' },
              h('div', { className: 'awb-card-head' },
                h('div', null,
                  h('div', { className: 'awb-card-kicker' }, T('WORKSPACE FILES', 'WORKSPACE FILES')),
                  h('h3', { className: 'awb-card-title' }, T('文件树', 'File tree'))),
                h('button', {
                  type: 'button', className: 'awb-iconbtn', title: T('刷新目录', 'Reload directory'),
                  onClick: () => loadDirectory(dirPath), disabled: listBusy,
                }, listBusy ? h(Spinner, { size: 14 }) : h(Icon, { name: 'refresh', size: 15 }))),
              h('div', { className: 'awb-workbench-search' },
                h(Icon, { name: 'search', size: 16 }),
                h('input', {
                  type: 'search', className: 'awb-input awb-filter-input', value: filter,
                  placeholder: T('筛选当前目录…', 'Filter this folder…'),
                  onChange: (event) => setFilter(event.target.value), 'aria-label': T('筛选当前目录', 'Filter this folder'),
                })),
              h('div', { className: 'awb-crumb-row' },
                h('button', {
                  type: 'button', className: 'awb-iconbtn awb-upbtn', title: T('上一级', 'Parent folder'),
                  disabled: !dirPath || listBusy, onClick: () => loadDirectory(parentDir),
                }, h(Icon, { name: 'chevronLeft', size: 15 })),
                h('div', { className: 'awb-crumbs' }, crumbs.map((crumb, index) => h(React.Fragment, { key: `${crumb.path}-${index}` },
                  index > 0 ? h('span', { className: 'awb-crumb-sep' }, '/') : null,
                  h('button', {
                    type: 'button', className: 'awb-crumb', disabled: index === crumbs.length - 1, onClick: () => loadDirectory(crumb.path),
                  }, crumb.label))))),
              h('div', { className: 'awb-dir-meta' },
                `${dirCount} ${T('个目录', 'folders')} · ${fileCount} ${T('个文件', 'files')}`,
                listBusy && listing ? h('span', { className: 'awb-dir-loading' }, h(Spinner, { size: 12 })) : null),
              h('div', { className: 'awb-file-list' },
                listError
                  ? h(Notice, { kind: 'error' }, listError, h('button', { type: 'button', className: 'awb-textbtn', onClick: () => loadDirectory(dirPath) }, T('重试', 'Retry')))
                  : !listing && listBusy
                    ? h('div', { className: 'awb-skeleton-block' }, h(Spinner, { size: 18 }), h('span', null, T('正在读取目录…', 'Reading folder…')))
                    : shown.length === 0
                      ? h('div', { className: 'awb-file-empty' }, T('这个目录里没有匹配的文件。', 'No matching files in this folder.'))
                      : shown.map((entry) => {
                        const isDir = entry.kind === 'directory';
                        const isFile = entry.kind === 'file';
                        const active = isFile && file && file.path === entry.path;
                        return h('button', {
                          type: 'button', key: entry.path,
                          className: `awb-entry ${isDir ? 'is-dir' : ''} ${active ? 'is-active' : ''}`,
                          disabled: !isDir && !isFile,
                          title: entry.kind === 'symlink' ? T('软链接不跟随', 'Symlinks are not followed') : entry.path,
                          onClick: () => { if (isDir) { void loadDirectory(entry.path); } else if (isFile) { void openFile(entry.path); } },
                        },
                        h(Icon, { name: entry.kind === 'symlink' ? 'lock' : isDir ? 'folder' : 'file', size: 16 }),
                        h('span', { className: 'awb-entry-name' }, entry.name),
                        isDir ? null : h('span', { className: 'awb-entry-size' }, entry.kind === 'symlink' ? 'link' : fmtBytes(entry.size)));
                      })),
              h('div', { className: 'awb-card-footnote' },
                h(Icon, { name: 'lock', size: 13 }),
                h('span', null, T('仅当前会话的 cwd；文件写入上限 2 MB。', 'This session’s cwd only; writes are capped at 2 MB.')))),
            h('section', { className: 'awb-card awb-editor-card' },
              file
                ? h(React.Fragment, null,
                  h('div', { className: 'awb-editor-head' },
                    h('div', { className: 'awb-editor-title-row' },
                      h('div', { className: 'awb-editor-icon' }, fileBusy ? h(Spinner, { size: 15 }) : h(Icon, { name: 'file', size: 16 })),
                      h('div', { className: 'awb-editor-title-main' },
                        h('div', { className: 'awb-editor-path awb-mono', title: file.path }, file.path),
                        h('div', { className: 'awb-editor-meta' },
                          `${fmtBytes(file.size)}${file.ext ? ` · ${file.ext.replace(/^\./, '')}` : ''}${file.truncated ? ` · ${T('只读了前段', 'partially loaded')}` : ''}`)),
                      dirty ? h('span', { className: 'awb-dirty-pill' }, T('未保存', 'Unsaved'))
                        : savedAt ? h('span', { className: 'awb-saved-pill' }, h(Icon, { name: 'checkCircle', size: 12 }), T('已保存', 'Saved')) : null),
                    h('div', { className: 'awb-editor-actions' },
                      h('button', {
                        type: 'button', className: 'awb-btn awb-btn-small', disabled: fileBusy || saveBusy,
                        title: T('从磁盘重新读取', 'Reload from disk'),
                        onClick: () => {
                          if (dirty && typeof window !== 'undefined' && typeof window.confirm === 'function'
                            && !window.confirm(T('重新读取会丢弃未保存的修改，继续吗？', 'Reloading will discard unsaved changes. Continue?'))) return;
                          void openFile(file.path, true);
                        },
                      }, fileBusy ? h(Spinner, { size: 12 }) : h(Icon, { name: 'refresh', size: 13 }), T('重载', 'Reload')),
                      h('button', {
                        type: 'button', className: 'awb-btn awb-btn-small', disabled: !dirty || saveBusy || file.truncated || file.binary,
                        onClick: () => { setDraft(file.content || ''); setSavedAt(''); setFileError(''); },
                      }, h(Icon, { name: 'undo', size: 13 }), T('撤销', 'Revert')),
                      h('button', {
                        type: 'button', className: 'awb-btn awb-btn-small awb-btn-primary', disabled: !dirty || saveBusy || file.truncated || file.binary,
                        onClick: () => { void saveFile(); },
                      }, saveBusy ? h(Spinner, { size: 12 }) : h(Icon, { name: 'save', size: 13 }),
                      saveBusy ? T('保存中…', 'Saving…') : T('保存', 'Save')))),
                  file.binary
                    ? h(EmptyState, { icon: 'lock', title: T('这是二进制文件', 'This is a binary file'),
                      text: T('当前只读接口拒绝以文本打开二进制内容，避免损坏。请回到 DSH 文件工具处理它。',
                        'The read-only bridge refuses to treat binary data as text, so it cannot be damaged here. Use DSH file tools for this one.') })
                    : h(React.Fragment, null,
                      file.truncated
                        ? h(Notice, { kind: 'info' }, T('文件超过 512 KB，只载入了前段。为了避免截断保存，本次编辑器为只读。',
                          'This file is larger than 512 KB and only its beginning was loaded. The editor is read-only here to prevent a truncated save.'))
                        : null,
                      h('textarea', {
                        className: 'awb-editor', value: draft, spellCheck: false, wrap: 'off',
                        'aria-label': T('文本编辑器', 'Text editor'), readOnly: file.truncated,
                        onChange: (event) => { setDraft(event.target.value); setSavedAt(''); },
                        placeholder: T('这个文件是空的。开始写点什么…', 'This file is empty. Start writing…'),
                      }),
                      h('div', { className: 'awb-editor-foot' },
                        h('span', null, `${fmtNumber(lineCount)} ${T('行', 'lines')} · ${fmtNumber(draft.length)} ${T('字符', 'chars')}`),
                        h('span', null, savedAt
                          ? `${T('保存于', 'Saved')} ${new Date(savedAt).toLocaleTimeString('en-GB')}`
                          : dirty ? T('⌘/Ctrl + S 保存', '⌘/Ctrl + S to save') : T('尚未修改', 'No changes')))),
                  fileError ? h(Notice, { kind: 'error', onClose: () => setFileError('') }, fileError) : null)
                : h('div', { className: 'awb-editor-empty' },
                  fileBusy ? h('div', { className: 'awb-skeleton-block' }, h(Spinner, { size: 20 }), h('span', null, T('正在读取文件…', 'Opening file…')))
                    : h(EmptyState, { icon: 'file', title: T('从左侧选一个文本文件', 'Pick a text file on the left'),
                      text: T('支持 .md、.json、.csv、.py、.txt、.yml、.html 和其他纯文本文件。读取与保存都经过当前会话的工作区边界校验。',
                        'Supports .md, .json, .csv, .py, .txt, .yml, .html and other plain text. Reads and saves both pass through the current session’s workspace boundary.') }),
                  fileError ? h(Notice, { kind: 'error', onClose: () => setFileError('') }, fileError) : null))));
      }

      function MarketPanel({ sessionId, lang, state }) {
        const T = (zh, en) => (lang === 'zh' ? zh : en);
        const [query, setQuery] = useState('');
        const [result, setResult] = useState(null);
        const [busy, setBusy] = useState(false);
        const [error, setError] = useState('');
        const requestSeq = useRef(0);
        const quickTerms = ['context', 'memory', 'sidebar', 'search', 'reconcile'];
        const upstream = state.upstream || {};
        const upstreamRows = [
          ['dshmarket', 'DSH Market'], ['dsh-better-sidebar', 'Better Sidebar'],
          ['dsh-context', 'DSH Context'], ['billion-context', 'Billion Context'],
        ].filter(([key]) => upstream[key]);
        const links = state.links || {};

        async function runSearch(value) {
          const seq = ++requestSeq.current;
          setBusy(true);
          setError('');
          try {
            const data = await apiJson('market/search', {
              method: 'POST', body: { sessionId, query: String(value || '').trim(), limit: 24 },
            });
            if (seq !== requestSeq.current) return;
            setResult(data);
          } catch (err) {
            if (seq !== requestSeq.current) return;
            setError(err.message || String(err));
          } finally {
            if (seq === requestSeq.current) setBusy(false);
          }
        }

        useEffect(() => {
          void runSearch('');
          // eslint-disable-next-line react-hooks/exhaustive-deps
        }, [sessionId]);

        const results = asList(result && result.results);
        const activeDescription = (entry) => {
          const description = entry.description || {};
          return (lang === 'zh' ? description.zh : description.en) || description.en || description.zh || '';
        };

        return h('div', { className: 'awb-stack awb-tab-panel' },
          h(PanelHead, {
            eyebrow: T('04 · MARKET', '04 · MARKET'),
            title: T('逛一逛公开插件市集，装与卸仍归 DSH Market', 'Browse the public catalogue. Install and update stay in DSH Market.'),
            text: T('这是只读的社区索引搜索：找到好用的插件，复制它的名字，再从 DSH Market 或社区索引页面继续。我们不改你的 profile，不抢包管理器。',
              'A read-only search over the public community index: find a useful plugin, note its name, then continue in DSH Market or the community listing. We never edit your profile or fight the package manager.'),
            right: h(LinkButton, { href: links.market }, T('打开 DSH Market', 'Open DSH Market')),
          }),
          h('section', { className: 'awb-market-search-card' },
            h('form', {
              className: 'awb-search-row', onSubmit: (event) => { event.preventDefault(); void runSearch(query); },
            },
            h('div', { className: 'awb-search-box' },
              h(Icon, { name: 'search', size: 18 }),
              h('input', {
                type: 'search', className: 'awb-input awb-search-input', value: query,
                placeholder: T('搜索插件，例如 context、memory、sidebar…', 'Search plugins, e.g. context, memory, sidebar…'),
                'aria-label': T('搜索公开插件索引', 'Search the public plugin index'),
                onChange: (event) => setQuery(event.target.value),
              })),
            h('button', { type: 'submit', className: 'awb-btn awb-btn-primary', disabled: busy },
              busy ? h(Spinner, { size: 14 }) : h(Icon, { name: 'search', size: 15 }),
              h('span', null, busy ? T('搜索中…', 'Searching…') : T('搜索', 'Search')))),
            h('div', { className: 'awb-quick-row' },
              h('span', { className: 'awb-small-note' }, T('试试：', 'Try:')),
              quickTerms.map((term) => h('button', {
                key: term, type: 'button', className: 'awb-chip', disabled: busy,
                onClick: () => { setQuery(term); void runSearch(term); },
              }, term)),
              result ? h('span', { className: 'awb-market-elapsed' },
                `${T('匹配', 'Matched')} ${fmtNumber(result.total)} · ${T('用时', 'in')} ${fmtNumber(result.elapsedMs)} ms`) : null)),
          error ? h(Notice, { kind: 'error', onClose: () => setError('') }, error, h('button', {
            type: 'button', className: 'awb-textbtn', onClick: () => { void runSearch(query); },
          }, T('重试', 'Retry'))) : null,
          h('div', { className: 'awb-market-layout' },
            h('section', { className: 'awb-card awb-baseline-card' },
              h('div', { className: 'awb-card-head' },
                h('div', null,
                  h('div', { className: 'awb-card-kicker' }, T('INSTALLED BASELINE', 'INSTALLED BASELINE')),
                  h('h3', { className: 'awb-card-title' }, T('已装四件套的基线', 'The four-plugin baseline'))),
                h('span', { className: 'awb-mini-chip' }, 'DSH 0.3.0-rc.5')),
              upstreamRows.length
                ? h('div', { className: 'awb-baseline-list' }, upstreamRows.map(([key, title]) => h('div', { className: 'awb-baseline-row', key },
                  h('span', { className: 'awb-baseline-name' }, title),
                  h('code', { className: 'awb-baseline-version' }, upstream[key]))))
                : h('div', { className: 'awb-small-note' }, T('没有读到已安装基线。', 'No installed baseline found.')),
              h('p', { className: 'awb-small-note' },
                T('AllWays 把四个上游构建块融合成五个原生能力；没有改写这四个包，也没有声称与它们存在隶属关系。',
                  'AllWays recomposes four upstream building blocks into five native capabilities without rewriting those packages or claiming affiliation with them.')),
              h('div', { className: 'awb-baseline-links' },
                h(LinkButton, { href: links.awesome }, 'Awesome DSH Plugins'),
                h(LinkButton, { href: links.awesomeRepo }, T('社区索引仓库', 'Community index repo')),
                h(LinkButton, { href: links.catalog }, T('公共目录 JSON', 'Public catalogue JSON')))),
            h('div', { className: 'awb-market-feed' },
              busy && !result
                ? h('div', { className: 'awb-card awb-market-loading' },
                  h(Spinner, { size: 22 }),
                  h('strong', null, T('正在取公共插件目录…', 'Fetching the public plugin catalogue…')),
                  h('p', { className: 'awb-small-note' }, T('公共索引约 8 MB。第一次可能用 10–25 秒；本机进程随后缓存十分钟。',
                    'The public index is about 8 MB. The first request can take 10–25 seconds; this host caches it for ten minutes.')))
                : !result
                  ? h('div', { className: 'awb-card awb-market-loading' }, h(EmptyState, { icon: 'store', title: T('准备搜索插件', 'Ready to search'), text: T('输入关键词开始。', 'Type a keyword to start.') }))
                  : results.length === 0
                    ? h('div', { className: 'awb-card' }, h(EmptyState, { icon: 'search', title: T('没有找到插件', 'No plugins matched'),
                      text: T('换一个更短的关键词，或者留着搜索框为空看看下载量最高的插件。', 'Try a shorter keyword, or search empty to see the most downloaded plugins.') }))
                    : h('div', { className: 'awb-market-grid' }, results.map((entry) => {
                      const desc = activeDescription(entry);
                      const letter = String(entry.title || entry.name || '?').trim().charAt(0).toUpperCase() || '?';
                      return h('article', { className: 'awb-market-card', key: entry.name },
                        h('div', { className: 'awb-market-top' },
                          h('div', { className: 'awb-market-icon', 'aria-hidden': 'true' }, letter),
                          h('div', { className: 'awb-market-titles' },
                            h('h4', { className: 'awb-market-title' }, entry.title || entry.name),
                            h('code', { className: 'awb-market-name' }, entry.name)),
                          h('span', { className: 'awb-mini-chip' }, entry.category || 'plugin')),
                        h('p', { className: 'awb-market-desc' }, shortText(desc, 230) || T('（没有简介）', '(no description)')),
                        asList(entry.keywords).length
                          ? h('div', { className: 'awb-keyword-list' }, asList(entry.keywords).map((keyword) => h('span', { className: 'awb-keyword', key: keyword }, keyword)))
                          : null,
                        h('div', { className: 'awb-market-meta' },
                          entry.version ? h('span', null, `v${entry.version}`) : null,
                          h('span', null, `★ ${fmtNumber(entry.stars)}`),
                          h('span', null, `↓ ${fmtNumber(entry.downloads)} / 30d`)),
                        h('div', { className: 'awb-market-links' },
                          h(LinkButton, { href: entry.homepage }, T('主页', 'Home')),
                          h(LinkButton, { href: entry.repository }, T('仓库', 'Repository'))));
                    }))),
            h('section', { className: 'awb-card awb-market-note' },
              h('div', { className: 'awb-calm-head' }, h(Icon, { name: 'info', size: 16 }), T('只读索引，不代你安装', 'Read-only index. It never installs for you.')),
              h('p', null, T('这里的数据来自 dsh-plugin-catalog 公共索引；它只帮助发现。真正安装、升级、卸载和隔离回退，请回到 DSH Market。',
                'This data comes from the public dsh-plugin-catalog index and is for discovery only. For install, update, remove and safe rollback, use DSH Market.'))),
          ));
      }

      // ---------- data + cyber-security review (v6) ----------
      function SecurityPanel({ sessionId, lang, state, refreshState }) {
        const T = (zh, en) => (lang === 'zh' ? zh : en);
        const L = (value) => (value && typeof value === 'object'
          ? (lang === 'zh' ? value.zh : value.en) || value.en || value.zh || ''
          : String(value ?? ''));
        const [review, setReview] = useState(null);
        const [busy, setBusy] = useState(false);
        const [exporting, setExporting] = useState(false);
        const [error, setError] = useState('');
        const [notice, setNotice] = useState(null);
        const [ranAt, setRanAt] = useState(null);

        useEffect(() => {
          setReview(null); setError(''); setNotice(null); setRanAt(null);
        }, [lang]);

        async function runReview() {
          if (busy) return;
          setBusy(true);
          setError('');
          setNotice(null);
          try {
            const data = await apiJson('security/review', { method: 'POST', body: { sessionId, locale: lang } });
            if (!data || !data.review) throw new Error(T('安全体检没有返回结果。', 'The security review returned no result.'));
            setReview(data.review);
            setRanAt(Date.now());
          } catch (err) {
            setError(err.message || String(err));
          } finally {
            setBusy(false);
          }
        }

        async function exportReport() {
          if (exporting || busy) return;
          setExporting(true);
          setError('');
          setNotice(null);
          try {
            const data = await apiJson('security/export', { method: 'POST', body: { sessionId, locale: lang } });
            if (!data || !data.review || !data.report) throw new Error(T('报告没有生成。', 'The report was not generated.'));
            setReview(data.review);
            setRanAt(Date.now());
            setNotice({
              kind: 'success',
              text: T(`报告已写入当前工作区：${data.report.filename}（${fmtBytes(data.report.size)}）`,
                `Report written to this workspace: ${data.report.filename} (${fmtBytes(data.report.size)})`),
            });
            if (typeof refreshState === 'function') void refreshState(true);
          } catch (err) {
            setError(err.message || String(err));
          } finally {
            setExporting(false);
          }
        }

        const stats = review ? (review.stats || {}) : { pass: 0, warn: 0, fail: 0 };
        const controls = review ? asList(review.controls) : [];
        const findings = review ? asList(review.findings) : [];
        const advice = review ? asList(review.advice).slice().sort((a, b) => {
          const rank = { P0: 0, P1: 1, P2: 2 };
          return (rank[a.priority] ?? 9) - (rank[b.priority] ?? 9);
        }) : [];
        const domains = {};
        if (review) asList(review.domains).forEach((entry) => { domains[entry.id] = L(entry.label); });
        const dataset = review && review.dataset ? review.dataset : {};
        const scan = dataset.scan || {};
        const six = dataset.summary || { available: false };
        const auditInfo = dataset.audit || { exists: false, verified: false };
        const contextInfo = dataset.context || {};
        const gradeKey = review ? String(review.grade || 'attention') : 'attention';
        const gradeLabels = {
          strong: T('强韧', 'Strong'), good: T('良好', 'Good'), fair: T('需加固', 'Fair'), attention: T('需立即处理', 'Attention'),
        };

        return h('div', { className: 'awb-stack awb-tab-panel' },
          h(PanelHead, {
            eyebrow: T('05 · SECURITY', '05 · SECURITY'),
            title: T('数据有质量，安全有证据', 'Data quality meets evidence-backed security'),
            text: T('16 条可执行的网络与数据韧性建议 × 13 项控制覆盖 × 脱敏的凭据/个人信息发现。离线计算、不发送工作区，不把控制映射说成认证。',
              'Sixteen actionable network-security and data-resilience recommendations × 13 weighted control checks × masked credential and personal-data findings. Offline, no upload, and never a certification.'),
            right: review ? h('div', { className: 'awb-sec-actions' },
              h('button', {
                type: 'button', className: 'awb-btn awb-btn-small', disabled: busy || exporting,
                onClick: () => { void runReview(); },
              }, busy ? h(Spinner, { size: 13 }) : h(Icon, { name: 'refresh', size: 14 }),
              T('重新体检', 'Run again')),
              h('button', {
                type: 'button', className: 'awb-btn awb-btn-primary awb-btn-small', disabled: busy || exporting,
                onClick: () => { void exportReport(); },
              }, exporting ? h(Spinner, { size: 13 }) : h(Icon, { name: 'save', size: 14 }),
              T('导出报告', 'Export report'))) : null,
          }),
          error ? h(Notice, { kind: 'error', onClose: () => setError('') }, error) : null,
          notice ? h(Notice, { kind: notice.kind, onClose: () => setNotice(null) }, notice.text) : null,
          !review ? h('section', { className: 'awb-card awb-sec-intro' },
            h('div', { className: 'awb-card-kicker' }, T('EVIDENCE, NOT VIBES', 'EVIDENCE, NOT VIBES')),
            h('h3', { className: 'awb-card-title' }, T('从“数据对不对”走到“守得住吗”', 'From “is the data right?” to “can it be kept safe?”')),
            h('p', { className: 'awb-sec-lead' },
              T('这项体检读取当前会话的工作区文本，把数据风险、访问边界、审计证据、网络出口与治理动作放在同一条证据链上。它不发送数据，也只显示脱敏后的命中位置。',
                'This review reads text in the current session workspace and puts data risk, access boundaries, audit evidence, network egress and governance on one evidence chain. It never sends data and only shows masked hit locations.')),
            h('div', { className: 'awb-sec-intro-grid' },
              [
                ['lock', T('凭据不外泄', 'Secrets stay hidden'),
                  T('高置信度模式命中凭据、密钥与个人信息；只给文件、行号与打码预览，不回显原值。', 'High-confidence patterns catch credentials, keys and personal data; only file, line and masked preview are shown.')],
                ['audit', T('13 项控制覆盖', '13 weighted controls'),
                  T('访问、数据、审计、网络、供应链与治理逐一取证；评分会指出失分证据与优先行动。', 'Access, data, audit, network, supply chain and governance are each evidenced; the score points to missing evidence and priority actions.')],
                ['info', T('16 条可执行建议', '16 actionable recommendations'),
                  T('从数据分类、密钥轮换、回环端口、哈希链审计到 3-2-1 备份和事件响应，全部中英双语。', 'From data classification and key rotation to loopback ports, hash-chain audit, 3-2-1 backup and incident response — all bilingual.')],
              ].map(([iconName, title, text]) => h('div', { className: 'awb-sec-intro-item', key: title },
                h('div', { className: 'awb-sec-intro-icon' }, h(Icon, { name: iconName, size: 19 })),
                h('div', { className: 'awb-sec-intro-title' }, title),
                h('p', { className: 'awb-sec-intro-text' }, text)))),
            h('div', { className: 'awb-sec-run' },
              h('button', {
                type: 'button', className: 'awb-btn awb-btn-primary', disabled: busy,
                onClick: () => { void runReview(); },
              }, busy ? h(Spinner, { size: 15 }) : h(Icon, { name: 'lock', size: 15 }),
              T(busy ? '正在体检…' : '开始安全体检', busy ? 'Reviewing…' : 'Run security review'))),
            h('p', { className: 'awb-form-note' },
              T('离线、确定性、最多 2000 个文件 / 1 MB 每文件 / 32 MB 总量。不是渗透测试、漏洞扫描、等保测评或合规认证，不构成法律意见。',
                'Offline and deterministic, capped at 2,000 files / 1 MB per file / 32 MB total. Not a penetration test, vulnerability scan, compliance assessment or legal advice.'))) : null,
          review ? h(React.Fragment, null,
            h('div', { className: 'awb-grid-2' },
              h('section', { className: 'awb-card awb-sec-score-card' },
                h('div', { className: 'awb-card-head' },
                  h('div', null,
                    h('div', { className: 'awb-card-kicker' }, T('SECURITY POSTURE', 'SECURITY POSTURE')),
                    h('h3', { className: 'awb-card-title' }, T('本次安全体检得分', 'Security posture score'))),
                  h('span', { className: 'awb-mini-chip' }, T('离线 · 只读', 'Offline · read-only'))),
                h('div', { className: 'awb-sec-score-row' },
                  h('div', { className: 'awb-sec-score' }, fmtNumber(review.score ?? 0), h('span', null, '/100')),
                  h('div', { className: 'awb-sec-score-copy' },
                    h('div', { className: `awb-sec-grade awb-sec-grade-${gradeKey}` }, gradeLabels[gradeKey] || gradeKey),
                    h('div', { className: 'awb-card-note' },
                      T('由 13 项带权重的控制自动计分；WARN 半分、FAIL 不计分。', 'Scored automatically by 13 weighted controls; WARN gets half credit, FAIL none.')))),
                h('div', { className: 'awb-verdict-strip' },
                  h(StatusPill, { status: 'PASS', lang, small: true }), h('span', null, fmtNumber(stats.pass || 0)),
                  h(StatusPill, { status: 'WARN', lang, small: true }), h('span', null, fmtNumber(stats.warn || 0)),
                  h(StatusPill, { status: 'FAIL', lang, small: true }), h('span', null, fmtNumber(stats.fail || 0)),
                  h('span', { className: 'awb-verdict-time' },
                    `${T('最近', 'At')} ${ranAt ? new Date(ranAt).toLocaleTimeString('en-GB') : '—'}`)),
                h('p', { className: 'awb-card-footnote' },
                  h(Icon, { name: 'info', size: 13 }),
                  h('span', null, L(review.disclaimer)))),
              h('section', { className: 'awb-card awb-sec-snapshot' },
                h('div', { className: 'awb-card-head' },
                  h('div', null,
                    h('div', { className: 'awb-card-kicker' }, T('EVIDENCE SNAPSHOT', 'EVIDENCE SNAPSHOT')),
                    h('h3', { className: 'awb-card-title' }, T('本次读取的证据', 'What this review read'))),
                  h('span', { className: 'awb-mini-chip' }, review.schema || '')),
                h('div', { className: 'awb-stat-grid awb-stat-grid-4' },
                  h(StatTile, { label: T('文本文件', 'Text files'), value: fmtNumber(scan.filesScanned), hint: T(`${fmtNumber(scan.filesTotal)} 个文件中`, `of ${fmtNumber(scan.filesTotal)} files`) }),
                  h(StatTile, { label: T('扫描字节', 'Bytes scanned'), value: fmtBytes(scan.bytesScanned), hint: scan.truncated ? T('已截断', 'Truncated') : T('完整上限内', 'Within cap') }),
                  h(StatTile, { label: T('脱敏命中', 'Masked findings'), value: fmtNumber(review.findingCount), hint: findings.length < review.findingCount ? T('仅展示部分', 'Part shown') : T('全部展示', 'All shown') }),
                  h(StatTile, { label: T('上下文预算', 'Context budget'), value: contextInfo.est_tokens != null ? `${fmtTokens(contextInfo.est_tokens)} / ${fmtTokens(contextInfo.budget)}` : '—', hint: contextInfo.withinBudget ? T('在预算内', 'Within budget') : T('超预算', 'Over budget') })),
                h('div', { className: 'awb-sec-snap-notes' },
                  six.available
                    ? h('span', null, `${T('六相符', 'Six-way')} ${six.pass} ${T('通过', 'pass')} · ${six.warn} ${T('关注', 'warn')} · ${six.fail} ${T('未通过', 'fail')}`)
                    : h('span', null, T('尚无六相符汇总（DQ-01 会记为 WARN）', 'No six-way summary yet (DQ-01 will be WARN)')),
                  h('span', null, auditInfo.exists
                    ? (auditInfo.verified ? T('哈希链审计：校验通过', 'Hash-chain audit: verified') : T('哈希链审计：校验失败', 'Hash-chain audit: failed'))
                    : T('尚未启用哈希链审计', 'Hash-chain audit not enabled yet')),
                  h('span', null, dataset.baselineExists ? T('已有基线快照', 'Baseline present') : T('尚无基线快照', 'No baseline yet')))),
            ),
            h('section', { className: 'awb-card' },
              h('div', { className: 'awb-card-head' },
                h('div', null,
                  h('div', { className: 'awb-card-kicker' }, T('CONTROL COVERAGE · 13 CHECKS', 'CONTROL COVERAGE · 13 CHECKS')),
                  h('h3', { className: 'awb-card-title' }, T('每一项都有证据', 'Every check carries evidence'))),
                h('div', { className: 'awb-sec-domain-chips' },
                  asList(review.domains).map((entry) => h('span', { className: 'awb-mini-chip', key: entry.id }, L(entry.label))))),
              h('div', { className: 'awb-sec-controls' },
                controls.map((item) => h('article', { key: item.id, className: `awb-sec-control awb-sec-control-${item.status}` },
                  h('div', { className: 'awb-sec-control-top' },
                    h('div', { className: 'awb-sec-control-tags' },
                      h('span', { className: 'awb-mono' }, item.id),
                      h('span', { className: 'awb-mini-chip' }, domains[item.domain] || item.domain),
                      h('span', { className: 'awb-card-note' }, T(`权重 ${item.weight}`, `weight ${item.weight}`))),
                    h(StatusPill, { status: item.status, lang, small: true })),
                  h('div', { className: 'awb-sec-control-title' }, L(item.title)),
                  h('p', { className: 'awb-sec-control-evidence' }, L(item.evidence)),
                  h('p', { className: 'awb-sec-control-action' },
                    h('strong', null, T('行动：', 'Action: ')), L(item.action)))))),
            h('section', { className: 'awb-card' },
              h('div', { className: 'awb-card-head' },
                h('div', null,
                  h('div', { className: 'awb-card-kicker' }, T('MASKED FINDINGS', 'MASKED FINDINGS')),
                  h('h3', { className: 'awb-card-title' }, T('只给位置与打码预览', 'Locations and masked previews only'))),
                h('span', { className: 'awb-mini-chip' }, `${fmtNumber(review.findingCount)} ${T('处命中', 'hits')}`)),
              findings.length
                ? h('div', { className: 'awb-sec-findings' },
                  findings.map((finding) => h('div', { className: 'awb-sec-finding', key: `${finding.rule}-${finding.path}-${finding.line}` },
                    h('span', { className: `awb-sec-sev awb-sec-sev-${finding.severity}` }, finding.severity.toUpperCase()),
                    h('div', { className: 'awb-sec-finding-main' },
                      h('div', { className: 'awb-sec-finding-title' }, L(finding.label)),
                      h('code', { className: 'awb-sec-finding-path' }, `${finding.path}${finding.line != null ? `:${finding.line}` : ''}`),
                      h('span', { className: 'awb-sec-finding-preview awb-mono' }, finding.preview || '••••')))))
                : h('div', { className: 'awb-sec-clean' },
                  h(Icon, { name: 'checkCircle', size: 20 }),
                  h('div', null,
                    h('div', { className: 'awb-sec-control-title' }, T('没有命中高置信度凭据或个人数据模式', 'No high-confidence credential or personal-data pattern hits')),
                    h('p', { className: 'awb-sec-control-evidence' },
                      T('这只说明本次扫描范围内没有模式命中，不等于文件绝对不含敏感信息；姓名、地址、自由文本仍需人工复核。',
                        'This means no pattern hits in the scanned scope — not proof that files contain no sensitive data. Names, addresses and free text still need human review.')))),
              review.dataset && review.dataset.scan && review.dataset.scan.truncated
                ? h('p', { className: 'awb-form-hint' }, T('扫描达到文件数、大小或总量上限，结果已截断；请检查扫描范围或缩小工作区。', 'The scan reached a file, size or total cap and was truncated; narrow the workspace or inspect the limits.'))
                : null),
            h('section', { className: 'awb-card' },
              h('div', { className: 'awb-card-head' },
                h('div', null,
                  h('div', { className: 'awb-card-kicker' }, T('NETWORK + DATA RESILIENCE', 'NETWORK + DATA RESILIENCE')),
                  h('h3', { className: 'awb-card-title' }, T('16 条可执行建议', '16 actionable recommendations'))),
                h('span', { className: 'awb-card-note' }, T('按优先级排序，可逐条展开', 'Priority-sorted; expand for steps'))),
              h('div', { className: 'awb-sec-advice-list' },
                advice.map((item, index) => h('details', { key: item.id, className: 'awb-advice', open: index < 3 ? true : undefined },
                  h('summary', { className: 'awb-advice-summary' },
                    h('span', { className: `awb-sec-prio awb-sec-prio-${String(item.priority || 'P2').toLowerCase()}` }, item.priority || 'P2'),
                    h('span', { className: 'awb-advice-title' }, item.title),
                    h('span', { className: 'awb-advice-id awb-mono' }, item.id)),
                  h('div', { className: 'awb-advice-body' },
                    h('p', null, item.body),
                    h('p', { className: 'awb-advice-how' }, h('strong', null, T('落实：', 'How: ')), item.how)))))),
            h('section', { className: 'awb-card awb-sec-references' },
              h('div', { className: 'awb-card-head' },
                h('div', null,
                  h('div', { className: 'awb-card-kicker' }, T('REFERENCE MAP · NOT A CERTIFICATION', 'REFERENCE MAP · NOT A CERTIFICATION')),
                  h('h3', { className: 'awb-card-title' }, T('合规与控制框架参考', 'Compliance and control-framework references')))),
              h('ul', { className: 'awb-sec-list' }, asList(review.compliance).map((line, index) => h('li', { key: index }, L(line)))),
              h('div', { className: 'awb-sec-limits' },
                h('div', { className: 'awb-calm-head' }, h(Icon, { name: 'info', size: 16 }), T('边界与限制', 'Scope and limitations')),
                h('ul', { className: 'awb-sec-list' }, asList(review.limitations).map((line, index) => h('li', { key: index }, L(line)))),
                h('p', { className: 'awb-small-note' }, T('安全建议与合规映射仅供参考，不构成法律意见或合规认证。', 'Security advice and compliance mapping are informational only, not legal advice or a certification.')))),
          ) : null);
      }

      // ---------- root board: session binding, hero, tabs ----------
      function Board({ sessionId, locale }) {
        const detectLang = useCallback(() => {
          try {
            if (locale && typeof locale.getSnapshot === 'function') {
              const snapshot = locale.getSnapshot();
              if (snapshot && snapshot.active) {
                return String(snapshot.active).toLowerCase().startsWith('zh') ? 'zh' : 'en';
              }
            }
          } catch { /* fall through */ }
          try {
            if (typeof navigator !== 'undefined' && navigator.language && navigator.language.toLowerCase().startsWith('zh')) return 'zh';
          } catch { /* ignore */ }
          return 'en';
        }, [locale]);
        const [localeLang, setLocaleLang] = useState(detectLang);
        const [manualLang, setManualLang] = useState(null);
        const [tab, setTab] = useState('reconcile');
        const [state, setState] = useState(null);
        const [stateLoading, setStateLoading] = useState(true);
        const [stateError, setStateError] = useState('');
        const [stateAt, setStateAt] = useState(null);
        const [composition, setComposition] = useState(null);
        const [compLoading, setCompLoading] = useState(true);
        const [compError, setCompError] = useState('');
        const [refreshing, setRefreshing] = useState(false);
        const lang = manualLang || localeLang;
        const T = (zh, en) => (lang === 'zh' ? zh : en);

        useEffect(() => {
          if (!locale || typeof locale.subscribe !== 'function') return undefined;
          let off;
          try {
            off = locale.subscribe(() => { setLocaleLang(detectLang()); setManualLang(null); });
          } catch { return undefined; }
          return typeof off === 'function' ? off : undefined;
        }, [locale, detectLang]);

        const loadState = useCallback(async (quiet = false) => {
          if (!sessionId) {
            setStateError('缺少当前会话 ID。 / Missing active session id.');
            setStateLoading(false);
            return;
          }
          if (!quiet) setStateLoading(true);
          try {
            const data = await apiJson(`state?sessionId=${encodeURIComponent(sessionId)}`);
            setState(data);
            setStateError('');
            setStateAt(Date.now());
          } catch (err) {
            setStateError(err.message || String(err));
          } finally {
            setStateLoading(false);
          }
        }, [sessionId]);

        const loadComposition = useCallback(async (quiet = false) => {
          if (!sessionId) { setCompLoading(false); return; }
          if (!quiet) setCompLoading(true);
          try {
            const data = await apiJson(`context/composition?sessionId=${encodeURIComponent(sessionId)}`);
            setComposition(data);
            setCompError('');
          } catch (err) {
            setCompError(err.message || String(err));
          } finally {
            setCompLoading(false);
          }
        }, [sessionId]);

        useEffect(() => {
          setState(null);
          setComposition(null);
          setStateError('');
          setCompError('');
          setStateLoading(true);
          setCompLoading(true);
          void loadState();
          void loadComposition();
        }, [loadState, loadComposition]);

        async function refreshAll() {
          if (refreshing) return;
          setRefreshing(true);
          try {
            await Promise.all([loadState(true), loadComposition(true)]);
          } finally {
            setRefreshing(false);
          }
        }

        if (!state) {
          return h('div', { className: 'awb-root' },
            h('div', { className: 'awb-shell' },
              h('section', { className: 'awb-boot' },
                h(BrandMark, { size: 58 }),
                h('h1', { className: 'awb-boot-title' }, 'AllWays Reconcile Board'),
                stateError
                  ? h(React.Fragment, null,
                    h('p', { className: 'awb-boot-text' }, stateError),
                    h('button', {
                      type: 'button', className: 'awb-btn awb-btn-primary',
                      onClick: () => { void loadState(); void loadComposition(); },
                    }, h(Icon, { name: 'refresh', size: 14 }), T('重试连接', 'Try again')))
                  : h(React.Fragment, null,
                    h('p', { className: 'awb-boot-text' }, T('正在绑定当前会话与工作区…', 'Binding this conversation and its workspace…')),
                    h('div', { className: 'awb-boot-bar' }, h('i'))))));
        }

        const summary = state.summary || null;
        const totalChecks = summary ? Number(summary.pass || 0) + Number(summary.warn || 0) + Number(summary.fail || 0) : 0;
        const comp = composition && composition.composition ? composition.composition : null;
        const dsh = state.dshContext || {};
        const pressure = dsh.pressure || {};
        const pressurePct = pressure.pressureTokens != null && pressure.contextWindow
          ? Math.max(0, Math.min(100, Math.round(Number(pressure.pressureTokens) * 100 / Number(pressure.contextWindow)))) : null;
        const fileCount = comp ? comp.total.files : summary ? summary.file_total : null;
        const failCount = summary ? Number(summary.fail || 0) : 0;
        const version = state.product && state.product.version ? state.product.version : '6.0.0';

        const tabs = [
          {
            key: 'reconcile', num: '01', icon: 'shield', zh: '六相符核验', en: 'Reconcile',
            hint: T('四本账 · 六个维度 · 证据链', 'Four ledgers · six dimensions · evidence chain'),
            badge: failCount > 0 ? String(failCount) : '',
          },
          {
            key: 'context', num: '02', icon: 'layers', zh: '上下文账本', en: 'Context',
            hint: T('Token 压力 · 构成 · 分层摘要', 'Token pressure · composition · ledger'),
            badge: pressurePct != null ? `${pressurePct}%` : '',
          },
          {
            key: 'workbench', num: '03', icon: 'folder', zh: '侧栏工作台', en: 'Workbench',
            hint: T('文件树 · 编辑器 · Git', 'Files · editor · git'),
            badge: '',
          },
          {
            key: 'market', num: '04', icon: 'store', zh: '公共市集', en: 'Market',
            hint: T('公开索引 · 只读搜索', 'Public index · read-only search'),
            badge: '',
          },
          {
            key: 'security', num: '05', icon: 'lock', zh: '安全体检', en: 'Security',
            hint: T('数据质量 · 网络安全 · 16 条建议', 'Data quality · security · 16 actions'),
            badge: '',
          },
        ];

        const metrics = [
          {
            label: T('六相符', 'SIX-WAY'),
            value: summary ? `${Number(summary.pass || 0)} / ${totalChecks || '—'}` : '—',
            hint: summary
              ? (failCount > 0 ? T(`还有 ${failCount} 项差异待处理`, `${failCount} difference${failCount === 1 ? '' : 's'} open`) : T('当前工作区最新判定', 'Latest verdict in this workspace'))
              : T('还没有核验汇总', 'No verdict loaded yet'),
            tone: failCount > 0 ? 'danger' : summary ? 'good' : '',
          },
          {
            label: T('上下文压力', 'CONTEXT'),
            value: pressurePct == null ? '—' : `${pressurePct}%`,
            hint: pressurePct == null ? T('等待 tokenMeter 投影', 'Waiting for tokenMeter projection') : `${fmtTokens(pressure.pressureTokens)} / ${fmtTokens(pressure.contextWindow)} tokens`,
            tone: pressurePct != null && pressurePct >= 80 ? 'warn' : '',
          },
          {
            label: T('工作区材料', 'FILES'),
            value: fileCount == null ? '—' : fmtNumber(fileCount),
            hint: summary ? `${fmtNumber(summary.audio_total || 0)} ${T('条音频', 'audio')} · ${summary.size_mb ?? '—'} MB` : T('当前会话工作区', 'Current session workspace'),
            tone: '',
          },
          {
            label: T('原生组合', 'BUNDLE'),
            value: `v${version}`,
            hint: T('5 合 1 · DSH 原生视图', '5-in-1 · native DSH view'),
            tone: '',
          },
        ];

        return h('div', { className: 'awb-root' },
          h('div', { className: 'awb-shell' },
            h('header', { className: 'awb-hero' },
              h('div', { className: 'awb-hero-main' },
                h('div', { className: 'awb-brandline' },
                  h(BrandMark, { size: 54 }),
                  h('div', { className: 'awb-brandtext' },
                    h('div', { className: 'awb-hero-kicker' }, `DSH NATIVE BUNDLE · v${version}`),
                    h('h1', { className: 'awb-hero-title' }, 'AllWays Reconcile Board'),
                    h('p', { className: 'awb-hero-lead' },
                      T('所有账，都能对上。让每一个数字，都有一条可回查的证据链。',
                        'Every ledger, reconciled. Every number gets an evidence trail you can retrace.')))),
                h('div', { className: 'awb-hero-tags' },
                  h('span', { className: 'awb-hero-tag' }, T('六相符 · 四本账', 'Six-way · four ledgers')),
                  h('span', { className: 'awb-hero-tag' }, T('上下文账本', 'Context ledger')),
                  h('span', { className: 'awb-hero-tag' }, T('侧栏工作台', 'Workbench')),
                  h('span', { className: 'awb-hero-tag' }, T('公共市集', 'Public market')),
                  h('span', { className: 'awb-hero-tag' }, T('安全体检', 'Security review')),
                  h('span', { className: 'awb-hero-tag awb-hero-tag-muted' }, T('本地优先 · 离线引擎', 'Local-first · offline engine')))),
              h('div', { className: 'awb-hero-side' },
                h('div', { className: 'awb-hero-actions' },
                  stateAt ? h('span', { className: 'awb-hero-stamp' },
                    `${T('已刷新', 'Updated')} ${new Date(stateAt).toLocaleTimeString('en-GB')}`) : null,
                  h('button', {
                    type: 'button', className: 'awb-langbtn',
                    'aria-label': T('切换界面语言', 'Switch UI language'),
                    onClick: () => setManualLang(lang === 'zh' ? 'en' : 'zh'),
                  }, lang === 'zh' ? 'EN' : '中文'),
                  h('button', {
                    type: 'button', className: 'awb-btn awb-btn-small',
                    disabled: refreshing,
                    onClick: () => { void refreshAll(); },
                  }, refreshing ? h(Spinner, { size: 13 }) : h(Icon, { name: 'refresh', size: 13 }),
                  T('刷新', 'Refresh'))),
                h('div', { className: 'awb-hero-metrics' },
                  metrics.map((metric) => h('div', {
                    key: metric.label, className: `awb-hero-metric${metric.tone ? ` awb-hero-metric-${metric.tone}` : ''}`,
                  },
                  h('div', { className: 'awb-hero-metric-label' }, metric.label),
                  h('div', { className: 'awb-hero-metric-value' }, metric.value),
                  h('div', { className: 'awb-hero-metric-hint' }, metric.hint)))))),
            h('nav', { className: 'awb-tabs', role: 'tablist', 'aria-label': T('AllWays 功能视图', 'AllWays views') },
              tabs.map((item) => h('button', {
                key: item.key, id: `awb-tab-${item.key}`, type: 'button', role: 'tab',
                'aria-selected': tab === item.key, 'aria-controls': `awb-panel-${item.key}`,
                tabIndex: tab === item.key ? 0 : -1,
                className: `awb-tab${tab === item.key ? ' is-active' : ''}`,
                onClick: () => setTab(item.key), title: item.hint,
              },
              h('span', { className: 'awb-tab-icon' }, h(Icon, { name: item.icon, size: 18 })),
              h('span', { className: 'awb-tab-copy' },
                h('span', { className: 'awb-tab-num' }, item.num),
                h('span', { className: 'awb-tab-label' }, T(item.zh, item.en)),
                h('span', { className: 'awb-tab-hint' }, item.hint)),
              item.badge ? h('span', { className: 'awb-tab-badge' }, item.badge) : null))),
            stateError ? h('div', { className: 'awb-inline-notice' },
              h(Notice, { kind: 'error', onClose: () => setStateError('') }, stateError)) : null,
            h('section', {
              id: `awb-panel-${tab}`, role: 'tabpanel', 'aria-labelledby': `awb-tab-${tab}`,
              tabIndex: -1, className: 'awb-panel',
            },
            tab === 'reconcile' ? h(ReconcilePanel, {
              sessionId, lang, state, refreshState: loadState, refreshComposition: loadComposition, notify: () => {},
            }) : null,
            tab === 'context' ? h(ContextPanel, {
              sessionId, lang, state, composition, compLoading, compError, refreshComposition: loadComposition,
            }) : null,
            tab === 'workbench' ? h(WorkbenchPanel, { sessionId, lang, state }) : null,
            tab === 'market' ? h(MarketPanel, { sessionId, lang, state }) : null,
            tab === 'security' ? h(SecurityPanel, {
              sessionId, lang, state, refreshState: loadState,
            }) : null),
            h('footer', { className: 'awb-footer' },
              h('div', { className: 'awb-footer-brand' },
                h(Icon, { name: 'shield', size: 14 }),
                h('span', null, `AllWays Reconcile Board · v${version}`)),
              h('div', { className: 'awb-footer-meta' },
                T('本地优先 · 不改写上游四件套 · 所有写入限定在当前会话工作区',
                  'Local-first · the upstream four stay untouched · writes confined to this session’s cwd')))));
      }

      const CSS_TEXT = `
.awb-root {
  --awb-card-bg: var(--dsw-alias-bg-layer-1);
  --awb-soft: color-mix(in srgb, var(--dsw-alias-bg-layer-2) 72%, transparent);
  --awb-line: var(--dsw-alias-border-l1);
  --awb-line-strong: var(--dsw-alias-border-l2);
  --awb-brand: var(--dsw-alias-brand-primary);
  --awb-brand-soft: color-mix(in srgb, var(--dsw-alias-brand-primary) 9%, transparent);
  --awb-brand-line: color-mix(in srgb, var(--dsw-alias-brand-primary) 28%, var(--dsw-alias-border-l1));
  --awb-ink: var(--dsw-alias-label-primary);
  --awb-muted: var(--dsw-alias-label-secondary);
  --awb-success: var(--dsw-alias-state-success-primary);
  --awb-warn: var(--dsw-alias-state-warn-primary);
  --awb-error: var(--dsw-alias-state-error-primary);
  --awb-idle: var(--dsw-alias-state-idle-primary);
  color: var(--awb-ink);
  background:
    radial-gradient(1100px 480px at 8% -10%, color-mix(in srgb, var(--awb-brand) 11%, transparent), transparent 62%),
    radial-gradient(800px 400px at 100% 0%, color-mix(in srgb, var(--awb-idle) 8%, transparent), transparent 62%),
    var(--dsw-alias-bg-base);
  min-height: 100%;
  container-type: inline-size;
  font-family: inherit;
  font-size: 13px;
  line-height: 1.5;
  -webkit-font-smoothing: antialiased;
  text-rendering: optimizeLegibility;
}
.awb-root, .awb-root *, .awb-root *::before, .awb-root *::after { box-sizing: border-box; }
.awb-root button, .awb-root input, .awb-root select, .awb-root textarea { font-family: inherit; }
.awb-root ::selection { background: color-mix(in srgb, var(--awb-brand) 24%, transparent); }
.awb-root * { scrollbar-width: thin; scrollbar-color: color-mix(in srgb, var(--awb-muted) 26%, transparent) transparent; }
.awb-shell { max-width: 1320px; margin: 0 auto; padding: 20px 20px 30px; display: flex; flex-direction: column; gap: 16px; min-width: 0; }
.awb-panel { display: flex; flex-direction: column; gap: 16px; min-width: 0; outline: none; }
.awb-stack { display: flex; flex-direction: column; gap: 16px; min-width: 0; }
.awb-tab-panel { display: flex; flex-direction: column; gap: 16px; animation: awb-rise 0.24s ease both; }
.awb-grid-2 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; align-items: start; }
.awb-grid-2 > *, .awb-workbench-grid > *, .awb-market-layout > *, .awb-ledger-grid > * { min-width: 0; }

@keyframes awb-rise { from { opacity: 0; transform: translateY(5px); } to { opacity: 1; transform: translateY(0); } }
@keyframes awb-spin { to { transform: rotate(360deg); } }
@keyframes awb-shimmer { 0% { transform: translateX(-100%); } 100% { transform: translateX(100%); } }

/* hero */
.awb-hero {
  position: relative; overflow: hidden;
  display: flex; justify-content: space-between; align-items: stretch; gap: 24px;
  padding: 26px 28px;
  border: 1px solid var(--awb-line);
  border-radius: 22px;
  background:
    radial-gradient(700px 300px at 92% 0%, color-mix(in srgb, var(--awb-brand) 16%, transparent), transparent 70%),
    linear-gradient(135deg, color-mix(in srgb, var(--awb-brand) 9%, var(--awb-card-bg)) 0%, var(--awb-card-bg) 58%, var(--dsw-alias-bg-layer-2) 100%);
  box-shadow: 0 24px 70px color-mix(in srgb, var(--awb-brand) 8%, transparent), inset 0 1px 0 color-mix(in srgb, var(--awb-ink) 6%, transparent);
}
.awb-hero::before {
  content: ''; position: absolute; inset: 0; pointer-events: none; opacity: 0.55;
  background-image: radial-gradient(color-mix(in srgb, var(--awb-muted) 16%, transparent) 0.6px, transparent 0.6px);
  background-size: 13px 13px;
  mask-image: linear-gradient(90deg, transparent 0%, rgba(0,0,0,.65) 65%, rgba(0,0,0,.25) 100%);
}
.awb-hero > * { position: relative; z-index: 1; min-width: 0; }
.awb-hero-main { flex: 1.25; min-width: 0; }
.awb-brandline { display: flex; align-items: center; gap: 16px; }
.awb-brandmark { flex: none; border-radius: 16px; box-shadow: 0 14px 30px color-mix(in srgb, var(--awb-brand) 26%, transparent); }
.awb-brandtext { min-width: 0; }
.awb-hero-kicker { font-size: 10.5px; font-weight: 750; letter-spacing: 0.16em; color: var(--awb-brand); text-transform: uppercase; }
.awb-hero-title { margin: 5px 0 0; font-size: clamp(27px, 3.2vw, 40px); line-height: 1.05; font-weight: 760; letter-spacing: -0.035em; }
.awb-hero-lead { max-width: 660px; margin: 9px 0 0; color: var(--awb-muted); font-size: 13.5px; line-height: 1.65; }
.awb-hero-tags { display: flex; flex-wrap: wrap; gap: 7px; margin-top: 17px; }
.awb-hero-tag { display: inline-flex; align-items: center; padding: 4px 10px; border-radius: 999px; border: 1px solid var(--awb-line); background: color-mix(in srgb, var(--dsw-alias-bg-overlay) 80%, transparent); color: var(--awb-muted); font-size: 11px; font-weight: 550; }
.awb-hero-tag-muted { opacity: 0.68; }
.awb-hero-side { flex: 0 0 auto; width: min(400px, 44%); display: flex; flex-direction: column; align-items: stretch; justify-content: space-between; gap: 14px; }
.awb-hero-actions { display: flex; align-items: center; justify-content: flex-end; flex-wrap: wrap; gap: 7px; min-height: 30px; }
.awb-hero-stamp { font-size: 10.5px; color: var(--awb-muted); margin-right: 2px; font-variant-numeric: tabular-nums; }
.awb-hero-metrics { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
.awb-hero-metric { display: flex; flex-direction: column; gap: 2px; padding: 10px 12px; border: 1px solid var(--awb-line); border-radius: 13px; background: color-mix(in srgb, var(--awb-card-bg) 84%, transparent); min-width: 0; }
.awb-hero-metric-label { font-size: 9.5px; font-weight: 700; letter-spacing: 0.1em; color: var(--awb-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.awb-hero-metric-value { font-size: 22px; line-height: 1.18; font-weight: 740; letter-spacing: -0.03em; font-variant-numeric: tabular-nums; white-space: nowrap; }
.awb-hero-metric-hint { font-size: 10px; line-height: 1.4; color: var(--awb-muted); min-height: 1.4em; overflow-wrap: anywhere; }
.awb-hero-metric-good .awb-hero-metric-value { color: var(--awb-success); }
.awb-hero-metric-danger .awb-hero-metric-value { color: var(--awb-error); }
.awb-hero-metric-warn .awb-hero-metric-value { color: var(--awb-warn); }

/* tabs */
.awb-tabs { position: sticky; top: 0; z-index: 4; display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 6px; padding: 6px; border: 1px solid var(--awb-line); border-radius: 16px; background: color-mix(in srgb, var(--awb-card-bg) 82%, transparent); backdrop-filter: blur(14px); box-shadow: 0 8px 30px color-mix(in srgb, var(--awb-ink) 4%, transparent); }
.awb-tab { position: relative; display: flex; align-items: center; gap: 9px; width: 100%; min-width: 0; min-height: 60px; padding: 9px 10px; border: 1px solid transparent; border-radius: 11px; background: transparent; color: var(--awb-ink); text-align: left; cursor: pointer; transition: background 0.15s ease, border-color 0.15s ease, box-shadow 0.15s ease; }
.awb-tab:hover { background: var(--awb-soft); }
.awb-tab.is-active { background: var(--awb-card-bg); border-color: var(--awb-brand-line); box-shadow: 0 9px 24px color-mix(in srgb, var(--awb-brand) 10%, transparent), inset 0 1px 0 color-mix(in srgb, var(--awb-ink) 5%, transparent); }
.awb-tab.is-active::after { content: ''; position: absolute; left: 16px; right: 16px; bottom: 2px; height: 2px; border-radius: 3px; background: linear-gradient(90deg, transparent, var(--awb-brand), transparent); }
.awb-tab:focus-visible, .awb-btn:focus-visible, .awb-linkbtn:focus-visible, .awb-iconbtn:focus-visible, .awb-chip:focus-visible, .awb-textbtn:focus-visible, .awb-crumb:focus-visible, .awb-langbtn:focus-visible, .awb-entry:focus-visible { outline: 2px solid var(--awb-brand); outline-offset: 2px; }
.awb-tab-icon { display: grid; place-items: center; flex: none; width: 32px; height: 32px; border-radius: 10px; color: var(--awb-brand); background: var(--awb-brand-soft); }
.awb-tab.is-active .awb-tab-icon { background: var(--awb-brand); color: var(--dsw-alias-bg-base); }
.awb-tab-copy { display: flex; flex-direction: column; gap: 1px; min-width: 0; flex: 1; }
.awb-tab-num { font-size: 9px; font-weight: 700; letter-spacing: 0.1em; color: var(--awb-muted); line-height: 1.2; }
.awb-tab-label { font-size: 13px; font-weight: 650; letter-spacing: -0.01em; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.awb-tab-hint { font-size: 10px; color: var(--awb-muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.awb-tab-badge { flex: none; margin-left: auto; padding: 2px 7px; border-radius: 999px; border: 1px solid var(--awb-brand-line); background: var(--awb-brand-soft); color: var(--awb-brand); font-size: 10px; font-weight: 700; font-variant-numeric: tabular-nums; white-space: nowrap; }

/* headings and common surfaces */
.awb-panel-head { display: flex; justify-content: space-between; align-items: flex-end; gap: 16px; flex-wrap: wrap; padding: 4px 2px 0; }
.awb-panel-head-main { min-width: 0; flex: 1; }
.awb-panel-head-right { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; }
.awb-eyebrow { margin-bottom: 6px; color: var(--awb-brand); font-size: 10px; font-weight: 750; letter-spacing: 0.17em; }
.awb-panel-title { margin: 0; font-size: clamp(21px, 2.4vw, 30px); line-height: 1.18; letter-spacing: -0.03em; font-weight: 730; }
.awb-panel-text { max-width: 68em; margin: 8px 0 0; color: var(--awb-muted); font-size: 12.5px; line-height: 1.65; }
.awb-card { min-width: 0; padding: 18px 20px; border: 1px solid var(--awb-line); border-radius: 18px; background: var(--awb-card-bg); box-shadow: 0 14px 40px color-mix(in srgb, var(--awb-ink) 4%, transparent), inset 0 1px 0 color-mix(in srgb, var(--awb-ink) 5%, transparent); }
.awb-card-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; margin-bottom: 13px; }
.awb-card-head > * { min-width: 0; }
.awb-card-kicker { margin-bottom: 4px; color: var(--awb-muted); font-size: 9.5px; font-weight: 750; letter-spacing: 0.12em; }
.awb-card-title { margin: 0; font-size: 16px; line-height: 1.28; font-weight: 670; letter-spacing: -0.015em; }
.awb-card-desc { margin: 7px 0 0; max-width: 62em; color: var(--awb-muted); font-size: 12px; line-height: 1.6; }
.awb-card-note { color: var(--awb-muted); font-size: 10.5px; line-height: 1.4; }
.awb-mini-chip { display: inline-flex; align-items: center; gap: 4px; flex: none; padding: 3px 8px; border: 1px solid var(--awb-line); border-radius: 999px; background: var(--awb-soft); color: var(--awb-muted); font-size: 10px; font-weight: 600; white-space: nowrap; }
.awb-small-note { margin: 0; color: var(--awb-muted); font-size: 10.5px; line-height: 1.55; }
.awb-mono { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", monospace; font-size: 10.5px; overflow-wrap: anywhere; }
.awb-warn-text { color: var(--awb-warn); }
.awb-card-footnote { display: flex; align-items: flex-start; gap: 6px; margin-top: 12px; color: var(--awb-muted); font-size: 10px; line-height: 1.5; }
.awb-card-footnote .awb-icon { flex: none; margin-top: 1px; }
.awb-calm-card { background: color-mix(in srgb, var(--awb-soft) 64%, var(--awb-card-bg)); }
.awb-calm-head { display: flex; align-items: center; gap: 6px; margin-bottom: 5px; color: var(--awb-ink); font-size: 12px; font-weight: 650; }
.awb-calm-head .awb-icon { color: var(--awb-success); flex: none; }
.awb-calm-card p, .awb-market-note p { margin: 0; color: var(--awb-muted); font-size: 11.5px; line-height: 1.6; }
.awb-inline-notice { margin-top: 0; }

/* buttons, fields, statuses */
.awb-btn { appearance: none; display: inline-flex; align-items: center; justify-content: center; gap: 6px; max-width: 100%; padding: 8px 13px; border: 1px solid var(--awb-line); border-radius: 10px; background: var(--awb-soft); color: var(--awb-ink); font-size: 12px; font-weight: 600; line-height: 1.25; cursor: pointer; transition: background 0.15s ease, border-color 0.15s ease, transform 0.15s ease; }
.awb-btn:hover:not(:disabled) { border-color: var(--awb-line-strong); background: var(--dsw-alias-bg-layer-2); }
.awb-btn:active:not(:disabled) { transform: translateY(1px); }
.awb-btn:disabled { opacity: 0.48; cursor: not-allowed; }
.awb-btn-primary { border-color: transparent; background: var(--awb-brand); color: var(--dsw-alias-bg-base); box-shadow: 0 8px 20px color-mix(in srgb, var(--awb-brand) 22%, transparent); }
.awb-btn-primary:hover:not(:disabled) { background: color-mix(in srgb, var(--awb-brand) 86%, var(--awb-ink)); border-color: transparent; }
.awb-btn-small { padding: 5px 10px; border-radius: 8px; font-size: 11px; }
.awb-btn-wide { width: 100%; padding: 10px 14px; }
.awb-langbtn { display: inline-flex; align-items: center; justify-content: center; padding: 5px 10px; border: 1px solid var(--awb-line); border-radius: 999px; background: var(--awb-card-bg); color: var(--awb-ink); font-size: 10.5px; font-weight: 650; cursor: pointer; }
.awb-langbtn:hover { border-color: var(--awb-brand-line); color: var(--awb-brand); }
.awb-linkbtn { display: inline-flex; align-items: center; gap: 4px; padding: 3px 8px; border: 1px solid var(--awb-brand-line); border-radius: 999px; background: color-mix(in srgb, var(--awb-brand) 5%, transparent); color: var(--awb-brand); font-size: 10.5px; font-weight: 600; text-decoration: none; transition: background 0.15s ease; }
.awb-linkbtn:hover { background: var(--awb-brand-soft); }
.awb-linkbtn .awb-icon { flex: none; opacity: 0.75; }
.awb-textbtn { padding: 2px 4px; border: 0; border-radius: 5px; background: transparent; color: var(--awb-brand); font-size: 10.5px; font-weight: 550; cursor: pointer; text-decoration: underline; text-underline-offset: 2px; }
.awb-textbtn:hover { background: var(--awb-brand-soft); text-decoration: none; }
.awb-iconbtn { display: grid; place-items: center; flex: none; width: 30px; height: 30px; padding: 0; border: 1px solid var(--awb-line); border-radius: 9px; background: var(--awb-soft); color: var(--awb-muted); cursor: pointer; }
.awb-iconbtn:hover:not(:disabled) { border-color: var(--awb-brand-line); color: var(--awb-brand); }
.awb-iconbtn:disabled { opacity: 0.42; cursor: not-allowed; }
.awb-xbtn { display: grid; place-items: center; flex: none; padding: 2px; border: 0; background: transparent; color: inherit; opacity: 0.6; cursor: pointer; }
.awb-xbtn:hover { opacity: 1; }
.awb-status { display: inline-flex; align-items: center; gap: 5px; flex: none; padding: 4px 9px; border: 1px solid transparent; border-radius: 999px; font-size: 10.5px; font-weight: 700; letter-spacing: 0.01em; line-height: 1.3; white-space: nowrap; }
.awb-status-pass { color: var(--awb-success); background: color-mix(in srgb, var(--awb-success) 11%, transparent); border-color: color-mix(in srgb, var(--awb-success) 24%, transparent); }
.awb-status-warn { color: var(--awb-warn); background: color-mix(in srgb, var(--awb-warn) 11%, transparent); border-color: color-mix(in srgb, var(--awb-warn) 24%, transparent); }
.awb-status-fail { color: var(--awb-error); background: color-mix(in srgb, var(--awb-error) 11%, transparent); border-color: color-mix(in srgb, var(--awb-error) 24%, transparent); }
.awb-status-idle { color: var(--awb-muted); background: var(--awb-soft); border-color: var(--awb-line); }
.awb-status-sm { padding: 2px 7px; gap: 3px; font-size: 9.5px; }
.awb-spin-wrap { display: inline-flex; align-items: center; gap: 8px; }
.awb-spin { display: inline-block; flex: none; border-radius: 50%; border: 2px solid color-mix(in srgb, currentColor 22%, transparent); border-top-color: currentColor; animation: awb-spin 0.75s linear infinite; }
.awb-sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
.awb-empty { display: flex; flex-direction: column; align-items: center; gap: 7px; padding: 30px 16px; color: var(--awb-muted); text-align: center; }
.awb-empty-icon { display: grid; place-items: center; width: 48px; height: 48px; border-radius: 14px; background: var(--awb-brand-soft); color: var(--awb-brand); }
.awb-empty-title { color: var(--awb-ink); font-size: 13.5px; font-weight: 650; }
.awb-empty-text { max-width: 48em; font-size: 11.5px; line-height: 1.6; }
.awb-notice { display: flex; align-items: flex-start; gap: 8px; padding: 9px 11px; border: 1px solid var(--awb-line); border-radius: 11px; background: var(--awb-soft); color: var(--awb-ink); font-size: 11.5px; line-height: 1.55; }
.awb-notice-success { border-color: color-mix(in srgb, var(--awb-success) 24%, var(--awb-line)); background: color-mix(in srgb, var(--awb-success) 7%, transparent); }
.awb-notice-error { border-color: color-mix(in srgb, var(--awb-error) 28%, var(--awb-line)); background: color-mix(in srgb, var(--awb-error) 7%, transparent); }
.awb-notice-info { border-color: var(--awb-line); }
.awb-notice-icon { display: flex; margin-top: 1px; flex: none; }
.awb-notice-success .awb-notice-icon { color: var(--awb-success); }
.awb-notice-error .awb-notice-icon { color: var(--awb-error); }
.awb-notice-info .awb-notice-icon { color: var(--awb-idle); }
.awb-notice-text { flex: 1; min-width: 0; }
.awb-notice-text .awb-textbtn { margin-left: 2px; }
.awb-skeleton-block { display: flex; align-items: center; gap: 9px; padding: 28px 14px; border: 1px dashed var(--awb-line); border-radius: 11px; background: var(--awb-soft); color: var(--awb-muted); font-size: 11.5px; }
.awb-stat-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8px; margin-top: 13px; }
.awb-stat { min-width: 0; padding: 8px 10px; border: 1px solid var(--awb-line); border-radius: 11px; background: var(--awb-soft); }
.awb-stat-label { margin-bottom: 3px; color: var(--awb-muted); font-size: 9.5px; letter-spacing: 0.02em; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.awb-stat-value { font-size: 17px; line-height: 1.25; font-weight: 700; letter-spacing: -0.02em; font-variant-numeric: tabular-nums; }
.awb-stat-hint { color: var(--awb-muted); font-size: 9.5px; }
.awb-field { display: flex; flex-direction: column; gap: 5px; margin-bottom: 10px; min-width: 0; }
.awb-field-label { color: var(--awb-muted); font-size: 10.5px; font-weight: 600; }
.awb-input, .awb-select { width: 100%; max-width: 100%; min-width: 0; padding: 7px 9px; border: 1px solid var(--awb-line); border-radius: 9px; outline: none; background: var(--dsw-alias-bg-base); color: var(--awb-ink); font-size: 12px; line-height: 1.4; }
.awb-input:focus, .awb-select:focus { border-color: var(--awb-brand-line); box-shadow: 0 0 0 3px color-mix(in srgb, var(--awb-brand) 13%, transparent); }
.awb-select { cursor: pointer; }
.awb-checkbox { width: 14px; height: 14px; margin: 0; flex: none; accent-color: var(--awb-brand); }

/* reconcile */
.awb-verdict-card { background: radial-gradient(120% 120% at 100% 0%, color-mix(in srgb, var(--awb-brand) 13%, var(--awb-card-bg)) 0%, var(--awb-card-bg) 58%); }
.awb-verdict-top { display: flex; align-items: flex-start; justify-content: space-between; gap: 14px; }
.awb-verdict-top > * { min-width: 0; }
.awb-verdict-title { margin-top: 1px; font-size: 18px; line-height: 1.35; font-weight: 720; letter-spacing: -0.02em; }
.awb-verdict-sub { margin-top: 4px; color: var(--awb-muted); font-size: 10.5px; }
.awb-verdict-score { flex: none; text-align: right; }
.awb-verdict-num { color: var(--awb-brand); font-size: 34px; font-weight: 760; letter-spacing: -0.04em; line-height: 1; font-variant-numeric: tabular-nums; white-space: nowrap; }
.awb-verdict-num > span { color: var(--awb-muted); font-size: 14px; font-weight: 600; letter-spacing: -0.01em; }
.awb-verdict-caption { margin-top: 5px; color: var(--awb-muted); font-size: 9.5px; letter-spacing: 0.03em; }
.awb-verdict-strip { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 7px; margin-top: 14px; padding-top: 12px; border-top: 1px solid var(--awb-line); color: var(--awb-muted); font-size: 10.5px; font-weight: 600; }
.awb-verdict-strip .awb-status { margin-right: 1px; }
.awb-verdict-strip > span:not(.awb-status):not(.awb-verdict-time) { margin-right: 8px; }
.awb-verdict-time { margin-left: auto; font-weight: 500; font-variant-numeric: tabular-nums; }
.awb-check-list { display: flex; flex-direction: column; gap: 7px; margin-top: 14px; }
.awb-check { display: flex; align-items: flex-start; gap: 9px; padding: 9px 10px; border: 1px solid var(--awb-line); border-left-width: 3px; border-radius: 11px; background: var(--awb-soft); }
.awb-check-pass { border-left-color: var(--awb-success); }
.awb-check-warn { border-left-color: var(--awb-warn); }
.awb-check-fail { border-left-color: var(--awb-error); }
.awb-check-index { display: flex; flex: none; margin-top: 1px; }
.awb-check-pass .awb-check-index { color: var(--awb-success); }
.awb-check-warn .awb-check-index { color: var(--awb-warn); }
.awb-check-fail .awb-check-index { color: var(--awb-error); }
.awb-check-body { min-width: 0; flex: 1; }
.awb-check-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 2px; }
.awb-check-dim { font-size: 12px; font-weight: 650; }
.awb-check-item { color: var(--awb-ink); font-size: 11.5px; line-height: 1.5; }
.awb-check-measured { margin-top: 3px; color: var(--awb-muted); font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", monospace; font-size: 10px; line-height: 1.5; overflow-wrap: anywhere; }
.awb-check-note { margin-top: 3px; color: var(--awb-muted); font-size: 10.5px; line-height: 1.5; }
.awb-layer-row { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 7px; }
.awb-layer { min-width: 0; padding: 9px 10px; border: 1px solid var(--awb-line); border-radius: 11px; background: var(--awb-soft); }
.awb-layer-key { color: var(--awb-muted); font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", monospace; font-size: 9.5px; font-weight: 700; letter-spacing: 0.04em; }
.awb-layer-count { margin-top: 3px; font-size: 21px; line-height: 1.1; font-weight: 720; letter-spacing: -0.025em; }
.awb-layer-label { margin-top: 2px; color: var(--awb-muted); font-size: 10px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.awb-layer-summary { display: flex; flex-wrap: wrap; gap: 6px 16px; margin-top: 13px; padding-top: 11px; border-top: 1px solid var(--awb-line); color: var(--awb-muted); font-size: 10.5px; }
.awb-layer-summary b { color: var(--awb-ink); font-weight: 650; }
.awb-run-card .awb-field { margin-bottom: 9px; }
.awb-toggle-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 6px; margin-bottom: 11px; }
.awb-toggle { display: flex; flex-wrap: wrap; align-items: center; gap: 5px; padding: 7px 8px; border: 1px solid var(--awb-line); border-radius: 10px; background: var(--awb-soft); font-size: 11px; cursor: pointer; user-select: none; }
.awb-toggle:hover { border-color: var(--awb-brand-line); }
.awb-toggle-text { font-weight: 600; }
.awb-toggle-hint { flex-basis: 100%; padding-left: 19px; color: var(--awb-muted); font-size: 9.5px; line-height: 1.35; }
.awb-form-note { margin: 9px 0 0; color: var(--awb-muted); font-size: 10px; line-height: 1.55; }
.awb-form-hint { margin: 5px 0 0; color: var(--awb-warn); font-size: 10px; line-height: 1.5; }
.awb-artifacts { display: flex; flex-direction: column; gap: 6px; }
.awb-artifact { display: flex; align-items: center; gap: 9px; padding: 7px 9px; border: 1px solid var(--awb-line); border-radius: 10px; background: var(--awb-soft); }
.awb-dot { display: flex; flex: none; color: var(--awb-idle); opacity: 0.6; }
.awb-dot-on { color: var(--awb-success); opacity: 1; }
.awb-artifact-main { min-width: 0; }
.awb-artifact-label { font-size: 11px; font-weight: 600; }
.awb-artifact-file { margin-top: 1px; color: var(--awb-muted); font-size: 9.5px; }
.awb-artifacts-foot { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 7px; margin-top: 11px; }
.awb-audit-result { display: flex; flex-wrap: wrap; align-items: flex-start; gap: 7px; margin-top: 9px; padding: 8px 9px; border: 1px solid var(--awb-line); border-radius: 10px; background: var(--awb-soft); }
.awb-audit-result code { flex: 1; min-width: 0; color: var(--awb-muted); font-size: 10px; line-height: 1.5; overflow-wrap: anywhere; }

/* context */
.awb-pressure-main { display: flex; align-items: baseline; gap: 13px; flex-wrap: wrap; margin: 12px 0 9px; }
.awb-pressure-num { font-size: 42px; line-height: 1; font-weight: 760; letter-spacing: -0.045em; font-variant-numeric: tabular-nums; }
.awb-pressure-calm { color: var(--awb-success); }
.awb-pressure-high { color: var(--awb-warn); }
.awb-pressure-critical { color: var(--awb-error); }
.awb-pressure-cap { color: var(--awb-muted); font-size: 10.5px; line-height: 1.45; }
.awb-pressure-figure { margin-top: 2px; color: var(--awb-ink); font-size: 11px; font-variant-numeric: tabular-nums; }
.awb-bar { height: 8px; overflow: hidden; border-radius: 999px; background: var(--awb-soft); }
.awb-bar-fill { height: 100%; border-radius: inherit; transition: width 0.35s ease; }
.awb-bar-calm { background: var(--awb-success); }
.awb-bar-high { background: var(--awb-warn); }
.awb-bar-critical { background: var(--awb-error); }
.awb-compo-total { font-size: 25px; line-height: 1.2; font-weight: 720; letter-spacing: -0.025em; }
.awb-compo-total span { color: var(--awb-muted); font-size: 11px; font-weight: 500; letter-spacing: 0; }
.awb-compo-meta { display: flex; flex-wrap: wrap; gap: 4px; margin-top: 4px; color: var(--awb-muted); font-size: 10px; }
.awb-compo-bar { display: flex; gap: 2px; height: 11px; margin: 13px 0 10px; overflow: hidden; border-radius: 999px; background: var(--awb-soft); }
.awb-compo-seg { min-width: 3px; height: 100%; border-radius: 3px; background: var(--awb-cat, var(--awb-idle)); }
.awb-compo-rules { --awb-cat: var(--awb-brand); }
.awb-compo-references { --awb-cat: var(--awb-idle); }
.awb-compo-scripts { --awb-cat: var(--awb-success); }
.awb-compo-data { --awb-cat: var(--awb-warn); }
.awb-compo-assets { --awb-cat: color-mix(in srgb, var(--awb-brand) 52%, var(--awb-idle)); }
.awb-compo-docs { --awb-cat: color-mix(in srgb, var(--awb-success) 42%, var(--awb-brand)); }
.awb-compo-other { --awb-cat: color-mix(in srgb, var(--awb-idle) 56%, var(--awb-muted)); }
.awb-legend { display: flex; flex-wrap: wrap; gap: 5px 12px; }
.awb-legend-item { display: flex; align-items: center; gap: 5px; color: var(--awb-muted); font-size: 10px; }
.awb-swatch { display: inline-block; flex: none; width: 9px; height: 9px; border-radius: 3px; background: var(--awb-cat, var(--awb-idle)); }
.awb-legend-value { color: var(--awb-ink); font-variant-numeric: tabular-nums; }
.awb-ledger-head { align-items: flex-start; }
.awb-budget-box { display: flex; flex: none; flex-direction: column; gap: 3px; width: 148px; }
.awb-budget-input { text-align: right; font-variant-numeric: tabular-nums; }
.awb-ledger-grid { display: grid; grid-template-columns: minmax(0, 0.83fr) minmax(0, 1.17fr); gap: 16px; margin-top: 12px; align-items: start; }
.awb-subhead-row { display: flex; flex-wrap: wrap; align-items: center; gap: 7px; margin-bottom: 8px; font-size: 11.5px; }
.awb-subhead-actions { display: flex; flex-wrap: wrap; gap: 2px; margin-left: auto; }
.awb-context-files { display: flex; flex-direction: column; gap: 3px; max-height: 250px; overflow-y: auto; margin: 0 -3px; padding: 2px 3px; }
.awb-context-file { display: flex; align-items: center; gap: 7px; min-width: 0; padding: 5px 7px; border: 1px solid transparent; border-radius: 8px; cursor: pointer; font-size: 10.5px; }
.awb-context-file:hover { background: var(--awb-soft); }
.awb-context-file.is-on { border-color: var(--awb-brand-line); background: var(--awb-brand-soft); }
.awb-cat-dot { display: inline-block; flex: none; width: 7px; height: 7px; border-radius: 50%; background: var(--awb-cat, var(--awb-idle)); }
.awb-context-path { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", monospace; font-size: 10px; }
.awb-context-tok { flex: none; color: var(--awb-muted); font-size: 9.5px; font-variant-numeric: tabular-nums; }
.awb-ledger-actions { margin-top: 11px; }
.awb-ledger-result { min-width: 0; padding-left: 16px; border-left: 1px solid var(--awb-line); }
.awb-ledger-metrics { display: flex; align-items: stretch; flex-wrap: wrap; gap: 6px; }
.awb-ledger-metric { display: flex; flex-direction: column; min-width: 62px; padding: 5px 9px; border: 1px solid var(--awb-line); border-radius: 9px; background: var(--awb-soft); }
.awb-ledger-metric span { color: var(--awb-muted); font-size: 9px; }
.awb-ledger-metric b { font-size: 15px; font-weight: 700; line-height: 1.35; font-variant-numeric: tabular-nums; }
.awb-ledger-arrow { align-self: center; color: var(--awb-muted); font-size: 14px; }
.awb-ledger-layer { margin-top: 13px; padding-top: 11px; border-top: 1px dashed var(--awb-line); }
.awb-ledger-layer-title { display: flex; align-items: center; margin-bottom: 5px; font-size: 11.5px; font-weight: 650; }
.awb-digest-list { margin: 0; padding-left: 17px; font-size: 11px; line-height: 1.65; }
.awb-digest-list li + li { margin-top: 3px; }
.awb-fact-list { margin: 0; padding-left: 19px; font-size: 11px; line-height: 1.55; }
.awb-fact-list li + li { margin-top: 6px; }
.awb-fact-text { color: var(--awb-ink); }
.awb-fact-source { margin-top: 2px; color: var(--awb-muted); font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", monospace; font-size: 9.5px; overflow-wrap: anywhere; }
.awb-narrative-list { display: flex; flex-direction: column; gap: 6px; }
.awb-narrative-list blockquote { margin: 0; padding: 5px 9px; border-left: 2px solid var(--awb-brand); border-radius: 0 8px 8px 0; background: var(--awb-soft); font-size: 11px; line-height: 1.6; }
.awb-ledger-foot { display: flex; flex-wrap: wrap; gap: 4px 16px; margin-top: 11px; padding-top: 9px; border-top: 1px solid var(--awb-line); color: var(--awb-muted); font-size: 10px; }

/* workbench */
.awb-workbench-grid { display: grid; grid-template-columns: minmax(250px, 0.72fr) minmax(0, 1.45fr); gap: 16px; align-items: start; }
.awb-files-card { display: flex; flex-direction: column; gap: 9px; max-height: 760px; padding: 16px 13px 12px; }
.awb-files-card .awb-card-head { margin-bottom: 0; align-items: center; }
.awb-workbench-search { display: flex; align-items: center; gap: 6px; padding: 0 8px; border: 1px solid var(--awb-line); border-radius: 10px; background: var(--dsw-alias-bg-base); }
.awb-workbench-search:focus-within { border-color: var(--awb-brand-line); box-shadow: 0 0 0 3px color-mix(in srgb, var(--awb-brand) 12%, transparent); }
.awb-workbench-search > .awb-icon { flex: none; color: var(--awb-muted); }
.awb-workbench-search .awb-filter-input { padding: 7px 0; border: 0; border-radius: 0; background: transparent; box-shadow: none; font-size: 11.5px; }
.awb-workbench-search .awb-filter-input:focus { box-shadow: none; }
.awb-crumb-row { display: flex; align-items: center; gap: 5px; min-width: 0; }
.awb-upbtn { width: 26px; height: 26px; border-radius: 8px; }
.awb-crumbs { display: flex; align-items: center; gap: 1px; min-width: 0; overflow-x: auto; scrollbar-width: none; }
.awb-crumb { flex: none; padding: 2px 4px; border: 0; border-radius: 5px; background: transparent; color: var(--awb-muted); font-size: 10.5px; cursor: pointer; }
.awb-crumb:hover:not(:disabled) { background: var(--awb-soft); color: var(--awb-ink); }
.awb-crumb:disabled { color: var(--awb-ink); font-weight: 650; cursor: default; opacity: 1; }
.awb-crumb-sep { flex: none; color: var(--awb-muted); opacity: 0.45; font-size: 10px; }
.awb-dir-meta { display: flex; align-items: center; gap: 6px; padding-bottom: 7px; border-bottom: 1px solid var(--awb-line); color: var(--awb-muted); font-size: 10px; }
.awb-file-list { display: flex; flex-direction: column; gap: 2px; flex: 1; min-height: 150px; max-height: 470px; margin: 0 -4px; padding: 0 3px; overflow-y: auto; }
.awb-entry { display: flex; align-items: center; gap: 7px; width: 100%; padding: 6px 7px; border: 1px solid transparent; border-radius: 8px; background: transparent; color: var(--awb-ink); font-size: 11px; text-align: left; cursor: pointer; }
.awb-entry:hover:not(:disabled) { background: var(--awb-soft); }
.awb-entry.is-active { border-color: var(--awb-brand-line); background: var(--awb-brand-soft); }
.awb-entry:disabled { opacity: 0.48; cursor: not-allowed; }
.awb-entry > .awb-icon { flex: none; color: var(--awb-muted); }
.awb-entry.is-dir > .awb-icon { color: var(--awb-brand); }
.awb-entry-name { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.awb-entry-size { flex: none; color: var(--awb-muted); font-size: 9.5px; font-variant-numeric: tabular-nums; }
.awb-file-empty { padding: 25px 10px; border: 1px dashed var(--awb-line); border-radius: 10px; color: var(--awb-muted); font-size: 10.5px; text-align: center; }
.awb-editor-card { display: flex; flex-direction: column; gap: 11px; padding: 16px 17px; }
.awb-editor-head { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: flex-start; gap: 9px; }
.awb-editor-title-row { display: flex; align-items: center; gap: 8px; flex: 1; min-width: 0; }
.awb-editor-icon { display: grid; place-items: center; flex: none; width: 31px; height: 31px; border: 1px solid var(--awb-line); border-radius: 9px; background: var(--awb-soft); color: var(--awb-brand); }
.awb-editor-title-main { flex: 1; min-width: 0; }
.awb-editor-path { color: var(--awb-ink); font-size: 11px; font-weight: 600; line-height: 1.45; overflow-wrap: anywhere; }
.awb-editor-meta { margin-top: 2px; color: var(--awb-muted); font-size: 9.5px; }
.awb-dirty-pill, .awb-saved-pill { display: inline-flex; align-items: center; gap: 3px; flex: none; padding: 2px 7px; border: 1px solid; border-radius: 999px; font-size: 9.5px; font-weight: 600; white-space: nowrap; }
.awb-dirty-pill { border-color: color-mix(in srgb, var(--awb-warn) 30%, transparent); background: color-mix(in srgb, var(--awb-warn) 10%, transparent); color: var(--awb-warn); }
.awb-saved-pill { border-color: color-mix(in srgb, var(--awb-success) 25%, transparent); background: color-mix(in srgb, var(--awb-success) 8%, transparent); color: var(--awb-success); }
.awb-editor-actions { display: flex; flex-wrap: wrap; gap: 5px; }
.awb-editor { width: 100%; min-height: 420px; max-height: 62vh; padding: 12px 13px; resize: vertical; border: 1px solid var(--awb-line); border-radius: 12px; outline: none; background: var(--dsw-alias-bg-base); color: var(--awb-ink); font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", monospace; font-size: 11.5px; line-height: 1.65; tab-size: 2; white-space: pre; overflow: auto; }
.awb-editor:focus { border-color: var(--awb-brand-line); box-shadow: 0 0 0 3px color-mix(in srgb, var(--awb-brand) 12%, transparent); }
.awb-editor-foot { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 5px 12px; color: var(--awb-muted); font-size: 10px; font-variant-numeric: tabular-nums; }
.awb-editor-empty { display: flex; flex-direction: column; justify-content: center; min-height: 420px; }
.awb-git-chip { display: inline-flex; align-items: center; gap: 5px; padding: 4px 9px; border: 1px solid var(--awb-line); border-radius: 999px; background: var(--awb-soft); color: var(--awb-muted); font-size: 10px; font-weight: 550; }

/* market */
.awb-market-search-card { display: flex; flex-direction: column; gap: 9px; padding: 13px 15px; border: 1px solid var(--awb-line); border-radius: 16px; background: color-mix(in srgb, var(--awb-card-bg) 84%, transparent); }
.awb-search-row { display: flex; align-items: center; gap: 7px; }
.awb-search-box { display: flex; align-items: center; flex: 1; gap: 7px; min-width: 0; padding: 0 10px; border: 1px solid var(--awb-line); border-radius: 11px; background: var(--dsw-alias-bg-base); }
.awb-search-box:focus-within { border-color: var(--awb-brand-line); box-shadow: 0 0 0 3px color-mix(in srgb, var(--awb-brand) 12%, transparent); }
.awb-search-box > .awb-icon { flex: none; color: var(--awb-muted); }
.awb-search-box .awb-search-input { padding: 9px 0; border: 0; border-radius: 0; background: transparent; box-shadow: none; font-size: 12.5px; }
.awb-search-box .awb-search-input:focus { box-shadow: none; }
.awb-quick-row { display: flex; flex-wrap: wrap; align-items: center; gap: 5px; }
.awb-chip { padding: 2px 9px; border: 1px solid var(--awb-line); border-radius: 999px; background: var(--awb-soft); color: var(--awb-muted); font-size: 10px; cursor: pointer; }
.awb-chip:hover:not(:disabled) { border-color: var(--awb-brand-line); color: var(--awb-brand); }
.awb-chip:disabled { opacity: 0.5; cursor: not-allowed; }
.awb-market-elapsed { margin-left: auto; color: var(--awb-muted); font-size: 9.5px; font-variant-numeric: tabular-nums; }
.awb-market-layout { display: grid; grid-template-columns: minmax(215px, 0.62fr) minmax(0, 1.38fr); gap: 16px; align-items: start; }
.awb-baseline-card { position: sticky; top: 86px; }
.awb-baseline-list { display: flex; flex-direction: column; margin: 1px 0 11px; overflow: hidden; border: 1px solid var(--awb-line); border-radius: 10px; background: var(--awb-soft); }
.awb-baseline-row { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 7px 9px; border-bottom: 1px solid var(--awb-line); font-size: 11px; }
.awb-baseline-row:last-child { border-bottom: 0; }
.awb-baseline-name { font-weight: 600; }
.awb-baseline-version { color: var(--awb-muted); font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", monospace; font-size: 9.5px; }
.awb-baseline-links { display: flex; flex-wrap: wrap; gap: 4px; margin-top: 9px; }
.awb-market-feed { display: flex; flex-direction: column; gap: 9px; min-width: 0; }
.awb-market-loading { display: flex; flex-direction: column; align-items: center; gap: 7px; padding: 44px 18px; text-align: center; }
.awb-market-loading strong { font-size: 13px; }
.awb-market-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 9px; }
.awb-market-card { display: flex; flex-direction: column; gap: 6px; min-width: 0; padding: 11px 12px; border: 1px solid var(--awb-line); border-radius: 13px; background: var(--awb-card-bg); transition: border-color 0.15s ease, box-shadow 0.15s ease, transform 0.15s ease; }
.awb-market-card:hover { border-color: var(--awb-brand-line); box-shadow: 0 11px 26px color-mix(in srgb, var(--awb-ink) 6%, transparent); transform: translateY(-1px); }
.awb-market-top { display: flex; align-items: flex-start; gap: 7px; min-width: 0; }
.awb-market-icon { display: grid; place-items: center; flex: none; width: 31px; height: 31px; border-radius: 9px; background: var(--awb-brand-soft); color: var(--awb-brand); font-size: 13px; font-weight: 760; }
.awb-market-titles { flex: 1; min-width: 0; }
.awb-market-title { margin: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 12px; font-weight: 650; }
.awb-market-name { display: block; margin-top: 2px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--awb-muted); font-size: 9.5px; }
.awb-market-desc { display: -webkit-box; margin: 0; min-height: 3.15em; overflow: hidden; -webkit-box-orient: vertical; -webkit-line-clamp: 3; color: var(--awb-muted); font-size: 10.5px; line-height: 1.55; }
.awb-keyword-list { display: flex; flex-wrap: wrap; gap: 3px; }
.awb-keyword { padding: 1px 5px; border: 1px solid var(--awb-line); border-radius: 5px; background: var(--awb-soft); color: var(--awb-muted); font-size: 9px; line-height: 1.4; }
.awb-market-meta { display: flex; flex-wrap: wrap; gap: 3px 9px; margin-top: auto; padding-top: 6px; border-top: 1px solid var(--awb-line); color: var(--awb-muted); font-size: 9.5px; font-variant-numeric: tabular-nums; }
.awb-market-links { display: flex; flex-wrap: wrap; gap: 4px; }
.awb-market-note .awb-calm-head .awb-icon { color: var(--awb-idle); }

/* security posture review */
.awb-sec-lead { max-width: 70em; margin: 8px 0 0; color: var(--awb-muted); font-size: 12px; line-height: 1.68; }
.awb-sec-intro { background: radial-gradient(110% 130% at 100% 0%, color-mix(in srgb, var(--awb-brand) 11%, var(--awb-card-bg)) 0%, var(--awb-card-bg) 58%); }
.awb-sec-intro-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 9px; margin-top: 15px; }
.awb-sec-intro-item { min-width: 0; padding: 11px 12px; border: 1px solid var(--awb-line); border-radius: 12px; background: color-mix(in srgb, var(--awb-card-bg) 82%, transparent); }
.awb-sec-intro-icon { display: grid; place-items: center; width: 33px; height: 33px; margin-bottom: 8px; border-radius: 10px; background: var(--awb-brand-soft); color: var(--awb-brand); }
.awb-sec-intro-title { margin-bottom: 3px; font-size: 12px; font-weight: 650; }
.awb-sec-intro-text { margin: 0; color: var(--awb-muted); font-size: 10.5px; line-height: 1.55; }
.awb-sec-run { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; margin-top: 15px; }
.awb-sec-actions { display: flex; flex-wrap: wrap; gap: 6px; }
.awb-sec-score-row { display: flex; flex-wrap: wrap; align-items: center; gap: 16px; margin: 12px 0 2px; }
.awb-sec-score { font-size: 56px; line-height: 1; font-weight: 760; letter-spacing: -0.05em; font-variant-numeric: tabular-nums; }
.awb-sec-score > span { margin-left: 4px; color: var(--awb-muted); font-size: 13px; font-weight: 550; letter-spacing: 0; }
.awb-sec-score-copy { min-width: 150px; flex: 1; }
.awb-sec-grade { display: inline-flex; align-items: center; margin-bottom: 4px; padding: 3px 10px; border: 1px solid transparent; border-radius: 999px; font-size: 12px; font-weight: 700; letter-spacing: 0.02em; }
.awb-sec-grade-strong { border-color: color-mix(in srgb, var(--awb-success) 28%, transparent); background: color-mix(in srgb, var(--awb-success) 11%, transparent); color: var(--awb-success); }
.awb-sec-grade-good { border-color: var(--awb-brand-line); background: var(--awb-brand-soft); color: var(--awb-brand); }
.awb-sec-grade-fair { border-color: color-mix(in srgb, var(--awb-warn) 28%, transparent); background: color-mix(in srgb, var(--awb-warn) 11%, transparent); color: var(--awb-warn); }
.awb-sec-grade-attention { border-color: color-mix(in srgb, var(--awb-error) 28%, transparent); background: color-mix(in srgb, var(--awb-error) 11%, transparent); color: var(--awb-error); }
.awb-sec-snap-notes { display: flex; flex-direction: column; gap: 3px; margin-top: 10px; color: var(--awb-muted); font-size: 10.5px; line-height: 1.5; }
.awb-sec-domain-chips { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 4px; max-width: 65%; }
.awb-sec-controls { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
.awb-sec-control { min-width: 0; padding: 10px 12px 11px; border: 1px solid var(--awb-line); border-left: 3px solid var(--awb-idle); border-radius: 12px; background: var(--awb-soft); }
.awb-sec-control-pass { border-left-color: var(--awb-success); }
.awb-sec-control-warn { border-left-color: var(--awb-warn); }
.awb-sec-control-fail { border-left-color: var(--awb-error); }
.awb-sec-control-top { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.awb-sec-control-tags { display: flex; flex-wrap: wrap; align-items: center; gap: 5px; min-width: 0; }
.awb-sec-control-title { margin-top: 4px; font-size: 12px; font-weight: 650; line-height: 1.45; }
.awb-sec-control-evidence { margin: 3px 0 0; color: var(--awb-muted); font-size: 10.5px; line-height: 1.6; overflow-wrap: anywhere; }
.awb-sec-control-action { margin: 5px 0 0; font-size: 10.5px; line-height: 1.55; }
.awb-sec-control-action strong { color: var(--awb-ink); font-weight: 650; }
.awb-sec-findings { display: flex; flex-direction: column; gap: 4px; }
.awb-sec-finding { display: flex; align-items: flex-start; gap: 8px; padding: 7px 9px; border: 1px solid var(--awb-line); border-radius: 10px; background: var(--awb-soft); }
.awb-sec-sev { display: inline-flex; flex: none; margin-top: 1px; padding: 2px 6px; border: 1px solid var(--awb-line); border-radius: 5px; font-size: 8.5px; font-weight: 750; letter-spacing: 0.05em; }
.awb-sec-sev-critical { border-color: color-mix(in srgb, var(--awb-error) 30%, transparent); background: color-mix(in srgb, var(--awb-error) 12%, transparent); color: var(--awb-error); }
.awb-sec-sev-high { border-color: color-mix(in srgb, var(--awb-error) 24%, transparent); background: color-mix(in srgb, var(--awb-error) 8%, transparent); color: var(--awb-error); }
.awb-sec-sev-medium { border-color: color-mix(in srgb, var(--awb-warn) 25%, transparent); background: color-mix(in srgb, var(--awb-warn) 9%, transparent); color: var(--awb-warn); }
.awb-sec-sev-low { color: var(--awb-muted); }
.awb-sec-finding-main { min-width: 0; flex: 1; }
.awb-sec-finding-title { font-size: 11px; font-weight: 650; }
.awb-sec-finding-path { display: block; margin: 1px 0; color: var(--awb-muted); font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", monospace; font-size: 9.5px; line-height: 1.5; overflow-wrap: anywhere; }
.awb-sec-finding-preview { display: inline-block; padding: 1px 5px; border-radius: 5px; background: var(--awb-card-bg); color: var(--awb-muted); }
.awb-sec-clean { display: flex; align-items: flex-start; gap: 9px; padding: 11px 10px; border: 1px solid color-mix(in srgb, var(--awb-success) 22%, var(--awb-line)); border-radius: 11px; background: color-mix(in srgb, var(--awb-success) 6%, transparent); }
.awb-sec-clean > .awb-icon { flex: none; color: var(--awb-success); }
.awb-sec-advice-list { display: flex; flex-direction: column; gap: 5px; }
.awb-advice { min-width: 0; padding: 0 11px; border: 1px solid var(--awb-line); border-radius: 10px; background: var(--awb-soft); }
.awb-advice summary { display: flex; align-items: center; gap: 7px; padding: 8px 0; cursor: pointer; list-style: none; }
.awb-advice summary::-webkit-details-marker { display: none; }
.awb-advice summary::before { content: '+'; flex: none; color: var(--awb-muted); font-size: 12px; font-weight: 700; }
.awb-advice[open] summary::before { content: '−'; color: var(--awb-brand); }
.awb-advice-title { flex: 1; min-width: 0; font-size: 11.5px; font-weight: 600; line-height: 1.5; }
.awb-advice-id { flex: none; color: var(--awb-muted); }
.awb-advice-body { padding: 0 0 10px; border-top: 1px solid var(--awb-line); }
.awb-advice-body p { margin: 7px 0 0; font-size: 11px; line-height: 1.65; }
.awb-advice-how { color: var(--awb-muted); }
.awb-advice-how strong { color: var(--awb-ink); font-weight: 650; }
.awb-sec-prio { display: inline-flex; flex: none; padding: 2px 5px; border-radius: 5px; font-size: 8.5px; font-weight: 750; letter-spacing: 0.04em; }
.awb-sec-prio-p0 { background: color-mix(in srgb, var(--awb-error) 12%, transparent); color: var(--awb-error); }
.awb-sec-prio-p1 { background: color-mix(in srgb, var(--awb-warn) 12%, transparent); color: var(--awb-warn); }
.awb-sec-prio-p2 { background: var(--awb-brand-soft); color: var(--awb-brand); }
.awb-sec-list { margin: 0; padding-left: 18px; color: var(--awb-muted); font-size: 10.5px; line-height: 1.65; }
.awb-sec-list li + li { margin-top: 3px; }
.awb-sec-limits { margin-top: 12px; padding-top: 11px; border-top: 1px dashed var(--awb-line); }

/* boot, footer, misc */
.awb-boot { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 11px; min-height: 58vh; padding: clamp(38px, 9vh, 100px) 18px; text-align: center; }
.awb-boot-title { margin: 3px 0 0; font-size: clamp(24px, 3.5vw, 38px); line-height: 1.1; letter-spacing: -0.03em; font-weight: 750; }
.awb-boot-text { max-width: 46em; margin: 0; color: var(--awb-muted); font-size: 12px; line-height: 1.6; }
.awb-boot-bar { width: min(260px, 60%); height: 4px; margin-top: 8px; overflow: hidden; border-radius: 99px; background: var(--awb-soft); }
.awb-boot-bar i { display: block; width: 42%; height: 100%; border-radius: inherit; background: var(--awb-brand); animation: awb-shimmer 1.4s ease-in-out infinite alternate; }
.awb-footer { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 8px 15px; padding: 11px 2px 0; border-top: 1px solid var(--awb-line); color: var(--awb-muted); font-size: 10px; line-height: 1.5; }
.awb-footer-brand { display: flex; align-items: center; gap: 5px; font-weight: 600; }
.awb-footer-brand .awb-icon { color: var(--awb-brand); }
.awb-footer-meta { text-align: right; }

@container (max-width: 1020px) {
  .awb-grid-2, .awb-ledger-grid, .awb-workbench-grid, .awb-market-layout { grid-template-columns: minmax(0, 1fr); }
  .awb-baseline-card { position: static; }
  .awb-ledger-result { padding-left: 0; border-left: 0; padding-top: 13px; border-top: 1px dashed var(--awb-line); }
  .awb-hero { flex-direction: column; gap: 18px; }
  .awb-hero-side { width: 100%; flex: auto; gap: 11px; }
  .awb-hero-actions { justify-content: flex-start; }
  .awb-hero-metrics { grid-template-columns: repeat(4, minmax(0, 1fr)); }
  .awb-files-card { max-height: none; }
  .awb-file-list { max-height: 300px; }
}

@container (max-width: 760px) {
  .awb-shell { padding: 12px 12px 22px; gap: 12px; }
  .awb-hero { padding: 19px 16px; border-radius: 17px; }
  .awb-brandline { align-items: flex-start; gap: 11px; }
  .awb-hero-lead { font-size: 12px; }
  .awb-hero-metrics { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .awb-tabs { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .awb-tab:last-child:nth-child(odd) { grid-column: 1 / -1; }
  .awb-sec-intro-grid { grid-template-columns: minmax(0, 1fr); }
  .awb-sec-controls { grid-template-columns: minmax(0, 1fr); }
  .awb-sec-domain-chips { justify-content: flex-start; max-width: 100%; }
  .awb-tab-hint { display: none; }
  .awb-tab { min-height: 50px; }
  .awb-card { padding: 14px 14px; border-radius: 15px; }
  .awb-stat-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .awb-layer-row { grid-template-columns: repeat(3, minmax(0, 1fr)); }
  .awb-market-grid { grid-template-columns: minmax(0, 1fr); }
  .awb-toggle-grid { grid-template-columns: minmax(0, 1fr); }
  .awb-panel-head { align-items: flex-start; }
  .awb-ledger-head { gap: 10px; }
  .awb-budget-box { width: 100%; max-width: 190px; }
  .awb-editor { min-height: 320px; }
  .awb-editor-empty { min-height: 300px; }
  .awb-footer-meta { text-align: left; }
}

@container (max-width: 500px) {
  .awb-tabs { gap: 4px; padding: 4px; }
  .awb-tab { padding: 7px; gap: 6px; }
  .awb-tab-icon { width: 27px; height: 27px; border-radius: 8px; }
  .awb-tab-label { font-size: 12px; }
  .awb-tab-badge { display: none; }
  .awb-search-row { align-items: stretch; flex-direction: column; }
  .awb-search-row > .awb-btn { width: 100%; }
  .awb-verdict-top { flex-direction: column; }
  .awb-verdict-score { text-align: left; }
  .awb-layer-row { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .awb-editor-title-row { flex-wrap: wrap; }
  .awb-hero-title { font-size: 26px; }
  .awb-sec-score { font-size: 46px; }
  .awb-sec-control-top { flex-wrap: wrap; }
}

@media (prefers-reduced-motion: reduce) {
  .awb-root *, .awb-root *::before, .awb-root *::after {
    animation-duration: 0.001ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.001ms !important;
  }
}
`;

      function installStyle() {
        if (typeof document === 'undefined' || !document.head) return () => {};
        const existing = document.getElementById('allways-reconcile-board-style');
        const style = existing || document.createElement('style');
        style.id = 'allways-reconcile-board-style';
        style.textContent = CSS_TEXT;
        if (!existing) document.head.appendChild(style);
        return () => { if (style.parentNode) style.parentNode.removeChild(style); };
      }

      return {
        inject: ['slots', 'locale'],
        apply(ctx) {
          const locale = ctx.locale;
          const label = () => {
            try {
              const snapshot = locale && typeof locale.getSnapshot === 'function' ? locale.getSnapshot() : null;
              return snapshot && String(snapshot.active || '').toLowerCase().startsWith('zh') ? '全对账台' : 'AllWays Board';
            } catch { return 'AllWays Board'; }
          };
          if (typeof ctx.effect === 'function') ctx.effect(installStyle);
          else installStyle();
          ctx.slots.inject('conversation.view', () => ctx.slots.register({
            name: 'conversation.view',
            id: 'allways-board',
            order: 40,
            label,
          }, function AllWaysBoardView({ sessionId }) {
            return h(Board, { sessionId, locale });
          }));
        },
      };
    },
  });
})();
