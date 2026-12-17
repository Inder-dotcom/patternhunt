// Builds data/corpus.json: candidate shots/GIFs/videos for every pattern in data/taxonomy.json.
//  - GitHub: repos implementing the pattern; their README demo GIFs/videos/screenshots are real,
//    shipped UI (search API: 30/min with GITHUB_TOKEN; READMEs come from raw.githubusercontent).
//  - Are.na: curator channels + blocks named after the pattern (free, no key).
// Every item keeps the pattern it was found for (`seed`), a weak label the vision model confirms.
//   node scripts/crawl-patterns.mjs [--only=kanban,toast] [--gh=6]
import fs from 'node:fs';
import { block } from '../lib/sources/arena.js';
import { platformOf } from '../lib/platforms.js';

const arg = k => process.argv.find(a => a.startsWith(`--${k}=`))?.split('=')[1];
const ONLY = arg('only')?.split(',');
const GH_REPOS = +(arg('gh') || 6);
const TOKEN = process.env.GITHUB_TOKEN || process.env.GH_TOKEN || '';
const tax = JSON.parse(fs.readFileSync('data/taxonomy.json', 'utf8'));
const pats = tax.patterns.filter(p => !ONLY || ONLY.includes(p.id));
const OUT = 'data/corpus.json';
const prev = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, 'utf8')).items || [] : [];

const sleep = ms => new Promise(r => setTimeout(r, ms));
async function fetchJSON(url, headers = {}, tries = 3) {
  for (let i = 0; i < tries; i++) {
    const r = await fetch(url, { headers: { 'user-agent': 'patternhunt-indexer', ...headers }, signal: AbortSignal.timeout(15000) }).catch(e => ({ ok: false, status: 0, e }));
    if (r.ok) return r.json();
    if (r.status === 403 || r.status === 429) { await sleep(20000 * (i + 1)); continue; }
    if (r.status >= 500 || !r.status) { await sleep(2000); continue; }
    throw new Error(`${r.status} ${url}`);
  }
  throw new Error(`gave up ${url}`);
}
async function fetchText(url) {
  const r = await fetch(url, { signal: AbortSignal.timeout(15000) }).catch(() => null);
  return r?.ok ? r.text() : '';
}

