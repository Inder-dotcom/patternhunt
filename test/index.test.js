// The index and feedback store (proxy/store.js) on Node's own SQLite, as the Durable Object runs it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { Store } from '../proxy/store.js';
import { itemKey, askKeys, packVec, unpackVec, tagsOf, boostOf, sourceWeights, slim, hash } from '../lib/signals.js';
import { understand } from '../lib/intent.js';

const db = () => { const d = new DatabaseSync(':memory:'); return { all: (q, ...a) => d.prepare(q).all(...a), run: (q, ...a) => { d.prepare(q).run(...a); } }; };
const shot = (n, o = {}) => ({ title: `AI chat ${n}`, desc: `An AI chat interface, shot ${n}`, url: `https://dribbble.com/shots/${n}`, source: 'Dribbble', sourceKey: 'platform', origin: 'Concept',
  media: { type: 'image', src: `https://cdn.dribbble.com/${n}.png` }, ...o });
const entry = (it, o = {}) => ({ key: itemKey(it.media), item: it, ui: 0.9, match: 0.4, vec: packVec(new Float32Array(512).fill(1 / Math.sqrt(512))), tags: { theme: 'dark', color: 'purple', format: 'desktop' }, ...o });
const T0 = Date.parse('2026-12-18T10:00:00Z');

test('signals: stable keys, ask keys, packed vectors, pixel tags, slimmed results', () => {
  assert.equal(itemKey({ type: 'image', src: 'https://cdn.dribbble.com/1.png?w=400' }), itemKey({ type: 'image', src: 'https://cdn.dribbble.com/1.png' }), 'sizes are one picture');
  assert.match(hash('x'), /^[0-9a-f]{13}$/);
  assert.deepEqual(askKeys(understand('ai chat interface')), ['ai-chat']);
  assert.match(askKeys(understand('ai patterns'))[0], /^g:[0-9a-f]{13}$/);
  assert.deepEqual(askKeys(understand('duolingo streak flames')), ['q:duolingo+flames+streak']);
  const v = new Float32Array(512).map((_, i) => Math.sin(i)); const n = Math.hypot(...v); v.forEach((x, i) => { v[i] = x / n; });
  const back = unpackVec(packVec(v));
  assert.ok(v.reduce((a, x, i) => a + x * back[i], 0) > 0.99, 'packed small, still the same direction');
  assert.deepEqual(tagsOf({ lum: 0.2, hue: 270, sat: 0.3, w: 390, h: 844 }, { type: 'image' }), { theme: 'dark', color: 'purple', format: 'mobile', motion: false });
  assert.deepEqual(tagsOf({ lum: 0.9, hue: null, sat: 0.01, w: 1440, h: 900 }, { type: 'gif' }), { theme: 'light', color: 'mono', format: 'desktop', motion: true });
  assert.equal(slim({ ...shot(1), url: 'javascript:alert(1)' }), null);
  assert.equal(slim({ ...shot(1), media: { type: 'image', src: 'http://10.0.0.1/x.png' } }), null);
  assert.ok(!('el' in slim({ ...shot(1), el: {}, score: 99 })));
});

test('ranking from use: pins, copies and opens against views; sources by pin rate', () => {
  assert.equal(boostOf(null), 0);
  assert.equal(boostOf({ imps: 2, pins: 1 }), 10, 'capped');
  assert.ok(boostOf({ imps: 400, pins: 2 }) < boostOf({ imps: 40, pins: 2 }));
  assert.ok(boostOf({ imps: 10, pins: 1, reports: 2 }) < 0, 'reported twice: sinks');
  assert.deepEqual(sourceWeights([{ sourceKey: 'a', imps: 50, pins: 5 }]), {}, 'too few views to say');
  const w = sourceWeights([{ sourceKey: 'library', imps: 1000, pins: 60 }, { sourceKey: 'github-pr', imps: 1000, pins: 2 }, { sourceKey: 'platform', imps: 1000, pins: 20 }]);
  assert.ok(w.library > 0 && w['github-pr'] < 0);
});

