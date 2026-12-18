// The index and the feedback loop: one SQLite Durable Object (free tier), behind the proxy.
//
// - The index: results that visitors' browsers verified (their vision check passed, their ranking kept
//   them), filed under the asks' patterns, with the vision vector and pixel tags. A result is trusted once
//   two different visitors verified it; until then browsers check it again before showing it.
// - Signals: searches, views, opens, pins, copies, clicks to the source, "more like this", reports. They
//   rank results (boostOf), weigh sources (sourceWeights), feed autocomplete and the insights page.
// - Privacy: no accounts, no cookies, no IP addresses stored. A visitor is counted as a hash of the day's
//   secret salt, their address and browser, kept two days for counting distinct visitors; the salt is
//   thrown away with the day. An ask is shown to anyone else (autocomplete, insights) only once three
//   different visitors asked it.
import { hash, itemKey, slim, boostOf, sourceWeights, askOf, unpackVec } from '../lib/signals.js';

const SCHEMA = [
  `create table if not exists items (key text primary key, item text not null, vec text, ui real, match real, tags text, first int, last int, conf int default 0, trusted int default 0, hidden int default 0, src text)`,
  `create table if not exists confirm (key text, v text, primary key (key, v))`,
  `create table if not exists hits (k text, key text, n int default 0, last int, primary key (k, key))`,
  `create index if not exists hits_key on hits (key)`,
  `create table if not exists stats (key text primary key, imps int default 0, opens int default 0, pins int default 0, copies int default 0, sources int default 0, mores int default 0, reports int default 0)`,
  `create table if not exists srcstats (src text primary key, imps int default 0, pins int default 0)`,
  `create table if not exists asks (ask text primary key, n int default 0, visitors int default 0, results int default 0, zero int default 0, keys text, free int default 0, first int, last int)`,
  `create table if not exists daily (day text, kind text, name text, n int default 0, primary key (day, kind, name))`,
  `create table if not exists seen (day text, kind text, k text, v text, primary key (day, kind, k, v))`,
  `create table if not exists reports (key text, v text, primary key (key, v))`,
  `create table if not exists boards (id text primary key, title text, items text, created int, v text)`,
  `create table if not exists meta (k text primary key, v text)`,
];
const STAT = new Set(['imps', 'opens', 'pins', 'copies', 'sources', 'mores', 'reports']);
const TAGS = { theme: ['dark', 'light'], color: ['red', 'orange', 'yellow', 'green', 'teal', 'blue', 'purple', 'pink', 'mono'], format: ['mobile', 'desktop'] };
const KEY = /^(?:[a-z0-9-]{2,40}|g:[0-9a-f]{13}|q:[\p{L}\p{N}+ .-]{1,80})$/u;
const SRC = /^[a-z0-9-]{2,24}$/;
const LIMITS = { items: 1500, events: 4000, boards: 30, likes: 300 };
const dayOf = t => new Date(t).toISOString().slice(0, 10);
const close = (a, b) => { const x = unpackVec(a), y = unpackVec(b); if (!x || !y || x.length !== y.length) return false; let d = 0; for (let i = 0; i < x.length; i++) d += x[i] * y[i]; return d > 0.9; };
const clean = (x, n = 120) => String(x ?? '').replace(/[\u0000-\u001f]/g, ' ').slice(0, n);

async function sha(s) {
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return [...new Uint8Array(d).slice(0, 10)].map(b => b.toString(16).padStart(2, '0')).join('');
}

export class Store {
  /** db: { all(sql, ...args) -> rows, run(sql, ...args) } */
  constructor(db) {
    this.db = db;
    for (const s of SCHEMA) db.run(s);
  }
  one(q, ...a) { return this.db.all(q, ...a)[0]; }

