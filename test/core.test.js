import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildPlan, scoreItem } from '../lib/query.js';
import { parseMeta } from '../lib/unfurl.js';
import { mediaFromUrl } from '../lib/http.js';
import { parse as parseFeed } from '../lib/sources/feeds.js';
import { media as redditMedia } from '../lib/sources/reddit.js';
import { block as arenaBlock } from '../lib/sources/arena.js';
import { arrange, mix, quality, tierOf, craftRepo } from '../lib/feed.js';

const mk = (o) => ({ id: Math.random() + '', url: 'https://example.com/x', media: { type: 'gif', src: 'https://cdn.example.com/a.gif' }, sourceKey: 'arena', ...o });

test('plan: quality words become a tier, not search noise', () => {
  const p = buildPlan('find enterprise grade flagship level ai interaction patterns for UI');
  assert.deepEqual(p.hard.map(g => g.canonical), ['ai']);
  assert.deepEqual(p.soft.map(g => g.canonical), ['enterprise']);
  assert.equal(p.tier, true);
  assert.ok(!p.queries.some(q => /flagship|grade|level|find/.test(q)));
});

test('plan: multi-concept, media words, excludes and forced phrases', () => {
  const p = buildPlan('agentic coding diff review gif -template "tab to accept"');
  assert.deepEqual(p.hard.map(g => g.canonical), ['agent', 'code', 'review', 'tab to accept']);
  assert.deepEqual(p.media, ['gif']);
  assert.deepEqual(p.not, ['template']);
});

test('strict drops off-brief and template content, keeps exact matches', () => {
  const p = buildPlan('command palette microinteractions desktop', 'strict');
  assert.ok(scoreItem(mk({ title: 'Raycast command palette hover states' }), p));
  assert.equal(scoreItem(mk({ title: 'Beautiful dashboard hover animation' }), p), null, 'missing the core concept');
  assert.equal(scoreItem(mk({ title: 'Command palette UI kit — free download' }), p), null, 'template/kit');
  assert.ok(scoreItem(mk({ title: 'Cmd+K menu', desc: 'quick switcher' }), p), 'synonyms count');
});

test('balanced lets partial matches through; explore lets one concept through', () => {
  const t = mk({ title: 'Agent run timeline UI' });
  assert.equal(scoreItem(t, buildPlan('agent code review', 'strict')), null);
  assert.equal(scoreItem(t, buildPlan('agent code review', 'balanced')), null); // 1/3 < 60%
  assert.ok(scoreItem(mk({ title: 'Agent code timeline UI' }), buildPlan('agent code review', 'balanced')));
  assert.ok(scoreItem(t, buildPlan('agent code review', 'explore')));
});

test('flagship tier ranks shipped brand work above a generic concept shot', () => {
  const p = buildPlan('flagship ai interaction patterns');
  const brand = scoreItem(mk({ title: 'Linear agent sessions show reasoning', origin: 'Shipped', sourceKey: 'feeds', date: new Date().toISOString(), media: { type: 'video', src: 'https://x/a.mp4' } }), p);
  const concept = scoreItem(mk({ title: 'AI assistant concept — daily ui #42', media: { type: 'image', src: 'https://x/a.png' } }), p);
  assert.ok(brand.score > concept.score + 15, `${brand.score} vs ${concept.score}`);
  assert.equal(brand.brand, 'linear');
});

test('user excludes always drop', () => {
  const p = buildPlan('ai chat -chatbot', 'explore');
  assert.equal(scoreItem(mk({ title: 'AI chatbot widget' }), p), null);
});

test('mediaFromUrl recognises youtube, vimeo, mp4, gif', () => {
  assert.deepEqual(mediaFromUrl('https://youtu.be/dQw4w9WgXcQ').id, 'dQw4w9WgXcQ');
  assert.equal(mediaFromUrl('https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=3').provider, 'youtube');
  assert.equal(mediaFromUrl('https://vimeo.com/123456789').provider, 'vimeo');
  assert.equal(mediaFromUrl('https://cdn.x.com/a/b.mp4?x=1').type, 'video');
  assert.equal(mediaFromUrl('https://cdn.x.com/a/b.GIF').type, 'gif');
});

test('unfurl prefers og:video, falls back to inline <video>, then og:image', () => {
  const a = parseMeta('<meta property="og:video" content="https://cdn.x.com/demo.mp4"><meta property="og:image" content="/p.png"><title>T</title>', 'https://x.com/a');
  assert.deepEqual(a.media, { type: 'video', src: 'https://cdn.x.com/demo.mp4', poster: 'https://x.com/p.png' });
  const b = parseMeta('<meta content="https://x.com/i.png" property="og:image"><body><video src="/v.webm"></video>', 'https://x.com/a');
  assert.equal(b.media.type, 'video');
  assert.equal(b.media.src, 'https://x.com/v.webm');
  const c = parseMeta('<meta name="twitter:image" content="https://x.com/a.gif">', 'https://x.com');
  assert.equal(c.media.type, 'gif');
});

test('RSS and Atom changelog entries keep their embedded video/gif', () => {
  const rss = `<rss><channel><item><title>Agent sessions</title><link>https://linear.app/changelog/1</link><pubDate>Mon, 01 Dec 2026 10:00:00 GMT</pubDate>
  <content:encoded><![CDATA[<p>Watch agents work.</p><video src="https://cdn.linear.app/a.mp4" poster="https://cdn.linear.app/a.jpg"></video>]]></content:encoded></item>
  <item><title>Small fix</title><link>https://linear.app/changelog/2</link><description>&lt;img src="https://cdn.linear.app/b.gif"&gt;</description></item></channel></rss>`;
  const [a, b] = parseFeed(rss, { name: 'Linear', url: 'https://linear.app/rss' });
  assert.equal(a.media.type, 'video');
  assert.equal(a.media.poster, 'https://cdn.linear.app/a.jpg');
  assert.equal(b.media.type, 'gif');
  const atom = `<feed><entry><title>Command menu</title><link href="/changelog/cmd"/><updated>2026-11-01</updated><content type="html">&lt;iframe src="https://www.youtube.com/embed/abcdefghijk"&gt;&lt;/iframe&gt;</content></entry></feed>`;
  const [c] = parseFeed(atom, { name: 'Raycast', url: 'https://www.raycast.com/feed' });
  assert.equal(c.url, 'https://www.raycast.com/changelog/cmd');
  assert.equal(c.media.provider, 'youtube');
});

test('reddit: native video, gif variant, gallery', () => {
  assert.equal(redditMedia({ secure_media: { reddit_video: { fallback_url: 'https://v.redd.it/x/DASH_720.mp4?source=fallback' } } }).type, 'video');
  assert.equal(redditMedia({ preview: { images: [{ source: { url: 'https://p/a.png?a=1&amp;b=2' }, variants: { gif: { source: { url: 'https://p/a.gif' } } } }] } }).type, 'gif');
  assert.equal(redditMedia({ is_gallery: true, media_metadata: { a: { s: { u: 'https://p/1.jpg', x: 10, y: 10 } } } }).src, 'https://p/1.jpg');
  assert.equal(redditMedia({ url: 'https://example.com/article' }), null);
});

test('are.na: gif originals, media embeds, text blocks dropped', () => {
  assert.equal(arenaBlock({ id: 1, class: 'Image', image: { content_type: 'image/gif', original: { url: 'https://d2w9.cloudfront.net/o.gif' }, display: { url: 'https://d2w9.cloudfront.net/d.jpg' } } }, 'AI interfaces').media.src, 'https://d2w9.cloudfront.net/o.gif');
  assert.equal(arenaBlock({ id: 2, class: 'Media', source: { url: 'https://vimeo.com/1234567' }, image: { display: { url: 'https://x/t.jpg' } } }, '').media.provider, 'vimeo');
  assert.equal(arenaBlock({ id: 3, class: 'Text', content: 'hi' }, ''), null);
});

test('live-data regressions: non-UI posts and off-domain hits are dropped', () => {
  const ai = buildPlan('enterprise grade flagship AI interaction patterns');
  assert.equal(scoreItem(mk({ title: 'Inside the 100 fastest-growing AI companies on Stripe: Insights from our data', sourceKey: 'feeds', media: { type: 'image', src: 'https://images.ctfassets.net/x/Index.png' } }), ai), null);
  assert.equal(scoreItem(mk({ title: 'Google Chrome silently installs a 4 GB AI model on your device', sourceKey: 'hn' }), ai), null);
  assert.ok(scoreItem(mk({ title: 'Cloud Agent Canvases', sourceKey: 'feeds', media: { type: 'video', src: 'https://cursor.com/a.mp4' } }), ai), 'changelog video counts as UI evidence');
  const table = buildPlan('data table bulk edit B2B');
  assert.equal(scoreItem(mk({ title: 'Seasons of the Monastic Table', context: 'Table' }), table), null);
  assert.ok(scoreItem(mk({ title: 'Data grid bulk edit interaction', context: 'Tables' }), table));
  const cmd = buildPlan('command palette microinteractions desktop');
  assert.ok(scoreItem(mk({ title: 'Textual Adds a Command Palette', sourceKey: 'hn' }), cmd));
});

test('3+ concept asks need all but one in strict', () => {
  const p = buildPlan('agent progress human in the loop approval');
  assert.equal(p.hard.length, 3);
  assert.ok(scoreItem(mk({ title: 'Agent run progress timeline UI' }), p));
  assert.equal(scoreItem(mk({ title: 'Agent UI' }), p), null);
});

test('real product footage outranks a link-preview card', () => {
  const p = buildPlan('ai agent ui');
  const card = scoreItem(mk({ title: 'Agents window UI', media: { type: 'image', src: 'https://x.com/assets/opengraph-changelog-may.png' } }), p);
  const shot = scoreItem(mk({ title: 'Agents window UI', media: { type: 'image', src: 'https://x.com/assets/agents-window.png' } }), p);
  assert.ok(shot.score > card.score);
  assert.ok(card.flags.includes('preview card'));
});

test('changelog pages without feeds are read section by section', async () => {
  const { parsePage } = await import('../lib/sources/feeds.js');
  const html = `<h1>Changelog</h1><h2 id="agents">Agents in Linear</h2><time datetime="2026-11-02"></time><p>Assign issues.</p><video src="/v/agents.mp4"></video>
  <h2>Tiny fix</h2><p>No media here</p><h3 id="cmdk">Command menu</h3><img src="https://cdn.x.com/icon.svg" class="icon"><img src="https://cdn.x.com/cmdk.gif">`;
  const e = parsePage(html, { name: 'Linear', url: 'https://linear.app/changelog' });
  assert.equal(e.length, 2);
  assert.deepEqual([e[0].title, e[0].url, e[0].media.type, e[0].date], ['Agents in Linear', 'https://linear.app/changelog#agents', 'video', '2026-11-02']);
  assert.equal(e[1].media.src, 'https://cdn.x.com/cmdk.gif');
});

test('live-data regressions, round 2', () => {
  const table = buildPlan('data table bulk edit B2B');
  assert.equal(scoreItem(mk({ title: 'Flipping Pages: New Linux vulnerability in nf_tables', sourceKey: 'hn', media: { type: 'image', src: 'https://x/a.png' } }), table), null);
  assert.equal(scoreItem(mk({ title: 'A hackable AI assistant using a single SQLite table', sourceKey: 'hn', media: { type: 'image', src: 'https://x/a.png' } }), table), null);
  assert.ok(scoreItem(mk({ title: 'Bulk actions in the data table', sourceKey: 'feeds', context: 'Resend', media: { type: 'image', src: 'https://x/a.png' } }), table));
  const ai = buildPlan('flagship ai interaction patterns');
  assert.equal(scoreItem(mk({ title: 'QuiverAI Arrow 2.5 now available on AI Gateway', sourceKey: 'feeds', media: { type: 'video', src: 'https://x/a.mp4' } }), ai), null);
  const cmd = buildPlan('command palette');
  assert.equal(scoreItem(mk({ title: '🐞 Fixes', context: 'Raycast', sourceKey: 'feeds' }), cmd), null);
});

test('channel names only vouch with strong UI terms', () => {
  const table = buildPlan('data table bulk edit B2B');
  assert.equal(scoreItem(mk({ title: 'red velvet with candied kumquats', context: 'Kitchen table design' }), table), null);
  assert.ok(scoreItem(mk({ title: '⌘K', context: 'Command palette' }), buildPlan('command palette')));
});

test('a description alone is not UI evidence', () => {
  const table = buildPlan('data table');
  assert.equal(scoreItem(mk({ title: 'Mark Bitterman, Salted', context: 'Ingredients, Kitchens and the Pleasures of the Table', desc: 'Beautiful page design and layout' }), table), null);
  assert.ok(scoreItem(mk({ title: 'Table view redesign', desc: 'New layout' }), table));
});

test('live-data regressions, round 3: urls, filenames, body-only matches', () => {
  const table = buildPlan('data table bulk edit B2B');
  assert.equal(scoreItem(mk({ title: 'Southern Fish by Bernhard Dörries, 1977', context: 'On the Table', url: 'https://www.tumblr.com/dashboard' }), table), null);
  assert.equal(scoreItem(mk({ title: 'Screen-Shot-2014-10-24-at-22.48.28.png', context: 'Table' }), table), null);
  assert.equal(scoreItem(mk({ title: 'Improvements to Cursor in Slack', desc: 'Results now render as a table in the thread', context: 'Cursor', sourceKey: 'feeds' }), table), null);
});

test('platform labelling and Brave title cleanup', async () => {
  const { platformOf } = await import('../lib/platforms.js');
  const { cleanTitle, imageItem } = await import('../lib/sources/brave.js');
  assert.equal(platformOf('https://dribbble.com/shots/123-ai').name, 'Dribbble');
  assert.equal(platformOf('https://in.pinterest.com/pin/1/').name, 'Pinterest');
  assert.equal(platformOf('https://www.awwwards.com/sites/x').name, 'Awwwards');
  assert.equal(cleanTitle('AI Agent Dashboard by Jane Doe on Dribbble'), 'AI Agent Dashboard');
  assert.equal(cleanTitle('Pin on Command palette UI'), 'Command palette UI');
  const it = imageItem({ title: 'Copilot sidebar | Behance', url: 'https://www.behance.net/gallery/1/x', properties: { url: 'https://mir-s3-cdn-cf.behance.net/a.gif' } });
  assert.deepEqual([it.source, it.native, it.media.type], ['Behance', true, 'gif']);
  const pin = imageItem({ title: 'Pin on Tables', url: 'https://www.pinterest.com/pin/9/', properties: { url: 'https://i.pinimg.com/a.jpg' } });
  assert.equal(pin.native, false, 'Pinterest is not design-only, so it must show UI evidence');
});

