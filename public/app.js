import { arrange } from './lib/feed.js';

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
  for (const k of kids.flat()) if (k != null) el.append(k);
  return el;
};
const safe = u => (/^https?:\/\//i.test(u || '') ? u : null);
const MEDIA_LBL = { video: 'VIDEO', embed: 'VIDEO', gif: 'GIF', image: 'IMAGE' };
const EXAMPLES = [
  'command palette',
  'ai patterns for suggestions in chat',
  'ai patterns for ai processing',
  'fintech mobile onboarding',
  'saas pricing page',
  'empty states for dashboards',
  'agent progress and human-in-the-loop approval',
];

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

const S = {
  items: [], byId: new Map(), run: 0, plan: null, sources: [], status: {}, busy: false, es: null, startedAt: 0, doneInfo: null,
  q: '', huntStrict: 'strict', huntState: null, widening: false, like: null,
  // Engineering results (PRs, repos, threads, open web): shown on demand; null = shown only when the design sources come up short.
  showBuild: null, buildOpen: false, shownN: 0,
  strict: 'strict',
  f: { media: 'all', sources: new Set(), origins: new Set(), text: '', min: 0, sort: 'score' },
  size: 'm',
};
// ?debug exposes the hunt's state to the console (each result's text score, vision check, why hidden).
if (new URLSearchParams(location.search).has('debug')) window.__ph = S;
let pins = {};
try { pins = JSON.parse(localStorage.getItem('ph.pins') || '{}') || {}; } catch {}
try { S.size = localStorage.getItem('ph.size') || 'm'; S.strict = localStorage.getItem('ph.strict') || 'strict'; } catch {}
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
    h('div', { class: 'info' },
      h('h3', { text: it.title || '(untitled)' }),
      h('div', { class: 'meta' },
        h('span', { class: 'from', text: [it.source, it.origin].filter(Boolean).join(' · ') }),
        h('span', { class: 'score', title: 'Match to your brief', text: it.score }))));
  ro.observe(card);
  return card;
}
const year = d => { const t = Date.parse(d || ''); return Number.isNaN(t) ? '' : new Date(t).getFullYear(); };

/* ---------- filtering + render ---------- */
function mediaKind(it) { return it.media.type === 'embed' ? 'video' : it.media.type; }
function visible() {
  const f = S.f, q = f.text.toLowerCase();
  // (A shipped product's picture its page didn't name waits for the vision check to say it looks like the pattern.)
  const r = S.items.filter(it => !it.broken && !it.rejected && !it.dupOf && !(it.held && !it.vision)
    && (f.media === 'all' || mediaKind(it) === f.media)
    && (!f.sources.size || f.sources.has(it.source))
    && (!f.origins.size || f.origins.has(it.origin))
    && it.score >= f.min
    && (!q || `${it.title} ${it.author} ${it.source} ${it.desc}`.toLowerCase().includes(q)));
  const by = {
    score: (a, b) => b.score - a.score,
    new: (a, b) => (Date.parse(b.date || 0) || 0) - (Date.parse(a.date || 0) || 0) || b.score - a.score,
    pop: (a, b) => (b.pop || 0) - (a.pop || 0) || b.score - a.score,
  };
  if (S.like) {
    // "More like this": by how much each result looks like the chosen one (unchecked ones last).
    const sims = S.vis?.similar(S.like.id) || new Map();
    const sim = it => (it.id === S.like.id ? 2 : sims.get(it.id) ?? -1);
    return r.sort((a, b) => sim(b) - sim(a) || b.score - a.score);
  }
  return r.sort(by[f.sort] || by.score);
}

