// Understands an ask locally (no LLM) by dissecting it:
//  - head: the exact pattern wanted ("suggested prompts", "thinking state"), never just its family
//  - context: where it lives ("… in chat", "… inside the editor")
//  - domain: a family said around it ("ai patterns for …", "onboarding for fintech")
//  - must: the ask's other content words, which results have to carry in strict mode
//  - platform and style leanings, media preferences, excludes
// and turns that into precise search phrasings per source.
import TAX from './taxonomy.js';
import { norm } from './query.js';

const LABELS = [...TAX.patterns.map(p => ({ ...p, kind: 'pattern' })), ...TAX.modifiers.map(m => ({ ...m, kind: 'modifier' }))];
const BY_ID = new Map(LABELS.map(l => [l.id, l]));
const ALIAS = new Map(); // phrase -> label id | { group }
for (const l of LABELS) for (const a of [l.name, l.id.replace(/-/g, ' '), ...l.aliases, ...(l.asks || [])]) { const k = norm(a).trim(); if (k && !ALIAS.has(k)) ALIAS.set(k, l.id); }
TAX.groups.forEach((g, i) => { for (const a of g.aliases) ALIAS.set(norm(a).trim(), { group: i }); });
// Which group a pattern belongs to when that group is scoped (its members only make sense in its domain).
const SCOPE = new Map();
TAX.groups.forEach((g, i) => { if (g.scoped) for (const id of g.of) SCOPE.set(id, i); });
// Domain evidence: a strong word ("ai", "llm", "copilot") or two weaker ones ("assistant" + "model").
const DOMAIN_WORDS = TAX.groups.map(g => Object.assign(new Set(g.domain || []), { strong: new Set(g.strong || g.domain || []) }));
// A family's own one-word names ("ai", "llm", "fintech"): in an ask they set the domain, never the pattern.
const FAMILY = new Set(TAX.groups.filter(g => g.domain).flatMap(g => g.aliases.filter(a => !a.includes(' '))));
// Combos: stems that together mean one pattern, in any order, with only filler words between.
// A stem may list alternatives: ["ai", "edit|fill", "table|spreadsheet"] reads "ai editing table".
const COMBOS = TAX.patterns.flatMap(p => (p.combos || []).map(stems => ({ id: p.id, stems })));
const familyIn = stems => stems.some(s => s.split('|').some(w => FAMILY.has(w)));

const STOP = new Set('a an the and or of for with in on to by from my our your its their that this these those ui ux design designs designed interface interfaces pattern patterns example examples inspiration inspo best great amazing awesome modern cutting edge grade level top find show me get give some cool beautiful nice good world class state art screen screens idea ideas reference references real implemented shipped interaction interactions like style similar view views page pages app apps component components layout website inside within during while when into at across where how what which is are be it as about around'.split(' '));
// Words that describe quality or shape rather than content: never required of a result.
const SOFT = new Set('flow flows experience experiences journey journeys feature features element elements section system systems smooth elegant slick delightful intuitive fluid subtle fast quick responsive accessible sharp ultra super really very gorgeous stunning creative unique innovative clever inspiring fresh new latest trending popular famous ultimate perfect exact exactly specific proper better advanced powerful complex detailed interactive user users people product products tool tools thing things stuff way ways kind type types using use used made built build create creating make want need needs looking look see related based driven powered first native version versions concept concepts option options variation variations case cases study usage good bad clear simple state states mode modes moment moments feel feels feeling vibe vibes look looks looking workflow workflows dense denser compact inspired styled esque aesthetic aesthetics visualization visualizations visualisation visualisations visualize visualise display displays management realtime'.split(' '));
const CTX = new Set(['in', 'inside', 'within', 'on', 'during', 'while', 'when', 'into', 'at', 'for', 'across', 'under', 'throughout']);
// Asking for what's new ("latest ai spreadsheet launches", "new ai tools", "2026"): fresh launches first, never a required word.
const FRESH = new Set(['latest', 'newest', 'fresh', 'recent', 'recently', 'launch', 'launches', 'launched', 'launching', 'trending', 'today', 'upcoming', 'emerging']);
const NEWISH = new Set(['ai', 'app', 'apps', 'product', 'products', 'tool', 'tools', 'startup', 'startups', 'launch', 'launches', 'design', 'designs', 'pattern', 'patterns', 'trend', 'trends', 'saas', 'website', 'websites', 'site', 'sites', 'interface', 'interfaces', 'ui', 'ux', 'feature', 'features', 'ideas', 'inspiration']);
function freshWords(toks) {
  const at = new Set(), year = new Date().getFullYear();
  toks.forEach((t, i) => {
    if (FRESH.has(t) || (t === 'new' && (i === toks.length - 1 || NEWISH.has(toks[i + 1]))) || (/^20\d\d$/.test(t) && +t >= year)) at.add(i);
    else if (['week', 'month', 'year'].includes(t) && ['this', 'last', 'past'].includes(toks[i - 1])) { at.add(i); at.add(i - 1); }
  });
  return at;
}
const REF = new Set(['like', 'inspired', 'similar', 'style', 'styled', 'vibe', 'vibes', 'feel']);
// A look to follow, never a required word. Named before "style" ("palantir style dashboard", "linear-inspired
// settings"), a brand; named after "like", "inspired by", "in the style of", "similar to", anything.
const LOOK_AFTER = new Set(['style', 'styled', 'inspired', 'esque', 'vibe', 'vibes', 'aesthetic']);
const LOOK_LINK = new Set(['by', 'of', 'to', 'after', 'the', 'a', 'an', 'from']);
const LOOK_BEFORE = new Set(['style', 'styled', 'inspired', 'similar', 'vibe', 'vibes', 'feel', 'look', 'looks']);
// Brands a look can be named after: every product the taxonomy knows (its first word, or a plain domain's name),
// and design-led makers it may not list.
// (A maker's name as it writes it, "Palantir", from its products' names; else its site's, "Vercel" for vercel.com.)
const BRAND_SITE = new Map();
const SHIPPED = TAX.patterns.flatMap(p => p.shipped || []).map(e => e.split('|'));
for (const [site, brand] of SHIPPED) {
  const first = brand !== '-' && brand.split(' ')[0], k = first && norm(first).trim();
  if (k && k.length > 2 && !BRAND_SITE.has(k)) BRAND_SITE.set(k, { site, brand: first });
}
for (const [site] of SHIPPED) {
  const labels = site.split('.'), k = labels.length === 2 && labels[0];
  if (k && k.length > 2 && !BRAND_SITE.has(k)) BRAND_SITE.set(k, { site, brand: k[0].toUpperCase() + k.slice(1) });
}
// Patterns that are a whole page: a look for one is the maker's own site, not its design guide.
const PAGE_LOOK = new Set(['landing', 'pricing', 'feature-section', 'footer', 'testimonials', 'portfolio', 'blog', 'product-page', 'checkout', 'scroll', '3d', 'typography', 'navbar']);
const BRANDS = new Set([...BRAND_SITE.keys(), ...'linear raycast vercel arc stripe notion figma framer apple superhuman perplexity claude anthropic chatgpt openai cursor zed warp airbnb spotify duolingo mercury revolut monzo granola readwise attio amie mymind tana loom rive spline runway midjourney krea lovable replit supabase resend posthog palantir nasa google microsoft salesforce ibm atlassian shopify github gitlab uber tesla nike airtable slack discord dropbox teenage nothing'.split(' ')]);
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
const stemOk = (tok, stem) => stem.split('|').some(s => (s.length < 3 ? tok === s : tok.startsWith(s)));

