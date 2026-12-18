// The insights page: what designers ask for, what they keep, where the site comes up short, from the
// proxy's /insights (counts only; an ask shows once three different visitors made it).
const $ = s => document.querySelector(s);
const h = (tag, props = {}, ...kids) => {
  const el = tag.startsWith('svg:') ? document.createElementNS('http://www.w3.org/2000/svg', tag.slice(4)) : document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue;
    if (k === 'class') el.setAttribute('class', v);
    else if (k === 'text') el.textContent = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const k of kids.flat()) if (k != null) el.append(k);
  return el;
};
const fmt = n => (n >= 1e6 ? `${(n / 1e6).toFixed(1)}M` : n >= 1e4 ? `${Math.round(n / 1e3)}K` : n >= 1e3 ? `${(n / 1e3).toFixed(1)}K` : String(n));
const pct = x => `${(100 * x).toFixed(x < 0.01 ? 2 : 1)}%`;
const SOURCE = {
  library: 'Screen libraries', gallery: 'Award galleries', board: 'Designers’ boards', platform: 'Dribbble · Behance', flagship: 'Flagship sites',
  kit: 'Component kits', motion: 'Motion sites', launch: 'Launch boards', web: 'Open web', arena: 'Are.na', 'github-pr': 'GitHub PRs',
  'github-repo': 'GitHub repos', reddit: 'Reddit', youtube: 'YouTube', vimeo: 'Vimeo', demo: 'Product demos', index: 'Patternhunt index',
  system: 'Design systems', 'ai-system': 'AI design systems', 'motion-system': 'Motion systems',
};
const srcName = k => SOURCE[k] || k;
const REFINE = { near: 'Sharpen: a neighbouring pattern', variant: 'Sharpen: mobile, desktop, dark', product: 'A product’s own work', didyoumean: 'Did you mean', suggest: 'Autocomplete', state: 'A state of the pattern', collection: 'A collection on the home page', system: 'A design system’s own guidance' };

/* ---------- tooltip ---------- */
const tip = $('#tip');
function showTip(e, value, label) {
  tip.replaceChildren(h('b', { text: value }), h('span', { text: label }));
  tip.hidden = false;
  const r = e.target.getBoundingClientRect();
  const x = e.clientX ?? r.left + r.width / 2, y = e.clientY ?? r.top;
  tip.style.left = `${Math.min(innerWidth - tip.offsetWidth - 8, Math.max(8, x + 12))}px`;
  tip.style.top = `${Math.max(8, y - tip.offsetHeight - 10)}px`;
}
const hideTip = () => { tip.hidden = true; };

/* ---------- charts (single series: the accent, no legend; the title says what's plotted) ---------- */
// Clean ticks: 1, 2 or 5 × a power of ten, three or four of them.
function ticks(max) {
  if (max <= 0) return [0, 1];
  const raw = max / 3, p = 10 ** Math.floor(Math.log10(raw)), step = [1, 2, 5, 10].map(m => m * p).find(s => s >= raw);
  const out = [];
  for (let v = 0; v <= max + step * 0.001 || out.length < 2; v += step) out.push(v);
  if (out.at(-1) < max) out.push(out.at(-1) + step);
  return out;
}
// A column with a 4px rounded data end, square at the baseline.
const colPath = (x, y, w, hgt) => { const r = Math.min(4, hgt, w / 2); return `M${x},${y + hgt}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + hgt}Z`; };
const barPath = (x, y, w, hgt) => { const r = Math.min(4, w, hgt / 2); return `M${x},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + hgt - r}Q${x + w},${y + hgt} ${x + w - r},${y + hgt}H${x}Z`; };

