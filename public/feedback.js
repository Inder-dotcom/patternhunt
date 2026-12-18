// The feedback loop, from the page's side. Two things go to the site's index, anonymously:
// - what designers do with what they find: searches, views, opens, pins, copies, clicks to the source,
//   "more like this", reports, and which suggestions they take. That ranks results and sources for everyone.
// - the results each visitor's own vision check verified for an ask (its picture's vector and tags), so the
//   next designer who asks gets them at once, and once two visitors agree, without checking them again.
// No accounts, no cookies, no names. Nothing is sent once the visitor turns sharing off, or when their
// browser asks sites not to track (Do Not Track, Global Privacy Control).
import { itemKey, packVec, tagsOf, slim, askKeys, boostOf } from './lib/signals.js';
export { askKeys, boostOf, tagsOf };

const base = () => String(globalThis.__PH_ENV?.DESIGN_PROXY || '').replace(/\/$/, '');
/** The browser asks sites not to track it. */
export const browserSaysNo = () => navigator.doNotTrack === '1' || window.doNotTrack === '1' || navigator.globalPrivacyControl === true;
export function sharing() {
  try { if (localStorage.getItem('ph.noshare') === '1') return false; } catch {}
  return !browserSaysNo();
}
export function setSharing(on) {
  try { if (on) localStorage.removeItem('ph.noshare'); else localStorage.setItem('ph.noshare', '1'); } catch {}
  if (!on) { events.length = 0; imps.length = 0; pending.clear(); }
}

/** A result's key: its picture, wherever it was found (the same key the index files it under). */
export const keyOf = it => (it.key ||= itemKey({ ...it.media, src: typeof it.media?.src === 'string' ? it.media.src.slice(0, 600) : it.media?.src }));

// (As text/plain: browsers send it without a preflight, and sendBeacon can send it as the page closes.
// Only then is it a keepalive request: browsers cap those at 64 KB in flight, and drop the rest.)
const queue = [];
let sending = false;
function post(path, body, beacon = false) {
  const b = base();
  if (!b) return;
  const text = JSON.stringify(body);
  if (beacon) {
    if (navigator.sendBeacon?.(`${b}${path}`, new Blob([text], { type: 'text/plain' }))) return;
    fetch(`${b}${path}`, { method: 'POST', body: text, headers: { 'content-type': 'text/plain' }, credentials: 'omit', keepalive: text.length < 60000 }).catch(() => {});
    return;
  }
  // (One at a time while the page is open: a hunt's batches go in order and none is dropped.)
  queue.push([`${b}${path}`, text]);
  if (!sending) drain();
}
async function drain() {
  sending = true;
  while (queue.length) {
    const [url, text] = queue.shift();
    await fetch(url, { method: 'POST', body: text, headers: { 'content-type': 'text/plain' }, credentials: 'omit' }).catch(() => {});
  }
  sending = false;
}

/* ---------- events ---------- */
const events = [], imps = [];
let timer = null;
export function track(e) {
  if (!sharing()) return;
  events.push(e);
  if (events.length >= 60) flush();
  else timer ||= setTimeout(flush, 10000);
}
export function flush(beacon = false) {
  clearTimeout(timer); timer = null;
  if (imps.length) { const batch = imps.splice(0, 200); events.push({ t: 'imp', keys: batch.map(x => x.key), srcs: batch.map(x => x.src) }); }
  while (events.length) post('/signal', { events: events.splice(0, 100) }, beacon);
}

// A view: a card at least half on screen, once per result per hunt.
const viewed = new Set();
const io = typeof IntersectionObserver === 'undefined' ? null : new IntersectionObserver(entries => {
  for (const e of entries) {
    if (!e.isIntersecting) continue;
    const it = e.target.__ph;
    io.unobserve(e.target);
    if (!it || viewed.has(it.id) || !sharing()) continue;
    viewed.add(it.id);
    imps.push({ key: keyOf(it), src: it.sourceKey || '' });
    timer ||= setTimeout(flush, 10000);
  }
}, { threshold: 0.5 });
export function watch(el, it) { if (!io) return; el.__ph = it; io.observe(el); }

/* ---------- the index ---------- */
const pending = new Map(), sent = new Set();
let keys = [], itimer = null;
/** A new hunt: what's waiting goes now, filed under the last ask's patterns; then nothing is filed until its ask is read. */
export function newHunt() {
  sendIngest();
  flush();
  viewed.clear();
  keys = [];
}
/** The hunt's ask, read: the keys its verified results are filed under (none for "explore", which is loose). */
export function setAsk(k) { keys = k || []; }
/** A result this visitor's vision check verified for the ask, with what the check saw. */
export function verified(it, { vec, px, ui, match }) {
  if (!sharing() || !keys.length || !vec) return;
  const key = keyOf(it);
  if (sent.has(key) || pending.has(key)) return;
  const item = slim(it);
  if (!item || itemKey(item.media) !== key) return;
  // (A result the index already had keeps its tags where this check had no pixels to read.)
  const tags = { ...(it.pix || {}), ...tagsOf(px, it.media) };
  pending.set(key, { key, item, vec: packVec(vec), ui: Math.round(ui * 1000) / 1000, match: match == null ? null : Math.round(match * 100) / 100, tags });
  itimer ||= setTimeout(sendIngest, 4000);
}
function sendIngest(beacon = false) {
  clearTimeout(itimer); itimer = null;
  if (!pending.size || !keys.length) { pending.clear(); return; }
  const all = [...pending.values()];
  pending.clear();
  for (const x of all) sent.add(x.key);
  // (About 20 KB a batch: a page closing mid-hunt can still send one by sendBeacon.)
  for (let i = 0; i < all.length; i += 25) post('/ingest', { keys, items: all.slice(i, i + 25) }, beacon);
}

// Leaving (or hiding the tab): what's waiting goes by sendBeacon, which outlives the page.
function leave() {
  while (queue.length) { const [url, text] = queue.shift(); navigator.sendBeacon?.(url, new Blob([text], { type: 'text/plain' })); }
  sendIngest(true); flush(true);
}
addEventListener('pagehide', leave);
addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') leave(); });

/* ---------- reads ---------- */
/** Image search: the verified results nearest a picture's vector, and the patterns they were found for. */
export async function like(vec) {
  const b = base();
  if (!b || !vec) return null;
  try {
    const r = await fetch(`${b}/like`, { method: 'POST', body: JSON.stringify({ vec: packVec(vec) }), headers: { 'content-type': 'text/plain' }, credentials: 'omit' });
    return r.ok ? await r.json() : null;
  } catch { return null; }
}
/** Popular asks other designers made (three or more of them), for autocomplete. */
export async function popular(p) {
  const b = base();
  if (!b || p.length < 2) return [];
  try {
    const r = await fetch(`${b}/suggest?p=${encodeURIComponent(p)}`, { credentials: 'omit' });
    return r.ok ? (await r.json()).items || [] : [];
  } catch { return []; }
}
