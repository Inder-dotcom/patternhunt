// Ranks live results against the understood ask.
// Text first (instant): every pattern in the ask must be named by the item itself, in its title
// or its context (repo, subreddit, channel), not merely mentioned in passing. Then vision (in the
// browser, as images are checked): does it look like an interface, and like this pattern?
import { norm, NOT_UI, OG_CARD } from './query.js';
import { stem, styleOf } from './intent.js';

const has = (t, p) => p && (t.includes(` ${p} `) || t.includes(` ${p}s `));
// Pattern names that are also verbs ("add the ability to toggle columns", "switch to the new API"): said as a
// verb, they name no component. Plurals, a noun after ("toggle button") or a word before that isn't a verb's
// cue ("visibility toggle") make them the component.
const VERBISH = new Set(['toggle', 'switch']);
const VERB_CUE = new Set(['to', 'can', 'cannot', 'could', 'will', 'would', 'should', 'longer', 'and', 'or', 'also', 'fix', 'feat', 'chore', 'refactor', 'perf']);
const NOUN_AFTER = new Set(['switch', 'switches', 'button', 'buttons', 'component', 'components', 'control', 'controls', 'animation', 'animations', 'style', 'styles', 'design', 'group', 'state', 'states', 'ui', 'icon', 'icons', 'widget']);
function asNoun(text, w) {
  const t = text.trim().split(' ');
  return t.some((x, i) => (x === w || x === `${w}s` || x === `${w}es`) && (x !== w || NOUN_AFTER.has(t[i + 1]) || !(i === 0 || VERB_CUE.has(t[i - 1]))));
}
/** The text says the term as the pattern (not "to toggle the sidebar"). */
const said = (t, p) => has(t, p) && (!VERBISH.has(p) || asNoun(t, p));
// How curated a source is: screens from shipped apps and award galleries first, designers' boards
// and shots next, developers' screenshots after, the open web last.
const PRIOR = {
  library: 1, gallery: 1, flagship: 1, demo: 1, system: 0.95, 'ai-system': 0.95, 'motion-system': 0.9, arena: 0.9, motion: 0.9, board: 0.85, platform: 0.85, kit: 0.8, launch: 0.8, feeds: 0.7, vimeo: 0.6, youtube: 0.5, 'brave-images': 0.5,
  'brave-videos': 0.45, reddit: 0.4, web: 0.35, 'github-pr': 0.3, hn: 0.3, 'github-repo': 0.2,
};
const TEMPLATE = /\b(template|templates|starter|boilerplate|ui kit|kit|freebie|tutorial|course|how to|learn|hacktoberfest|examples?|sample)\b/i;
// Everyday words that are also pattern names ("toast", "card", "map") count only next to UI words.
const AMBIG = new Set(['table', 'tables', 'toast', 'card', 'cards', 'menu', 'map', 'maps', 'chat', 'feed', 'filter', 'filters', 'sheet', 'search', 'form', 'forms', 'tab', 'tabs', 'toggle', 'switch', 'slider', 'footer', 'header', 'hero', 'canvas', 'board', 'profile', 'settings', 'store', 'shop', 'cart', 'wallet', 'music', 'watch', 'timeline', 'posts', 'stories', 'inbox', 'files', 'folders', 'drive', 'booking', 'payment', 'plans', 'pricing', 'graph', 'chart', 'charts', 'schedule', 'console', 'terminal', 'editor', 'comments', 'reviews', 'reading', 'sources', 'citations', 'speech', 'hint', 'spinner', 'loader', 'reorder', 'location', 'fitness', 'workout', 'cells', 'pipeline', 'deals', 'contacts', 'tasks', 'logs', 'monitoring', 'files', 'glass', 'motion', 'animation', 'transition', 'reservation', 'checkout', 'payment', 'purchase', 'portfolio', 'blog', 'docs', 'documentation']);
const UI_CONTEXT = /\b(ui|ux|screen|screens|button|buttons|modal|dialog|view|page|panel|bar|menu|notifications?|popup|pop up|overlay|tab|editor|app|component|components|widget|show|shows|display|animation|animated|design|layout|style|styling|frontend|front end|interface|visual|redesign|dark mode|icon|sidebar|toolbar|picker|preview|dashboard|react|vue|svelte|swiftui|compose|flutter|css|tailwind|figma)\b/i;
// Titles that read as interface work vs. plumbing: a nudge, not a gate (plumbing PRs still carry screenshots).
const UI_TITLE = /\b(ui|ux|show|shows|showing|display|displays|render|renders|design|redesign|restyle|style|styling|animation|animate|animated|visual|visuals|layout|indicator|panel|button|buttons|chip|chips|polish|revamp|refine|new)\b/i;
const PLUMBING = /\b(preserve|strip|refactor|chore|bump|deps|dependency|dependencies|tests?|migrate|migration|schema|serialize|parse|parser|signed|api|endpoint|backend|server|sdk|env|config|typo|lint|ci|tools for)\b/i;
// A described picture of a physical thing ("a sculptural AI table beneath pendant lights") isn't interface work.
const PHYSICAL = /\b(furniture|dining|sofa|armchair|lamp|pendant lights?|interior design|living room|bedroom|sculpture|sculptural|packaging|bottle|t-?shirt|mug|business cards?|signage|storefront|tattoo|jewelry|sneakers?|a (man|woman|person|girl|boy) (sits|stands|sitting|standing|holds|holding|wearing)|wooden|plant-filled|microphone|portrait of)\b/i;
// A product shot: a person holding a phone that shows the app ("A person holds a smartphone displaying the N26 app…").
const DEVICE = /\b(smartphones?|phones?|iphones?|tablets?|ipads?|laptops?|monitors?|screens?)\b/i;
const SCREEN_WORDS = /\b(interface|ui|screen|app|dashboard|website|web page|landing page|platform|software|tool|panel|modal|sidebar|table view|spreadsheet)\b/i;
const NOT_PRODUCT_UI = /\b(game|gameplay|minecraft|ss13|mod|mods|modpack|server plugin|discord bot)\b/i;

