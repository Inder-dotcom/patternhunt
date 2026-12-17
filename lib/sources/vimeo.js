// Vimeo API: free app + personal access token (public scope). Studios post polished motion work here.
import { get, enc, env } from '../http.js';

export default {
  key: 'vimeo', name: 'Vimeo', needs: 'VIMEO_TOKEN',
  enabled: () => !!env().VIMEO_TOKEN,
  async search(plan) {
    const q = `${plan.core} ui`;
    const fields = 'uri,name,description,link,pictures.sizes,stats.plays,created_time,user.name,duration,metadata.connections.likes.total';
    const r = await get(`https://api.vimeo.com/videos?query=${enc(q)}&per_page=30&sort=relevant&fields=${fields}`, {
      headers: { authorization: `bearer ${env().VIMEO_TOKEN}`, accept: 'application/vnd.vimeo.*+json;version=3.4' }, ttl: 6 * 3600e3,
    });
    return (r.data || []).map(v => {
      const id = (v.uri || '').split('/').pop();
      const sizes = v.pictures?.sizes || [];
      const poster = (sizes.find(s => s.width >= 640) || sizes[sizes.length - 1] || {}).link;
      const likes = v.metadata?.connections?.likes?.total || 0;
      return {
        id: `vimeo-${id}`, title: v.name || '', desc: v.description || '', url: v.link,
        media: { type: 'embed', provider: 'vimeo', id, poster: poster || null },
        source: 'Vimeo', sourceKey: 'vimeo', origin: 'Video', author: v.user?.name || '',
        date: v.created_time, duration: v.duration,
        pop: Math.min(1, Math.log10(likes + (v.stats?.plays || 0) / 50 + 1) / 3.5),
      };
    });
  },
};