test('are.na saves of Dribbble shots are labelled Dribbble', () => {
  const b = arenaBlock({ id: 9, class: 'Image', title: 'Agent UI', source: { url: 'https://dribbble.com/shots/9' }, image: { content_type: 'image/png', display: { url: 'https://d2w9.cloudfront.net/d.png' } } }, '');
  assert.deepEqual([b.source, b.native, b.author.includes('via Are.na')], ['Dribbble', true, true]);
});

test('CDATA titles (Medium, Smashing) survive parsing', () => {
  const rss = `<rss><channel><item><title><![CDATA[The anatomy of an AI sidebar]]></title><link>https://uxdesign.cc/x</link><content:encoded><![CDATA[<figure><img src="https://cdn-images-1.medium.com/max/1024/a.gif"></figure>]]></content:encoded></item></channel></rss>`;
  const [e] = parseFeed(rss, { name: 'UX Collective', url: 'https://uxdesign.cc/feed', kind: 'article' });
  assert.deepEqual([e.title, e.media.type, e.origin], ['The anatomy of an AI sidebar', 'gif', 'Article']);
});

// ---------- live: intent, ranking, GitHub media ----------
import { understand } from '../lib/intent.js';
import { score as rankScore, withVision } from '../lib/rank.js';
import { mediaIn } from '../lib/live/github.js';

test('intent: patterns in the user\'s words, groups, modifiers, platform, excludes', () => {
  const a = understand('iOS onboarding flow dark -template');
  assert.deepEqual(a.slots.map(s => s.ids), [['onboarding']]);
  assert.equal(a.platform.id, 'ios');
  assert.ok(a.mods.includes('dark'));
  assert.deepEqual(a.not, ['template']);
  const b = understand('flagship AI interaction patterns');
  assert.ok(b.tier);
  assert.ok(b.slots[0].group && b.slots[0].ids.includes('ai-chat') && b.slots[0].ids.includes('ai-agent'));
  assert.ok(b.groupPhrases.length > 1);
  const c = understand('ai chat interface');
  assert.deepEqual(c.slots.map(s => s.ids), [['ai-chat']]);
  assert.equal(understand('cmd k menu').slots[0].ids[0], 'command-palette');
});

test('rank: the pattern must be named by the item itself; everyday words need UI context', () => {
  const intent = understand('toast notification');
  const mk = o => ({ id: Math.random() + '', url: 'https://github.com/x/y/pull/1', media: { type: 'video', src: 'https://github.com/user-attachments/assets/00000000-0000-0000-0000-000000000000' }, sourceKey: 'github-pr', ...o });
  assert.ok(rankScore(mk({ title: 'Add toast notification tray', context: 'ppy/osu' }), intent));
  assert.equal(rankScore(mk({ title: 'Very late arrivals can arrive with toast', context: 'tgstation/tgstation' }), intent), null);
  assert.ok(rankScore(mk({ title: 'Show toast when copying version', context: 'godotengine/godot' }), intent));
  assert.equal(rankScore(mk({ title: 'Refactor API client', desc: 'mentions toast notification', context: 'a/b' }), intent), null, 'description-only mention');
  const it = rankScore(mk({ title: 'Add toast notification tray', context: 'ppy/osu' }), intent);
  assert.equal(withVision(it, { ui: 0.1, match: 0 }, 'strict'), null, 'not an interface');
  assert.ok(withVision(it, { ui: 0.9, match: 1.2 }, 'strict').score > it.score);
});

test('github: media from PR bodies and READMEs; bare attachment lines are videos; badges skipped', () => {
  const md = [
    '![badge](https://img.shields.io/npm/v/x.svg)',
    '<img width="600" src="https://github.com/user-attachments/assets/11111111-1111-1111-1111-111111111111" />',
    '',
    'https://github.com/user-attachments/assets/22222222-2222-2222-2222-222222222222',
    '![demo](./docs/demo.gif)',
  ].join('\n');
  const m = mediaIn(md, 'https://raw.githubusercontent.com/o/r/main/');
  assert.deepEqual(m.map(x => x.type).sort(), ['gif', 'image', 'video']);
  assert.equal(m.at(-1).type, 'image', 'motion first');
  assert.ok(m.some(x => x.src === 'https://raw.githubusercontent.com/o/r/main/docs/demo.gif'));
  assert.equal(m.find(x => x.src.includes('2222')).type, 'video');
  assert.ok(!m.some(x => /shields/.test(x.src)));
});

// ---------- search proxy + design sources ----------
import worker from '../proxy/worker.js';
import { designQuery } from '../lib/intent.js';

function fakeBrave(calls) {
  return async (url, init) => {
    calls.push({ url: String(url), key: init?.headers?.['x-subscription-token'] });
    const site = /site%3A([a-z.]+)/.exec(String(url))[1];
    return new Response(JSON.stringify({ results: [{
      title: site === 'dribbble.com' ? 'Command Palette – Search UI by Jane on Dribbble' : 'Command Menu Concept :: Behance',
      url: site === 'dribbble.com' ? 'https://dribbble.com/shots/1-command-palette' : 'https://www.behance.net/gallery/2/command-menu',
      properties: { url: site === 'dribbble.com' ? 'https://cdn.dribbble.com/userupload/1/file/original.png' : 'https://mir-s3-cdn-cf.behance.net/project_modules/2.png', width: 1600, height: 1200 },
      thumbnail: { src: 'https://imgs.search.brave.com/x' }, extra: 'dropped',
    }] }), { status: 200, headers: { 'content-type': 'application/json' } });
  };
}
test('proxy: origin allowlist, Brave key stays server-side, both sites, edge cache', async () => {
  const store = new Map();
  globalThis.caches = { default: { match: async r => store.get(r.url)?.clone(), put: async (r, res) => { store.set(r.url, res); } } };
  const calls = [], realFetch = globalThis.fetch;
  globalThis.fetch = fakeBrave(calls);
  try {
    const env = { BRAVE_API_KEY: 'k', ALLOWED_ORIGINS: 'https://me.github.io', BRAVE_GAP_MS: '0' };
    const waits = [], ctx = { waitUntil: p => waits.push(p) };
    const req = (o, q = 'command palette ui') => new Request(`https://w.dev/design?q=${encodeURIComponent(q)}&sites=dribbble.com,behance.net,evil.com`, { headers: { origin: o } });
    assert.equal((await worker.fetch(req('https://other.site'), env, ctx)).status, 403);
    const r = await worker.fetch(req('https://me.github.io'), env, ctx);
    assert.equal(r.headers.get('access-control-allow-origin'), 'https://me.github.io');
    const d = await r.json();
    assert.deepEqual(Object.keys(d.results).sort(), ['behance.net', 'dribbble.com']);
    assert.ok(!('extra' in d.results['dribbble.com'][0]), 'only what the site renders');
    assert.ok(calls.every(c => c.key === 'k' && /site%3A(dribbble\.com|behance\.net)/.test(c.url)));
    await Promise.all(waits);
    const again = await worker.fetch(req('https://me.github.io', 'Command  Palette UI'), env, ctx);
    assert.equal(again.headers.get('x-cache'), 'hit');
    assert.equal(calls.length, 2, 'second visitor served from cache');
  } finally { globalThis.fetch = realFetch; delete globalThis.caches; }
});
test('shots source: designer phrasing, items matched on what the image shows', async () => {
  assert.equal(designQuery(understand('iOS onboarding flow dark')), 'onboarding ios app dark flow ui');
  const { webSources } = await import('../lib/live/web.js');
  const shots = webSources.find(s => s.key === 'shots');
  const realFetch = globalThis.fetch, calls = [];
  globalThis.__PH_ENV = { DESIGN_PROXY: 'https://w.dev/' };
  globalThis.fetch = async url => {
    calls.push(String(url));
    return new Response(JSON.stringify({ items: [
      { src: 'https://cdn.dribbble.com/u/1.png', desc: 'A dark command palette overlays a blurred interface, listing recent files.', site: 'dribbble.com', page: 'https://dribbble.com/shots/1', title: 'Cmd K' },
      { src: 'https://mir-s3-cdn-cf.behance.net/p/2.jpg', desc: 'A command menu concept for a desktop app.', site: 'behance.net', page: null, title: '' },
      { src: 'https://cdn.dribbble.com/u/3.png', desc: 'A colorful illustration of a fox in a forest.', site: 'dribbble.com', page: null, title: '' },
    ] }), { status: 200 });
  };
  const savedEnv = process.env.DESIGN_PROXY;
  try {
    process.env.DESIGN_PROXY = 'https://w.dev/';
    const items = await shots.search({ intent: understand('command palette') });
    // Two of three name the pattern: one more search in the other phrasing (same images: not repeated).
    assert.deepEqual(calls, ['https://w.dev/web?q=command%20palette&group=shots', 'https://w.dev/web?q=command%20palette%20ui&group=shots']);
    assert.deepEqual(items.map(i => i.source), ['Dribbble', 'Behance', 'Dribbble']);
    assert.equal(items[0].url, 'https://dribbble.com/shots/1');
    assert.equal(items[0].title, 'A dark command palette overlays a blurred interface, listing recent files');
    const ranked = items.map(i => rankScore(i, understand('command palette'))).filter(Boolean);
    assert.equal(ranked.length, 2, 'the fox is not a command palette; a "command menu" is');
    assert.ok(ranked.every(r => r.native && r.sourceKey === 'platform'));
  } finally { globalThis.fetch = realFetch; delete globalThis.__PH_ENV; if (savedEnv == null) delete process.env.DESIGN_PROXY; else process.env.DESIGN_PROXY = savedEnv; }
});

import { publicIntent } from '../lib/intent.js';
import { prQueries } from '../lib/live/github.js';

test('intent dissection: the exact pattern, where it lives, what it is about', () => {
  const ids = q => understand(q).slots.map(s => s.ids.length > 3 ? 'group' : s.ids.join('|'));
  const proc = understand('ai patterns for ai processing'), sug = understand('ai patterns for suggestions in chat');
  assert.deepEqual(ids('ai patterns for ai processing'), ['ai-loading']);
  assert.deepEqual(ids('ai patterns for suggestions in chat'), ['ai-suggestions']);
  assert.equal(publicIntent(proc).domain, 'AI');
  assert.ok(sug.phrases.includes('suggested prompts') && !sug.phrases.some(p => /ai chat|thinking/.test(p)));
  assert.ok(proc.phrases.includes('thinking indicator') && !proc.phrases.some(p => /suggest|ai chat/.test(p)));
  const es = understand('empty state in ai chat');
  assert.deepEqual(es.slots.map(s => [s.ids[0], s.role]), [['empty-state', 'head'], ['ai-chat', 'in']]);
  assert.deepEqual(ids('onboarding for ai products'), ['onboarding']);
  assert.equal(publicIntent(understand('onboarding for ai products')).domain, 'AI');
  assert.deepEqual(ids('ai patterns for feedback'), ['ai-feedback'], 'not system toasts');
  assert.deepEqual(ids('ai patterns while loading'), ['ai-loading'], 'not spinners');
  assert.deepEqual(ids('ai tool calls'), ['ai-tools']);
  assert.deepEqual(ids('ai suggestions in chat'), ['ai-suggestions']);
  assert.deepEqual(ids('suggestions in chat input'), ['ai-suggestions|ai-inline', 'ai-prompt']);
  assert.deepEqual(ids('flagship ai interaction patterns'), ['group']);
  assert.equal(understand('suggested replies').phrases[0], 'suggested replies', "the user's own words search first");
  assert.deepEqual(understand('ai patterns for legal research').must, ['legal', 'research']);
  assert.deepEqual(understand('command palette like linear').must, [], 'a style reference is not required');
  assert.deepEqual(understand('smooth onboarding flow').must, [], 'quality words are not required');
  assert.equal(prQueries(es)[1], '"empty state" chat is:pr is:merged in:title');
  assert.equal(designQuery(sug), 'ai chat suggested prompts ui');
});

test('rank: a dissected ask rejects generic AI chat, loose words and off-domain hits', () => {
  const mk = o => ({ id: Math.random() + '', url: 'https://github.com/x/y/pull/1', media: { type: 'video', src: 'https://github.com/user-attachments/assets/00000000-0000-0000-0000-000000000000' }, sourceKey: 'github-pr', ...o });
  const sug = understand('ai patterns for suggestions in chat');
  assert.equal(rankScore(mk({ title: 'Redesign the AI chat interface', context: 'acme/assistant' }), sug), null, 'generic AI chat is not suggestions');
  assert.ok(rankScore(mk({ title: 'Show suggested prompts in the chat', context: 'acme/assistant', desc: 'LLM' }), sug));
  assert.ok(rankScore(mk({ title: 'Show suggestions in chat', context: 'lobehub/lobe-chat', desc: 'assistant model' }), sug), 'stems together in the title');
  assert.equal(rankScore(mk({ title: 'Add quick replies to support inbox', context: 'acme/helpdesk', desc: 'customer messages' }), sug), null, 'not about AI');
  const proc = understand('ai patterns for ai processing');
  assert.ok(rankScore(mk({ title: 'Refine the thinking block display design', context: 'zed-industries/zed', desc: 'agent ui for claude' }), proc));
  assert.equal(rankScore(mk({ title: 'Stop agent runs when the org has not approved AI processing', context: 'PostHog/posthog' }), proc), null, "the ask's loose words don't match results");
  assert.equal(rankScore(mk({ title: 'Redesign the AI chat interface', context: 'acme/assistant' }), proc), null);
  const es = understand('empty state in ai chat');
  assert.ok(rankScore(mk({ title: 'New chat empty state', context: 'twentyhq/twenty', desc: 'AI agent chat' }), es));
  assert.equal(rankScore(mk({ title: 'New chat empty state', context: 'acme/messenger', desc: 'channels and direct messages' }), es), null, 'chat, but not AI');
  assert.equal(rankScore(mk({ title: 'Chat redesign', context: 'acme/ai', desc: 'adds an empty state' }), es), null, 'head only in the description');
  const ob = understand('onboarding for ai products');
  assert.equal(rankScore(mk({ title: 'Fix onboarding task completion', context: 'a/b' }), ob), null, 'one weak domain word is not enough');
  assert.ok(rankScore(mk({ title: 'Improve AI assistant onboarding', context: 'a/b' }), ob));
  const legal = understand('ai patterns for legal research');
  assert.equal(rankScore(mk({ title: 'AI chat for sales teams', context: 'a/b' }), legal), null);
  assert.ok(rankScore(mk({ title: 'AI chat for legal research', context: 'a/b' }), legal));
  assert.ok(rankScore(mk({ title: 'AI chat for legal teams', context: 'a/b' }), legal, 'balanced'), 'balanced needs half');
});

