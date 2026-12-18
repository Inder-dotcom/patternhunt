import { arrange } from './lib/feed.js';
import { COLLECTIONS } from './lib/collections.js';

const $ = s => document.querySelector(s);
const h = (tag, props = {}, ...kids) => {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'text') el.textContent = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const k of kids.flat(Infinity)) if (k != null && k !== false) el.append(k);
  return el;
};
const safe = u => (/^https?:\/\//i.test(u || '') ? u : null);
const MEDIA_LBL = { video: 'VIDEO', embed: 'VIDEO', gif: 'GIF', image: 'IMAGE' };
// Keys entered in the hosted build (no server) live in this browser only.
let keys = {};
try { keys = JSON.parse(localStorage.getItem('ph.keys') || '{}') || {}; } catch {}
// Sources read one env: the site's config.json (e.g. the Dribbble/Behance proxy URL) plus the visitor's keys.
const ENV = {}, config = {};
globalThis.__PH_ENV = ENV;
const applyEnv = () => { for (const k of Object.keys(ENV)) delete ENV[k]; Object.assign(ENV, config, keys); };
applyEnv();
const CONFIG = fetch('config.json', { cache: 'no-cache' }).then(r => (r.ok ? r.json() : {})).catch(() => ({})).then(c => { Object.assign(config, c); applyEnv(); });
// Server mode when the Node API answers; otherwise (GitHub Pages) run the hunt in the browser.
const MODE = fetch('api/health').then(r => (r.ok ? r.json() : null)).catch(() => null);
let staticLib = null;
const loadStatic = () => (staticLib ||= import('./lib/static.js'));
let visionLib = null, rankLib = null;
const loadVision = () => (visionLib ||= import('./vision.js'));
const loadRank = () => (rankLib ||= import('./lib/rank.js'));
// The pattern guide (what great looks like, the states to collect): loaded once a hunt has a pattern.
let guideLib = null;
const loadGuide = () => (guideLib ||= import('./lib/guide.js'));
// The feedback loop (feedback.js): what designers do with results, and the results their check verified,
// sent anonymously to the site's index. Loaded off the critical path; nothing waits for it.
let fbLib = null, FB = null;
const loadFb = () => (fbLib ||= import('./feedback.js').then(m => (FB = m)));
const fb = f => { loadFb().then(f).catch(() => {}); };
/** One thing a designer did with a result (or with the page): counted for everyone's ranking. */
const sig = (t, it, extra = {}) => fb(m => m.track({ t, ...(it ? { key: m.keyOf(it), src: it.sourceKey } : {}), ...extra }));

const S = {
  items: [], byId: new Map(), run: 0, plan: null, sources: [], status: {}, busy: false, es: null, startedAt: 0, doneInfo: null,
  q: '', huntStrict: 'strict', huntState: null, widening: false, like: null,
  // Engineering results (PRs, repos, threads, open web): shown on demand; null = shown only when the design sources come up short.
  showBuild: null, buildOpen: false, shownN: 0,
  // The vision check: on (pictures from mixed sources wait for it), slow (it stalled: they show unchecked),
  // its error if it can't start in this browser (then nothing waits, and the visitor is told).
  visOn: false, visSlow: false, visErr: null,
  strict: 'strict',
  f: { media: 'all', sources: new Set(), origins: new Set(), text: '', min: 0, sort: 'score', theme: null, color: null, format: null, motion: false },
  // Image search: the visitor's picture (its vector, a thumbnail) that results are ranked by likeness to.
  probe: null,
  size: 'm',
  // The ask's pattern guide, and the design systems' own pages for it ("Defined by").
  guide: null, stateQ: null, refs: [], notes: true,
  // The sources' chips and the less-used filters, folded away until asked for.
  srcOpen: false, moreOpen: false,
};
// ?debug exposes the hunt's state to the console (each result's text score, vision check, why hidden).
if (new URLSearchParams(location.search).has('debug')) window.__ph = S;
let pins = {};
try { pins = JSON.parse(localStorage.getItem('ph.pins') || '{}') || {}; } catch {}
try { S.size = localStorage.getItem('ph.size') || 'm'; S.strict = localStorage.getItem('ph.strict') || 'strict'; const n = localStorage.getItem('ph.notes'); S.notes = n ? n !== 'off' : !matchMedia('(max-width: 640px)').matches; } catch {}
const savePins = () => { try { localStorage.setItem('ph.pins', JSON.stringify(pins)); } catch {} renderBoardCount(); };

/* ---------- masonry: row-span per card, order preserved ---------- */
const grid = $('#grid'), grid2 = $('#grid2');
const ROW = 4;
const ro = new ResizeObserver(entries => {
  for (const e of entries) {
    const card = e.target;
    card.style.gridRowEnd = `span ${Math.ceil((card.getBoundingClientRect().height + 14) / ROW)}`;
  }
});

/* ---------- video autoplay only while visible ---------- */
const io = new IntersectionObserver(entries => {
  for (const e of entries) {
    const v = e.target;
    if (e.isIntersecting) { if (!v.src && v.dataset.src) v.src = v.dataset.src; v.play().catch(() => {}); }
    else v.pause();
  }
}, { rootMargin: '200px', threshold: 0.25 });

function dropCard(it) {
  // Media failed to load (hotlink-blocked, 404): remove it from results entirely.
  it.broken = true;
  it.el?.remove();
  render();
}

function mediaEl(it) {
  const m = it.media, wrap = h('div', { class: 'm' });
  if (m.w && m.h) wrap.style.setProperty('--ar', `${m.w}/${m.h}`);
  const ready = () => wrap.classList.add('ready');
  if (m.type === 'video') {
    const v = h('video', { muted: true, loop: true, playsinline: true, preload: 'metadata', poster: safe(m.poster) });
    v.muted = true; v.dataset.src = m.src;
    v.addEventListener('loadeddata', ready, { once: true });
    v.addEventListener('error', () => (m.poster ? (v.replaceWith(img(m.poster)), 0) : dropCard(it)), { once: true });
    if (m.poster) { const pre = new Image(); pre.referrerPolicy = 'no-referrer'; pre.onload = ready; pre.src = m.poster; }
    io.observe(v);
    wrap.append(v);
  } else if (m.type === 'embed') {
    wrap.style.setProperty('--ar', '16/9');
    if (m.poster) wrap.append(img(m.poster, true)); else ready();
    wrap.append(h('div', { class: 'play' }));
  } else {
    wrap.append(img(m.src));
  }
  function img(src, isPoster) {
    const i = h('img', { loading: 'lazy', decoding: 'async', referrerpolicy: 'no-referrer', alt: it.title || '' });
    i.addEventListener('load', () => {
      if (i.naturalWidth < 80 || (isPoster && i.naturalWidth === 120 && i.naturalHeight === 90)) return dropCard(it); // YouTube "missing" thumb
      // (Its size counts in the order from the next re-render on: not now, so nothing jumps while scrolling.)
      if (!isPoster) it.px = { w: i.naturalWidth, h: i.naturalHeight };
      ready();
    }, { once: true });
    i.addEventListener('error', () => dropCard(it), { once: true });
    i.src = src;
    return i;
  }
  return wrap;
}

function cardEl(it) {
  const t = it.media.type;
  const pin = h('button', { class: 'pin', type: 'button', title: 'Pin to your board', 'aria-pressed': String(!!pins[it.id]), text: pins[it.id] ? 'Pinned' : 'Pin', onclick: e => { e.stopPropagation(); togglePin(it); } });
  const like = h('button', { class: 'like', type: 'button', title: 'Reorder results by how much they look like this one', text: 'More like this', onclick: e => { e.stopPropagation(); moreLike(it); } });
  // The work first: words only on hover, as on a designer's board.
  const card = h('article', { class: 'card', tabindex: '0', onclick: () => openLb(it), onkeydown: e => { if (e.key === 'Enter') openLb(it); } },
    mediaEl(it),
    t !== 'image' ? h('span', { class: `badge ${t === 'gif' ? 'g' : 'v'}`, text: MEDIA_LBL[t] }) : null,
    h('div', { class: 'acts' }, like, pin),
    it.saved ? savedBadge() : null,
    h('div', { class: 'info' },
      h('h3', { text: it.title || '(untitled)' }),
      h('div', { class: 'meta' },
        h('span', { class: 'from', text: [it.source, it.origin].filter(Boolean).join(' · ') }),
        h('span', { class: 'score', title: 'Match to your brief', text: it.score }))));
  ro.observe(card);
  fb(m => m.watch(card, it));
  return card;
}
const savedBadge = () => h('span', { class: 'badge saved', title: 'Designers pinned this most for this pattern', text: 'Saved most' });
const year = d => { const t = Date.parse(d || ''); return Number.isNaN(t) ? '' : new Date(t).getFullYear(); };

/* ---------- filtering + render ---------- */
function mediaKind(it) { return it.media.type === 'embed' ? 'video' : it.media.type; }
// Screen libraries, galleries and a product's own demos hold only interface work: shown at once.
const SURE = new Set(['library', 'gallery', 'demo']);
const canSee = typeof Worker !== 'undefined' && typeof WebAssembly !== 'undefined' && !navigator.connection?.saveData;
const pictured = it => it.media.type === 'image' || it.media.type === 'gif' || !!it.media.poster;
/**
 * Does this result wait for the vision check? Pictures from boards, shots, product pages and the web wait
 * until it has looked (a portrait, a logo or a gradient never flashes up); so do a shipped product's
 * picture its page didn't name and a caption that only repeated the search, which must look like the
 * pattern. If the check can't run here or stalls, nothing waits (a product's unnamed picture still does).
 */
function waits(it) {
  if (it.vision || it.visionLost) return false;
  if (it.held) return true;
  return S.visOn && !S.visSlow && pictured(it) && (it.vouch || !(SURE.has(it.sourceKey) || it.official));
}
function visible() {
  const f = S.f, q = f.text.toLowerCase();
  const r = S.items.filter(it => !it.broken && !it.rejected && !it.dupOf && !waits(it)
    && (f.media === 'all' || mediaKind(it) === f.media)
    && (!f.sources.size || f.sources.has(it.source))
    && (!f.origins.size || f.origins.has(it.origin))
    && it.score >= f.min
    && (!f.theme || it.pix?.theme === f.theme) && (!f.color || it.pix?.color === f.color)
    && (!f.format || it.pix?.format === f.format) && (!f.motion || mediaKind(it) !== 'image')
    && (!q || `${it.title} ${it.author} ${it.source} ${it.desc}`.toLowerCase().includes(q)));
  const by = {
    score: (a, b) => b.score - a.score,
    // (Newest: its date where the source gives one, else when the index first saw it.)
    new: (a, b) => (Date.parse(b.date || 0) || b.firstSeen || 0) - (Date.parse(a.date || 0) || a.firstSeen || 0) || b.score - a.score,
    pop: (a, b) => (b.pop || 0) - (a.pop || 0) || b.score - a.score,
  };
  if (S.like) {
    // "More like this": by how much each result looks like the chosen one (unchecked ones last).
    const sims = S.vis?.similar(S.like.id) || new Map();
    const sim = it => (it.id === S.like.id ? 2 : sims.get(it.id) ?? -1);
    return r.sort((a, b) => sim(b) - sim(a) || b.score - a.score);
  }
  if (S.probe?.vec && S.vis) {
    // Image search: by how much each result looks like the visitor's picture (unchecked ones last).
    const sims = S.vis.likeness(S.probe.vec);
    return r.sort((a, b) => (sims.get(b.id) ?? -1) - (sims.get(a.id) ?? -1) || b.score - a.score);
  }
  return r.sort(by[f.sort] || by.score);
}

// The feed: design work first (mixed by source), engineering and the open web after it, folded away
// unless the design sources came up short. ("More like this" is one list, by likeness.)
function laidOut() {
  const v = visible();
  if (S.like || S.probe?.vec) return { design: v, build: [] };
  return arrange(v, { ranked: S.f.sort === 'score' });
}
const shownList = () => { const { design, build } = laidOut(); return S.buildOpen ? [...design, ...build] : design; };
function place(el, list) {
  // Re-append in order; existing nodes move (videos keep playing state), new ones are created.
  const frag = document.createDocumentFragment();
  for (const it of list) { it.el ||= cardEl(it); frag.append(it.el); }
  el.append(frag);
}
let briefT = null;
const briefSoon = () => { if (!briefT) briefT = setTimeout(() => { briefT = null; renderBrief(); }, 400); };
function render() {
  const { design, build } = laidOut();
  const open = S.buildOpen = !!build.length && (S.showBuild ?? (!S.busy && design.length < 8));
  const want = new Set([...design, ...(open ? build : [])].map(i => i.id));
  for (const it of S.items) if (it.el && !want.has(it.id)) it.el.remove();
  place(grid, design);
  place(grid2, open ? build : []);
  renderBuildBar(build, open);
  S.shownN = want.size;
  if (S.plan?.products?.length) briefSoon(); // (the products' counts follow what's shown)
  $('#home').hidden = !!S.q || !!S.boardView || !!S.items.length || S.busy;
  renderEmpty(want.size);
  renderMore();
  $('#toolbar').hidden = !S.items.length;
  renderFilters();
  renderStat(S.shownN);
}
// (One button across renders, as with Search wider: a click must start and end on the same element.)
function renderBuildBar(build, open) {
  const bar = $('#buildbar');
  bar.hidden = !build.length;
  if (!build.length) return;
  let b = bar.querySelector('button');
  if (!b) {
    b = h('button', { class: 'btn', type: 'button', onclick: () => { S.showBuild = !S.buildOpen; render(); } });
    bar.replaceChildren(h('div', {}, h('b', { text: 'From engineering & the open web' }), h('span', { class: 'sub' })), b);
  }
  const by = {};
  for (const it of build) by[it.source] = (by[it.source] || 0) + 1;
  bar.querySelector('.sub').textContent = `${Object.entries(by).sort((x, y) => y[1] - x[1]).slice(0, 4).map(([k, n]) => `${k} ${n}`).join(' · ')}: on-brief, built by developers, rarely polished`;
  b.textContent = open ? 'Hide' : `Show ${build.length}`;
  b.setAttribute('aria-expanded', String(open));
}

// Nothing to show: either nothing passed the bar (say so, and offer the next search) or the filters hide it all.
function renderEmpty(n) {
  const el = $('#empty'), live = S.items.filter(i => !i.broken && !i.rejected && !i.dupOf);
  const state = !S.q || S.boardView || n || S.busy || S.widening ? '' : live.length ? (live.some(i => !waits(i)) ? 'filtered' : '') : 'none';
  el.hidden = !state;
  const key = `${state}|${S.q}|${S.huntStrict}`;
  if (!state || el.dataset.k === key) return;
  el.dataset.k = key;
  if (state === 'filtered') {
    el.replaceChildren(h('h2', { text: 'Nothing here matches these filters' }), h('div', { class: 'row' }, h('button', { class: 'btn', type: 'button', text: 'Clear filters', onclick: clearFilters })));
    return;
  }
  const near = (S.plan?.refine || []).filter(r => r.kind === 'near').slice(0, 4);
  el.replaceChildren(
    h('h2', { text: `Nothing passed the bar for “${S.q}”` }),
    h('p', { text: S.huntStrict === 'strict' ? 'Strict holds every result to the whole ask. Balanced asks for half of its words, and a neighbouring pattern may hold what you are after.' : 'Nothing found shows this pattern yet. A neighbouring pattern may hold what you are after.' }),
    h('div', { class: 'row' },
      S.huntStrict === 'strict' ? h('button', { class: 'btn primary', type: 'button', text: 'Try Balanced', onclick: () => { S.strict = 'balanced'; try { localStorage.setItem('ph.strict', S.strict); } catch {} renderStrict(); hunt(S.q); } }) : null,
      near.map(r => h('button', { class: 'btn', type: 'button', text: r.text, onclick: () => { sig('refine', null, { kind: r.kind, text: r.text }); hunt(r.q); } }))));
}
function clearFilters() {
  Object.assign(S.f, { media: 'all', text: '', min: 0, theme: null, color: null, format: null, motion: false });
  S.f.sources.clear(); S.f.origins.clear();
  $('#fText').value = ''; $('#fMin').value = '0'; $('#fMinOut').textContent = '0';
  render(); renderBrief();
}

function renderStat(n) {
  const live = S.items.filter(i => !i.broken && !i.rejected && !waits(i)), shown = live.filter(i => !i.dupOf);
  const vids = shown.filter(i => mediaKind(i) === 'video').length, gifs = shown.filter(i => i.media.type === 'gif').length;
  const copies = live.length - shown.length, d = S.doneInfo;
  const checking = S.items.filter(i => !i.broken && !i.rejected && !i.held && waits(i)).length;
  $('#stat').replaceChildren(
    h('span', {}, h('b', { text: n }), ` shown of ${shown.length} on-brief · ${vids} video · ${gifs} GIF · ${shown.length - vids - gifs} image${copies ? ` · ${copies} ${copies === 1 ? 'copy' : 'copies'} merged` : ''}${checking ? ` · ${checking} being checked` : ''}`),
    S.like ? likePill() : S.probe ? probePill() : '',
    h('span', { text: S.busy ? `Searching… ${((Date.now() - S.startedAt) / 1000).toFixed(1)}s` : S.widening ? 'Searching wider…' : d ? `${d.total} scanned, ${d.kept} kept in ${(d.ms / 1000).toFixed(1)}s${d.cached ? ' (cached)' : ''}` : '' }),
  );
}
function likePill() {
  const it = S.byId.get(S.like.id);
  const src = it && (it.media.type === 'image' || it.media.type === 'gif' ? it.media.src : it.media.poster);
  return h('span', { class: 'likepill' }, src ? h('img', { src, alt: '', referrerpolicy: 'no-referrer' }) : null, 'Looks like this',
    h('button', { type: 'button', title: 'Back to best match', 'aria-label': 'Clear', text: '×', onclick: () => { S.like = null; render(); } }));
}
function probePill() {
  return h('span', { class: 'likepill' }, S.probe.thumb ? h('img', { src: S.probe.thumb, alt: '', referrerpolicy: 'no-referrer' }) : null, 'Ranked by likeness to your image',
    h('button', { type: 'button', title: 'Back to best match', 'aria-label': 'Clear', text: '×', onclick: () => { S.probe = null; render(); } }));
}
// Sources that spend a metered allowance wait for the visitor to ask for them.
const waiting = () => S.sources.filter(s => s.lazy && s.enabled);
// (The button stays the same element across renders: results and vision checks re-render many times a
// second, and a click that starts on one button and ends on its replacement never fires.)
function renderMore() {
  const w = waiting(), el = $('#after');
  const show = !S.busy && !!S.items.length && !!w.length && !!S.huntState;
  if (!show && !S.widening) { el.replaceChildren(...(S.widerNote ? [h('p', { class: 'widernote', text: S.widerNote })] : [])); return; }
  let b = el.querySelector('button.wider');
  if (!b) { b = h('button', { class: 'btn wider', type: 'button', onclick: () => wider() }); el.replaceChildren(b); }
  b.disabled = S.widening;
  const text = S.widening ? 'Searching wider…' : `Search wider: ${w.map(s => s.name).join(' + ')}`;
  if (b.textContent !== text) b.textContent = text;
}
/** Puts these nodes in el, keeping each child that is already the same (so a chip being clicked survives). */
function patch(el, nodes) {
  nodes = nodes.filter(n => n && typeof n === 'object');
  const old = [...el.children];
  nodes.forEach((n, i) => { const o = old[i]; if (o?.outerHTML === n.outerHTML) return; if (o) o.replaceWith(n); else el.append(n); });
  old.slice(nodes.length).forEach(o => o.remove());
}
function renderFilters() {
  const live = S.items.filter(i => !i.broken);
  const cnt = k => k === 'all' ? live.length : live.filter(i => mediaKind(i) === k).length;
  $('#fMedia').replaceChildren(...['all', 'video', 'gif', 'image'].map(k =>
    h('button', { type: 'button', 'aria-pressed': String(S.f.media === k), onclick: () => { S.f.media = k; sig('filter', null, { name: `media:${k}` }); render(); } }, k === 'all' ? 'All' : k === 'gif' ? 'GIF' : k[0].toUpperCase() + k.slice(1), h('small', { text: cnt(k) }))));
  const oc = {};
  for (const i of live) if (i.origin) oc[i.origin] = (oc[i.origin] || 0) + 1;
  $('#fOrigin').replaceChildren(...Object.entries(oc).sort((a, b) => b[1] - a[1]).map(([o, c]) =>
    h('button', { class: 'chip origin', type: 'button', 'aria-pressed': String(S.f.origins.has(o)), onclick: () => { S.f.origins.has(o) ? S.f.origins.delete(o) : S.f.origins.add(o); render(); } }, o, h('small', { text: c }))));
  const srcCount = {};
  for (const i of live) srcCount[i.source] = (srcCount[i.source] || 0) + 1;
  $('#fSource').replaceChildren(...Object.entries(srcCount).sort((a, b) => b[1] - a[1]).map(([s, c]) =>
    h('button', { class: 'chip', type: 'button', 'aria-pressed': String(S.f.sources.has(s)), onclick: () => { S.f.sources.has(s) ? S.f.sources.delete(s) : S.f.sources.add(s); render(); } }, s, h('small', { text: c }))));
  renderLook(live);
  // The less-used filters (each site, the lowest match) fold into one button that counts what's set there.
  const extra = S.f.sources.size + (S.f.min > 0 ? 1 : 0), mb = $('#moreBtn');
  const label = extra ? `More filters · ${extra}` : 'More filters';
  if (mb.textContent !== label) mb.textContent = label;
  mb.setAttribute('aria-expanded', String(S.moreOpen));
  mb.classList.toggle('on', S.moreOpen || extra > 0);
  $('#moreFilters').hidden = !S.moreOpen;
  const sc = $('#toolbar .scroller');
  sc.classList.toggle('over', sc.scrollWidth > sc.clientWidth + 2);
}
// Filters read off the pictures themselves (each one's pixels, as the vision check sees them): dark or
// light, its accent colour, phone or desktop, moving. Chips show once enough results carry the tag.
const SWATCH = { red: '#e5484d', orange: '#f76b15', yellow: '#ffc53d', green: '#30a46c', teal: '#12a594', blue: '#0090ff', purple: '#8e4ec6', pink: '#d6409f', mono: 'linear-gradient(135deg,#fff 0 50%,#111 50%)' };
function renderLook(live) {
  const n = (k, v) => live.filter(i => !i.rejected && !i.dupOf && i.pix?.[k] === v).length;
  const toggle = (k, v) => { S.f[k] = S.f[k] === v ? null : v; sig('filter', null, { name: `${k}:${v}` }); render(); };
  const chip = (k, v, label) => { const c = n(k, v); return c >= 2 || S.f[k] === v ? h('button', { class: 'chip', type: 'button', 'aria-pressed': String(S.f[k] === v), onclick: () => toggle(k, v) }, label, h('small', { text: c })) : null; };
  const colours = Object.keys(SWATCH).map(v => ({ v, c: n('color', v) })).filter(x => x.c >= 2 || S.f.color === x.v).sort((a, b) => b.c - a.c).slice(0, 7);
  const moving = live.filter(i => !i.rejected && !i.dupOf && mediaKind(i) !== 'image').length;
  patch($('#fLook'), [
    chip('theme', 'dark', 'Dark'), chip('theme', 'light', 'Light'),
    chip('format', 'mobile', 'Mobile'), chip('format', 'desktop', 'Desktop'),
    moving >= 2 || S.f.motion ? h('button', { class: 'chip', type: 'button', 'aria-pressed': String(S.f.motion), onclick: () => { S.f.motion = !S.f.motion; sig('filter', null, { name: 'motion' }); render(); } }, 'Moving', h('small', { text: moving })) : null,
    ...colours.map(({ v, c }) => h('button', { class: 'swatch', type: 'button', title: `${v === 'mono' ? 'Black and white' : v[0].toUpperCase() + v.slice(1)} accent · ${c}`, 'aria-label': `${v} accent`, 'aria-pressed': String(S.f.color === v), style: `--sw:${SWATCH[v]}`, onclick: () => toggle('color', v) })),
  ]);
}

function renderBrief() {
  const p = S.plan, el = $('#brief');
  if (!p && S.reading) {
    el.hidden = false;
    patch(el, [h('div', { class: 'grp looking' }, 'Reading your ask', h('span', { class: 'desc', text: 'the exact pattern, the products known for it, the words that prove a match…' }))]);
    return;
  }
  if (!p) { el.hidden = true; return; }
  el.hidden = false;
  // The ask, dissected: the exact pattern (head), where it lives (context), what it's about (domain).
  const heads = p.slots.filter(s => s.role !== 'in'), ctx = p.slots.filter(s => s.role === 'in');
  const slotTag = sl => h('span', { class: 'tag must', title: sl.desc || `Any of: ${sl.names.join(' · ')}`, text: sl.group ? `${sl.said}: ${sl.names.slice(0, 3).join(' · ')}${sl.names.length > 3 ? ` +${sl.names.length - 3}` : ''}` : sl.names[0] });
  const desc = p.looking || (heads.length === 1 ? heads[0].desc : null);
  const domain = p.domain || heads.find(s => s.scoped)?.scoped;
  const boosts = p.slots.length ? p.rest.filter(w => !(p.must || []).includes(w)) : [];
  // One click to the next, sharper search: the pattern's neighbours, the same on mobile, desktop or dark.
  const R = p.refine || [], near = R.filter(r => r.kind === 'near'), variants = R.filter(r => r.kind === 'variant');
  const go = r => h('button', { class: 'tag pick', type: 'button', title: `Search “${r.q}”`, onclick: () => { sig('refine', null, { kind: r.kind, text: r.text }); hunt(r.q); }, text: r.text });
  // The products known for the pattern: a click narrows what's found to that product's own work, at once.
  const brand = n => {
    const k = S.f.text.toLowerCase() === n.toLowerCase(), c = brandCount(n);
    return h('button', { class: `tag pick${k ? ' on' : ''}${c ? '' : ' none'}`, type: 'button', 'aria-pressed': String(k),
      title: c ? `Show only the ${c} result${c === 1 ? '' : 's'} from or about ${n}${k ? ' (click again for all)' : ''}` : `Nothing from ${n} yet: search it`,
      onclick: () => byBrand(n, c, R.find(r => r.kind === 'product' && r.text === n)), text: c ? `${n} ${c}` : n });
  };
  // The pattern guide: what great looks like (three things to judge every result by), and its states, each a
  // search away ("ai chat interface" → "… streaming response"), so a reference collects the whole pattern.
  const G = S.boardView ? null : S.guide, ask = S.q || p.ask || '';
  const stateGo = st => {
    const q = S.stateQ ? S.stateQ(ask, st) : `${ask} ${st}`;
    return h('button', { class: 'tag pick', type: 'button', title: `Search “${q}”`, onclick: () => { sig('refine', null, { kind: 'state', text: st }); hunt(q); }, text: st });
  };
  const notesBtn = G ? h('button', { class: `notes-btn${S.notes ? ' on' : ''}`, type: 'button', 'aria-expanded': String(S.notes), title: `Three things to judge every ${G.name} by`, onclick: toggleNotes, text: 'What great looks like' }) : null;
  const dym = p.didYouMean;
  patch(el, [
    S.boardView ? h('div', { class: 'grp looking' }, 'Shared board', h('span', { class: 'desc', text: `${S.boardView.title} · ${S.items.length} saved` }),
      h('button', { class: 'tag pick', type: 'button', onclick: saveAll, text: 'Save all to my board' })) : null,
    S.probe?.alts?.length > 1 ? h('div', { class: 'grp' }, 'Your picture looks like', S.probe.alts.map(a => h('button', { class: `tag pick${a.q === S.q ? ' on' : ''}`, type: 'button',
      title: a.q === S.q ? 'Searching this now' : `Search “${a.q}” instead, ranked by likeness to your picture`, onclick: () => a.q !== S.q && hunt(a.q, { probe: S.probe }), text: a.name }))) : null,
    dym ? h('div', { class: 'grp dym' }, 'Did you mean', h('button', { class: 'tag pick', type: 'button', onclick: () => { sig('refine', null, { kind: 'didyoumean', text: dym }); hunt(dym); }, text: dym })) : null,
    desc || notesBtn ? h('div', { class: 'grp looking' }, desc ? ['Looking for', h('span', { class: 'desc', text: desc })] : null, notesBtn) : null,
    G && S.notes ? h('ol', { class: 'grp notes', 'aria-label': `What great ${G.name} looks like` }, G.great.map(t => h('li', { text: t }))) : null,
    heads.length ? h('div', { class: 'grp' }, 'Pattern', heads.map(slotTag)) : p.rest.length ? h('div', { class: 'grp' }, 'Must match', (p.must?.length ? p.must : p.rest).map(w => h('span', { class: 'tag must', text: w }))) : null,
    ctx.length ? h('div', { class: 'grp' }, 'Inside', ctx.map(slotTag)) : null,
    domain ? h('div', { class: 'grp' }, 'About', h('span', { class: 'tag must', title: `Results must be about ${domain}`, text: domain })) : null,
    p.slots.length && p.must?.length ? h('div', { class: 'grp' }, 'Must include', p.must.map(w => h('span', { class: 'tag must', title: 'Required in Strict; half of them in Balanced', text: w }))) : null,
    boosts.length ? h('div', { class: 'grp' }, 'Boosts', boosts.map(w => h('span', { class: 'tag', text: w }))) : null,
    p.platform || p.mods.length ? h('div', { class: 'grp' }, 'Leaning', [p.platform, ...p.mods].filter(Boolean).map(x => h('span', { class: 'tag', text: x }))) : null,
    p.reread ? h('div', { class: 'grp' }, h('span', { class: 'tag tier', title: 'A language model read this ask differently from the keyword parser: results are searched for and held to its read', text: 'Read by AI' })) : null,
    p.style?.length ? h('div', { class: 'grp' }, 'In the style of', p.style.map(n => h('span', { class: 'tag', title: 'A look to follow, never required', text: n }))) : null,
    p.tier ? h('div', { class: 'grp' }, h('span', { class: 'tag tier', title: 'Boosts shipped work from real products; penalises templates and kits', text: 'Flagship bar' })) : null,
    p.fresh ? h('div', { class: 'grp' }, h('span', { class: 'tag tier', title: 'Searches Product Hunt, Peerlist, Uneed and BetaList for the last month\'s launches straight away', text: 'Fresh launches' })) : null,
    p.media.length ? h('div', { class: 'grp' }, 'Prefers', p.media.map(m => h('span', { class: 'tag', text: m }))) : null,
    p.not.length ? h('div', { class: 'grp' }, 'Excludes', p.not.map(n => h('span', { class: 'tag not', text: n }))) : null,
    p.products?.length ? h('div', { class: 'grp' }, 'Shipped by', p.products.map(brand)) : null,
    // (The design systems' own pages for the pattern, as their searches found them: guidance, not pictures.)
    S.refs.length && !S.boardView ? h('div', { class: 'grp refs' }, 'Defined by', S.refs.map(r => h('a', { class: 'tag ref', href: r.url, target: '_blank', rel: 'noopener noreferrer', title: `${r.title}\n${r.url}`, onclick: () => sig('refine', null, { kind: 'system', text: r.name }), text: r.name }))) : null,
    G || near.length || variants.length ? h('div', { class: 'grp next' },
      G ? ['States', G.states.map(stateGo)] : null,
      G && (near.length || variants.length) ? h('i', { class: 'sep wide' }) : null,
      near.length || variants.length ? ['Sharpen', near.map(go), near.length && variants.length ? h('i', { class: 'sep' }) : null, variants.map(go)] : null) : null,
  ]);
}
function toggleNotes() {
  S.notes = !S.notes;
  try { localStorage.setItem('ph.notes', S.notes ? 'on' : 'off'); } catch {}
  renderBrief();
}
// Results from or about a product: its own pages' pictures (their source is the product) or captions naming it.
const brandCount = n => { const q = n.toLowerCase(); return S.items.filter(it => !it.broken && !it.rejected && !it.dupOf && !waits(it) && `${it.title} ${it.author} ${it.source} ${it.desc}`.toLowerCase().includes(q)).length; };
function byBrand(n, count, r) {
  sig('refine', null, { kind: 'product', text: n });
  if (!count && r) return hunt(r.q);
  S.f.text = S.f.text.toLowerCase() === n.toLowerCase() ? '' : n;
  $('#fText').value = S.f.text;
  render(); renderBrief();
}

function visionChip() {
  const about = 'Each image is checked in your browser by an open vision model (MobileCLIP): is it an interface (not a portrait, logo, icon or abstract render), and does it look like the pattern you asked for?';
  if (S.visErr) return h('span', { class: 'src err', title: `The vision check couldn't start in this browser (${S.visErr}): results are matched on their words only, so portraits, icons and renders can get through.` },
    h('i'), 'Vision check', h('b', { text: 'off' }), h('span', { text: "couldn't start here" }));
  if (!canSee && S.items.length) return h('span', { class: 'src off', title: 'This browser has no Web Workers or WebAssembly (or Data Saver is on): results are matched on their words only.' }, h('i'), 'Vision check', h('b', { text: 'off' }));
  if (!S.vis) return null;
  const { done, lost, total } = S.vis.progress();
  if (!total) return null;
  const st = done + lost >= total ? 'ok' : 'run';
  return h('span', { class: `src ${st}`, title: about },
    h('i'), 'Vision check', h('b', { text: `${done}/${total}` }),
    S.rejectedN ? h('span', { text: `${S.rejectedN} off-brief, hidden` }) : null,
    lost ? h('span', { title: "Their pictures couldn't be fetched for the check: they're shown unchecked", text: `${lost} unchecked` }) : null,
    S.visSlow && st === 'run' ? h('span', { title: 'The check stalled on this device: results show before it has looked, and anything off-brief is hidden as it gets to it', text: 'slow here' }) : null);
}
// Where the hunt is: one quiet line (sources answered, the vision check), the sources themselves a click away.
function renderSources() {
  const el = $('#sources');
  if (!S.q || S.boardView) { el.hidden = true; return; }
  el.hidden = false;
  let sum = el.querySelector('.srcsum'), all = el.querySelector('.srcall');
  if (!sum) {
    sum = h('div', { class: 'srcsum' }, h('i', { class: 'dot' }), h('span', { class: 'txt' }), h('span', { class: 'vis' }),
      h('button', { class: 'linkish', type: 'button', 'aria-controls': 'srcAll', onclick: () => { S.srcOpen = !S.srcOpen; renderSources(); } }));
    all = h('div', { class: 'srcall', id: 'srcAll' });
    el.replaceChildren(sum, all);
  }
  const st = k => S.status[k]?.state;
  const started = S.sources.filter(s => s.enabled && st(s.key)), n = k => started.filter(s => st(s.key) === k).length;
  const run = n('run'), ok = n('ok'), err = started.filter(s => st(s.key) === 'err');
  const capped = err.filter(s => /budget|limit/i.test(S.status[s.key].error || '')).length;
  const later = S.huntState ? waiting().filter(s => !st(s.key)).length : 0;
  sum.className = `srcsum ${run || S.busy || S.widening ? 'run' : err.length && !ok ? 'err' : 'ok'}`;
  const txt = S.reading && !S.plan ? 'Reading your ask…'
    : run || (S.busy && !started.length) ? `Searching ${started.length || 'the'} ${started.length === 1 ? 'source' : 'sources'} live${ok ? ` · ${ok} answered` : ''}`
    : `${ok} ${ok === 1 ? 'source' : 'sources'} searched live${err.length ? ` · ${err.length} didn't answer${capped ? ` (${capped} at today's free limit)` : ''}` : ''}${later ? ` · ${later} more on Search wider` : ''}`;
  const t = sum.querySelector('.txt');
  if (t.textContent !== txt) t.textContent = txt;
  patch(sum.querySelector('.vis'), [visionChip()]);
  const b = sum.querySelector('button'), bt = S.srcOpen ? 'Hide sources' : 'Sources';
  if (b.textContent !== bt) b.textContent = bt;
  b.setAttribute('aria-expanded', String(S.srcOpen));
  all.hidden = !S.srcOpen;
  if (!S.srcOpen) return;
  patch(all, S.sources.map(s => {
    const st = S.status[s.key] || {};
    const cls = !s.enabled ? 'off' : s.lazy && !st.state ? 'lazy' : st.state || '';
    const label = !s.enabled ? (s.needs === 'DESIGN_PROXY' ? 'not set up' : staticLib ? 'needs key' : `add ${s.needs}`) : st.state === 'ok' ? null : st.state === 'err' ? st.error : st.state === 'run' ? 'searching' : s.lazy ? 'search now' : '';
    // A source waiting for this ask runs on its own when its chip is clicked.
    const now = s.enabled && s.lazy && !st.state && !!S.huntState && !S.busy;
    return h(now ? 'button' : 'span', { class: `src ${cls}`, type: now ? 'button' : null, onclick: now ? () => wider([s.key]) : null,
      title: st.error || (s.enabled ? (s.lazy && !st.state ? 'Click to search it now, or choose Search wider for all (each search spends the site\'s free allowance)' : '') : s.needs === 'DESIGN_PROXY' ? 'Design sites need the site\'s search proxy: see README, "Design sites"' : `Set ${s.needs} in .env to enable`) },
      h('i'), s.name,
      st.state === 'ok' ? h('b', { text: `${st.kept}/${st.found}` }) : null,
      st.ms ? `${(st.ms / 1000).toFixed(1)}s` : null,
      label ? h('span', { text: label.length > 40 ? label.slice(0, 40) + '…' : label }) : null);
  }));
}

/* ---------- search ---------- */
function setBusy(b) {
  S.busy = b;
  const g = $('#go');
  g.textContent = b ? 'Stop' : 'Hunt';
  g.classList.toggle('busy', b);
}
let tick;
/** A hunt. probe: an image search's picture ({ vec, thumb }), to rank what's found by likeness to it. */
function hunt(q, { probe = null } = {}) {
  q = (q ?? $('#q').value).trim();
  if (!q) { $('#q').focus(); return; }
  if (S.es) S.es.close();
  closeSuggest();
  $('#q').value = q;
  const url = new URL(location.href);
  for (const k of ['board', 'save', 'like', 'from', 'title']) url.searchParams.delete(k);
  url.searchParams.set('q', q); url.searchParams.set('s', S.strict);
  history.replaceState(null, '', url);
  S.boardView = null; S.probe = probe; S.tracked = false; S.askKeys = null;
  fb(m => m.newHunt());
  for (const it of S.items) it.el?.remove();
  S.items = []; S.byId.clear(); S.status = {}; S.doneInfo = null; S.plan = null; S.reading = false; S.guide = null; S.refs = [];
  S.q = q; S.huntStrict = S.strict; S.huntState = null; S.widening = false; S.widerNote = ''; S.like = null; S.showBuild = null;
  S.vis?.stop(); S.vis = null; S.rejectedN = 0; S.visSlow = false;
  // (Pictures wait for the check from the first result on, unless it already failed to start in this tab.)
  S.visOn = canSee && !S.visErr;
  const strictness = S.strict;
  S.f.sources.clear(); S.f.origins.clear(); S.f.text = ''; $('#fText').value = '';
  S.f.theme = S.f.color = S.f.format = null; S.f.motion = false;
  S.startedAt = Date.now();
  setBusy(true); render(); renderSources();
  clearInterval(tick); tick = setInterval(() => renderStat(S.shownN), 200);
  const on = {
    reading: () => { S.reading = true; renderBrief(); renderSources(); },
    plan: d => {
      S.plan = d; S.reading = false; renderBrief(); startVision(d, strictness, run);
      loadGuide().then(m => { if (run !== S.run && S.run !== run + 1) return; S.guide = m.guideFor(d); S.stateQ = m.stateQuery; renderBrief(); }).catch(() => {});
      // Results this hunt verifies are filed under the ask's patterns (not in Explore, which is loose).
      fb(m => { if (run === S.run || S.run === run + 1) { S.askKeys = m.askKeys(d); m.setAsk(strictness === 'explore' ? [] : S.askKeys); } });
    },
    sources: d => { S.sources = d; renderSources(); },
    // (The index's answer brings what designers did with each result: everything found is re-ranked by it.)
    status: d => { S.status[d.key] = d; if (d.refs) addRefs(d.refs); renderSources(); if (d.key === 'index' && d.state === 'ok') { learn(S.items); render(); } },
    items: addItems,
    done: d => { S.doneInfo = d; finish(); },
  };
  const run = ++S.run;
  watchVision(run);
  MODE.then(async health => {
    if (run !== S.run) return;
    if (health) {
      const es = new EventSource(`api/hunt?q=${encodeURIComponent(q)}&strict=${S.strict}`);
      S.es = es;
      for (const ev of Object.keys(on)) es.addEventListener(ev, e => on[ev](JSON.parse(e.data)));
      es.addEventListener('error', () => { if (S.busy) finish(); });
    } else {
      const [lib] = await Promise.all([loadStatic(), CONFIG]);
      if (run !== S.run) return;
      S.lib = lib;
      lib.runHunt(q, S.strict, lib.sources, (ev, d) => { if (run === S.run) on[ev](d); }, { timeout: 15000 })
        .then(d => { if (S.run === run + 1) { S.huntState = d.state; render(); renderSources(); } }) // finish() bumped run
        .catch(() => { if (run === S.run) finish(); });
    }
  });
}
// The design systems' own pages for the pattern ("Defined by"): one per system, the first found, six at most.
function addRefs(list) {
  const have = new Set(S.refs.map(r => r.name));
  for (const r of list) if (r?.name && safe(r.url) && !have.has(r.name) && S.refs.length < 6) { have.add(r.name); S.refs.push(r); }
  briefSoon();
}
function addItems(d) {
  for (const it of d) if (!S.byId.has(it.id)) { S.byId.set(it.id, it); S.items.push(it); }
  learn(d);
  render(); S.vis?.add(d);
}
/**
 * What designers did with each result moves it (feed.js adds it.learned to its rank): its pins, copies,
 * opens and clicks to the source against its views (0 to +10), its source's pin rate (−4 to +4), and the
 * three results pinned most for this pattern (+12, marked "Saved most").
 */
function learn(list) {
  if (!FB) { if (list.length) loadFb().then(() => { learn(list); render(); }).catch(() => {}); return; }
  const info = S.lib?.indexInfo?.();
  const fresh = info && info.at >= S.startedAt, top = new Set(fresh ? info.top : []);
  for (const it of list) {
    const key = FB.keyOf(it), st = it.stats || (fresh ? info.stats.get(key) : null);
    it.saved = top.has(key);
    it.learned = (st ? FB.boostOf(st) : 0) + (info?.weights?.[it.sourceKey] || 0) + (it.saved ? 12 : 0);
    if (it.saved && it.el && !it.el.querySelector('.badge.saved')) it.el.append(savedBadge());
  }
}
// The sources held back for this ask (all of them, or the one whose chip was clicked), run now and merged into what's shown (no repeats).
async function wider(only) {
  const keys = waiting().map(s => s.key).filter(k => !Array.isArray(only) || only.includes(k)), run = S.run;
  if (!keys.length || !S.huntState || S.busy || S.widening) return;
  const lib = await loadStatic();
  for (const s of S.sources) if (keys.includes(s.key)) s.lazy = false;
  S.widening = true; render(); renderSources();
  const d = await lib.runHunt(S.q, S.huntStrict, lib.sources, (ev, x) => {
    if (S.run !== run) return;
    if (ev === 'status') { S.status[x.key] = x; if (x.refs) addRefs(x.refs); renderSources(); } else if (ev === 'items') addItems(x);
  }, { only: keys, state: S.huntState, timeout: 15000 }).catch(() => null);
  if (S.run !== run) return;
  if (d && S.doneInfo) S.doneInfo = { ...S.doneInfo, total: S.doneInfo.total + d.total, kept: S.doneInfo.kept + d.kept, ms: S.doneInfo.ms + d.ms };
  // Say what it found, or why it found nothing.
  const st = keys.map(k => S.status[k] || {}), capped = st.filter(x => /budget/i.test(x.error || '')).length, failed = st.filter(x => x.state === 'err').length - capped;
  S.widerNote = !d ? 'Search wider failed: try again.'
    : `Searched ${keys.length} more ${keys.length === 1 ? 'source' : 'sources'}: ${d.kept ? `${d.kept} new ${d.kept === 1 ? 'match' : 'matches'}` : 'no new matches'}`
      + (capped ? `. ${capped} at today's free search limit (cached asks still work; it resets at midnight UTC)` : '') + (failed ? `. ${failed} didn't answer` : '') + '.';
  S.widening = false; render(); renderSources();
}
// A stall (the model still downloading on a slow line, a busy device): 6s with pictures waiting and no
// check landing, and this hunt's results show unchecked; the check catches up and hides what's off-brief.
function watchVision(run) {
  clearInterval(S.visWatch);
  const since = Date.now();
  S.visWatch = setInterval(() => {
    if (S.run !== run && S.run !== run + 1 || !S.visOn || S.visSlow) return clearInterval(S.visWatch);
    const idle = S.vis ? S.vis.progress().idle : Date.now() - since;
    if (idle > 6000 && S.items.some(it => !it.held && waits(it))) { S.visSlow = true; render(); renderSources(); }
  }, 1000);
}
// Vision runs in workers as results land and re-ranks them as checks come back.
async function startVision(intent, strictness, run) {
  const live = () => run === S.run || S.run === run + 1; // finish() bumps run once
  const off = e => { if (!live()) return; S.visOn = false; S.visErr = e ? String(e.message || e).slice(0, 120) : null; render(); renderSources(); };
  const V = await loadVision().catch(e => (off(e), null));
  if (!V || !live() || !intent) return;
  if (!V.supported()) return off(null);
  const { withVision } = await loadRank();
  // (A failure to start is reported, and the next hunt tries again; once it starts, the report goes.)
  V.init().then(() => { if (S.visErr) { S.visErr = null; renderSources(); } }, off);
  S.vis = V.session(intent, results => {
    if (!live()) return;
    let rejected = 0;
    for (const [id, v] of results) {
      const it = S.byId.get(id);
      if (!it || it.reported) continue;
      if (v.failed) { it.visionLost = true; continue; } // shown unchecked (the chip says how many)
      it.look = v; // (what the check saw, kept for ?debug)
      it.dupOf = v.dupOf || null; // the same picture, already shown from a better-ranked result
      if (v.px && FB) it.pix = { ...(it.pix || {}), ...FB.tagsOf(v.px, it.media) };
      const r = withVision({ ...it, score: it.base ?? it.score }, v, strictness);
      it.rejected = !r; if (!r) { rejected++; continue; }
      it.score = r.score; it.vision = v;
      // Verified here: filed in the index for the next designer who asks (the same picture once, the best copy).
      if (!v.dupOf && FB) FB.verified(it, { vec: S.vis?.vecOf(id), px: v.px, ui: v.ui, match: v.match });
      const b = it.el?.querySelector('.score');
      if (b) { b.textContent = it.score; b.title = `Match to your brief · text ${it.base}${v.match != null ? ` · looks ${v.match >= 0 ? '+' : ''}${v.match.toFixed(1)}σ like the pattern` : ''} · UI ${Math.round(v.ui * 100)}%`; b.classList.add('seen'); }
    }
    S.rejectedN = rejected;
    render(); renderSources();
  });
  S.vis.add(S.items);
}
function finish() {
  if (!S.tracked && S.q && !S.boardView) {
    S.tracked = true;
    const n = S.items.filter(i => !i.broken && !i.rejected && !i.dupOf).length, heads = (S.plan?.slots || []).filter(x => x.role !== 'in').length;
    sig('hunt', null, { ask: S.q, keys: S.askKeys || [], n, free: !heads, image: !!S.probe });
  }
  S.run++;
  S.es?.close(); S.es = null;
  clearInterval(tick);
  setBusy(false); render(); renderSources();
}

/* ---------- lightbox ---------- */
let lbItem = null;
function openLb(it) {
  if (lbItem !== it) sig('open', it);
  lbItem = it;
  const m = it.media, box = $('#lbMedia');
  let node;
  if (m.type === 'embed' && m.provider === 'youtube') node = h('iframe', { src: `https://www.youtube-nocookie.com/embed/${m.id}?autoplay=1&mute=1&rel=0&modestbranding=1`, allow: 'autoplay; fullscreen; picture-in-picture', allowfullscreen: true, title: it.title });
  else if (m.type === 'embed' && m.provider === 'vimeo') node = h('iframe', { src: `https://player.vimeo.com/video/${m.id}?autoplay=1&muted=1`, allow: 'autoplay; fullscreen; picture-in-picture', allowfullscreen: true, title: it.title });
  else if (m.type === 'video') { node = h('video', { src: m.src, controls: true, autoplay: true, loop: true, muted: true, playsinline: true, poster: safe(m.poster) }); node.muted = true; }
  else node = h('img', { src: m.full || m.src, referrerpolicy: 'no-referrer', alt: it.title || '' });
  box.replaceChildren(node);
  $('#lbMeta').textContent = [it.source, it.author !== it.source ? it.author : null, year(it.date), it.origin].filter(Boolean).join(' · ');
  $('#lbTitle').textContent = it.title || '(untitled)';
  $('#lbMatch').replaceChildren(...lbMatch(it));
  $('#lbWhy').replaceChildren(...(it.why || []).map(w => h('span', { text: w })), it.brand ? h('span', { class: 'brand', text: it.brand }) : '');
  $('#lbDesc').textContent = (it.desc || '').slice(0, 1200);
  // What to study in it: the pattern guide's three marks of great work.
  const G = S.boardView ? null : S.guide, gd = $('#lbGuide');
  gd.hidden = !G;
  if (G) gd.replaceChildren(h('h3', { text: 'Judge it by' }), h('ol', {}, G.great.map(t => h('li', { text: t }))));
  const same = S.items.filter(x => x.source === it.source && !x.broken && !x.rejected && !x.dupOf && !waits(x)).length, ms = $('#lbSource');
  ms.hidden = same < 2 || !!S.boardView || (S.f.sources.size === 1 && S.f.sources.has(it.source));
  ms.textContent = `More from ${it.source}`; ms.title = `Show only the ${same} results from ${it.source}`;
  const open = $('#lbOpen');
  if (safe(it.url)) { open.href = it.url; open.hidden = false; } else open.hidden = true;
  const cp = $('#lbCopy');
  cp.hidden = !canCopy || !(m.type === 'image' || m.type === 'gif');
  cp.textContent = 'Copy image'; cp.disabled = false;
  const rp = $('#lbReport');
  rp.hidden = !!S.boardView; rp.disabled = !!it.reported; rp.textContent = it.reported ? 'Reported' : 'Not a match';
  updateLbPin();
  $('#lb').hidden = false;
  document.body.style.overflow = 'hidden';
}
/** Why a result is here: its match to the brief and, once the vision check has looked, how much it looks the part. */
function lbMatch(it) {
  if (S.boardView) return [];
  const v = it.vision, name = S.guide?.name || S.plan?.slots?.find(s => s.role !== 'in')?.names?.[0] || 'the pattern';
  const bar = (label, f, title) => h('div', { class: 'meter', title }, h('span', { text: label }), h('i', {}, h('b', { style: `width:${Math.round(Math.max(0.04, Math.min(1, f)) * 100)}%` })));
  return [
    h('div', { class: 'lb-score' }, h('b', { text: it.score }), h('span', { text: 'match to your brief' })),
    v?.match != null ? bar(`Looks like ${name}`, (v.match + 1) / 4, `${v.match >= 0 ? '+' : ''}${v.match.toFixed(1)}σ against pictures of other patterns, as the vision check sees it`) : null,
    v?.ui != null ? bar('A real interface', v.ui, `The vision check is ${Math.round(v.ui * 100)}% sure this is an interface, not a portrait, logo or render`) : null,
  ].filter(Boolean);
}
function closeLb() { $('#lb').hidden = true; $('#lbMedia').replaceChildren(); document.body.style.overflow = ''; lbItem = null; }
function stepLb(d) { const v = shownList(); const i = v.indexOf(lbItem); if (i < 0) return; const n = v[(i + d + v.length) % v.length]; if (n) openLb(n); }
function updateLbPin() { const b = $('#lbPin'); const on = !!(lbItem && pins[lbItem.id]); b.textContent = on ? 'Pinned' : 'Pin'; b.setAttribute('aria-pressed', String(on)); }
$('#lbClose').onclick = closeLb;
$('#lbPrev').onclick = () => stepLb(-1);
$('#lbNext').onclick = () => stepLb(1);
$('#lbPin').onclick = () => lbItem && togglePin(lbItem);
$('#lbSimilar').onclick = () => lbItem && moreLike(lbItem);
$('#lbOpen').addEventListener('click', () => lbItem && sig('source', lbItem));
// "Not a match": hidden here at once; two designers' reports take it out of the index for everyone.
function report(it) {
  if (!it || it.reported || S.boardView) return;
  it.reported = true;
  sig('report', it);
  const next = (() => { const v = shownList(), i = v.indexOf(it); return v[i + 1] || v[i - 1] || null; })();
  it.rejected = true; it.el?.remove();
  render();
  if (next) openLb(next); else closeLb();
}
$('#lbReport').onclick = () => report(lbItem);
$('#lbSource').onclick = () => {
  if (!lbItem) return;
  S.f.sources.clear(); S.f.sources.add(lbItem.source); S.moreOpen = true;
  sig('filter', null, { name: 'source:viewer' });
  closeLb(); render();
  scrollTo({ top: Math.max(0, grid.getBoundingClientRect().top + scrollY - 140), behavior: 'smooth' });
};
// Copy image: the picture as a PNG on the clipboard, to paste straight into Figma, FigJam, Keynote or a doc.
// (Through wsrv.nl, the same open image proxy the vision check uses: any host, with CORS, GIFs as their first
// frame, at up to 2400px. The clipboard takes PNG only.)
const canCopy = typeof ClipboardItem !== 'undefined' && !!navigator.clipboard?.write;
async function copyImage(it) {
  const m = it?.media, b = $('#lbCopy');
  if (!canCopy || !m || b.hidden || b.disabled) return;
  const src = m.full || m.src;
  b.disabled = true; b.textContent = 'Copying…';
  try {
    // (The blob's promise goes in as is: Safari only allows a write started by the click itself.)
    const png = fetch(`https://wsrv.nl/?url=${encodeURIComponent(src)}&w=2400&h=2400&fit=inside&we&output=png`)
      .then(r => { if (!r.ok) throw new Error(r.status); return r.blob(); }).then(x => new Blob([x], { type: 'image/png' }));
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': png })]);
    b.textContent = 'Copied: paste it anywhere';
    sig('copy', it);
  } catch { b.textContent = "Couldn't copy: try Open source"; }
  setTimeout(() => { if (lbItem === it) { b.textContent = 'Copy image'; b.disabled = false; } }, 2200);
}
$('#lbCopy').onclick = () => copyImage(lbItem);
// "More like this": by look, among this hunt's results (the vision model's image vectors). Before
// an image has been checked, or without vision, it hunts again with what the result is known for.
function moreLike(it) {
  sig('more', it);
  if (S.vis?.has(it.id)) {
    S.like = { id: it.id };
    if (!$('#lb').hidden) closeLb();
    render();
    scrollTo({ top: Math.max(0, grid.getBoundingClientRect().top + scrollY - 140), behavior: 'smooth' });
    return;
  }
  const base = S.plan?.slots?.map(s => s.said).join(' ') || S.plan?.rest?.join(' ') || '';
  const extra = it.brand || (it.why || []).find(w => !base.includes(w)) || '';
  if (!$('#lb').hidden) closeLb();
  hunt(`${base} ${extra}`.trim());
}
$('#lb').addEventListener('click', e => { if (e.target.id === 'lb' || e.target.id === 'lbMedia') closeLb(); });
addEventListener('keydown', e => {
  if ($('#lb').hidden) { if (e.key === '/' && document.activeElement !== $('#q')) { e.preventDefault(); $('#q').focus(); } return; }
  if (e.key === 'Escape') closeLb();
  if (e.key === 'ArrowRight') stepLb(1);
  if (e.key === 'ArrowLeft') stepLb(-1);
  if (e.key.toLowerCase() === 'p') lbItem && togglePin(lbItem);
  if (e.key.toLowerCase() === 'm') lbItem && moreLike(lbItem);
  if (e.key.toLowerCase() === 'c' && !e.metaKey && !e.ctrlKey && !getSelection()?.toString()) copyImage(lbItem);
  if (e.key.toLowerCase() === 'x') report(lbItem);
});

