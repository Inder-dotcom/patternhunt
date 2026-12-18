// The design web, live, through the site's search proxy (proxy/worker.js → Tavily). One source per
// group of sites, so each shows its own status and the brief stays honest about where work comes from:
//   libraries  screens captured from shipped apps (Mobbin, Page Flows, Screensdesign, Refero…)
//   galleries  award-level live websites (Awwwards, Godly, Land-book, Siteinspire, Saaspo…)
//   boards     what designers save (Pinterest, Savee, Cosmos)
//   shots      designers' own work (Dribbble, Behance)
//   flagship   the products known for their craft, on their own pages (Linear, Notion, Airtable…)
//   web        anywhere else
// And, when the taxonomy knows who shipped the pattern best (Notion's AI autofill, Airtable's AI field…),
// each of those products is searched on its own pages: their pictures with the page's own words.
// Every image comes with a description of what it shows ("A Notion interface displays a command
// palette…"), which is what results are matched against. Each search spends one of the proxy's
// free searches, so a hunt runs the groups that fit the ask and the rest wait for "Search wider".
// Search is literal: when few results name the pattern, a group tries one more phrasing.
import { get, enc, env } from '../http.js';
import { designQuery, bareQuery, label } from '../intent.js';
import { names } from '../rank.js';
import { norm } from '../query.js';

// Website patterns live in galleries; product patterns in screen libraries.
const WEB_PATTERNS = new Set(['landing', 'feature-section', 'pricing', 'footer', 'testimonials', 'portfolio', 'blog', 'scroll', '3d', 'cursor-effect', 'typography', 'navbar', 'docs', 'motion']);
export const isWebAsk = intent => intent.mods.includes('web') || intent.slots.some(s => s.ids.some(id => WEB_PATTERNS.has(id)));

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
};
const siteName = s => NAMES[s] || (s ? s.split('.')[0].replace(/^./, c => c.toUpperCase()) : 'Product site');

const GROUPS = [
  { key: 'libraries', name: 'Mobbin · Page Flows · Refero', origin: 'Shipped', sourceKey: 'library', lazy: i => isWebAsk(i) },
  { key: 'galleries', name: 'Awwwards · Godly · Land-book', origin: 'Shipped', sourceKey: 'gallery', lazy: i => !isWebAsk(i) },
  // (Boards mostly repost shots: with a pattern's products known, they wait for "Search wider".)
  { key: 'boards', name: 'Pinterest · Savee · Cosmos', origin: 'Curated', sourceKey: 'board', lazy: i => shippedFor(i).length > 0 },
  { key: 'shots', name: 'Dribbble · Behance', origin: 'Concept', sourceKey: 'platform', lazy: () => false },
  // Flagship sites at large, for patterns whose products aren't known by name.
  { key: 'flagship', name: 'Linear · Notion · Airtable · Raycast…', origin: 'Shipped', sourceKey: 'flagship', lazy: () => false, applies: i => !shippedFor(i).length },
  { key: 'web', name: 'Open web', origin: 'Web', sourceKey: 'web', lazy: () => true },
];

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
  const name = siteName(r.site), im = sharp(r.src);
  return {
    id: `web-${r.src}`,
    title: headline(r.desc) || r.title || name,
    desc: r.desc || '',
    context: [name, r.title && !r.desc ? r.title : null].filter(Boolean).join(' · '),
    url: r.page || r.src, multi: true, described: !!r.desc, variety: r.page || r.src, // each a different product
    // The description was written for this search: where it repeats the search's words, it's no evidence.
    echo: r.desc && q ? [q] : null,
    media: { type: /\.gif(\?|$)/i.test(r.src) ? 'gif' : 'image', src: im.src, full: im.full },
    source: name, sourceKey: g.sourceKey, origin: g.origin,
    // Libraries, galleries and shots hold design work; boards, product sites and the open web hold anything.
    native: !['web', 'boards', 'flagship'].includes(g.key), pop: g.key === 'web' ? 0.3 : 0.55,
  };
}

/** The products known for an ask's pattern, best first (a family ask takes its patterns' best in turn). */
export function shippedFor(intent, from = 0, n = 3) {
  // Content words beyond the pattern ("…for legal research") aren't on a product's feature pages.
  if (!intent?.slots?.length || intent.must?.length) return [];
  const head = intent.slots.find(s => s.role !== 'in') || intent.slots[0];
  const lists = head.ids.map(id => label(id)?.shipped || []).filter(l => l.length);
  const all = [];
  for (let k = 0; lists.some(l => k < l.length); k++) for (const l of lists) if (l[k] && !all.includes(l[k])) all.push(l[k]);
  return all.slice(from, from + n).map(e => {
    const [site, brand, feature] = e.split('|');
    const b = brand === '-' ? null : brand;
    return { site, brand: b || siteName(site), feature, q: [b, feature].filter(Boolean).join(' '), ev: norm(feature || '').trim() || null };
  });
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
    media: { type: /\.gif(\?|$)/i.test(r.src) ? 'gif' : 'image', src: im.src, full: im.full },
    source: pick.brand, sourceKey: 'flagship', origin: 'Shipped', native: false, pop: 0.6,
    // The feature as the product names it ("AI autofill"): evidence for the pattern on its own page.
    product: { site: pick.site, ev: pick.ev, said },
  };
}

/** Per group: the phrasing to try first and the one to fall back on if it finds next to nothing. */
export function queries(intent, g) {
  const bare = bareQuery(intent), full = designQuery(intent);
  // How designers title the pattern, when that differs from the ask's words ("ai editing table" → "ai table").
  const head = intent.slots.find(s => s.role !== 'in') || intent.slots[0];
  const d = head && head.ids.length === 1 ? label(head.ids[0])?.design : null;
  const named = d && d !== bare && !bare.includes(d) ? d : null;
  const two = (a, b) => [a, b !== a ? b : null].filter(Boolean);
  if (g.key === 'shots') return two(bare, named || full);
  if (g.key === 'boards') return two(`${bare} ui design`, named ? `${named} ui` : full);
  if (g.key === 'galleries') return two(`${bare} website`, full.replace(/\bui$/, 'website'));
  if (g.key === 'flagship') return two(bare, named || full);
  return two(full, named ? `${named} ui` : bare);
}

const groupSources = GROUPS.map(g => ({
  key: g.key, name: g.name, needs: 'DESIGN_PROXY',
  enabled: () => !!env().DESIGN_PROXY,
  lazy: plan => g.lazy(plan.intent),
  applies: plan => (g.applies ? g.applies(plan.intent) : true),
  async search(plan) {
    // (Browsers send their own Origin; the Node server names the local one the proxy allows.)
    const base = env().DESIGN_PROXY.replace(/\/$/, '');
    const run = async q => {
      const d = await get(`${base}/web?q=${enc(q)}&group=${g.key}`, { timeout: 15000, ttl: 3600e3, headers: { origin: 'http://localhost:4173' } });
      if (d.error) throw new Error(d.error);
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
    return items;
  },
}));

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

export const webSources = [
  productSource('products', 'Shipped products', 0, 3, false),
  ...groupSources,
  productSource('products-more', 'More shipped products', 3, 5, true),
];

