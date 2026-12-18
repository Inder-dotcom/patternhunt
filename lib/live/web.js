// The design web, live, through the site's search proxy (proxy/worker.js → Tavily). One source per
// group of sites, so each shows its own status and the brief stays honest about where work comes from:
//   libraries  screens captured from shipped apps (Mobbin, Page Flows, Screensdesign, Refero…)
//   galleries  award-level live websites (Awwwards, Godly, Land-book, Siteinspire, Saaspo…)
//   boards     what designers save (Pinterest, Savee, Cosmos)
//   shots      designers' own work (Dribbble, Behance)
//   flagship   the products known for their craft, on their own pages (Linear, Notion, Airtable…)
//   web        anywhere else
// Every image comes with a description of what it shows ("A Notion interface displays a command
// palette…"), which is what results are matched against. Each search spends one of the proxy's
// free searches, so a hunt runs the groups that fit the ask and the rest wait for "Search wider".
// Search is literal: when few results name the pattern, a group tries one more phrasing.
import { get, enc, env } from '../http.js';
import { designQuery, bareQuery, label } from '../intent.js';
import { names } from '../rank.js';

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
  'folk.app': 'folk', 'readwise.io': 'Readwise', 'coda.io': 'Coda',
};
const siteName = s => NAMES[s] || (s ? s.split('.')[0].replace(/^./, c => c.toUpperCase()) : 'Product site');

const GROUPS = [
  { key: 'libraries', name: 'Mobbin · Page Flows · Refero', origin: 'Shipped', sourceKey: 'library', lazy: i => isWebAsk(i) },
  { key: 'galleries', name: 'Awwwards · Godly · Land-book', origin: 'Shipped', sourceKey: 'gallery', lazy: i => !isWebAsk(i) },
  { key: 'boards', name: 'Pinterest · Savee · Cosmos', origin: 'Curated', sourceKey: 'board', lazy: () => false },
  { key: 'shots', name: 'Dribbble · Behance', origin: 'Concept', sourceKey: 'platform', lazy: () => false },
  { key: 'flagship', name: 'Linear · Notion · Airtable · Raycast…', origin: 'Shipped', sourceKey: 'flagship', lazy: () => false },
  { key: 'web', name: 'Open web', origin: 'Web', sourceKey: 'web', lazy: () => true },
];

/** The first sentence of a description, as a card title. */
export function headline(desc) {
  const s = String(desc || '').replace(/\s+/g, ' ').trim();
  const m = s.match(/^(.{20,140}?[.!?])(\s|$)/);
  return (m ? m[1] : s.slice(0, 120)).replace(/[.!?]$/, '');
}

/** A proxy result as a hunt item. Described items are matched on what the image shows. */
export function webItem(r, g) {
  if (!r?.src) return null;
  const name = siteName(r.site);
  return {
    id: `web-${r.src}`,
    title: headline(r.desc) || r.title || name,
    desc: r.desc || '',
    context: [name, r.title && !r.desc ? r.title : null].filter(Boolean).join(' · '),
    url: r.page || r.src, multi: true, described: !!r.desc, variety: r.page || r.src, // each a different product
    media: { type: /\.gif(\?|$)/i.test(r.src) ? 'gif' : 'image', src: r.src },
    source: name, sourceKey: g.sourceKey, origin: g.origin,
    // Libraries, galleries and shots hold design work; boards, product sites and the open web hold anything.
    native: !['web', 'boards', 'flagship'].includes(g.key), pop: g.key === 'web' ? 0.3 : 0.55,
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

export const webSources = GROUPS.map(g => ({
  key: g.key, name: g.name, needs: 'DESIGN_PROXY',
  enabled: () => !!env().DESIGN_PROXY,
  lazy: plan => g.lazy(plan.intent),
  async search(plan) {
    // (Browsers send their own Origin; the Node server names the local one the proxy allows.)
    const base = env().DESIGN_PROXY.replace(/\/$/, '');
    const run = async q => {
      const d = await get(`${base}/web?q=${enc(q)}&group=${g.key}`, { timeout: 15000, ttl: 3600e3, headers: { origin: 'http://localhost:4173' } });
      if (d.error) throw new Error(d.error);
      return (d.items || []).map(r => webItem(r, g)).filter(Boolean);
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
