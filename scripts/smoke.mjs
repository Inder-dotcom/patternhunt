// Live check against the real APIs: prints what each source returns and the top results per ask.
import { runHunt } from '../lib/engine.js';
import feeds from '../lib/sources/feeds.js';
import arena from '../lib/sources/arena.js';
import reddit from '../lib/sources/reddit.js';
import hn from '../lib/sources/hn.js';
import youtube from '../lib/sources/youtube.js';
import vimeo from '../lib/sources/vimeo.js';
import brave from '../lib/sources/brave.js';
import design from '../lib/sources/designIndex.js';

const asks = process.argv.slice(2).length ? process.argv.slice(2) : [
  'enterprise grade flagship AI interaction patterns',
  'command palette microinteractions desktop',
  'agent progress human in the loop approval',
  'data table bulk edit B2B',
];
for (const q of asks) {
  const items = [], status = {};
  const done = await runHunt(q, 'strict', [design, feeds, arena, brave, youtube, vimeo, reddit, hn], (e, d) => {
    if (e === 'items') items.push(...d);
    if (e === 'status' && d.state !== 'run') status[d.key] = d.state === 'ok' ? `${d.kept}/${d.found} ${d.ms}ms` : `ERR ${d.error}`;
  });
  console.log(`\n## ${q}  (${done.kept} kept of ${done.total}, ${done.ms}ms)`);
  console.log('   ' + Object.entries(status).map(([k, v]) => `${k}: ${v}`).join(' | '));
  for (const i of items.sort((a, b) => b.score - a.score).slice(0, 12))
    console.log(`   ${String(i.score).padStart(3)} ${i.media.type.padEnd(5)} ${i.source.slice(0, 12).padEnd(12)} ${i.title.slice(0, 70)}  [why: ${(i.why || []).join(",")}; ctx: ${String(i.context || "").slice(0, 40)}; ui: ${JSON.stringify(i.ui)}; url: ${i.url}] <${i.media.src || i.media.poster || i.media.id}>`);
}