/** Columns over time or buckets. rows: [{ label, value, tipLabel }]. Labels: the peak, and the last value. */
function columns(rows, { title, sub, unit, every = 1 }) {
  const W = 640, H = 200, L = 36, B = 22, T = 18, plotW = W - L - 6, plotH = H - B - T;
  const max = Math.max(...rows.map(r => r.value), 0), tk = ticks(max), top = tk.at(-1) || 1;
  const slot = plotW / rows.length, bw = Math.max(2, Math.min(24, slot - 2));
  const y = v => T + plotH - (v / top) * plotH;
  const svg = h('svg:svg', { viewBox: `0 0 ${W} ${H}`, class: 'chart', role: 'img', 'aria-label': `${title}: ${rows.map(r => `${r.label} ${r.value}`).join(', ')}` });
  for (const t of tk) {
    svg.append(h('svg:line', { x1: L, x2: W - 6, y1: y(t), y2: y(t), class: 'grid' }));
    svg.append(h('svg:text', { x: L - 6, y: y(t) + 4, class: 'axis', 'text-anchor': 'end', text: fmt(t) }));
  }
  const peak = rows.reduce((a, r, i) => (r.value > rows[a].value ? i : a), 0);
  rows.forEach((r, i) => {
    const x = L + i * slot + (slot - bw) / 2, hgt = Math.max(0, y(0) - y(r.value));
    const mark = hgt > 0 ? h('svg:path', { d: colPath(x, y(r.value), bw, hgt), class: 'mark' }) : null;
    if (mark) svg.append(mark);
    if ((i === peak || i === rows.length - 1) && r.value > 0) svg.append(h('svg:text', { x: x + bw / 2, y: y(r.value) - 5, class: 'val', 'text-anchor': 'middle', text: fmt(r.value) }));
    if (i % every === 0 || i === rows.length - 1) svg.append(h('svg:text', { x: x + bw / 2, y: H - 6, class: 'axis', 'text-anchor': 'middle', text: r.short ?? r.label }));
    // (The hit target is the whole slot, not the painted pixels; focus shows the same as hover.)
    const hit = h('svg:rect', { x: L + i * slot, y: T, width: slot, height: plotH, class: 'hit', tabindex: '0', 'aria-label': `${r.tipLabel || r.label}: ${r.value} ${unit}` });
    const on = e => { mark?.classList.add('on'); showTip(e, `${r.value.toLocaleString()} ${unit}`, r.tipLabel || r.label); };
    const off = () => { mark?.classList.remove('on'); hideTip(); };
    hit.addEventListener('pointermove', on); hit.addEventListener('focus', on);
    hit.addEventListener('pointerleave', off); hit.addEventListener('blur', off);
    svg.append(hit);
  });
  return card(title, sub, svg, table([unit[0].toUpperCase() + unit.slice(1), ''], rows.map(r => [r.tipLabel || r.label, r.value.toLocaleString()])));
}

/** Horizontal bars, one per row, the value at the tip. rows: [{ label, value, text, tipLabel }]. */
function bars(rows, { title, sub, head }) {
  const W = 640, row = 30, L = 170, R = 64, H = rows.length * row + 6;
  const max = Math.max(...rows.map(r => r.value), 0) || 1;
  const svg = h('svg:svg', { viewBox: `0 0 ${W} ${H}`, class: 'chart', role: 'img', 'aria-label': `${title}: ${rows.map(r => `${r.label} ${r.text}`).join(', ')}` });
  svg.append(h('svg:line', { x1: L, x2: L, y1: 0, y2: H, class: 'grid' }));
  rows.forEach((r, i) => {
    const y = i * row + 7, bh = 16, w = Math.max(r.value > 0 ? 2 : 0, ((W - L - R) * r.value) / max);
    svg.append(h('svg:text', { x: L - 10, y: y + 12, class: 'label', 'text-anchor': 'end', text: r.label.length > 26 ? `${r.label.slice(0, 25)}…` : r.label }));
    const mark = w > 0 ? h('svg:path', { d: barPath(L, y, w, bh), class: 'mark' }) : null;
    if (mark) svg.append(mark);
    svg.append(h('svg:text', { x: L + w + 6, y: y + 12, class: 'val', text: r.text }));
    const hit = h('svg:rect', { x: 0, y: i * row, width: W, height: row, class: 'hit', tabindex: '0', 'aria-label': `${r.label}: ${r.tipLabel || r.text}` });
    const on = e => { mark?.classList.add('on'); showTip(e, r.text, `${r.label}${r.tipLabel ? ` · ${r.tipLabel}` : ''}`); };
    const off = () => { mark?.classList.remove('on'); hideTip(); };
    hit.addEventListener('pointermove', on); hit.addEventListener('focus', on);
    hit.addEventListener('pointerleave', off); hit.addEventListener('blur', off);
    svg.append(hit);
  });
  return card(title, sub, svg, table(head, rows.map(r => [r.label, r.text, r.tipLabel || ''])));
}