test('proxy: Tavily (free) answers both sites in one call, files images by site', async () => {
  const { default: worker } = await import('../proxy/worker.js');
  const calls = [];
  const realFetch = globalThis.fetch, realCaches = globalThis.caches;
  globalThis.caches = { default: { match: async () => null, put: async () => {} } };
  globalThis.fetch = async (url, init) => {
    calls.push({ url, body: JSON.parse(init.body), auth: init.headers.authorization });
    return new Response(JSON.stringify({ results: [{ url: 'https://dribbble.com/shots/1-AI-chat-suggested-prompts', title: 'AI chat suggested prompts' }],
      images: [{ url: 'https://cdn.dribbble.com/userupload/1/a.png', description: 'AI chat suggested prompts screen' }, { url: 'https://mir-s3-cdn-cf.behance.net/p/b.jpg', description: 'Assistant UI' }, { url: 'https://example.com/x.png', description: 'x' }] }));
  };
  try {
    const env = { TAVILY_API_KEY: 'tk', ALLOWED_ORIGINS: 'https://a.github.io' };
    const r = await worker.fetch(new Request('https://w/design?q=ai+chat+suggested+prompts+ui&sites=dribbble.com,behance.net', { headers: { origin: 'https://a.github.io' } }), env, { waitUntil() {} });
    const d = await r.json();
    assert.equal(calls.length, 1);
    assert.deepEqual(calls[0].body.include_domains, ['behance.net', 'dribbble.com']);
    assert.equal(calls[0].auth, 'Bearer tk');
    assert.equal(d.results['dribbble.com'][0].url, 'https://dribbble.com/shots/1-AI-chat-suggested-prompts');
    assert.equal(d.results['behance.net'].length, 1);
    assert.ok(!JSON.stringify(d).includes('tk'));
  } finally { globalThis.fetch = realFetch; globalThis.caches = realCaches; }
});

test('search phrasing: the pattern as plainly as it is named, per site group', async () => {
  const { understand, bareQuery } = await import('../lib/intent.js');
  const { queries } = await import('../lib/live/web.js');
  assert.equal(bareQuery(understand('command palette')), 'command palette');
  assert.equal(bareQuery(understand('saas pricing page')), 'saas pricing page', 'the ask\'s own words, in order');
  const fin = bareQuery(understand('empty states for fintech dashboard'));
  assert.ok(/empty state/.test(fin) && /dashboard/.test(fin) && /fintech/.test(fin), fin);
  assert.equal(bareQuery(understand('ai patterns for suggestions in chat')), 'ai chat suggested prompts');
  const i = understand('command palette');
  assert.deepEqual(queries(i, { key: 'shots' }), ['command palette', 'command palette ui']);
  assert.deepEqual(queries(i, { key: 'libraries' }), ['command palette ui', 'command palette']);
  assert.equal(queries(i, { key: 'galleries' })[0], 'command palette website');
});

test('engine: metered sources wait for Search wider, then merge without repeats', async () => {
  const { runHunt } = await import('../lib/engine.js');
  const shot = (id, src) => ({ id, title: `Command palette ${id}`, url: `https://dribbble.com/shots/${id}`, multi: true, media: { type: 'image', src }, sourceKey: 'platform', source: 'Dribbble', native: true });
  // Image proxies name the picture in the query: two Mobbin screens are two images.
  const a = { key: 'a', name: 'A', enabled: () => true, search: async () => [shot('1', 'https://mobbin.com/_next/image?url=one.png&w=640'), shot('2', 'https://mobbin.com/_next/image?url=two.png&w=640')] };
  const lazy = { key: 'b', name: 'B', enabled: () => true, lazy: () => true, search: async () => [shot('3', 'https://mobbin.com/_next/image?url=one.png&w=640'), shot('4', 'https://cdn.dribbble.com/x/4.png?resize=400')] };
  const ev = [];
  const first = await runHunt('command palette', 'strict', [a, lazy], (e, d) => ev.push([e, d]));
  assert.equal(ev.find(([e]) => e === 'sources')[1].find(s => s.key === 'b').lazy, true);
  assert.deepEqual(ev.filter(([e]) => e === 'items').flatMap(([, d]) => d.map(x => x.id)).sort(), ['1', '2']);
  const more = [];
  await runHunt('command palette', 'strict', [a, lazy], (e, d) => e === 'items' && more.push(...d), { only: ['b'], state: first.state });
  assert.deepEqual(more.map(x => x.id), ['4'], 'the copy of a shown image is skipped');
});

test('vision: design platforms skip the "is it UI" gate; other sources keep it', async () => {
  const { withVision } = await import('../lib/rank.js');
  const lib = { id: 'm', base: 80, score: 80, sourceKey: 'library', media: { type: 'image' } };
  const gh = { ...lib, id: 'g', sourceKey: 'github-pr' };
  assert.ok(withVision(lib, { ui: 0.05, match: 0.5 }, 'strict'), 'a dense command palette screen read as "code" stays');
  assert.equal(withVision(gh, { ui: 0.05, match: 0.5 }, 'strict'), null);
});

test('are.na boards: README screenshots and filename titles', async () => {
  const { boardItem } = await import('../lib/live/arena.js');
  const c = { title: 'Command Palette', slug: 'command-palette', user: { slug: 'x', full_name: 'X' }, follower_count: 40 };
  const img = { image: { display: { url: 'https://images.are.na/a.png' }, original: { url: 'https://images.are.na/a.png' }, content_type: 'image/png' } };
  assert.equal(boardItem({ id: 1, class: 'Link', source: { url: 'https://github.com/a/b' }, ...img }, c), null);
  assert.equal(boardItem({ id: 2, class: 'Image', title: 'command-menu.gif?new=true', ...img }, c).title, 'Command Palette');
  assert.equal(boardItem({ id: 3, class: 'Image', title: 'Raycast ⌘K', ...img }, c).title, 'Raycast ⌘K');
  // A saved page is its screenshot; a saved Dribbble shot is the shot.
  assert.equal(boardItem({ id: 4, class: 'Link', title: 'Linear', source: { url: 'https://linear.app/' }, ...img }, c).pageShot, true);
  assert.equal(boardItem({ id: 5, class: 'Link', title: 'Palette', source: { url: 'https://dribbble.com/shots/1-palette' }, ...img }, c).pageShot, false);
  assert.equal(boardItem({ id: 6, class: 'Image', title: 'Raycast', ...img }, c).pageShot, false);
});

test('rank: "toggle" and "switch" said as verbs name no component', () => {
  const I = understand('animated toggle switch');
  const pr = title => ({ id: title, title, context: 'a/b', url: `https://github.com/a/b/pull/${title.length}`, media: { type: 'gif', src: `https://x/${title.length}.gif` }, sourceKey: 'github-pr' });
  for (const t of ['Add option to toggle always showing collision shapes', 'fix: toggle full width', 'Add the ability to resize and toggle columns', 'Switch to the new API client']) assert.equal(rankScore(pr(t), I), null, t);
  for (const t of ['Introduce visibility toggle on the outline panel', 'Add toggle button for texture preview overlay', 'Dark mode switch with a sun and moon', 'Animated toggle switch with spring physics', 'Use the editor accent color for checkbox, radio, and toggle icons']) assert.ok(rankScore(pr(t), I), t);
});

test('are.na boards: a board counts when its name is what it holds; its unnamed saves must look the part', async () => {
  const { holds } = await import('../lib/live/arena.js');
  assert.equal(holds('tools with little toggles'), 'tools');
  assert.equal(holds('Toggles '), 'toggles');
  assert.equal(holds('App / Onboarding (Active, Passive)'), 'onboarding');
  assert.equal(holds('Empty State Design'), 'empty');
  assert.equal(holds('UI'), null);
  const save = { id: 'a', base: 70, score: 70, sourceKey: 'arena', boardOnly: true, media: { type: 'image' } };
  assert.equal(withVision(save, { ui: 0.9, match: -1.4 }, 'strict'), null, 'a watercolour tool saved to "Toggles"');
  // Strict: at least as much like the pattern as the hunt's pictures (below that, mostly products' homepages).
  assert.equal(withVision(save, { ui: 0.9, match: -0.4 }, 'strict'), null, 'a homepage saved to "AI chat"');
  assert.ok(withVision(save, { ui: 0.9, match: 0.3 }, 'strict'));
  assert.ok(withVision(save, { ui: 0.9, match: -0.4 }, 'balanced'));
  assert.ok(withVision({ ...save, boardOnly: false }, { ui: 0.9, match: -1.4 }, 'strict'), 'a save whose own title names the pattern');
  assert.ok(withVision(save, { ui: 0.9, match: -1.4 }, 'explore'));
});

test('exact, not partial: a product\'s marketing page is not the screen asked for', async () => {
  const { shapeOf, PAGE_GAP } = await import('../lib/rank.js');
  const shot = { id: 'b', base: 70, score: 70, sourceKey: 'platform', media: { type: 'image' } };
  // Looks more like a landing page than like an AI chat, and not clearly like one: the product's homepage.
  assert.equal(withVision(shot, { ui: 0.95, match: -0.2, page: PAGE_GAP + 0.02 }, 'strict'), null);
  assert.equal(withVision(shot, { ui: 0.95, match: 0.3, page: PAGE_GAP + 0.005 }, 'balanced'), null);
  // A hero that is also clearly the pattern (a chat thread inside the homepage), and every screen under the gap, stay.
  assert.ok(withVision(shot, { ui: 0.95, match: 0.8, page: PAGE_GAP + 0.003 }, 'strict'));
  assert.ok(withVision(shot, { ui: 0.95, match: -0.3, page: PAGE_GAP - 0.004 }, 'strict'));
  assert.ok(withVision(shot, { ui: 0.95, match: -0.2, page: PAGE_GAP + 0.02 }, 'explore'), 'exploring keeps it');
  assert.ok(withVision({ ...shot, official: true }, { ui: 0.95, match: -0.2, page: 0.05 }, 'strict'), "the product's own demo video");
  // Asks for a page, or a screen that greets visitors, take no such test (vision reports page: null for them).
  for (const q of ['saas landing page', 'pricing page', 'mobile onboarding flow', 'sign up screen', 'empty state']) assert.ok(shapeOf(understand(q)).pagey, q);
  for (const q of ['ai chat interface', 'toggle switch', 'data table bulk actions', 'command palette']) assert.equal(shapeOf(understand(q)).pagey, false, q);
});

test('proxy: its own SearXNG answers first (free); Tavily only when it finds next to nothing', async () => {
  const { default: worker } = await import('../proxy/worker.js');
  const calls = [];
  const realFetch = globalThis.fetch, realCaches = globalThis.caches;
  globalThis.caches = { default: { match: async () => null, put: async () => {} } };
  let searxResults = [];
  globalThis.fetch = async (url, init) => {
    const u = String(url);
    if (u.startsWith('https://search.test/')) {
      calls.push(['searx', new URL(u).searchParams.get('q'), init.headers.authorization]);
      return new Response(JSON.stringify({ results: searxResults }));
    }
    calls.push(['tavily', JSON.parse(init.body).query]);
    return new Response(JSON.stringify({ results: [], images: [{ url: 'https://cdn.dribbble.com/t.png', description: 'A command palette' }] }));
  };
  try {
    const env = { SEARXNG_URL: 'https://search.test/', SEARXNG_TOKEN: 'hf', TAVILY_API_KEY: 'tk', ALLOWED_ORIGINS: 'https://a.github.io' };
    const get = async qs => (await worker.fetch(new Request(`https://w/web?${qs}`, { headers: { origin: 'https://a.github.io' } }), env, { waitUntil() {} })).json();
    searxResults = [
      { url: 'https://dribbble.com/shots/1-Command-palette', title: 'Command palette by Ana on Dribbble', img_src: 'https://cdn.dribbble.com/userupload/1/a.png' },
      { url: 'https://www.behance.net/gallery/2/Cmd-K', title: 'Cmd K menu', img_src: '//mir-s3-cdn-cf.behance.net/project_modules/1400/b.png' },
      { url: 'https://example.com/x', title: 'Off-site', img_src: 'https://example.com/x.png' },
    ];
    const d = await get('q=command+palette&group=shots');
    assert.equal(d.engine, 'searxng');
    assert.deepEqual(d.items.map(i => [i.site, i.src]), [['dribbble.com', 'https://cdn.dribbble.com/userupload/1/a.png'], ['behance.net', 'https://mir-s3-cdn-cf.behance.net/project_modules/1400/b.png']]);
    assert.equal(d.items[0].title, 'Command palette by Ana on Dribbble');
    assert.ok(calls.every(c => c[0] === 'searx') && /site:dribbble\.com OR site:behance\.net/.test(calls[0][1]) && calls[0][2] === 'Bearer hf');
    // Next to nothing from it: Tavily answers.
    searxResults = []; calls.length = 0;
    const t = await get('q=rare+thing&group=shots');
    assert.ok(!t.engine && calls.some(c => c[0] === 'tavily'));
  } finally { globalThis.fetch = realFetch; globalThis.caches = realCaches; }
});

