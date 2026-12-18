// One hunt: understand the ask, fan out to live sources in parallel, gate + score each result,
// dedupe, stream batches. Shared by the Node server (SSE) and the static build (in the browser).
import { buildPlan } from './query.js';
import { understand, publicIntent, withBrief } from './intent.js';
import { score } from './rank.js';

const withTimeout = (p, ms, name) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error(`${name} took over ${ms / 1000}s`)), ms))]);
// A file's address without its query, unless the query is what names the image (/_next/image?url=…).
// Size, format and cache parameters don't make another picture; anything else in the query names the file
// itself (every Mobbin screen is ".../file.webp?enc=…", a Next.js image "/_next/image?url=…").
const SIZING = new Set(['w', 'h', 'width', 'height', 'q', 'quality', 'fit', 'auto', 'fm', 'format', 'resize', 'dpr', 'crop', 'vertical', 's', 'size', 'ixlib', 'ixid', 'v', 'cs', 'compress', 'rect', 'tr', 'output', 'name']);
export const mediaKey = m => {
  if (m?.provider) return `${m.provider}:${m.id}`;
  const u = String(m?.src || '').replace(/^https?:\/\/(www\.)?/, '');
  const [path, query = ''] = u.split('?');
  const keep = query.split('&').filter(kv => kv && !SIZING.has(kv.split('=')[0].toLowerCase())).sort().join('&');
  return keep ? `${path.toLowerCase()}?${keep}` : path.toLowerCase();
};
const titleKey = t => String(t || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim().slice(0, 60);

export function planFor(q, strict, brief = null) {
  const intent = brief ? withBrief(understand(q), brief) : understand(q);
  const plan = buildPlan(q, strict); // keyword plan, still read by some sources
  // Sources search the way the ask was understood, in the user's own words for the pattern.
  if (intent.core) {
    plan.core = intent.core;
    plan.queries = [...new Set([`${intent.core} ui`, ...intent.phrases.slice(0, 3).map(p => `${p} ui`)])].slice(0, 4);
  }
  plan.intent = intent;
  return plan;
}

/**
 * Runs a hunt. Sources marked lazy for this ask (searches that spend a metered allowance) wait:
 * call again with { only: [keys], state } to run them later, deduped against what's shown.
 */
export async function runHunt(q, strict, all, emit, { timeout = 9000, only = null, state = null, eager = false, brief = null, briefTimeout = 8000 } = {}) {
  const t0 = Date.now();
  let plan = planFor(q, strict);
  // A second reading of the ask (the proxy's language model; cached, so repeat asks don't wait): where it
  // reads the pattern differently from the parser, its read is the brief every source searches and is held to.
  if (brief) {
    if (!only) emit('reading', { ask: q });
    const b = await withTimeout(Promise.resolve().then(() => brief(q, plan.intent)), briefTimeout, 'reading the ask').catch(() => null);
    if (b) plan = planFor(q, strict, b);
  }
  // Sources with nothing to search for this ask (a pattern with no known products) sit it out.
  const sources = all.filter(s => s.applies?.(plan) !== false);
  const lazy = s => !eager && !!s.lazy?.(plan);
  if (!only) {
    emit('plan', publicIntent(plan.intent));
    emit('sources', sources.map(s => ({ key: s.key, name: s.name, enabled: s.enabled(), needs: s.needs, lazy: lazy(s) })));
  }
  const st = state || { seenMedia: new Set(), seenUrl: new Map(), seenTitle: new Set() };
  const { seenMedia, seenUrl, seenTitle } = st;
  let total = 0, kept = 0;
  const run = sources.filter(s => s.enabled() && (only ? only.includes(s.key) : !lazy(s)));
  await Promise.all(run.map(async s => {
    const ts = Date.now();
    emit('status', { key: s.key, state: 'run' });
    try {
      const raw = await withTimeout(s.search(plan), timeout, s.name);
      total += raw.length;
      const out = [];
      for (const it of raw) {
        const scored = score(it, plan.intent, plan.strictness);
        if (!scored) continue;
        const mk = mediaKey(it.media), uk = String(it.url).split('#')[0], tk = titleKey(it.title);
        // One media per page (a PR's recording or a README's demo): variety over repetition.
        // (Gallery pages hold many screens: there only the media itself must be new.)
        const dupTitle = !it.multi && tk.length > 12 && seenTitle.has(tk) && !seenUrl.has(uk);
        if (seenMedia.has(mk) || (!it.multi && seenUrl.has(uk)) || dupTitle) continue;
        seenMedia.add(mk); seenUrl.set(uk, (seenUrl.get(uk) || 0) + 1); if (tk.length > 12) seenTitle.add(tk);
        out.push(scored);
      }
      out.sort((a, b) => b.score - a.score);
      // Variety: one product's 3rd, 4th… result steps down so other teams' work surfaces.
      const per = new Map();
      for (const it of out) {
        const k = it.variety ?? String(it.context || it.author || '').split(' ·')[0];
        const c = per.get(k) || 0; per.set(k, c + 1);
        if (c >= 2) { it.score = Math.max(1, it.score - 3 * (c - 1)); it.base = it.score; }
      }
      out.sort((a, b) => b.score - a.score);
      kept += out.length;
      if (out.length) emit('items', out);
      emit('status', { key: s.key, state: 'ok', ms: Date.now() - ts, found: raw.length, kept: out.length, ...(raw.refs?.length ? { refs: raw.refs } : {}) });
    } catch (e) {
      emit('status', { key: s.key, state: 'err', ms: Date.now() - ts, error: String(e.message || e).slice(0, 140) });
    }
  }));
  const done = { ms: Date.now() - t0, total, kept, more: !!only };
  emit('done', done);
  return { ...done, state: st };
}
