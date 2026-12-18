// Query understanding + relevance scoring. Pure functions, no network, no LLM.
//
// An ask like "enterprise grade flagship level AI interaction patterns" becomes:
//   hard   = concept groups every result must hit (ai)            -> drop if missing
//   soft   = context that boosts but doesn't gate (enterprise)    -> boost
//   tier   = quality bar (flagship)                                -> brand/primary-source boost, concept penalty
//   media  = wanted formats (gif/video)                            -> boost
//   must / not = user's explicit "+word" / "-word" / quoted phrases

// [kind, canonical, synonyms[], searchPhrasings?]
const DICT = [
  ['pattern', 'agent', ['agent', 'agents', 'agentic', 'autonomous', 'background agent', 'task runner', 'multi agent', 'computer use'], ['agent ui', 'agentic ux', 'ai agent interface']],
  ['pattern', 'copilot', ['copilot', 'co pilot', 'assistant', 'sidekick', 'ai sidebar', 'ai panel'], ['copilot ui', 'ai assistant sidebar']],
  ['pattern', 'chat', ['chat', 'chatbot', 'conversation', 'conversational', 'messaging', 'messages', 'inbox'], ['chat ui', 'conversational ui']],
  ['pattern', 'command palette', ['command palette', 'command menu', 'command bar', 'command k', 'cmd+k', 'cmdk', '⌘k', 'spotlight', 'quick switcher', 'launcher', 'quick actions'], ['command palette', 'cmd k menu']],
  ['pattern', 'search', ['search', 'autocomplete', 'typeahead', 'search results', 'filter', 'filters', 'faceted'], ['search ui', 'search interaction']],
  ['pattern', 'answer engine', ['answer engine', 'citations', 'sources', 'cited', 'ai search', 'perplexity'], ['ai search ui citations']],
  ['pattern', 'inline suggestion', ['inline', 'ghost text', 'autocomplete', 'suggestion', 'suggestions', 'completion', 'tab to accept', 'inline edit'], ['inline ai suggestion', 'ghost text autocomplete']],
  ['pattern', 'generative ui', ['generative ui', 'gen ui', 'genui', 'dynamic ui', 'generated interface', 'ai generated ui', 'artifacts'], ['generative ui']],
  ['pattern', 'ai', ['ai', 'artificial intelligence', 'copilot', 'co pilot', 'assistant', 'agent', 'agents', 'agentic', 'llm', 'gpt', 'chatgpt', 'claude', 'gemini', 'genai', 'gen ai', 'generative', 'prompt', 'prompting', 'chatbot', 'ai powered', 'machine learning', 'ml'], ['ai interface', 'ai ux', 'copilot ui', 'ai agent ui']],
  ['pattern', 'review', ['diff', 'review', 'approve', 'approval', 'accept', 'reject', 'track changes', 'human in the loop', 'checkpoint'], ['diff review ui', 'human in the loop ui']],
  ['pattern', 'onboarding', ['onboarding', 'first run', 'welcome', 'setup', 'walkthrough', 'product tour', 'tooltip tour', 'getting started'], ['onboarding flow', 'app onboarding']],
  ['pattern', 'dashboard', ['dashboard', 'dashboards', 'analytics', 'metrics', 'kpi', 'overview', 'admin panel', 'reporting'], ['dashboard ui', 'analytics dashboard']],
  ['pattern', 'table', ['table', 'tables', 'data table', 'data grid', 'datagrid', 'spreadsheet', 'grid view', 'bulk edit', 'bulk actions'], ['data table ui', 'data grid interaction']],
  ['pattern', 'chart', ['chart', 'charts', 'graph', 'graphs', 'data visualization', 'data visualisation', 'dataviz', 'data viz', 'plot'], ['chart interaction', 'data visualization ui']],
  ['pattern', 'form', ['form', 'forms', 'input', 'inputs', 'field', 'fields', 'validation', 'sign up', 'signup'], ['form ui', 'form interaction']],
  ['pattern', 'navigation', ['navigation', 'nav', 'sidebar', 'menu', 'menus', 'tab bar', 'tabs', 'breadcrumb', 'breadcrumbs'], ['navigation ui', 'sidebar navigation']],
  ['pattern', 'modal', ['modal', 'dialog', 'popover', 'sheet', 'bottom sheet', 'drawer', 'overlay'], ['modal interaction', 'bottom sheet']],
  ['pattern', 'notification', ['toast', 'toasts', 'notification', 'notifications', 'alert', 'snackbar', 'banner'], ['toast notification ui']],
  ['pattern', 'loading', ['loading', 'loader', 'skeleton', 'shimmer', 'spinner', 'progress', 'streaming', 'thinking state'], ['loading state animation', 'skeleton loading']],
  ['pattern', 'empty state', ['empty state', 'empty states', 'zero state', 'blank slate'], ['empty state ui']],
  ['pattern', 'drag and drop', ['drag and drop', 'drag & drop', 'drag', 'dnd', 'reorder', 'sortable'], ['drag and drop interaction']],
  ['pattern', 'kanban', ['kanban', 'board view', 'boards'], ['kanban board ui']],
  ['pattern', 'canvas', ['canvas', 'infinite canvas', 'whiteboard', 'node editor', 'nodes', 'node based', 'spatial', 'zoom', 'pan'], ['infinite canvas ui', 'node editor ui']],
  ['pattern', 'editor', ['editor', 'text editor', 'rich text', 'document', 'docs', 'writing', 'block editor', 'notes'], ['editor ui', 'block editor interaction']],
  ['pattern', 'code', ['code', 'coding', 'ide', 'code editor', 'terminal', 'cli', 'developer'], ['code editor ui', 'ai coding ui']],
  ['pattern', 'checkout', ['checkout', 'payment', 'payments', 'pay', 'cart', 'purchase', 'billing'], ['checkout flow ui']],
  ['pattern', 'pricing', ['pricing', 'plans', 'pricing page', 'pricing table'], ['pricing page']],
  ['pattern', 'settings', ['settings', 'preferences', 'configuration', 'account settings'], ['settings page ui']],
  ['style', 'microinteraction', ['microinteraction', 'microinteractions', 'micro interaction', 'micro interactions', 'hover', 'hover state', 'button animation', 'feedback animation'], ['microinteraction', 'micro interaction animation']],
  ['style', 'motion', ['motion', 'animation', 'animations', 'animated', 'transition', 'transitions', 'motion design', 'spring', 'easing'], ['ui animation', 'motion design ui']],
  ['pattern', 'gesture', ['gesture', 'gestures', 'swipe', 'pinch', 'long press', 'haptic', 'haptics'], ['gesture interaction', 'swipe interaction']],
  ['pattern', 'voice', ['voice', 'speech', 'dictation', 'waveform', 'voice mode', 'audio'], ['voice ui', 'voice assistant interface']],
  ['pattern', 'calendar', ['calendar', 'schedule', 'scheduling', 'booking', 'date picker', 'datepicker'], ['calendar ui']],
  ['pattern', 'map', ['map', 'maps', 'location', 'geo'], ['map ui interaction']],
  ['pattern', 'upload', ['upload', 'file upload', 'uploader', 'dropzone', 'attachment', 'attachments'], ['file upload interaction']],
  ['pattern', 'collaboration', ['collaboration', 'collaborative', 'multiplayer', 'presence', 'live cursors', 'cursors', 'comments', 'realtime', 'real time'], ['multiplayer collaboration ui']],
  ['pattern', 'auth', ['login', 'log in', 'sign in', 'signin', 'auth', 'authentication', 'passkey', 'passkeys', '2fa', 'otp'], ['login screen ui']],
  ['pattern', 'landing page', ['landing page', 'landing', 'hero', 'homepage', 'home page', 'marketing site'], ['landing page design']],
  ['pattern', 'dark mode', ['dark mode', 'dark theme', 'theme switch'], ['dark mode ui']],
  ['pattern', 'widget', ['widget', 'widgets', 'home screen widget', 'live activity', 'dynamic island'], ['widget design']],
  ['domain', 'enterprise', ['enterprise', 'b2b', 'saas', 'workspace', 'admin', 'platform', 'team', 'teams', 'business', 'crm', 'erp']],
  ['domain', 'fintech', ['fintech', 'banking', 'bank', 'finance', 'financial', 'trading', 'crypto', 'wallet', 'invest', 'investing']],
  ['domain', 'devtools', ['developer tools', 'devtools', 'dev tools', 'developer', 'api', 'ide', 'devops']],
  ['domain', 'health', ['health', 'healthcare', 'medical', 'fitness', 'wellness']],
  ['domain', 'ecommerce', ['ecommerce', 'e commerce', 'shop', 'shopping', 'retail', 'store', 'product page']],
  ['domain', 'productivity', ['productivity', 'todo', 'to do', 'tasks', 'project management', 'notes']],
  ['platform', 'mobile', ['mobile', 'ios', 'iphone', 'android', 'mobile app']],
  ['platform', 'desktop', ['desktop', 'macos', 'mac app', 'windows', 'electron']],
  ['platform', 'web', ['web', 'web app', 'webapp', 'website', 'browser']],
  ['platform', 'wearable', ['watch', 'watchos', 'wearable', 'vision pro', 'visionos', 'spatial computing', 'ar', 'vr']],
];

