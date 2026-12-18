// Patternhunt's own index: the results designers' hunts already found, checked by their browsers' vision
// check and filed under each pattern they showed for. It answers at once (one cached read at the edge, no
// search spent), carries what designers did with each result (pins, copies, opens) and each source's
// learned weight, and fills in as the live sources land. Results two visitors' checks agree on come with
// their vectors, so the page needn't download and check them again.
import { get, env } from '../http.js';
import { askKeys } from '../signals.js';

let info = { keys: [], weights: {}, top: [], stats: new Map(), at: 0 };
/** What the last recall said: the sources' learned weights, the most-pinned results, each result's use. */
export const indexInfo = () => info;

export default {
  key: 'index', name: 'Patternhunt index', needs: 'DESIGN_PROXY',
  enabled: () => !!env().DESIGN_PROXY,
  async search(plan) {
    const keys = askKeys(plan.intent).sort();
    if (!keys.length) return [];
    const base = env().DESIGN_PROXY.replace(/\/$/, '');
    const d = await get(`${base}/recall?k=${keys.map(encodeURIComponent).join(',')}`, { timeout: 6000, ttl: 60e3, headers: { origin: 'http://localhost:4173' } });
    if (d.error) throw new Error(d.error);
    const stats = new Map((d.items || []).map(x => [x.key, x.stats]));
    info = { keys, weights: d.weights || {}, top: d.top || [], stats, at: Date.now() };
    return (d.items || []).map(x => ({
      ...x.item, id: `ix-${x.key}`, key: x.key, fromIndex: true, trusted: !!x.trusted,
      // (pix: what its pixels show, for the look filters; a source's own tags stay in tags.)
      storedVec: x.vec || null, pix: x.tags || {}, stats: x.stats, firstSeen: x.first,
      // Each result keeps the source that found it: its chip, its learned weight and its credit.
      sourceKey: x.item.sourceKey || 'index',
    }));
  },
};