test('index: results two visitors verified are trusted and come back first, with vectors', async () => {
  const s = new Store(db());
  const a = await s.visitor('1.1.1.1', 'ua', T0), b = await s.visitor('2.2.2.2', 'ua', T0);
  assert.notEqual(a, b);
  assert.equal(await s.visitor('1.1.1.1', 'ua', T0 + 3600e3), a, 'the same visitor all day');
  assert.notEqual(await s.visitor('1.1.1.1', 'ua', T0 + 864e5), a, 'a new salt every day');
  const one = shot(1), two = shot(2);
  assert.equal(s.ingest({ keys: ['ai-chat'], items: [entry(one), entry(two), { ...entry(shot(3)), key: 'ffffffffffff0' }] }, a, T0), 2, 'a key that is not the picture\'s is refused');
  let r = s.recall(['ai-chat']);
  assert.equal(r.items.length, 2);
  assert.ok(r.items.every(x => !x.trusted && x.vec === null), 'one visitor: candidates, checked again');
  s.ingest({ keys: ['ai-chat'], items: [entry(two)] }, b, T0);
  r = s.recall(['ai-chat']);
  assert.equal(r.items[0].key, itemKey(two.media));
  assert.ok(r.items[0].trusted && r.items[0].vec, 'two visitors: trusted, served with its vector');
  assert.deepEqual(r.items[0].tags, { theme: 'dark', color: 'purple', format: 'desktop' });
  assert.equal(s.ingest({ keys: ['ai-chat'], items: [entry(two)] }, b, T0), 1);
  assert.equal(s.one('select conf from items where key = ?', itemKey(two.media)).conf, 2, 'one visitor confirms once');
  assert.deepEqual(s.recall(['nothing-here']).items, []);
});

test('feedback: searches, views and pins rank results, feed autocomplete and insights; reports hide', async () => {
  const s = new Store(db());
  const vs = await Promise.all(['1', '2', '3', '4'].map(ip => s.visitor(ip, 'ua', T0)));
  const one = shot(1), two = shot(2);
  for (const v of vs.slice(0, 2)) s.ingest({ keys: ['ai-chat'], items: [entry(one), entry(two)] }, v, T0);
  const k1 = itemKey(one.media), k2 = itemKey(two.media);
  for (const v of vs) {
    s.signal([{ t: 'hunt', ask: 'AI chat interface', keys: ['ai-chat'], n: 40 }, { t: 'imp', keys: [k1, k2], srcs: ['platform', 'platform'] }, { t: 'imp', keys: [k1] }], v, T0);
  }
  s.signal([{ t: 'pin', key: k2, src: 'platform', ask: 'ai chat interface', pos: 3 }, { t: 'pin', key: k2, src: 'platform' }, { t: 'copy', key: k2 }], vs[0], T0);
  s.signal([{ t: 'pin', key: k2, src: 'platform', pos: 12 }, { t: 'open', key: k2 }], vs[1], T0);
  const st = s.one('select * from stats where key = ?', k2);
  assert.deepEqual([st.imps, st.pins, st.copies, st.opens], [4, 2, 1, 1], 'a view and a pin count once per visitor a day');
  assert.equal(s.recall(['ai-chat']).items[0].key, k2, 'the pinned one leads');
  assert.deepEqual(s.recall(['ai-chat']).top, [k2]);
  // Autocomplete: an ask three visitors made.
  s.signal([{ t: 'hunt', ask: 'ai chat for lawyers', keys: [], n: 0, free: true }], vs[0], T0);
  assert.deepEqual(s.suggest('ai ch').map(x => x.ask), ['ai chat interface']);
  assert.deepEqual(s.suggest('chat').map(x => x.ask), ['ai chat interface'], 'a word inside the ask');
  assert.deepEqual(s.suggest('ai chat for').map(x => x.ask), [], 'one visitor\'s ask stays private');
  const ins = s.insights(T0);
  assert.equal(ins.totals.hunts, 5);
  assert.equal(ins.totals.visitors, 4);
  assert.equal(ins.totals.pins, 2);
  assert.deepEqual(ins.asks.map(x => x.ask), ['ai chat interface']);
  assert.equal(ins.unread.length, 0, 'unread asks only once three visitors made them');
  assert.equal(ins.pinned[0].key, k2);
  assert.ok(ins.pinDepth.some(x => x.name === '3'));
  // Two visitors' reports hide a result.
  s.signal([{ t: 'report', key: k1 }], vs[2], T0);
  s.signal([{ t: 'report', key: k1 }], vs[2], T0);
  assert.equal(s.recall(['ai-chat']).items.length, 2, 'one visitor\'s reports count once');
  s.signal([{ t: 'report', key: k1 }], vs[3], T0);
  assert.equal(s.recall(['ai-chat']).items.length, 1);
  // Refinement clicks keep only the site's own chip text.
  s.signal([{ t: 'refine', kind: 'near', text: 'ai copilot sidebar' }, { t: 'refine', kind: 'suggest', text: 'my secret' }, { t: 'refine', kind: 'evil', text: 'x' }], vs[0], T0);
  const ref = s.insights(T0).refine;
  assert.deepEqual(ref.find(r => r.kind === 'near').top.map(x => x.name), ['ai copilot sidebar']);
  assert.deepEqual(ref.find(r => r.kind === 'suggest').top.map(x => x.name), ['']);
});

