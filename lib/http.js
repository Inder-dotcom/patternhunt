// Tiny fetch layer: timeouts, size caps, in-memory TTL cache, per-host pacing.
const UA = 'Patternhunt/1.0 (design-research tool)';
const isBrowser = typeof window !== 'undefined';
// Keys come from process.env on the server, or from the settings dialog in the browser.
export const env = () => globalThis.process?.env ?? globalThis.__PH_ENV ?? {};
const cache = new Map();
const MAX_CACHE = 3000;

export function cached(key) {
  const hit = cache.get(key);
  if (hit && hit.exp > Date.now()) return hit.v;
  if (hit) cache.delete(key);
  return undefined;
}
export function remember(key, v, ttl) {
  cache.set(key, { v, exp: Date.now() + ttl });
  if (cache.size > MAX_CACHE) cache.delete(cache.keys().next().value);
  return v;
}

async function readCapped(res, max) {
  const reader = res.body?.getReader();
  if (!reader) return '';
  const dec = new TextDecoder();
  let out = '', size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    out += dec.decode(value, { stream: true });
    if (size >= max) { reader.cancel().catch(() => {}); break; }
  }
  return out;
}

/**
 * get(url, { type: 'json'|'text', timeout, ttl, headers, max, method, body })
 * Throws on non-2xx. Responses are cached by url (+ auth tail) for `ttl` ms.
 */
export async function get(url, o = {}) {
  const { type = 'json', timeout = 5000, ttl = 30 * 60e3, headers = {}, max = 3e6, method = 'GET', body } = o;
  const key = `${type}|${method}|${url}|${body || ''}`;
  const hit = cached(key);
  if (hit !== undefined) return hit;
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), timeout);
  try {
    const res = await fetch(url, {
      method, body, signal: ctl.signal, redirect: 'follow',
      // In the browser, extra headers would force a CORS preflight that most of these APIs reject.
      headers: isBrowser ? headers : { 'user-agent': UA, accept: type === 'json' ? 'application/json' : 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8', ...headers },
    });
    if (!res.ok) {
      // Our own proxy explains itself ("daily search budget used up…"): pass that on.
      const why = await res.clone().json().then(j => typeof j?.error === 'string' ? j.error : null).catch(() => null);
      throw new Error(why || `${res.status} from ${new URL(url).hostname}`);
    }
    const v = type === 'json' ? await res.json() : await readCapped(res, max);
    return ttl ? remember(key, v, ttl) : v;
  } catch (e) {
    if (e.name === 'AbortError') throw new Error(`timeout from ${new URL(url).hostname}`);
    throw e;
  } finally {
    clearTimeout(t);
  }
}

// Serialises calls to rate-limited APIs (e.g. Brave free tier: 1 req/s).
export function pacer(gapMs) {
  let last = 0, chain = Promise.resolve();
  return fn => {
    const run = chain.then(async () => {
      const wait = last + gapMs - Date.now();
      if (wait > 0) await new Promise(r => setTimeout(r, wait));
      last = Date.now();
    });
    chain = run.catch(() => {});
    return run.then(fn);
  };
}

export const enc = encodeURIComponent;

export function decodeEntities(s = '') {
  return String(s)
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&');
}
export const stripTags = (s = '') => decodeEntities(String(s).replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();

export function abs(u, base) {
  try { return new URL(decodeEntities(u), base).href; } catch { return null; }
}

// Turn any URL into a renderable media object, or null.
export function mediaFromUrl(u, poster) {
  if (!u || !/^https?:/i.test(u)) return null;
  const yt = u.match(/(?:youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([\w-]{11})/);
  if (yt) return { type: 'embed', provider: 'youtube', id: yt[1], poster: poster || `https://i.ytimg.com/vi/${yt[1]}/hqdefault.jpg` };
  const vm = u.match(/vimeo\.com\/(?:video\/|channels\/[\w-]+\/)?(\d{6,})/);
  if (vm) return { type: 'embed', provider: 'vimeo', id: vm[1], poster: poster || null };
  const path = u.split(/[?#]/)[0].toLowerCase();
  if (/\.(mp4|webm|mov|m4v)$/.test(path)) return { type: 'video', src: u, poster: poster || null };
  if (/\.gif$/.test(path)) return { type: 'gif', src: u };
  if (/\.(png|jpe?g|webp|avif)$/.test(path) || /(images|img|cdn|media|uploads?)\b/.test(path)) return { type: 'image', src: u };
  return null;
}
