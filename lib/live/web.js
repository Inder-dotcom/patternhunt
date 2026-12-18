// The design web, live, through the site's search proxy (proxy/worker.js → Tavily). One source per
// group of sites, so each shows its own status and the brief stays honest about where work comes from:
//   libraries  screens captured from shipped apps (Mobbin, Page Flows, Screensdesign, Refero…)
//   galleries  award-level live websites (Awwwards, Godly, Land-book, Siteinspire, Saaspo…)
//   boards     what designers save (Pinterest, Savee, Cosmos)
//   shots      designers' own work (Dribbble, Behance)
//   flagship   the products known for their craft, on their own pages (Linear, Notion, Airtable…)
//   kits       component kits whose previews are the interaction itself (21st.dev, Aceternity, Magic UI…)
//   motion     interaction and motion showcases (Design Spells, 60fps, Spotted in Prod, Codrops, Rive…)
//   launches   what launched in the last month (Product Hunt, Peerlist, Uneed, BetaList…), then the
//              launched products themselves, searched up close on demand
//   systems    the design systems of the teams that set the bar (Material 3, Fluent 2, Carbon, Atlassian,
//              Polaris, Primer, Lightning, Palantir Blueprint, Cloudscape, Apple, NASA, GOV.UK…): a component
//              as its makers mean it; for the components they document, enterprise asks and design systems
//   ai-systems the AI and agentic pattern libraries (Cloudscape gen-AI, Carbon for AI, Atlassian Rovo, GitLab
//              Duo, Microsoft HAX and Copilot, Salesforce Agentforce, Palantir AIP, Google PAIR, Shape of AI…):
//              for every AI ask
//   motion-systems  the design systems' motion guidance, when the ask is about movement
//   web        anywhere else
// And, when the taxonomy knows who shipped the pattern best (Notion's AI autofill, Airtable's AI field…),
// each of those products is searched on its own pages (their pictures with the page's own words), and
// YouTube for the products' own demo videos of the feature (when the proxy has a YouTube key).
// Every image comes with a description of what it shows ("A Notion interface displays a command
// palette…"), which is what results are matched against. Each search spends one of the proxy's
// free searches, so a hunt runs the groups that fit the ask and the rest wait for "Search wider".
// Search is literal: when few results name the pattern, a group tries one more phrasing.
import { get, enc, env } from '../http.js';
import { designQuery, bareQuery, label, productsFor } from '../intent.js';
import { names, score } from '../rank.js';
import { norm } from '../query.js';

// Website patterns live in galleries; product patterns in screen libraries.
const WEB_PATTERNS = new Set(['landing', 'feature-section', 'pricing', 'footer', 'testimonials', 'portfolio', 'blog', 'scroll', '3d', 'cursor-effect', 'typography', 'navbar', 'docs', 'motion']);
export const isWebAsk = intent => intent.mods.includes('web') || intent.brief?.surface === 'web' && !!intent.reread || intent.slots.some(s => s.ids.some(id => WEB_PATTERNS.has(id)));