// Some asks are for a small control that is shot on its own, on a plain background (a toggle, a slider, a
// thinking indicator): there an icon-like picture can be the pattern. Others are for a glow, an orb or
// motion (a voice orb, a 3D or glass style): there an abstract render can be. Everywhere else they're not
// interface work. (Shared with the vision check, so a caption and a picture are judged alike.)
const SMALL = new Set(['toggle', 'slider', 'color-picker', 'loader', 'skeleton', 'tooltip', 'toast', 'notifications', 'date-picker', 'stepper', 'tabs', 'tab-bar', 'breadcrumbs', 'popover', 'microinteraction', 'cursor-effect', 'widget', 'design-system', 'typography', 'ai-loading', 'ai-voice', 'pagination', 'context-menu']);
const ORBY = new Set(['ai-loading', 'ai-voice', 'motion', '3d', 'microinteraction', 'cursor-effect', 'loader', 'spatial', 'scroll', 'glass']);
const SMALL_WORDS = /\b(toggles?|switch(es)?|buttons?|sliders?|checkbox(es)?|radios?|icons?|loaders?|spinners?|badges?|chips?|tooltips?|toasts?|indicators?|knobs?|steppers?)\b/i;
const ORBY_WORDS = /\b(orbs?|blobs?|gradients?|glow(ing)?|glass(morphism)?|3d|animations?|animated|motion|aura|voice|shaders?|particles?)\b/i;
// Asks about code (an editor, a terminal, a diff): there a text-dense picture may be the pattern.
const CODEY = new Set(['code-editor', 'terminal', 'diff', 'devtools', 'node-editor', 'docs', 'notebook', 'query-editor', 'log-explorer', 'ai-trace']);
// Patterns that are pages themselves, where a marketing-style picture (a big headline, a call to action) can be
// the pattern: websites, and the screens that greet, sell to or sign up a visitor.
const PAGEY = new Set(['landing', 'feature-section', 'pricing', 'footer', 'testimonials', 'portfolio', 'blog', 'scroll', '3d', 'cursor-effect',
  'typography', 'navbar', 'docs', 'motion', 'onboarding', 'signup', 'login', 'empty-state', 'error-page', 'product-page', 'design-system', 'checkout']);
