// Live check against the real APIs: what each source returns and the top results per ask.
//   node scripts/smoke.mjs ["ask" ...]   (GITHUB_TOKEN, YOUTUBE_API_KEY, VIMEO_TOKEN optional)
import { runHunt } from '../lib/engine.js';
import { githubPRs, githubRepos } from '../lib/live/github.js';
import reddit from '../lib/sources/reddit.js';
import youtube from '../lib/sources/youtube.js';
import vimeo from '../lib/sources/vimeo.js';
import brave from '../lib/sources/brave.js'; // Dribbble/Behance/Pinterest, with BRAVE_API_KEY
import arena from '../lib/live/arena.js'; // free; the proxy's metered groups stay out of CI

const asks = process.argv.slice(2).length ? process.argv.slice(2) : [
  'enterprise grade flagship AI interaction patterns', 'command palette', 'empty state', 'kanban board',
  'toast notification', 'ios onboarding', 'data table bulk edit', 'date picker',
];
for (const q of asks) {
  const items = [], status = {};
  let read = null;
  const done = await runHunt(q, 'strict', [arena, githubPRs, githubRepos, brave, youtube, vimeo, reddit], (e, d) => {
    if (e === 'plan') read = d;
    if (e === 'items') items.push(...d);
    if (e === 'status' && d.state !== 'run') status[d.key] = d.state === 'ok' ? `${d.kept}/${d.found} ${d.ms}ms` : `ERR ${d.error}`;
  }, { timeout: 15000 });
  console.log(`\n## ${q}  → ${read.slots.map(s => s.names.join('|')).join(' + ') || read.rest.join(' ')}  (${done.kept} kept of ${done.total}, ${done.ms}ms)`);
  console.log('   ' + Object.entries(status).map(([k, v]) => `${k}: ${v}`).join(' | '));
  for (const i of items.sort((a, b) => b.score - a.score).slice(0, 10))
    console.log(`   ${String(i.score).padStart(3)} ${i.media.type.padEnd(5)} ${i.source.slice(0, 12).padEnd(12)} ${i.title.slice(0, 70)}  [${String(i.context || '').slice(0, 30)}] ${i.url}`);
  if (!process.env.GITHUB_TOKEN) await new Promise(r => setTimeout(r, 12500)); // 10 searches/min without a token
}
