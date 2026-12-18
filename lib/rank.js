// Ranks live results against the understood ask.
// Text first (instant): every pattern in the ask must be named by the item itself, in its title
// or its context (repo, subreddit, channel), not merely mentioned in passing. Then vision (in the
// browser, as images are checked): does it look like an interface, and like this pattern?
import { norm, NOT_UI, OG_CARD } from './query.js';

const has = (t, p) => p && (t.includes(` ${p} `) || t.includes(` ${p}s `));
const PRIOR = { 'github-pr': 1, 'github-repo': 0.85, platform: 0.9, youtube: 0.75, vimeo: 0.8, reddit: 0.7, feeds: 0.9, 'brave-images': 0.8, 'brave-videos': 0.7, hn: 0.7, arena: 0.8 };
const TEMPLATE = /\b(template|templates|starter|boilerplate|ui kit|kit|freebie|tutorial|course|how to|learn|hacktoberfest|examples?|sample)\b/i;
// Everyday words that are also pattern names ("toast", "card", "map") count only next to UI words.
const AMBIG = new Set(['toast', 'card', 'cards', 'menu', 'map', 'maps', 'chat', 'feed', 'filter', 'filters', 'sheet', 'search', 'form', 'forms', 'tab', 'tabs', 'toggle', 'switch', 'slider', 'footer', 'header', 'hero', 'canvas', 'board', 'profile', 'settings', 'store', 'shop', 'cart', 'wallet', 'music', 'watch', 'timeline', 'posts', 'stories', 'inbox', 'files', 'folders', 'drive', 'booking', 'payment', 'plans', 'pricing', 'graph', 'chart', 'charts', 'schedule', 'console', 'terminal', 'editor', 'comments', 'reviews', 'reading', 'sources', 'citations', 'speech', 'hint', 'spinner', 'loader', 'reorder', 'location', 'fitness', 'workout', 'cells', 'pipeline', 'deals', 'contacts', 'tasks', 'logs', 'monitoring', 'files', 'glass', 'motion', 'animation', 'transition', 'reservation', 'checkout', 'payment', 'purchase', 'portfolio', 'blog', 'docs', 'documentation']);
const UI_CONTEXT = /\b(ui|ux|screen|screens|button|buttons|modal|dialog|view|page|panel|bar|menu|notifications?|popup|pop up|overlay|tab|editor|app|component|components|widget|show|shows|display|animation|animated|design|layout|style|styling|frontend|front end|interface|visual|redesign|dark mode|icon|sidebar|toolbar|picker|preview|dashboard|react|vue|svelte|swiftui|compose|flutter|css|tailwind|figma)\b/i;
const NOT_PRODUCT_UI = /\b(game|gameplay|minecraft|ss13|mod|mods|modpack|server plugin|discord bot)\b/i;

function fields(it) {
  return {
    title: norm(it.title),
    ctx: norm([it.context, ...(it.tags || [])].join(' ')),
    desc: norm(String(it.desc || '').slice(0, 800)),
  };
}

/** Text relevance per slot: 1 title, 0.8 context, 0.45 description, 0 absent. */
function slotLevel(F, slot) {
  let best = 0, term = null;
  for (const t of slot.terms) {
    const v = has(F.title, t) ? 1 : has(F.ctx, t) ? 0.8 : has(F.desc, t) ? 0.45 : 0;
    if (v > best) { best = v; term = t; }
    if (best === 1) break;
  }
  return { v: best, term };
}