/* ---------- board ---------- */
function togglePin(it) {
  // (A pin is the strongest signal there is: where it sat in the feed says how deep designers look.)
  if (pins[it.id]) { delete pins[it.id]; sig('unpin', it); }
  else {
    pins[it.id] = { id: it.id, title: it.title, url: it.url, source: it.source, sourceKey: it.sourceKey, author: it.author, media: it.media, score: it.score, query: S.plan?.ask || '', pinnedAt: new Date().toISOString() };
    sig('pin', it, { pos: shownList().indexOf(it) });
  }
  savePins();
  const b = it.el?.querySelector('.pin');
  if (b) { b.setAttribute('aria-pressed', String(!!pins[it.id])); b.textContent = pins[it.id] ? 'Pinned' : 'Pin'; }
  updateLbPin();
  if (!$('#drawer').hidden) renderBoard();
}
function renderBoardCount() { $('#boardCount').textContent = Object.keys(pins).length; }
function renderBoard() {
  const list = Object.values(pins).sort((a, b) => b.pinnedAt.localeCompare(a.pinnedAt));
  $('#board').replaceChildren(...(list.length ? list.map(p => {
    const thumb = p.media.type === 'embed' || p.media.type === 'video' ? p.media.poster : p.media.src;
    return h('div', { class: 'bi' },
      thumb ? h('img', { src: thumb, referrerpolicy: 'no-referrer', loading: 'lazy', alt: '' }) : null,
      h('div', {}, safe(p.url) ? h('a', { href: p.url, target: '_blank', rel: 'noopener noreferrer', text: p.title || p.url }) : p.title,
        h('br'), h('small', { text: `${p.source}${p.query ? ` · “${p.query}”` : ''} ` }),
        h('button', { type: 'button', text: 'Remove', onclick: () => { delete pins[p.id]; savePins(); renderBoard(); } })));
  }) : [h('p', { class: 'empty', text: 'Pin results to collect them here.' })]));
}
$('#boardBtn').onclick = () => { renderBoard(); $('#drawer').hidden = false; };
$('#closeDrawer').onclick = () => { $('#drawer').hidden = true; };
$('#copyMd').onclick = async e => {
  const md = Object.values(pins).map(p => {
    const src = p.media.type === 'embed' ? p.url : p.media.src;
    return `- [${p.title || 'Untitled'}](${p.url}) — ${p.source}${p.author ? `, ${p.author}` : ''}\n  ${p.media.type === 'image' || p.media.type === 'gif' ? `![](${src})` : `media: ${src}`}`;
  }).join('\n');
  try { await navigator.clipboard.writeText(md); e.target.textContent = 'Copied'; } catch { e.target.textContent = 'Copy failed'; }
  setTimeout(() => { e.target.textContent = 'Copy Markdown'; }, 1500);
};
$('#dlJson').onclick = () => {
  const a = h('a', { href: URL.createObjectURL(new Blob([JSON.stringify(Object.values(pins), null, 2)], { type: 'application/json' })), download: 'patternhunt-board.json' });
  a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};

