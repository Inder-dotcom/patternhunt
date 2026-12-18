// Patternhunt search proxy: a Cloudflare Worker (free plan) between the site and search APIs.
// Browsers can't call those APIs (no CORS, and keys must stay secret), so this worker does, for
// fixed groups of high-craft sources:
//   boards     Pinterest, Savee, Cosmos: what designers save
//   shots      Dribbble, Behance: designers' own work
//   libraries  Mobbin, Refero, Page Flows…: screens captured from shipped apps
//   galleries  Awwwards, Godly, Land-book, Siteinspire…: award-level websites
//   flagship   the products known for their craft (Linear, Notion, Airtable, Attio, Raycast…): their own
//              pages show the pattern as shipped, at the bar set by their teams
//   kits       component kits whose previews are the interaction itself (21st.dev, Aceternity, Magic UI…)
//   motion     interaction and motion showcases (Design Spells, 60fps, Spotted in Prod, Codrops, Rive…)
//   launches   what launched in the last month (Product Hunt, Peerlist, Uneed, BetaList…): search results only
//   systems    the design systems of the teams that set the bar (Material 3, Fluent 2, Carbon, Atlassian, Polaris,
//              Primer, Spectrum, Salesforce Lightning, Palantir Blueprint, AWS Cloudscape, Apple HIG, NASA, GOV.UK…),
//              where each component is shown as its makers mean it, and the Component Gallery across them
//   ai-systems the AI and agentic pattern libraries (Cloudscape gen-AI, Carbon for AI, Atlassian Rovo, GitLab Duo,
//              Microsoft HAX and Copilot, Salesforce Agentforce, Palantir AIP, Google PAIR, Shape of AI…)
//   motion-systems  the design systems' motion guidance (Material 3 Expressive, Carbon, Fluent 2, Atlassian, Apple…)
//   web        anywhere (stock-photo sites excluded)
//   products   a feature as shipped, on the product's own pages: the site names the products known for the
//              pattern (?sites=notion.com,airtable.com…) and each page's pictures come with their alt text and
//              the heading and words around them, what the page itself says each one shows
//
//   GET /web?q=onboarding+ui&group=boards[&alt=…]  → { q, group, items: [{ src, desc, site, page, title }], pages: [{ url, title }][, since] }
//   GET /web?q=ai+autofill+column&group=products&sites=notion.com,airtable.com
//       → { q, group, sites, pages: [{ url, title, images }], items: [{ src, desc, alt, heading, near, site, page, title }] }
//   (alt: a second phrasing, tried only when the first finds next to nothing: search is literal.)
//   GET /videos?q=notion+ai+autofill  → { q, items: [{ id, title, desc, channel, published, poster, duration, views }] }
//   GET /brief?q=latest+ai+video+editor&read=Code+editor  → { q, brief: { pattern, also, where, show, evidence, parser_ok, style,
//       surface, motion, component, products: [{ brand, site, feature }], search }, model }
//       A language model's read of the ask (Workers AI, free: 10,000 neurons a day), kept 30 days at the edge.
//       YouTube (YOUTUBE_API_KEY, free: 100 searches a day), kept a week at the edge: official demos of shipped features.
//   GET /design?q=…&sites=dribbble.com,…   → the earlier per-site shape, still served
//
// Search runs on Tavily (free: 1,000 searches a month, TAVILY_API_KEY) or Brave (BRAVE_API_KEY).
// The worker answers only the site's own origins, caches every answer at the edge for 12 hours,
// and stops paid-for calls past a daily budget (DAILY_SEARCHES, default 400) so the monthly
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
    'mercury.com', 'ramp.com', 'brex.com', 'loom.com', 'intercom.com', 'front.com', 'shortwave.com', 'todoist.com', 'readwise.io', 'jitter.video',
    'palantir.com'],
  kits: ['21st.dev', 'aceternity.com', 'magicui.design', 'reactbits.dev', 'ui.shadcn.com', 'motion-primitives.com', 'animata.design', 'cult-ui.com',
    'originui.com', 'uiverse.io', 'hover.dev', 'skiper-ui.com', 'ui8.net', 'untitledui.com'],
  motion: ['designspells.com', '60fps.design', 'spottedinprod.com', 'uisources.com', 'tympanus.net', 'saasframe.io', 'lottiefiles.com', 'rive.app',
    'codepen.io', 'rauno.me', 'emilkowal.ski', 'motion.dev'],
  launches: ['producthunt.com', 'peerlist.io', 'uneed.best', 'betalist.com', 'microlaunch.net', 'launchingnext.com', 'theresanaiforthat.com'],
  systems: ['component.gallery', 'm3.material.io', 'fluent2.microsoft.design', 'carbondesignsystem.com', 'atlassian.design', 'polaris.shopify.com',
    'primer.style', 'spectrum.adobe.com', 'lightningdesignsystem.com', 'blueprintjs.com', 'cloudscape.design', 'developer.apple.com', 'design.gitlab.com',
    'experience.sap.com', 'paste.twilio.design', 'eui.elastic.co', 'designsystem.digital.gov', 'nasa.github.io', 'design-system.service.gov.uk'],
  'ai-systems': ['cloudscape.design', 'carbondesignsystem.com', 'atlassian.design', 'design.gitlab.com', 'microsoft.design', 'learn.microsoft.com',
    'microsoft.com', 'lightningdesignsystem.com', 'architect.salesforce.com', 'palantir.com', 'pair.withgoogle.com', 'developer.apple.com', 'primer.style',
    'experience.sap.com', 'shapeof.ai', 'aiuxplayground.com'],
  'motion-systems': ['m3.material.io', 'carbondesignsystem.com', 'fluent2.microsoft.design', 'atlassian.design', 'developer.apple.com', 'spectrum.adobe.com',
    'polaris.shopify.com', 'lightningdesignsystem.com', 'design.gitlab.com'],
  web: [],
};
// Groups whose pictures live on CDNs named for nobody (imgix, CloudFront, Supabase): the page says whose they are.
// (Design systems serve their pictures from Contentful, Google's and Sanity's CDNs too.)
const ANY_HOST = new Set(['flagship', 'kits', 'motion', 'launches', 'systems', 'ai-systems', 'motion-systems']);
// Groups that only want what is new: Tavily's time range (retried without it if refused).
const RECENT = { launches: 'month' };
const SITES = new Set(Object.values(GROUPS).flat());
const DOMAIN = /^[a-z0-9-]+(\.[a-z0-9-]+)+$/;
// Never useful as interface inspiration: stock photography and template marketplaces.
const EXCLUDE = ['shutterstock.com', 'istockphoto.com', 'gettyimages.com', 'alamy.com', 'dreamstime.com', 'depositphotos.com', '123rf.com', 'vecteezy.com', 'freepik.com', 'stock.adobe.com', 'canva.com', 'themeforest.net', 'envato.com', 'creativemarket.com', 'pngtree.com', 'pngwing.com'];
import { pageImages } from './pages.js';
import { BRIEF_MODELS, briefMessages, readBrief } from './brief.js';
import { Index } from './store.js';
import { understand } from '../lib/intent.js';
import { askKeys } from '../lib/signals.js';
// The index and feedback store (a SQLite Durable Object): see store.js.
export { Index };

