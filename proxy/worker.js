// Dribbble + Behance live search for the hosted site, via the Brave Search API.
// Neither platform offers a public search API, and Brave can't be called from a browser (no CORS,
// and the key must stay secret), so this Cloudflare Worker (free plan) does the call:
//   GET /design?q=command+palette+ui&sites=dribbble.com,behance.net
// It holds BRAVE_API_KEY as a Worker secret, answers only the site's own origins, paces calls for
// Brave's free tier (1/s), and caches each answer at the edge for 12 hours to save quota.
const SITES = new Set(['dribbble.com', 'behance.net', 'pinterest.com', 'awwwards.com', 'mobbin.com', 'land-book.com', 'lapa.ninja', 'godly.website']);
const API_DEFAULT = 'https://api.search.brave.com/res/v1/images/search';
const sleep = ms => new Promise(r => setTimeout(r, ms));

function corsFor(req, env) {
  const origin = req.headers.get('origin') || '';
  const allowed = String(env.ALLOWED_ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean);
  const ok = allowed.includes('*') || allowed.includes(origin);
  return { ok, headers: { 'access-control-allow-origin': ok ? origin || '*' : 'null', 'access-control-allow-methods': 'GET, OPTIONS', vary: 'origin' } };
}
const json = (body, status, headers, maxAge = 0) => new Response(JSON.stringify(body), {
  status, headers: { 'content-type': 'application/json', 'cache-control': maxAge ? `public, max-age=${maxAge}` : 'no-store', ...headers },
});

async function brave(q, site, env) {
  const url = `${env.BRAVE_IMAGES_URL || API_DEFAULT}?q=${encodeURIComponent(`${q} site:${site}`)}&count=${+env.BRAVE_COUNT || 40}&safesearch=strict`;
  for (let attempt = 0; attempt < 2; attempt++) {
    const r = await fetch(url, { headers: { 'x-subscription-token': env.BRAVE_API_KEY, accept: 'application/json' } });
    if (r.status === 429 && attempt === 0) { await sleep(1100); continue; }
    if (!r.ok) throw new Error(`brave ${r.status}`);
    const d = await r.json();
    // Only what the site renders: page, image, size, title.
    return (d.results || []).map(x => ({ title: x.title, url: x.url, description: x.description || '', properties: { url: x.properties?.url, width: x.properties?.width, height: x.properties?.height }, thumbnail: { src: x.thumbnail?.src } }));
  }
  throw new Error('brave 429');
}

export default {
  async fetch(req, env, ctx) {
    const cors = corsFor(req, env);
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors.headers });
    if (!cors.ok) return json({ error: 'origin not allowed' }, 403, cors.headers);
    const url = new URL(req.url);
    if (url.pathname !== '/design' || req.method !== 'GET') return json({ error: 'not found' }, 404, cors.headers);
    if (!env.BRAVE_API_KEY) return json({ error: 'BRAVE_API_KEY not set on the worker' }, 503, cors.headers);
    const q = (url.searchParams.get('q') || '').replace(/\s+/g, ' ').trim().toLowerCase().slice(0, 120);
    const sites = [...new Set((url.searchParams.get('sites') || 'dribbble.com,behance.net').split(','))].filter(s => SITES.has(s)).sort().slice(0, 3);
    if (q.length < 2 || !sites.length) return json({ error: 'bad request' }, 400, cors.headers);

    // One cache entry per (query, sites), shared by every visitor.
    const key = new Request(`https://cache.patternhunt/design?q=${encodeURIComponent(q)}&sites=${sites.join(',')}`);
    const cache = caches.default;
    const hit = await cache.match(key);
    if (hit) return new Response(hit.body, { status: 200, headers: { ...Object.fromEntries(hit.headers), ...cors.headers, 'x-cache': 'hit' } });

    const results = {}, errors = {};
    const gap = env.BRAVE_GAP_MS == null ? 1050 : +env.BRAVE_GAP_MS;
    for (const [i, site] of sites.entries()) {
      if (i && gap) await sleep(gap); // free tier: one request per second
      try { results[site] = await brave(q, site, env); } catch (e) { errors[site] = String(e.message || e); }
    }
    if (!Object.keys(results).length) return json({ error: Object.values(errors)[0] || 'no results', errors }, 502, cors.headers);
    const body = { q, results, errors };
    if (!Object.keys(errors).length) ctx.waitUntil(cache.put(key, json(body, 200, {}, 43200)));
    return json(body, 200, cors.headers);
  },
};