/**
 * Exact, not partial: how much more a picture may look like a product's landing page than like the asked
 * pattern (cosine, MobileCLIP) before it counts as the product's marketing page rather than the pattern.
 * Measured on cached hunts (AI chat, toggle, onboarding): every result past it that didn't also clearly look
 * like the pattern (z < 0.5) was a hero, a homepage or another screen; no exact match was past it.
 */
export const PAGE_GAP = 0.012;
const shapes = new WeakMap();
/**
 * Is the ask itself a small control ({ small }), a glow, orb or motion ({ orby }) or code ({ codey })?
 * A family ask ("AI interfaces") is about the family's screens: its members' exemptions don't carry over.
 * (Takes the ranking's intent, mods as ids, or the page's, mods as names.)
 */
export function shapeOf(intent) {
  if (!intent) return { small: false, orby: false, codey: false, pagey: false };
  if (shapes.has(intent)) return shapes.get(intent);
  const own = (intent.slots || []).filter(s => !s.group);
  const ids = own.flatMap(s => s.ids || []), said = own.map(s => `${s.said || ''} ${(s.names || []).join(' ')}`).join(' ');
  const r = {
    small: ids.some(id => SMALL.has(id)) || SMALL_WORDS.test(said),
    orby: ids.some(id => ORBY.has(id)) || ORBY_WORDS.test(said) || (intent.mods || []).some(m => ORBY.has(m) || ORBY_WORDS.test(m)),
    codey: (intent.slots || []).some(s => (s.ids || []).some(id => CODEY.has(id))),
    // (A website ask, or a pattern that is a page: no landing-page test.)
    pagey: (intent.slots || []).some(s => (s.ids || []).some(id => PAGEY.has(id))) || (intent.mods || []).some(m => m === 'web' || m === 'Web') || intent.brief?.surface === 'web',
  };
  shapes.set(intent, r);
  return r;
}
// The vision check's "not an interface" prompts that are sometimes the pattern itself.
const CODE_PROMPT = /source code|terminal/; // (Not /log/: that also matches "a logo".)
const ICON_PROMPTS = new Set(['an app icon', 'a single icon on a plain background', 'a grid of icons', 'a 3D icon']);
const ABSTRACT_PROMPTS = new Set(['an abstract gradient', 'a glowing orb', 'an abstract 3D render', 'an abstract colorful shape']);
// Where designers put the work, a text-dense picture is a text-dense interface (a command palette, a table), not code.
const DESIGNED = new Set(['library', 'gallery', 'platform', 'board', 'arena', 'flagship']);
/**
 * Does this "not an interface" prompt of the vision check count against a picture from this source, for
 * this ask? Code doesn't, on design sources or for code asks; an icon doesn't, for a small control (a
 * toggle shot on its own); an abstract render doesn't, for a glow, an orb or motion. Portraits never pass.
 */
