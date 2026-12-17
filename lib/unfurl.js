// Pulls og:/twitter: media from a page, so text-only results (changelogs, launches) get real visuals.
import { get, abs, decodeEntities, mediaFromUrl } from './http.js';

const attr = (tag, name) => {
  const m = tag.match(new RegExp(`\\b${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`, 'i'));
  return m ? decodeEntities(m[1] ?? m[2]) : '';
};

export function parseMeta(html, base) {
  const meta = {};
  const head = html.slice(0, 250_000);
  for (const m of head.matchAll(/<meta\s[^>]*>/gi)) {
    const k = (attr(m[0], 'property') || attr(m[0], 'name') || attr(m[0], 'itemprop')).toLowerCase();
    const c = attr(m[0], 'content');
    if (k && c && !(k in meta)) meta[k] = c;
  }
  const title = meta['og:title'] || meta['twitter:title'] || decodeEntities((head.match(/<title[^>]*>([^<]*)<\/title>/i) || [])[1] || '').trim();
  const desc = meta['og:description'] || meta['twitter:description'] || meta.description || '';
  const imageRaw = meta['og:image:secure_url'] || meta['og:image'] || meta['og:image:url'] || meta['twitter:image'] || meta['twitter:image:src'];
  const videoRaw = meta['og:video:secure_url'] || meta['og:video:url'] || meta['og:video'] || meta['twitter:player:stream'] || meta['twitter:player'];
  const image = imageRaw && abs(imageRaw, base);
  const video = videoRaw && abs(videoRaw, base);
  let media = (video && mediaFromUrl(video, image)) || null;
  if (!media) {
    // First inline <video>/<source> in the page body (common on changelogs).
    const v = html.match(/<(?:video|source)\s[^>]*src\s*=\s*["']([^"']+\.(?:mp4|webm)[^"']*)["']/i);
    if (v) media = { type: 'video', src: abs(v[1], base), poster: image || null };
  }
  if (!media && image) media = /\.gif(\?|$)/i.test(image) ? { type: 'gif', src: image } : { type: 'image', src: image };
  return { title, desc, media, site: meta['og:site_name'] || '' };
}

export async function unfurl(url) {
  try {
    const html = await get(url, { type: 'text', timeout: 3500, max: 600_000, ttl: 24 * 3600e3 });
    return parseMeta(html, url);
  } catch {
    return null;
  }
}

// Unfurl many with bounded concurrency.
export async function unfurlAll(items, limit = 8) {
  const out = [];
  let i = 0;
  const work = async () => {
    while (i < items.length) {
      const it = items[i++];
      const u = await unfurl(it.url);
      if (u?.media) out.push({ ...it, media: u.media, desc: it.desc || u.desc, title: it.title || u.title });
    }
  };
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, work));
  return out;
}