/** A crude stem: "suggestions" -> "suggest", "replies" -> "reply", "processing" -> "process". */
export function stem(w) {
  if (w.length <= 4) return w;
  if (w.endsWith('ies')) return w.slice(0, -3) + 'y';
  for (const s of ['ings', 'ions', 'ing', 'ion', 'ers', 'ed', 'es', 's']) if (w.endsWith(s) && w.length - s.length >= 4) return w.slice(0, -s.length);
  return w;
}

export function label(id) { return BY_ID.get(id); }
export const family = gi => TAX.groups[gi];

/**
 * Multi-word meanings over the whole ask, before single words: alias phrases ("ai processing",
 * "chat input") and combos ("suggestions … chat", any order, only filler between). Longest first,
 * then the one without a family word ("tool calls" over "ai tool"), then tighter, aliases before combos.
 */
function findPhrases(toks) {
  const found = [];
  const dom = ws => ws.some(w => FAMILY.has(w));
  for (let i = 0; i < toks.length; i++) for (let n = 2; n <= Math.min(MAXW, toks.length - i); n++) {
    const p = toks.slice(i, i + n).join(' ');
    if (TIER.has(p)) continue;
    const sing = p.endsWith('s') && p.length > 3 ? p.slice(0, -1) : p;
    const k = [p, sing].find(x => ALIAS.has(x));
    const hit = k && ALIAS.get(k);
    if (hit && (typeof hit === 'object' || BY_ID.get(hit).kind === 'pattern')) found.push({ hit, said: k, at: [...Array(n).keys()].map(j => i + j), lo: i, span: n - 1, n, dom: dom(toks.slice(i, i + n)), alias: 1 });
  }
  for (const c of COMBOS) {
    const cand = c.stems.map(s => toks.map((t, i) => (stemOk(t, s) ? i : -1)).filter(i => i >= 0));
    if (cand.some(l => !l.length)) continue;
    const pick = (k, used) => {
      if (k === cand.length) {
        const lo = Math.min(...used), hi = Math.max(...used);
        const gap = toks.slice(lo, hi + 1).filter((_, j) => !used.includes(lo + j));
        if (gap.length <= 5 && gap.every(t => STOP.has(t))) found.push({ hit: c.id, said: used.slice().sort((x, y) => x - y).map(i => toks[i]).join(' '), at: used, lo, span: hi - lo, n: c.stems.length, dom: familyIn(c.stems), combo: true, alias: 0 });
        return;
      }
      for (const i of cand[k]) if (!used.includes(i)) pick(k + 1, [...used, i]);
    };
    pick(0, []);
  }
  found.sort((a, b) => b.n - a.n || a.dom - b.dom || a.span - b.span || b.alias - a.alias || a.lo - b.lo);
  const taken = new Set(), out = [];
  for (const f of found) if (f.at.every(i => !taken.has(i))) { f.at.forEach(i => taken.add(i)); out.push(f); }
  return { out, taken };
}

