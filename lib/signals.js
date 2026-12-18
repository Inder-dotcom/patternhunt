// What the index and the feedback loop share between the page, the proxy and the tests: stable keys for
// results and asks, the vision vector packed small, tags read from a picture's pixels, and how designers'
// pins, copies and opens turn into rank. No dependencies beyond the engine's media key.
import { mediaKey } from './engine.js';

/** FNV-1a, 52 bits, as 13 hex digits: a result's key, the same in every browser and on the proxy. */
export function hash(s) {
  let h1 = 0x811c9dc5, h2 = 0x01000193;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 16777619) >>> 0;
    h2 = Math.imul(h2 ^ c, 2246822519) >>> 0;
  }
  return ((h2 & 0xfffff).toString(16).padStart(5, '0') + h1.toString(16).padStart(8, '0'));
}
/** A result's key: its picture (or video), whatever page or site it was found on. */
export const itemKey = media => hash(mediaKey(media));

/**
 * The keys an ask files its results under: each pattern it asks for (one pattern: its id; a family:
 * "g:" and its patterns), or, for an ask no pattern names, "q:" and its required words.
 */
export function askKeys(intent) {
  const heads = (intent?.slots || []).filter(s => s.role !== 'in');
  if (heads.length) return [...new Set(heads.map(s => (s.ids.length === 1 ? s.ids[0] : `g:${hash([...s.ids].sort().join('+'))}`)))];
  const words = [...new Set((intent?.must?.length ? intent.must : intent?.rest || []).map(w => String(w).toLowerCase()))].sort();
  return words.length ? [`q:${words.slice(0, 4).join('+')}`] : [];
}

/** An ask as it's counted: lower case, single spaces, no punctuation at the ends. */
export const askOf = q => String(q || '').toLowerCase().replace(/\s+/g, ' ').replace(/^[^\p{L}\p{N}"]+|[^\p{L}\p{N}"]+$/gu, '').slice(0, 120);

/** A unit vector as signed bytes, base64 (512 numbers in 684 characters). */
export function packVec(v) {
  const b = new Int8Array(v.length);
  for (let i = 0; i < v.length; i++) b[i] = Math.max(-127, Math.min(127, Math.round(v[i] * 127 * 8)));
  let s = '';
  for (let i = 0; i < b.length; i++) s += String.fromCharCode(b[i] & 255);
  return btoa(s);
}
export function unpackVec(q) {
  if (!q) return null;
  let s;
  try { s = atob(q); } catch { return null; }
  const v = new Float32Array(s.length);
  let n = 0;
  for (let i = 0; i < s.length; i++) { v[i] = ((s.charCodeAt(i) << 24) >> 24) / (127 * 8); n += v[i] * v[i]; }
  n = Math.sqrt(n) || 1;
  for (let i = 0; i < v.length; i++) v[i] /= n;
  return v;
}

// Hue buckets a designer would name, by the hue wheel's degrees.
const HUES = [[15, 'red'], [40, 'orange'], [65, 'yellow'], [165, 'green'], [195, 'teal'], [255, 'blue'], [290, 'purple'], [340, 'pink'], [361, 'red']];
/**
 * Tags read from a picture: dark or light (mean brightness), its accent colour (the most common hue among
 * its saturated pixels, or "mono"), its format (a phone screen is tall, a desktop one wide) and whether it moves.
 * px: { lum 0-1, hue 0-360 | null, sat share of saturated pixels 0-1, w, h }.
 */
export function tagsOf(px, media) {
  const t = {};
  if (px && Number.isFinite(px.lum)) t.theme = px.lum < 0.38 ? 'dark' : px.lum > 0.62 ? 'light' : null;
  if (px && px.sat != null) t.color = px.sat < 0.04 || px.hue == null ? 'mono' : HUES.find(([d]) => px.hue < d)[1];
  const w = px?.w || media?.w, h = px?.h || media?.h;
  if (w && h) { const ar = w / h; t.format = ar < 0.8 ? 'mobile' : ar > 1.15 ? 'desktop' : null; }
  t.motion = media?.type === 'gif' || media?.type === 'video' || media?.type === 'embed';
  for (const k of Object.keys(t)) if (t[k] == null) delete t[k];
  return t;
}

