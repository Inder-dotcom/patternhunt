import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildPlan, scoreItem } from '../lib/query.js';
import { parseMeta } from '../lib/unfurl.js';
import { mediaFromUrl } from '../lib/http.js';
import { parse as parseFeed } from '../lib/sources/feeds.js';
import { media as redditMedia } from '../lib/sources/reddit.js';
import { block as arenaBlock } from '../lib/sources/arena.js';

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
  const t = mk({ title: 'Agent run timeline' });
  assert.equal(scoreItem(t, buildPlan('agent code review', 'strict')), null);
  assert.equal(scoreItem(t, buildPlan('agent code review', 'balanced')), null); // 1/3 < 60%
  assert.ok(scoreItem(mk({ title: 'Agent code timeline' }), buildPlan('agent code review', 'balanced')));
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