test('feedback: daily allowances, shared boards, and upkeep that forgets visitors', async () => {
  const s = new Store(db());
  const v = await s.visitor('9.9.9.9', 'ua', T0);
  const many = Array.from({ length: 100 }, () => ({ t: 'imp', keys: [] }));
  let taken = 0;
  for (let i = 0; i < 45; i++) taken += s.signal(many, v, T0);
  assert.equal(taken, 4000, 'a visitor\'s daily allowance of events');
  const id = s.board({ title: 'Chat refs', items: [shot(1), { ...shot(2), url: 'javascript:x' }] }, v, T0);
  assert.match(id, /^[a-z0-9]{10}$/);
  const b = s.getBoard(id);
  assert.equal(b.title, 'Chat refs');
  assert.equal(b.items.length, 1, 'unsafe items left out');
  assert.equal(s.getBoard('../../etc'), null);
  s.signal([{ t: 'hunt', ask: 'my private project name', n: 3 }], await s.visitor('8.8.8.8', 'ua', T0), T0);
  s.tidy(T0 + 3 * 864e5);
  assert.equal(s.one('select count(*) as c from seen').c, 0);
  assert.equal(s.one('select count(*) as c from asks').c, 1, 'a rare ask is kept a month');
  s.tidy(T0 + 31 * 864e5);
  assert.equal(s.one('select count(*) as c from asks').c, 0, 'then forgotten');
  assert.equal(s.one(`select count(*) as c from meta where k like 'salt:%'`).c, 0);
});

test('proxy: index routes go to the store; the Figma plugin may read, not write', async () => {
  const worker = (await import('../proxy/worker.js')).default;
  const store = new Store(db());
  const calls = [];
  const env = { ALLOWED_ORIGINS: 'https://me.github.io', INDEX: { idFromName: n => n, get: () => ({ fetch: async (_, init) => { const r = JSON.parse(init.body); calls.push(r); const out = await store.handle({ ...r, now: T0 }); return new Response(JSON.stringify(out.body), { status: out.status }); } }) } };
  const cache = new Map();
  globalThis.caches = { default: { match: async r => cache.get(r.url)?.clone(), put: async (r, res) => { cache.set(r.url, res); } } };
  const waits = [], ctx = { waitUntil: p => waits.push(p) };
  try {
    const it = shot(7);
    const post = (path, body, origin = 'https://me.github.io') => worker.fetch(new Request(`https://w.dev${path}`, { method: 'POST', body: JSON.stringify(body), headers: { origin, 'content-type': 'text/plain', 'cf-connecting-ip': '5.5.5.5' } }), env, ctx);
    const r = await post('/ingest', { keys: ['ai-chat'], items: [entry(it)] });
    assert.deepEqual(await r.json(), { taken: 1 });
    assert.equal(calls[0].ip, '5.5.5.5');
    const g = await worker.fetch(new Request('https://w.dev/recall?q=ai%20chat%20interface', { headers: { origin: 'null' } }), env, ctx);
    assert.equal(g.status, 200, 'the Figma plugin reads by ask');
    const d = await g.json();
    assert.deepEqual(d.keys, ['ai-chat']);
    assert.equal(d.items[0].item.title, 'AI chat 7');
    assert.equal((await post('/signal', { events: [{ t: 'pin', key: itemKey(it.media) }] }, 'null')).status, 403, 'but not write');
    assert.equal((await worker.fetch(new Request('https://w.dev/insights', { headers: { origin: 'https://evil.site' } }), env, ctx)).status, 403);
    const nb = await post('/boards', { title: 'x', items: [it] });
    const { id } = await nb.json();
    const gb = await worker.fetch(new Request(`https://w.dev/boards/${id}`, { headers: { origin: 'https://me.github.io' } }), env, ctx);
    assert.equal((await gb.json()).items[0].title, 'AI chat 7');
    assert.equal((await worker.fetch(new Request('https://w.dev/recall?k=ai-chat', { headers: { origin: 'https://me.github.io' } }), { ...env, INDEX: undefined }, ctx)).status, 503, 'no store: says so');
    await Promise.all(waits);
  } finally { delete globalThis.caches; }
});

