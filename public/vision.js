// Vision check for live results: does each image look like an interface, and like the asked
// pattern? Starts with the first results and scores them best-ranked first, several at a time.
import { counts, shapeOf } from './lib/rank.js';
let workers = [], prompts = null, warm = null, failure = null;
const waiting = new Map();
const unpack = ({ s, q }) => { const b = atob(q), v = new Float32Array(b.length); for (let i = 0; i < b.length; i++) v[i] = ((b.charCodeAt(i) << 24) >> 24) * s; let n = 0; for (const x of v) n += x * x; n = Math.sqrt(n) || 1; return v.map(x => x / n); };
const dot = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; };

export function supported() {
  return typeof Worker !== 'undefined' && typeof WebAssembly !== 'undefined' && !navigator.connection?.saveData;
}
/** Why the check can't run on this device, once it has failed to start (null while fine). */
export const failed = () => failure;

// A worker each for up to three cores' worth: images are checked side by side. The first one loads the
// model (downloaded once, then cached); the others start once it is cached, so it downloads only once.
const size = () => { const n = navigator.hardwareConcurrency || 4; return n >= 8 ? 3 : n >= 4 ? 2 : 1; };
function spawn() {
  const w = new Worker('vision-worker.js', { type: 'module' });
  w.busy = 0;
  // (A late answer, after its 20s timeout, was already counted off.)
  w.onmessage = ({ data }) => { if (data.type === 'vec') { const cb = waiting.get(data.id); if (!cb) return; waiting.delete(data.id); w.busy--; cb(data); } };
  return new Promise((res, rej) => {
    const on = ({ data }) => {
      if (data.type === 'ready') { w.removeEventListener('message', on); res(w); }
      if (data.type === 'fail') { w.removeEventListener('message', on); w.terminate(); rej(new Error(data.error)); }
    };
    w.addEventListener('message', on);
    w.postMessage({ type: 'warm' });
  });
}

/** Loads the model and its prompts (once; call early to have it ready by the first results). */
export function init() {
  if (warm) return warm;
  warm = (async () => {
    const p = await fetch('vision-prompts.json').then(r => r.json());
    prompts = {
      labels: Object.fromEntries(Object.entries(p.labels).map(([k, v]) => [k, unpack(v)])),
      ui: p.ui.map(unpack), notUi: p.notUi.map(x => ({ v: unpack(x), p: x.p })),
    };
    workers = [await spawn()];
    for (let i = 1; i < size(); i++) spawn().then(w => workers.push(w), () => {});
  })();
  warm.then(() => { failure = null; }, e => { failure = String(e?.message || e).slice(0, 120); warm = null; });
  return warm;
}

const frameOf = m => (m.type === 'image' || m.type === 'gif' ? m.src : m.poster || null);
/** Can this result be checked (it has a picture: an image, a GIF, a video's poster)? */
export const checkable = it => !!frameOf(it.media || {});

// Two images this close are the same picture (re-saved, re-sized, re-encoded): measured on live
// results, copies score 0.98-1.0 and different apps of one pattern stay under 0.9.
const SAME = 0.95;

/**
 * A session per hunt. add(items) queues them; onUpdate(results) is called with
 * Map(id -> { ui, match, dupOf } | { failed: true }) as checks land (match is a z-score among this hunt's
 * images; dupOf names the better-ranked copy of the same picture; failed: the picture couldn't be fetched).
 * similar(id) orders what's been seen by how much it looks like that item.
 */
