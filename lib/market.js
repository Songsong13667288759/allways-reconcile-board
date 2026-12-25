// Read-only public catalog search. Installation itself stays in DSH Market,
// so the two surfaces never compete over profile package management.
// Try more than one public mirror: a CDN edge can refuse a connection while
// another mirror for the same immutable npm release stays healthy.
const INDEX_SOURCES = [
  { label: 'unpkg', url: 'https://unpkg.com/dsh-plugin-catalog/index.json' },
  { label: 'jsDelivr', url: 'https://cdn.jsdelivr.net/npm/dsh-plugin-catalog/index.json' },
];
const CACHE_TTL = 10 * 60 * 1000;
const MAX_CACHE_BYTES = 32 * 1024 * 1024;

let cache = { at: 0, index: null, promise: null, source: '' };

function describeError(err) {
  const cause = err?.cause?.code || err?.cause?.message;
  return cause ? `${err.message || err} (${cause})` : String(err?.message || err);
}

async function loadIndex(force = false) {
  if (!force && cache.index && Date.now() - cache.at < CACHE_TTL) return cache.index;
  if (cache.promise) return cache.promise;
  cache.promise = (async () => {
    const failures = [];
    for (const source of INDEX_SOURCES) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 25000);
      try {
        const response = await fetch(source.url, {
          signal: controller.signal,
          headers: { accept: 'application/json', 'user-agent': 'allways-reconcile-board/6.0.0 (read-only catalog search)' },
        });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const contentLength = Number(response.headers.get('content-length') || 0);
        if (contentLength > MAX_CACHE_BYTES) throw new Error('catalog is unexpectedly large');
        const text = await response.text();
        if (text.length > MAX_CACHE_BYTES) throw new Error('catalog body is unexpectedly large');
        const data = JSON.parse(text);
        if (!data || !Array.isArray(data.plugins)) throw new Error('format changed (no plugins array)');
        cache = { at: Date.now(), index: data.plugins, promise: null, source: source.label };
        return cache.index;
      } catch (err) {
        failures.push(`${source.label}: ${err?.name === 'AbortError' ? 'timed out' : describeError(err)}`);
      } finally {
        clearTimeout(timer);
      }
    }
    cache.promise = null;
    throw new Error(`Could not reach a public plugin catalog (${failures.join('; ')}).`);
  })();
  return cache.promise;
}

function matchText(entry, needle) {
  if (!needle) return true;
  const description = entry.description || {};
  const haystack = [
    entry.name, entry.title, description.en, description.zh,
    ...(entry.metadata?.keywords || []), entry.metadata?.category,
  ].filter(Boolean).join(' ').toLowerCase();
  return needle.toLowerCase().split(/\s+/).filter(Boolean).every((piece) => haystack.includes(piece));
}

function toResult(entry) {
  const version = Array.isArray(entry.versions) && entry.versions.length > 0 ? entry.versions[entry.versions.length - 1]?.version : '';
  return {
    name: entry.name,
    title: entry.title || entry.name,
    description: entry.description || {},
    homepage: entry.homepage || '',
    repository: entry.repository?.url || '',
    category: entry.metadata?.category || '',
    keywords: Array.isArray(entry.metadata?.keywords) ? entry.metadata.keywords.slice(0, 6) : [],
    version: version || '',
    stars: entry.metadata?.sortKeys?.github_stars || 0,
    downloads: entry.metadata?.sortKeys?.downloads_30d || 0,
  };
}

export async function searchPublicMarket({ query = '', limit = 24 } = {}) {
  const started = Date.now();
  try {
    const index = await loadIndex(false);
    const needle = String(query || '').trim().slice(0, 100);
    const max = Math.max(1, Math.min(40, Number(limit) || 24));
    const matches = index.filter((entry) => matchText(entry, needle));
    const ranked = needle
      ? matches.slice().sort((a, b) => (b.metadata?.sortKeys?.downloads_30d || 0) - (a.metadata?.sortKeys?.downloads_30d || 0))
      : matches.slice().sort((a, b) => (b.metadata?.sortKeys?.downloads_30d || 0) - (a.metadata?.sortKeys?.downloads_30d || 0));
    return {
      ok: true,
      query: needle,
      total: matches.length,
      results: ranked.slice(0, max).map(toResult),
      elapsedMs: Date.now() - started,
      source: `dsh-plugin-catalog via ${cache.source || 'public mirror'} (read-only)`,
      note: 'Install and update in DSH Market. This hub never edits your profile.',
    };
  } catch (err) {
    return { ok: false, error: String(err.message || err), query: String(query || '').slice(0, 100), results: [], elapsedMs: Date.now() - started };
  }
}
