// The pattern model: ranks the indexed corpus by what each image actually shows.
// CLIP scored every image (and its title) against every pattern offline (scripts/embed.mjs);
// here the ask is mapped onto those patterns and items are ranked with no model download:
//   evidence = what the pixels look like (column z-score + rank among the image's own labels)
//            + what the title/curator says (CLIP text similarity + exact alias match)
//            + where it was found (crawled for that pattern)
// An item must look like an interface at all (zero-shot "app screenshot" vs photo/art/food).
import { norm, coverage } from '../query.js';

const isBrowser = typeof window !== 'undefined';
let M = null;
async function load() {
  if (M) return M;
  M = (async () => {
    let meta, sims;
    if (isBrowser) {
      const [a, b] = await Promise.all([fetch('data/model.json', { cache: 'no-cache' }), fetch('data/sims.bin', { cache: 'no-cache' })]);
      if (!a.ok || !b.ok) throw new Error('pattern model not built yet');
      [meta, sims] = await Promise.all([a.json(), b.arrayBuffer()]);
    } else {
      const fs = await import('node:fs');
      const u = f => new URL(`../../data/${f}`, import.meta.url);
      if (!fs.existsSync(u('model.json'))) throw new Error('pattern model not built yet');
      meta = JSON.parse(fs.readFileSync(u('model.json'), 'utf8'));
      sims = fs.readFileSync(u('sims.bin')).buffer;
    }
    return prepare(meta, new Uint8Array(sims));
  })().catch(e => { M = null; throw e; });
  return M;
}

export function prepare(meta, sims) {
  const L = meta.labels.length, N = meta.items.length, [lo, hi] = meta.range;
  const alias = new Map();
  meta.labels.forEach((l, i) => {
    for (const a of [l.name, l.id.replace(/-/g, ' '), ...l.aliases]) {
      const k = norm(a).trim();
      if (k && !alias.has(k)) alias.set(k, i);
    }
  });
  // Concept groups ("ai", "fintech") stand for any of several patterns.
  const groups = (meta.groups || []).map(g => g.of.map(id => meta.labels.findIndex(l => l.id === id)).filter(i => i >= 0));
  (meta.groups || []).forEach((g, gi) => { for (const a of g.aliases) alias.set(norm(a).trim(), -1 - gi); });
  const text = meta.items.map(it => ({ own: norm(`${it.title || ''} ${it.context || ''}`), desc: norm(String(it.desc || '').slice(0, 600)) }));
  return { ...meta, L, N, lo, hi, sims, alias, text, groupIdx: groups };
}

const STOP = new Set('a an the and or of for with in on to ui ux design designs interface interfaces pattern patterns example examples inspiration best great amazing modern cutting edge enterprise grade flagship level top find show me some cool beautiful nice good world class state art app apps screen screens idea ideas reference references real implemented shipped'.split(' '));
const MAXW = 4;