const NAMES = {
  'pinterest.com': 'Pinterest', 'savee.com': 'Savee', 'savee.it': 'Savee', 'cosmos.so': 'Cosmos', 'dribbble.com': 'Dribbble', 'behance.net': 'Behance',
  'mobbin.com': 'Mobbin', 'refero.design': 'Refero', 'pageflows.com': 'Page Flows', 'screensdesign.com': 'Screensdesign', 'nicelydone.club': 'Nicelydone',
  'saasinterface.com': 'SaaS Interface', 'uxarchive.com': 'UX Archive', 'awwwards.com': 'Awwwards', 'godly.website': 'Godly', 'land-book.com': 'Land-book',
  'siteinspire.com': 'Siteinspire', 'minimal.gallery': 'Minimal Gallery', 'lapa.ninja': 'Lapa Ninja', 'onepagelove.com': 'One Page Love', 'saaspo.com': 'Saaspo',
  'cssdesignawards.com': 'CSS Design Awards', 'httpster.net': 'Httpster',
  'linear.app': 'Linear', 'notion.com': 'Notion', 'v0.app': 'v0', 'arc.net': 'Arc', 'diabrowser.com': 'Dia', 'hex.tech': 'Hex', 'quadratic.ai': 'Quadratic',
  'paradigmai.com': 'Paradigm', 'craft.do': 'Craft', 'tana.inc': 'Tana', 'mem.ai': 'Mem', 'granola.ai': 'Granola', 'plane.so': 'Plane', 'cal.com': 'Cal.com',
  'amie.so': 'Amie', 'lovable.dev': 'Lovable', 'warp.dev': 'Warp', 'zed.dev': 'Zed', 'claude.com': 'Claude', 'chatgpt.com': 'ChatGPT', 'openai.com': 'OpenAI',
  'perplexity.ai': 'Perplexity', 'spline.design': 'Spline', 'rive.app': 'Rive', 'krea.ai': 'Krea', 'runwayml.com': 'Runway', 'jitter.video': 'Jitter',
  'folk.app': 'folk', 'readwise.io': 'Readwise', 'coda.io': 'Coda', 'shapeof.ai': 'Shape of AI',
  '21st.dev': '21st.dev', 'aceternity.com': 'Aceternity UI', 'magicui.design': 'Magic UI', 'reactbits.dev': 'React Bits', 'ui.shadcn.com': 'shadcn/ui',
  'motion-primitives.com': 'Motion Primitives', 'animata.design': 'Animata', 'cult-ui.com': 'Cult UI', 'originui.com': 'Origin UI', 'uiverse.io': 'Uiverse',
  'hover.dev': 'Hover.dev', 'skiper-ui.com': 'Skiper UI', 'ui8.net': 'UI8', 'untitledui.com': 'Untitled UI',
  'designspells.com': 'Design Spells', '60fps.design': '60fps', 'spottedinprod.com': 'Spotted in Prod', 'uisources.com': 'UI Sources', 'tympanus.net': 'Codrops',
  'saasframe.io': 'SaaSFrame', 'lottiefiles.com': 'LottieFiles', 'codepen.io': 'CodePen', 'rauno.me': 'Rauno', 'emilkowal.ski': 'Emil Kowalski', 'motion.dev': 'Motion',
  'producthunt.com': 'Product Hunt', 'peerlist.io': 'Peerlist', 'uneed.best': 'Uneed', 'betalist.com': 'BetaList', 'microlaunch.net': 'Microlaunch',
  'launchingnext.com': 'Launching Next', 'theresanaiforthat.com': "There's An AI For That",
  'component.gallery': 'Component Gallery', 'm3.material.io': 'Material 3', 'material.io': 'Material', 'fluent2.microsoft.design': 'Fluent 2',
  'carbondesignsystem.com': 'IBM Carbon', 'atlassian.design': 'Atlassian Design', 'polaris.shopify.com': 'Shopify Polaris', 'primer.style': 'GitHub Primer',
  'spectrum.adobe.com': 'Adobe Spectrum', 'lightningdesignsystem.com': 'Salesforce Lightning', 'blueprintjs.com': 'Palantir Blueprint',
  'cloudscape.design': 'AWS Cloudscape', 'developer.apple.com': 'Apple HIG', 'design.gitlab.com': 'GitLab Pajamas', 'experience.sap.com': 'SAP Fiori',
  'paste.twilio.design': 'Twilio Paste', 'eui.elastic.co': 'Elastic UI', 'designsystem.digital.gov': 'U.S. Web Design System', 'nasa.github.io': 'NASA',
  'design-system.service.gov.uk': 'GOV.UK Design System', 'microsoft.design': 'Microsoft Design', 'learn.microsoft.com': 'Microsoft Learn',
  'microsoft.com': 'Microsoft', 'architect.salesforce.com': 'Salesforce Architects', 'salesforce.com': 'Salesforce', 'palantir.com': 'Palantir',
  'pair.withgoogle.com': 'Google PAIR', 'aiuxplayground.com': 'AI UX Playground', 'anthropic.com': 'Anthropic',
};
const siteName = (s, none = 'Product site') => NAMES[s] || (s ? s.split('.')[0].replace(/^./, c => c.toUpperCase()) : none);
// Design guidelines and component libraries in the shipped lists: references, not products with demo videos.
const GUIDES = new Set(['developer.apple.com', 'm3.material.io', 'material.io', 'atlassian.design', 'primer.style', 'shapeof.ai', 'polaris.shopify.com',
  'carbondesignsystem.com', 'spectrum.adobe.com', 'uppy.io', 'sonner.emilkowal.ski', 'tiptap.dev', 'component.gallery', 'fluent2.microsoft.design',
  'lightningdesignsystem.com', 'blueprintjs.com', 'cloudscape.design', 'design.gitlab.com', 'experience.sap.com', 'paste.twilio.design', 'eui.elastic.co',
  'designsystem.digital.gov', 'nasa.github.io', 'design-system.service.gov.uk', 'microsoft.design', 'learn.microsoft.com', 'architect.salesforce.com',
  'pair.withgoogle.com', 'aiuxplayground.com']);