export function understand(raw) {
  const ask = String(raw || '').slice(0, 300);
  const not = [];
  const rest0 = ask.replace(/(^|\s)-"([^"]+)"/g, (_, s, p) => (not.push(norm(p).trim()), ' ')).replace(/(^|\s)-(\S+)/g, (_, s, w) => (not.push(norm(w).trim()), ' '));
  const text = norm(rest0);
  const toks = text.trim().split(' ').filter(Boolean);
  const slots = [], mods = [], modSaid = [], restAt = [], media = new Set();
  let tier = false;
  // 1. Multi-word meanings: "ai processing", "suggestions in chat", "thinking indicator".
  const { out: phrases0, taken } = findPhrases(toks);
  for (const f of phrases0) {
    if (typeof f.hit === 'object') {
      const ids = TAX.groups[f.hit.group].of;
      if (!slots.some(s => s.ids.join() === ids.join())) slots.push({ ids, said: f.said, group: true, gi: f.hit.group, at: f.lo });
    } else if (!slots.some(s => s.ids.length === 1 && s.ids[0] === f.hit)) slots.push({ ids: [f.hit], said: f.said, combo: !!f.combo, at: f.lo });
  }
  // 2. Single words (and modifiers, tier words) over what's left; a phrase never spans a taken word.
  for (let i = 0; i < toks.length;) {
    if (taken.has(i)) { i++; continue; }
    let hit = null, len = 0, said = '';
    for (let n = Math.min(MAXW, toks.length - i); n > 0 && hit == null; n--) {
      if ([...Array(n).keys()].some(k => taken.has(i + k))) continue;
      const p = toks.slice(i, i + n).join(' ');
      if (TIER.has(p)) { tier = true; hit = 'tier'; len = n; break; }
      const sing = p.endsWith('s') && p.length > 3 ? p.slice(0, -1) : p;
      for (const k of [p, sing]) if (ALIAS.has(k)) { hit = ALIAS.get(k); len = n; said = k; break; }
    }
    if (hit === 'tier') { i += len; continue; }
    if (hit == null) {
      const t = toks[i];
      if (MEDIA[t]) media.add(MEDIA[t]);
      else if (!STOP.has(t) && t.length > 1) restAt.push({ w: t, at: i });
      i++;
      continue;
    }
    if (typeof hit === 'object') {
      const ids = TAX.groups[hit.group].of;
      if (!slots.some(s => s.ids.join() === ids.join())) slots.push({ ids, said, group: true, gi: hit.group, at: i });
    } else if (BY_ID.get(hit).kind === 'pattern') {
      if (!slots.some(s => s.ids.length === 1 && s.ids[0] === hit)) slots.push({ ids: [hit], said, at: i });
    } else if (!mods.includes(hit)) { mods.push(hit); modSaid.push({ t: said, at: i }); }
    i += len;
  }
  slots.sort((a, b) => a.at - b.at);
  // 2b. Looks to follow: "palantir style dense dashboard" (a brand before "style"), "dashboards like linear",
  //     "inspired by vercel", "in the style of stripe" (the word after). Never required; the brand's own
  //     product pages lead the shipped picks.
  const styleAt = new Set();
  toks.forEach((t, i) => {
    if (taken.has(i) || STOP.has(t) || SOFT.has(t) || ALIAS.has(t) || FRESH.has(t) || MEDIA[t] || t.length < 3 || /^\d+$/.test(t)) return;
    if (LOOK_AFTER.has(toks[i + 1]) && !taken.has(i + 1) && BRANDS.has(t)) { styleAt.add(i); return; }
    let j = i - 1;
    while (j >= 0 && i - j <= 2 && LOOK_LINK.has(toks[j])) j--;
    if (j >= 0 && (toks[j] === 'like' || (j < i - 1 && LOOK_BEFORE.has(toks[j])))) styleAt.add(i);
  });
  const style = [...styleAt].sort((a, b) => a - b).map(i => toks[i]);
  // A product of a scoped family named beside a pattern ("chatgpt style chat interface", "claude search"): the
  // family's own take on the pattern, as "ai" + "chat" is AI chat.
  if (!slots.some(s => s.group && TAX.groups[s.gi].domain)) TAX.groups.forEach((G, gi) => {
    if (!G.prefix || !toks.some(t => DOMAIN_WORDS[gi].strong.has(t))) return;
    for (const s of slots) {
      const own = !s.group && s.ids.length === 1 && `${G.prefix}${s.ids[0]}`;
      if (own && G.of.includes(own) && BY_ID.has(own)) Object.assign(s, { ids: [own], loose: true });
    }
  });
  // 3. Families vs. specifics. A specific pattern inside a family replaces it ("ai patterns for
  //    suggestions in chat" is about suggestions, not AI in general), and so does the family's own
  //    take on a word ("ai" + "chat" = AI chat, "ai" + "feedback" = response feedback, "ai" +
  //    "loading" = thinking state). A family left beside anything else becomes its domain.
  let domain = null;
  for (const g of slots.filter(x => x.group && TAX.groups[x.gi].domain && x.ids.length >= 4)) {
    const G = TAX.groups[g.gi], others = slots.filter(x => x !== g);
    if (!others.length) continue;
    for (const s of others) {
      const inG = s.ids.filter(id => g.ids.includes(id));
      const word = norm(s.said).trim().replace(/ /g, '-'), sing = word.replace(/s$/, '');
      const own = G.prefix && [s.ids.length === 1 && `${G.prefix}${s.ids[0]}`, `${G.prefix}${word}`, `${G.prefix}${sing}`].find(id => id && BY_ID.has(id) && g.ids.includes(id));
      // What the user said ("loading", "feedback") named the family's member only loosely: search by the member's own phrasings.
      if (inG.length && inG.length < s.ids.length) Object.assign(s, { ids: inG, group: inG.length > 1, loose: true });
      else if (!inG.length && own) Object.assign(s, { ids: [own], group: false, loose: true });
    }
    slots.splice(slots.indexOf(g), 1);
    domain = g.gi;
  }
  // A pattern that is "X with AI" takes in X said beside it ("ai filling table cells": the cells
  // are the table's, not a second pattern).
  for (const s of slots.filter(x => x.ids.length === 1 && BY_ID.get(x.ids[0]).covers)) {
    const cov = new Set(BY_ID.get(s.ids[0]).covers);
    for (const o of slots.filter(x => x !== s && x.ids.every(id => cov.has(id)))) slots.splice(slots.indexOf(o), 1);
  }
  // 4. Roles. "empty state in ai chat": empty state is the head, AI chat the context. A slot is
  //    context when a preposition introduces it after another pattern; the rest are heads.
  //    ("empty states for fintech dashboards": the family word between doesn't break that.)
  slots.forEach((s, k) => {
    let j = s.at - 1;
    while (j >= 0 && (['the', 'a', 'an', 'my', 'our', 'your', 'its', 'their'].includes(toks[j]) || FAMILY.has(toks[j]) || SOFT.has(toks[j]))) j--;
    s.role = k > 0 && j >= 0 && CTX.has(toks[j]) ? 'in' : 'head';
  });
  const platform = PLATFORM.find(([re]) => re.test(text))?.[1] || null;
  // Words for each slot: what the user said first (their vocabulary), then canonical names, the
  // phrasings implementations use, and the combos that mean it. "asks" words stay out: too loose.
  for (const s of slots) {
    const L = s.ids.map(id => BY_ID.get(id));
    s.names = L.map(l => l.name);
    s.desc = s.ids.length === 1 ? L[0].desc || null : null;
    // A family's own multi-word names count too ("AI interfaces"); a bare "ai" alone would match anything.
    const gs = s.group && s.gi != null ? [...(TAX.groups[s.gi].search || []), ...TAX.groups[s.gi].aliases.filter(a => a.includes(' '))].map(a => norm(a).trim()) : [];
    const said = s.combo || s.loose || L.some(l => (l.asks || []).map(a => norm(a).trim()).includes(s.said)) ? [] : [s.said];
    s.terms = [...new Set([...said, ...gs, ...L.flatMap(l => [l.name, ...l.aliases, ...(l.find || [])].map(a => norm(a).trim()))])].filter(Boolean);
    // Combos with a domain word ("ai … processing") only read asks; results are matched by the rest.
    s.combos = L.flatMap(l => (l.combos || []).filter(c => !familyIn(c)));
    const scope = s.ids.every(id => SCOPE.has(id)) ? SCOPE.get(s.ids[0]) : null;
    s.needs = scope != null ? scope : null;
    s.needWords = scope != null ? DOMAIN_WORDS[scope] : null;
    if (s.role === 'in' && s.ids.length === 1 && scope != null) {
      const base = BY_ID.get(s.ids[0].slice((TAX.groups[scope].prefix || '').length));
      if (base && base.kind === 'pattern') s.terms = [...new Set([...s.terms, ...[base.name, ...base.aliases].map(a => norm(a).trim())])];
    }
    s.find = s.group ? gs : [...new Set([...said, ...L.flatMap(l => l.find || []), L[0].aliases[0]])].filter(Boolean);
  }
  const freshAt = freshWords(toks);
  // (Freshness words say when, not what: never searched for, never required.)
  const rest = restAt.filter(r => !freshAt.has(r.at)).map(r => r.w);
  // Required words: content words, not quality words, not the platform, not a style reference.
  // (A word the pattern's own names already carry isn't asked twice: "… human-in-the-loop approval".)
  // (But a product the pattern is known for, named beside it, is asked for itself: "Claude ai chat interface"
  // wants Claude's, though an alias, "claude app", carries the name.)
  const brands = new Set(slots.flatMap(s => s.ids.flatMap(id => (BY_ID.get(id)?.shipped || []).map(e => e.split('|')[1] || '')))
    .flatMap(b => norm(b).trim().split(' ')).filter(w => w.length > 2).map(stem));
  // (A family's own names, not every member's: "ai patterns for legal research" still asks for research.)
  const ownNames = s => (s.group && s.gi != null ? [s.said, ...(TAX.groups[s.gi].search || []), ...TAX.groups[s.gi].aliases].map(a => norm(a).trim()) : s.terms);
  const named = new Set(slots.flatMap(s => ownNames(s).flatMap(t => t.split(' ').map(stem))).filter(w => !brands.has(w)));
  const must = restAt.filter(r => !SOFT.has(r.w) && !freshAt.has(r.at) && !styleAt.has(r.at) && !platform?.words.includes(r.w) && !REF.has(toks[r.at - 1]) && !/^\d+$/.test(r.w) && !named.has(stem(r.w)) && !(r.w === 'time' && toks[r.at - 1] === 'real')).map(r => r.w);
  const heads = slots.filter(s => s.role === 'head');
  const lead = heads[0] || slots[0];
  const d = domain != null ? TAX.groups[domain] : null;
  // Search phrasings: the head as implementations title it ("suggested prompts" OR "follow-up questions" …).
  const g = lead?.group ? TAX.groups[lead.gi] : null;
  const groupPhrases = g ? (g.search || lead.ids.slice(0, 4).map(id => BY_ID.get(id).aliases[0])) : [];
  const phrases = lead ? (lead.group ? groupPhrases : lead.find) : [];
  const phrase = phrases[0] || (lead ? lead.said : rest.join(' '));
  const alt = phrases[1] && phrases[1] !== phrase ? phrases[1] : null;
  const extra = must.slice(0, 2).join(' ');
  const ctx = slots.filter(s => s !== lead).map(s => s.find?.[0] || s.said);
  // The family word leads general searches when the phrase doesn't carry it ("ai" + "thumbs up").
  const fam = d || (lead?.needs != null ? TAX.groups[lead.needs] : null);
  const dword = fam && !phrase.split(' ').some(w => FAMILY.has(w)) ? fam.aliases[0] : '';
  return {
    ask, slots, mods, modSaid, rest, must, not, tier, media: [...media], platform, domain, fresh: freshAt.size > 0, style,
    domainWords: domain != null ? DOMAIN_WORDS[domain] : null,
    modTerms: [...new Set(mods.flatMap(id => { const l = BY_ID.get(id); return [l.name, ...l.aliases].map(a => norm(a).trim()); }))],
    phrase, alt, extra, groupPhrases, phrases,
    core: [dword, phrase, ...ctx, extra].filter(Boolean).join(' ').replace(/\s+/g, ' ').trim(),
  };
}