function table(head, rows) {
  return h('table', {}, h('thead', {}, h('tr', {}, head.filter(Boolean).map(x => h('th', { text: x })))),
    h('tbody', {}, rows.map(r => h('tr', {}, r.slice(0, head.filter(Boolean).length).map((c, i) => h('td', { class: i ? 'n' : '', text: String(c) }))))));
}
// A chart in a card, its data a click away (the table view: every value without hovering).
function card(title, sub, chart, tbl) {
  return h('section', { class: 'icard' }, h('h2', { text: title }), sub ? h('p', { class: 'isub', text: sub }) : null, chart,
    tbl ? h('details', { class: 'tview' }, h('summary', { text: 'Show as a table' }), tbl) : null);
}
function list(title, sub, head, rows, empty) {
  return h('section', { class: 'icard' }, h('h2', { text: title }), sub ? h('p', { class: 'isub', text: sub }) : null,
    rows.length ? table(head, rows) : h('p', { class: 'ins-note', text: empty }));
}
const askLink = a => h('a', { href: `./?q=${encodeURIComponent(a)}`, text: a });
function linkTable(head, rows) {
  const t = table(head, rows.map(r => r.slice(1)));
  // (The ask's cell links to its search.)
  [...t.querySelectorAll('tbody tr')].forEach((tr, i) => tr.firstChild.replaceChildren(askLink(rows[i][0])));
  return t;
}

/* ---------- the page ---------- */
function stat(label, value, note) {
  return h('div', { class: 'kpi' }, h('span', { class: 'sl', text: label }), h('b', { text: value }), note ? h('small', { text: note }) : null);
}
function days(series, since, now) {
  const out = [], d0 = Date.parse(`${since}T00:00:00Z`);
  for (let t = d0; t <= now; t += 864e5) {
    const day = new Date(t).toISOString().slice(0, 10), dt = new Date(t);
    out.push({ day, short: `${dt.getUTCDate()}`, label: dt.toLocaleDateString(undefined, { month: 'short', day: 'numeric', timeZone: 'UTC' }), value: series?.[day] || 0 });
  }
  return out.map(r => ({ ...r, tipLabel: r.label }));
}

