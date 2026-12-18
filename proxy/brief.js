// The ask, read by a language model: the prompt and the shape its answer is held to. Kept apart from
// worker.js so tests can load it without the worker.
const DOMAIN = /^[a-z0-9-]+(\.[a-z0-9-]+)+$/;
export const BRIEF_MODELS = ['@cf/meta/llama-3.3-70b-instruct-fp8-fast', '@cf/meta/llama-3.1-8b-instruct-fast'];
const BRIEF_SYSTEM = `You turn a designer's search into a precise brief for finding UI design inspiration: screenshots, GIFs and videos of real interfaces. Be exact: name the specific pattern asked for, never a broader one. Reply with one JSON object and nothing else.`;
const BRIEF_SHAPE = `{
 "pattern": the exact interface pattern, screen, component or interaction wanted, as designers name it (2-5 words),
 "also": up to 5 other names designers and products use for exactly this (never broader terms),
 "show": one sentence: what a screenshot of it shows,
 "evidence": 4 to 8 single words a description of such a screenshot would contain that are not words of the pattern's name,
 "parser_ok": true only if the parser's read names exactly this pattern (false if it is broader, narrower or different),
 "style": brands or styles named only as a look to follow (["Linear"] for "linear style changelog"), else [],
 "surface": "web" for websites and landing pages, "app" for product interfaces, or "both",
 "motion": true if the pattern is mainly movement or animation,
 "component": true if it is a single UI component (a toggle, an input, a menu, a card),
 "products": up to 6 real, well-known products whose shipped interface is known for exactly this, best first: [{"brand": "Notion", "site": "notion.com", "feature": "their own name for it"}],
 "search": how a designer would title a Dribbble shot of it (3-6 words)
}`;
const BRIEF_EXAMPLE = `Search: "notion like slash menu"
Parser read: "Popover / menu"
{"pattern":"slash command menu","also":["slash menu","block insert menu","insert menu"],"show":"A menu of blocks and commands opened by typing / in a document editor.","evidence":["blocks","commands","heading","bullet","editor","typing"],"parser_ok":false,"style":["Notion"],"surface":"app","motion":false,"component":true,"products":[{"brand":"Notion","site":"notion.com","feature":"slash commands"},{"brand":"Coda","site":"coda.io","feature":"slash commands"},{"brand":"Craft","site":"craft.do","feature":"slash commands"}],"search":"slash command menu ui"}`;

const clean = (v, n) => String(v ?? '').replace(/[\u0000-\u001f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
const list = (v, n, len) => (Array.isArray(v) ? v : []).map(x => clean(x, len)).filter(Boolean).slice(0, n);
/** The model's answer, kept to the shape the site reads: short strings, real-looking domains, no stock sites. */
export function tidyBrief(o, exclude = []) {
  if (!o || typeof o !== 'object') return null;
  const pattern = clean(o.pattern, 60);
  if (!pattern) return null;
  const products = (Array.isArray(o.products) ? o.products : []).map(p => ({
    brand: clean(p?.brand, 40), site: clean(p?.site, 60).toLowerCase().replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/\/.*$/, ''), feature: clean(p?.feature, 60),
  })).filter(p => p.brand && p.feature && DOMAIN.test(p.site) && !exclude.includes(p.site)).slice(0, 6);
  return {
    pattern, also: list(o.also, 5, 60), show: clean(o.show, 240), evidence: list(o.evidence, 8, 24).filter(w => !w.includes(' ')),
    parser_ok: o.parser_ok === true, style: list(o.style, 4, 40), surface: ['web', 'app', 'both'].includes(o.surface) ? o.surface : 'both',
    motion: o.motion === true, component: o.component === true, products, search: clean(o.search, 80),
  };
}
export const firstJson = t => { const s = String(t || ''), a = s.indexOf('{'), b = s.lastIndexOf('}'); try { return a >= 0 && b > a ? JSON.parse(s.slice(a, b + 1)) : null; } catch { return null; } };


export const briefMessages = (q, read) => [
  { role: 'system', content: `${BRIEF_SYSTEM}\nThe object has these fields:\n${BRIEF_SHAPE}\nExample:\n${BRIEF_EXAMPLE}` },
  { role: 'user', content: `Search: "${q}"\nParser read: "${read || 'nothing it knows'}"` },
];
/** Workers AI's answer (text with JSON in it, or JSON already parsed) as a tidy brief, or null. */
export const readBrief = (r, exclude) => tidyBrief(typeof r?.response === 'object' && r.response ? r.response : firstJson(r?.response ?? r), exclude);