export function counts(prompt, intent, sourceKey) {
  const sh = shapeOf(intent);
  return !((CODE_PROMPT.test(prompt) && (sh.codey || DESIGNED.has(sourceKey))) || (sh.small && ICON_PROMPTS.has(prompt)) || (sh.orby && ABSTRACT_PROMPTS.has(prompt)));
}
// (String.raw: in a plain template, \b would be a backspace and the pattern would never match.)
// What a caption says the picture is, from its first words ("A smiling woman…", "A 3D icon of…", "A glowing orb…").
const LEAD = String.raw`^(?:the image (?:shows|features|depicts|displays) |this is |here is )?(?:an? |the |two |three |several |four )?`;
const PERSON_SUBJECT = new RegExp(String.raw`${LEAD}(?:close-up (?:portrait |photo )?of (?:an? )?)?(?:(?:smiling|young|elderly|middle-aged|bearded|stylish|confident|happy|serious|professional|blond|blonde|dark-haired|curly-haired|red-haired|black-and-white|cinematic|studio|candid|stylized|ai-generated|realistic)[ ,-]+)*(?:portraits?|headshots?|selfies?|man|woman|men|women|girl|boy|person|people|couple|child|children|fashion model|crowd|group of (?:people|friends|colleagues|women|men))\b`, 'i');
const ICON_SUBJECT = new RegExp(String.raw`${LEAD}(?:(?:minimalist|flat|3d|glossy|colorful|gradient|simple|stylized|rounded|square|circular|black|white|purple|blue|green|red|orange|pink|yellow|line|outline|filled|set of|collection of|grid of|series of)[ ,-]+)*(?:app icons?|icons?|icon set|logos?|logotype|wordmark|emojis?|stickers?|symbol)\b`, 'i');
const ABSTRACT_SUBJECT = new RegExp(String.raw`${LEAD}(?:(?:glowing|abstract|colorful|vibrant|soft|blurred|blurry|holographic|iridescent|translucent|swirling|3d|minimalist|pastel|neon|purple|blue|pink|gradient|luminous|futuristic)[ ,-]+)*(?:orbs?|spheres?|blobs?|gradients?|swirls?|render(?:ing)? of (?:an? )?(?:abstract|glowing)|abstract (?:shapes?|art|artwork|composition|render|background|pattern|form)|wallpaper)\b`, 'i');
/** A caption whose picture is a person, an icon or an abstract render, with no screen in sight (unless that's the ask). */
export function offScreen(desc, shape = {}) {
  const first = String(desc || '').split(/(?<=[.!?])\s/)[0].slice(0, 240);
  if (!first) return false;
  if (SCREEN_WORDS.test(first.replace(/\bapp icons?\b/gi, 'icon')) || DEVICE.test(first)) return false;
  return PERSON_SUBJECT.test(first) || (!shape.small && ICON_SUBJECT.test(first)) || (!shape.orby && ABSTRACT_SUBJECT.test(first));
}
// Sources that hold design work: a described picture there that names the pattern only in the search's
// words may still be it (popular patterns are named that way); the vision check has the last word.
const VOUCHABLE = new Set(['library', 'gallery', 'platform', 'board', 'kit', 'motion', 'system', 'motion-system']);

// A description written for the search repeats its words ("an AI table UI displays…" for "ai table ui",
// whatever the picture shows). Runs of two or more of the search's own words are that echo: no evidence.
const LINK = new Set(['a', 'an', 'the', 'of', 'in', 'for', 'with', 'and', 'to', 'on', 'by']);
export function unechoed(words, queries) {
  const q = new Set(queries.flatMap(x => norm(x).split(' ')).filter(w => w && !LINK.has(w)).map(stem));
  const is = w => q.has(stem(w));
  const keep = words.map(() => true);
  for (let i = 0; i < words.length;) {
    if (!is(words[i])) { i++; continue; }
    let j = i, n = 0;
    while (j < words.length && (is(words[j]) || (LINK.has(words[j]) && j + 1 < words.length && is(words[j + 1])))) { if (is(words[j])) n++; j++; }
    if (n >= 2) for (let k = i; k < j; k++) keep[k] = false;
    i = j;
  }
  return words.filter((_, k) => keep[k]);
}
const split = t => t.split(' ').filter(Boolean);