/* ---------- autocomplete ---------- */
// As the ask is typed: the patterns the site knows (their names, the phrases designers use, the brand
// names that stand for them), and asks other designers made (three or more of them; no one's own words).
let phrases = null;
async function vocab() {
  if (phrases) return phrases;
  const T = (await import('./lib/taxonomy.js')).default, out = new Map();
  const add = (text, hint, w) => { text = String(text || '').toLowerCase().trim(); if (text.length > 2 && !out.has(text)) out.set(text, { text, hint, w }); };
  for (const p of T.patterns) { add(p.design || p.name, null, 3); add(p.name, null, 3); }
  for (const p of T.patterns) for (const a of p.aliases) add(a, p.name, 1);
  for (const g of T.groups) if (g.label) add(`${g.label} patterns`, `${g.of.length} patterns`, 2);
  return (phrases = [...out.values()]);
}
function localMatches(q, list) {
  q = q.toLowerCase().replace(/\s+/g, ' ').trimStart();
  const whole = q.trim();
  if (whole.length < 2) return [];
  const at = (t, p) => (t.startsWith(p) ? 2 : t.includes(` ${p}`) ? 1 : 0);
  const r = list.map(x => ({ ...x, s: at(x.text, whole) })).filter(x => x.s).map(x => ({ ...x, s: x.s + x.w }));
  // "fintech onbo" → "fintech onboarding": the last word completed, the ones before kept.
  const words = whole.split(' '), tail = words.pop(), head = words.join(' ');
  if (r.length < 6 && head && tail.length >= 2) r.push(...list.filter(x => (at(x.text, tail) === 2 || (x.w > 1 && at(x.text, tail))) && !x.text.split(' ').some(w => words.includes(w))).map(x => ({ text: `${head} ${x.text}`, hint: x.hint, s: x.w + at(x.text, tail) - 2 })));
  const seen = new Set();
  return r.sort((a, b) => b.s - a.s || a.text.length - b.text.length).filter(x => x.text !== whole && !seen.has(x.text) && seen.add(x.text)).slice(0, 6);
}
const sug = { list: [], sel: -1, t: null, n: 0 };
function closeSuggest() { sug.list = []; sug.sel = -1; clearTimeout(sug.t); sug.n++; const el = $('#suggest'); if (el) { el.hidden = true; el.replaceChildren(); } $('#q')?.setAttribute('aria-expanded', 'false'); }
function drawSuggest() {
  const el = $('#suggest');
  if (!sug.list.length) { closeSuggest(); return; }
  el.replaceChildren(...sug.list.map((x, i) => h('li', { role: 'option', id: `sg${i}`, 'aria-selected': String(i === sug.sel), class: x.popular ? 'pop' : '',
    onmousedown: e => { e.preventDefault(); pickSuggest(x); } },
    h('span', { class: 't', text: x.text }), x.popular ? h('small', { text: 'asked by designers' }) : x.hint ? h('small', { text: x.hint }) : null)));
  el.hidden = false;
  $('#q').setAttribute('aria-expanded', 'true');
  $('#q').setAttribute('aria-activedescendant', sug.sel >= 0 ? `sg${sug.sel}` : '');
}
function pickSuggest(x) { sig('refine', null, { kind: 'suggest' }); closeSuggest(); hunt(x.text); }
async function suggestFor(q) {
  const n = ++sug.n;
  const local = localMatches(q, await vocab());
  if (n !== sug.n) return;
  sug.list = local; sug.sel = -1; drawSuggest();
  // (Other designers' asks: a moment later, once typing pauses.)
  clearTimeout(sug.t);
  sug.t = setTimeout(async () => {
    const pop = (await loadFb().then(m => m.popular(q.trim())).catch(() => [])).map(x => ({ text: x.ask, popular: true }));
    if (n !== sug.n || !pop.length) return;
    const seen = new Set(pop.map(x => x.text));
    sug.list = [...pop.slice(0, 3), ...local.filter(x => !seen.has(x.text))].slice(0, 7); drawSuggest();
  }, 250);
}
$('#q').addEventListener('input', e => { const q = e.target.value; if (q.trim().length < 2) closeSuggest(); else suggestFor(q); });
$('#q').addEventListener('keydown', e => {
  if ($('#suggest').hidden || !sug.list.length) return;
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    // (Past either end: back to what was typed.)
    e.preventDefault();
    const i = sug.sel + (e.key === 'ArrowDown' ? 1 : -1);
    sug.sel = i >= sug.list.length ? -1 : i < -1 ? sug.list.length - 1 : i;
    drawSuggest();
  }
  else if (e.key === 'Enter' && sug.sel >= 0) { e.preventDefault(); pickSuggest(sug.list[sug.sel]); }
  else if (e.key === 'Tab' && sug.sel >= 0) { e.preventDefault(); $('#q').value = sug.list[sug.sel].text; suggestFor($('#q').value); }
  else if (e.key === 'Escape') closeSuggest();
});
$('#q').addEventListener('blur', () => setTimeout(closeSuggest, 120));