const TIER = new Set(['flagship', 'premium', 'cutting', 'edge', 'cutting edge', 'world class', 'worldclass', 'polished', 'high end', 'highend', 'best in class', 'award', 'award winning', 'top tier', 'sharp', 'state of the art', 'elite', 'pro', 'professional', 'production', 'shipped', 'implemented', 'flagship level', 'industry leading', 'leading', 'modern', 'advanced', 'sophisticated', 'luxury', 'refined']);
const MEDIA_WORDS = { gif: 'gif', gifs: 'gif', video: 'video', videos: 'video', clip: 'video', clips: 'video', recording: 'video', recordings: 'video', screenshot: 'image', screenshots: 'image', image: 'image', images: 'image', shots: 'image' };
const STOP = new Set('a an the and or of for to in on with by from into about find show me get give some any best top great amazing awesome cool nice good examples example inspiration inspirations inspo pattern patterns design designs designed ui ux interface interfaces interaction interactions level grade based like that which i we our want need please look looking search for with all every both also more most very really ideas idea references reference using use used new latest trending cutting-edge kind type types style styles app apps application applications product products tool tools software screen screens flow flows page pages component components element elements feature features experience experiences things stuff'.split(' '));
// Words that only make sense as search context, never as concept gates.
const CONTEXT = ['ui', 'ux', 'interaction', 'interface'];