function fields(it) {
  const F = {
    title: norm(it.title),
    ctx: norm([it.context, ...(it.tags || [])].join(' ')),
    desc: norm(`${String(it.desc || '').slice(0, 800)} ${it.near || ''}`),
  };
  // A description of the image itself ("A Notion interface displays a command palette…") is as
  // good as a title: it says what the picture shows.
  if (it.described) F.title = norm(`${it.title} ${String(it.desc || '').slice(0, 500)}`);
  F.words = split(F.title + F.ctx + F.desc);
  F.set = new Set(F.words);
  // Labels a description quotes ("a “Lock my card” button") are words read off the picture itself.
  F.quoted = norm((String(it.desc || '').slice(0, 800).match(/["“”«»]([^"“”«»]{2,60})["“”«»]/g) || []).join(' · '));
  // What the item shows beyond the search's own words: its context and page, its labels, and the description less its echo.
  if (it.described && it.echo?.length) {
    const told = unechoed(split(norm(String(it.desc || '').slice(0, 800))), it.echo);
    // (The page's own title and the picture's alt text were written by their authors, not for the search.)
    const words = [...split(F.ctx), ...split(norm(it.near || '')), ...split(norm(it.product?.said || '')), ...split(F.quoted), ...told,
      ...split(norm(it.pageTitle || '')), ...split(norm(it.alt || ''))];
    F.real = { words, set: new Set(words) };
  } else F.real = F;
  return F;
}

/** Stems that together mean the pattern, close together in one field ("suggestions shown in chat"). */
function comboIn(text, stems) {
  const w = text.split(' ').filter(Boolean);
  const pos = stems.map(s => { const alt = s.split('|'); return w.flatMap((t, i) => (alt.some(a => t.startsWith(a)) ? [i] : [])); });
  if (pos.some(p => !p.length)) return false;
  return pos[0].some(i => pos.slice(1).every(p => p.some(j => j !== i && Math.abs(j - i) <= stems.length + 2)));
}

// Words that may sit inside a pattern's name said in other words ("freeze the card", "freeze and unfreeze a card").
const FILLER = new Set(['a', 'an', 'the', 'your', 'my', 'our', 'their', 'its', 'this', 'that', 'and', 'or', 'to', 'of', 'for', 'any', 'each']);
/**
 * The stems side by side in a title, in any order, with only filler words or their own forms ("unfreeze")
 * between: "Freeze the card" names the pattern; "boosters, freezes, and card frames" doesn't.
 */
function tightIn(title, stems) {
  const alts = stems.map(s => s.split('|'));
  const toks = String(title || '').toLowerCase().replace(/[,;:()[\]{}]+/g, ' | ').replace(/[^a-z0-9| ]+/g, ' ').split(' ').filter(Boolean);
  let run = [];
  for (const t of [...toks, '|']) {
    if (t !== '|' && (FILLER.has(t) || alts.some(a => a.some(x => t.includes(x))))) { run.push(t); continue; }
    if (alts.every(a => run.some(w => a.some(x => w.includes(x))))) return true;
    run = [];
  }
  return false;
}

/** Text relevance per slot: 1 title, 0.8 context, 0.45 description, 0 absent. */
function slotLevel(F, slot) {
  let best = 0, term = null;
  for (const t of slot.terms) {
    const v = said(F.title, t) ? 1 : said(F.ctx, t) ? 0.8 : said(F.desc, t) ? 0.45 : 0;
    if (v > best) { best = v; term = t; }
    if (best === 1) break;
  }
  if (best < 0.8) for (const c of slot.combos || []) {
    const v = comboIn(F.title, c) ? 1 : comboIn(F.ctx, c) ? 0.8 : 0;
    if (v > best) { best = v; term = c.map(x => x.split('|')[0]).join('+'); }
  }
  return { v: best, term };
}

/** Does this text (a board's name, a caption) name the pattern itself? */
export function names(text, slot) {
  const t = norm(text);
  return slot.terms.some(x => said(t, x)) || (slot.combos || []).some(c => comboIn(t, c));
}

/**
 * Does a description written for a search name the pattern with a word that search didn't use? A search for
 * the card screen that comes back "…or freeze the card" shows the freeze; one for "card freeze toggle" that
 * comes back "a card freeze toggle component…" may only be repeating it.
 */
function namesBeyond(text, slot, echo) {
  const q = new Set((echo || []).flatMap(x => norm(x).split(' ')).filter(Boolean).map(stem));
  const own = w => !q.has(stem(w)) && !q.has(w);
  const t = norm(text);
  return slot.terms.some(x => x.split(' ').some(own) && has(t, x))
    || (slot.combos || []).some(c => c.some(x => x.split('|').every(own)) && comboIn(t, c));
}

/** A content word the ask requires, matched by stem ("processing" ~ "process", "replies" ~ "reply"). */
function hasWord(F, w) {
  const st = stem(w);
  return F.set.has(w) || F.words.some(t => t.startsWith(st) || stem(t) === st);
}
/** The item is about the family ("AI"): a family word in the matched phrase, or in the item a strong one ("llm") or two weaker ones. */
function about(F, words, term) {
  if (!words || String(term || '').split(/[ +]/).some(w => words.has(w))) return true;
  if (F.words.some(t => words.strong.has(t))) return true;
  return new Set(F.words.filter(t => words.has(t))).size >= 2;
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
  let held = false, vouch = false;
  if (intent.slots.length) {
    // On a product's own page (or in its demo video), the feature as the product names it ("AI autofill") names the pattern too.
    const ev = it.product?.ev || it.ev;
    const lv = intent.slots.map(s => slotLevel(F, ev && s.role !== 'in' ? { ...s, terms: [...s.terms, ev] } : s));
    // On a design source, a described picture that names the pattern only in the search's own words but adds
    // one word of the family of its own ("…a conversation with an assistant…"): shown only if the vision
    // check finds it looks like the pattern (a popular pattern is captioned that way; a near miss, a plain
    // table for "ai table", seldom adds one).
    const holds = slotsHold(it, F, intent, lv, strict, explore);
    if (!holds && it.described && VOUCHABLE.has(it.sourceKey) && slotsHold(it, F, intent, lv, strict, explore, true)) vouch = true;
    else if (!holds) {
      // A shipped product's page about the pattern's family whose words don't name this picture:
      // its looks decide (the vision check holds it back unless it looks like the pattern).
      const head = intent.slots.find(s => s.role !== 'in') || intent.slots[0];
      if (!it.product || explore || !about(F, head.needWords)) return null;
      held = true;
      lv.forEach(l => { l.v = Math.max(l.v, 0.5); });
    }
    // Scenes ("a man sits at a wooden table…") matched only by loose words aren't interface work (a phone in hand showing the app is).
    if (it.described && PHYSICAL.test(it.desc || '') && !DEVICE.test(it.desc || '') && lv.every(l => !l.term || String(l.term).includes('+'))) return null;
    lv.forEach(l => l.term && why.push(l.term.replace(/\+/g, ' ')));
    if (held) why.push('shipped');
    if (vouch) why.push('looks like it');
    rel = lv.reduce((a, l) => a + l.v, 0) / lv.length;
    // Content words the ask adds ("ai patterns for legal research") are part of the brief in strict.
    const must = intent.must || [];
    const got = must.filter(w => hasWord(F, w));
    if (strict && got.length < must.length) return null;
    if (!strict && !explore && got.length < Math.ceil(must.length / 2)) return null;
  } else {
    // Free-form ask: its own words, mostly in the title.
    const w = intent.must?.length ? intent.must : intent.rest;
    if (!w.length) return null;
    const inTitle = w.filter(x => has(F.title, x) || has(F.ctx, x)).length, any = w.filter(x => has(all, x)).length;
    const need = strict ? Math.max(1, w.length <= 2 ? w.length : w.length - 1) : explore ? 1 : Math.ceil(w.length / 2);
    if (any < need || !inTitle) return null;
    rel = (inTitle + 0.5 * (any - inTitle)) / w.length;
    why.push(...w.filter(x => has(all, x)));
  }
  // "Onboarding for AI products": the domain is part of the brief.
  // (A description written for the search proves it outside the words it repeats.)
  if (!explore && (!it.native || it.described) && intent.domainWords && !about(F.real, intent.domainWords)) return null;
  if (!explore && NOT_UI.test(it.title || '')) return null;
  if (it.described && PHYSICAL.test(it.desc || '') && !SCREEN_WORDS.test(it.desc || '')) return null;
  if (it.described && offScreen(it.desc, shapeOf(intent))) return null;
  // A pattern matched only through an everyday word needs UI words around it.
  // (Design platforms only host interface work, so their shots need no such context.)
  if (!explore && !it.native && why.length && why.every(t => AMBIG.has(t)) && !UI_CONTEXT.test(`${it.title} ${it.desc || ''}`)) return null;
  if (strict && NOT_PRODUCT_UI.test(`${it.title} ${it.context || ''}`)) return null;
  const template = TEMPLATE.test(`${it.title} ${it.context || ''}`);
  // A kit or template shot on Dribbble still shows the pattern; elsewhere it's a listing, not the work.
  // (A product's own pages are its own work, wherever they sit: monzo.com/learn/… shows Monzo's app.)
  if (template && strict && !it.product && !['github-repo', 'platform', 'library', 'gallery', 'board', 'arena'].includes(it.sourceKey)) return null;

  let s = 0.12 + 0.48 * rel;
  const modHits = intent.modTerms?.filter(t => has(F.title + F.ctx, t)) || [];
  s += Math.min(0.08, modHits.length * 0.04); why.push(...modHits.slice(0, 2));
  const restHits = intent.slots.length ? (intent.must || intent.rest).filter(w => has(F.title + F.ctx, w) || hasWord(F, w)) : [];
  s += Math.min(0.1, restHits.length * 0.05); why.push(...restHits);
  if (intent.platform && intent.platform.words.some(w => has(all, w))) { s += 0.05; why.push(intent.platform.id); }
  const mt = it.media.type;
  s += mt === 'video' || mt === 'embed' || mt === 'gif' ? 0.06 : 0.02;
  if (intent.media.length && intent.media.some(m => m === mt || (m === 'video' && mt === 'embed'))) s += 0.05;
  s += 0.12 * Math.max(0, Math.min(1, it.pop || 0));
  const age = it.date ? (Date.now() - Date.parse(it.date)) / 864e5 : null;
  if (age != null && !Number.isNaN(age)) s += age < 365 ? 0.05 : age < 1095 ? 0.02 : age > 2190 ? -0.04 : 0;
  s += 0.24 * (PRIOR[it.sourceKey] ?? 0.4);
  if (intent.tier && it.origin === 'Shipped') s += 0.04;
  // The look the ask names ("palantir style …"): its maker's own work first, never required.
  const looks = styleOf(intent).map(w => norm(w).trim()).filter(w => w && (has(all, w) || it.product?.site?.split('.').slice(-2)[0] === w));
  if (looks.length) { s += 0.06; why.push(...looks.slice(0, 1)); }
  if (template) s -= 0.08;
  if (UI_TITLE.test(it.title || '')) s += 0.04;
  if (PLUMBING.test(it.title || '')) s -= 0.06;
  if (mt === 'image' && OG_CARD.test(String(it.media.src).split('?')[0])) s -= 0.1;
  if (vouch) s -= 0.08;
  const base = Math.round(100 * Math.max(0, Math.min(1, s)));
  return { ...it, score: base, base, held, vouch, why: [...new Set(why)].slice(0, 5) };
}

/** Does the item name every pattern of the brief, the way the brief needs (text only)? */
function slotsHold(it, F, intent, lv, strict, explore, soft = false) {
  const weakly = words => soft && !!words && F.real.words.some(t => words.has(t));
  // A description written for the search proves a pattern only outside the words it repeats from the search:
  // "an AI editing table with columns for Name…" says nothing about AI when the search was "ai editing table".
  // A pattern only the language model named is proven there by its own names ("…or freeze the card", found by
  // a search for the card screen) or by its evidence words; a title or a page names it itself.
  const told = (s, k) => !(lv[k].v > 0) || !it.described
    || (s.synthetic ? namesBeyond(F.title, s, it.echo) || names(F.quoted, s) || (!!s.needWords && about(F.real, s.needWords)) : about(F.real, s.needWords))
    || weakly(s.needWords);
  // Even exploring, a pattern said only in the search's own words is no match at all.
  if (explore) return lv.some(l => l.v > 0) && intent.slots.every((s, k) => !(s.needWords || s.synthetic) || told(s, k));
  if (intent.slots.some(s => s.role === 'in')) {
    // "empty state in ai chat": the head must be named by the item itself, the context anywhere.
    if (intent.slots.some((s, k) => s.role === 'head' && lv[k].v < 0.8)) return false;
    if (intent.slots.some((s, k) => s.role === 'in' && lv[k].v < (strict ? 0.45 : 0.01))) return false;
  } else {
    // Every named pattern present, at least one in the item's own title or context.
    if (lv.some(l => l.v < (strict ? 0.45 : 0.01))) return false;
    if (!lv.some(l => l.v >= 0.8)) return false;
  }
  return intent.slots.every((s, k) => {
    if (!(lv[k].v > 0)) return true;
    if (it.described) return told(s, k);
    // The model's pattern matched in loose order ("lock … card") or by a name of the model's own ("lock card"):
    // the ask's context or the model's evidence must be there too, or a lock-screen card passes as a bank card's.
    // (The ask's own words in other words, "Freeze the card", name it as well as "freeze card" does.)
    if (s.synthetic) {
      // (A word of the ask in another form counts as the ask's: "editing" for "editor", "locked" for "lock".)
      const t = String(lv[k].term), parts = t.split(/[ +]/);
      const mine = parts.every(w => [...(s.asked || [])].some(a => a === w || (a.length >= 4 && w.length >= 4 && a.slice(0, 4) === w.slice(0, 4))));
      if (mine && (!t.includes('+') || tightIn(it.title, parts))) return true;
      const hits = set => new Set(F.words.filter(w => set?.has(w) || set?.has(stem(w))).map(stem)).size;
      return (!s.near?.size && !s.evidence?.size) || hits(s.near) >= 1 || hits(s.evidence) >= 2;
    }
    // Family-scoped patterns ("quick replies" means AI suggestions here) need the item to be about that family.
    // (Design platforms only host interface work and their titles are short: their shots are exempt when a
    // pattern's own phrase names them. A match on loose words ("edit" + "row") always needs it.)
    return !((!it.native || String(lv[k].term).includes('+')) && !about(F, s.needWords, lv[k].term));
  });
}

/**
 * Folds a vision check into an item's score. v = { ui, match, page } where ui is P(interface), match is the
 * image's z-score against the ask's patterns among this hunt's images, and page how much more it looks like a
 * landing page than like the pattern (null when the ask is for a page).
 * Returns null when the image clearly isn't an interface (strict/balanced).
 */
export function withVision(it, v, strictness = 'strict') {
  if (!v) return it;
  // A shipped product's picture its page's words didn't name: shown only if it clearly looks like the pattern.
  if (it.held && (v.match == null || v.match < 0.5 || v.ui < 0.5)) return null;
  // A picture whose caption only repeated the search: shown if it looks at least as much like the pattern as
  // the hunt's pictures do (with no picture prompt for the pattern, if it clearly is an interface).
  if (it.vouch && (v.match == null ? v.ui < 0.6 : v.match < 0 || v.ui < 0.4)) return null;
  // A product page's other pictures (blog headers, unrelated features) look nothing like the pattern.
  if (it.product && v.match != null && v.match < -1) return null;
  // Screen libraries, galleries and design platforms only hold interface work: no "is it UI" test.
  // (Dribbble and Behance also hold branding, products and furniture: their shots keep the test.)
  // (A product's own demo video is the feature as shipped, whatever its thumbnail shows.)
  const sure = ['library', 'gallery'].includes(it.sourceKey) || !!it.official;
  // A board's save that only its board's name names: in strict, shown only if it looks at least as much like
  // the pattern as the hunt's pictures do (measured: below that, Are.na's "AI chat" channels are mostly the
  // products' homepages); balanced, if it looks something like it.
  if (it.boardOnly && strictness !== 'explore' && v.match != null && v.match < (strictness === 'strict' ? 0 : -1)) return null;
  // A product's marketing page for an ask about a screen inside the product: it looks more like a landing page
  // than like the pattern. Unless it also clearly looks like the pattern, it is the product, not the pattern.
  if (strictness !== 'explore' && !it.official && v.page != null && v.page > PAGE_GAP && (v.match == null || v.match < 0.5)) return null;
  // Product pages also carry title cards, illustrations and photos: their pictures must clearly be screens.
  // (Exploring loosens what counts as the pattern, not what counts as an interface: a portrait, an icon or
  // a gradient is never one. Its bar is lower, not gone.)
  const bar = it.product ? 0.75 : strictness === 'strict' ? 0.4 : strictness === 'explore' ? 0.15 : 0.25;
  if (!sure && v.ui < bar) return null;
  const m = v.match == null ? 0 : Math.max(-1.5, Math.min(1.5, v.match));
  const adj = 10 * m + (sure ? 0 : v.ui > 0.8 ? 3 : v.ui < 0.55 ? -8 : 0);
  return { ...it, score: Math.round(Math.max(1, Math.min(99, it.base + adj))), vision: v };
}