const TAVILY_DEFAULT = 'https://api.tavily.com/search';
const BRAVE_DEFAULT = 'https://api.search.brave.com/res/v1/images/search';
const sleep = ms => new Promise(r => setTimeout(r, ms));

// Read-only index routes also answer the Figma plugin, whose frame has no origin of its own ("null").
const OPEN_READS = new Set(['/recall', '/suggest']);
function corsFor(req, env) {
  const origin = req.headers.get('origin') || '';
  const allowed = String(env.ALLOWED_ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean);
  const open = origin === 'null' && req.method !== 'POST' && OPEN_READS.has(new URL(req.url).pathname);
  const ok = allowed.includes('*') || allowed.includes(origin) || open;
  return { ok, headers: { 'access-control-allow-origin': ok ? origin || '*' : 'null', 'access-control-allow-methods': 'GET, POST, OPTIONS', 'access-control-allow-headers': 'content-type', vary: 'origin' } };
}
const json = (body, status, headers, maxAge = 0) => new Response(JSON.stringify(body), {
  status, headers: { 'content-type': 'application/json', 'cache-control': maxAge ? `public, max-age=${maxAge}` : 'no-store', ...headers },
});

/** Which source an image belongs to, by its host: i.pinimg.com is Pinterest, cdn.dribbble.com Dribbble. */
function siteOf(u, sites) {
  let h = '';
  try { h = new URL(u).hostname.replace(/^www\./, ''); } catch { return ''; }
  if (/(^|\.)pinimg\.com$/.test(h)) return 'pinterest.com';
  if (/^ph-(files|static)\.imgix\.net$/.test(h) && (!sites.length || sites.includes('producthunt.com'))) return 'producthunt.com';
  // The site itself first (learn.microsoft.com is Microsoft Learn's, not Microsoft Design's), then a brand in the host.
  for (const s of sites) if (h === s || h.endsWith(`.${s}`)) return s;
  for (const s of sites) {
    const brand = s.split('.')[0];
    // (A brand that's a plain word, "developer" of developer.apple.com or "design" of design.gitlab.com, names nobody's host.)
    if (brand.length > 4 && !PLAIN.has(brand) && h.includes(brand)) return s;
  }
  return sites.length ? '' : h.split('.').slice(-2).join('.');
}
const PLAIN = new Set(['developer', 'design', 'learn', 'component', 'experience', 'architect', 'paste', 'docs', 'support']);
const words = s => new Set(String(s || '').toLowerCase().match(/[a-z0-9]{3,}/g) || []);
function overlap(a, b) {
  const A = words(a), B = words(b);
  if (!A.size || !B.size) return 0;
  let n = 0; for (const w of A) if (B.has(w)) n++;
  return n / Math.min(A.size, B.size);
}