function render(d) {
  const T = d.totals, el = $('#ins');
  const views = (d.sources || []).reduce((a, s) => a + s.imps, 0), pins = (d.sources || []).reduce((a, s) => a + s.pins, 0);
  const hero = h('div', { class: 'hero' }, h('span', { class: 'sl', text: 'Hunts, last 30 days' }), h('b', { text: T.hunts.toLocaleString() }),
    h('small', { text: `by ${T.visitors.toLocaleString()} visitor-days · ${(T.images || 0).toLocaleString()} by image` }));
  const tiles = h('div', { class: 'kpis' },
    stat('Pins', fmt(T.pins), views ? `${pct(pins / views)} of results seen` : null),
    stat('Copied to the clipboard', fmt(T.copies)),
    stat('Opened', fmt(T.opens), `${fmt(T.sources)} went on to the source`),
    stat('Boards shared', fmt(T.shares), `${fmt(T.saves)} saved from links`),
    stat('Results in the index', fmt(d.index?.items || 0), `${fmt(d.index?.trusted || 0)} verified twice · ${fmt(d.index?.hidden || 0)} reported out`));
  const per = days(d.series.hunt, d.since, d.now), perPin = days(d.series.pin, d.since, d.now);
  const every = Math.ceil(per.length / 8);
  const srcRows = (d.sources || []).filter(s => s.imps >= 20).sort((a, b) => b.rate - a.rate).slice(0, 12)
    .map(s => ({ label: srcName(s.src), value: s.rate, text: pct(s.rate), tipLabel: `${s.pins.toLocaleString()} pins of ${s.imps.toLocaleString()} views${d.weights?.[s.src] ? ` · ranks ${d.weights[s.src] > 0 ? '+' : ''}${d.weights[s.src]}` : ''}` }));
  const ORDER = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10-19', '20-49', '50+'];
  const depth = ORDER.map(k => ({ label: /^\d$/.test(k) ? `#${+k + 1}` : k === '10-19' ? '11–20' : k === '20-49' ? '21–50' : '51+', value: (d.pinDepth || []).find(x => x.name === k)?.n || 0 }))
    .map(r => ({ ...r, tipLabel: `Pinned at ${r.label} in the feed` }));
  const refine = (d.refine || []).map(r => ({ label: REFINE[r.kind] || r.kind, value: r.top.reduce((a, x) => a + x.n, 0) })).filter(r => r.value)
    .map(r => ({ ...r, text: r.value.toLocaleString() }));
  const pinned = (d.pinned || []).filter(p => p.media);
  el.replaceChildren(
    h('div', { class: 'top-row' }, hero, tiles),
    h('div', { class: 'two' },
      columns(per, { title: 'Hunts per day', unit: 'hunts', every }),
      columns(perPin, { title: 'Pins per day', unit: 'pins', every })),
    pinned.length ? h('section', { class: 'icard wide' }, h('h2', { text: 'Pinned most' }), h('p', { class: 'isub', text: 'What designers kept, across every ask. These rank first for their pattern.' }),
      h('div', { class: 'pgrid' }, pinned.map(p => h('a', { class: 'pcell', href: p.url, target: '_blank', rel: 'noopener noreferrer', title: p.title },
        h('img', { src: p.media.type === 'image' || p.media.type === 'gif' ? p.media.src : p.media.poster || '', alt: '', loading: 'lazy', referrerpolicy: 'no-referrer' }),
        h('span', { text: `${p.pins} pin${p.pins === 1 ? '' : 's'}${p.copies ? ` · ${p.copies} cop${p.copies === 1 ? 'y' : 'ies'}` : ''}` }))))) : null,
    h('div', { class: 'two' },
      h('section', { class: 'icard' }, h('h2', { text: 'Asked most' }), h('p', { class: 'isub', text: 'Asks three or more designers made. Each opens its search.' }),
        d.asks.length ? linkTable(['Ask', 'Hunts', 'Designers', 'Results'], d.asks.slice(0, 25).map(a => [a.ask, a.ask, a.n, a.visitors, a.results])) : h('p', { class: 'ins-note', text: 'No ask has been made by three designers yet.' })),
      h('section', { class: 'icard' }, h('h2', { text: 'Coming up short' }), h('p', { class: 'isub', text: 'Popular asks with fewer than eight on-brief results, or none at times: where the sources or the reader need work.' }),
        d.gaps.length ? linkTable(['Ask', 'Hunts', 'Results', 'Empty'], d.gaps.map(a => [a.ask, a.ask, a.n, a.results, a.zero])) : h('p', { class: 'ins-note', text: 'No popular ask is coming up short.' }))),
    h('div', { class: 'two' },
      srcRows.length ? bars(srcRows, { title: 'Pin rate by source', sub: 'Pins against views, sources with 20 views or more. Sources that earn pins rank higher for everyone.', head: ['Source', 'Pin rate', 'Pins and views'] })
        : list('Pin rate by source', null, [], [], 'Fills in once sources have 20 views.'),
      depth.some(r => r.value) ? columns(depth, { title: 'Where pins land in the feed', sub: 'Designers keep what’s near the top when ranking works.', unit: 'pins' })
        : list('Where pins land in the feed', null, [], [], 'No pins yet.')),
    h('div', { class: 'two' },
      list('Asks the reader couldn’t place', 'Searched by three or more designers, matched to no known pattern: the next patterns to teach it.', ['Ask', 'Hunts', 'Designers'],
        d.unread.map(a => [a.ask, a.n, a.visitors]), 'Every popular ask names a known pattern.'),
      refine.length ? bars(refine, { title: 'One-click refinements taken', sub: 'How often each suggestion was used instead of typing.', head: ['Suggestion', 'Uses'] })
        : list('One-click refinements taken', null, [], [], 'None yet.')),
  );
}

(async () => {
  const cfg = await fetch('config.json', { cache: 'no-cache' }).then(r => (r.ok ? r.json() : {})).catch(() => ({}));
  const base = String(cfg.DESIGN_PROXY || '').replace(/\/$/, '');
  const state = $('#state');
  if (!base) { state.textContent = 'Insights need the site’s proxy (see README, “Design sites”).'; return; }
  try {
    const r = await fetch(`${base}/insights`, { credentials: 'omit' });
    const d = await r.json();
    if (!r.ok || d.error) throw new Error(d.error || r.status);
    render(d);
  } catch (e) {
    state.textContent = `Insights aren’t available right now (${String(e?.message || e).slice(0, 80)}).`;
  }
})();
