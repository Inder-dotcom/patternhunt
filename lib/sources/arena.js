// Are.na: free, no key. Curators' channels ("AI interfaces", "Command palettes"...) are
// high-signal: we find matching channels, then pull their newest blocks (images, GIFs, videos).
import { get, enc, mediaFromUrl } from '../http.js';
import { coverage } from '../query.js';
import { platformOf } from '../platforms.js';

const API = 'https://api.are.na/v2';
const NATIVE = new Set(['Dribbble', 'Behance', 'Awwwards', 'Mobbin', 'Godly', 'Land-book', 'Lapa Ninja', 'Refero', 'Page Flows']);

export function block(b, ctx) {
  if (!b || !['Image', 'Media', 'Link', 'Attachment'].includes(b.class)) return null;
  const img = b.image || {};
  const display = img.display?.url || img.large?.url || img.original?.url;
  let media = null;
  if (b.class === 'Media' && b.source?.url) media = mediaFromUrl(b.source.url, display);
  if (!media && b.class === 'Attachment' && /video/.test(b.attachment?.content_type || '')) media = { type: 'video', src: b.attachment.url, poster: display || null };
  if (!media && (img.original?.url || display)) {
    const gif = /gif/i.test(img.content_type || '') || /\.gif(\?|$)/i.test(img.original?.url || img.filename || '');
    media = gif ? { type: 'gif', src: img.original?.url || display } : { type: 'image', src: display };
  }
  if (!media) return null;
  // Many saves are Dribbble/Behance/Pinterest shots: label them by where the work lives.
  const plat = platformOf(b.source?.url);
  return {
    id: `arena-${b.id}`,
    title: b.title || b.generated_title || '',
    desc: b.description || b.content || '',
    context: ctx,
    url: b.source?.url || `https://www.are.na/block/${b.id}`,
    link2: `https://www.are.na/block/${b.id}`,
    media,
    source: plat && !['YouTube', 'Vimeo'].includes(plat.name) ? plat.name : 'Are.na', sourceKey: 'arena', origin: plat?.origin || 'Curated',
    native: !!(plat && NATIVE.has(plat.name)),
    author: [b.user?.full_name, plat ? 'via Are.na' : ''].filter(Boolean).join(' · '),
    date: b.connected_at || b.created_at,
    pop: Math.min(1, (b.connection_count || b.connections_count || 0) / 25),
  };
}

export default {
  key: 'arena', name: 'Are.na', needs: null,
  enabled: () => true,
  async search(plan) {
    const errs = [];
    // Channel search on the full ask and on the lead concept alone (curators name channels broadly).
    const chanQs = [...new Set([plan.core, plan.hard[0]?.canonical].filter(Boolean))];
    const chans = Promise.all(chanQs.map(q => get(`${API}/search/channels?q=${enc(q)}&per=20`, { timeout: 4500 }).catch(e => { errs.push(e); return { channels: [] }; })))
      .then(async rs => {
        const uniq = new Map(rs.flatMap(r => r.channels || []).map(c => [c.slug, c]));
        const top = [...uniq.values()]
          .filter(c => (c.length || 0) >= 6 && c.status !== 'private')
          .map(c => ({ c, cov: coverage(c.title, plan) }))
          .filter(x => x.cov > 0)
          .sort((a, b) => b.cov - a.cov || (b.c.follower_count || 0) - (a.c.follower_count || 0))
          .slice(0, 5);
        const pages = await Promise.allSettled(top.map(({ c }) => {
          const last = Math.max(1, Math.ceil((c.length || 1) / 40)); // newest blocks live on the last page
          return get(`${API}/channels/${enc(c.slug)}/contents?per=40&page=${last}`, { timeout: 4500 });
        }));
        return pages.flatMap((p, i) => p.status === 'fulfilled' ? (p.value.contents || []).map(b => block(b, top[i].c.title)) : []);
      })
      .catch(e => { errs.push(e); return []; });
    const blocks = Promise.allSettled(plan.queries.slice(0, 2).map(q => get(`${API}/search/blocks?q=${enc(q)}&per=40`, { timeout: 4500 })))
      .then(rs => rs.flatMap(r => { if (r.status === 'rejected') { errs.push(r.reason); return []; } return (r.value.blocks || []).map(b => block(b, '')); }));
    const [a, b] = await Promise.all([chans, blocks]);
    if (errs.length >= 3) throw errs[0]; // every call failed: report it instead of "0 found"
    return [...a, ...b].filter(Boolean);
  },
};