test('proxy: a second phrasing only when the first finds next to nothing', async () => {
  const { default: worker } = await import('../proxy/worker.js');
  const calls = [];
  const realFetch = globalThis.fetch, realCaches = globalThis.caches;
  globalThis.caches = { default: { match: async () => null, put: async () => {} } };
  globalThis.fetch = async (url, init) => {
    const q = JSON.parse(init.body).query; calls.push(q);
    const images = q === 'command palette' ? [] : [1, 2, 3].map(n => ({ url: `https://i.pinimg.com/736x/${n}.jpg`, description: `Command palette ${n}` }));
    return new Response(JSON.stringify({ results: [], images }));
  };
  try {
    const env = { TAVILY_API_KEY: 'tk', ALLOWED_ORIGINS: 'https://a.github.io' };
    const get = async (qs) => (await worker.fetch(new Request(`https://w/web?${qs}`, { headers: { origin: 'https://a.github.io' } }), env, { waitUntil() {} })).json();
    const d = await get('q=command+palette&alt=command+palette+ui&group=boards');
    assert.deepEqual(calls, ['command palette', 'command palette ui']);
    assert.equal(d.q, 'command palette ui');
    assert.equal(d.items.length, 3);
    assert.equal(d.items[0].site, 'pinterest.com');
    calls.length = 0;
    await get('q=command+palette+ui&alt=command+palette&group=boards');
    assert.deepEqual(calls, ['command palette ui'], 'enough found: no second search');
  } finally { globalThis.fetch = realFetch; globalThis.caches = realCaches; }
});

test('intent: "AI × object" asks read as AI inside that object, and the brief says so', async () => {
  const { understand, publicIntent } = await import('../lib/intent.js');
  const read = q => publicIntent(understand(q));
  for (const q of ['Ai editing table', 'ai table', 'editing table with ai', 'ai filling table cells', 'ai patterns for tables', 'ai spreadsheet']) {
    const p = read(q);
    assert.deepEqual(p.slots.map(s => s.ids[0]), ['ai-table'], q);
    assert.deepEqual(p.must, [], `${q}: nothing left over`);
  }
  assert.match(read('Ai editing table').looking, /inside a table or spreadsheet/);
  assert.deepEqual(read('ai editing code').slots.map(s => s.ids[0]), ['ai-edits'], 'editing code is reviewing AI edits');
  assert.deepEqual(read('ai editing image').slots.map(s => s.ids[0]), ['ai-image-gen']);
  assert.deepEqual(read('table').slots.map(s => s.ids[0]), ['data-table']);
  assert.deepEqual(read('data table bulk edit').slots.map(s => s.ids[0]), ['data-table', 'bulk-actions'], '"bulk edit" is not swallowed');
  const fin = read('empty states for fintech dashboard');
  assert.deepEqual(fin.slots.map(s => `${s.role}:${s.ids[0]}`), ['head:empty-state', 'in:dashboard']);
  assert.equal(fin.looking, 'Empty state, inside analytics dashboard, in fintech products.');
  assert.deepEqual(read('agent progress and human-in-the-loop approval').must, [], 'a word the pattern already names is not required twice');
  assert.equal(read('ios onboarding flow dark').looking, 'App onboarding flow, dark, for iOS.');
});

test('rank: AI in tables needs AI and a table; furniture and plain tables are out', async () => {
  const { understand } = await import('../lib/intent.js');
  const intent = understand('Ai editing table');
  const shot = desc => ({ id: desc, title: desc.split('.')[0], desc, described: true, url: 'https://dribbble.com/shots/1', media: { type: 'image', src: 'https://cdn.dribbble.com/1.png' }, sourceKey: 'platform', native: true });
  assert.ok(rankScore(shot('An AI column fills every row of a CRM table with a summary of the company.'), intent));
  assert.ok(rankScore(shot('A Copilot assistant generates a competitor analysis table with domains and scores.'), intent));
  assert.equal(rankScore(shot('A data table with inline row editing and a save button.'), intent), null, 'no AI');
  assert.equal(rankScore(shot('A sleek, sculptural AI table sits beneath pendant lights in a minimalist dining space.'), intent), null, 'furniture');
});

test('proxy: flagship product pages keep images served from their CDNs', async () => {
  const { default: worker } = await import('../proxy/worker.js');
  const realFetch = globalThis.fetch, realCaches = globalThis.caches;
  globalThis.caches = { default: { match: async () => null, put: async () => {} } };
  let body;
  globalThis.fetch = async (url, init) => {
    body = JSON.parse(init.body);
    return new Response(JSON.stringify({
      results: [{ url: 'https://www.airtable.com/platform/ai', title: 'Airtable AI fields', content: 'AI fields summarize and categorize every record in your table' }],
      images: [{ url: 'https://images.ctfassets.net/x/ai-field.png', description: 'Airtable AI fields summarize and categorize every record in the table' }],
    }));
  };
  try {
    const env = { TAVILY_API_KEY: 'tk', ALLOWED_ORIGINS: 'https://a.github.io' };
    const r = await worker.fetch(new Request('https://w/web?q=ai+table&group=flagship', { headers: { origin: 'https://a.github.io' } }), env, { waitUntil() {} });
    const d = await r.json();
    assert.ok(body.include_domains.includes('airtable.com') && body.include_domains.includes('linear.app'));
    assert.equal(d.items.length, 1);
    assert.equal(d.items[0].site, 'airtable.com');
    assert.equal(d.items[0].page, 'https://www.airtable.com/platform/ai');
  } finally { globalThis.fetch = realFetch; globalThis.caches = realCaches; }
});

test('rank: loose table words from scenes and admin columns do not pass as AI in tables', async () => {
  const { understand } = await import('../lib/intent.js');
  const intent = understand('Ai editing table');
  const shot = desc => ({ id: desc, title: desc.split('.')[0], desc, described: true, url: 'https://dribbble.com/shots/2', media: { type: 'image', src: 'https://cdn.dribbble.com/2.png' }, sourceKey: 'platform', native: true });
  assert.equal(rankScore(shot('A man sits at a wooden table in a plant-filled room, facing a microphone and an AI assistant.'), intent), null);
  const pr = { id: 'p', title: 'Remove duplicate Created columns on AI Responses admin', url: 'https://github.com/a/b/pull/1', context: 'a/b', media: { type: 'image', src: 'https://user-images.githubusercontent.com/1.png' }, sourceKey: 'github-pr' };
  assert.equal(rankScore(pr, intent), null);
  assert.ok(rankScore({ ...pr, title: 'Add AI column that fills every row' }, intent));
});

test('proxy: products group searches the chosen product sites; page pictures keep the page\'s own words', async () => {
  const { default: worker } = await import('../proxy/worker.js');
  const realFetch = globalThis.fetch, realCaches = globalThis.caches;
  const puts = [];
  globalThis.caches = { default: { match: async () => null, put: async (k, r) => puts.push([k.url, r.headers.get('cache-control')]) } };
  let body;
  globalThis.fetch = async (url, init) => {
    body = JSON.parse(init.body);
    return new Response(JSON.stringify({
      results: [{ url: 'https://www.notion.com/help/autofill', title: 'Notion AI autofill for databases', content: '…',
        raw_content: '# Autofill\nAdd an AI summary property.\n![AI summary filling every row](/images/autofill.png)\nEach row gets its own summary.\n![Notion logo](https://n.com/notion-logo.png)\n![](https://n.com/tiny.png?w=64)' }],
      images: [{ url: 'https://images.ctfassets.net/x/table.png', description: 'A Notion database shows an AI summary column filled for each request.' }],
    }));
  };
  const ask = (qs, origin = 'https://a.github.io') => worker.fetch(new Request(`https://w/web?${qs}`, { headers: { origin } }), { TAVILY_API_KEY: 'tk', ALLOWED_ORIGINS: origin }, { waitUntil() {} });
  try {
    const d = await (await ask('q=notion+ai+autofill&group=products&sites=www.Notion.com')).json();
    assert.deepEqual(body.include_domains, ['notion.com']);
    assert.equal(body.include_raw_content, 'markdown');
    assert.equal(body.max_results, 6, 'one product: its few best pages');
    assert.deepEqual(d.items.map(i => i.src), ['https://www.notion.com/images/autofill.png', 'https://images.ctfassets.net/x/table.png'], 'logo and tiny pictures dropped');
    assert.equal(d.items[0].alt, 'AI summary filling every row');
    assert.equal(d.items[0].heading, 'Autofill');
    assert.match(d.items[0].near, /Each row gets its own summary/);
    assert.equal(d.items[0].title, 'Notion AI autofill for databases');
    assert.deepEqual(d.pages, [{ url: 'https://www.notion.com/help/autofill', title: 'Notion AI autofill for databases', images: 1 }]);
    assert.ok(puts.some(([k, cc]) => k.includes('sites=notion.com') && cc === 'public, max-age=604800'), 'kept a week at the edge');
    assert.equal((await ask('q=x+y&group=products&sites=shutterstock.com')).status, 400, 'stock sites are never searched');
    assert.equal((await ask('q=x+y&group=products')).status, 400);
  } finally { globalThis.fetch = realFetch; globalThis.caches = realCaches; }
});

test('page pictures: relative addresses resolved; vector art, small and non-screen pictures left out', async () => {
  const { pageImages } = await import('../proxy/pages.js');
  const md = '## Generating summaries\nAI generating a summary per row.\n![AI generating a summary](img/rows.webp)\n![](https://a.com/customer-logos.png)\n![Team avatar](https://a.com/x.png)\n![x](https://a.com/chart.svg)\n![y](https://a.com/_next/image?url=%2Fa.png&w=64)\n<img src="/time-tracking.gif" alt="Time tracking board">';
  const got = pageImages(md, 'https://a.com/help/ai/');
  assert.deepEqual(got.map(g => g.src), ['https://a.com/help/ai/img/rows.webp', 'https://a.com/time-tracking.gif']);
  assert.equal(got[0].heading, 'Generating summaries');
  assert.equal(got[1].alt, 'Time tracking board');
  // Addresses and file names as alt text say nothing.
  const alts = pageImages('![https://s.io/x/a.png](https://s.io/x/a.png)\n![Group 2224 (1).png](https://c.io/g.png)\n![Notion spelling and grammar 3.gif](https://c.io/n.gif)', 'https://c.io/');
  assert.deepEqual(alts.map(a => a.alt), ['', '', 'Notion spelling and grammar']);
});

test('images: the largest size each CDN serves', async () => {
  const { sharp } = await import('../lib/live/web.js');
  assert.equal(sharp('https://i.pinimg.com/236x/42/e2/91/42e2.jpg').src, 'https://i.pinimg.com/736x/42/e2/91/42e2.jpg');
  const d = sharp('https://cdn.dribbble.com/userupload/4383044/file/original-2b3f.png?resize=420x&vertical=center');
  assert.equal(d.src, 'https://cdn.dribbble.com/userupload/4383044/file/original-2b3f.png?resize=1024x768&vertical=center');
  assert.equal(d.full, 'https://cdn.dribbble.com/userupload/4383044/file/original-2b3f.png?resize=1600x1200&vertical=center');
  assert.equal(sharp('https://mir-s3-cdn-cf.behance.net/project_modules/disp/ab12.png').src, 'https://mir-s3-cdn-cf.behance.net/project_modules/1400/ab12.png');
  assert.deepEqual(sharp('https://cdn.sanity.io/images/a.png?w=1200'), { src: 'https://cdn.sanity.io/images/a.png?w=1200', full: null });
});

test('rank: a description that only repeats the search\'s words is no evidence', async () => {
  const { unechoed } = await import('../lib/rank.js');
  assert.deepEqual(unechoed(['a', 'clean', 'ai', 'table', 'ui', 'displays', 'a', 'data', 'table'], ['ai table ui']), ['a', 'clean', 'displays', 'a', 'data', 'table']);
  const intent = understand('Ai editing table');
  const shot = (desc, q) => ({ id: desc, title: desc.split('.')[0], desc, described: true, echo: [q], url: 'https://dribbble.com/shots/3', context: 'Dribbble', media: { type: 'image', src: 'https://cdn.dribbble.com/3.png' }, sourceKey: 'platform', native: true });
  // A writing app's plain table, called "an AI editing table" because that was the search.
  assert.equal(rankScore(shot('The Shohos interface displays an AI editing table with columns for Name and Description, listing entries like Marie Curie as scientist.', 'ai editing table'), intent), null);
  assert.equal(rankScore(shot('A clean, modern AI table UI displays a structured data grid with user avatars and status indicators.', 'ai table ui'), intent), null);
  // Shown, not just said: AI at work in the table, beyond the search's words.
  assert.ok(rankScore(shot('An AI editing table where an AI column writes a summary for every row as the user types a prompt.', 'ai editing table'), intent));
  assert.equal(rankScore(shot('The Shohos interface displays an AI editing table with columns for Name and Description.', 'ai editing table'), intent, 'explore'), null, 'not even exploring');
  // Without the echo, the old reading still applies.
  assert.ok(rankScore({ ...shot('The Shohos interface displays an AI editing table with columns for Name and Description.', 'x'), echo: null }, intent));
});

