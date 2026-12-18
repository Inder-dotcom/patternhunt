// Patternhunt search proxy: a Cloudflare Worker (free plan) between the site and search APIs.
// Browsers can't call those APIs (no CORS, and keys must stay secret), so this worker does, for
// fixed groups of high-craft sources:
//   boards     Pinterest, Savee, Cosmos: what designers save
//   shots      Dribbble, Behance: designers' own work
//   libraries  Mobbin, Refero, Page Flows…: screens captured from shipped apps
//   galleries  Awwwards, Godly, Land-book, Siteinspire…: award-level websites
//   flagship   the products known for their craft (Linear, Notion, Airtable, Attio, Raycast…): their own
//              pages show the pattern as shipped, at the bar set by their teams
//   web        anywhere (stock-photo sites excluded)
//
//   GET /web?q=onboarding+ui&group=boards[&alt=…]  → { q, group, items: [{ src, desc, site, page, title }] }
//   (alt: a second phrasing, tried only when the first finds next to nothing: search is literal.)
//   GET /design?q=…&sites=dribbble.com,…   → the earlier per-site shape, still served
//
// Search runs on Tavily (free: 1,000 searches a month, TAVILY_API_KEY) or Brave (BRAVE_API_KEY).
// The worker answers only the site's own origins, caches every answer at the edge for 12 hours,
// and stops paid-for calls past a daily budget (DAILY_SEARCHES, default 100) so the monthly
// allowance can't be drained in a day. Cached answers keep working past the budget.
const GROUPS = {
  boards: ['pinterest.com', 'savee.com', 'savee.it', 'cosmos.so'],
  shots: ['dribbble.com', 'behance.net'],
  libraries: ['mobbin.com', 'refero.design', 'pageflows.com', 'screensdesign.com', 'nicelydone.club', 'saasinterface.com', 'uxarchive.com'],
  galleries: ['awwwards.com', 'godly.website', 'land-book.com', 'siteinspire.com', 'minimal.gallery', 'lapa.ninja', 'onepagelove.com', 'saaspo.com', 'cssdesignawards.com', 'httpster.net', 'refero.design'],
  flagship: ['linear.app', 'notion.com', 'figma.com', 'framer.com', 'vercel.com', 'v0.app', 'stripe.com', 'raycast.com', 'arc.net', 'diabrowser.com',
    'superhuman.com', 'airtable.com', 'attio.com', 'clay.com', 'coda.io', 'rows.com', 'equals.com', 'hex.tech', 'retool.com', 'quadratic.ai',
    'paradigmai.com', 'folk.app', 'craft.do', 'tana.inc', 'granola.ai', 'mem.ai', 'reflect.app', 'superlist.com', 'height.app', 'plane.so',
    'cal.com', 'amie.so', 'cursor.com', 'replit.com', 'lovable.dev', 'warp.dev', 'zed.dev', 'claude.com', 'anthropic.com', 'openai.com',
    'chatgpt.com', 'perplexity.ai', 'pitch.com', 'tldraw.com', 'miro.com', 'whimsical.com', 'spline.design', 'rive.app', 'krea.ai', 'runwayml.com',
    'mercury.com', 'ramp.com', 'brex.com', 'loom.com', 'intercom.com', 'front.com', 'shortwave.com', 'todoist.com', 'readwise.io', 'jitter.video'],
  web: [],
};
const SITES = new Set(Object.values(GROUPS).flat());
// Never useful as interface inspiration: stock photography and template marketplaces.
const EXCLUDE = ['shutterstock.com', 'istockphoto.com', 'gettyimages.com', 'alamy.com', 'dreamstime.com', 'depositphotos.com', '123rf.com', 'vecteezy.com', 'freepik.com', 'stock.adobe.com', 'canva.com', 'themeforest.net', 'envato.com', 'creativemarket.com', 'pngtree.com', 'pngwing.com'];
const TAVILY_DEFAULT = 'https://api.tavily.com/search';
const BRAVE_DEFAULT = 'https://api.search.brave.com/res/v1/images/search';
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