  // ---------- visitors, counters ----------
  salt(day) {
    const k = `salt:${day}`;
    let r = this.one('select v from meta where k = ?', k);
    if (!r) {
      const v = [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join('');
      this.db.run('insert or ignore into meta (k, v) values (?, ?)', k, v);
      r = this.one('select v from meta where k = ?', k);
    }
    return r.v;
  }
  async visitor(ip, ua, now) { return sha(`${this.salt(dayOf(now))}|${ip || ''}|${ua || ''}`); }
  /** Is this the visitor's first (kind, k) today? Records it. */
  first(day, kind, k, v) {
    const had = this.one('select 1 as x from seen where day = ? and kind = ? and k = ? and v = ?', day, kind, k, v);
    if (had) return false;
    this.db.run('insert into seen (day, kind, k, v) values (?, ?, ?, ?)', day, kind, k, v);
    return true;
  }
  count(day, kind, name = '', n = 1) {
    this.db.run('insert into daily (day, kind, name, n) values (?, ?, ?, ?) on conflict (day, kind, name) do update set n = n + excluded.n', day, kind, clean(name, 80), n);
  }
  /** Spends n of the visitor's daily allowance of this kind; false once it's used up. */
  allow(day, kind, v, n) {
    const k = `quota:${kind}:${day}:${v}`;
    const used = +(this.one('select v from meta where k = ?', k)?.v || 0);
    if (used + n > LIMITS[kind]) return false;
    this.db.run('insert into meta (k, v) values (?, ?) on conflict (k) do update set v = excluded.v', k, String(used + n));
    return true;
  }
  bump(key, col, n = 1) {
    if (!STAT.has(col)) return;
    this.db.run(`insert into stats (key, ${col}) values (?, ?) on conflict (key) do update set ${col} = max(0, ${col} + excluded.${col})`, key, n);
  }

  // ---------- the index ----------
  /**
   * Results a visitor's browser verified for an ask. body: { keys: [ask keys], items: [{ key, item, vec, ui, match, tags }] }.
   * Returns how many were taken.
   */
  ingest(body, v, now) {
    const keys = (Array.isArray(body?.keys) ? body.keys : []).map(k => clean(k, 90)).filter(k => KEY.test(k)).slice(0, 4);
    const list = (Array.isArray(body?.items) ? body.items : []).slice(0, 40);
    if (!keys.length || !list.length) return 0;
    const day = dayOf(now);
    if (!this.allow(day, 'items', v, list.length)) return 0;
    let n = 0;
    for (const x of list) {
      const it = slim(x?.item);
      if (!it) continue;
      const key = itemKey(it.media);
      if (x.key !== key) continue;
      const ui = Number(x.ui), match = x.match == null ? null : Number(x.match);
      if (!(ui >= 0 && ui <= 1) || (match != null && !(Math.abs(match) <= 6))) continue;
      const vec = typeof x.vec === 'string' && x.vec.length <= 1400 && /^[A-Za-z0-9+/=]+$/.test(x.vec) ? x.vec : null;
      const tags = {};
      for (const [k, ok] of Object.entries(TAGS)) if (ok.includes(x.tags?.[k])) tags[k] = x.tags[k];
      if (x.tags?.motion) tags.motion = true;
      const src = SRC.test(it.sourceKey || '') ? it.sourceKey : null;
      const was = this.one('select key, vec from items where key = ?', key);
      // A second visitor confirms a result only if their check saw the same picture (vectors this close are
      // one image: copies score 0.95 and up): a made-up vector can't make another visitor's result trusted.
      const same = !was?.vec || !vec || close(was.vec, vec);
      if (was) {
        // (The vector and verdict of an untrusted result aren't overwritten by a second visitor: they're compared.)
        this.db.run('update items set last = ?, item = ?, tags = coalesce(?, tags), vec = coalesce(vec, ?), ui = coalesce(ui, ?), match = coalesce(match, ?) where key = ?',
          now, JSON.stringify(it), Object.keys(tags).length ? JSON.stringify(tags) : null, vec, ui, match, key);
      } else {
        this.db.run('insert into items (key, item, vec, ui, match, tags, first, last, src) values (?, ?, ?, ?, ?, ?, ?, ?, ?)',
          key, JSON.stringify(it), vec, ui, match, JSON.stringify(tags), now, now, src);
      }
      if (same && !this.one('select 1 as x from confirm where key = ? and v = ?', key, v)) {
        this.db.run('insert into confirm (key, v) values (?, ?)', key, v);
        this.db.run('update items set conf = conf + 1, trusted = case when conf + 1 >= 2 then 1 else trusted end where key = ?', key);
      }
      // (A hit is one visitor's hunt finding it for that pattern, once a day: repeat hunts don't add up.)
      for (const k of keys) if (this.first(day, 'hit', `${k}|${key}`, v)) this.db.run('insert into hits (k, key, n, last) values (?, ?, 1, ?) on conflict (k, key) do update set n = n + 1, last = excluded.last', k, key, now);
      n++;
    }
    if (n) this.count(day, 'ingest', '', n);
    return n;
  }

  /** The index's results for ask keys, best first, with what designers did with them; plus the sources' learned weights. */
  recall(keys, { limit = 100 } = {}) {
    keys = keys.filter(k => KEY.test(k)).slice(0, 4);
    if (!keys.length) return { items: [], weights: this.weights(), top: [] };
    const rows = this.db.all(`select i.key, i.item, i.vec, i.ui, i.match, i.tags, i.trusted, i.conf, i.first, i.last, h.n as hits,
      s.imps, s.opens, s.pins, s.copies, s.sources, s.mores, s.reports
      from hits h join items i on i.key = h.key left join stats s on s.key = i.key
      where h.k in (${keys.map(() => '?').join(',')}) and i.hidden = 0
      order by h.n desc, i.last desc limit 400`, ...keys);
    const seen = new Set(), out = [];
    for (const r of rows) {
      if (seen.has(r.key)) continue;
      seen.add(r.key);
      const stats = { imps: r.imps || 0, opens: r.opens || 0, pins: r.pins || 0, copies: r.copies || 0, sources: r.sources || 0, mores: r.mores || 0, reports: r.reports || 0 };
      out.push({ key: r.key, item: JSON.parse(r.item), vec: r.trusted ? r.vec : null, ui: r.ui, match: r.match, tags: JSON.parse(r.tags || '{}'),
        trusted: !!r.trusted, first: r.first, stats, rank: boostOf(stats) + 2 * Math.min(5, r.hits) + (r.trusted ? 4 : 0) });
    }
    out.sort((a, b) => b.rank - a.rank || b.first - a.first);
    const top = out.filter(x => x.stats.pins > 0 && x.trusted).sort((a, b) => b.stats.pins - a.stats.pins).slice(0, 3).map(x => x.key);
    return { items: out.slice(0, limit), weights: this.weights(), top };
  }
  /**
   * Image search: the verified results that look most like a picture's vector, and the patterns they were
   * found for. Each of the 15 nearest votes for its patterns by how far it clears 0.5 (results of one
   * pattern from different apps sit around 0.55-0.8 from their nearest; unrelated pairs around 0.4).
   * share: a pattern's part of all the votes.
   */
  like(vecText, v, now) {
    const q = typeof vecText === 'string' && vecText.length <= 1400 ? unpackVec(vecText) : null;
    if (!q || q.length !== 512) return null;
    if (!this.allow(dayOf(now), 'likes', v, 1)) return null;
    const rows = this.db.all('select key, vec, item from items where trusted = 1 and hidden = 0 and vec is not null order by last desc limit 6000');
    const near = [];
    for (const r of rows) {
      const w = unpackVec(r.vec);
      if (!w || w.length !== 512) continue;
      let d = 0;
      for (let i = 0; i < 512; i++) d += q[i] * w[i];
      near.push({ key: r.key, s: d, item: r.item });
    }
    near.sort((a, b) => b.s - a.s);
    const top = near.slice(0, 24), votes = new Map();
    let total = 0;
    for (const n of top.slice(0, 15).filter(n => n.s >= 0.55)) {
      for (const h of this.db.all('select k, n from hits where key = ?', n.key)) {
        if (!/^[a-z0-9-]{2,40}$/.test(h.k)) continue; // (patterns by id; a family or free words don't name one)
        const x = votes.get(h.k) || { k: h.k, score: 0, near: 0 };
        const w = (n.s - 0.5) * Math.min(3, h.n);
        x.score += w; x.near++; total += w;
        votes.set(h.k, x);
      }
    }
    return {
      patterns: [...votes.values()].sort((a, b) => b.score - a.score).slice(0, 5).map(x => ({ ...x, score: Math.round(x.score * 100) / 100, share: Math.round((100 * x.score) / total) / 100 })),
      items: top.slice(0, 12).map(n => ({ key: n.key, s: Math.round(n.s * 1000) / 1000, item: JSON.parse(n.item) })),
    };
  }
  weights() { return sourceWeights(this.db.all('select src as sourceKey, imps, pins from srcstats')); }

  /** Popular asks starting with (or with a word starting with) the prefix: only asks three visitors made. */
  suggest(p) {
    p = askOf(p);
    if (p.length < 2) return [];
    const esc = p.replace(/[\\%_]/g, c => `\\${c}`);
    return this.db.all(`select ask, n, visitors from asks where visitors >= 3 and (ask like ? escape '\\' or ask like ? escape '\\') order by visitors desc, n desc limit 8`, `${esc}%`, `% ${esc}%`)
      .map(r => ({ ask: r.ask, n: r.n }));
  }

  // ---------- signals ----------
  /** A batch of what one visitor did. Returns how many events were taken. */
  signal(events, v, now) {
    if (!Array.isArray(events)) return 0;
    events = events.slice(0, 100);
    const day = dayOf(now);
    if (!this.allow(day, 'events', v, events.length)) return 0;
    if (this.first(day, 'visitor', '', v)) this.count(day, 'visitors');
    let n = 0;
    for (const e of events) {
      const t = String(e?.t || '');
      const key = /^[0-9a-f]{13}$/.test(e?.key || '') ? e.key : null;
      const src = SRC.test(e?.src || '') ? e.src : null;
      if (t === 'hunt') {
        const ask = askOf(e.ask);
        if (ask.length < 2) continue;
        const keys = (Array.isArray(e.keys) ? e.keys : []).map(k => clean(k, 90)).filter(k => KEY.test(k)).slice(0, 4).join(',');
        const results = Math.max(0, Math.min(9999, Math.round(+e.n || 0)));
        const fresh = this.first(day, 'ask', ask, v) ? 1 : 0;
        this.db.run(`insert into asks (ask, n, visitors, results, zero, keys, free, first, last) values (?, 1, ?, ?, ?, ?, ?, ?, ?)
          on conflict (ask) do update set n = n + 1, visitors = visitors + excluded.visitors, results = excluded.results, zero = zero + excluded.zero, keys = excluded.keys, free = excluded.free, last = excluded.last`,
          ask, fresh, results, results ? 0 : 1, keys, e.free ? 1 : 0, now, now);
        this.count(day, 'hunt');
        if (e.image) this.count(day, 'image');
      } else if (t === 'imp') {
        const ks = (Array.isArray(e.keys) ? e.keys : []).filter(k => /^[0-9a-f]{13}$/.test(k)).slice(0, 200);
        const ss = Array.isArray(e.srcs) ? e.srcs : [];
        ks.forEach((k, i) => {
          if (!this.first(day, 'imp', k, v)) return; // (one view per visitor per day)
          this.bump(k, 'imps');
          if (SRC.test(ss[i] || '')) this.db.run('insert into srcstats (src, imps) values (?, 1) on conflict (src) do update set imps = imps + 1', ss[i]);
        });
        this.count(day, 'imp', '', ks.length);
      } else if (['open', 'copy', 'source', 'more'].includes(t) && key) {
        if (!this.first(day, t, key, v)) continue;
        this.bump(key, { open: 'opens', copy: 'copies', source: 'sources', more: 'mores' }[t]);
        this.count(day, t);
      } else if (t === 'pin' && key) {
        if (!this.first(day, 'pin', key, v)) continue;
        this.bump(key, 'pins');
        if (src) {
          this.db.run('insert into srcstats (src, pins) values (?, 1) on conflict (src) do update set pins = pins + 1', src);
          this.count(day, 'pin-src', src);
        }
        this.count(day, 'pin');
        const pos = Math.round(+e.pos);
        if (pos >= 0 && pos < 1000) this.count(day, 'pin-pos', String(pos < 10 ? pos : pos < 20 ? '10-19' : pos < 50 ? '20-49' : '50+'));
      } else if (t === 'unpin' && key) {
        this.bump(key, 'pins', -1);
        this.count(day, 'unpin');
      } else if (t === 'report' && key) {
        if (this.one('select 1 as x from reports where key = ? and v = ?', key, v)) continue;
        this.db.run('insert into reports (key, v) values (?, ?)', key, v);
        this.bump(key, 'reports');
        // Two different visitors' reports hide a result from the index.
        if ((this.one('select count(*) as c from reports where key = ?', key)?.c || 0) >= 2) this.db.run('update items set hidden = 1 where key = ?', key);
        this.count(day, 'report');
      } else if (t === 'refine' && ['near', 'variant', 'product', 'didyoumean', 'suggest', 'state', 'collection', 'system'].includes(e.kind)) {
        // (Only the chip's kind and its text, which the site wrote, never the visitor's own words.)
        this.count(day, `refine:${e.kind}`, e.kind === 'suggest' ? '' : clean(e.text, 60));
      } else if (['share', 'save', 'filter', 'image'].includes(t)) {
        this.count(day, t, t === 'filter' ? clean(e.name, 30) : '');
      } else continue;
      n++;
    }
    return n;
  }

  // ---------- shared boards ----------
  board(body, v, now) {
    const items = (Array.isArray(body?.items) ? body.items : []).slice(0, 200).map(x => { const s = slim(x); return s && { ...s, key: itemKey(s.media), query: clean(x.query, 120) }; }).filter(Boolean);
    if (!items.length) return null;
    if (!this.allow(dayOf(now), 'boards', v, 1)) return null;
    const id = [...crypto.getRandomValues(new Uint8Array(10))].map(b => 'abcdefghjkmnpqrstuvwxyz23456789'[b % 31]).join('');
    this.db.run('insert into boards (id, title, items, created, v) values (?, ?, ?, ?, ?)', id, clean(body.title || 'Board', 80), JSON.stringify(items), now, v);
    this.count(dayOf(now), 'share');
    return id;
  }
  getBoard(id) {
    if (!/^[a-z0-9]{10}$/.test(id)) return null;
    const r = this.one('select title, items, created from boards where id = ?', id);
    return r && { id, title: r.title, items: JSON.parse(r.items), created: r.created };
  }

  // ---------- insights ----------
  insights(now) {
    const since = dayOf(now - 29 * 864e5);
    const series = {};
    for (const r of this.db.all(`select day, kind, sum(n) as n from daily where day >= ? and kind in ('hunt','visitors','pin','open','copy','source','more','image','share','save','ingest','report','unpin') group by day, kind`, since)) {
      (series[r.kind] ||= {})[r.day] = r.n;
    }
    const total = k => Object.values(series[k] || {}).reduce((a, b) => a + b, 0);
    const byName = kind => this.db.all('select name, sum(n) as n from daily where day >= ? and kind = ? group by name order by n desc limit 20', since, kind);
    const card = r => { const it = JSON.parse(r.item); return { key: r.key, title: it.title, url: it.url, source: it.source, media: it.media, pins: r.pins, copies: r.copies, opens: r.opens, imps: r.imps }; };
    const src = this.db.all('select src, imps, pins from srcstats order by pins desc');
    return {
      since, now,
      totals: { hunts: total('hunt'), visitors: total('visitors'), pins: total('pin'), opens: total('open'), copies: total('copy'), sources: total('source'), mores: total('more'), images: total('image'), shares: total('share'), saves: total('save'), indexed: total('ingest'), reports: total('report') },
      series,
      index: this.one('select count(*) as items, sum(trusted) as trusted, sum(hidden) as hidden from items'),
      asks: this.db.all('select ask, n, visitors, results, zero, free, last from asks where visitors >= 3 order by n desc limit 40'),
      gaps: this.db.all('select ask, n, visitors, results, zero from asks where visitors >= 3 and (results < 8 or zero > 0) order by n desc limit 25'),
      unread: this.db.all('select ask, n, visitors from asks where visitors >= 3 and free = 1 order by n desc limit 25'),
      pinned: this.db.all(`select i.key, i.item, s.pins, s.copies, s.opens, s.imps from stats s join items i on i.key = s.key where i.hidden = 0 and (s.pins > 0 or s.copies > 0) order by s.pins * 3 + s.copies * 2 desc limit 36`).map(card),
      sources: src.map(r => ({ src: r.src, imps: r.imps, pins: r.pins, rate: r.imps ? r.pins / r.imps : 0 })),
      weights: sourceWeights(src.map(r => ({ sourceKey: r.src, imps: r.imps, pins: r.pins }))),
      refine: ['near', 'variant', 'product', 'didyoumean', 'suggest', 'state', 'collection', 'system'].map(k => ({ kind: k, top: byName(`refine:${k}`) })),
      pinDepth: byName('pin-pos'),
      pinSources: byName('pin-src'),
    };
  }

  /** Daily upkeep: forget visitor hashes, salts and quotas past yesterday, rare asks past a month, counters past six months. */
  tidy(now) {
    const keep = dayOf(now - 864e5);
    this.db.run('delete from seen where day < ?', keep);
    for (const r of this.db.all(`select k from meta where k like 'salt:%' or k like 'quota:%'`)) {
      const day = r.k.startsWith('salt:') ? r.k.slice(5) : r.k.split(':')[2];
      if (day < keep) this.db.run('delete from meta where k = ?', r.k);
    }
    this.db.run('delete from daily where day < ?', dayOf(now - 180 * 864e5));
    // (An ask fewer than three people made is never shown, and is forgotten after a month.)
    this.db.run('delete from asks where visitors < 3 and last < ?', now - 30 * 864e5);
  }

  /** One request, already routed by the proxy: { method, path, query, body, ip, ua, now }. */
  async handle({ method, path, query = {}, body, ip, ua, now = Date.now() }) {
    if (method === 'GET' && path === '/recall') return { status: 200, body: { keys: query.keys, ...this.recall(query.keys || []) } };
    if (method === 'GET' && path === '/suggest') return { status: 200, body: { items: this.suggest(query.p || '') } };
    if (method === 'GET' && path === '/insights') return { status: 200, body: this.insights(now) };
    if (method === 'GET' && path.startsWith('/boards/')) { const b = this.getBoard(path.slice(8)); return b ? { status: 200, body: b } : { status: 404, body: { error: 'no such board' } }; }
    if (method === 'POST') {
      const v = await this.visitor(ip, ua, now);
      if (path === '/ingest') return { status: 200, body: { taken: this.ingest(body, v, now) } };
      if (path === '/like') { const r = this.like(body?.vec, v, now); return r ? { status: 200, body: r } : { status: 400, body: { error: 'no picture, or today\'s limit reached' } }; }
      if (path === '/signal') return { status: 200, body: { taken: this.signal(body?.events, v, now) } };
      if (path === '/boards') { const id = this.board(body, v, now); return id ? { status: 200, body: { id } } : { status: 400, body: { error: 'nothing to share, or today\'s limit reached' } }; }
    }
    if (method === 'TIDY') { this.tidy(now); return { status: 200, body: { ok: true } }; }
    return { status: 404, body: { error: 'not found' } };
  }
}

/** The Durable Object around the store (SQLite storage, free plan). */
export class Index {
  constructor(ctx) {
    const sql = ctx.storage.sql;
    this.store = new Store({ all: (q, ...a) => sql.exec(q, ...a).toArray(), run: (q, ...a) => { sql.exec(q, ...a); } });
  }
  async fetch(req) {
    const r = await this.store.handle(await req.json());
    return new Response(JSON.stringify(r.body), { status: r.status, headers: { 'content-type': 'application/json' } });
  }
}

export const _test = { dayOf, hash };