test('shipped products: the pattern\'s own products, on their own pages; pictures their page doesn\'t name wait for vision', async () => {
  const { webSources, shippedFor, productItem } = await import('../lib/live/web.js');
  const intent = understand('Ai editing table');
  const picks = shippedFor(intent);
  assert.deepEqual(picks.map(p => [p.site, p.q, p.ev]), [['notion.com', 'Notion AI autofill', 'ai autofill'], ['airtable.com', 'Airtable AI field', 'ai field'], ['attio.com', 'Attio AI attributes', 'ai attributes']]);
  assert.deepEqual(shippedFor(intent, 3, 2).map(p => p.site), ['clay.com', 'coda.io']);
  assert.equal(shippedFor(understand('ios onboarding flow dark')).length, 0, 'no known products: the flagship sites at large');
  const products = webSources.find(s => s.key === 'products');
  const realFetch = globalThis.fetch, calls = [];
  globalThis.__PH_ENV = { DESIGN_PROXY: 'https://w.dev/' };
  const savedEnv = process.env.DESIGN_PROXY;
  globalThis.fetch = async url => {
    calls.push(String(url));
    const site = new URL(url).searchParams.get('sites');
    return new Response(JSON.stringify({ items: site !== 'airtable.com' ? [] : [
      { src: 'https://cdn.sanity.io/a/agents.png', alt: 'Run on your operational data', heading: 'Get hours back for your team', near: '', desc: '', site, page: 'https://www.airtable.com/platform/ai-agents', title: 'AI agent software | Airtable' },
      { src: 'https://cdn.sanity.io/a/field.png', alt: 'AI field filling every row of a table', heading: 'AI fields', near: 'Generate text with AI in any table', desc: '', site, page: 'https://support.airtable.com/docs/using-airtable-ai-in-fields', title: 'Using Airtable AI in fields' },
    ] }), { status: 200 });
  };
  try {
    process.env.DESIGN_PROXY = 'https://w.dev/';
    const items = await products.search({ intent });
    assert.deepEqual(calls.map(c => new URL(c).searchParams.get('sites')), ['notion.com', 'airtable.com', 'attio.com']);
    assert.ok(calls.every(c => c.includes('group=products')));
    assert.deepEqual(items.map(i => [i.source, i.origin]), [['Airtable', 'Shipped'], ['Airtable', 'Shipped']]);
    const [agents, field] = items.map(i => rankScore(i, intent));
    assert.ok(field && !field.held, 'named by its own page: shown');
    assert.ok(agents && agents.held, 'an AI page\'s picture its words don\'t name: held for the vision check');
    assert.equal(withVision(agents, { ui: 0.95, match: 0.1 }), null, 'does not look like the pattern');
    assert.ok(withVision(agents, { ui: 0.95, match: 0.9 }));
    assert.equal(withVision(field, { ui: 0.66, match: 0.9 }), null, 'a product page\'s title card is not a screen');
    assert.equal(withVision(field, { ui: 0.98, match: -1.4 }), null, 'a blog header on the feature\'s page looks nothing like it');
    assert.ok(withVision(field, { ui: 0.98, match: -0.6 }));
    // Not an AI page at all: out, whatever it looks like.
    assert.equal(rankScore(productItem({ src: 'https://x/y.png', alt: 'Pricing', title: 'Plans and pricing', page: 'https://www.airtable.com/pricing' }, picks[1]), intent), null);
  } finally { globalThis.fetch = realFetch; delete globalThis.__PH_ENV; if (savedEnv == null) delete process.env.DESIGN_PROXY; else process.env.DESIGN_PROXY = savedEnv; }
});

test('engine: a pattern with known products skips the flagship sites at large and saves boards for Search wider', async () => {
  const { webSources } = await import('../lib/live/web.js');
  const { runHunt } = await import('../lib/engine.js');
  const seen = ask => new Promise(res => runHunt(ask, 'strict', webSources.map(s => ({ ...s, enabled: () => true, search: async () => [] })), (ev, d) => { if (ev === 'sources') res(d); }));
  const t = await seen('Ai editing table');
  assert.ok(!t.some(s => s.key === 'flagship'));
  assert.deepEqual(t.filter(s => s.lazy).map(s => s.key).sort(), ['boards', 'galleries', 'kits', 'launch-dive', 'launches', 'motion', 'products-more', 'web']);
  assert.ok(t.some(s => s.key === 'ai-systems' && !s.lazy), 'an AI ask: the AI design systems straight away');
  assert.ok(!t.some(s => s.key === 'systems' || s.key === 'motion-systems'), 'not a component they document, nor movement');
  const o = await seen('ios onboarding flow dark');
  assert.ok(o.some(s => s.key === 'flagship' && !s.lazy) && !o.some(s => s.key.startsWith('products')));
});

test('proxy: launches come from the last month on launch boards; Product Hunt pictures filed under it', async () => {
  const { default: worker } = await import('../proxy/worker.js');
  const realFetch = globalThis.fetch, realCaches = globalThis.caches;
  globalThis.caches = { default: { match: async () => null, put: async () => {} } };
  const bodies = [];
  globalThis.fetch = async (url, init) => {
    const b = JSON.parse(init.body); bodies.push(b);
    if (b.time_range && bodies.length === 1) return new Response('{"detail":"bad"}', { status: 400 });
    return new Response(JSON.stringify({
      results: [{ url: 'https://www.producthunt.com/products/rows', title: 'Rows AI: The AI data analyst in your spreadsheet | Product Hunt', content: 'Rows AI fills columns with AI' }],
      images: [{ url: 'https://ph-files.imgix.net/abc.png?auto=format', description: 'Rows AI fills a spreadsheet column with AI summaries for each row.' }],
    }));
  };
  try {
    const env = { TAVILY_API_KEY: 'tk', ALLOWED_ORIGINS: 'https://a.github.io' };
    const r = await worker.fetch(new Request('https://w/web?q=ai+spreadsheet&group=launches', { headers: { origin: 'https://a.github.io' } }), env, { waitUntil() {} });
    const d = await r.json();
    assert.equal(bodies[0].time_range, 'month', 'the last month first');
    assert.ok(bodies[0].include_domains.includes('producthunt.com') && bodies[0].include_domains.includes('peerlist.io'));
    assert.equal(bodies[1].time_range, undefined, 'refused: the same search, any date');
    assert.equal(d.items.length, 1);
    assert.equal(d.items[0].site, 'producthunt.com');
    assert.equal(d.items[0].page, 'https://www.producthunt.com/products/rows');
    assert.ok(!('raw_content' in bodies[0]) && !bodies[0].include_raw_content, 'launch boards: search results only');
    // Kits keep previews served from their CDNs.
    bodies.length = 0; bodies.push({});
    globalThis.fetch = async (url, init) => { bodies.push(JSON.parse(init.body)); return new Response(JSON.stringify({
      results: [{ url: 'https://21st.dev/community/components/x/ai-prompt-box', title: 'AI Prompt Box | 21st.dev', content: 'An AI prompt box with file upload' }],
      images: [{ url: 'https://cdn.21st.dev/x/preview.png', description: 'An AI prompt box with file upload and model picker.' }, { url: 'https://xyz.supabase.co/storage/ai-prompt-box.png', description: 'AI prompt box with upload' }],
    })); };
    const k = await (await worker.fetch(new Request('https://w/web?q=ai+prompt+component&group=kits', { headers: { origin: 'https://a.github.io' } }), env, { waitUntil() {} })).json();
    assert.ok(bodies[1].include_domains.includes('21st.dev') && !bodies[1].time_range);
    assert.deepEqual(k.items.map(i => i.site), ['21st.dev', '21st.dev']);
  } finally { globalThis.fetch = realFetch; globalThis.caches = realCaches; }
});

test('design systems: the makers\' own guidance, the AI pattern libraries for AI asks, motion guidance for movement', async () => {
  const { default: worker } = await import('../proxy/worker.js');
  const { webSources, queries, isAiAsk, wantsSystems } = await import('../lib/live/web.js');
  const { productsFor } = await import('../lib/intent.js');
  const realFetch = globalThis.fetch, realCaches = globalThis.caches, bodies = [];
  globalThis.caches = { default: { match: async () => null, put: async () => {} } };
  globalThis.fetch = async (url, init) => { bodies.push(JSON.parse(init.body)); return new Response(JSON.stringify({
    results: [{ url: 'https://cloudscape.design/patterns/genai/generative-AI-chat/', title: 'Generative AI chat - Cloudscape Design System', content: 'Generative AI chat pattern' }],
    images: [{ url: 'https://cloudscape.design/__images/genai-chat.png', description: 'A generative AI chat with a prompt input and streamed answer.' },
      { url: 'https://images.ctfassets.net/x/rovo-chat.png', description: 'Generative AI chat panel with a prompt input' }],
  })); };
  try {
    const env = { TAVILY_API_KEY: 'tk', ALLOWED_ORIGINS: 'https://a.github.io' };
    const ask = g => worker.fetch(new Request(`https://w/web?q=ai+chat&group=${g}`, { headers: { origin: 'https://a.github.io' } }), env, { waitUntil() {} });
    const d = await (await ask('ai-systems')).json();
    for (const site of ['cloudscape.design', 'carbondesignsystem.com', 'atlassian.design', 'design.gitlab.com', 'microsoft.com', 'lightningdesignsystem.com', 'palantir.com', 'pair.withgoogle.com', 'shapeof.ai'])
      assert.ok(bodies[0].include_domains.includes(site), site);
    assert.deepEqual(d.items.map(i => i.site), ['cloudscape.design', 'cloudscape.design'], 'a CDN picture belongs to the page it is on');
    // A host is its own site before it is a brand's: Microsoft Learn's and the Tech Community's pictures aren't Microsoft Design's.
    globalThis.fetch = async (url, init) => { bodies.push(JSON.parse(init.body)); return new Response(JSON.stringify({ results: [], images: [
      { url: 'https://learn.microsoft.com/media/agent-chat.png', description: 'An agent chat pane' }, { url: 'https://techcommunity.microsoft.com/i/chat.png', description: 'A chat pane' }] })); };
    const ms = await (await ask('ai-systems')).json();
    bodies.splice(1);
    assert.deepEqual(ms.items.map(i => i.site), ['learn.microsoft.com', 'microsoft.com']);
    await ask('systems');
    for (const site of ['m3.material.io', 'fluent2.microsoft.design', 'blueprintjs.com', 'nasa.github.io', 'component.gallery', 'polaris.shopify.com']) assert.ok(bodies[1].include_domains.includes(site), site);
    await ask('motion-systems');
    assert.ok(bodies[2].include_domains.includes('m3.material.io') && bodies[2].include_domains.includes('carbondesignsystem.com'));
    assert.equal((await ask('toString')).status, 400, 'only the named groups');
  } finally { globalThis.fetch = realFetch; globalThis.caches = realCaches; }
  // Which run straight away: the AI libraries for every AI ask (and never for others); the systems for components they document.
  const src = k => webSources.find(s => s.key === k), plan = q => ({ intent: understand(q) });
  assert.ok(isAiAsk(understand('agentic ai approval flow')) && src('ai-systems').applies(plan('agentic ai approval flow')) && !src('ai-systems').lazy(plan('ai chat interface')));
  assert.equal(src('ai-systems').applies(plan('fintech onboarding')), false);
  assert.ok(wantsSystems(understand('data table bulk actions')) && src('systems').applies(plan('date picker')) && !src('systems').lazy(plan('date picker')));
  assert.ok(src('systems').applies(plan('enterprise dashboard')));
  assert.equal(src('systems').applies(plan('fintech onboarding')), false, 'every hunt runs every group: only where it answers');
  assert.ok(src('motion-systems').applies(plan('toggle animation')) && !src('motion-systems').applies(plan('data table')));
  assert.equal(queries(understand('modal dialog'), { key: 'motion-systems' })[0].split(' ').pop(), 'motion');
  // Palantir, NASA and Claude are the shipped references for their patterns.
  const sites = q => productsFor(understand(q)).map(p => p.site);
  assert.ok(sites('dashboard').includes('palantir.com') && sites('dashboard').includes('nasa.github.io'));
  assert.ok(sites('ai agent').includes('palantir.com') && sites('generative ui').includes('claude.com'));
});

test('proxy: official demo videos through YouTube, kept a week; no key, no videos', async () => {
  const { default: worker } = await import('../proxy/worker.js');
  const realFetch = globalThis.fetch, realCaches = globalThis.caches;
  const puts = [], urls = [];
  globalThis.caches = { default: { match: async () => null, put: async (k, r) => puts.push([k.url, r.headers.get('cache-control')]) } };
  globalThis.fetch = async url => {
    urls.push(String(url));
    if (String(url).includes('/search?')) return new Response(JSON.stringify({ items: [
      { id: { videoId: 'aaaaaaaaaaa' }, snippet: { title: 'Notion AI Autofill &amp; summaries', description: 'Fill every row', channelTitle: 'Notion', publishedAt: '2025-01-02T00:00:00Z', thumbnails: { high: { url: 'https://i.ytimg.com/vi/aaaaaaaaaaa/hqdefault.jpg' } } } },
    ] }));
    return new Response(JSON.stringify({ items: [{ id: 'aaaaaaaaaaa', statistics: { viewCount: '120000' }, contentDetails: { duration: 'PT1M12S' } }] }));
  };
  const ask = (qs, env) => worker.fetch(new Request(`https://w/videos?${qs}`, { headers: { origin: 'https://a.github.io' } }), { ALLOWED_ORIGINS: 'https://a.github.io', ...env }, { waitUntil() {} });
  try {
    assert.equal((await ask('q=notion+ai+autofill', { TAVILY_API_KEY: 'tk' })).status, 503);
    const d = await (await ask('q=Notion+AI+autofill', { YOUTUBE_API_KEY: 'yk' })).json();
    assert.deepEqual(d.items[0], { id: 'aaaaaaaaaaa', title: 'Notion AI Autofill & summaries', desc: 'Fill every row', channel: 'Notion', published: '2025-01-02T00:00:00Z', poster: 'https://i.ytimg.com/vi/aaaaaaaaaaa/hqdefault.jpg', duration: 72, views: 120000 });
    assert.ok(urls[0].includes('videoEmbeddable=true') && urls[0].includes('q=notion%20ai%20autofill') && urls[0].includes('key=yk'));
    assert.ok(puts.some(([k, cc]) => k.includes('/videos?q=notion') && cc === 'public, max-age=604800'));
  } finally { globalThis.fetch = realFetch; globalThis.caches = realCaches; }
});

test('product pages: recordings of the feature come as videos', async () => {
  const { pageImages } = await import('../proxy/pages.js');
  const md = '# Autofill\nFill every row with AI.\n<video autoplay muted src="https://cdn.n.com/autofill.mp4"></video>\n[Watch the demo](https://cdn.n.com/demo.webm)\n![AI summary](/a.png)';
  const out = pageImages(md, 'https://www.notion.com/help/autofill');
  assert.deepEqual(out.map(o => [o.src, !!o.video]), [['https://cdn.n.com/autofill.mp4', true], ['https://cdn.n.com/demo.webm', true], ['https://www.notion.com/a.png', false]]);
  assert.equal(out[1].alt, 'Watch the demo');
  const { productItem, shippedFor } = await import('../lib/live/web.js');
  const it = productItem({ ...out[0], page: 'https://www.notion.com/help/autofill', title: 'Autofill' }, shippedFor(understand('ai table'))[0]);
  assert.equal(it.media.type, 'video');
});

