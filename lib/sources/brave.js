// Brave Search API (free tier, 1 request/second). Used for site-scoped image search on the
// places designers actually post interaction work: Dribbble, Behance, plus video search.
import { get, enc, pacer, mediaFromUrl, env } from '../http.js';

const API = 'https://api.search.brave.com/res/v1';
const pace = pacer(1050);
const call = (path) => pace(() => get(`${API}${path}`, {
  headers: { 'x-subscription-token': env().BRAVE_API_KEY, accept: 'application/json' }, ttl: 6 * 3600e3, timeout: 6000,
}));
const host = u => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return ''; } };
const SITE_NAME = { 'dribbble.com': 'Dribbble', 'behance.net': 'Behance', 'mobbin.com': 'Mobbin', 'x.com': 'X', 'twitter.com': 'X', 'awwwards.com': 'Awwwards', 'pageflows.com': 'Page Flows' };

function imageItem(r, plan) {
  const full = r.properties?.url || r.thumbnail?.src;
  if (!full) return null;
  const site = host(r.url);
  const m = mediaFromUrl(full) || { type: 'image', src: full };
  return {
    id: `brave-img-${r.url}`, title: (r.title || '').replace(/\s*[|–-]\s*(Dribbble|Behance)\s*$/i, ''), desc: r.description || '',
    url: r.url, media: m.type === 'image' && /\.gif/i.test(full) ? { type: 'gif', src: full } : m,
    thumb: r.thumbnail?.src, source: SITE_NAME[site] || site || 'Web', sourceKey: 'brave-images',
    origin: /dribbble|behance/.test(site) ? 'Designer shot' : 'Web', author: r.source || '',
    pop: /dribbble|behance/.test(site) ? 0.5 : 0.3,
  };
}

export default {
  key: 'brave', name: 'Brave (Dribbble · Behance · video)', needs: 'BRAVE_API_KEY',
  enabled: () => !!env().BRAVE_API_KEY,
  async search(plan) {
    const core = plan.core;
    const jobs = [
      call(`/images/search?q=${enc(`${core} ui site:dribbble.com`)}&count=60&safesearch=strict`),
      call(`/images/search?q=${enc(`${core} ${plan.domain || ''} interface site:behance.net`.replace(/\s+/g, ' '))}&count=40&safesearch=strict`),
      call(`/videos/search?q=${enc(`${core} ui interaction demo`)}&count=30&safesearch=strict`),
    ];
    const [d, b, v] = await Promise.allSettled(jobs);
    const imgs = [d, b].flatMap(r => r.status === 'fulfilled' ? (r.value.results || []).map(x => imageItem(x, plan)) : []);
    const vids = v.status === 'fulfilled' ? (v.value.results || []).map(x => {
      const media = mediaFromUrl(x.url, x.thumbnail?.src);
      if (!media) return null;
      return {
        id: `brave-vid-${x.url}`, title: x.title || '', desc: x.description || '', url: x.url, media,
        source: media.provider === 'vimeo' ? 'Vimeo' : media.provider === 'youtube' ? 'YouTube' : host(x.url),
        sourceKey: 'brave-videos', origin: 'Video', author: x.video?.creator || x.video?.publisher || '',
        date: x.page_age || null, pop: Math.min(1, Math.log10((x.video?.views || 0) + 1) / 6.5),
      };
    }) : [];
    if ([d, b, v].every(r => r.status === 'rejected')) throw d.reason;
    return [...imgs, ...vids].filter(Boolean);
  },
};
