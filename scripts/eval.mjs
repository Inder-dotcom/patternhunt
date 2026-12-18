// The quality test set: does the reader name the pattern each ask means? Run: node scripts/eval.mjs
// A hit: the pattern (or, for "group:N", the family) is among the ask's head patterns. Misspelt asks
// count as read when "did you mean" fixes them (the brief offers the fix in one click).
import { readFile } from 'node:fs/promises';
import { understand, didYouMean } from '../lib/intent.js';

export async function evaluate(file = new URL('../eval/asks.json', import.meta.url)) {
  const asks = JSON.parse(await readFile(file, 'utf8'));
  const rows = asks.map(({ ask, expect, kind }) => {
    let read = understand(ask), via = null;
    const heads = i => i.slots.filter(s => s.role !== 'in');
    if (!heads(read).length) { const d = didYouMean(ask); if (d) { read = understand(d); via = d; } }
    const hs = heads(read), ids = new Set(hs.flatMap(s => s.ids)), groups = new Set(hs.filter(s => s.group && s.gi != null).map(s => `group:${s.gi}`));
    const hit = expect.some(e => (e.startsWith('group:') ? groups.has(e) : ids.has(e)));
    return { ask, expect, kind, hit, via, got: hs.map(s => (s.group && s.gi != null ? `group:${s.gi}` : s.ids.join('+'))) };
  });
  return { rows, accuracy: rows.filter(r => r.hit).length / rows.length };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const { rows, accuracy } = await evaluate();
  for (const r of rows.filter(r => !r.hit)) console.log(`miss  ${r.ask}  → ${r.got.join(', ') || '(no pattern)'}  (want ${r.expect.join(' or ')})`);
  console.log(`\n${rows.filter(r => r.hit).length}/${rows.length} asks read right: ${(100 * accuracy).toFixed(1)}%`);
}