/** The ask as understood, in one line: what the brief promises the results will show. */
const PLATFORM_NAME = { ios: 'iOS', android: 'Android', flutter: 'Flutter', 'react-native': 'React Native', macos: 'macOS' };
function looking(it) {
  const heads = it.slots.filter(s => s.role !== 'in'), ctx = it.slots.filter(s => s.role === 'in');
  if (!heads.length) return null;
  // The pattern's name, and the user's own words for it when they differ ("command palette: cmd k").
  const nm = s => {
    if (s.group) { const G = TAX.groups[s.gi]; return `any ${G.label || s.said} pattern (${s.names.slice(0, 3).join(', ')}${s.names.length > 3 ? ` +${s.names.length - 3}` : ''})`; }
    if (s.synthetic) return s.names[0];
    const n = BY_ID.get(s.ids[0]).name;
    return s.said && !s.combo && !s.loose && !n.toLowerCase().includes(s.said) && !s.said.includes(n.toLowerCase()) ? `${n} (“${s.said}”)` : n;
  };
  const described = heads.length === 1 && heads[0].desc;
  const what = described ? heads[0].desc.replace(/\.$/, '') : heads.map(nm).join(' and ');
  // Everything else the ask said, so nothing in it goes missing from the brief.
  const quals = [
    ...(it.modSaid || []).map(m => m.t).filter(t => !it.platform?.words.includes(t)),
    it.platform ? `for ${PLATFORM_NAME[it.platform.id] || it.platform.id}` : null,
    ctx.length ? `inside ${ctx.map(nm).join(' and ')}` : null,
    it.domain != null && !(heads.length === 1 && heads[0].needs === it.domain) ? `in ${TAX.groups[it.domain].label} products` : null,
    it.must.length ? `showing ${it.must.join(', ')}` : null,
    it.tier ? 'shipped flagship work first' : null,
    styleOf(it).length ? `in the style of ${styleOf(it).map(lookName).join(' and ')}` : null,
    it.fresh ? 'with the last month\'s launches' : null,
  ].filter(Boolean);
  const line = what + (quals.length ? (described ? '; ' : ', ') + quals.join(', ') : '');
  return line[0].toUpperCase() + line.slice(1) + '.';
}