test('intent: asks for what is new run the launch boards; freshness is never a required word', async () => {
  const fresh = q => understand(q).fresh;
  assert.ok(fresh('new ai spreadsheet launches 2026') && fresh('latest command palette designs') && fresh('ai table launched this week') && fresh('new ai tools'));
  assert.ok(!fresh('new user onboarding') && !fresh('command palette') && !fresh('week view calendar'));
  assert.deepEqual(understand('new ai spreadsheet launches 2026').must, []);
  assert.deepEqual(understand('ai table launched this week').must, []);
  const { wantsKits, wantsMotion } = await import('../lib/live/web.js');
  assert.ok(wantsKits(understand('toggle switch')) && wantsKits(understand('ai prompt input')) && !wantsKits(understand('fintech onboarding')));
  assert.ok(wantsMotion(understand('pull to refresh animation')) && wantsMotion(understand('onboarding gif')) && !wantsMotion(understand('command palette')));
});

test('launches: the product a launch page is about, then that product up close', async () => {
  const { launchName, webSources } = await import('../lib/live/web.js');
  assert.equal(launchName('Rows AI: The AI data analyst in your spreadsheet | Product Hunt'), 'Rows AI');
  assert.equal(launchName('Tabular – AI tables that fill themselves | Peerlist Launchpad'), 'Tabular');
  assert.equal(launchName('Best AI Spreadsheets in 2026 | Product Hunt', 'https://www.producthunt.com/categories/spreadsheets'), null);
  assert.equal(launchName('', 'https://www.producthunt.com/products/sheet-genius'), 'Sheet Genius');
  assert.equal(launchName('Gridly AI - AI tool for spreadsheets - There\'s An AI For That'), 'Gridly AI');
  const dive = webSources.find(s => s.key === 'launch-dive');
  const realFetch = globalThis.fetch, calls = [];
  const saved = process.env.DESIGN_PROXY;
  globalThis.fetch = async url => {
    const u = new URL(url); calls.push([u.searchParams.get('group'), u.searchParams.get('q')]);
    if (u.searchParams.get('group') === 'launches') return new Response(JSON.stringify({ items: [
      { src: 'https://ph-files.imgix.net/1.png', desc: 'Rows AI spreadsheet with an AI column that fills every row with summaries.', site: 'producthunt.com', page: 'https://www.producthunt.com/products/rows', title: 'Rows AI: The AI data analyst in your spreadsheet | Product Hunt' },
      { src: 'https://ph-files.imgix.net/2.png', desc: 'Rows AI table where an AI column categorizes each row of a spreadsheet.', site: 'producthunt.com', page: 'https://www.producthunt.com/products/rows', title: 'Rows AI: The AI data analyst in your spreadsheet | Product Hunt' },
      { src: 'https://ph-files.imgix.net/3.png', desc: 'A landing page hero with a gradient.', site: 'producthunt.com', page: 'https://www.producthunt.com/products/glow', title: 'Glow - Landing pages | Product Hunt' },
    ] }));
    return new Response(JSON.stringify({ items: [{ src: 'https://rows.com/img/ai-column.png', desc: 'An AI column in Rows fills each spreadsheet row with a category.', site: 'rows.com', page: 'https://rows.com/ai', title: 'Rows AI' }] }));
  };
  try {
    process.env.DESIGN_PROXY = 'https://w.dev';
    const plan = { intent: understand('ai spreadsheet'), strictness: 'strict' };
    const items = await dive.search(plan);
    assert.deepEqual(calls.map(c => c[0]), ['launches', 'web'], 'one product fits the ask: one search up close');
    assert.match(calls[1][1], /^rows ai /i);
    assert.deepEqual(items.map(i => [i.source, i.origin, i.launch]), [['Rows AI', 'Launch', 'Rows AI']]);
    // Launch pages the search found count too, after the products with on-brief pictures.
    calls.length = 0;
    const real2 = globalThis.fetch;
    globalThis.fetch = async url => (new URL(url).searchParams.get('group') === 'launches'
      ? new Response(JSON.stringify({ items: [], pages: [{ url: 'https://theresanaiforthat.com/ai/sheetgo/', title: 'Sheetgo v1 - AI Tool For Spreadsheets - There\'s An AI For That' }, { url: 'https://www.producthunt.com/categories/spreadsheets', title: 'Best Spreadsheets in 2026 | Product Hunt' }] }))
      : real2(url));
    await dive.search({ intent: understand('ai column'), strictness: 'strict' });
    assert.deepEqual(calls.map(c => c[1]), ['Sheetgo ai column'], 'a list page names no product');
    globalThis.fetch = real2;
  } finally { globalThis.fetch = realFetch; if (saved == null) delete process.env.DESIGN_PROXY; else process.env.DESIGN_PROXY = saved; }
});

test('demo videos: the product\'s own channel is a shipped demo; others are videos with the usual checks', async () => {
  const { videoItem, ownChannel, demoPicks } = await import('../lib/live/web.js');
  const intent = understand('Ai editing table');
  const [pick] = demoPicks(intent);
  assert.equal(pick.q, 'Notion AI autofill');
  assert.ok(ownChannel('Notion', 'Notion', 'notion.com') && ownChannel('Linear HQ', 'Linear', 'linear.app') && ownChannel('OpenAI', 'ChatGPT', 'openai.com'));
  assert.ok(!ownChannel('Thomas Frank', 'Notion', 'notion.com') && !ownChannel('Notion Mastery', 'Notion', 'notion.com'));
  const v = { id: 'aaaaaaaaaaa', title: 'Introducing AI Autofill', desc: 'Fill every row of a database', channel: 'Notion', published: '2025-01-02T00:00:00Z', poster: 'https://i.ytimg.com/vi/aaaaaaaaaaa/hqdefault.jpg', duration: 72, views: 120000 };
  const it = videoItem(v, pick);
  assert.deepEqual([it.origin, it.sourceKey, it.media.type, it.official], ['Shipped', 'demo', 'embed', true]);
  const sc = rankScore(it, intent);
  assert.ok(sc, 'the feature as the product names it names the pattern');
  assert.ok(withVision(sc, { ui: 0.2, match: 0.1 }), 'an official demo keeps its place whatever its thumbnail shows');
  const other = rankScore(videoItem({ ...v, id: 'bbbbbbbbbbb', title: 'Notion AI Autofill tutorial for beginners', channel: 'Some Creator' }, pick), intent);
  assert.equal(other, null, 'tutorials stay out in strict');
  assert.equal(videoItem({ ...v, duration: 3600 }, pick), null, 'hour-long talks are not references');
});

test('proxy: the ask read by Workers AI, held to its shape and kept 30 days', async () => {
  const { default: worker } = await import('../proxy/worker.js');
  const { tidyBrief, readBrief } = await import('../proxy/brief.js');
  const realCaches = globalThis.caches;
  const puts = [];
  globalThis.caches = { default: { match: async () => null, put: async (k, r) => puts.push([k.url, r.headers.get('cache-control')]) } };
  const runs = [];
  const answer = '{"pattern":"AI video editor","also":["AI video editing"],"show":"A timeline of clips.","evidence":["timeline","clips","two words"],"parser_ok":false,"style":[],"surface":"app","motion":false,"component":false,'
    + '"products":[{"brand":"Descript","site":"https://www.descript.com/","feature":"AI video editing"},{"brand":"Stock","site":"shutterstock.com","feature":"x"},{"brand":"Bad","site":"not a domain","feature":"x"}],"search":"ai video editor ui"}';
  const AI = { run: async (model, input) => { runs.push([model, input]); return { response: `Here it is:\n${answer}` }; } };
  const waits = [];
  const ask = (qs, env) => worker.fetch(new Request(`https://w/brief?${qs}`, { headers: { origin: 'https://a.github.io' } }), { ALLOWED_ORIGINS: 'https://a.github.io', ...env }, { waitUntil: p => waits.push(p) });
  try {
    assert.equal((await ask('q=ai+video+editor', {})).status, 503, 'no Workers AI binding');
    const d = await (await ask('q=Latest+AI+video+editor&read=Code+editor+IDE', { AI })).json();
    await Promise.all(waits);
    assert.equal(d.brief.pattern, 'AI video editor');
    assert.deepEqual(d.brief.products, [{ brand: 'Descript', site: 'descript.com', feature: 'AI video editing' }], 'stock sites and non-domains dropped; addresses cut to the domain');
    assert.deepEqual(d.brief.evidence, ['timeline', 'clips']);
    assert.equal(d.brief.parser_ok, false);
    assert.match(runs[0][1].messages[1].content, /Search: "latest ai video editor"\nParser read: "Code editor IDE"/);
    assert.ok(puts.some(([k, cc]) => k.includes('/brief?q=latest%20ai%20video%20editor') && cc === 'public, max-age=2592000'));
    // A model that fails: the next one is tried.
    runs.length = 0;
    const flaky = { run: async m => { runs.push(m); if (runs.length === 1) throw new Error('model retired'); return { response: JSON.parse(answer) }; } };
    assert.equal((await (await ask('q=ai+video+editors', { AI: flaky })).json()).model, '@cf/meta/llama-3.1-8b-instruct-fast');
    assert.equal(tidyBrief({ pattern: '' }), null);
    assert.equal(readBrief({ response: 'no json here' }), null);
  } finally { globalThis.caches = realCaches; }
});

test('intent: the model\'s read replaces a wrong or missing parser read; style references are never required', async () => {
  const { withBrief, bareQuery } = await import('../lib/intent.js');
  const { shippedFor, isWebAsk } = await import('../lib/live/web.js');
  const b = { pattern: 'AI video editor', also: ['AI video editing', 'text-based video editing'], show: 'A video editing app with a timeline of clips and a preview player.', evidence: ['timeline', 'clips', 'preview', 'tracks', 'captions'], parser_ok: false, style: [], surface: 'app', motion: false, component: false,
    products: [{ brand: 'Descript', site: 'descript.com', feature: 'AI video editing' }, { brand: 'Runway', site: 'runwayml.com', feature: 'video editor' }], search: 'ai video editor ui' };
  const alone = understand('latest ai video editor launches');
  assert.deepEqual([alone.slots.map(s => s.ids), alone.domain], [[['video-editor']], 0], 'the parser reads it alone now: a video editor, in AI products');
  const parser = understand('latest ai video text based editor launches');
  assert.deepEqual(parser.slots.map(s => s.ids), [['ai-video-gen']], 'the parser alone reads video generation');
  const it = withBrief(parser, b);
  assert.deepEqual(it.slots.map(s => [s.ids, s.synthetic]), [[[], true]]);
  assert.ok(it.fresh && it.reread);
  assert.deepEqual(it.media, [], '"video editor" names the pattern, it is not a request for videos');
  assert.equal(bareQuery(it), 'ai video editor');
  assert.deepEqual(shippedFor(it).map(p => [p.site, p.q]), [['descript.com', 'Descript AI video editing'], ['runwayml.com', 'Runway video editor']]);
  const P = publicIntent(it);
  assert.ok(P.reread && P.looking.startsWith('A video editing app'));
  assert.deepEqual(P.products, ['Descript', 'Runway']);
  // Echo: a description written for "ai video editor" must show the editor in its own words.
  const shot = desc => ({ id: desc, title: desc, desc, described: true, echo: ['ai video editor ui'], url: 'https://dribbble.com/shots/9', media: { type: 'image', src: 'https://cdn.dribbble.com/9.png' }, sourceKey: 'platform', native: true });
  assert.equal(rankScore(shot('An AI video editor UI shows a dashboard with charts and a sidebar.'), it), null);
  assert.ok(rankScore(shot('An AI video editor interface with a timeline of clips, audio tracks, a preview window and an AI assistant panel.'), it));
  assert.equal(rankScore(shot('An AI video editor interface with a timeline of clips and a preview window.'), it), null, 'AI said only in the search\'s own words');
  // A PR's title names the pattern itself: no evidence words needed.
  assert.ok(rankScore({ id: 'p', title: 'Add AI video editing to the clip view', url: 'https://github.com/a/b/pull/2', context: 'a/b', media: { type: 'video', src: 'https://user-images.githubusercontent.com/2.mp4' }, sourceKey: 'github-pr' }, it));
  // The model says the parser is wrong but accounts for no more of the ask: the parser's read (and its products) stays.
  const keep = withBrief(understand('Ai editing table'), { ...b, pattern: 'ai editing table', also: ['smart table editing'], show: 'A table with AI editing suggestions.', parser_ok: false, products: [{ brand: 'Google', site: 'google.com', feature: 'Smart Canvas' }] });
  assert.deepEqual(keep.slots[0].ids, ['ai-table']);
  assert.ok(!keep.reread);
  assert.equal(shippedFor(keep)[0].site, 'notion.com');
  // It accounts for more ("card", "freeze" and "toggle", not a product card and a toggle): its read wins.
  const card = withBrief(understand('mobile banking card freeze toggle'), { ...b, pattern: 'card freeze toggle', also: ['card lock switch'], show: 'A toggle on a mobile banking app\'s card screen that freezes the card.', parser_ok: false });
  assert.ok(card.reread);
  assert.deepEqual(card.must, []);
  assert.deepEqual(card.mods, ['mobile'], 'what the parser read as style or platform stays');
  // The model calls the parser's read right, but its one pattern holds two of the parser's: the parser split it.
  const split = withBrief(understand('mobile banking card freeze toggle'), { ...b, pattern: 'card freeze toggle', also: ['freeze card', 'lock card'], show: 'A toggle on a card\'s details page that freezes the card.', parser_ok: true });
  assert.ok(split.reread && split.slots.length === 1 && split.slots[0].synthetic);
  // The parser was right: its pattern stays, the model's multi-word names widen it.
  const ok = withBrief(understand('command palette'), { ...b, pattern: 'command palette', also: ['action search bar', 'omnibox'], parser_ok: true, products: [] });
  assert.deepEqual(ok.slots[0].ids, ['command-palette']);
  assert.ok(ok.slots[0].terms.includes('action search bar') && !ok.slots[0].terms.includes('omnibox'), 'single words are too loose');
  assert.equal(shippedFor(ok)[0].site, 'linear.app', 'the taxonomy\'s own products first');
  // "linear style changelog": Linear is a look to follow, not a required word.
  const cl = withBrief(understand('linear style changelog'), { ...b, pattern: 'changelog page', also: ['release notes page'], evidence: ['release', 'version', 'updates', 'date'], style: ['Linear'], surface: 'web', products: [{ brand: 'Linear', site: 'linear.app', feature: 'changelog' }] });
  assert.deepEqual(cl.must, []);
  assert.ok(isWebAsk(cl));
  assert.match(publicIntent(cl).looking, /in the style of Linear/);
});

