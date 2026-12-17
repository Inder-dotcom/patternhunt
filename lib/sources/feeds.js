// Flagship changelogs and product blogs (RSS/Atom, free, no key). These are the "already shipped,
// best of best" lane: entries usually embed the real video/GIF of the feature. Edit data/feeds.json.
import { readFileSync } from 'node:fs';
import { get, abs, stripTags, decodeEntities, mediaFromUrl } from '../http.js';
import { unfurlAll } from '../unfurl.js';
import { scoreItem } from '../query.js';

const FEEDS = JSON.parse(readFileSync(new URL('../../data/feeds.json', import.meta.url), 'utf8'));
const TTL = 3 * 3600e3;
let index = [], builtAt = 0, building = null;
export const feedStatus = {};
export const getIndex = () => index;

const ORIGIN = { changelog: 'Shipped', article: 'Article', gallery: 'Gallery' };
const tag = (x, n) => { const m = x.match(new RegExp(`<${n}(?:\\s[^>]*)?>([\\s\\S]*?)</${n}>`, 'i')); return m ? m[1] : ''; };

function mediaInHtml(html, base) {
  const vid = html.match(/<(?:video|source)\s[^>]*src\s*=\s*["']([^"']+)["']/i);
  if (vid) { const m = mediaFromUrl(abs(vid[1], base)); if (m?.type === 'video') { const poster = html.match(/poster\s*=\s*["']([^"']+)["']/i); return { ...m, poster: poster ? abs(poster[1], base) : null }; } }
  const ifr = html.match(/<iframe\s[^>]*src\s*=\s*["']([^"']+)["']/i);
  if (ifr) { const m = mediaFromUrl(abs(ifr[1], base)); if (m) return m; }
  const enc = html.match(/<(?:media:content|enclosure)\s[^>]*url\s*=\s*["']([^"']+)["']/i);
  if (enc) { const m = mediaFromUrl(abs(enc[1], base)); if (m) return m; }
  for (const im of html.matchAll(/<img\s[^>]*src\s*=\s*["']([^"']+)["'][^>]*>/gi)) {
    if (/(avatar|icon|logo|emoji|pixel|badge|1x1|spacer)/i.test(im[0])) continue;
    const u = abs(im[1], base);
    if (u) return /\.gif(\?|$)/i.test(u) ? { type: 'gif', src: u } : { type: 'image', src: u };
  }
  return null;
}

