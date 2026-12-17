// Browser version of the changelog source: reads data/index.json, rebuilt every 6h by GitHub Actions.
import { coverage } from '../query.js';

let idx = null, builtAt = null;
const load = () => (idx ||= fetch('data/index.json', { cache: 'no-cache' })
  .then(r => (r.ok ? r.json() : { items: [] }))
  .then(d => { builtAt = d.builtAt || null; return d.items || []; })
  .catch(() => []));

export default {
  key: 'feeds', name: 'Flagship changelogs', needs: null,
  enabled: () => true,
  builtAt: () => builtAt,
  async search(plan) {
    const items = await load();
    if (!items.length) throw new Error('changelog index not built yet');
    return items.filter(i => i.media && coverage(`${i.title} ${i.desc} ${i.context}`, plan) > 0);
  },
};