export const BRANDS = ['linear', 'figma', 'notion', 'stripe', 'vercel', 'v0', 'github', 'copilot', 'cursor', 'raycast', 'arc', 'dia', 'apple', 'google', 'microsoft', 'openai', 'chatgpt', 'anthropic', 'claude', 'perplexity', 'framer', 'superhuman', 'airbnb', 'spotify', 'slack', 'loom', 'miro', 'airtable', 'retool', 'attio', 'mercury', 'ramp', 'brex', 'revolut', 'monzo', 'shopify', 'intercom', 'salesforce', 'atlassian', 'jira', 'asana', 'clickup', 'coda', 'craft', 'things', 'tldraw', 'rive', 'spline', 'webflow', 'replit', 'bolt', 'lovable', 'granola', 'warp', 'zed', 'sentry', 'datadog', 'posthog', 'supabase', 'plaid', 'adobe', 'canva', 'pitch', 'gamma', 'runway', 'midjourney', 'elevenlabs', 'hex', 'amplitude', 'mixpanel', 'height', 'cron', 'tesla', 'uber', 'duolingo', 'headspace', 'robinhood', 'cash app', 'wise', 'clay', 'glean', 'harvey', 'hebbia', 'sierra', 'decagon', 'devin', 'windsurf', 'lovable', 'gemini', 'notebooklm', 'mobbin'];

