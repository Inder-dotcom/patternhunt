// One hunt: fan out to sources in parallel, gate + score each result, dedupe, stream batches.
// Shared by the Node server (SSE) and the static GitHub Pages build (runs in the browser).
import { buildPlan, publicPlan, scoreItem } from './query.js';

const withTimeout = (p, ms, name) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error(`${name} took over ${ms / 1000}s`)), ms))]);
const mediaKey = m => (m?.provider ? `${m.provider}:${m.id}` : String(m?.src || '').split('?')[0].replace(/^https?:\/\/(www\.)?/, '').toLowerCase());
const titleKey = t => String(t || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim().slice(0, 60);

export async function runHunt(q, strict, sources, emit, { timeout = 9000 } = {}) {
  const t0 = Date.now();
  const plan = buildPlan(q, strict);
  emit('plan', publicPlan(plan));
  emit('sources', sources.map(s => ({ key: s.key, name: s.name, enabled: s.enabled(), needs: s.needs })));
  const seenMedia = new Set(), seenUrl = new Set(), seenTitle = new Set();
  let total = 0, kept = 0;
  await Promise.all(sources.filter(s => s.enabled()).map(async s => {
    const ts = Date.now();
    emit('status', { key: s.key, state: 'run' });
    try {
      const raw = await withTimeout(s.search(plan), timeout, s.name);
      total += raw.length;
      const out = [];
      for (const it of raw) {
        if (!it?.media) continue;
        const scored = it.model ? it : scoreItem(it, plan); // the pattern model scores its own items
        if (!scored) continue;
        const mk = mediaKey(it.media), uk = String(it.url).split('#')[0], tk = titleKey(it.title);
        if (seenMedia.has(mk) || seenUrl.has(uk) || (tk.length > 12 && seenTitle.has(tk))) continue;
        seenMedia.add(mk); seenUrl.add(uk); if (tk.length > 12) seenTitle.add(tk);
        out.push(scored);
      }
      if (plan.read && !plan.readSent) { plan.readSent = true; emit('read', plan.read); }
      out.sort((a, b) => b.score - a.score);
      kept += out.length;
      if (out.length) emit('items', out);
      emit('status', { key: s.key, state: 'ok', ms: Date.now() - ts, found: raw.length, kept: out.length });
    } catch (e) {
      emit('status', { key: s.key, state: 'err', ms: Date.now() - ts, error: String(e.message || e).slice(0, 140) });
    }
  }));
  const done = { ms: Date.now() - t0, total, kept };
  emit('done', done);
  return done;
}