// Components the design systems document page by page (a data table, a dialog, a date picker): their makers' own
// guidance shows the pattern exactly, with its states.
const SYSTEM_PATTERNS = new Set(['data-table', 'modal', 'toast', 'tabs', 'date-picker', 'form', 'navigation', 'navbar', 'breadcrumbs', 'empty-state',
  'notifications', 'accordion', 'tooltip', 'popover', 'stepper', 'upload', 'search', 'filters', 'bulk-actions', 'skeleton', 'loader', 'toggle', 'slider',
  'color-picker', 'bottom-sheet', 'tab-bar', 'error-page', 'login', 'signup', 'settings', 'command-palette', 'chart', 'dashboard', 'code-editor',
  'calendar', 'file-manager', 'rich-text', 'comments', 'design-system', 'typography', 'carousel', 'drag-drop', 'kanban', 'node-editor', 'map', 'admin',
  'tree-view', 'pagination', 'split-view', 'context-menu', 'timeline']);

// Component-level patterns, which component kits show as live, animated previews.
const KIT_PATTERNS = new Set(['toggle', 'slider', 'microinteraction', 'loader', 'skeleton', 'toast', 'modal', 'tabs', 'accordion', 'carousel', 'date-picker',
  'color-picker', 'tooltip', 'popover', 'form', 'navbar', 'cursor-effect', 'scroll', '3d', 'typography', 'motion', 'upload', 'drag-drop', 'stepper',
  'bottom-sheet', 'tab-bar', 'pricing', 'testimonials', 'feature-section', 'landing', 'footer', 'ai-prompt', 'ai-loading', 'search', 'login', 'signup',
  'empty-state', 'notifications', 'gallery', 'product-card', 'command-palette', 'widget', 'context-menu', 'pagination']);
// Patterns that are about movement, where a still says little.
const MOTION_PATTERNS = new Set(['microinteraction', 'motion', 'scroll', 'cursor-effect', '3d', 'loader', 'skeleton', 'toggle', 'ai-loading', 'carousel',
  'drag-drop', 'toast', 'bottom-sheet', 'tab-bar', 'gen-ui', 'ai-voice', 'slider', 'accordion']);
const headOf = i => i.slots.find(s => s.role !== 'in') || i.slots[0];
/** An ask about AI (a pattern of the AI family, or an agent, a copilot, an assistant): the AI design systems answer it. */
export const isAiAsk = i => i.slots.some(s => s.ids.some(id => id.startsWith('ai-') || id === 'gen-ui'))
  || /\b(ai|agents?|agentic|copilots?|assistants?|llms?|genai|generative)\b/i.test(i.ask || '');
/** A component the design systems document, an enterprise ask, or a design system itself. */
export const wantsSystems = i => {
  const h = headOf(i);
  if (i.mods.includes('enterprise') || i.slots.some(s => s.ids.includes('design-system'))) return true;
  return !!h && (h.synthetic ? !!i.brief?.component : h.ids.length <= 3 && h.ids.some(id => SYSTEM_PATTERNS.has(id)));
};
/** Asks for a component (a toggle, an AI prompt box): kits show it built and moving. */
export const wantsKits = i => { const h = headOf(i); return !!h && (h.synthetic ? !!i.brief?.component : h.ids.length <= 3 && h.ids.some(id => KIT_PATTERNS.has(id))); };
/** Asks for movement: GIFs or videos asked for, or a pattern that is movement. */
export const wantsMotion = i => i.media.some(m => m === 'gif' || m === 'video') || (i.slots.length > 0 && (headOf(i).synthetic ? !!i.brief?.motion : headOf(i).ids.length <= 3 && headOf(i).ids.some(id => MOTION_PATTERNS.has(id))));