/** Maps an ask onto model labels: patterns (hard), modifiers (soft), leftover words. */
export function parseAsk(m, ask) {
  const toks = norm(ask.replace(/(^|\s)-("[^"]+"|\S+)/g, ' ')).trim().split(' ').filter(Boolean);
  // slots: each is a set of labels any of which satisfies that part of the ask (AND across slots)
  const slots = [], mods = [], rest = [];
  const key = a => a.join(',');
  for (let i = 0; i < toks.length;) {
    let hit = null, len = 0;
    for (let n = Math.min(MAXW, toks.length - i); n > 0 && hit == null; n--) {
      const p = toks.slice(i, i + n).join(' ');
      const sing = p.endsWith('s') ? p.slice(0, -1) : p;
      for (const k of [p, sing]) if (m.alias.has(k)) { hit = m.alias.get(k); len = n; break; }
    }
    if (hit == null) { const t = toks[i++]; if (!STOP.has(t) && t.length > 1) rest.push(t); continue; }
    i += len;
    if (hit < 0) { const g = m.groupIdx[-1 - hit]; if (g.length && !slots.some(s => key(s) === key(g))) slots.push(g); continue; }
    if (m.labels[hit].kind === 'pattern') { if (!slots.some(s => s.length === 1 && s[0] === hit)) slots.push([hit]); }
    else if (!mods.includes(hit)) mods.push(hit);
  }
  // A specific pattern inside a named group ("ai" + "chat interface" -> ai chat): keep the specific one.
  for (const s of slots.filter(s => s.length === 1)) {
    const g = slots.find(x => x.length > 1 && x.includes(s[0]));
    if (g) slots.splice(slots.indexOf(g), 1);
  }
  for (const s of slots.filter(s => s.length === 1)) {
    const id = m.labels[s[0]].id, ai = m.labels.findIndex(l => l.id === `ai-${id}`);
    const g = slots.find(x => x.length > 1 && x.includes(ai));
    if (g) { slots.splice(slots.indexOf(g), 1); s[0] = ai; }
  }
  return { slots, pats: [...new Set(slots.flat())], mods, rest };
}

const has = (t, p) => p && (t.includes(` ${p} `) || t.includes(` ${p}s `));
const sig = x => 1 / (1 + Math.exp(-x));
const NEED = { strict: 1.9, balanced: 1.2, explore: 0.5 };

// Evidence that item i shows label p, or null when pixels and words disagree.
function evidence(m, i, p, tx, it, plan, sim, L) {
  const lab = m.labels[p];
  const si = sim(i, p), st = sim(i, p, true);
  const zi = (si - m.statsImg[p][0]) / m.statsImg[p][1];
  const zt = (st - m.statsTxt[p][0]) / m.statsTxt[p][1];
  // Where this pattern sits among everything the image could be (patterns only).
  let above = 0;
  for (let l = 0; l < L; l++) if (m.labels[l].kind === 'pattern' && l !== p && sim(i, l) > si) above++;
  const names = [lab.name, ...lab.aliases].map(a => norm(a).trim());
  const kwOwn = names.some(a => has(tx.own, a)), kwDesc = !kwOwn && names.some(a => has(tx.desc, a));
  const seed = (it.seeds || []).includes(lab.id);
  const rk = above < 2 ? 0.9 : above < 5 ? 0.5 : above < 12 ? 0.15 : -0.2;
  const e = 0.6 * zi + 0.35 * Math.max(-1, zt) + rk + (kwOwn ? 1.1 : kwDesc ? 0.35 : 0) + (seed ? 0.8 : 0);
  // Words or crawl label with pixels that disagree ("checkout our docs", a sponsor banner): drop.
  const pixelsOnly = !kwOwn && !kwDesc && !seed;
  const strict = plan.strictness === 'strict';
  const ok = pixelsOnly ? (strict ? false : zi > 1.7 && above < 3) // Strict: never on looks alone
    : kwOwn ? zi > (strict ? -0.4 : -1) || above < 10
    : strict ? zi > 0.5 && above < 8 : zi > -0.5 || above < 12;
  return ok ? { e, why: kwOwn ? lab.id : seed ? `${lab.id} (found as)` : `${lab.id} (seen)` } : null;
}

export function rank(m, plan, { limit = 160 } = {}) {
  const q = parseAsk(m, plan.ask);
  if (!q.slots.length && !q.mods.length) return { q, items: [] };
  const { L, N, lo, hi, sims } = m;
  const sim = (i, l, txt) => lo + (sims[(txt ? N * L : 0) + i * L + l] / 255) * (hi - lo);
  const S = q.slots.length ? q.slots : q.mods.map(x => [x]); // modifiers alone ("glassmorphism") act as the pattern
  const mods = q.slots.length ? q.mods : [];
  const not = (plan.not || []).map(n => ` ${n} `);
  const need = NEED[plan.strictness] ?? NEED.strict;
  const out = [];
  for (let i = 0; i < N; i++) {
    const it = m.items[i];
    if ((it.ui ?? 1) < 0.5) continue;
    const tx = m.text[i];
    if (not.some(n => tx.own.includes(n) || tx.desc.includes(n))) continue;
    let minE = Infinity, sumE = 0, why = [];
    for (const slot of S) {
      let bestE = -Infinity, bestWhy = null;
      for (const p of slot) {
        const r = evidence(m, i, p, tx, it, plan, sim, L);
        if (r && r.e > bestE) { bestE = r.e; bestWhy = r.why; }
      }
      if (bestE === -Infinity) { minE = -Infinity; break; }
      minE = Math.min(minE, bestE); sumE += bestE; why.push(bestWhy);
    }
    if (minE === -Infinity) continue;
    let E = minE + 0.2 * (sumE / S.length - minE);
    for (const md of mods) {
      const z = (sim(i, md) - m.statsImg[md][0]) / m.statsImg[md][1];
      const kw = [m.labels[md].name, ...m.labels[md].aliases].some(a => has(tx.own, norm(a).trim()));
      E += 0.25 * Math.max(-1.5, Math.min(2, z)) + (kw ? 0.4 : 0);
      if (z > 1 || kw) why.push(m.labels[md].id);
    }
    for (const w of q.rest) if (has(tx.own, w)) { E += 0.5; why.push(w); }
    if (E < need) continue;
    const mt = it.media?.type;
    const quality = (mt === 'gif' || mt === 'video' || mt === 'embed' ? 0.25 : 0) + 0.3 * (it.pop || 0);
    const score = Math.round(100 * Math.min(0.99, sig((E + quality - 1.6) / 1.1)));
    out.push({ ...it, score, why: [...new Set(why)].slice(0, 5), model: { E: Math.round(E * 100) / 100 } });
  }
  out.sort((a, b) => b.score - a.score);
  // Variety: a repo's 3rd+ screenshot drops below other repos' first ones.
  const per = new Map();
  for (const it of out) { const k = it.url; const c = per.get(k) || 0; per.set(k, c + 1); it.rankScore = it.score - (c >= 2 ? 30 + 5 * c : c * 4); }
  out.sort((a, b) => b.rankScore - a.rankScore);
  return { q, items: out.slice(0, limit) };
}

// Before the first model build: keyword search over the raw indexes.
let raw = null;
async function fallback(plan) {
  raw ||= Promise.all(['index.json', 'design.json', 'corpus.json'].map(async f => {
    try {
      if (isBrowser) { const r = await fetch(`data/${f}`, { cache: 'no-cache' }); return r.ok ? (await r.json()).items || [] : []; }
      const fs = await import('node:fs');
      return JSON.parse(fs.readFileSync(new URL(`../../data/${f}`, import.meta.url), 'utf8')).items || [];
    } catch { return []; }
  })).then(a => a.flat());
  const all = await raw;
  if (!all.length) throw new Error('index not built yet');
  return all.filter(i => i.media && coverage(`${i.title} ${i.context || ''} ${i.desc || ''}`, plan) > 0);
}

export default {
  key: 'model', name: 'Pattern model', needs: null,
  enabled: () => true,
  async search(plan) {
    const m = await load().catch(() => null);
    if (!m) return fallback(plan);
    const { q, items } = rank(m, plan);
    // Tell the UI how the ask was read (pattern names, not keyword chips).
    const nm = i => m.labels[i].name;
    plan.read = { slots: q.slots.map(sl => sl.map(nm)), mods: q.mods.map(nm), rest: q.rest, n: m.N };
    // Nothing in the ask maps to a known pattern: hand the corpus to the keyword scorer instead.
    if (!q.slots.length && !q.mods.length) return m.items.filter(i => (i.ui ?? 1) >= 0.5 && coverage(`${i.title} ${i.context || ''} ${i.desc || ''}`, plan) > 0);
    return items;
  },
};
