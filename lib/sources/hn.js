// Hacker News (Algolia API, free, no key): launches of real products. We unfurl each link for
// its og:video / og:image so the card shows the product, not a text row.
import { get, enc } from '../http.js';
import { unfurlAll } from '../unfurl.js';
import { scoreItem } from '../query.js';

export default {
  key: 'hn', name: 'Hacker News launches', needs: null,
  enabled: () => true,
  async search(plan) {
    const r = await get(`https://hn.algolia.com/api/v1/search?query=${enc(plan.hard.slice(0, 2).map(g => g.canonical).join(' ') || plan.core)}&tags=story&numericFilters=points%3E25&hitsPerPage=50`, { timeout: 4000 });
    const hits = (r.hits || []).filter(h => h.url && !/github\.com|arxiv|youtube|wikipedia|nytimes|bloomberg|reuters/.test(h.url)).map(h => ({
      id: `hn-${h.objectID}`, title: (h.title || '').replace(/^(Show|Launch) HN:\s*/i, ''), desc: '', url: h.url,
      context: /^(show|launch) hn/i.test(h.title || '') ? 'launch' : '',
      source: 'Hacker News', sourceKey: 'hn', origin: 'Shipped', author: h.author, date: h.created_at,
      pop: Math.min(1, Math.log10((h.points || 0) + 1) / 3),
    }));
    // Only unfurl the ones whose title already fits the brief (keeps it fast).
    const fit = hits.filter(h => scoreItem({ ...h, media: { type: 'image' } }, { ...plan, strictness: 'balanced' })).slice(0, 12);
    return unfurlAll(fit, 8);
  },
};
