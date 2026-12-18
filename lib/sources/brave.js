// Brave Search API (free tier, ~1 request/second). The licensed way to reach design platforms
// without public search APIs: site-scoped image search on Dribbble, Behance, Pinterest, Awwwards,
// Mobbin and more (see lib/platforms.js), plus video search.
import { get, enc, pacer, mediaFromUrl, env } from '../http.js';
import { platformOf, SEARCH_PLATFORMS } from '../platforms.js';
import { designQuery } from '../intent.js';

// Platforms that only host interface/web design work, so they skip the UI-evidence check.
const NATIVE = new Set(['Dribbble', 'Behance', 'Awwwards', 'Mobbin', 'Godly', 'Land-book', 'Lapa Ninja', 'Refero', 'Page Flows']);

const API = 'https://api.search.brave.com/res/v1';
const pace = pacer(+(env().BRAVE_GAP_MS || 1050));
const call = (path) => pace(() => get(`${API}${path}`, {
  headers: { 'x-subscription-token': env().BRAVE_API_KEY, accept: 'application/json' }, ttl: 6 * 3600e3, timeout: 8000,
}));

// "Agent dashboard by Jane on Dribbble" -> "Agent dashboard"; "Pin on AI UI" -> "AI UI"
export function cleanTitle(t = '') {
  return String(t)
    .replace(/^pin (on|by) /i, '')
    .replace(/\s*(?:::|[|–—-]|\bon\b)\s*(Dribbble|Behance|Pinterest|Awwwards|Mobbin|Godly|Land-book|Lapa Ninja|Refero|Cosmos|Savee|LottieFiles)\b.*$/i, '')
    .replace(/\s+by\s+[^|–—]+$/i, m => (m.length < 40 ? '' : m))
    .trim();
}

export function imageItem(r) {
  const full = r.properties?.url || r.thumbnail?.src;
  if (!full || !r.url) return null;
  const p = platformOf(r.url);
  const m = mediaFromUrl(full) || { type: 'image', src: full };
  return {
    id: `img-${r.url}`, title: cleanTitle(r.title), desc: r.description || '',
    url: r.url, media: m.type === 'image' && /\.gif(\?|$)/i.test(full) ? { type: 'gif', src: full } : { ...m, w: r.properties?.width, h: r.properties?.height },
    source: p?.name || r.meta_url?.hostname || 'Web', sourceKey: p ? 'platform' : 'brave-images',
    origin: p?.origin || 'Web', author: '', native: !!(p && NATIVE.has(p.name)),
    pop: p ? 0.5 : 0.3,
  };
}

export function videoItem(x) {
  const media = mediaFromUrl(x.url, x.thumbnail?.src);
  if (!media) return null;
  const p = platformOf(x.url);
  return {
    id: `vid-${x.url}`, title: x.title || '', desc: x.description || '', url: x.url, media,
    source: p?.name || 'Video', sourceKey: 'brave-videos', origin: 'Video', author: x.video?.creator || x.video?.publisher || '',
    date: x.page_age || null, pop: Math.min(1, Math.log10((x.video?.views || 0) + 1) / 6.5),
  };
}

export const images = (q, count = 50) => call(`/images/search?q=${enc(q)}&count=${count}&safesearch=strict`).then(r => (r.results || []).map(imageItem).filter(Boolean));
export const videos = (q, count = 30) => call(`/videos/search?q=${enc(q)}&count=${count}&safesearch=strict`).then(r => (r.results || []).map(videoItem).filter(Boolean));
export const siteQuery = (phrase, p) => `${phrase} ${p.suffix || ''} site:${p.site}`.replace(/\s+/g, ' ').trim();

// Live lanes per hunt (each costs one request; the pre-built index covers the other platforms).
const LIVE = (env().BRAVE_LIVE_SITES || 'dribbble.com,behance.net,pinterest.com').split(',').map(s => s.trim());

export default {
  key: 'brave', name: 'Dribbble · Behance · Pinterest (live)', needs: 'BRAVE_API_KEY',
  enabled: () => !!env().BRAVE_API_KEY,
  async search(plan) {
    // Phrased the way designers title shots ("onboarding ios app dark ui"); site lanes add their own suffix.
    const phrase = plan.intent ? designQuery(plan.intent).replace(/ ui$/, '') : `${plan.core} ${plan.domain || ''}`.trim();
    const jobs = [
      ...SEARCH_PLATFORMS.filter(p => LIVE.includes(p.site)).map(p => images(siteQuery(phrase, p))),
      videos(`${plan.core} ui interaction demo`),
    ];
    const rs = await Promise.allSettled(jobs);
    if (rs.every(r => r.status === 'rejected')) throw rs[0].reason;
    return rs.flatMap(r => (r.status === 'fulfilled' ? r.value : []));
  },
};
