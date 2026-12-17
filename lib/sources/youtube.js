// YouTube Data API v3. Free key; 10,000 units/day. One hunt = 1 search (100) + 1 stats call (1).
import { get, enc, env } from '../http.js';

const API = 'https://www.googleapis.com/youtube/v3';
const dur = iso => { const m = /PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/.exec(iso || '') || []; return (+m[1] || 0) * 3600 + (+m[2] || 0) * 60 + (+m[3] || 0); };

export default {
  key: 'youtube', name: 'YouTube', needs: 'YOUTUBE_API_KEY',
  enabled: () => !!env().YOUTUBE_API_KEY,
  async search(plan) {
    const key = env().YOUTUBE_API_KEY;
    const q = `${plan.core} ${plan.domain || ''} ui ux interaction`.replace(/\s+/g, ' ').trim();
    const s = await get(`${API}/search?part=snippet&type=video&maxResults=40&videoEmbeddable=true&safeSearch=strict&relevanceLanguage=en&q=${enc(q)}&key=${key}`, { ttl: 6 * 3600e3 });
    const ids = (s.items || []).map(i => i.id?.videoId).filter(Boolean);
    if (!ids.length) return [];
    const v = await get(`${API}/videos?part=statistics,contentDetails&id=${ids.join(',')}&key=${key}`, { ttl: 6 * 3600e3 }).catch(() => ({ items: [] }));
    const stats = Object.fromEntries((v.items || []).map(x => [x.id, x]));
    return (s.items || []).map(i => {
      const id = i.id.videoId, sn = i.snippet || {}, st = stats[id] || {};
      const views = +st.statistics?.viewCount || 0, secs = dur(st.contentDetails?.duration);
      if (secs > 40 * 60) return null; // long talks/streams aren't interaction references
      const th = sn.thumbnails || {};
      return {
        id: `yt-${id}`, title: sn.title || '', desc: sn.description || '', context: sn.channelTitle || '',
        url: `https://www.youtube.com/watch?v=${id}`,
        media: { type: 'embed', provider: 'youtube', id, poster: (th.maxres || th.high || th.medium || th.default || {}).url || `https://i.ytimg.com/vi/${id}/hqdefault.jpg` },
        source: 'YouTube', sourceKey: 'youtube', origin: 'Video', author: sn.channelTitle || '',
        date: sn.publishedAt, duration: secs, views,
        pop: Math.min(1, Math.log10(views + 1) / 6.5) * (secs > 20 * 60 ? 0.6 : 1),
      };
    }).filter(Boolean);
  },
};