const NEGATIVE = ['template', 'templates', 'ui kit', 'uikit', 'ui kits', 'freebie', 'free download', 'download free', 'psd', 'mockup template', 'tutorial', 'tutorials', 'course', 'how to make', 'how to create', 'how to design', 'for beginners', 'beginner', 'speed art', 'speedart', 'wallpaper', 'logo design', 'stock', 'top 10', 'top 5', 'top 7', 'top 20', 'for sale', 'buy now', 'lorem ipsum', 'figma kit', 'dashboard kit', 'wireframe kit', 'coupon', 'giveaway', 'reaction video', 'meme'];
const CONCEPTY = ['concept', 'redesign', 'daily ui', 'dailyui', 'unofficial', 'exploration', 'shot'];

export const norm = s => ` ${String(s || '').toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9+⌘&]+/g, ' ').trim()} `;
const has = (text, phrase) => phrase && (text.includes(` ${phrase} `) || text.includes(` ${phrase}s `));

const PHRASES = new Map(); // normalized phrase -> entry
const ENTRIES = DICT.map(([kind, canonical, syn, q]) => ({ kind, canonical, syn: [...new Set([canonical, ...syn].map(s => norm(s).trim()))], q: q || [] }));
// A phrase that is some entry's own name maps to that entry; other synonyms go to the first
// entry listing them, patterns before domains/platforms.
for (const e of ENTRIES) PHRASES.set(norm(e.canonical).trim(), e);
for (const kind of ['pattern', 'style', 'domain', 'platform'])
  for (const e of ENTRIES) if (e.kind === kind) for (const s of e.syn) if (!PHRASES.has(s)) PHRASES.set(s, e);
const MAX_PHRASE = 4;