test('engine: one picture in other sizes is one picture; files named by their query are each their own', async () => {
  const { mediaKey } = await import('../lib/engine.js');
  const k = src => mediaKey({ type: 'image', src });
  assert.equal(k('https://cdn.dribbble.com/userupload/1/file/a.png?resize=1024x768&vertical=center'), k('https://cdn.dribbble.com/userupload/1/file/a.png?resize=1600x1200'));
  assert.equal(k('https://images.ctfassets.net/x/y.jpg?w=800&q=80&fm=webp'), k('https://www.images.ctfassets.net/x/y.jpg'));
  assert.notEqual(k('https://bytescale.mobbin.com/F/image/mobbin.com/prod/file.webp?enc=1.AbC'), k('https://bytescale.mobbin.com/F/image/mobbin.com/prod/file.webp?enc=1.XyZ'), 'Mobbin screens differ only in their query');
  assert.equal(k('https://site.com/_next/image?url=%2Fa.png&w=1080&q=75'), k('https://site.com/_next/image?url=%2Fa.png&w=640&q=75'));
});

test('rank: a pattern only the model named is shown in other words, never only in the search\'s', async () => {
  const { withBrief } = await import('../lib/intent.js');
  const it = withBrief(understand('mobile banking card freeze toggle'), {
    pattern: 'card freeze toggle', also: ['card freeze', 'freeze card', 'lock card', 'card toggle'], where: 'account card details',
    show: 'A toggle that freezes or locks a bank card.', evidence: ['security', 'protection', 'transactions', 'block', 'switch'],
    parser_ok: false, style: [], surface: 'app', motion: false, component: true, documented: true, products: [], search: 'card freeze toggle',
  });
  assert.deepEqual([...it.slots[0].near], ['banking', 'bank', 'account'], 'the ask\'s other words and the screen\'s, less the platform');
  // Searched by the screen it lives on: the description names it in words the search didn't use.
  const lib = (desc, q) => ({ id: desc, title: desc, desc, described: true, echo: [q], url: `https://mobbin.com/${desc.length}`, media: { type: 'image', src: `https://x/${desc.length}.png` }, sourceKey: 'library', native: true });
  assert.ok(rankScore(lib('A Monzo mobile app screen displays a red debit card, with options to reveal the PIN or freeze the card.', 'account card details mobile app'), it));
  assert.ok(rankScore(lib('The mobile app screen displays a virtual UBank Visa debit card with options to spend, lock, and manage card details.', 'account card details mobile app'), it));
  assert.equal(rankScore(lib('The Tidal music streaming app displays the card details page for Sam Lee.', 'account card details mobile app'), it), null);
  // Searched by its own name: saying the name back proves nothing (a theme toggle described as one).
  assert.equal(rankScore(lib('A card freeze toggle component displays three icons, a card, a sun and a crescent moon.', 'card freeze toggle component'), it), null);
  // Titles: the ask's own words name it, in any order with only filler between; the model's own name
  // ("lock card") or loose words need the ask's context beside them.
  const pr = (title, context = 'a/app', desc = '') => ({ id: title, title, desc, context, url: `https://github.com/${context}/pull/${title.length}`, media: { type: 'image', src: `https://user-images.githubusercontent.com/${title.length}.png` }, sourceKey: 'github-pr' });
  assert.ok(rankScore(pr('Implement freeze card option'), it));
  assert.ok(rankScore(pr('[Wallet]: Built out Freeze Unfreeze Card Popup'), it));
  assert.ok(rankScore(pr('Freeze / unfreeze the card with an ice animation', 'someone/banking-mobile'), it));
  assert.equal(rankScore(pr('Add flagged boosters, freezes, and card frames'), it), null);
  assert.equal(rankScore(pr('feat(live-activity): name the host on a system material lock card'), it), null);
  assert.equal(rankScore(pr('fix(lock): hold the face card still and fade it in and out', 'a/app', 'The face card dropped when blocked.'), it), null);
  assert.ok(rankScore(pr('Lock card from the account screen', 'a/app', 'Users can lock a card.'), it), 'the screen\'s word beside it');
  // A product's own page, searched by its feature's name: a label the description quotes was read off the
  // picture ("Card locked"), and a phone in hand showing the app is a product shot, not a scene.
  const { productItem } = await import('../lib/live/web.js');
  const pick = { site: 'n26.com', brand: 'N26', feature: 'Card Lock', q: 'N26 Card Lock', ev: 'card lock' };
  const shot = (desc, page = 'https://n26.com/en-eu/card-lock') => productItem({ src: `https://n26.com/${desc.length}.png`, desc, page, title: 'Card lock' }, pick);
  assert.ok(rankScore(shot('A person holds a smartphone displaying the N26 app with a “Card locked” toggle switched on, indicating the card is secured.'), it));
  assert.equal(rankScore(shot('A person holds a smartphone displaying the N26 app, showing the card lock feature.'), it), null, 'the search\'s words said back');
  // (Its pages under /learn/ or /guides/ are still its own work, not a tutorial listing.)
  assert.ok(rankScore(productItem({ src: 'https://monzo.com/d.png', desc: 'The Monzo app\'s "Drunk mode" lets users set a spending limit to automatically freeze their card.', page: 'https://monzo.com/learn/money-safety/shop-safely', title: 'Shop safely' }, { ...pick, site: 'monzo.com', brand: 'Monzo', q: 'Monzo Card Lock' }), it));
});

test('read: craft words never name the pattern; one request per ask, however often it is read', async () => {
  const { withBrief } = await import('../lib/intent.js');
  const it = withBrief(understand('settings page for a dev tool that feels premium'), { pattern: 'premium settings page', also: ['premium settings', 'dev tool settings'], parser_ok: false, evidence: [], products: [] });
  assert.ok(it.slots[0].terms.includes('settings page') && !it.slots[0].terms.some(t => t.includes('premium')));
  const { readBrief } = await import('../lib/live/brief.js');
  const real = globalThis.fetch, prev = process.env.DESIGN_PROXY;
  let calls = 0;
  globalThis.fetch = async () => { calls++; await new Promise(r => setTimeout(r, 20)); return new Response(JSON.stringify({ brief: { pattern: 'link preview' } }), { headers: { 'content-type': 'application/json' } }); };
  process.env.DESIGN_PROXY = 'https://proxy.test';
  try {
    const i = understand('what linear shows when you paste a link');
    const [a, b] = await Promise.all([readBrief('what linear shows when you paste a link', i), readBrief('What linear shows when you paste a link ', i)]);
    assert.equal(a.pattern, 'link preview'); assert.equal(b.pattern, 'link preview');
    assert.equal(calls, 1, 'the read started while typing is the one the search waits for');
  } finally { globalThis.fetch = real; if (prev == null) delete process.env.DESIGN_PROXY; else process.env.DESIGN_PROXY = prev; }
});

test('engine: waits for the model\'s read (briefly) and hunts with it', async () => {
  const { runHunt } = await import('../lib/engine.js');
  const events = [], searched = [];
  const src = { key: 's', name: 'S', enabled: () => true, search: async plan => { searched.push(plan.intent.slots[0]?.said); return []; } };
  const b = { pattern: 'AI video editor', also: [], show: '', evidence: [], parser_ok: false, style: [], surface: 'app', products: [], search: '' };
  await runHunt('latest video cutter with ai', 'strict', [src], (ev, d) => events.push([ev, d]), { brief: async () => b });
  assert.deepEqual(events.slice(0, 2).map(e => e[0]), ['reading', 'plan']);
  assert.equal(events[1][1].slots[0].names[0], 'AI video editor');
  assert.deepEqual(searched, ['ai video editor']);
  // No answer in time: the parser's read.
  searched.length = 0;
  await runHunt('latest video cutter with ai', 'strict', [src], () => {}, { brief: () => new Promise(() => {}), briefTimeout: 50 });
  assert.notEqual(searched[0], 'ai video editor');
});

test('feed: design work leads, engineering after it, mixed by source', () => {
  const it = (id, sourceKey, source, score, extra = {}) => ({ id, sourceKey, source, score, url: `https://x/${id}`, media: { type: 'image' }, ...extra });
  assert.equal(tierOf({ sourceKey: 'library' }), 'design');
  assert.equal(tierOf({ sourceKey: 'github-pr' }), 'build');
  assert.equal(tierOf({ sourceKey: 'web' }), 'build');
  assert.equal(tierOf({ sourceKey: 'web', url: 'https://dribbble.com/shots/1-card' }), 'design');
  assert.equal(tierOf({ sourceKey: 'web', url: 'https://notdribbble.com/x' }), 'build');
  assert.equal(tierOf({ sourceKey: 'youtube', official: true }), 'design');
  assert.ok(craftRepo({ context: 'zed-industries/zed' }) && !craftRepo({ context: 'someone/todo-app' }));
  // A high-scoring PR still sits after every design result.
  const list = [it('pr', 'github-pr', 'GitHub PR', 95, { context: 'someone/app' }), it('d1', 'platform', 'Dribbble', 60), it('w', 'web', 'Open web', 90)];
  const { design, build } = arrange(list);
  assert.deepEqual(design.map(x => x.id), ['d1']);
  assert.deepEqual(build.map(x => x.id), ['pr', 'w']);
  // Design-led teams' PRs first in the engineering section.
  const b2 = arrange([it('a', 'github-pr', 'GitHub PR', 70, { context: 'someone/app' }), it('z', 'github-pr', 'GitHub PR', 66, { context: 'zed-industries/zed' })]).build;
  assert.equal(b2[0].id, 'z');
  // Six Mobbin screens a point apart don't bury a Dribbble shot five points down.
  const runs = [...[90, 89, 88, 87, 86, 85].map((s, k) => it(`m${k}`, 'library', 'Mobbin', s)), it('dr', 'platform', 'Dribbble', 84)];
  const order = mix(runs).map(x => x.id);
  assert.ok(order.indexOf('dr') <= 2, order.join(' '));
  assert.equal(order[0], 'm0');
  // Other orders (newest, popular) are kept within each part.
  assert.deepEqual(arrange(list, { ranked: false }).build.map(x => x.id), ['pr', 'w']);
});

test('feed: thumbnails and page strips sink, videos are not judged by their poster', () => {
  assert.equal(quality({ media: { type: 'image' }, px: { w: 1600, h: 1200 } }), 0);
  assert.equal(quality({ media: { type: 'image' }, px: { w: 320, h: 240 } }), -12);
  assert.equal(quality({ media: { type: 'image' }, px: { w: 640, h: 480 } }), -5);
  assert.equal(quality({ media: { type: 'image' }, px: { w: 1200, h: 5000 } }), -6);
  assert.equal(quality({ media: { type: 'gif' }, px: { w: 400, h: 300 } }), 0);
  assert.equal(quality({ media: { type: 'embed' }, px: { w: 120, h: 90 } }), 0);
  assert.equal(quality({ media: { type: 'image' } }), 0);
  assert.equal(quality({ media: { type: 'image' }, pageShot: true, px: { w: 1600, h: 1000 } }), -10);
  const big = { id: 'big', sourceKey: 'platform', source: 'Dribbble', score: 70, media: { type: 'image' }, px: { w: 1600, h: 1200 } };
  const tiny = { id: 'tiny', sourceKey: 'board', source: 'Pinterest', score: 76, media: { type: 'image' }, px: { w: 236, h: 300 } };
  assert.equal(arrange([tiny, big]).design[0].id, 'big');
});

test('captions: a portrait, an icon or an abstract render is not interface work, unless the ask is for one', async () => {
  const { offScreen, shapeOf, score } = await import('../lib/rank.js');
  assert.ok(offScreen('A smiling woman with curly hair looks at the camera.'));
  assert.ok(offScreen('Portrait of a young man in a studio, cinematic lighting.'));
  assert.ok(offScreen('The image shows a minimalist logo for an AI startup.'));
  assert.ok(offScreen('An app icon for an AI assistant with a gradient.'), '"app icon" is an icon, not an app');
  assert.ok(offScreen('A glowing purple orb on a black background.'));
  // A screen or a device in sight: interface work, whoever is in the picture.
  assert.equal(offScreen('A woman using a chat app on her phone.'), false);
  assert.equal(offScreen('A chat interface where the assistant replies to a question.'), false);
  assert.equal(offScreen('A dashboard with charts and a sidebar. A man smiles in the hero photo.'), false, 'only the first sentence says what the picture is');
  // Some asks are for the small thing itself, or for the glow.
  const toggle = shapeOf(understand('animated toggle switch')), orb = shapeOf(understand('ai voice orb')), chat = shapeOf(understand('ai chat interface'));
  assert.deepEqual([toggle.small, chat.small, chat.orby, orb.orby], [true, false, false, true]);
  assert.equal(offScreen('A 3D icon of a toggle switch.', toggle), false);
  assert.equal(offScreen('A glowing purple orb on a black background.', orb), false);
  assert.ok(offScreen('A smiling woman with curly hair looks at the camera.', { small: true, orby: true }), 'a portrait never is');
  assert.equal(shapeOf(understand('ai interfaces')).small, false, 'a family ask is about its screens');
  // In the ranking: a portrait captioned with the ask's words is out.
  const intent = understand('ai chat interface');
  const shot = desc => ({ id: desc, title: 'Chatbot concept', desc, described: true, echo: ['ai chat interface'], url: 'https://dribbble.com/shots/9', context: 'Dribbble', media: { type: 'image', src: 'https://cdn.dribbble.com/9.png' }, sourceKey: 'platform', native: true });
  assert.equal(rankScore(shot('A smiling young woman with headphones, for a chatbot assistant brand.'), intent, 'explore'), null);
});