// The feed: design work first (mixed by source), engineering and the open web after it, folded away
// unless the design sources came up short. ("More like this" is one list, by likeness.)
function laidOut() {
  const v = visible();
  if (S.like) return { design: v, build: [] };
  return arrange(v, { ranked: S.f.sort === 'score' });
}
const shownList = () => { const { design, build } = laidOut(); return S.buildOpen ? [...design, ...build] : design; };
function place(el, list) {
  // Re-append in order; existing nodes move (videos keep playing state), new ones are created.
  const frag = document.createDocumentFragment();
  for (const it of list) { it.el ||= cardEl(it); frag.append(it.el); }
  el.append(frag);
}
function render() {
  const { design, build } = laidOut();
  const open = S.buildOpen = !!build.length && (S.showBuild ?? (!S.busy && design.length < 8));
  const want = new Set([...design, ...(open ? build : [])].map(i => i.id));
  for (const it of S.items) if (it.el && !want.has(it.id)) it.el.remove();
  place(grid, design);
  place(grid2, open ? build : []);
  renderBuildBar(build, open);
  S.shownN = want.size;
  $('#empty').hidden = !!S.items.length || S.busy;
  renderMore();
  $('#toolbar').hidden = !S.items.length;
  $('#examples').hidden = !!S.items.length || S.busy;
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

function renderStat(n) {
  const live = S.items.filter(i => !i.broken && !i.rejected && !(i.held && !i.vision)), shown = live.filter(i => !i.dupOf);
  const vids = shown.filter(i => mediaKind(i) === 'video').length, gifs = shown.filter(i => i.media.type === 'gif').length;
  const copies = live.length - shown.length, d = S.doneInfo;
  $('#stat').replaceChildren(
    h('span', {}, h('b', { text: n }), ` shown of ${shown.length} on-brief · ${vids} video · ${gifs} GIF · ${shown.length - vids - gifs} image${copies ? ` · ${copies} copies merged` : ''}`),
    S.like ? likePill() : '',
    h('span', { text: S.busy ? `Searching… ${((Date.now() - S.startedAt) / 1000).toFixed(1)}s` : S.widening ? 'Searching wider…' : d ? `${d.total} scanned, ${d.kept} kept in ${(d.ms / 1000).toFixed(1)}s${d.cached ? ' (cached)' : ''}` : '' }),
  );
}
function likePill() {
  const it = S.byId.get(S.like.id);
  const src = it && (it.media.type === 'image' || it.media.type === 'gif' ? it.media.src : it.media.poster);
  return h('span', { class: 'likepill' }, src ? h('img', { src, alt: '', referrerpolicy: 'no-referrer' }) : null, 'Looks like this',
    h('button', { type: 'button', title: 'Back to best match', 'aria-label': 'Clear', text: '×', onclick: () => { S.like = null; render(); } }));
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
    h('button', { type: 'button', 'aria-pressed': String(S.f.media === k), onclick: () => { S.f.media = k; render(); } }, k === 'all' ? 'All' : k === 'gif' ? 'GIF' : k[0].toUpperCase() + k.slice(1), h('small', { text: cnt(k) }))));
  const oc = {};
  for (const i of live) if (i.origin) oc[i.origin] = (oc[i.origin] || 0) + 1;
  $('#fOrigin').replaceChildren(...Object.entries(oc).sort((a, b) => b[1] - a[1]).map(([o, c]) =>
    h('button', { class: 'chip origin', type: 'button', 'aria-pressed': String(S.f.origins.has(o)), onclick: () => { S.f.origins.has(o) ? S.f.origins.delete(o) : S.f.origins.add(o); render(); } }, o, h('small', { text: c }))));
  const srcCount = {};
  for (const i of live) srcCount[i.source] = (srcCount[i.source] || 0) + 1;
  $('#fSource').replaceChildren(...Object.entries(srcCount).sort((a, b) => b[1] - a[1]).map(([s, c]) =>
    h('button', { class: 'chip', type: 'button', 'aria-pressed': String(S.f.sources.has(s)), onclick: () => { S.f.sources.has(s) ? S.f.sources.delete(s) : S.f.sources.add(s); render(); } }, s, h('small', { text: c }))));
}

