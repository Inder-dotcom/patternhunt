// Dribbble and Behance, live, through the site's search proxy (proxy/worker.js → Brave Search).
// The proxy URL comes from config.json, which the Pages build writes after deploying the worker.
import { get, enc, env } from '../http.js';
import { imageItem } from '../sources/brave.js';
import { designQuery } from '../intent.js';

export default {
  key: 'design', name: 'Dribbble · Behance', needs: 'DESIGN_PROXY',
  enabled: () => !!env().DESIGN_PROXY,
  async search(plan) {
    const q = designQuery(plan.intent);
    const d = await get(`${env().DESIGN_PROXY.replace(/\/$/, '')}/design?q=${enc(q)}&sites=dribbble.com,behance.net`, { timeout: 9000, ttl: 3600e3 });
    if (d.error) throw new Error(d.error);
    return Object.values(d.results || {}).flat().map(imageItem).filter(Boolean)
      .map(it => ({ ...it, id: `design-${it.url}`, sourceKey: 'platform', native: true }));
  },
};
