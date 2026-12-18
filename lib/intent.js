// Understands an ask locally (no LLM): which UI patterns it names, on what platform, in what
// style, with which extra words, and turns that into precise search phrasings per source.
import TAX from './taxonomy.js';
import { norm } from './query.js';

const LABELS = [...TAX.patterns.map(p => ({ ...p, kind: 'pattern' })), ...TAX.modifiers.map(m => ({ ...m, kind: 'modifier' }))];
const BY_ID = new Map(LABELS.map(l => [l.id, l]));
const ALIAS = new Map(); // phrase -> label id | { group }
for (const l of LABELS) for (const a of [l.name, l.id.replace(/-/g, ' '), ...l.aliases]) { const k = norm(a).trim(); if (k && !ALIAS.has(k)) ALIAS.set(k, l.id); }
TAX.groups.forEach((g, i) => { for (const a of g.aliases) ALIAS.set(norm(a).trim(), { group: i }); });

const STOP = new Set('a an the and or of for with in on to by from my our your that this these those ui ux design designs designed interface interfaces pattern patterns example examples inspiration inspo best great amazing awesome modern cutting edge grade level top find show me get give some cool beautiful nice good world class state art screen screens idea ideas reference references real implemented shipped interaction interactions like style similar view views page pages app apps component components layout website'.split(' '));
const TIER = new Set(['flagship', 'enterprise', 'premium', 'world class', 'best in class', 'cutting edge', 'top tier', 'high end', 'production']);
const MEDIA = { video: 'video', videos: 'video', gif: 'gif', gifs: 'gif', animated: 'gif', animation: 'gif', image: 'image', images: 'image', screenshot: 'image', screenshots: 'image', shot: 'image', shots: 'image' };
// Platform words narrow where implementations live (GitHub language qualifiers).
const PLATFORM = [
  [/\b(ios|iphone|ipad|swiftui|swift)\b/, { id: 'ios', gh: 'language:swift', words: ['ios', 'swift', 'swiftui', 'iphone'] }],
  [/\b(android|jetpack compose|kotlin)\b/, { id: 'android', gh: 'language:kotlin', words: ['android', 'kotlin', 'compose'] }],
  [/\bflutter\b/, { id: 'flutter', gh: 'language:dart', words: ['flutter', 'dart'] }],
  [/\breact native\b/, { id: 'react-native', gh: 'topic:react-native', words: ['react native', 'react-native', 'expo'] }],
  [/\b(macos|mac app)\b/, { id: 'macos', gh: 'language:swift', words: ['macos', 'mac', 'swift'] }],
];
const MAXW = 4;

export function label(id) { return BY_ID.get(id); }