// Section headings that are housekeeping, not a feature ("🐞 Fixes", "Improvements").
const JUNK_TITLE = /^(bug ?fixes|fixes|fixed|improvements|other (changes|improvements|updates)|misc(ellaneous)?|changelog|release notes|what'?s new|new|updates?|changes|api|sdk|deprecations?|known issues|performance|reliability|polish)$/i;
const junk = t => JUNK_TITLE.test(String(t).replace(/[^\p{L}\p{N}' ]+/gu, ' ').trim());

export function parse(xml, feed) {
  const items = [...xml.matchAll(/<(item|entry)[\s>][\s\S]*?<\/\1>/gi)].map(m => m[0]);
  return items.slice(0, 60).map(x => {
    const link = (x.match(/<link[^>]*href\s*=\s*["']([^"']+)["'][^>]*\/?>/i) || [])[1] || stripTags(tag(x, 'link')) || stripTags(tag(x, 'guid'));
    const url = abs(link, feed.url);
    const body = decodeEntities(tag(x, 'content:encoded') || tag(x, 'content') || tag(x, 'description') || tag(x, 'summary'));
    const mediaTag = x.match(/<(?:media:content|media:thumbnail|enclosure)\s[^>]*url\s*=\s*["']([^"']+)["']/i);
    return {
      id: `feed-${url}`, title: stripTags(tag(x, 'title')), desc: stripTags(body).slice(0, 900), url,
      media: mediaInHtml(body, url) || (mediaTag ? mediaFromUrl(abs(mediaTag[1], url)) : null),
      context: feed.name, source: feed.name, sourceKey: 'feeds', origin: ORIGIN[feed.kind] || 'Shipped', author: feed.name,
      date: stripTags(tag(x, 'pubDate') || tag(x, 'published') || tag(x, 'updated') || tag(x, 'dc:date')) || null,
      pop: 0.6,
    };
  }).filter(i => i.url && i.title && !junk(i.title));
}

// Changelog pages without a feed: each h2/h3 heading starts an entry; take the first real media under it.
export function parsePage(html, feed) {
  const body = html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<svg[\s\S]*?<\/svg>/gi, '');
  const heads = [...body.matchAll(/<h([23])([^>]*)>([\s\S]*?)<\/h\1>/gi)];
  const out = [];
  heads.forEach((m, i) => {
    const title = stripTags(m[3]);
    if (title.length < 4 || title.length > 140 || junk(title)) return;
    const section = body.slice(m.index + m[0].length, heads[i + 1]?.index ?? m.index + 20000);
    const media = mediaInHtml(section, feed.url);
    if (!media) return;
    const id = (m[2].match(/\bid\s*=\s*["']([^"']+)["']/i) || [])[1];
    const link = (section.match(/<a\s[^>]*href\s*=\s*["']([^"'#][^"']*)["']/i) || [])[1];
    const url = id ? `${feed.url.split('#')[0]}#${id}` : (link && abs(link, feed.url)) || `${feed.url.split('#')[0]}#${encodeURIComponent(title.slice(0, 40))}`;
    const date = (section.match(/<time[^>]*datetime\s*=\s*["']([^"']+)["']/i) || [])[1] || null;
    out.push({
      id: `feed-${url}`, title, desc: stripTags(section).slice(0, 600), url, media,
      context: feed.name, source: feed.name, sourceKey: 'feeds', origin: ORIGIN[feed.kind] || 'Shipped', author: feed.name, date, pop: 0.6,
    });
  });
  return out.slice(0, 60);
}

const isFeed = t => /<(rss|feed|rdf:RDF)[\s>]/i.test(t.slice(0, 2000));
async function loadFeed(f) {
  const opts = { type: 'text', timeout: 8000, ttl: TTL, max: 4e6 };
  const first = await get(f.url, opts);
  if (isFeed(first)) {
    const entries = parse(first, f);
    return { entries, via: 'feed', ...(entries.length ? {} : { sample: first.slice(0, 400).replace(/\s+/g, ' '), items: (first.match(/<(item|entry)[\s>]/gi) || []).length, bytes: first.length }) };
  }
  // An HTML page: look for its advertised RSS/Atom feed, else read the page itself.
  const alt = [...first.matchAll(/<link\s[^>]*>/gi)].map(m => m[0])
    .find(t => /rel\s*=\s*["']?alternate/i.test(t) && /application\/(rss|atom)\+xml/i.test(t));
  const href = alt && (alt.match(/href\s*=\s*["']([^"']+)["']/i) || [])[1];
  if (href) {
    try {
      const xml = await get(abs(href, f.url), opts);
      const entries = isFeed(xml) ? parse(xml, { ...f, url: abs(href, f.url) }) : [];
      if (entries.length) return { entries, via: 'discovered feed' };
    } catch {}
  }
  return { entries: parsePage(first, f), via: 'page' };
}

export function warmFeeds() {
  if (building) return building;
  if (Date.now() - builtAt < TTL && index.length) return Promise.resolve(index);
  building = Promise.allSettled(FEEDS.map(f => loadFeed(f)
    .then(({ entries: e, ...rest }) => { feedStatus[f.name] = { ok: true, entries: e.length, ...rest }; return e; })
    .catch(err => { feedStatus[f.name] = { ok: false, error: String(err.message || err) }; return []; })))
    .then(rs => { index = rs.flatMap(r => r.value || []); builtAt = Date.now(); building = null; return index; });
  return building;
}

export default {
  key: 'feeds', name: 'Flagship changelogs', needs: null,
  enabled: () => FEEDS.length > 0,
  async search(plan) {
    // Don't make a hunt wait on a cold crawl for long: use what's there after 3.5s.
    const idx = await Promise.race([warmFeeds(), new Promise(r => setTimeout(() => r(index), 3500))]);
    const st = Object.values(feedStatus);
    if (!idx.length && st.length && st.every(f => !f.ok)) throw new Error('no feeds reachable');
    const fit = idx.filter(i => scoreItem({ ...i, media: i.media || { type: 'image' } }, plan));
    const withMedia = fit.filter(i => i.media);
    const needUnfurl = fit.filter(i => !i.media).slice(0, 10);
    return [...withMedia, ...(await unfurlAll(needUnfurl, 6))];
  },
};