/** Returns the item scored (text only), or null if it fails the brief. */
export function score(it, intent, strictness = 'strict') {
  if (!it?.media) return null;
  const F = fields(it);
  const all = F.title + F.ctx + F.desc;
  if (intent.not.some(n => has(all, n))) return null;
  const strict = strictness === 'strict', explore = strictness === 'explore';
  const why = [];
  let rel;
  if (intent.slots.length) {
    const lv = intent.slots.map(s => slotLevel(F, s));
    // Every named pattern present, at least one in the item's own title or context.
    const need = strict ? 0.45 : explore ? 0 : 0.01;
    if (!explore && lv.some(l => l.v < need)) return null;
    if (!explore && !lv.some(l => l.v >= 0.8)) return null;
    if (explore && !lv.some(l => l.v > 0)) return null;
    lv.forEach(l => l.term && why.push(l.term));
    rel = lv.reduce((a, l) => a + l.v, 0) / lv.length;
  } else {
    // Free-form ask: its own words, mostly in the title.
    const w = intent.rest;
    if (!w.length) return null;
    const inTitle = w.filter(x => has(F.title, x) || has(F.ctx, x)).length, any = w.filter(x => has(all, x)).length;
    const need = strict ? Math.max(1, w.length <= 2 ? w.length : w.length - 1) : explore ? 1 : Math.ceil(w.length / 2);
    if (any < need || !inTitle) return null;
    rel = (inTitle + 0.5 * (any - inTitle)) / w.length;
    why.push(...w.filter(x => has(all, x)));
  }
  if (!explore && NOT_UI.test(it.title || '')) return null;
  // A pattern matched only through an everyday word needs UI words around it.
  // (Design platforms only host interface work, so their shots need no such context.)
  if (!explore && !it.native && why.length && why.every(t => AMBIG.has(t)) && !UI_CONTEXT.test(`${it.title} ${it.desc || ''}`)) return null;
  if (strict && NOT_PRODUCT_UI.test(`${it.title} ${it.context || ''}`)) return null;
  const template = TEMPLATE.test(`${it.title} ${it.context || ''}`);
  // A kit or template shot on Dribbble still shows the pattern; elsewhere it's a listing, not the work.
  if (template && strict && !['github-repo', 'platform'].includes(it.sourceKey)) return null;

  let s = 0.12 + 0.48 * rel;
  const modHits = intent.modTerms?.filter(t => has(F.title + F.ctx, t)) || [];
  s += Math.min(0.08, modHits.length * 0.04); why.push(...modHits.slice(0, 2));
  const restHits = intent.slots.length ? intent.rest.filter(w => has(all, w)) : [];
  s += Math.min(0.1, restHits.length * 0.05); why.push(...restHits);
  if (intent.platform && intent.platform.words.some(w => has(all, w))) { s += 0.05; why.push(intent.platform.id); }
  const mt = it.media.type;
  s += mt === 'video' || mt === 'embed' || mt === 'gif' ? 0.1 : 0.02;
  if (intent.media.length && intent.media.some(m => m === mt || (m === 'video' && mt === 'embed'))) s += 0.05;
  s += 0.12 * Math.max(0, Math.min(1, it.pop || 0));
  const age = it.date ? (Date.now() - Date.parse(it.date)) / 864e5 : null;
  if (age != null && !Number.isNaN(age)) s += age < 365 ? 0.05 : age < 1095 ? 0.02 : age > 2190 ? -0.04 : 0;
  s += 0.06 * (PRIOR[it.sourceKey] ?? 0.6);
  if (intent.tier && it.origin === 'Shipped') s += 0.04;
  if (template) s -= 0.08;
  if (mt === 'image' && OG_CARD.test(String(it.media.src).split('?')[0])) s -= 0.1;
  const base = Math.round(100 * Math.max(0, Math.min(1, s)));
  return { ...it, score: base, base, why: [...new Set(why)].slice(0, 5) };
}

/**
 * Folds a vision check into an item's score. v = { ui, match } where ui is P(interface)
 * and match is the image's z-score against the ask's patterns among this hunt's images.
 * Returns null when the image clearly isn't an interface (strict/balanced).
 */
export function withVision(it, v, strictness = 'strict') {
  if (!v) return it;
  if (strictness !== 'explore' && v.ui < (strictness === 'strict' ? 0.4 : 0.25)) return null;
  const m = v.match == null ? 0 : Math.max(-1.5, Math.min(1.5, v.match));
  const adj = 10 * m + (v.ui > 0.8 ? 3 : v.ui < 0.55 ? -8 : 0);
  return { ...it, score: Math.round(Math.max(1, Math.min(99, it.base + adj))), vision: v };
}