/* ---------- image search ---------- */
// A picture instead of words (pasted, dropped, chosen, or ?like=<address> from the browser extension): the
// vision model reads which pattern it shows, the hunt runs for that pattern, and what's found is ranked by
// how much it looks like the picture.
async function imageHunt(input, thumb) {
  if (!canSee) { flash('Image search needs a browser with Web Workers and WebAssembly.'); return; }
  const note = $('#imgNote');
  note.hidden = false; note.textContent = 'Reading your picture…';
  try {
    const V = await loadVision();
    const r = await V.probe(input);
    // The pattern to search: what the index's nearest verified results were found for (three or more close
    // ones agreeing), else the model's own read of the picture. The runners-up stay a click away.
    const [T, near] = await Promise.all([import('./lib/taxonomy.js').then(m => m.default), loadFb().then(m => m.like(r.vec)).catch(() => null)]);
    const byId = id => T.patterns.find(p => p.id === id);
    const agreed = (near?.patterns || []).filter(x => x.near >= 3 && x.share >= 0.4);
    const seen = new Set(), alts = [...agreed.map(x => byId(x.k)), ...r.top.map(x => byId(x.id))]
      .filter(p => p && !seen.has(p.id) && seen.add(p.id)).slice(0, 3).map(p => ({ id: p.id, name: p.name, q: (p.design || p.name).toLowerCase() }));
    if (!alts.length) throw new Error('no pattern matched');
    note.hidden = true;
    hunt(alts[0].q, { probe: { vec: r.vec, thumb, alts, byIndex: agreed.length > 0 } });
  } catch (e) {
    note.textContent = `Couldn't read that picture (${String(e?.message || e).slice(0, 80)}). Try another, or describe it in words.`;
    setTimeout(() => { note.hidden = true; }, 5000);
  }
}
function flash(text) { const n = $('#imgNote'); n.hidden = false; n.textContent = text; setTimeout(() => { n.hidden = true; }, 4000); }
const imageFile = f => f && /^image\//.test(f.type) && f.size < 15e6 ? f : null;
$('#imgBtn').onclick = () => $('#imgFile').click();
$('#imgFile').addEventListener('change', e => { const f = imageFile(e.target.files?.[0]); if (f) imageHunt(f, URL.createObjectURL(f)); e.target.value = ''; });
addEventListener('paste', e => {
  const f = imageFile([...(e.clipboardData?.files || [])][0]);
  if (!f) return;
  e.preventDefault(); imageHunt(f, URL.createObjectURL(f));
});
addEventListener('dragover', e => { if ([...(e.dataTransfer?.types || [])].includes('Files')) { e.preventDefault(); document.body.classList.add('dropping'); } });
addEventListener('dragleave', e => { if (!e.relatedTarget) document.body.classList.remove('dropping'); });
addEventListener('drop', e => {
  document.body.classList.remove('dropping');
  const f = imageFile([...(e.dataTransfer?.files || [])][0]);
  if (!f) return;
  e.preventDefault(); imageHunt(f, URL.createObjectURL(f));
});