export function buildPlan(raw, strictness = 'strict') {
  const ask = String(raw || '').slice(0, 300);
  const must = [], not = [];
  // "-word" / -"phrase" excludes, +word / "phrase" forced concepts
  let rest = ask.replace(/(^|\s)-"([^"]+)"/g, (_, s, p) => (not.push(norm(p).trim()), ' '))
    .replace(/(^|\s)-([\w+]+)/g, (_, s, w) => (not.push(norm(w).trim()), ' '))
    .replace(/(^|\s)\+?"([^"]+)"/g, (_, s, p) => (must.push(norm(p).trim()), ' '))
    .replace(/(^|\s)\+([\w+]+)/g, (_, s, w) => (must.push(norm(w).trim()), ' '));
  const toks = norm(rest).trim().split(' ').filter(Boolean);
  const groups = new Map();
  const media = new Set();
  let tier = false;
  for (let i = 0; i < toks.length;) {
    let hit = null, len = 0;
    for (let n = Math.min(MAX_PHRASE, toks.length - i); n > 0; n--) {
      const p = toks.slice(i, i + n).join(' ');
      if (TIER.has(p)) { tier = true; hit = 'tier'; len = n; break; }
      if (PHRASES.has(p)) { hit = PHRASES.get(p); len = n; break; }
    }
    if (hit === 'tier') { i += len; continue; }
    if (hit) { groups.set(hit.canonical, hit); i += len; continue; }
    const t = toks[i++];
    if (MEDIA_WORDS[t]) { media.add(MEDIA_WORDS[t]); continue; }
    if (STOP.has(t) || t.length < 2) continue;
    // Unknown word: becomes its own hard concept (e.g. brand names, niche terms).
    const sing = t.endsWith('s') && t.length > 3 ? t.slice(0, -1) : t;
    if (!groups.has(sing)) groups.set(sing, { kind: 'pattern', canonical: sing, syn: [...new Set([sing, t])], q: [], custom: true });
  }
  for (const m of must) if (!groups.has(m)) groups.set(m, { kind: 'pattern', canonical: m, syn: [m], q: [], custom: true });

  let hard = [...groups.values()].filter(g => g.kind === 'pattern');
  const soft = [...groups.values()].filter(g => g.kind !== 'pattern');
  // "ai agent": agent already implies ai, so don't require both separately unless asked.
  if (hard.some(g => g.canonical === 'agent' || g.canonical === 'copilot') && hard.some(g => g.canonical === 'ai')) hard = hard.filter(g => g.canonical !== 'ai');
  // If the ask was only domain/platform words, promote them to gates.
  if (!hard.length && soft.length) hard = soft.splice(0, 1);

  const core = hard.map(g => g.canonical).join(' ');
  const domain = soft.find(g => g.kind === 'domain');
  const platform = soft.find(g => g.kind === 'platform');
  // Search phrasings: dictionary phrasings for the lead concept, plus combinations.
  const lead = hard[0];
  const style = soft.find(g => g.kind === 'style');
  const queries = [];
  if (style && core) queries.push(`${core} ${style.canonical}`);
  if (hard.length > 1) queries.push(`${core} ui`, `${hard[0].canonical} ${hard[1].canonical}`, ...(lead.q || []).slice(0, 2));
  if (lead?.q?.length && hard.length === 1) queries.push(...lead.q);
  if (!queries.length && core) queries.push(`${core} ui`, `${core} interface`);
  if (domain && core) queries.push(`${domain.canonical} ${core} ui`);
  if (platform && core) queries.push(`${core} ${platform.canonical} app`);

  return {
    ask, strictness: ['strict', 'balanced', 'explore'].includes(strictness) ? strictness : 'strict',
    hard, soft, tier, media: [...media], not, must,
    core: core || norm(rest).trim(),
    queries: [...new Set(queries)].slice(0, 5),
    domain: domain?.canonical || null, platform: platform?.canonical || null,
  };
}

export function publicPlan(p) {
  return {
    ask: p.ask, strictness: p.strictness, tier: p.tier, media: p.media, not: p.not, queries: p.queries,
    hard: p.hard.map(g => ({ name: g.canonical, syn: g.syn.slice(0, 8), custom: !!g.custom })),
    soft: p.soft.map(g => ({ name: g.canonical, kind: g.kind })),
  };
}

const W = { title: 3, ctx: 2, desc: 1.2, url: 1 };