function renderBrief() {
  const p = S.plan, el = $('#brief');
  if (!p && S.reading) {
    el.hidden = false;
    el.replaceChildren(h('div', { class: 'grp looking' }, 'Reading your ask', h('span', { class: 'desc', text: 'the exact pattern, the products known for it, the words that prove a match…' })));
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
  el.replaceChildren(...[
    desc ? h('div', { class: 'grp looking' }, 'Looking for', h('span', { class: 'desc', text: desc })) : null,
    heads.length ? h('div', { class: 'grp' }, 'Pattern', heads.map(slotTag)) : p.rest.length ? h('div', { class: 'grp' }, 'Must match', (p.must?.length ? p.must : p.rest).map(w => h('span', { class: 'tag must', text: w }))) : null,
    ctx.length ? h('div', { class: 'grp' }, 'Inside', ctx.map(slotTag)) : null,
    domain ? h('div', { class: 'grp' }, 'About', h('span', { class: 'tag must', title: `Results must be about ${domain}`, text: domain })) : null,
    p.slots.length && p.must?.length ? h('div', { class: 'grp' }, 'Must include', p.must.map(w => h('span', { class: 'tag must', title: 'Required in Strict; half of them in Balanced', text: w }))) : null,
    boosts.length ? h('div', { class: 'grp' }, 'Boosts', boosts.map(w => h('span', { class: 'tag', text: w }))) : null,
    p.platform || p.mods.length ? h('div', { class: 'grp' }, 'Leaning', [p.platform, ...p.mods].filter(Boolean).map(x => h('span', { class: 'tag', text: x }))) : null,
    p.reread ? h('div', { class: 'grp' }, h('span', { class: 'tag tier', title: 'A language model read this ask differently from the keyword parser: results are searched for and held to its read', text: 'Read by AI' })) : null,
    p.products?.length ? h('div', { class: 'grp' }, 'Shipped by', p.products.map(n => h('span', { class: 'tag', title: 'Searched on their own sites for this pattern', text: n }))) : null,
    p.style?.length ? h('div', { class: 'grp' }, 'In the style of', p.style.map(n => h('span', { class: 'tag', title: 'A look to follow, never required', text: n }))) : null,
    p.tier ? h('div', { class: 'grp' }, h('span', { class: 'tag tier', title: 'Boosts shipped work from real products; penalises templates and kits', text: 'Flagship bar' })) : null,
    p.fresh ? h('div', { class: 'grp' }, h('span', { class: 'tag tier', title: 'Searches Product Hunt, Peerlist, Uneed and BetaList for the last month\'s launches straight away', text: 'Fresh launches' })) : null,
    p.media.length ? h('div', { class: 'grp' }, 'Prefers', p.media.map(m => h('span', { class: 'tag', text: m }))) : null,
    p.not.length ? h('div', { class: 'grp' }, 'Excludes', p.not.map(n => h('span', { class: 'tag not', text: n }))) : null,
  ].filter(Boolean));
}

function visionChip() {
  if (!S.vis) return null;
  const { done, total } = S.vis.progress();
  if (!total) return null;
  const st = S.visErr ? 'err' : done >= total ? 'ok' : 'run';
  return h('span', { class: `src ${st}`, title: 'Each image is checked in your browser by an open vision model (MobileCLIP): is it an interface, and does it look like the pattern you asked for?' },
    h('i'), 'Vision check', h('b', { text: `${done}/${total}` }), S.rejectedN ? h('span', { text: `${S.rejectedN} off-brief, hidden` }) : null);
}
function renderSources() {
  patch($('#sources'), [visionChip(), ...S.sources.map(s => {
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
  })]);
}

/* ---------- search ---------- */
function setBusy(b) {
  S.busy = b;
  const g = $('#go');
  g.textContent = b ? 'Stop' : 'Hunt';
  g.classList.toggle('busy', b);
}
let tick;
function hunt(q) {
  q = (q ?? $('#q').value).trim();
  if (!q) { $('#q').focus(); return; }
  if (S.es) S.es.close();
  $('#q').value = q;
  const url = new URL(location.href);
  url.searchParams.set('q', q); url.searchParams.set('s', S.strict);
  history.replaceState(null, '', url);
  for (const it of S.items) it.el?.remove();
  S.items = []; S.byId.clear(); S.status = {}; S.doneInfo = null; S.plan = null; S.reading = false;
  S.q = q; S.huntStrict = S.strict; S.huntState = null; S.widening = false; S.widerNote = ''; S.like = null; S.showBuild = null;
  S.vis?.stop(); S.vis = null; S.rejectedN = 0; S.visErr = null;
  const strictness = S.strict;
  S.f.sources.clear(); S.f.origins.clear(); S.f.text = ''; $('#fText').value = '';
  S.startedAt = Date.now();
  setBusy(true); render();
  clearInterval(tick); tick = setInterval(() => renderStat(S.shownN), 200);
  const on = {
    reading: () => { S.reading = true; renderBrief(); },
    plan: d => { S.plan = d; S.reading = false; renderBrief(); startVision(d, strictness, run); },
    sources: d => { S.sources = d; renderSources(); },
    status: d => { S.status[d.key] = d; renderSources(); },
    items: addItems,
    done: d => { S.doneInfo = d; finish(); },
  };
  const run = ++S.run;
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
      lib.runHunt(q, S.strict, lib.sources, (ev, d) => { if (run === S.run) on[ev](d); }, { timeout: 15000 })
        .then(d => { if (S.run === run + 1) { S.huntState = d.state; render(); renderSources(); } }) // finish() bumped run
        .catch(() => { if (run === S.run) finish(); });
    }
  });
}
function addItems(d) {
  for (const it of d) if (!S.byId.has(it.id)) { S.byId.set(it.id, it); S.items.push(it); }
  render(); S.vis?.add(d);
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
    if (ev === 'status') { S.status[x.key] = x; renderSources(); } else if (ev === 'items') addItems(x);
  }, { only: keys, state: S.huntState, timeout: 15000 }).catch(() => null);
  if (S.run !== run) return;
  if (d && S.doneInfo) S.doneInfo = { ...S.doneInfo, total: S.doneInfo.total + d.total, kept: S.doneInfo.kept + d.kept, ms: S.doneInfo.ms + d.ms };
  // Say what it found, or why it found nothing.
  const st = keys.map(k => S.status[k] || {}), capped = st.filter(x => /budget/i.test(x.error || '')).length, failed = st.filter(x => x.state === 'err').length - capped;
  S.widerNote = !d ? 'Search wider failed: try again.'
    : `Searched ${keys.length} more ${keys.length === 1 ? 'source' : 'sources'}: ${d.kept ? `${d.kept} new ${d.kept === 1 ? 'match' : 'matches'}` : 'no new matches'}`
      + (capped ? `. ${capped} at today's free search limit (cached asks still work; it resets at midnight UTC)` : '') + (failed ? `. ${failed} didn't answer` : '') + '.';
  S.widening = false; render();
}
// Vision runs in a worker after results land and re-ranks them as checks come back.
async function startVision(intent, strictness, run) {
  const V = await loadVision().catch(() => null);
  if (!V?.supported() || run !== S.run || !intent) return;
  const { withVision } = await loadRank();
  S.vis = V.session(intent, results => {
    if (run !== S.run && S.run !== run + 1) return; // finish() bumps run once
    let rejected = 0;
    for (const [id, v] of results) {
      const it = S.byId.get(id);
      if (!it) continue;
      it.dupOf = v.dupOf || null; // the same picture, already shown from a better-ranked result
      const r = withVision({ ...it, score: it.base ?? it.score }, v, strictness);
      it.rejected = !r; if (!r) { rejected++; continue; }
      it.score = r.score; it.vision = v;
      const b = it.el?.querySelector('.score');
      if (b) { b.textContent = it.score; b.title = `Match to your brief · text ${it.base}${v.match != null ? ` · looks ${v.match >= 0 ? '+' : ''}${v.match.toFixed(1)}σ like the pattern` : ''} · UI ${Math.round(v.ui * 100)}%`; b.classList.add('seen'); }
    }
    S.rejectedN = rejected;
    render(); renderSources();
  });
  S.vis.add(S.items);
}
function finish() {
  S.run++;
  S.es?.close(); S.es = null;
  clearInterval(tick);
  setBusy(false); render();
}

