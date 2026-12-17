// Reddit: design subreddits are full of screen recordings and GIFs of real work.
// Free "script" app (client id + secret) gives reliable app-only OAuth; without it we try the public JSON.
import { get, enc, decodeEntities, remember, cached, env } from '../http.js';

const SUBS = 'UI_Design+userexperience+UXDesign+web_design+FigmaDesign+framer+Design+motiondesign+interactiondesign+webdev+SideProject';

async function token() {
  const id = env().REDDIT_CLIENT_ID, secret = env().REDDIT_CLIENT_SECRET;
  if (!id || !secret) return null;
  const hit = cached('reddit-token');
  if (hit) return hit;
  const r = await get('https://www.reddit.com/api/v1/access_token', {
    method: 'POST', body: 'grant_type=client_credentials', ttl: 0,
    headers: { authorization: 'Basic ' + btoa(`${id}:${secret}`), 'content-type': 'application/x-www-form-urlencoded' },
  });
  return remember('reddit-token', r.access_token, Math.max(60, (r.expires_in || 3600) - 120) * 1000);
}

export function media(p) {
  const v = p.secure_media?.reddit_video || p.media?.reddit_video || p.preview?.reddit_video_preview;
  const prev = p.preview?.images?.[0];
  const poster = prev?.source?.url ? decodeEntities(prev.source.url) : null;
  if (v?.fallback_url) return { type: 'video', src: decodeEntities(v.fallback_url), poster, w: v.width, h: v.height };
  if (prev?.variants?.mp4?.source?.url) return { type: 'video', src: decodeEntities(prev.variants.mp4.source.url), poster };
  if (prev?.variants?.gif?.source?.url) return { type: 'gif', src: decodeEntities(prev.variants.gif.source.url) };
  if (/\.gif$/i.test(p.url || '')) return { type: 'gif', src: p.url };
  if (p.is_gallery && p.media_metadata) {
    const first = Object.values(p.media_metadata).find(m => m.s);
    if (first?.s?.gif) return { type: 'gif', src: decodeEntities(first.s.gif) };
    if (first?.s?.u) return { type: 'image', src: decodeEntities(first.s.u), w: first.s.x, h: first.s.y };
  }
  if (/\.(png|jpe?g|webp)$/i.test(p.url || '')) return { type: 'image', src: p.url, w: prev?.source?.width, h: prev?.source?.height };
  if (poster) return { type: 'image', src: poster, w: prev.source.width, h: prev.source.height };
  return null;
}

export default {
  key: 'reddit', name: 'Reddit', needs: null, optional: 'REDDIT_CLIENT_ID + REDDIT_CLIENT_SECRET for reliability',
  enabled: () => env().REDDIT_DISABLE !== '1',
  async search(plan) {
    const t = await token().catch(() => null);
    const base = t ? 'https://oauth.reddit.com' : 'https://www.reddit.com';
    const r = await get(`${base}/r/${SUBS}/search${t ? '' : '.json'}?q=${enc(plan.core)}&restrict_sr=1&sort=relevance&t=all&limit=75&raw_json=1`, {
      headers: t ? { authorization: `bearer ${t}` } : {}, ttl: 3 * 3600e3,
    });
    return (r.data?.children || []).map(c => c.data).filter(p => !p.over_18).map(p => {
      const m = media(p);
      if (!m) return null;
      return {
        id: `reddit-${p.id}`, title: p.title || '', desc: (p.selftext || '').slice(0, 600), context: `r/${p.subreddit}`,
        url: `https://www.reddit.com${p.permalink}`, media: m, source: 'Reddit', sourceKey: 'reddit', origin: 'Community',
        author: p.author, date: new Date((p.created_utc || 0) * 1000).toISOString(),
        pop: Math.min(1, Math.log10((p.score || 0) + 1) / 3.3),
      };
    }).filter(Boolean);
  },
};