/* ---------- shared boards ---------- */
// A board as a link: its results (the same fields the index keeps) stored on the site's proxy, read-only.
const proxyBase = () => String(ENV.DESIGN_PROXY || '').replace(/\/$/, '');
$('#shareBoard').onclick = async e => {
  const b = e.currentTarget, list = Object.values(pins);
  if (!list.length || !proxyBase()) { b.textContent = !list.length ? 'Pin something first' : 'Sharing needs the proxy'; setTimeout(() => { b.textContent = 'Share link'; }, 1800); return; }
  b.disabled = true; b.textContent = 'Sharing…';
  try {
    const title = (list.map(p => p.query).find(Boolean) || 'Patternhunt board').slice(0, 80);
    const r = await fetch(`${proxyBase()}/boards`, { method: 'POST', headers: { 'content-type': 'text/plain' }, credentials: 'omit',
      body: JSON.stringify({ title, items: list.map(p => ({ title: p.title, url: p.url, source: p.source, sourceKey: p.sourceKey, author: p.author, media: p.media, query: p.query })) }) });
    const d = await r.json();
    if (!d.id) throw new Error(d.error || 'failed');
    const link = `${location.origin}${location.pathname}?board=${d.id}`;
    await navigator.clipboard.writeText(link).catch(() => {});
    b.textContent = 'Link copied';
  } catch { b.textContent = "Couldn't share"; }
  setTimeout(() => { b.textContent = 'Share link'; b.disabled = false; }, 2200);
};
async function openBoard(id) {
  await CONFIG;
  if (!proxyBase()) return;
  S.boardView = { id, title: 'Loading…' }; S.plan = { slots: [], rest: [], mods: [], media: [], not: [], refine: [], must: [], products: [] };
  renderBrief();
  try {
    const d = await fetch(`${proxyBase()}/boards/${encodeURIComponent(id)}`, { credentials: 'omit' }).then(r => r.json());
    if (!d.items) throw new Error(d.error || 'no such board');
    S.boardView = { id, title: d.title };
    const list = d.items.map((x, i) => ({ ...x, id: `bd-${x.key || i}`, score: 99, base: 99, vision: { ui: 1 }, origin: x.origin || 'Saved' }));
    S.items = list; S.byId = new Map(list.map(x => [x.id, x])); S.doneInfo = null;
    render(); renderBrief();
  } catch (e) { S.boardView = { id, title: `Couldn't open this board (${String(e?.message || e).slice(0, 60)})` }; renderBrief(); }
}
function saveAll() {
  let n = 0;
  for (const it of S.items) if (!pins[it.id]) { pins[it.id] = { id: it.id, title: it.title, url: it.url, source: it.source, sourceKey: it.sourceKey, author: it.author, media: it.media, score: it.score, query: it.query || S.boardView?.title || '', pinnedAt: new Date().toISOString() }; n++; }
  savePins(); sig('save', null);
  flash(`${n} saved to your board.`);
}
// From the browser extension: "Save to Patternhunt" on any picture (?save=<image>&from=<page>&title=…).
function saveFromLink(p) {
  const src = p.get('save'), from = p.get('from') || src;
  if (!/^https:\/\//i.test(src || '') || !/^https?:\/\//i.test(from || '')) return;
  let host = '';
  try { host = new URL(from).hostname.replace(/^www\./, ''); } catch {}
  const id = `sv-${src.slice(-80)}`;
  pins[id] = { id, title: (p.get('title') || host).slice(0, 200), url: from, source: host, media: { type: /\.gif(\?|$)/i.test(src) ? 'gif' : 'image', src }, score: 0, query: '', pinnedAt: new Date().toISOString() };
  savePins(); sig('save', null);
  renderBoard(); $('#drawer').hidden = false;
  const url = new URL(location.href);
  for (const k of ['save', 'from', 'title']) url.searchParams.delete(k);
  history.replaceState(null, '', url);
}

/* ---------- sharing what you do (anonymously) ---------- */
function renderPrivacy() {
  const el = $('#privacy');
  fb(m => {
    const on = m.sharing(), dnt = m.browserSaysNo();
    el.replaceChildren(
      h('span', { text: on ? 'Patternhunt learns from what designers pin, copy and open, anonymously: no accounts, cookies or addresses kept.' : dnt ? 'Your browser asks sites not to track it: nothing you do here is shared.' : 'Sharing is off: nothing you do here is sent.' }),
      dnt ? null : h('button', { class: 'linkish', type: 'button', text: on ? 'Turn off' : 'Turn on', onclick: () => { m.setSharing(!on); renderPrivacy(); } }),
      h('a', { href: 'insights.html', text: 'What designers search for' }),
      S.static ? h('button', { class: 'linkish', type: 'button', title: 'Optional: your own YouTube, Vimeo or GitHub keys, kept in this browser', text: 'API keys', onclick: openKeys }) : null);
  });
}

/* ---------- controls ---------- */
$('#form').addEventListener('submit', e => { e.preventDefault(); if (S.busy) { S.es?.close(); finish(); } else hunt(); });
function renderStrict() { for (const b of $('#strict').children) b.setAttribute('aria-pressed', String(b.dataset.v === S.strict)); }
$('#strict').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  S.strict = b.dataset.v; try { localStorage.setItem('ph.strict', S.strict); } catch {}
  renderStrict();
  if ($('#q').value.trim()) hunt();
});
function renderSize() { document.body.className = `size-${S.size}`; for (const b of $('#fSize').children) b.setAttribute('aria-pressed', String(b.dataset.v === S.size)); }
$('#fSize').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; S.size = b.dataset.v; try { localStorage.setItem('ph.size', S.size); } catch {} renderSize(); });
// Reading the ask starts on a pause in typing: by Enter, its read is usually already in hand.
let aheadT = null, aheadQ = '';
let warmed = false;
$('#q').addEventListener('input', e => {
  if (!warmed && canSee) { warmed = true; loadVision().then(V => V.supported() && V.init()).catch(() => {}); }
  clearTimeout(aheadT);
  const q = e.target.value.trim();
  if (q.length < 6 || !q.includes(' ') || q.toLowerCase() === aheadQ) return;
  aheadT = setTimeout(async () => {
    if (await MODE) return; // (the local server reads it itself)
    const [lib] = await Promise.all([loadStatic(), CONFIG]);
    aheadQ = q.toLowerCase(); lib.readAhead?.(q);
  }, 700);
});
$('#fText').addEventListener('input', e => { S.f.text = e.target.value; render(); renderBrief(); });
$('#fMin').addEventListener('input', e => { S.f.min = +e.target.value; $('#fMinOut').textContent = e.target.value; render(); });
$('#fSort').addEventListener('change', e => { S.f.sort = e.target.value; sig('filter', null, { name: `sort:${S.f.sort}` }); render(); });
// The home page: collections to start from, by the kind of product being designed.
$('#collections').replaceChildren(...COLLECTIONS.map((c, i) => h('section', { class: 'col' },
  h('span', { class: 'n', text: String(i + 1).padStart(2, '0') }),
  h('h3', { text: c.name }), h('p', { text: c.note }),
  h('ul', {}, c.asks.map(a => h('li', {}, h('button', { type: 'button', text: a, onclick: () => { sig('refine', null, { kind: 'collection', text: c.name }); hunt(a); } })))))));
