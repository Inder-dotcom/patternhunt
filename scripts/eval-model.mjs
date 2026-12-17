// Runs reference asks through the pattern model and prints what comes back, with a precision
// proxy: share of the top 12 that were crawled for, or are titled as, the asked pattern.
//   node scripts/eval-model.mjs ["custom ask" ...]
import fs from 'node:fs';
import { prepare, rank } from '../lib/sources/model.js';

const ASKS = process.argv.slice(2).length ? process.argv.slice(2) : [
  'command palette', 'empty state', 'kanban board', 'file upload', 'toast notification', 'pricing page',
  'onboarding flow mobile', 'data table', 'ai chat interface', 'sidebar navigation', 'dashboard analytics',
  'date picker', 'login screen', 'ai agent progress', 'infinite canvas', 'dark mode settings page', 'checkout flow',
];
const meta = JSON.parse(fs.readFileSync('data/model.json', 'utf8'));
const m = prepare(meta, new Uint8Array(fs.readFileSync('data/sims.bin')));
console.log(`model: ${m.N} items, ${m.L} labels (${meta.model}, built ${meta.built})\n`);
let sum = 0, n = 0;
for (const ask of ASKS) {
  const { q, items } = rank(m, { ask, strictness: 'strict', not: [] });
  const ids = q.pats.map(p => m.labels[p].id);
  const top = items.slice(0, 12);
  const good = top.filter(i => (i.seeds || []).some(s => ids.includes(s)) || i.why.some(w => ids.includes(w))).length;
  const p = top.length ? good / top.length : 0;
  if (ids.length) { sum += p; n++; }
  console.log(`▸ ${ask}  →  [${ids.join(', ')}${q.mods.length ? ' | ' + q.mods.map(x => m.labels[x].id).join(', ') : ''}${q.rest.length ? ' | +' + q.rest.join(' ') : ''}]  ${items.length} results · precision@12 ${(p * 100).toFixed(0)}%`);
  for (const it of top.slice(0, 6)) console.log(`   ${String(it.score).padStart(3)} ${it.media.type.padEnd(5)} ${(it.why || []).join(',').padEnd(28).slice(0, 28)} ${String(it.title).slice(0, 70)}`);
}
console.log(`\nmean precision@12: ${n ? ((sum / n) * 100).toFixed(0) : 0}% over ${n} asks`);