/**
 * How much designers' use moves a result up (0 to +10) or down (reports): pins count three, copies two,
 * a click through to the source one and a half, an open in the viewer one, all against how often it was
 * seen (plus 10, so one lucky pin on two views isn't a verdict).
 */
export function boostOf(st) {
  if (!st) return 0;
  const used = 3 * (st.pins || 0) + 2 * (st.copies || 0) + 1.5 * (st.sources || 0) + (st.opens || 0) + 0.5 * (st.mores || 0);
  const up = Math.min(10, Math.round(40 * used / ((st.imps || 0) + 10)));
  return up - (st.reports >= 2 ? 30 : 0);
}

/**
 * Each source's learned weight (−4 to +4): its results' pin rate against all results', smoothed toward the
 * average by 200 views. rows: [{ sourceKey, pins, imps }].
 */
export function sourceWeights(rows) {
  const P = rows.reduce((a, r) => a + (r.pins || 0), 0), I = rows.reduce((a, r) => a + (r.imps || 0), 0);
  if (I < 200) return {};
  const base = P / I, out = {};
  for (const r of rows) {
    const rate = ((r.pins || 0) + 200 * base) / ((r.imps || 0) + 200);
    const w = Math.max(-4, Math.min(4, Math.round(4 * Math.log2((rate || 1e-9) / (base || 1e-9)))));
    if (w) out[r.sourceKey] = w;
  }
  return out;
}

// The fields of a result worth keeping in the index: what ranking reads and what a card shows.
const KEEP = ['title', 'desc', 'described', 'echo', 'context', 'near', 'pageTitle', 'alt', 'url', 'source', 'sourceKey', 'origin', 'native', 'pop', 'date',
  'official', 'author', 'multi', 'variety', 'pageShot', 'boardOnly', 'ev', 'brand', 'quoted', 'kind'];
const MEDIA = ['type', 'src', 'full', 'poster', 'provider', 'id', 'w', 'h'];
const httpsOk = u => { try { const x = new URL(u); return x.protocol === 'https:' && !/^(localhost|[\d.]+|\[.*\])$/.test(x.hostname); } catch { return false; } };
/** A result as the index keeps it: known fields only, text capped, every address https and public. Null if unfit. */
export function slim(it) {
  if (!it?.media || !httpsOk(it.url)) return null;
  const m = {};
  for (const k of MEDIA) if (it.media[k] != null) m[k] = typeof it.media[k] === 'string' ? it.media[k].slice(0, 600) : it.media[k];
  if (!['image', 'gif', 'video', 'embed'].includes(m.type)) return null;
  if (m.type === 'embed' ? !['youtube', 'vimeo'].includes(m.provider) || !/^[\w-]{4,20}$/.test(String(m.id)) : !httpsOk(m.src)) return null;
  for (const k of ['full', 'poster']) if (m[k] && !httpsOk(m[k])) delete m[k];
  const out = { media: m };
  for (const k of KEEP) {
    const v = it[k];
    if (v == null || v === '') continue;
    if (typeof v === 'string') out[k] = v.slice(0, k === 'desc' ? 800 : 300);
    else if (typeof v === 'number' || typeof v === 'boolean') out[k] = v;
    else if (Array.isArray(v)) out[k] = v.slice(0, 6).map(x => String(x).slice(0, 120));
  }
  if (it.product?.said) out.product = { said: String(it.product.said).slice(0, 200), ...(it.product.ev ? { ev: String(it.product.ev).slice(0, 80) } : {}) };
  return out;
}
