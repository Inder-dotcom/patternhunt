// Weekly: site-scoped Brave searches for every seed phrase across the design platforms in
// lib/platforms.js, merged into data/design.json (older entries are kept for 90 days).
// Budget-aware: core platforms every run, the rest rotate so the free tier is never exceeded.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { images, videos, siteQuery } from '../lib/sources/brave.js';
import { SEARCH_PLATFORMS } from '../lib/platforms.js';

if (!process.env.BRAVE_API_KEY) { console.log('BRAVE_API_KEY not set: design index unchanged.'); process.exit(0); }
const BUDGET = +process.env.DESIGN_BUDGET || 400;           // requests per run
const KEEP_DAYS = 90, MAX_ITEMS = 9000;
const file = new URL('../data/design.json', import.meta.url);
const { phrases } = JSON.parse(readFileSync(new URL('../data/seeds.json', import.meta.url), 'utf8'));

const CORE = ['dribbble.com', 'behance.net', 'pinterest.com'];
const core = SEARCH_PLATFORMS.filter(p => CORE.includes(p.site));
const rest = SEARCH_PLATFORMS.filter(p => !CORE.includes(p.site));
const jobs = [];
for (const ph of phrases) { for (const p of core) jobs.push({ ph, p }); jobs.push({ ph, video: true }); }
const secondary = phrases.flatMap(ph => rest.map(p => ({ ph, p })));
const week = Math.floor(Date.now() / (7 * 864e5));
const room = Math.max(0, BUDGET - jobs.length);
const start = (week * room) % Math.max(1, secondary.length);
for (let i = 0; i < Math.min(room, secondary.length); i++) jobs.push(secondary[(start + i) % secondary.length]);
jobs.splice(BUDGET); // core lanes are capped by the budget too

const prev = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')).items || [] : [];
const byId = new Map(prev.map(i => [i.id, i]));
const now = new Date().toISOString();
const stats = {};
let ok = 0, failed = 0;
for (const j of jobs) {
  const label = j.video ? 'video' : j.p.name;
  try {
    const got = j.video ? await videos(`${j.ph} ui interaction`) : await images(siteQuery(j.ph, j.p));
    for (const it of got) {
      if (!j.video && it.source !== j.p.name) continue; // engine sometimes returns off-site hits
      byId.set(it.id, { ...it, desc: String(it.desc || '').slice(0, 160), seed: j.ph, seenAt: now });
    }
    stats[label] = (stats[label] || 0) + got.length;
    ok++;
  } catch (e) {
    failed++;
    if (failed <= 3) console.log(`  ${label} "${j.ph}": ${e.message}`);
    if (/429|401|403/.test(e.message) && failed > 5) { console.log('Stopping early: quota or key problem.'); break; }
  }
}
const cutoff = Date.now() - KEEP_DAYS * 864e5;
let items = [...byId.values()].filter(i => Date.parse(i.seenAt || now) > cutoff);
if (items.length > MAX_ITEMS) items = items.sort((a, b) => Date.parse(b.seenAt) - Date.parse(a.seenAt)).slice(0, MAX_ITEMS);
writeFileSync(file, JSON.stringify({ builtAt: now, items }));
console.log(`Design index: ${items.length} items (${ok} requests ok, ${failed} failed, ${jobs.length} planned, budget ${BUDGET})`);
for (const [k, v] of Object.entries(stats).sort((a, b) => b[1] - a[1])) console.log(`  ${k}: ${v} results`);