// ---------- GitHub README media ----------
const BADGE = /shields\.io|badge|travis-ci|codecov|circleci|coveralls|gitter|discord|opencollective|sponsor|buymeacoffee|ko-fi|patreon|vercel\.com\/button|deploy|logo|icon|avatar|contrib\.rocks|star-history|api\.star|readme-stats|npmjs|bundlephobia|packagephobia|githubusercontent\.com\/u\/|emoji|twitter|product-?hunt|\/(instagram|linkedin|facebook|youtube|github|x|discord|slack)\.(png|jpe?g)$|\.svg(\?|$)/i;
const VIDEO = /github\.com\/user-attachments\/assets\/|\/assets\/[0-9a-f-]{36}$|\.(mp4|webm|mov)(\?|$)/i;
function readmeMedia(md, repo, branch) {
  const urls = [];
  for (const m of md.matchAll(/!\[[^\]]*\]\(\s*<?([^)\s>]+)>?(?:\s+"[^"]*")?\s*\)/g)) urls.push(m[1]);
  for (const m of md.matchAll(/<(?:img|source|video)\b[^>]*?\bsrc\s*=\s*["']([^"']+)["']/gi)) urls.push(m[1]);
  for (const m of md.matchAll(/^\s*(https:\/\/github\.com\/user-attachments\/assets\/[0-9a-f-]{36})\s*$/gim)) urls.push(m[1]);
  const out = [];
  for (let u of urls) {
    u = u.trim();
    if (!u || u.startsWith('data:') || BADGE.test(u)) continue;
    if (!/^https?:/i.test(u)) u = `https://raw.githubusercontent.com/${repo}/${branch}/${u.replace(/^\.?\//, '')}`;
    u = u.replace(/^https:\/\/github\.com\/([^/]+\/[^/]+)\/(?:blob|raw)\/(.+)$/, 'https://raw.githubusercontent.com/$1/$2').replace(/\?raw=true$/, '');
    const type = VIDEO.test(u) ? 'video' : /\.gif(\?|$)/i.test(u) ? 'gif' : /\.(png|jpe?g|webp|avif)(\?|$)/i.test(u) || /user-images|camo\.githubusercontent|private-user-images/.test(u) ? 'image' : null;
    if (type) out.push({ type, src: u });
  }
  // Motion first: a README GIF/video is usually the demo; screenshots after.
  return [...new Map(out.map(m => [m.src, m])).values()].sort((a, b) => (b.type !== 'image') - (a.type !== 'image')).slice(0, 4);
}
const QUERIES = +(arg('queries') || (TOKEN ? 4 : 1));
const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
async function github(p) {
  // Repos tagged with the pattern's topic, the library query, then the pattern as an app screen.
  const qs = [`topic:${slug(p.aliases[0])}`, p.gh || p.aliases[0], `${p.aliases[0]} ui`, p.aliases[1] && `topic:${slug(p.aliases[1])}`].filter(Boolean).slice(0, QUERIES);
  const auth = TOKEN ? { authorization: `Bearer ${TOKEN}` } : {};
  const repos = new Map();
  for (const q of qs) {
    const res = await fetchJSON(`https://api.github.com/search/repositories?q=${encodeURIComponent(`${q}${q.startsWith('topic:') ? '' : ' in:name,description,topics'} stars:>40 archived:false`)}&sort=stars&per_page=${GH_REPOS}`, { accept: 'application/vnd.github+json', ...auth });
    for (const r of res.items || []) repos.set(r.id, r);
    if (qs.length > 1) await sleep(TOKEN ? 2100 : 6500);
  }
  const items = [];
  await Promise.all([...repos.values()].map(async r => {
    let md = '';
    for (const f of ['README.md', 'readme.md', 'Readme.md']) { md = await fetchText(`https://raw.githubusercontent.com/${r.full_name}/${r.default_branch}/${f}`); if (md) break; }
    readmeMedia(md, r.full_name, r.default_branch).forEach((m, k) => items.push({
      id: `gh-${r.id}-${k}`, title: `${r.name}${r.description ? ` — ${r.description}` : ''}`.slice(0, 200), desc: (r.topics || []).join(' '),
      context: p.name, url: r.html_url, media: m, source: 'GitHub', sourceKey: 'github', origin: 'Shipped',
      author: r.owner?.login, date: r.pushed_at, pop: Math.min(1, Math.log10(1 + r.stargazers_count) / 5), seed: p.id,
    }));
  }));
  return items;
}

// ---------- Are.na (v3 search needs a personal token: ARENA_TOKEN) ----------
async function arena(p) {
  if (!process.env.ARENA_TOKEN) return [];
  const API = 'https://api.are.na/v2';
  const names = [p.name, ...p.aliases.slice(0, 2)];
  const out = [];
  const chans = new Map();
  for (const n of names) {
    const r = await fetchJSON(`${API}/search/channels?q=${encodeURIComponent(n)}&per=12`).catch(() => ({}));
    for (const c of r.channels || []) if ((c.length || 0) >= 6 && c.status !== 'private') chans.set(c.slug, c);
    const b = await fetchJSON(`${API}/search/blocks?q=${encodeURIComponent(n)}&per=40`).catch(() => ({}));
    for (const x of b.blocks || []) { const it = block(x, ''); if (it) out.push({ ...it, seed: p.id }); }
  }
  const words = names.flatMap(n => n.toLowerCase().split(/\s+/)).filter(w => w.length > 2 && !['app', 'interface', 'design', 'page', 'view'].includes(w));
  const top = [...chans.values()].filter(c => words.some(w => c.title.toLowerCase().includes(w)))
    .sort((a, b) => (b.follower_count || 0) - (a.follower_count || 0)).slice(0, 4);
  for (const c of top) {
    const r = await fetchJSON(`${API}/channels/${encodeURIComponent(c.slug)}/contents?per=60&page=${Math.max(1, Math.ceil(c.length / 60))}`).catch(() => ({}));
    for (const x of r.contents || []) { const it = block(x, c.title); if (it) out.push({ ...it, seed: p.id }); }
  }
  return out;
}

// ---------- run ----------
const fresh = [];
const stats = [];
for (const [i, p] of pats.entries()) {
  const [g, a] = await Promise.allSettled([github(p), arena(p)]);
  const gi = g.status === 'fulfilled' ? g.value : [], ai = a.status === 'fulfilled' ? a.value : [];
  fresh.push(...gi, ...ai);
  stats.push(`${p.id}: github ${g.status === 'fulfilled' ? gi.length : 'ERR ' + g.reason?.message} · are.na ${a.status === 'fulfilled' ? ai.length : 'ERR'}`);
  console.log(`[${i + 1}/${pats.length}] ${stats.at(-1)}`);
  if (!TOKEN) await sleep(6500); // unauthenticated search: 10/min
  else await sleep(2100); // 30/min
}
// Merge with the previous corpus (an item found for several patterns keeps every seed).
const byKey = new Map();
for (const it of [...prev, ...fresh]) {
  const k = it.media.src.split('?')[0];
  const had = byKey.get(k);
  const seeds = [...new Set([...(had?.seeds || []), ...(it.seeds || []), it.seed].filter(Boolean))];
  byKey.set(k, { ...(had || {}), ...it, seeds, seed: undefined });
}
const items = [...byKey.values()].map(({ seed, ...x }) => x);
fs.writeFileSync(OUT, JSON.stringify({ built: new Date().toISOString(), items }));
console.log(`corpus: ${items.length} items (${fresh.length} fresh) → ${OUT}`);