// Every word the taxonomy knows (pattern and family names, aliases, combos), for "did you mean".
let VOCAB = null;
const vocab = () => (VOCAB ||= [...new Set([...ALIAS.keys(), ...COMBOS.flatMap(c => c.stems.flatMap(x => x.split('|')))].flatMap(k => k.split(' ')).filter(w => w.length > 2))]);
/** Edit distance with swaps ("pallete" → "palette" is 1), or max + 1 once it's sure to be over max. */
function dist(a, b, max) {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let p2 = null, p = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const c = [i];
    let low = i;
    for (let j = 1; j <= b.length; j++) {
      c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (p2 && i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) c[j] = Math.min(c[j], p2[j - 2] + 1);
      low = Math.min(low, c[j]);
    }
    if (low > max) return max + 1;
    p2 = p; p = c;
  }
  return p[b.length];
}
/**
 * A misspelt ask's likely meaning ("comand pallete" → "command palette", "onbaording" → "onboarding"): each
 * word the taxonomy doesn't know swapped for the closest one it does (one letter off, two for long words),
 * kept only if the corrected ask names a pattern the typed one didn't. Null otherwise.
 */
export function didYouMean(raw) {
  const ask = norm(String(raw || '').replace(/(^|\s)-\S+/g, ' ')).trim();
  const toks = ask.split(' ').filter(Boolean);
  if (!toks.length || toks.length > 8) return null;
  const V = vocab(), known = new Set(V);
  let changed = false;
  const fixed = toks.map(t => {
    if (t.length < 4 || known.has(t) || STOP.has(t) || SOFT.has(t) || FRESH.has(t) || MEDIA[t] || /\d/.test(t)) return t;
    if (t.endsWith('s') && known.has(t.slice(0, -1))) return t;
    const max = t.length >= 7 ? 2 : 1;
    let best = null, bd = max + 1;
    for (const w of V) { const d = dist(t, w, max); if (d < bd) { bd = d; best = w; } }
    if (!best || bd > max) return t;
    changed = true;
    return best;
  });
  if (!changed) return null;
  const q = fixed.join(' ');
  const heads = i => i.slots.filter(s => s.role !== 'in').map(s => s.ids.join('+')).sort().join('|');
  const was = heads(understand(ask)), now = heads(understand(q));
  return now && now !== was ? q : null;
}