test('vision: which "not an interface" prompts count, per source and ask', async () => {
  const { counts } = await import('../lib/rank.js');
  const TAX = (await import('../lib/taxonomy.js')).default;
  const chat = understand('ai chat interface'), toggle = understand('animated toggle switch'), orb = understand('ai voice orb'), code = understand('code editor diff view');
  for (const p of ['a logo', "a portrait photo of a person's face", 'an AI-generated portrait', 'an app icon', 'a glowing orb', 'a character illustration'])
    assert.ok(TAX.notUi.includes(p), `the vision check has a "${p}" prompt`);
  assert.ok(counts('a logo', chat, 'platform'), 'a logo is never code');
  assert.equal(counts('a screenshot of source code', chat, 'platform'), false, 'a dense screen on a design source is not code');
  assert.ok(counts('a screenshot of source code', chat, 'web'));
  assert.equal(counts('a screenshot of source code', code, 'web'), false, 'for a code ask, code is the pattern');
  assert.equal(counts('an app icon', toggle, 'platform'), false);
  assert.ok(counts('an app icon', chat, 'platform'));
  assert.equal(counts('a glowing orb', orb, 'board'), false);
  assert.ok(counts('a glowing orb', chat, 'board'));
  for (const q of [toggle, orb, chat]) assert.ok(counts("a portrait photo of a person's face", q, 'platform'));
  // The page's form of the intent (mods as names) reads the same.
  assert.equal(counts('a glowing orb', publicIntent(understand('glassmorphism dashboard')), 'board'), false);
});

test('vision: exploring loosens the pattern, not what counts as an interface; vouched captions must look the part', async () => {
  const { withVision } = await import('../lib/rank.js');
  const web = { id: 'w', base: 70, score: 70, sourceKey: 'web', media: { type: 'image' } };
  assert.equal(withVision(web, { ui: 0.08, match: 1 }, 'explore'), null, 'a portrait is out even exploring');
  assert.ok(withVision(web, { ui: 0.3, match: 1 }, 'explore'));
  assert.equal(withVision(web, { ui: 0.3, match: 1 }, 'strict'), null);
  const v = { ...web, sourceKey: 'library', vouch: true };
  assert.equal(withVision(v, { ui: 0.9, match: -0.3 }, 'strict'), null, 'only said in the search\'s words, and doesn\'t look like it');
  assert.ok(withVision(v, { ui: 0.9, match: 0.4 }, 'strict'));
  assert.equal(withVision(v, { ui: 0.5, match: null }, 'strict'), null);
  assert.ok(withVision(v, { ui: 0.7, match: null }, 'strict'));
});

test('rank: a caption that repeats the search is vouched for on design sources by a word of its own, or by its page', () => {
  const intent = understand('ai chat interface');
  const shot = (desc, o = {}) => ({ id: desc, title: desc.split('.')[0], desc, described: true, echo: ['ai chat interface'], url: 'https://mobbin.com/screens/1', context: 'Mobbin', media: { type: 'image', src: 'https://bytescale.mobbin.com/1.png' }, sourceKey: 'library', native: true, ...o });
  assert.equal(rankScore(shot('An AI chat interface with a clean layout and a message input.'), intent), null, 'only the search\'s words');
  const v = rankScore(shot('An AI chat interface with a clean layout, an assistant reply and a message input.'), intent);
  assert.ok(v?.vouch, 'one word of the family of its own: shown if it looks like the pattern');
  assert.equal(rankScore(shot('An AI chat interface with a clean layout, an assistant reply and a message input.', { sourceKey: 'web', url: 'https://example.com/a', context: 'example.com', native: false }), intent), null, 'not on the open web');
  // The page's own title was written by its author, not for the search.
  const p = rankScore(shot('An AI chat interface with a clean layout and a message input.', { pageTitle: 'ChatGPT iOS conversation screens' }), intent);
  assert.ok(p && !p.vouch);
  // Named by the product: the pattern's own products.
  assert.deepEqual(understand('chatgpt app').slots.map(s => s.ids[0]), ['ai-chat']);
  assert.ok(rankScore(shot('The ChatGPT mobile interface shows a conversation with a reply.'), intent));
});

test('intent: one click to a sharper search; a product named beside its pattern is asked for itself', async () => {
  const { refinements } = await import('../lib/intent.js');
  const chat = refinements(understand('ai chat interface'));
  const of = k => chat.filter(r => r.kind === k).map(r => r.text);
  assert.ok(of('near').includes('ai thinking loading animation'), 'the family\'s other patterns');
  assert.ok(!of('near').includes('ai chat interface'), 'not the ask itself');
  assert.deepEqual(of('variant'), ['on mobile', 'on desktop', 'dark mode']);
  assert.ok(of('product').includes('Claude') && chat.find(r => r.text === 'Claude').q === 'Claude ai chat interface');
  assert.ok(refinements(understand('ai patterns')).filter(r => r.kind === 'near').length >= 6, 'a family ask: its own patterns');
  assert.deepEqual(refinements(understand('ai chat interface mobile dark mode')).filter(r => r.kind === 'variant'), [], 'already said');
  assert.deepEqual(understand('Claude ai chat interface').must, ['claude']);
  assert.deepEqual(understand('claude app').must, [], 'the alias itself names the pattern');
  assert.deepEqual(refinements(understand('Raycast ai chat interface')).filter(r => r.kind === 'product'), [], 'a product already chosen');
});

test('feed: shipped work by teams known for their craft leads among equals', async () => {
  const { tasteOf, arrange } = await import('../lib/feed.js');
  assert.ok(tasteOf({ source: 'Raycast' }) && tasteOf({ title: 'Linear issue view' }) && tasteOf({ desc: 'The ChatGPT mobile interface, curated by Mobbin' }));
  assert.equal(tasteOf({ desc: 'A linear gradient background with an arc of dots.' }), false);
  assert.equal(tasteOf({ desc: 'A cursor hovers over a button.' }), false);
  const a = mk({ id: 'a', score: 80, source: 'Are.na', title: 'AI Chat' }), b = mk({ id: 'b', score: 78, source: 'Notion', sourceKey: 'flagship', title: 'Notion AI chat' });
  assert.deepEqual(arrange([a, b]).design.map(x => x.id), ['b', 'a']);
});

test('enterprise and agentic asks: one exact pattern each, the pieces it holds folded in', async () => {
  const heads = q => understand(q).slots.filter(s => s.role !== 'in').map(s => s.ids.join('+'));
  assert.deepEqual(heads('multi-agent orchestration canvas'), ['ai-builder'], 'the canvas is the builder\'s');
  assert.deepEqual(heads('gantt chart timeline'), ['gantt'], 'not a chart, a feed and a project app');
  assert.deepEqual(heads('incident management timeline'), ['incident']);
  assert.deepEqual(heads('knowledge graph explorer'), ['graph-explorer'], '"graph" alone is too loose to be a chart');
  assert.deepEqual(heads('admin console user management'), ['permissions'], '"console" is not a terminal here');
  assert.deepEqual(heads('human in the loop review queue'), ['ai-approval']);
  assert.deepEqual(heads('ai video generation editor'), ['ai-video-gen'], 'not a code editor');
  assert.deepEqual(understand('ai agent activity log').must, [], 'nothing of the ask left over');
  // Loose words map an ask but never prove a result: "timeline", "console", "graph".
  for (const [q, id, w] of [['timeline', 'timeline', 'timeline'], ['console', 'terminal', 'console'], ['graph', 'chart', 'graph']]) {
    const s = understand(q).slots[0];
    assert.deepEqual([s.ids[0], s.terms.includes(w)], [id, false], q);
  }
  // Every new pattern is searchable on product pages and has a picture prompt.
  const prompts = JSON.parse(await (await import('node:fs/promises')).readFile(new URL('../public/vision-prompts.json', import.meta.url), 'utf8'));
  const TAX = (await import('../lib/taxonomy.js')).default;
  for (const p of TAX.patterns) assert.ok(prompts.labels[p.id], `${p.id} has a vision prompt`);
  for (const id of ['ai-builder', 'ai-trace', 'ai-explain', 'ai-research', 'ai-video-gen', 'ai-evals']) assert.ok(TAX.groups[0].of.includes(id), `${id} is in the AI family`);
});

test('a look to follow: "palantir style", "like linear" lead the shipped picks and lift results, never required', async () => {
  const { productsFor } = await import('../lib/intent.js');
  const { shippedFor } = await import('../lib/live/web.js');
  const p = understand('palantir style dense dashboard');
  assert.deepEqual([p.slots.map(s => s.ids[0]), p.must, p.style], [['dashboard'], [], ['palantir']]);
  assert.equal(shippedFor(p)[0].site, 'palantir.com', 'the maker\'s own pages first');
  assert.match(publicIntent(p).looking, /in the style of Palantir\.$/);
  assert.deepEqual(publicIntent(p).style, ['Palantir']);
  assert.equal(productsFor(understand('dashboards like linear'))[0].site, 'linear.app');
  assert.equal(productsFor(understand('inspired by vercel deployments page'))[0].brand, 'Vercel');
  // A maker with no page for the pattern: its own site, searched for it (a page pattern: the maker's site, not its guide).
  assert.deepEqual(productsFor(understand('landing page in the style of apple'))[0], { site: 'apple.com', brand: 'Apple', feature: 'landing page hero' });
  assert.equal(productsFor(understand('apple style toggle'))[0].site, 'developer.apple.com');
  // An aesthetic is not a maker: it stays required.
  assert.deepEqual(understand('brutalist style landing page').must, ['brutalist']);
  // A model's product named as the look: the family's own pattern.
  assert.deepEqual(understand('chatgpt style chat interface').slots.map(s => s.ids), [['ai-chat']]);
  // Ranked: the look's maker lifts a result; its absence costs nothing.
  const item = (id, title, url) => ({ id, title, url, context: '', media: { type: 'image', src: `${url}/a.png` }, sourceKey: 'web', pop: 0.5 });
  const a = rankScore(item('a', 'Palantir Foundry operations dashboard', 'https://palantir.com/x'), p), b = rankScore(item('b', 'Operations dashboard', 'https://example.com/x'), p);
  assert.ok(a && b && a.score > b.score && b.score === rankScore(item('b', 'Operations dashboard', 'https://example.com/x'), understand('dense dashboard')).score);
});

test('pattern guide: every pattern has three marks of great work and its states, each a search that keeps the pattern', async () => {
  const { GUIDE, guideFor, stateQuery } = await import('../lib/guide.js');
  const TAX = (await import('../lib/taxonomy.js')).default;
  for (const p of TAX.patterns) {
    const G = GUIDE[p.id];
    assert.ok(G && G.great.length === 3 && G.states.length >= 4, `${p.id} has a guide`);
    const ask = (p.design || p.name).toLowerCase(), base = new Set(understand(ask).slots.flatMap(s => s.ids));
    for (const st of G.states) {
      const ids = understand(stateQuery(ask, st)).slots.flatMap(s => s.ids);
      assert.ok(ids.some(id => base.has(id)), `"${stateQuery(ask, st)}" still reads as ${p.id}`);
    }
  }
  assert.equal(Object.keys(GUIDE).length, TAX.patterns.length, 'no guide for a pattern that is gone');
  // The ask's first one-pattern head; none for a family ask.
  assert.equal(guideFor(publicIntent(understand('ai chat interface'))).id, 'ai-chat');
  assert.equal(guideFor(publicIntent(understand('empty states for dashboards'))).id, 'empty-state');
  assert.equal(guideFor(publicIntent(understand('ai patterns'))), null);
  assert.equal(stateQuery('ai chat interface', 'empty state'), 'ai chat interface empty state');
  assert.equal(stateQuery('ai chat empty state', 'empty state'), 'ai chat empty state', 'a state the ask already says is not said twice');
});

test('home collections: every ask reads as an exact pattern, with nothing left over to require', async () => {
  const { COLLECTIONS } = await import('../lib/collections.js');
  assert.ok(COLLECTIONS.length >= 6);
  for (const c of COLLECTIONS) {
    assert.ok(c.name && c.note && c.asks.length >= 5, c.name);
    for (const a of c.asks) {
      const it = understand(a);
      assert.ok(it.slots.some(s => s.role !== 'in' && !s.group), `"${a}" names a pattern`);
      assert.deepEqual(it.must, [], `"${a}" requires no stray word`);
    }
  }
});

test('defined by: the design systems\' own pages for the pattern, one per system, passed on with the source\'s status', async () => {
  const { refsOf } = await import('../lib/live/web.js');
  const head = understand('data table with filters').slots.find(s => s.role !== 'in');
  const refs = refsOf([
    { url: 'https://carbondesignsystem.com/components/data-table/usage/', title: 'Data table – Carbon Design System' },
    { url: 'https://carbondesignsystem.com/components/data-table/style/', title: 'Data table style – Carbon Design System' },
    { url: 'https://m3.material.io/components/buttons', title: 'Buttons – Material Design 3' },
    { url: 'http://cloudscape.design/components/table/', title: 'Table - Cloudscape' },
    { url: 'https://learn.microsoft.com/en-us/windows/apps/design/controls/data-table', title: 'Data table' },
    { url: 'https://example.com/table', title: 'Data table' },
    // A company's wider site: its marketplace and its tutorials are not its design guidance.
    { url: 'https://marketplace.microsoft.com/en-us/product/saas/x.data-table', title: 'Data Table Pro | Microsoft Marketplace' },
    { url: 'https://learn.microsoft.com/en-us/azure/developer/javascript/data-table-tutorial', title: 'Build a data table with LangChain.js' },
  ], head);
  assert.deepEqual(refs.map(r => r.name), ['IBM Carbon', 'Microsoft Learn'], 'named pages only, https only, known systems only, one each');
  const { runHunt } = await import('../lib/engine.js');
  const shot = { id: 's', title: 'Data table with filters', url: 'https://carbondesignsystem.com/x', media: { type: 'image', src: 'https://carbondesignsystem.com/x.png' }, sourceKey: 'system', source: 'IBM Carbon', native: true };
  const src = { key: 'systems', name: 'Systems', enabled: () => true, search: async () => Object.assign([shot], { refs }) };
  const ev = [];
  await runHunt('data table with filters', 'strict', [src], (e, d) => ev.push([e, d]));
  assert.deepEqual(ev.find(([e, d]) => e === 'status' && d.state === 'ok')[1].refs.map(r => r.name), ['IBM Carbon', 'Microsoft Learn']);
});

test('intent: "real-time" says how, not what; a time picker is a date picker', () => {
  for (const a of ['real-time dashboard', 'realtime dashboard', 'real time chat']) assert.deepEqual(understand(a).must, [], a);
  assert.deepEqual(understand('time picker').slots.map(s => s.ids), [['date-picker']]);
  assert.deepEqual(understand('real time monitoring').slots.map(s => s.ids), [['ops-console']]);
});