const GROUPS = [
  { key: 'libraries', name: 'Mobbin · Page Flows · Refero', origin: 'Shipped', sourceKey: 'library', lazy: i => isWebAsk(i) },
  { key: 'galleries', name: 'Awwwards · Godly · Land-book', origin: 'Shipped', sourceKey: 'gallery', lazy: i => !isWebAsk(i) },
  // (Boards mostly repost shots: with a pattern's products known, they wait for "Search wider".)
  { key: 'boards', name: 'Pinterest · Savee · Cosmos', origin: 'Curated', sourceKey: 'board', lazy: i => shippedFor(i).length > 0 },
  { key: 'shots', name: 'Dribbble · Behance', origin: 'Concept', sourceKey: 'platform', lazy: () => false },
  // Flagship sites at large, for patterns whose products aren't known by name.
  { key: 'flagship', name: 'Linear · Notion · Airtable · Raycast…', origin: 'Shipped', sourceKey: 'flagship', lazy: () => false, applies: i => shippedFor(i).length < 2 },
  { key: 'kits', name: '21st.dev · Aceternity · Magic UI…', origin: 'Kit', sourceKey: 'kit', lazy: i => !wantsKits(i) },
  { key: 'motion', name: 'Design Spells · 60fps · Codrops…', origin: 'Motion', sourceKey: 'motion', lazy: i => !wantsMotion(i) },
  // The last month's launches: run straight away when the ask wants what's new ("latest", "launches", "2026").
  { key: 'launches', name: 'Product Hunt · Peerlist · Uneed', origin: 'Launch', sourceKey: 'launch', none: 'Launch', lazy: i => !i.fresh },
  // The design systems of the teams that set the bar, for what they document: a component, an enterprise
  // screen, a design system. The AI and agentic pattern libraries, for every AI ask. The systems' motion
  // guidance, for movement. Each only where it answers the ask: every hunt runs them all (the site searches
  // wide by default), and each search spends the shared free allowance.
  { key: 'systems', name: 'Material · Fluent · Carbon · Blueprint…', origin: 'System', sourceKey: 'system', none: 'Design system', lazy: () => false, applies: i => wantsSystems(i) },
  { key: 'ai-systems', name: 'Cloudscape · Carbon for AI · HAX · Rovo…', origin: 'System', sourceKey: 'ai-system', none: 'AI design system', lazy: () => false, applies: i => isAiAsk(i) },
  { key: 'motion-systems', name: 'Material · Carbon · Fluent motion', origin: 'System', sourceKey: 'motion-system', none: 'Design system', lazy: () => false, applies: i => wantsMotion(i) },
  { key: 'web', name: 'Open web', origin: 'Web', sourceKey: 'web', lazy: () => true },
];
const GROUP = Object.fromEntries(GROUPS.map(g => [g.key, g]));

/** The first sentence of a description, as a card title. */
export function headline(desc) {
  const s = String(desc || '').replace(/\s+/g, ' ').trim();
  const m = s.match(/^(.{20,140}?[.!?])(\s|$)/);
  return (m ? m[1] : s.slice(0, 120)).replace(/[.!?]$/, '');
}

/**
 * The largest size the image's CDN serves for a card (and for the lightbox): Pinterest and Behance
 * thumbnails and Dribbble's 400px previews are what the search returns.
 */