// Evidence that an item is about an interface at all. Live data showed concept words alone let in
// business posts ("AI economy insights") and off-domain hits ("monastic table" cookbooks).
const UI_STRONG = ['ui', 'ux', 'interface', 'interfaces', 'interaction', 'interactions', 'dashboard', 'component', 'components', 'prototype', 'prototyping', 'mockup', 'figma', 'framer', 'dribbble', 'behance', 'app', 'apps', 'screen', 'screens', 'sidebar', 'side panel', 'modal', 'dialog', 'popover', 'toolbar', 'inspector', 'composer', 'palette', 'menu', 'button', 'buttons', 'onboarding', 'navigation', 'microinteraction', 'microinteractions', 'animation', 'animations', 'animated', 'motion', 'gesture', 'gestures', 'drag', 'hover', 'kanban', 'canvas', 'canvases', 'editor', 'widget', 'widgets', 'design system', 'user experience', 'product design', 'web app', 'mobile app', 'ios', 'android', 'macos', 'dark mode', 'redesign', 'redesigned', 'new look', 'walkthrough', 'data grid', 'agents window', 'chat ui', 'diff', 'diffs'];
const UI_WEAK = ['design', 'designer', 'designing', 'page', 'pages', 'view', 'views', 'window', 'tab', 'tabs', 'flow', 'flows', 'chat', 'chatbot', 'assistant', 'settings', 'notification', 'notifications', 'command', 'workspace', 'cursor', 'scroll', 'click', 'select', 'selection', 'input', 'form', 'forms', 'grid', 'board', 'timeline', 'card', 'cards', 'layout', 'visual', 'preview', 'inline', 'experience', 'website', 'browser', 'theme', 'interactive', 'showcase', 'shortcut', 'shortcuts', 'keyboard', 'toggle', 'ide', 'mobile', 'desktop', 'demo', 'comments', 'explorer', 'filters', 'search'];
// Announcement types that are never an interaction reference.
export const NOT_UI = /\b(now available on|available in the ai gateway|ai gateway|pricing (update|change)|security (advisory|update)|vulnerabilit|incident|outage|deprecat|sunset|end of life|funding|raises|series [a-e]\b|hiring|acquires|acquisition|earnings|webinar|podcast|case study:? how|customer story)/i;
const FILENAME_TITLE = /(^screen.?shot|^img[_-]?\d|^dsc\d|\.(png|jpe?g|gif|webp|pdf)$)/i;
// Sources that only carry design work (site-scoped Dribbble/Behance, design subreddits).
const DESIGN_NATIVE = new Set(['reddit']);
// Link-preview cards are usually a logo on a gradient, not the interaction.
export const OG_CARD = /(^|[\/_.-])(og|og-image|opengraph|open-graph|social|share|sharing|twitter-card|meta-image|cover)([\/_.-]|$)/i;

const SOURCE_PRIOR = { feeds: 1, platform: 0.85, design: 0.85, youtube: 0.7, vimeo: 0.75, 'brave-images': 0.8, 'brave-videos': 0.7, arena: 0.8, reddit: 0.55, hn: 0.75 };

function urlWords(u) {
  try { const x = new URL(u); return `${x.hostname.replace(/^www\./, '').split('.')[0]} ${x.pathname.replace(/[-_/]+/g, ' ')}`; } catch { return ''; }
}