export function publicIntent(it) {
  return {
    looking: looking(it),
    ask: it.ask, tier: it.tier, media: it.media, not: it.not, platform: it.platform?.id || null, rest: it.rest, must: it.must, fresh: !!it.fresh,
    domain: it.domain != null ? TAX.groups[it.domain].label : null,
    slots: it.slots.map(s => ({ ids: s.ids, said: s.said, names: s.names, group: !!s.group, role: s.role, desc: s.desc,
      scoped: s.needs != null ? TAX.groups[s.needs].label : null })),
    mods: it.mods.map(id => BY_ID.get(id).name),
    // The language model's read, when it changed the parser's ("latest ai video editor" is not a code editor).
    reread: !!it.reread, style: styleOf(it).map(lookName),
    products: it.must?.length ? [] : [...new Set(productsFor(it).map(p => p.brand || p.site))].slice(0, 6),
    refine: refinements(it),
    // (A misspelt ask that, spelt right, names a pattern.)
    didYouMean: it.slots.some(s => s.role !== 'in' && !s.loose) ? null : didYouMean(it.ask),
  };
}

/**
 * One click to a sharper search, so nobody has to think up the next one: for a family ask ("ai patterns"),
 * each of its patterns; for one pattern, the others of its family (the closest family first), the same
 * pattern on mobile, on desktop or in dark mode, and the pattern as the products known for it ship it
 * (searched with the product's name, which strict then requires). [{ kind: near | variant | product, text, q }]
 */
export function refinements(it) {
  const head = it.slots.find(s => s.role !== 'in') || it.slots[0];
  if (!head) return [];
  const phrase = id => { const p = BY_ID.get(id); return p ? (p.design || p.name).toLowerCase() : null; };
  const out = [], seen = new Set([plain(it.ask)]);
  const add = (kind, text, q) => { const k = plain(q); if (!text || !k || seen.has(k)) return; seen.add(k); out.push({ kind, text, q }); };
  const mine = new Set(head.group ? [] : head.ids);
  const near = head.group ? head.ids : TAX.groups.filter(g => g.of.some(id => mine.has(id))).sort((a, b) => a.of.length - b.of.length).flatMap(g => g.of);
  for (const id of near) if (!mine.has(id) && out.length < (head.group ? 8 : 6)) add('near', phrase(id), phrase(id));
  const base = String(it.ask || '').trim(), mods = new Set(it.mods);
  if (!it.platform && !['mobile', 'desktop', 'web'].some(m => mods.has(m))) { add('variant', 'on mobile', `${base} mobile`); add('variant', 'on desktop', `${base} desktop`); }
  if (!mods.has('dark')) add('variant', 'dark mode', `${base} dark mode`);
  if (!it.must?.length) {
    const what = head.group ? head.said : phrase(head.ids[0]) || head.said;
    for (const b of [...new Set(productsFor(it).map(p => p.brand).filter(Boolean))].slice(0, 6)) add('product', b, `${b} ${what}`);
  }
  return out;
}

/** The products known for the ask's pattern: the taxonomy's own list, or else the language model's. */
export function productsFor(intent) {
  const head = intent.slots.find(s => s.role !== 'in') || intent.slots[0];
  if (!head) return [];
  const lists = head.ids.map(id => BY_ID.get(id)?.shipped || []).filter(l => l.length);
  const all = [];
  for (let k = 0; lists.some(l => k < l.length); k++) for (const l of lists) if (l[k] && !all.includes(l[k])) all.push(l[k]);
  let named = all.map(e => { const [site, brand, feature] = e.split('|'); return { site, brand: brand === '-' ? null : brand, feature }; });
  // A look the ask names ("palantir style dashboard"): that maker's own pages first, or its site for the pattern.
  const look = styleOf(intent).map(plain);
  if (look.length && !intent.picks?.length) {
    const labels = p => p.site.split('.');
    const mine = p => look.some(w => plain(p.brand || '').split(' ')[0] === w || (labels(p).length === 2 && labels(p)[0] === w));
    const lead = named.filter(mine);
    const L = head.ids.length === 1 ? BY_ID.get(head.ids[0]) : null;
    const made = lead.length || !L ? [] : look.map(w => BRAND_SITE.get(w)).filter(Boolean)
      .map(b => ({ site: PAGE_LOOK.has(L.id) ? b.site.split('.').slice(-2).join('.') : b.site, brand: b.brand, feature: L.name }));
    named = [...lead, ...made, ...named.filter(p => !lead.includes(p))];
  }
  return named.length ? named : (intent.picks || []);
}

const lookName = w => BRAND_SITE.get(plain(w))?.brand || w;
/** The looks an ask names (parser's "palantir style", or the language model's), never required of a result. */
export function styleOf(intent) {
  return intent?.brief?.style?.length ? intent.brief.style : intent?.style || [];
}

