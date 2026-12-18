// Vision check for live results: does each image look like an interface, and like the asked
// pattern? Starts after the first results arrive, scores progressively, never blocks the grid.
let worker = null, prompts = null, warm = null;
const waiting = new Map();
const unpack = ({ s, q }) => { const b = atob(q), v = new Float32Array(b.length); for (let i = 0; i < b.length; i++) v[i] = ((b.charCodeAt(i) << 24) >> 24) * s; let n = 0; for (const x of v) n += x * x; n = Math.sqrt(n) || 1; return v.map(x => x / n); };
const dot = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; };
const CODEY = new Set(['code-editor', 'terminal', 'diff', 'devtools', 'node-editor', 'docs']);
// Where designers put the work (screen libraries, galleries, shots, boards), a text-dense image is a
// text-dense interface (a command palette, a table), not code: there "code" and "terminal" don't count.
const DESIGNED = new Set(['library', 'gallery', 'platform', 'board', 'arena', 'flagship']);

export function supported() {
  return typeof Worker !== 'undefined' && typeof WebAssembly !== 'undefined' && !navigator.connection?.saveData;
}

async function init() {
  if (warm) return warm;
  warm = (async () => {
    const p = await fetch('vision-prompts.json').then(r => r.json());
    prompts = {
      labels: Object.fromEntries(Object.entries(p.labels).map(([k, v]) => [k, unpack(v)])),
      ui: p.ui.map(unpack), notUi: p.notUi.map(x => ({ v: unpack(x), p: x.p })),
    };
    worker = new Worker('vision-worker.js', { type: 'module' });
    worker.onmessage = ({ data }) => {
      if (data.type === 'vec') { const cb = waiting.get(data.id); waiting.delete(data.id); cb?.(data.vec || null); }
    };
    await new Promise((res, rej) => {
      const on = ({ data }) => { if (data.type === 'ready') { worker.removeEventListener('message', on); res(); } if (data.type === 'fail') rej(new Error(data.error)); };
      worker.addEventListener('message', on);
      worker.postMessage({ type: 'warm' });
    });
  })();
  warm.catch(() => { warm = null; });
  return warm;
}

const frameOf = m => (m.type === 'image' || m.type === 'gif' ? m.src : m.poster || null);

// Two images this close are the same picture (re-saved, re-sized, re-encoded): measured on live
// results, copies score 0.98-1.0 and different apps of one pattern stay under 0.9.
const SAME = 0.95;

/**
 * A session per hunt. add(items) queues them; onUpdate(results) is called with
 * Map(id -> { ui, match, dupOf }) as checks land (match is a z-score among this hunt's images;
 * dupOf names the better-ranked copy of the same picture). similar(id) orders what's been seen by
 * how much it looks like that item.
 */
export function session(intent, onUpdate, { concurrency = 3 } = {}) {
  let stopped = false;
  const queue = [], raw = new Map(), queued = new Set(), vecs = new Map(), rank = new Map(), dupOf = new Map();
  // (A pattern only the language model named has no picture prompt: no likeness score for it.)
  const slots = (intent?.slots || []).map(s => s.ids).filter(ids => ids.length);
  const codey = slots.flat().some(id => CODEY.has(id));
  let active = 0;
  function result() {
    const vals = [...raw.values()].filter(r => r.s != null).map(r => r.s);
    const m = vals.reduce((a, b) => a + b, 0) / (vals.length || 1);
    const sd = Math.sqrt(vals.reduce((a, b) => a + (b - m) ** 2, 0) / (vals.length || 1)) || 0.02;
    const out = new Map();
    for (const [id, r] of raw) out.set(id, { ui: r.ui, match: r.s == null || vals.length < 6 ? null : (r.s - m) / sd, dupOf: dupOf.get(id) || null });
    return out;
  }
  // The same picture twice: the copy from the better-ranked result stays.
  function twins(id, vec) {
    for (const [other, v] of vecs) {
      if (other === id || dupOf.has(other) || dot(vec, v) < SAME) continue;
      const [keep, drop] = (rank.get(id) ?? 0) > (rank.get(other) ?? 0) ? [id, other] : [other, id];
      dupOf.set(drop, keep);
      if (drop === id) return;
    }
  }
  function score(vec, designed) {
    const neg = prompts.notUi.filter(x => !((codey || designed) && /code|terminal|log/.test(x.p))).map(x => x.v);
    const lg = [...prompts.ui, ...neg].map(v => 100 * dot(vec, v)), mx = Math.max(...lg);
    const ex = lg.map(x => Math.exp(x - mx)), z = ex.reduce((a, b) => a + b, 0);
    const ui = ex.slice(0, prompts.ui.length).reduce((a, b) => a + b, 0) / z;
    // Every pattern in the ask: the best of its members (groups), the weakest across patterns.
    const s = slots.length ? Math.min(...slots.map(ids => Math.max(...ids.map(id => prompts.labels[id] ? dot(vec, prompts.labels[id]) : -1)))) : null;
    return { ui: Math.round(ui * 100) / 100, s };
  }
  let flush = null;
  const emit = () => { if (!flush) flush = setTimeout(() => { flush = null; if (!stopped) onUpdate(result()); }, 250); };
  async function pump() {
    while (!stopped && active < concurrency && queue.length) {
      const it = queue.shift();
      active++;
      const vec = await new Promise(res => { waiting.set(it.id, res); worker.postMessage({ type: 'embed', id: it.id, src: frameOf(it.media) }); setTimeout(() => { if (waiting.has(it.id)) { waiting.delete(it.id); res(null); } }, 20000); });
      active--;
      if (stopped) return;
      if (vec) { vecs.set(it.id, vec); twins(it.id, vec); raw.set(it.id, score(vec, DESIGNED.has(it.sourceKey))); emit(); }
      pump();
    }
  }
  return {
    async add(items) {
      const fresh = items.filter(it => !queued.has(it.id) && frameOf(it.media));
      fresh.forEach(it => { queued.add(it.id); rank.set(it.id, it.base ?? it.score); });
      if (!fresh.length) return;
      try { await init(); } catch { return; }
      if (stopped) return;
      // Best-ranked first: they're what the visitor sees.
      queue.push(...fresh); queue.sort((a, b) => b.score - a.score);
      pump();
    },
    progress: () => ({ done: raw.size, total: queued.size }),
    has: id => vecs.has(id),
    /** Every checked result by likeness to this one, most alike first (copies left out). */
    similar(id) {
      const v = vecs.get(id);
      if (!v) return null;
      return new Map([...vecs].filter(([k]) => k !== id && !dupOf.has(k)).map(([k, w]) => [k, dot(v, w)]));
    },
    stop() { stopped = true; queue.length = 0; clearTimeout(flush); },
  };
}