/** Returns the item with .score (0–100) and .why, or null if it fails the brief. */
export function scoreItem(item, plan) {
  const F = {
    title: norm(item.title),
    ctx: norm([item.context, ...(item.tags || [])].join(' ')),
    desc: norm(String(item.desc || '').slice(0, 1200)),
    url: norm(urlWords(item.url)),
  };
  const all = F.title + F.ctx + F.desc + F.url;
  for (const n of plan.not) if (has(all, n)) return null;

  const hits = [];
  let rel = 0, covered = 0, primary = 0;
  for (const g of plan.hard) {
    let best = 0, term = null, field = null;
    for (const [f, w] of Object.entries(W)) {
      g.syn.forEach((s, i) => {
        if (has(F[f], s)) { const v = w * (i === 0 ? 1 : 0.8); if (v > best) { best = v; term = s; field = f; } }
      });
    }
    if (best) { covered++; rel += best; hits.push(term); if (field === 'title' || field === 'ctx') primary++; }
  }
  // At least one concept must be in the title or the curator's channel name, not only in body text.
  if (plan.hard.length && !primary && plan.strictness !== 'explore') return null;
  const n = plan.hard.length;
  // Long asks name facets of one pattern ("agent progress, human in the loop, approval"):
  // strict needs all of 1–2 concepts, all but one of 3+.
  const need = !n ? 0 : plan.strictness === 'strict' ? (n <= 2 ? n : n - 1) : plan.strictness === 'balanced' ? Math.ceil(n / 2) : 1;
  if (covered < need) return null;

  // UI evidence: strong terms in the item's own title/URL or its curator's channel name; anything
  // in the description only counts as weak (descriptions mention "dashboard" in passing).
  const own = FILENAME_TITLE.test(String(item.title || '').trim()) ? ' ' : F.title, d = norm(String(item.desc || '').slice(0, 200));
  const phrase = plan.hard.some(g => g.syn.some(x => x.includes(' ') && has(own + F.ctx, x)));
  const strong = UI_STRONG.filter(w => has(own, w) || has(F.ctx, w)).length + (phrase ? 1 : 0);
  const weakOwn = UI_WEAK.filter(w => has(own, w)).length;
  const descHits = Math.min(2, UI_STRONG.concat(UI_WEAK).filter(w => has(d, w)).length);
  // The description can back up evidence from the item itself, never stand in for it.
  const weak = weakOwn ? weakOwn + descHits : 0;
  const uiHits = strong * 2 + weak;
  const motionFromProduct = item.sourceKey === 'feeds' && ['video', 'gif'].includes(item.media?.type);
  const uiOk = item.native || DESIGN_NATIVE.has(item.sourceKey) || uiHits >= 2 || motionFromProduct;
  if (!uiOk && plan.strictness !== 'explore') return null;
  if (NOT_UI.test(item.title || '') && plan.strictness !== 'explore') return null;

  const negs = NEGATIVE.filter(w => has(all, norm(w).trim()));
  if (negs.length && plan.strictness === 'strict') return null;

  let s = 0.1;
  s += 0.42 * Math.min(1, n ? rel / (n * W.title) : 0.5) * (n ? covered / n : 1);
  let softHits = 0;
  for (const g of plan.soft) if (g.syn.some(x => has(all, x))) { softHits++; hits.push(g.canonical); }
  s += Math.min(0.12, softHits * 0.06);
  const brand = BRANDS.find(b => has(F.title + F.url + F.ctx + norm(item.author), b));
  if (brand) s += (plan.tier ? 0.12 : 0.05) * (item.sourceKey === 'feeds' ? 0.5 : 1);
  if (plan.tier && CONCEPTY.some(w => has(F.title + F.desc, w))) s -= 0.06;
  if (plan.tier && item.origin === 'Shipped') s += 0.06;
  const mt = item.media?.type;
  s += mt === 'video' || mt === 'embed' ? 0.12 : mt === 'gif' ? 0.12 : mt === 'image' ? 0.02 : 0;
  if (plan.media.length && plan.media.some(m => m === mt || (m === 'video' && mt === 'embed'))) s += 0.06;
  s += 0.1 * Math.max(0, Math.min(1, item.pop || 0));
  const age = item.date ? (Date.now() - Date.parse(item.date)) / 864e5 : null;
  if (age != null && !Number.isNaN(age)) s += age < 365 ? 0.06 : age < 730 ? 0.03 : age > 1825 ? -0.04 : 0;
  s += 0.06 * (SOURCE_PRIOR[item.sourceKey] ?? 0.6);
  s -= 0.25 * negs.length;
  if (!uiOk) s -= 0.15;
  s += Math.min(0.06, uiHits * 0.015);
  if (FILENAME_TITLE.test(String(item.title || '').trim())) s -= 0.05;
  const src = item.media?.src || item.media?.poster || '';
  const ogCard = item.media?.type === 'image' && OG_CARD.test(src.split('?')[0]);
  if (ogCard) s -= 0.1;

  const score = Math.round(100 * Math.max(0, Math.min(1, s)));
  return { ...item, score, why: [...new Set(hits)].slice(0, 6), brand: brand || null, flags: ogCard ? [...negs, 'preview card'] : negs, ui: { strong: UI_STRONG.filter(w => has(own, w) || has(F.ctx, w)).concat(phrase ? ['phrase'] : []), weakOwn: UI_WEAK.filter(w => has(own, w)), desc: descHits } };
}

// Lightweight coverage check, e.g. to rank Are.na channel titles.
export function coverage(text, plan) {
  const t = norm(text);
  return plan.hard.filter(g => g.syn.some(s => has(t, s))).length;
}