const plain = x => norm(x || '').trim();
// Words every interface has: a name made of these alone ("card toggle") says nothing about the pattern.
const GENERIC = new Set('card cards toggle toggles switch button buttons menu list screen page view panel modal bar field input form table tab tabs icon item items row rows column columns animation animated ui ux app design component section block box widget control controls element feature option options settings top bottom side left right new'.split(' '));
// How good it should be, never what it is ("premium settings page" names a settings page).
const CRAFT = new Set('premium beautiful clean modern minimal minimalist polished slick sleek delightful elegant stunning gorgeous luxury luxurious refined'.split(' '));
// The screen a detail lives on is searchable ("card details screen"); a place on a screen ("top of list") isn't.
const SCREENISH = /\b(screens?|pages?|views?|details|settings|forms?|dashboards?|panels?|modals?|sheets?|editors?|flows?|checkout|inbox|feed|profile|home|onboarding|sidebar|app)\b/;
/** The ask's content words beyond the pattern's own names, its platform and its style ("mobile banking card freeze toggle" → banking). */
function context(intent, own, refs) {
  const toks = norm(intent.ask).trim().split(' ').filter(Boolean), fresh = freshWords(toks);
  const kept = new Set([...(intent.modSaid || []).flatMap(m => m.t.split(' ')), ...(intent.platform?.words || [])]);
  return toks.filter((t, i) => t.length > 2 && !STOP.has(t) && !SOFT.has(t) && !fresh.has(i) && !refs.has(t) && !kept.has(t) && !own.has(stem(t)));
}
/**
 * How many of the ask's own words a reading accounts for: the parser's patterns (b = null), or the model's
 * pattern, names and picture. Words the parser read as style, platform, family or media stay read either way.
 * The model's read wins only by accounting for more ("latest ai video editor": video + editor, not editor).
 */
function explains(intent, b, refs) {
  const toks = norm(intent.ask).trim().split(' ').filter(Boolean);
  const fresh = freshWords(toks);
  const kept = new Set([...(intent.modSaid || []).flatMap(m => m.t.split(' ')), ...(intent.platform?.words || []), ...FAMILY].map(stem));
  const ask = new Set(toks.filter((t, i) => !STOP.has(t) && !SOFT.has(t) && !fresh.has(i) && !refs.has(t) && !kept.has(stem(t))).map(stem));
  const said = b ? [b.pattern, ...(b.also || []), b.show || ''] : intent.slots.map(s => s.said || '');
  const got = new Set(said.flatMap(x => norm(x).trim().split(' ')).map(stem));
  return [...ask].filter(w => got.has(w)).length;
}
/**
 * Folds the language model's read of the ask into the parser's. Where the parser read nothing, or the
 * model says its read is not exactly the pattern asked for, the model's pattern becomes the head: matched by
 * the model's names for it, and (where a search wrote the description) by its evidence words outside the
 * search's own words. A style reference ("like Linear") is never required. The model's products stand in
 * for the taxonomy's where it lists none.
 */
export function withBrief(intent, b) {
  if (!b?.pattern) return intent;
  const it = { ...intent, brief: b, slots: intent.slots.map(s => ({ ...s, terms: [...(s.terms || [])] })) };
  const refs = new Set((b.style || []).flatMap(x => plain(x).split(' ')).filter(Boolean));
  const names = [...new Set([b.pattern, ...(b.also || [])].map(plain).map(t => t.split(' ').filter(w => !CRAFT.has(w)).join(' ')).filter((t, k) => t.length > 2 && (k === 0 ? t.includes(' ') || !GENERIC.has(t) : t.split(' ').some(w => !GENERIC.has(w) && !STOP.has(w)))))];
  // (The model's own pattern stays even in plain words, "settings page"; its other names must say more than that.)
  if (!names.length) return intent;
  const own = new Set(names.flatMap(t => t.split(' ')).map(stem));
  // (Interactions no product page shows, like pull to refresh, aren't searched on product sites.)
  it.picks = b.documented === false ? [] : (b.products || []).filter(p => p.site && p.brand && p.feature);
  // The parser split one pattern into pieces ("card" + "toggle" for "card freeze toggle") when the model's
  // pattern holds two or more of its patterns' names: the model's read wins then, whatever it says of the parser's.
  const mine = new Set(norm(b.pattern).trim().split(' ').map(stem));
  const merged = intent.slots.filter(s => norm(s.said || '').trim().split(' ').filter(w => w && !STOP.has(w)).every(w => mine.has(stem(w)))).length;
  const mx = explains(intent, b, refs), px = explains(intent, null, refs);
  if (!it.slots.length || (b.parser_ok === false && mx > px) || (merged >= 2 && mx >= px)) {
    // Evidence words in every form a description uses ("clip", "clips").
    const ev = new Set((b.evidence || []).map(plain).filter(w => w && !w.includes(' ') && !own.has(stem(w))).flatMap(w => [w, w.endsWith('s') ? w : `${w}s`, stem(w)]));
    // The family the ask named inside a phrase the model re-read ("ai video …"): still the ask's domain.
    if (it.domain == null) {
      const said = new Set(norm(intent.ask).trim().split(' '));
      const gi = intent.slots.map(s => s.needs).find(n => n != null && TAX.groups[n].aliases.some(a => FAMILY.has(a) && said.has(a)));
      if (gi != null) Object.assign(it, { domain: gi, domainWords: DOMAIN_WORDS[gi] });
    }
    // Its short names also count in any word order, close together ("freeze card" ~ "Freeze your card").
    const combos = names.map(t => t.split(' ').filter(w => !STOP.has(w) && w.length > 1).map(stem)).filter(c => c.length >= 2 && c.length <= 3)
      .filter((c, k, all) => all.findIndex(x => x.join() === c.join()) === k);
    it.slots = [{
      ids: [], said: names[0], names: [b.pattern], desc: b.show || null, terms: names, combos, find: names.slice(0, 3),
      role: 'head', at: 0, synthetic: true, design: plain(b.search) || null, where: SCREENISH.test(plain(b.where)) ? plain(b.where) : null, needs: null,
      // Only a description written for the search needs the evidence: a title or a page names the pattern itself.
      needWords: ev.size >= 4 ? Object.assign(ev, { strong: new Set() }) : null, echoOnly: true,
      // A title naming it in a name of the model's own ("lock card"), or in loose order ("lock … card"), needs one
      // of the ask's other words or the screen's ("banking", "account") beside it, or two evidence words (stems);
      // the ask's own words in a name ("freeze card") need nothing more.
      near: new Set([...context(intent, own, refs), ...plain(b.where).split(' ')].filter(w => w && !STOP.has(w) && !GENERIC.has(w) && !SCREENISH.test(w)).flatMap(w => [w, stem(w)])),
      evidence: ev,
      asked: new Set(norm(intent.ask).trim().split(' ').filter(Boolean)),
    }];
    it.reread = true;
    it.must = intent.must.filter(w => !own.has(stem(w)) && !refs.has(w));
    // "video editor" names the pattern; it isn't asking for videos.
    it.media = intent.media.filter(m => !names.some(t => t.split(' ').includes(m)));
    it.phrase = names[0]; it.alt = names[1] || null; it.phrases = names; it.groupPhrases = [];
    const fam = it.domain != null && !names[0].split(' ').some(w => FAMILY.has(w)) ? TAX.groups[it.domain].aliases[0] : '';
    it.core = [fam, names[0], it.must.slice(0, 2).join(' ')].filter(Boolean).join(' ').replace(/\s+/g, ' ').trim();
  } else {
    // The same pattern: the model's other multi-word names for it count too (single words are too loose).
    const head = it.slots.find(s => s.role !== 'in') || it.slots[0];
    if (b.parser_ok === true) head.terms = [...new Set([...head.terms, ...names.filter(t => t.includes(' '))])];
    it.must = intent.must.filter(w => !refs.has(w));
  }
  return it;
}