test('quality set: the reader names the pattern of at least 97% of 118 designer asks', async () => {
  const { evaluate } = await import('../scripts/eval.mjs');
  const { rows, accuracy } = await evaluate();
  assert.ok(rows.length >= 100);
  assert.ok(accuracy >= 0.97, `accuracy ${(100 * accuracy).toFixed(1)}%: ${rows.filter(r => !r.hit).map(r => r.ask).join('; ')}`);
  // Misspelt asks are read through "did you mean".
  for (const r of rows.filter(r => r.kind === 'typo')) assert.ok(r.hit && r.via, r.ask);
});

test('did you mean: misspelt asks, spelt right, only when that names a pattern', async () => {
  const { didYouMean, publicIntent, understand } = await import('../lib/intent.js');
  assert.equal(didYouMean('comand pallete'), 'command palette');
  assert.equal(didYouMean('pricng page'), 'pricing page');
  assert.equal(didYouMean('ai chat interface'), null);
  assert.equal(didYouMean('hotel booking'), null);
  assert.equal(publicIntent(understand('onbaording flow')).didYouMean, 'onboarding flow');
  assert.equal(publicIntent(understand('command palette')).didYouMean, null);
});

test('index: a second visitor confirms only the same picture; image search votes by nearest results', async () => {
  const { Store } = await import('../proxy/store.js');
  const { DatabaseSync } = await import('node:sqlite');
  const { packVec, itemKey } = await import('../lib/signals.js');
  const db = new DatabaseSync(':memory:');
  const st = new Store({ all: (q, ...a) => db.prepare(q).all(...a), run: (q, ...a) => { db.prepare(q).run(...a); } });
  const unit = seed => { const v = new Float32Array(512); for (let i = 0; i < 512; i++) v[i] = Math.sin(seed * 7.3 + i * 0.37 * seed); let n = 0; for (const x of v) n += x * x; n = Math.sqrt(n); return v.map(x => x / n); };
  const it = n => ({ title: `Chat ${n}`, url: `https://example.com/${n}`, sourceKey: 'board', media: { type: 'image', src: `https://cdn.example.com/${n}.png` } });
  const send = (vis, n, vec, k = 'ai-chat') => st.handle({ method: 'POST', path: '/ingest', body: { keys: [k], items: [{ key: itemKey(it(n).media), item: it(n), vec: packVec(vec), ui: 0.9, match: 1 }] }, ip: vis, ua: 'x', now: T0 });
  await send('1.1.1.1', 1, unit(1));
  await send('2.2.2.2', 1, unit(2)); // another picture's vector: not a confirmation
  let r = await st.handle({ method: 'GET', path: '/recall', query: { keys: ['ai-chat'] }, now: T0 });
  assert.equal(r.body.items[0].trusted, false);
  await send('3.3.3.3', 1, unit(1));
  r = await st.handle({ method: 'GET', path: '/recall', query: { keys: ['ai-chat'] }, now: T0 });
  assert.equal(r.body.items[0].trusted, true);
  assert.ok(r.body.items[0].vec);
  // Three trusted pictures near one picture, filed under ai-chat: the image search names ai-chat.
  for (const n of [2, 3]) { await send('1.1.1.1', n, unit(1 + n * 1e-3)); await send('3.3.3.3', n, unit(1 + n * 1e-3)); }
  const like = await st.handle({ method: 'POST', path: '/like', body: { vec: packVec(unit(1)) }, ip: '4.4.4.4', ua: 'x', now: T0 });
  assert.equal(like.status, 200);
  assert.equal(like.body.patterns[0].k, 'ai-chat');
  assert.ok(like.body.patterns[0].near >= 3 && like.body.patterns[0].share === 1);
  assert.ok(like.body.items[0].s > 0.99);
  assert.equal((await st.handle({ method: 'POST', path: '/like', body: { vec: 'nope' }, ip: '4.4.4.4', ua: 'x', now: T0 })).status, 400);
});