export function sharp(src) {
  const u = String(src || '');
  if (/^https:\/\/i\.pinimg\.com\/(\d+x|\d+x\d+_RS)\//.test(u)) { const v = u.replace(/\.com\/[^/]+\//, '.com/736x/'); return { src: v, full: v }; }
  if (/^https:\/\/cdn\.dribbble\.com\/userupload\//.test(u) && !/\.(mp4|webm)(\?|$)/i.test(u)) {
    const base = u.split('?')[0];
    return { src: `${base}?resize=1024x768&vertical=center`, full: `${base}?resize=1600x1200&vertical=center` };
  }
  if (/^https:\/\/mir-s3-cdn-cf\.behance\.net\//.test(u)) {
    const v = u.replace(/\/project_modules\/(disp|max_632|max_808|max_1200)\//, '/project_modules/1400/').replace(/\/projects\/(115|202|230|404)\//, '/projects/808/');
    return { src: v, full: v };
  }
  return { src: u, full: null };
}

/** A proxy result as a hunt item. Described items are matched on what the image shows. */
export function webItem(r, g, q) {
  if (!r?.src) return null;
  const name = siteName(r.site, g.none), im = sharp(r.src), video = r.video || /\.(mp4|webm|mov)(\?|$)/i.test(r.src);
  return {
    id: `web-${r.src}`,
    title: headline(r.desc) || r.title || name,
    desc: r.desc || '',
    context: [name, r.title && !r.desc ? r.title : null].filter(Boolean).join(' · '),
    url: r.page || r.src, multi: true, described: !!r.desc, variety: r.page || r.src, // each a different product
    // The description was written for this search: where it repeats the search's words, it's no evidence.
    echo: r.desc && q ? [q] : null,
    media: { type: video ? 'video' : /\.gif(\?|$)/i.test(r.src) ? 'gif' : 'image', src: im.src, full: im.full },
    source: name, sourceKey: g.sourceKey, origin: g.origin,
    // The page the picture is on, as its author titled it ("AI Chat Assistant App: Dark Mode"), and the
    // picture's alt text: evidence the search didn't write.
    pageTitle: r.desc ? r.title || '' : '', alt: r.alt || '',
    // Libraries, galleries, shots, kits and motion showcases hold design work; boards, product sites,
    // launch boards and the open web hold anything.
    // (The AI pattern libraries include whole company sites, microsoft.com and palantir.com: not design work alone.)
    native: !['web', 'boards', 'flagship', 'launches', 'ai-systems'].includes(g.key), pop: g.key === 'web' ? 0.3 : 0.55,
  };
}

/** The products known for an ask's pattern, best first (a family ask takes its patterns' best in turn). */
export function shippedFor(intent, from = 0, n = 3) {
  // Content words beyond the pattern ("…for legal research") aren't on a product's feature pages.
  if (!intent?.slots?.length || intent.must?.length) return [];
  // The taxonomy's list for the pattern, or else the language model's read of the ask.
  return productsFor(intent).slice(from, from + n).map(({ site, brand: b, feature }) =>
    ({ site, brand: b || siteName(site), feature, q: [b, feature].filter(Boolean).join(' '), ev: norm(feature || '').trim() || null }));
}

/** A product page's picture: what the page says around it (alt, heading, nearby words), its own page title and address. */
export function productItem(r, pick) {
  if (!r?.src) return null;
  const im = sharp(r.src);
  let path = '';
  try { path = decodeURIComponent(new URL(r.page || r.src).pathname).replace(/[-_/.]+/g, ' '); } catch { /* not a URL */ }
  const said = [r.alt, r.heading].filter(Boolean).join(' · ');
  return {
    id: `web-${r.src}`,
    title: headline(r.desc) || said || r.title || pick.brand,
    desc: r.desc || '', near: r.near || '',
    context: [pick.brand, r.title, path].filter(Boolean).join(' · '),
    url: r.page || r.src, multi: true, described: !!r.desc, variety: r.page || r.src,
    echo: r.desc ? [pick.q] : null,
    media: { type: r.video ? 'video' : /\.gif(\?|$)/i.test(r.src) ? 'gif' : 'image', src: im.src, full: r.video ? null : im.full },
    source: pick.brand, sourceKey: 'flagship', origin: 'Shipped', native: false, pop: r.video ? 0.7 : 0.6,
    // The feature as the product names it ("AI autofill"): evidence for the pattern on its own page.
    product: { site: pick.site, ev: pick.ev, said },
  };
}

/** Per group: the phrasing to try first and the one to fall back on if it finds next to nothing. */
export function queries(intent, g) {
  const bare = bareQuery(intent), full = designQuery(intent);
  // How designers title the pattern, when that differs from the ask's words ("ai editing table" → "ai table").
  const head = intent.slots.find(s => s.role !== 'in') || intent.slots[0];
  const d = head?.design || (head && head.ids.length === 1 ? label(head.ids[0])?.design : null);
  const named = d && d !== bare && !bare.includes(d) ? d : null;
  const two = (a, b) => [a, b !== a ? b : null].filter(Boolean);
  // A pattern only the language model named: literal search rarely finds a detail by its name, so the second
  // phrasing is the screen it lives on ("card details screen"), where results must still show it.
  if (head?.synthetic && head.where) {
    const place = words(head.where, intent.platform?.id || '', intent.mods.includes('mobile') ? 'mobile app' : '');
    if (g.key === 'galleries') return two(words(bare, 'website'), words(head.where, 'website'));
    if (g.key === 'kits') return two(words(bare, 'component'), words(head.design || bare, 'component'));
    return two(bare, place);
  }
  if (g.key === 'shots') return two(bare, named || full);
  if (g.key === 'boards') return two(`${bare} ui design`, named ? words(named, 'ui') : full);
  if (g.key === 'galleries') return two(`${bare} website`, full.replace(/\bui$/, 'website'));
  if (g.key === 'flagship') return two(bare, named || full);
  if (g.key === 'kits') return two(words(bare, 'component'), named ? words(named, 'component') : words('animated', bare));
  if (g.key === 'motion') return two(words(bare, 'animation'), words(named || bare, 'interaction'));
  if (g.key === 'launches') return two(bare, named || full);
  // Design systems title a page by the component ("Data table", "Dialog"); AI libraries by the pattern.
  if (g.key === 'systems') return two(bare, words(named || bare, 'component'));
  if (g.key === 'ai-systems') return two(bare, words(named || bare, 'pattern'));
  if (g.key === 'motion-systems') return two(words(bare, 'motion'), words(named || bare, 'animation'));
  return two(full, named ? words(named, 'ui') : bare);
}
// Words joined once each ("animation pull" + "animation" stays "animation pull").
const words = (...parts) => [...new Set(parts.join(' ').split(/\s+/).filter(Boolean))].join(' ');

const groupSources = GROUPS.map(g => ({
  key: g.key, name: g.name, needs: 'DESIGN_PROXY',
  enabled: () => !!env().DESIGN_PROXY,
  lazy: plan => g.lazy(plan.intent),
  applies: plan => (g.applies ? g.applies(plan.intent) : true),
  async search(plan) {
    // (Browsers send their own Origin; the Node server names the local one the proxy allows.)
    const base = env().DESIGN_PROXY.replace(/\/$/, '');
    const pages = [];
    const run = async q => {
      const d = await get(`${base}/web?q=${enc(q)}&group=${g.key}`, { timeout: 15000, ttl: 3600e3, headers: { origin: 'http://localhost:4173' } });
      if (d.error) throw new Error(d.error);
      if (g.origin === 'System') pages.push(...(d.pages || []));
      return (d.items || []).map(r => webItem(r, g, q)).filter(Boolean);
    };
    const [q, alt] = queries(plan.intent, g);
    let items = await run(q);
    // Few of them show the pattern: one more search, in the other phrasing.
    const head = plan.intent.slots.find(s => s.role !== 'in') || plan.intent.slots[0];
    const onBrief = head ? items.filter(it => names(`${it.title} ${it.desc}`, head)).length : items.length;
    if (alt && onBrief < 3) {
      const seen = new Set(items.map(it => it.media.src));
      items = [...items, ...(await run(alt).catch(() => [])).filter(it => !seen.has(it.media.src))];
    }
    // A design system's own page for the pattern: its guidance, linked beside the brief ("Defined by").
    if (pages.length) items.refs = refsOf(pages, head);
    return items;
  },
}));

const hostOf = u => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return ''; } };
// Design guidance: the systems' own sites, and on a company's wider site only its design pages (Apple's Human
// Interface Guidelines, SAP Fiori, Microsoft's HAX Toolkit): never its marketplace, docs or tutorials.
const GUIDANCE = {
  'component.gallery': true, 'm3.material.io': true, 'material.io': true, 'fluent2.microsoft.design': true, 'carbondesignsystem.com': true,
  'atlassian.design': true, 'polaris.shopify.com': true, 'primer.style': true, 'spectrum.adobe.com': true, 'lightningdesignsystem.com': true,
  'blueprintjs.com': true, 'cloudscape.design': true, 'design.gitlab.com': true, 'paste.twilio.design': true, 'eui.elastic.co': true,
  'designsystem.digital.gov': true, 'design-system.service.gov.uk': true, 'microsoft.design': true, 'pair.withgoogle.com': true,
  'shapeof.ai': true, 'aiuxplayground.com': true,
  'developer.apple.com': /^\/design\//, 'experience.sap.com': /^\/fiori-design/, 'microsoft.com': /\/haxtoolkit\//,
  'learn.microsoft.com': /\/design\/|ux-guidance/, 'architect.salesforce.com': /^\/design\//,
};
const GUIDE_NAME = { 'microsoft.com': 'Microsoft HAX Toolkit', 'developer.apple.com': 'Apple HIG', 'experience.sap.com': 'SAP Fiori' };
/** The design system a page belongs to, if it is one of their guidance pages (the longest host first). */
function siteKey(u) {
  let host = '', path = '';
  try { const x = new URL(u); host = x.hostname.replace(/^www\./, ''); path = x.pathname; } catch { return null; }
  const k = Object.keys(GUIDANCE).filter(k => host === k || host.endsWith(`.${k}`)).sort((a, b) => b.length - a.length)[0];
  return k && (GUIDANCE[k] === true || GUIDANCE[k].test(path)) ? k : null;
}
/**
 * The design systems' pages that name the pattern (their title does: "Data table – Carbon Design System"),
 * one per system, in the search's order: where the teams that set the bar define it.
 */