export function session(intent, onUpdate, { concurrency = 3 } = {}) {
  let stopped = false, last = Date.now();
  const queue = [], raw = new Map(), queued = new Set(), vecs = new Map(), rank = new Map(), dupOf = new Map(), lost = new Set();
  // (A pattern only the language model named has no picture prompt: no likeness score for it.)
  const slots = (intent?.slots || []).map(s => s.ids).filter(ids => ids.length);
  // (An ask for a page, a website or a screen that greets visitors: no landing-page test.)
  const pagey = shapeOf(intent).pagey;
  // (Which "not an interface" prompts count, per source: rank.js's counts(), shared with the tests.)
  const negs = new Map();
  const negFor = key => { if (!negs.has(key)) negs.set(key, prompts.notUi.filter(x => counts(x.p, intent, key)).map(x => x.v)); return negs.get(key); };
  function result() {
    const vals = [...raw.values()].filter(r => r.s != null).map(r => r.s);
    const m = vals.reduce((a, b) => a + b, 0) / (vals.length || 1);
    const sd = Math.sqrt(vals.reduce((a, b) => a + (b - m) ** 2, 0) / (vals.length || 1)) || 0.02;
    const out = new Map();
    for (const [id, r] of raw) out.set(id, { ui: r.ui, match: r.s == null || vals.length < 6 ? null : (r.s - m) / sd, page: r.page ?? null, dupOf: dupOf.get(id) || null, px: r.px || null, seeded: !!r.seeded });
    for (const id of lost) out.set(id, { failed: true });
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
  function score(vec, sourceKey) {
    const neg = negFor(sourceKey);
    const lg = [...prompts.ui, ...neg].map(v => 100 * dot(vec, v)), mx = Math.max(...lg);
    const ex = lg.map(x => Math.exp(x - mx)), z = ex.reduce((a, b) => a + b, 0);
    const ui = ex.slice(0, prompts.ui.length).reduce((a, b) => a + b, 0) / z;
    // Every pattern in the ask: the best of its members (groups), the weakest across patterns.
    const s = slots.length ? Math.min(...slots.map(ids => Math.max(...ids.map(id => prompts.labels[id] ? dot(vec, prompts.labels[id]) : -1)))) : null;
    // How much more it looks like a product's landing page than like the pattern (rank.js decides what's too much).
    const page = s != null && s > -1 && !pagey && prompts.labels.landing ? Math.round((dot(vec, prompts.labels.landing) - s) * 1000) / 1000 : null;
    return { ui: Math.round(ui * 100) / 100, s, page };
  }
  let flush = null;
  const emit = () => { if (!flush) flush = setTimeout(() => { flush = null; if (!stopped) onUpdate(result()); }, 250); };
  // The least busy worker, if any has room.
  const free = () => workers.filter(w => w.busy < concurrency).sort((a, b) => a.busy - b.busy)[0];
  function pump() {
    let w;
    while (!stopped && queue.length && (w = free())) {
      const it = queue.shift(), worker = w;
      worker.busy++;
      new Promise(res => {
        waiting.set(it.id, res);
        worker.postMessage({ type: 'embed', id: it.id, src: frameOf(it.media) });
        setTimeout(() => { if (waiting.has(it.id)) { waiting.delete(it.id); worker.busy--; res(null); } }, 20000);
      }).then(data => {
        if (stopped) return;
        last = Date.now();
        if (data?.vec) { vecs.set(it.id, data.vec); twins(it.id, data.vec); raw.set(it.id, { ...score(data.vec, it.sourceKey), px: data.px || null }); }
        else lost.add(it.id); // couldn't be fetched (or timed out): the visitor is told, the result isn't held back
        emit(); pump();
      });
    }
  }
  return {
    async add(items) {
      const fresh = items.filter(it => !queued.has(it.id) && frameOf(it.media));
      fresh.forEach(it => { queued.add(it.id); rank.set(it.id, it.base ?? it.score); });
      if (!fresh.length) return;
      try { await init(); } catch { return; }
      if (stopped) return;
      // A result the index already holds, verified alike by two visitors: its stored vector, no download.
      // (Packed as signed bytes: unpack() normalises, so the scale doesn't matter.)
      const known = fresh.filter(it => it.storedVec);
      for (const it of known) {
        const v = unpack({ s: 1, q: it.storedVec });
        if (v.length !== 512) continue;
        vecs.set(it.id, v); twins(it.id, v); raw.set(it.id, { ...score(v, it.sourceKey), seeded: true });
      }
      if (known.length) { last = Date.now(); emit(); }
      const rest = fresh.filter(it => !vecs.has(it.id));
      if (!rest.length) return;
      // Best-ranked first: they're what the visitor sees.
      queue.push(...rest); queue.sort((a, b) => b.score - a.score);
      last = Date.now();
      pump();
    },
    progress: () => ({ done: raw.size, lost: lost.size, total: queued.size, idle: Date.now() - last, workers: workers.length }),
    has: id => vecs.has(id),
    vecOf: id => vecs.get(id) || null,
    /** How much each checked result looks like a picture's vector (image search). */
    likeness: vec => new Map([...vecs].filter(([k]) => !dupOf.has(k)).map(([k, w]) => [k, dot(vec, w)])),
    /** Every checked result by likeness to this one, most alike first (copies left out). */
    similar(id) {
      const v = vecs.get(id);
      if (!v) return null;
      return new Map([...vecs].filter(([k]) => k !== id && !dupOf.has(k)).map(([k, w]) => [k, dot(v, w)]));
    },
    stop() { stopped = true; queue.length = 0; clearTimeout(flush); },
  };
}

/**
 * A picture of the visitor's own (pasted, dropped, or an address), for image search: its vector, its pixel
 * tags, and the patterns it looks most like, best first.
 */
export async function probe(input) {
  await init();
  const w = workers[0];
  const id = `probe-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const data = await new Promise((res, rej) => {
    waiting.set(id, res);
    w.busy++;
    w.postMessage({ type: 'embed', id, ...(input instanceof Blob ? { blob: input } : { src: String(input) }) });
    setTimeout(() => { if (waiting.has(id)) { waiting.delete(id); w.busy--; rej(new Error('the picture took too long')); } }, 30000);
  });
  if (!data?.vec) throw new Error(data?.error || "couldn't read that picture");
  const top = Object.entries(prompts.labels).map(([k, v]) => ({ id: k, s: dot(data.vec, v) })).sort((a, b) => b.s - a.s).slice(0, 5);
  return { vec: data.vec, px: data.px || null, top };
}