export function understand(raw) {
  const ask = String(raw || '').slice(0, 300);
  const not = [];
  const rest0 = ask.replace(/(^|\s)-"([^"]+)"/g, (_, s, p) => (not.push(norm(p).trim()), ' ')).replace(/(^|\s)-(\S+)/g, (_, s, w) => (not.push(norm(w).trim()), ' '));
  const text = norm(rest0);
  const toks = text.trim().split(' ').filter(Boolean);
  const slots = [], mods = [], rest = [], media = new Set();
  let tier = false;
  for (let i = 0; i < toks.length;) {
    let hit = null, len = 0, said = '';
    for (let n = Math.min(MAXW, toks.length - i); n > 0 && hit == null; n--) {
      const p = toks.slice(i, i + n).join(' ');
      if (TIER.has(p)) { tier = true; hit = 'tier'; len = n; break; }
      const sing = p.endsWith('s') && p.length > 3 ? p.slice(0, -1) : p;
      for (const k of [p, sing]) if (ALIAS.has(k)) { hit = ALIAS.get(k); len = n; said = k; break; }
    }
    if (hit === 'tier') { i += len; continue; }
    if (hit == null) {
      const t = toks[i++];
      if (MEDIA[t]) media.add(MEDIA[t]);
      else if (!STOP.has(t) && t.length > 1) rest.push(t);
      continue;
    }
    i += len;
    if (typeof hit === 'object') {
      const ids = TAX.groups[hit.group].of;
      if (!slots.some(s => s.ids.join() === ids.join())) slots.push({ ids, said, group: true, gi: hit.group });
    } else if (BY_ID.get(hit).kind === 'pattern') {
      if (!slots.some(s => s.ids.length === 1 && s.ids[0] === hit)) slots.push({ ids: [hit], said });
    } else if (!mods.includes(hit)) mods.push(hit);
  }
  // "ai" + "chat interface" -> AI chat; a named pattern inside a group replaces the group.
  for (const s of slots.filter(x => !x.group)) {
    const ai = `ai-${s.ids[0]}`;
    const g = slots.find(x => x.group && (x.ids.includes(s.ids[0]) || x.ids.includes(ai)));
    if (g) { slots.splice(slots.indexOf(g), 1); if (!g.ids.includes(s.ids[0]) && BY_ID.has(ai)) { s.ids = [ai]; s.said = `${g.said} ${s.said}`; } }
  }
  const platform = PLATFORM.find(([re]) => re.test(text))?.[1] || null;
  // Words for each slot: what the user said first (their vocabulary), then the canonical aliases.
  for (const s of slots) {
    s.names = s.ids.map(id => BY_ID.get(id).name);
    const gs = s.group ? (TAX.groups[s.gi].search || []).map(a => norm(a).trim()) : [];
    s.terms = [...new Set([s.said, ...gs, ...s.ids.flatMap(id => { const l = BY_ID.get(id); return [l.name, ...l.aliases].map(a => norm(a).trim()); })])].filter(Boolean);
  }
  const lead = slots[0];
  // Search phrasings: the lead pattern as the user said it (and its canonical name), plus extra words.
  const alt = lead && !lead.group ? BY_ID.get(lead.ids[0]).aliases[0] : null;
  const extra = rest.filter(w => !platform?.words.includes(w)).slice(0, 2).join(' ');
  const g = lead?.group ? TAX.groups.find(x => x.of.join() === lead.ids.join()) : null;
  const groupPhrases = g ? (g.search || lead.ids.slice(0, 4).map(id => BY_ID.get(id).aliases[0])) : [];
  const phrase = lead ? (lead.group ? groupPhrases[0] : lead.said) : rest.join(' ');
  return {
    ask, slots, mods, rest, not, tier, media: [...media], platform,
    modTerms: [...new Set(mods.flatMap(id => { const l = BY_ID.get(id); return [l.name, ...l.aliases].map(a => norm(a).trim()); }))],
    phrase, alt: alt && alt !== phrase ? alt : null, extra, groupPhrases,
    core: [phrase, slots.slice(1).map(s => s.said).join(' '), extra].filter(Boolean).join(' ').trim(),
  };
}

export function publicIntent(it) {
  return {
    ask: it.ask, tier: it.tier, media: it.media, not: it.not, platform: it.platform?.id || null, rest: it.rest,
    slots: it.slots.map(s => ({ ids: s.ids, said: s.said, names: s.names, group: !!s.group })),
    mods: it.mods.map(id => BY_ID.get(id).name),
  };
}

// Search phrasing for design platforms (Dribbble, Behance): how a designer would title the shot.
const SHORT = { dark: 'dark', glass: 'glassmorphism', minimal: 'minimal', playful: 'playful', premium: '', enterprise: 'saas', mobile: 'mobile app', desktop: 'desktop app', web: 'web' };

export function designQuery(intent) {
  const pats = intent.slots.map(s => s.said).join(' ');
  const plat = intent.platform ? `${intent.platform.id} app` : '';
  const mods = intent.mods.filter(id => !(plat && (id === 'mobile' || id === 'desktop'))).map(id => SHORT[id] ?? BY_ID.get(id)?.aliases?.[0] ?? '').filter(Boolean);
  return [pats || intent.rest.join(' '), plat, ...mods.slice(0, 2), intent.slots.length ? intent.rest.slice(0, 2).join(' ') : '', 'ui']
    .join(' ').replace(/\s+/g, ' ').trim();
}