export function refsOf(pages, head) {
  const out = [], seen = new Set();
  for (const p of pages) {
    const k = siteKey(p?.url), title = String(p?.title || '').trim(), name = k && (GUIDE_NAME[k] || NAMES[k] || siteName(k));
    if (!k || !title || !/^https:\/\//.test(p.url) || seen.has(name) || (head && !names(title, head))) continue;
    seen.add(name);
    out.push({ url: p.url, title: title.slice(0, 120), name });
  }
  return out.slice(0, 6);
}

/**
 * The pattern's products, each searched on its own site (one search each, kept a week at the edge, so a
 * pattern's products cost their searches once): the best three now, five more on "Search wider".
 */
const productSource = (key, name, from, n, lazy) => ({
  key, name, needs: 'DESIGN_PROXY',
  enabled: () => !!env().DESIGN_PROXY,
  applies: plan => shippedFor(plan.intent, from, n).length > 0,
  lazy: () => lazy,
  async search(plan) {
    const base = env().DESIGN_PROXY.replace(/\/$/, '');
    const picks = shippedFor(plan.intent, from, n);
    const lists = await Promise.all(picks.map(p => get(`${base}/web?q=${enc(p.q)}&group=products&sites=${enc(p.site)}`, { timeout: 15000, ttl: 3600e3, headers: { origin: 'http://localhost:4173' } })
      .then(d => (d.items || []).map(r => productItem(r, p)).filter(Boolean))
      .catch(() => [])));
    return lists.flat();
  },
});

// Launch boards title a launch "Rows AI – The spreadsheet that thinks | Product Hunt": the product is the first part.
const LAUNCH_SITE = /\s*[|·–—-]\s*(product hunt|peerlist[^|]*|uneed[^|]*|betalist[^|]*|microlaunch[^|]*|launching next[^|]*|there'?s an ai for that[^|]*)\s*$/i;
const NOT_A_PRODUCT = /^(the )?(best|top|new|latest|trending|leaderboard|launch(es)?|products?|alternatives?|reviews?|tools?|startups?|daily|weekly|monthly|discover|explore|categories|topics?|collections?|product hunt|peerlist|uneed|betalist|microlaunch|launching next|there'?s an ai for that)\b/i;

/** The product a launch board's page is about, from its title or else its address; null for lists and categories. */
export function launchName(title, page) {
  let t = String(title || '').replace(LAUNCH_SITE, '').replace(LAUNCH_SITE, '').trim();
  t = t.split(/\s+[|–—-]\s+|:\s+/)[0].replace(/\s*\((19|20)\d\d\)\s*$/, '').replace(/\s+(reviews?|launches|alternatives)$/i, '').replace(/\s+v?\d+(\.\d+)*$/i, '').trim();
  if (t && t.split(/\s+/).length <= 4 && t.length <= 40 && !NOT_A_PRODUCT.test(t) && !/\b(best|top \d+|alternatives|vs\.?|ideas)\b/i.test(t)) return t;
  // /products/rows-ai, /posts/rows-ai, /tool/rows-ai, /startups/rows-ai, /ai/rows-ai, /project/rows-ai
  const m = String(page || '').match(/\/(?:products|posts|tool|tools|startups|ai|p|project)\/([a-z0-9-]{2,40})(?:[/?#]|$)/i);
  const w = m ? m[1].replace(/-\d+$/, '').split('-').filter(Boolean) : [];
  return w.length && w.length <= 4 ? w.map(x => x[0].toUpperCase() + x.slice(1)).join(' ') : null;
}

/**
 * The month's launches that fit the ask, looked at up close: for two launched products (those with on-brief
 * launch pictures first, then the launch pages the search ranked highest), a search of the open web for the
 * product and the pattern (two searches; on demand).
 */
const launchDive = {
  key: 'launch-dive', name: 'Launched products, up close', needs: 'DESIGN_PROXY',
  enabled: () => !!env().DESIGN_PROXY,
  applies: plan => plan.intent.slots.length > 0 || plan.intent.must.length > 0,
  lazy: () => true,
  async search(plan) {
    const base = env().DESIGN_PROXY.replace(/\/$/, ''), g = GROUP.launches, opt = { timeout: 15000, ttl: 3600e3, headers: { origin: 'http://localhost:4173' } };
    // The launches source's own search (the same question, so the browser's or the edge's copy).
    const [q] = queries(plan.intent, g);
    const d = await get(`${base}/web?q=${enc(q)}&group=launches`, opt);
    const tally = new Map(), add = (name, k) => { if (name && !tally.has(name)) tally.set(name, { name, n: 0, best: 0, k }); return tally.get(name); };
    (d.pages || []).forEach((p, k) => add(launchName(p.title, p.url), k));
    for (const r of d.items || []) {
      const it = score(webItem(r, g, q), plan.intent, plan.strictness), t = it && add(launchName(r.title, r.page), 99);
      if (t) { t.n++; t.best = Math.max(t.best, it.score); }
    }
    const top = [...tally.values()].sort((a, b) => b.n - a.n || b.best - a.best || a.k - b.k).slice(0, 2);
    const what = bareQuery(plan.intent);
    const lists = await Promise.all(top.map(({ name }) => {
      const dq = words(name, what);
      return get(`${base}/web?q=${enc(dq)}&group=web`, opt).then(x => (x.items || []).map(r => {
        const it = webItem(r, { ...g, key: 'web', none: name }, dq);
        if (it) Object.assign(it, { source: name, context: `${name} · ${it.context}`, pop: 0.5, launch: name });
        return it;
      }).filter(Boolean)).catch(() => []);
    }));
    return lists.flat();
  },
};

/** Does a YouTube channel belong to the product ("Notion", "Linear HQ", "Airtable")? */
export function ownChannel(channel, brand, site) {
  // (A creator's "Notion Mastery" is not Notion.)
  const n = x => norm(x || '').replace(/\s+/g, '').replace(/(hq|app|inc|official|team|tv|labs)$/, '');
  const c = n(channel);
  return !!c && [n(brand), n(String(site || '').split('.')[0])].some(b => b.length >= 3 && c === b);
}

/** A YouTube video found for a product's feature: the product's own channel makes it a shipped demo. */
export function videoItem(v, pick) {
  if (!v?.id || v.duration > 20 * 60) return null; // talks and streams aren't interaction references
  const official = ownChannel(v.channel, pick.brand, pick.site);
  return {
    id: `yt-${v.id}`, title: v.title || '', desc: v.desc || '', context: [v.channel, pick.brand].filter(Boolean).join(' · '),
    url: `https://www.youtube.com/watch?v=${v.id}`,
    media: { type: 'embed', provider: 'youtube', id: v.id, poster: v.poster || `https://i.ytimg.com/vi/${v.id}/hqdefault.jpg` },
    source: official ? pick.brand : 'YouTube', sourceKey: official ? 'demo' : 'youtube', origin: official ? 'Shipped' : 'Video',
    author: v.channel || '', date: v.published || undefined, duration: v.duration || 0, views: v.views || 0,
    // Short official demos first: a minute of the feature beats a half-hour walkthrough.
    pop: Math.min(1, Math.log10((v.views || 0) + 1) / 6.5 + (v.duration && v.duration <= 180 ? 0.15 : 0)),
    ev: pick.ev, official,
  };
}

/** The products (not guidelines) known for the pattern: whose demo videos to look for. */
export const demoPicks = intent => shippedFor(intent, 0, 10).filter(p => !GUIDES.has(p.site) && p.q.includes(' ')).slice(0, 3);

/** The products' own demo videos of the feature, from YouTube through the proxy (needs its YouTube key). */
const demoSource = {
  key: 'demos', name: 'Product demo videos', needs: 'DESIGN_PROXY',
  enabled: () => !!env().DESIGN_PROXY,
  applies: plan => !!env().DESIGN_VIDEOS && demoPicks(plan.intent).length > 0,
  lazy: () => false,
  async search(plan) {
    const base = env().DESIGN_PROXY.replace(/\/$/, '');
    const lists = await Promise.all(demoPicks(plan.intent).map(p => get(`${base}/videos?q=${enc(p.q)}`, { timeout: 15000, ttl: 6 * 3600e3, headers: { origin: 'http://localhost:4173' } })
      .then(d => { if (d.error) throw new Error(d.error); return (d.items || []).map(v => videoItem(v, p)).filter(Boolean); })
      .catch(() => [])));
    return lists.flat();
  },
};

export const webSources = [
  productSource('products', 'Shipped products', 0, 3, false),
  demoSource,
  ...groupSources,
  launchDive,
  productSource('products-more', 'More shipped products', 3, 2, true),
];

