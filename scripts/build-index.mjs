// Crawls data/feeds.json (flagship changelogs), unfurls entries without media, writes data/index.json.
// Runs in GitHub Actions every 6 hours for the hosted build.
import { writeFileSync } from 'node:fs';
import { warmFeeds, getIndex, feedStatus } from '../lib/sources/feeds.js';
import { unfurlAll } from '../lib/unfurl.js';

await warmFeeds();
const all = getIndex();
const cutoff = Date.now() - 3 * 365 * 864e5;
const recent = all.filter(i => !i.date || Number.isNaN(Date.parse(i.date)) || Date.parse(i.date) > cutoff);
const withMedia = recent.filter(i => i.media);
const unfurled = await unfurlAll(recent.filter(i => !i.media).slice(0, 250), 10);
const items = [...withMedia, ...unfurled].map(({ desc, ...i }) => ({ ...i, desc: String(desc || '').slice(0, 400) }));
writeFileSync(new URL('../data/index.json', import.meta.url), JSON.stringify({ builtAt: new Date().toISOString(), items }));

console.log(`Indexed ${items.length} entries with media (${withMedia.length} inline, ${unfurled.length} unfurled) from ${all.length} total`);
for (const [name, st] of Object.entries(feedStatus)) {
  if (st.ok && !st.entries) console.log(`  debug ${name}: ${st.items} item tags, ${st.bytes} bytes: ${st.sample}`);
  console.log(`  ${st.ok ? (st.entries ? 'ok  ' : 'EMPTY') : 'FAIL'} ${name}${st.ok ? ` (${st.entries} via ${st.via})` : `: ${st.error}`}`);
}
