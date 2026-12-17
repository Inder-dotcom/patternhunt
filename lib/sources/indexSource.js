// A pre-built index (data/*.json) searched locally: fetched once in the browser, read from disk on the server.
import { coverage } from '../query.js';

export function indexSource({ key, name, file, needs = null }) {
  let items = null;
  const load = () => (items ||= (typeof window !== 'undefined'
    ? fetch(file, { cache: 'no-cache' }).then(r => (r.ok ? r.json() : { items: [] }))
    : import('node:fs').then(fs => JSON.parse(fs.readFileSync(new URL(`../../${file}`, import.meta.url), 'utf8'))))
    .then(d => d.items || [])
    .catch(() => []));
  return {
    key, name, needs,
    enabled: () => true,
    async search(plan) {
      const all = await load();
      if (!all.length) throw new Error('index not built yet');
      return all.filter(i => i.media && coverage(`${i.title} ${i.context || ''} ${i.desc || ''}`, plan) > 0);
    },
  };
}