/* ---------- lightbox ---------- */
let lbItem = null;
function openLb(it) {
  lbItem = it;
  const m = it.media, box = $('#lbMedia');
  let node;
  if (m.type === 'embed' && m.provider === 'youtube') node = h('iframe', { src: `https://www.youtube-nocookie.com/embed/${m.id}?autoplay=1&mute=1&rel=0&modestbranding=1`, allow: 'autoplay; fullscreen; picture-in-picture', allowfullscreen: true, title: it.title });
  else if (m.type === 'embed' && m.provider === 'vimeo') node = h('iframe', { src: `https://player.vimeo.com/video/${m.id}?autoplay=1&muted=1`, allow: 'autoplay; fullscreen; picture-in-picture', allowfullscreen: true, title: it.title });
  else if (m.type === 'video') { node = h('video', { src: m.src, controls: true, autoplay: true, loop: true, muted: true, playsinline: true, poster: safe(m.poster) }); node.muted = true; }
  else node = h('img', { src: m.full || m.src, referrerpolicy: 'no-referrer', alt: it.title || '' });
  box.replaceChildren(node);
  $('#lbMeta').textContent = [it.source, it.author !== it.source ? it.author : null, year(it.date), it.origin, `match ${it.score}`].filter(Boolean).join(' · ');
  $('#lbTitle').textContent = it.title || '(untitled)';
  $('#lbWhy').replaceChildren(...(it.why || []).map(w => h('span', { text: w })), it.brand ? h('span', { class: 'brand', text: it.brand }) : '');
  $('#lbDesc').textContent = (it.desc || '').slice(0, 1200);
  const open = $('#lbOpen');
  if (safe(it.url)) { open.href = it.url; open.hidden = false; } else open.hidden = true;
  updateLbPin();
  $('#lb').hidden = false;
  document.body.style.overflow = 'hidden';
}
function closeLb() { $('#lb').hidden = true; $('#lbMedia').replaceChildren(); document.body.style.overflow = ''; lbItem = null; }
function stepLb(d) { const v = shownList(); const i = v.indexOf(lbItem); if (i < 0) return; const n = v[(i + d + v.length) % v.length]; if (n) openLb(n); }
function updateLbPin() { const b = $('#lbPin'); const on = !!(lbItem && pins[lbItem.id]); b.textContent = on ? 'Pinned' : 'Pin'; b.setAttribute('aria-pressed', String(on)); }
$('#lbClose').onclick = closeLb;
$('#lbPrev').onclick = () => stepLb(-1);
$('#lbNext').onclick = () => stepLb(1);
$('#lbPin').onclick = () => lbItem && togglePin(lbItem);
$('#lbSimilar').onclick = () => lbItem && moreLike(lbItem);
// "More like this": by look, among this hunt's results (the vision model's image vectors). Before
// an image has been checked, or without vision, it hunts again with what the result is known for.
function moreLike(it) {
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
});