/** Which source an image belongs to, by its host: i.pinimg.com is Pinterest, cdn.dribbble.com Dribbble. */
function siteOf(u, sites) {
  let h = '';
  try { h = new URL(u).hostname.replace(/^www\./, ''); } catch { return ''; }
  if (/(^|\.)pinimg\.com$/.test(h)) return 'pinterest.com';
  for (const s of sites) {
    const brand = s.split('.')[0];
    if (h === s || h.endsWith(`.${s}`) || (brand.length > 4 && h.includes(brand))) return s;
  }
  return sites.length ? '' : h.split('.').slice(-2).join('.');
}
const words = s => new Set(String(s || '').toLowerCase().match(/[a-z0-9]{3,}/g) || []);
function overlap(a, b) {
  const A = words(a), B = words(b);
  if (!A.size || !B.size) return 0;
  let n = 0; for (const w of A) if (B.has(w)) n++;
  return n / Math.min(A.size, B.size);
}

/** One Tavily search over a group: its images (with descriptions), each tied to the page it most likely came from. */
async function tavily(q, sites, env, anyHost = false) {
  const body = { query: q, search_depth: 'basic', max_results: 20, include_images: true, include_image_descriptions: true };
  if (sites.length) body.include_domains = sites; else body.exclude_domains = EXCLUDE;
  const r = await fetch(env.TAVILY_URL || TAVILY_DEFAULT, {
    method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${env.TAVILY_API_KEY}` }, body: JSON.stringify(body),
  });
  if (!r.ok) throw new Error(`tavily ${r.status}`);
  const d = await r.json();
  const pages = (d.results || []).map(p => ({ url: p.url, title: p.title || '', text: `${p.title || ''} ${String(p.content || '').slice(0, 400)}`, site: siteOf(p.url, sites) }));
  const out = [];
  for (const im of d.images || []) {
    const src = typeof im === 'string' ? im : im.url, desc = typeof im === 'string' ? '' : im.description || '';
    if (!src || EXCLUDE.some(x => src.includes(x))) continue;
    let site = siteOf(src, sites);
    // Product sites serve their images from CDNs (Contentful, Framer, Webflow): the page says whose they are.
    if (sites.length && !site && !anyHost) continue;
    let page = null, best = 0.25;
    for (const p of pages) if (!site || p.site === site) { const o = overlap(desc, p.text); if (o > best) { best = o; page = p; } }
    if (!site && page) site = page.site;
    out.push({ src, desc, site, page: page?.url || null, title: page?.title || '' });
  }
  return out;
}

/** Brave image search, one call per site, paced for its one-request-a-second limit. */
async function brave(q, site, env) {
  const url = `${env.BRAVE_IMAGES_URL || BRAVE_DEFAULT}?q=${encodeURIComponent(site ? `${q} site:${site}` : q)}&count=${+env.BRAVE_COUNT || 40}&safesearch=strict`;
  for (let attempt = 0; attempt < 2; attempt++) {
    const r = await fetch(url, { headers: { 'x-subscription-token': env.BRAVE_API_KEY, accept: 'application/json' } });
    if (r.status === 429 && attempt === 0) { await sleep(1100); continue; }
    if (!r.ok) throw new Error(`brave ${r.status}`);
    const d = await r.json();
    return (d.results || []).map(x => ({ title: x.title, url: x.url, description: x.description || '', properties: { url: x.properties?.url, width: x.properties?.width, height: x.properties?.height }, thumbnail: { src: x.thumbnail?.src } }));
  }
  throw new Error('brave 429');
}

/** Spends one search from today's budget, or says the budget is used up. Counted per edge location. */
async function spend(env, cache) {
  const cap = env.DAILY_SEARCHES == null ? 100 : +env.DAILY_SEARCHES;
  if (!cap) return true;
  const key = new Request(`https://cache.patternhunt/budget/${new Date().toISOString().slice(0, 10)}`);
  const hit = await cache.match(key);
  const used = hit ? +(await hit.text()) || 0 : 0;
  if (used >= cap) return false;
  await cache.put(key, new Response(String(used + 1), { headers: { 'cache-control': 'public, max-age=90000' } }));
  return true;
}

export default {
  async fetch(req, env, ctx) {
    const cors = corsFor(req, env);
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors.headers });
    if (!cors.ok) return json({ error: 'origin not allowed' }, 403, cors.headers);
    const url = new URL(req.url);
    if (!['/web', '/design'].includes(url.pathname) || req.method !== 'GET') return json({ error: 'not found' }, 404, cors.headers);
    if (!env.TAVILY_API_KEY && !env.BRAVE_API_KEY) return json({ error: 'TAVILY_API_KEY not set on the worker' }, 503, cors.headers);
    const q = (url.searchParams.get('q') || '').replace(/\s+/g, ' ').trim().toLowerCase().slice(0, 120);
    if (q.length < 2) return json({ error: 'bad request' }, 400, cors.headers);
    const web = url.pathname === '/web';
    const group = url.searchParams.get('group') || 'web';
    if (web && !(group in GROUPS)) return json({ error: 'unknown group' }, 400, cors.headers);
    const sites = web ? GROUPS[group] : [...new Set((url.searchParams.get('sites') || 'dribbble.com,behance.net').split(','))].filter(s => SITES.has(s)).sort().slice(0, 3);
    if (!web && !sites.length) return json({ error: 'bad request' }, 400, cors.headers);

    // One cache entry per question, shared by every visitor.
    const alt = (url.searchParams.get('alt') || '').replace(/\s+/g, ' ').trim().toLowerCase().slice(0, 120);
    const key = new Request(`https://cache.patternhunt${url.pathname}?q=${encodeURIComponent(q)}&alt=${encodeURIComponent(alt)}&${web ? `group=${group}` : `sites=${sites.join(',')}`}&v=2`);
    const cache = caches.default;
    const hit = await cache.match(key);
    if (hit) return new Response(hit.body, { status: 200, headers: { ...Object.fromEntries(hit.headers), ...cors.headers, 'x-cache': 'hit' } });
    if (!(await spend(env, cache))) return json({ error: 'daily search budget used up: cached searches still work, new ones resume tomorrow' }, 429, cors.headers);

    let body;
    if (web) {
      if (!env.TAVILY_API_KEY) return json({ error: 'site groups need TAVILY_API_KEY' }, 503, cors.headers);
      try {
        const anyHost = group === 'flagship';
        let items = await tavily(q, sites, env, anyHost), used = q;
        if (items.length < 2 && alt && alt !== q && await spend(env, cache)) { const more = await tavily(alt, sites, env, anyHost); if (more.length > items.length) { items = more; used = alt; } }
        body = { q: used, group, items };
      } catch (e) { return json({ error: String(e.message || e) }, 502, cors.headers); }
    } else {
      const results = Object.fromEntries(sites.map(s => [s, []])), errors = {};
      if (env.TAVILY_API_KEY) {
        try {
          for (const it of await tavily(q, sites, env)) results[it.site]?.push({ title: it.title || it.desc.slice(0, 120) || q, url: it.page || it.src, description: it.desc, properties: { url: it.src }, thumbnail: { src: it.src } });
        } catch (e) { errors.tavily = String(e.message || e); }
      } else {
        const gap = env.BRAVE_GAP_MS == null ? 1050 : +env.BRAVE_GAP_MS;
        for (const [i, site] of sites.entries()) {
          if (i && gap) await sleep(gap);
          try { results[site] = await brave(q, site, env); } catch (e) { errors[site] = String(e.message || e); }
        }
      }
      if (Object.keys(errors).length && !Object.values(results).some(r => r.length)) return json({ error: Object.values(errors)[0], errors }, 502, cors.headers);
      body = { q, results, errors };
    }
    ctx.waitUntil(cache.put(key, json(body, 200, {}, 43200)));
    return json(body, 200, cors.headers);
  },
};