async function tavilyCall(body, env) {
  const r = await fetch(env.TAVILY_URL || TAVILY_DEFAULT, {
    method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${env.TAVILY_API_KEY}` }, body: JSON.stringify(body),
  });
  if (!r.ok) throw new Error(`tavily ${r.status}`);
  return r.json();
}

/** The search's own pictures (described for the search), each tied to the page it most likely came from. */
function searchImages(d, sites, anyHost) {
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

/** One Tavily search over a group: its images (with descriptions), each tied to the page it most likely came from. */
async function tavily(q, sites, env, { anyHost = false, recent = null } = {}) {
  const body = { query: q, search_depth: 'basic', max_results: 20, include_images: true, include_image_descriptions: true };
  if (sites.length) body.include_domains = sites; else body.exclude_domains = EXCLUDE;
  if (recent) body.time_range = recent;
  let d;
  try { d = await tavilyCall(body, env); } catch (e) {
    // A plan or API version without time ranges: the same search, any date.
    if (!recent || !/ 4(00|22)$/.test(String(e.message))) throw e;
    delete body.time_range; d = await tavilyCall(body, env);
  }
  // The pages found too (a launch board's page names its product even when no picture was tied to it).
  const pages = (d.results || []).slice(0, 20).map(p => ({ url: p.url, title: String(p.title || '').slice(0, 120) }));
  return { items: searchImages(d, sites, anyHost), pages, since: body.time_range || null };
}

/**
 * The site's own SearXNG (open-source metasearch, self-hosted for free: see searxng/README.md): image search
 * across Bing, Google and DuckDuckGo with no quota. Its pictures come with their page and title, not a
 * description, so they are matched on those. Large groups are searched in parallel batches of sites.
 */
async function searx(q, sites, env, { recent = null } = {}) {
  const batches = sites.length ? Array.from({ length: Math.ceil(sites.length / 6) }, (_, i) => sites.slice(i * 6, i * 6 + 6)) : [[]];
  const headers = { accept: 'application/json' };
  if (env.SEARXNG_TOKEN) headers.authorization = `Bearer ${env.SEARXNG_TOKEN}`;
  const one = async group => {
    const u = new URL('search', env.SEARXNG_URL.replace(/\/?$/, '/'));
    u.searchParams.set('q', group.length ? `${q} (${group.map(x => `site:${x}`).join(' OR ')})` : q);
    u.searchParams.set('categories', 'images'); u.searchParams.set('format', 'json'); u.searchParams.set('safesearch', '1'); u.searchParams.set('language', 'en');
    if (recent) u.searchParams.set('time_range', recent);
    const r = await fetch(u, { headers, signal: AbortSignal.timeout(12000) });
    if (!r.ok) throw new Error(`searxng ${r.status}`);
    return (await r.json()).results || [];
  };
  const lists = await Promise.allSettled(batches.map(one));
  if (lists.every(l => l.status === 'rejected')) throw lists[0].reason;
  const items = [], pages = [], seen = new Set(), seenPage = new Set();
  for (const l of lists) for (const x of l.status === 'fulfilled' ? l.value : []) {
    let src = String(x.img_src || x.thumbnail_src || '');
    if (src.startsWith('//')) src = `https:${src}`;
    const page = String(x.url || '');
    if (!/^https:\/\//.test(src) || seen.has(src) || EXCLUDE.some(e => src.includes(e) || page.includes(e))) continue;
    const site = siteOf(page, sites) || siteOf(src, sites);
    if (sites.length && !site) continue;
    seen.add(src);
    const title = String(x.title || '').replace(/\s+/g, ' ').trim().slice(0, 160);
    items.push({ src, desc: '', alt: title, site, page: page || null, title });
    if (page && !seenPage.has(page)) { seenPage.add(page); pages.push({ url: page, title: title.slice(0, 120) }); }
  }
  return { items: items.slice(0, 48), pages: pages.slice(0, 20), since: recent };
}

/** A feature on the products' own pages: every page's pictures with the page's own words, then the search's described ones. */
async function products(q, sites, env) {
  // One product: its few best pages (help article, feature page). Several: more pages to go round.
  const body = { query: q, search_depth: 'basic', max_results: sites.length === 1 ? 6 : 10, include_images: true, include_image_descriptions: true, include_raw_content: 'markdown', include_domains: sites };
  const d = await tavilyCall(body, env);
  const out = [], seen = new Set(), key = u => u.split(/[?#]/)[0], pages = [];
  for (const p of d.results || []) {
    let n = 0;
    for (const im of pageImages(p.raw_content, p.url)) {
      if (n >= 8 || seen.has(key(im.src))) continue;
      seen.add(key(im.src)); n++;
      out.push({ ...im, desc: '', site: siteOf(p.url, sites), page: p.url, title: p.title || '' });
    }
    pages.push({ url: p.url, title: String(p.title || '').slice(0, 120), images: n });
  }
  for (const im of searchImages(d, sites, true)) if (!seen.has(key(im.src))) { seen.add(key(im.src)); out.push(im); }
  return { items: out.slice(0, 60), pages };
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
async function spend(env, cache, kind = 'search') {
  const caps = { search: [env.DAILY_SEARCHES, 400], video: [env.DAILY_VIDEO_SEARCHES, 80], brief: [env.DAILY_BRIEFS, 120] }[kind];
  const cap = caps[0] == null ? caps[1] : +caps[0];
  if (!cap) return true;
  const key = new Request(`https://cache.patternhunt/budget/${kind === 'search' ? '' : `${kind}/`}${new Date().toISOString().slice(0, 10)}`);
  const hit = await cache.match(key);
  const used = hit ? +(await hit.text()) || 0 : 0;
  if (used >= cap) return false;
  await cache.put(key, new Response(String(used + 1), { headers: { 'cache-control': 'public, max-age=90000' } }));
  return true;
}

async function brief(q, read, env) {
  const messages = briefMessages(q, read);
  let last;
  for (const model of env.BRIEF_MODEL ? [env.BRIEF_MODEL] : BRIEF_MODELS) {
    try {
      const b = readBrief(await env.AI.run(model, { messages, max_tokens: 500, temperature: 0.1 }), EXCLUDE);
      if (b) return { brief: b, model };
      last = new Error('unreadable answer');
    } catch (e) { last = e; }
  }
  throw last || new Error('no model');
}

async function briefRoute(url, env, ctx, cors) {
  if (!env.AI) return json({ error: 'Workers AI not bound to the worker' }, 503, cors.headers);
  const q = (url.searchParams.get('q') || '').replace(/\s+/g, ' ').trim().toLowerCase().slice(0, 160);
  const read = (url.searchParams.get('read') || '').replace(/\s+/g, ' ').trim().slice(0, 160);
  if (q.length < 2) return json({ error: 'bad request' }, 400, cors.headers);
  const key = new Request(`https://cache.patternhunt/brief?q=${encodeURIComponent(q)}&read=${encodeURIComponent(read.toLowerCase())}&v=5`);
  const cache = caches.default;
  const hit = await cache.match(key);
  if (hit) return new Response(hit.body, { status: 200, headers: { ...Object.fromEntries(hit.headers), ...cors.headers, 'x-cache': 'hit' } });
  if (!(await spend(env, cache, 'brief'))) return json({ error: 'daily budget for reading asks used up' }, 429, cors.headers);
  // Kept even if the page stops waiting: the next visitor with this ask gets it at once.
  const work = brief(q, read, env).then(r => ({ q, ...r }));
  ctx.waitUntil(work.then(body => cache.put(key, json(body, 200, {}, 2592000))).catch(() => {}));
  try { return json(await work, 200, cors.headers); } catch (e) { return json({ error: String(e.message || e).slice(0, 200) }, 502, cors.headers); }
}

const YT = 'https://www.googleapis.com/youtube/v3';
const ytSecs = iso => { const m = /PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/.exec(iso || '') || []; return (+m[1] || 0) * 3600 + (+m[2] || 0) * 60 + (+m[3] || 0); };
const unhtml = t => String(t || '').replace(/&(amp|quot|#39|apos|lt|gt);/g, (_, e) => ({ amp: '&', quot: '"', '#39': "'", apos: "'", lt: '<', gt: '>' })[e]);

/** YouTube's embeddable videos for a question, with length and views: one search (100 of the day's 10,000 units) and one stats call (1). */
async function youtube(q, env) {
  const s = await fetch(`${env.YOUTUBE_URL || YT}/search?part=snippet&type=video&maxResults=15&videoEmbeddable=true&safeSearch=strict&relevanceLanguage=en&q=${encodeURIComponent(q)}&key=${env.YOUTUBE_API_KEY}`);
  if (!s.ok) throw new Error(`youtube ${s.status}`);
  const d = await s.json();
  const ids = (d.items || []).map(i => i.id?.videoId).filter(Boolean);
  let stats = {};
  if (ids.length) {
    const v = await fetch(`${env.YOUTUBE_URL || YT}/videos?part=statistics,contentDetails&id=${ids.join(',')}&key=${env.YOUTUBE_API_KEY}`);
    if (v.ok) stats = Object.fromEntries(((await v.json()).items || []).map(x => [x.id, x]));
  }
  return (d.items || []).filter(i => i.id?.videoId).map(i => {
    const id = i.id.videoId, sn = i.snippet || {}, st = stats[id] || {}, th = sn.thumbnails || {};
    return {
      id, title: unhtml(sn.title), desc: unhtml(sn.description).slice(0, 300), channel: unhtml(sn.channelTitle), published: sn.publishedAt || null,
      poster: (th.maxres || th.high || th.medium || th.default || {}).url || `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
      duration: ytSecs(st.contentDetails?.duration), views: +st.statistics?.viewCount || 0,
    };
  });
}

async function videos(url, env, ctx, cors) {
  if (!env.YOUTUBE_API_KEY) return json({ error: 'YOUTUBE_API_KEY not set on the worker' }, 503, cors.headers);
  const q = (url.searchParams.get('q') || '').replace(/\s+/g, ' ').trim().toLowerCase().slice(0, 120);
  if (q.length < 2) return json({ error: 'bad request' }, 400, cors.headers);
  const key = new Request(`https://cache.patternhunt/videos?q=${encodeURIComponent(q)}&v=1`);
  const cache = caches.default;
  const hit = await cache.match(key);
  if (hit) return new Response(hit.body, { status: 200, headers: { ...Object.fromEntries(hit.headers), ...cors.headers, 'x-cache': 'hit' } });
  if (!(await spend(env, cache, 'video'))) return json({ error: 'daily video budget used up: cached searches still work, new ones resume tomorrow' }, 429, cors.headers);
  let body;
  try { body = { q, items: await youtube(q, env) }; } catch (e) { return json({ error: String(e.message || e) }, 502, cors.headers); }
  // Demo videos don't change: a week at the edge.
  ctx.waitUntil(cache.put(key, json(body, 200, {}, 604800)));
  return json(body, 200, cors.headers);
}

// ---------- the index and feedback routes (store.js, in a Durable Object) ----------
const INDEX_ROUTES = /^\/(recall|suggest|insights|ingest|signal|like|boards(\/[a-z0-9]{10})?)$/;
// How long each read is shared at the edge: the index changes by the minute, boards never.
const READ_TTL = { '/recall': 120, '/suggest': 300, '/insights': 300 };
async function indexRoute(req, url, env, ctx, cors) {
  if (!env.INDEX) return json({ error: 'the index is not set up on this proxy' }, 503, cors.headers);
  const path = url.pathname, store = env.INDEX.get(env.INDEX.idFromName('main'));
  const ask = r => store.fetch('https://index/', { method: 'POST', body: JSON.stringify(r) }).then(x => x.json().then(body => ({ status: x.status, body })));
  if (req.method === 'GET') {
    const query = {};
    if (path === '/recall') {
      // By the ask's keys (the site knows them), or by the ask itself (the extension, the Figma plugin).
      const q = (url.searchParams.get('q') || '').trim().slice(0, 120);
      query.keys = q ? askKeys(understand(q)) : (url.searchParams.get('k') || '').split(',').map(k => k.trim()).filter(Boolean).sort().slice(0, 4);
      if (!query.keys.length) return json({ keys: [], items: [], weights: {}, top: [] }, 200, cors.headers);
    }
    if (path === '/suggest') query.p = (url.searchParams.get('p') || '').slice(0, 80);
    const ttl = path.startsWith('/boards/') ? 86400 : READ_TTL[path];
    const key = new Request(`https://cache.patternhunt${path}?${new URLSearchParams(Object.entries(query).map(([k, v]) => [k, String(v)])).toString()}&v=1`);
    const cache = caches.default, hit = await cache.match(key);
    if (hit) return new Response(hit.body, { status: hit.status, headers: { ...Object.fromEntries(hit.headers), ...cors.headers, 'x-cache': 'hit' } });
    const r = await ask({ method: 'GET', path, query });
    if (r.status === 200) ctx.waitUntil(cache.put(key, json(r.body, 200, {}, ttl)));
    return json(r.body, r.status, cors.headers);
  }
  if (req.method !== 'POST' || !['/ingest', '/signal', '/boards', '/like'].includes(path)) return json({ error: 'not found' }, 404, cors.headers);
  // (Sent as text/plain, so browsers send it without a preflight, and by sendBeacon as a page closes.)
  const text = await req.text();
  if (text.length > 300000) return json({ error: 'too large' }, 413, cors.headers);
  let body;
  try { body = JSON.parse(text); } catch { return json({ error: 'bad request' }, 400, cors.headers); }
  const r = await ask({ method: 'POST', path, body, ip: req.headers.get('cf-connecting-ip') || '', ua: (req.headers.get('user-agent') || '').slice(0, 200) });
  return json(r.body, r.status, cors.headers);
}

export default {
  // Daily upkeep of the store: visitor hashes and salts past yesterday are deleted.
  async scheduled(event, env, ctx) {
    if (env.INDEX) ctx.waitUntil(env.INDEX.get(env.INDEX.idFromName('main')).fetch('https://index/', { method: 'POST', body: JSON.stringify({ method: 'TIDY' }) }));
  },
  async fetch(req, env, ctx) {
    const cors = corsFor(req, env);
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors.headers });
    if (!cors.ok) return json({ error: 'origin not allowed' }, 403, cors.headers);
    const url = new URL(req.url);
    if (INDEX_ROUTES.test(url.pathname)) return indexRoute(req, url, env, ctx, cors);
    if (!['/web', '/design', '/videos', '/brief'].includes(url.pathname) || req.method !== 'GET') return json({ error: 'not found' }, 404, cors.headers);
    if (url.pathname === '/videos') return videos(url, env, ctx, cors);
    if (url.pathname === '/brief') return briefRoute(url, env, ctx, cors);
    if (!env.TAVILY_API_KEY && !env.BRAVE_API_KEY && !env.SEARXNG_URL) return json({ error: 'no search set up on the worker (SEARXNG_URL or TAVILY_API_KEY)' }, 503, cors.headers);
    const q = (url.searchParams.get('q') || '').replace(/\s+/g, ' ').trim().toLowerCase().slice(0, 120);
    if (q.length < 2) return json({ error: 'bad request' }, 400, cors.headers);
    const web = url.pathname === '/web';
    const group = url.searchParams.get('group') || 'web';
    const product = web && group === 'products';
    if (web && !product && !Object.hasOwn(GROUPS, group)) return json({ error: 'unknown group' }, 400, cors.headers);
    // Product domains the site chose for the pattern (any well-formed domain but stock and template sites, six at most).
    const chosen = [...new Set((url.searchParams.get('sites') || '').toLowerCase().split(',').map(x => x.trim().replace(/^www\./, '')))]
      .filter(x => DOMAIN.test(x) && !EXCLUDE.includes(x)).sort().slice(0, 6);
    if (product && !chosen.length) return json({ error: 'bad request' }, 400, cors.headers);
    const sites = product ? chosen : web ? GROUPS[group] : [...new Set((url.searchParams.get('sites') || 'dribbble.com,behance.net').split(','))].filter(s => SITES.has(s)).sort().slice(0, 3);
    if (!web && !sites.length) return json({ error: 'bad request' }, 400, cors.headers);

    // One cache entry per question, shared by every visitor.
    const alt = (url.searchParams.get('alt') || '').replace(/\s+/g, ' ').trim().toLowerCase().slice(0, 120);
    const key = new Request(`https://cache.patternhunt${url.pathname}?q=${encodeURIComponent(q)}&alt=${encodeURIComponent(alt)}&${web ? `group=${group}` : ''}${product || !web ? `&sites=${sites.join(',')}` : ''}&v=${product ? 3 : 2}`);
    const cache = caches.default;
    const hit = await cache.match(key);
    if (hit) return new Response(hit.body, { status: 200, headers: { ...Object.fromEntries(hit.headers), ...cors.headers, 'x-cache': 'hit' } });
    // The site's own SearXNG first: free and unmetered. Tavily (metered) only when it finds next to nothing.
    let own = null;
    if (web && env.SEARXNG_URL) {
      try { own = await searx(q, sites, env, { recent: product ? null : RECENT[group] || null }); } catch (e) { own = { error: String(e.message || e) }; }
      if (own.items?.length >= 2 || !env.TAVILY_API_KEY) {
        if (!own.items) return json({ error: own.error }, 502, cors.headers);
        const body = { q, group, ...(product ? { sites } : {}), items: own.items, pages: own.pages, engine: 'searxng', ...(own.since ? { since: own.since } : {}) };
        ctx.waitUntil(cache.put(key, json(body, 200, {}, group === 'launches' ? 43200 : 604800)));
        return json(body, 200, cors.headers);
      }
    }
    if (!(await spend(env, cache))) return json({ error: 'daily search budget used up: cached searches still work, new ones resume tomorrow' }, 429, cors.headers);

    let body;
    if (web) {
      if (!env.TAVILY_API_KEY) return json({ error: 'site groups need TAVILY_API_KEY' }, 503, cors.headers);
      try {
        if (product) {
          const { items, pages } = await products(q, sites, env);
          body = { q, group, sites, pages, items };
          // A product's own pages change slowly: a week at the edge, so a pattern's products cost a search once.
          ctx.waitUntil(cache.put(key, json(body, 200, {}, 604800)));
          return json(body, 200, cors.headers);
        }
        const opts = { anyHost: ANY_HOST.has(group), recent: RECENT[group] || null };
        let r = await tavily(q, sites, env, opts), used = q;
        if (r.items.length < 2 && alt && alt !== q && await spend(env, cache)) { const more = await tavily(alt, sites, env, opts); if (more.items.length > r.items.length) { r = more; used = alt; } }
        body = { q: used, group, items: r.items, pages: r.pages, ...(r.since ? { since: r.since } : {}) };
      } catch (e) { return json({ error: String(e.message || e) }, 502, cors.headers); }
    } else {
      const results = Object.fromEntries(sites.map(s => [s, []])), errors = {};
      if (env.TAVILY_API_KEY) {
        try {
          for (const it of (await tavily(q, sites, env)).items) results[it.site]?.push({ title: it.title || it.desc.slice(0, 120) || q, url: it.page || it.src, description: it.desc, properties: { url: it.src }, thumbnail: { src: it.src } });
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
    // What a design site holds for a pattern changes slowly: a week at the edge, shared by every visitor (launches: 12 hours).
    ctx.waitUntil(cache.put(key, json(body, 200, {}, web && group !== 'launches' ? 604800 : 43200)));
    return json(body, 200, cors.headers);
  },
};