/* ---------- board ---------- */
function togglePin(it) {
  if (pins[it.id]) delete pins[it.id];
  else pins[it.id] = { id: it.id, title: it.title, url: it.url, source: it.source, author: it.author, media: it.media, score: it.score, query: S.plan?.ask || '', pinnedAt: new Date().toISOString() };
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
$('#q').addEventListener('input', e => {
  clearTimeout(aheadT);
  const q = e.target.value.trim();
  if (q.length < 6 || !q.includes(' ') || q.toLowerCase() === aheadQ) return;
  aheadT = setTimeout(async () => {
    if (await MODE) return; // (the local server reads it itself)
    const [lib] = await Promise.all([loadStatic(), CONFIG]);
    aheadQ = q.toLowerCase(); lib.readAhead?.(q);
  }, 700);
});
$('#fText').addEventListener('input', e => { S.f.text = e.target.value; render(); });
$('#fMin').addEventListener('input', e => { S.f.min = +e.target.value; $('#fMinOut').textContent = e.target.value; render(); });
$('#fSort').addEventListener('change', e => { S.f.sort = e.target.value; render(); });
$('#examples').replaceChildren(...EXAMPLES.map(x => h('button', { type: 'button', text: x, onclick: () => hunt(x) })));

renderStrict(); renderSize(); renderBoardCount();
MODE.then(async health => {
  if (!health) {
    $('#keysBtn').hidden = false;
    const [lib] = await Promise.all([loadStatic(), CONFIG]);
    health = { sources: lib.sources.map(s => ({ key: s.key, name: s.name, enabled: s.enabled(), needs: s.needs })) };
  }
  if (!S.sources.length) { S.sources = health.sources; renderSources(); }
});
$('#keysBtn').onclick = () => { $('#kGh').value = keys.GITHUB_TOKEN || ''; $('#kYt').value = keys.YOUTUBE_API_KEY || ''; $('#kVimeo').value = keys.VIMEO_TOKEN || ''; $('#keys').showModal(); };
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
if (params.get('q')) hunt(params.get('q')); else $('#q').focus();