/** The pattern alone, as plainly as it's named ("command palette", "ai chat suggested prompts"):
 *  literal image search finds most with the fewest words. */
export function bareQuery(intent) {
  if (!intent.slots.length) return (intent.must.length ? intent.must : intent.rest).slice(0, 3).join(' ');
  const named = s => {
    const G = s.group && s.gi != null ? TAX.groups[s.gi] : null;
    if (G) return G.domain ? `${G.aliases[0]} interface` : s.said;
    const L = s.ids.length === 1 ? BY_ID.get(s.ids[0]) : null;
    return L && (s.combo || s.loose || !s.terms.includes(s.said)) ? L.design || L.aliases[0] : s.said;
  };
  // In the ask's own order: "saas pricing page", "empty state dashboard", "dark mode command palette".
  let p = [...intent.slots.map(s => ({ at: s.at ?? 0, t: s.role === 'in' ? s.said : named(s) })), ...(intent.modSaid || [])]
    .sort((a, b) => a.at - b.at).map(x => x.t).join(' ');
  const head = intent.slots.find(s => s.role !== 'in') || intent.slots[0];
  const fam = intent.domain ?? head.needs ?? null;
  if (fam != null && !p.split(' ').some(w => FAMILY.has(w))) p = `${TAX.groups[fam].aliases[0]} ${p}`;
  const ws = [p, intent.platform?.id, intent.must[0]].filter(Boolean).join(' ').replace(/\be commerce\b/g, 'ecommerce').split(/\s+/);
  return ws.filter((w, i) => ws.indexOf(w) === i).join(' ');
}

// Search phrasing for design platforms (Dribbble, Behance): how a designer would title the shot.
const SHORT = { dark: 'dark', glass: 'glassmorphism', minimal: 'minimal', playful: 'playful', premium: '', enterprise: 'saas', mobile: 'mobile app', desktop: 'desktop app', web: 'web' };

export function designQuery(intent) {
  // The user's phrase when it is a real name for the pattern; otherwise how designers title it.
  const name = s => {
    if (s.group && s.gi != null && TAX.groups[s.gi].domain) return `${TAX.groups[s.gi].aliases[0]} interface`;
    const d = s.ids.length === 1 ? BY_ID.get(s.ids[0]).design : null;
    return d && (s.combo || s.loose || !s.terms.includes(s.said) || !s.said.includes(' ')) ? d : s.said;
  };
  let pats = intent.slots.map(name).join(' ');
  const fam = intent.domain ?? intent.slots.find(s => s.role === 'head')?.needs ?? null;
  if (fam != null && !pats.split(' ').some(w => FAMILY.has(w))) pats = `${TAX.groups[fam].aliases[0]} ${pats}`;
  const plat = intent.platform ? `${intent.platform.id} app` : '';
  const mods = intent.mods.filter(id => !(plat && (id === 'mobile' || id === 'desktop'))).map(id => SHORT[id] ?? BY_ID.get(id)?.aliases?.[0] ?? '').filter(Boolean);
  const words = [pats || intent.rest.join(' '), plat, ...mods.slice(0, 2), intent.slots.length ? intent.rest.slice(0, 2).join(' ') : '', 'ui'].join(' ').split(/\s+/).filter(Boolean);
  return words.filter((w, i) => (!STOP.has(w) || ['ui', 'interface', 'app'].includes(w)) && !words.slice(0, i).some(x => stem(x).startsWith(stem(w)) || stem(w).startsWith(stem(x)))).join(' ');
}
