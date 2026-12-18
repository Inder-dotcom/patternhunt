// The ask, read by a language model: the prompt and the shape its answer is held to. Kept apart from
// worker.js so tests can load it without the worker.
const DOMAIN = /^[a-z0-9-]+(\.[a-z0-9-]+)+$/;
export const BRIEF_MODELS = ['@cf/meta/llama-3.3-70b-instruct-fp8-fast', '@cf/meta/llama-3.1-8b-instruct-fast'];
const BRIEF_SYSTEM = `You turn a designer's search into a precise brief for finding UI design inspiration: screenshots, GIFs and videos of real interfaces. Be exact: name the specific pattern asked for, never a broader one.
Searches are often indirect: "how X handles Y when Z", "what happens after…", "something like X for Y", a product's name for a feature. Work out the interface moment meant, what is on screen at that moment (the menu that opens on a text selection, the preview a pasted link turns into), and name that, not the result it produces or the product in general.
Words about craft or feel (premium, beautiful, clean, modern, minimal, polished, slick, world class, delightful, sleek) say how good it should be, never what it is: leave them out of the pattern and its names.
Reply with one JSON object and nothing else.`;
const BRIEF_SHAPE = `{
 "pattern": the exact interface pattern, screen, component or interaction wanted, as designers name it (2-5 words),
 "names": up to 6 short phrases (2-3 words) that a screenshot's title, caption or alt text would use for exactly this ("freeze card", "card freeze", "lock card"), never broader terms,
 "where": the screen or place it appears on, 2-4 words ("card details screen"), or "" if it is a screen of its own,
 "show": one sentence: what a screenshot of it shows,
 "evidence": 4 to 8 single words a description of such a screenshot would contain that are not words of the pattern's name,
 "parser_ok": true if the parser's read is this pattern, even in other words; false if it is broader, narrower or a different thing,
 "style": brands or styles the search itself names only as a look to follow (["Linear"] for "linear style changelog"); [] if it names none,
 "surface": "web" for websites and landing pages, "app" for product interfaces, or "both",
 "motion": true if the pattern is mainly movement or animation,
 "component": true if it is a single UI component (a toggle, an input, a menu, a card),
 "documented": true if products show this feature on their own websites or help pages (a named feature like "Card Lock" or "AI autofill"); false for interactions no product page shows (pull to refresh, a hover effect),
 "products": up to 6 real products whose shipped interface is best known for exactly this, the category leaders first, each with its main domain and its own name for the feature: [{"brand": "Notion", "site": "notion.com", "feature": "AI autofill"}],
 "search": how a designer would title a Dribbble shot of it (3-6 words)
}`;
const BRIEF_EXAMPLE = `Search: "stripe like checkout address autocomplete"
Parser read: "Checkout"
{"pattern":"address autocomplete","names":["address autocomplete","address lookup","address suggestions"],"where":"checkout address form","show":"An address field suggesting matching addresses in a dropdown as the user types, inside a checkout form.","evidence":["street","postcode","dropdown","suggestions","typing","form"],"parser_ok":false,"style":["Stripe"],"surface":"both","motion":false,"component":true,"documented":true,"products":[{"brand":"Stripe","site":"stripe.com","feature":"Address Element"},{"brand":"Shopify","site":"shopify.com","feature":"address autocomplete"},{"brand":"Airbnb","site":"airbnb.com","feature":"address search"}],"search":"address autocomplete checkout ui"}

Search: "cmd k search"
Parser read: "Command palette"
{"pattern":"command palette","names":["command palette","command menu","cmd k menu","quick switcher"],"where":"","show":"A centered search box over the app, listing the commands and pages that match what is typed.","evidence":["shortcut","commands","results","keyboard","overlay"],"parser_ok":true,"style":[],"surface":"app","motion":false,"component":true,"documented":true,"products":[{"brand":"Linear","site":"linear.app","feature":"command menu"},{"brand":"Raycast","site":"raycast.com","feature":"Raycast"},{"brand":"Superhuman","site":"superhuman.com","feature":"command palette"}],"search":"command palette ui"}

Search: "what linear shows when you paste a link"
Parser read: "nothing it knows"
{"pattern":"link preview","names":["link preview","link unfurl","pasted link preview","rich link"],"where":"issue editor","show":"A pasted URL in a text editor turned into a card or chip with the page's title, icon and status.","evidence":["url","pasted","title","favicon","chip","embed"],"parser_ok":false,"style":[],"surface":"app","motion":false,"component":true,"documented":true,"products":[{"brand":"Linear","site":"linear.app","feature":"link previews"},{"brand":"Notion","site":"notion.com","feature":"link mentions"},{"brand":"Slack","site":"slack.com","feature":"link unfurling"}],"search":"link preview unfurl ui"}`;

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
    pattern, also: list(o.names || o.also, 6, 60), where: clean(o.where, 60), show: clean(o.show, 240), evidence: list(o.evidence, 8, 24).filter(w => !w.includes(' ')),
    parser_ok: o.parser_ok === true, style: list(o.style, 4, 40), surface: ['web', 'app', 'both'].includes(o.surface) ? o.surface : 'both',
    motion: o.motion === true, component: o.component === true, documented: o.documented !== false, products, search: clean(o.search, 80),
  };
}
export const firstJson = t => { const s = String(t || ''), a = s.indexOf('{'), b = s.lastIndexOf('}'); try { return a >= 0 && b > a ? JSON.parse(s.slice(a, b + 1)) : null; } catch { return null; } };


export const briefMessages = (q, read) => [
  { role: 'system', content: `${BRIEF_SYSTEM}\nThe object has these fields:\n${BRIEF_SHAPE}\nExamples:\n${BRIEF_EXAMPLE}` },
  { role: 'user', content: `Search: "${q}"\nParser read: "${read || 'nothing it knows'}"` },
];
/** Workers AI's answer (text with JSON in it, or JSON already parsed) as a tidy brief, or null. */
export const readBrief = (r, exclude) => tidyBrief(typeof r?.response === 'object' && r.response ? r.response : firstJson(r?.response ?? r), exclude);