$('#moreBtn').onclick = () => { S.moreOpen = !S.moreOpen; renderFilters(); };

renderStrict(); renderSize(); renderBoardCount();
MODE.then(async health => {
  if (!health) {
    S.static = true; renderPrivacy();
    const [lib] = await Promise.all([loadStatic(), CONFIG]);
    health = { sources: lib.sources.map(s => ({ key: s.key, name: s.name, enabled: s.enabled(), needs: s.needs })) };
  }
  if (!S.sources.length) { S.sources = health.sources; renderSources(); }
});
function openKeys() { $('#kGh').value = keys.GITHUB_TOKEN || ''; $('#kYt').value = keys.YOUTUBE_API_KEY || ''; $('#kVimeo').value = keys.VIMEO_TOKEN || ''; $('#keys').showModal(); }
$('#keys').addEventListener('close', async () => {
  if ($('#keys').returnValue !== 'save') return;
  for (const k of Object.keys(keys)) delete keys[k]; // same object the sources read
  if ($('#kGh').value.trim()) keys.GITHUB_TOKEN = $('#kGh').value.trim();
  if ($('#kYt').value.trim()) keys.YOUTUBE_API_KEY = $('#kYt').value.trim();
  if ($('#kVimeo').value.trim()) keys.VIMEO_TOKEN = $('#kVimeo').value.trim();
  try { localStorage.setItem('ph.keys', JSON.stringify(keys)); } catch {}
  applyEnv();
  const lib = await loadStatic();
  S.sources = lib.sources.map(s => ({ key: s.key, name: s.name, enabled: s.enabled(), needs: s.needs }));
  renderSources();
});
const params = new URLSearchParams(location.search);
if (params.get('s')) { S.strict = params.get('s'); renderStrict(); }
renderPrivacy();
if (params.get('note')) flash(params.get('note').slice(0, 200));
if (params.get('save')) saveFromLink(params);
if (params.get('board')) openBoard(params.get('board'));
else if (/^https:\/\//i.test(params.get('like') || '')) imageHunt(params.get('like'), params.get('like'));
else if (params.get('q')) hunt(params.get('q')); else $('#q').focus();
// (The feedback module loads once the page has settled, so the first pin or view isn't kept waiting.)
setTimeout(() => loadFb().catch(() => {}), 1500);
