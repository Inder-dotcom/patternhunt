// Are.na boards, live, straight from the browser (free, no key). Designers keep channels named for
// what's in them ("UI Onboarding", "App / Empty State", "AI Interfaces"): human curation, the same
// signal Savee and Cosmos run on. A hunt finds channels whose name is the pattern itself, keeps the
// best-curated (followers, the curator's following, size, freshness), and pulls their latest saves.
import { get, enc } from '../http.js';
import { block } from '../sources/arena.js';
import { family, stem } from '../intent.js';
import { names } from '../rank.js';
import { norm } from '../query.js';

const API = 'https://api.are.na/v2';
const FILENAME = /\.(png|jpe?g|gif|webp|avif|mp4|mov|heic)(\?\S*)?$|^(img|image|screenshot|screen shot|scr|cleanshot|capture|photo|untitled)[\s_-]?\d*/i;

/** What to look up channels by: the pattern's short names, never the whole sentence. */
export function channelQueries(intent) {
  const head = intent.slots.find(s => s.role !== 'in') || intent.slots[0];
  if (!head) return intent.must.slice(0, 3).length ? [intent.must.slice(0, 3).join(' ')] : [];
  const qs = head.group && head.gi != null
    ? [`${family(head.gi).label} interface`, `${family(head.gi).label} ux`, ...intent.phrases.slice(0, 1)]
    : [head.combo || head.loose ? null : head.said, ...head.find.slice(0, 2), head.names[0]];
  return [...new Set(qs.filter(Boolean).map(q => q.toLowerCase()))].slice(0, 3);
}

// Words a channel's name carries around what it holds ("App / Onboarding", "Empty State Design").
const AROUND = new Set('ui ux app apps web mobile ios android design designs interface interfaces inspiration inspo pattern patterns component components example examples idea ideas screen screens flow flows state states interaction interactions micro animation animations motion library collection reference references misc'.split(' '));
const PREP = new Set(['with', 'for', 'in', 'on', 'of', 'from', 'by', 'about', 'at', 'into', 'like', 'vs', 'and', '&']);
/**
 * What a channel holds: the head word of its name's last part, less qualifiers ("App / Onboarding (Active,
 * Passive)" → onboarding, "tools with little toggles" → tools). Null when its name is all generic words.
 */
export function holds(title) {
  const part = String(title || '').replace(/\([^)]*\)|\[[^\]]*\]/g, ' ').split(/[/|:–—]+/).map(x => x.trim()).filter(Boolean).pop() || '';
  const w = norm(part).trim().split(' ').filter(Boolean);
  const cut = w.findIndex(x => PREP.has(x));
  return (cut > 0 ? w.slice(0, cut) : w).filter(x => !AROUND.has(x)).pop() || null;
}

/** How well curated a channel is: followers, its curator's following, size and freshness. */
export function curation(c) {
  const days = (Date.now() - Date.parse(c.updated_at || 0)) / 864e5;
  return Math.log1p(c.follower_count || 0) + 0.5 * Math.log1p(c.user?.follower_count || 0) + 0.6 * Math.log1p(Math.min(c.length || 0, 400)) + (days < 120 ? 0.4 : 0);
}

// A saved link's picture is a screenshot of the page: of a code host's page, it shows a README.
const CODE_HOST = /^https?:\/\/(www\.)?(github\.com|gitlab\.com|npmjs\.com|bitbucket\.org|stackoverflow\.com)\//i;

export function boardItem(b, c) {
  if (b?.class === 'Link' && CODE_HOST.test(b.source?.url || '')) return null;
  const it = block(b, `${c.title} · Are.na board by ${c.user?.full_name || c.user?.slug || 'a designer'}`);
  if (!it) return null;
  const title = String(it.title || '').trim();
  return {
    ...it, title: !title || FILENAME.test(title) ? c.title : title, own: !title || FILENAME.test(title) ? '' : title,
    board: `https://www.are.na/${c.user?.slug}/${c.slug}`, origin: it.origin === 'Curated' ? 'Curated' : it.origin,
    native: true, pop: Math.min(1, Math.log10(1 + (c.follower_count || 0)) / 2.3),
    // A saved link (not a shot on a design platform): its picture is the page's screenshot or share card.
    pageShot: b.class === 'Link' && it.source === 'Are.na',
  };
}

export default {
  key: 'arena', name: 'Are.na boards', needs: null,
  enabled: () => true,
  async search(plan) {
    const intent = plan.intent;
    const head = intent.slots.find(s => s.role !== 'in') || intent.slots[0];
    const qs = channelQueries(intent);
    if (!qs.length) return [];
    const found = await Promise.allSettled(qs.map(q => get(`${API}/search/channels?q=${enc(q)}&per=24`, { timeout: 6000, ttl: 6 * 3600e3 })));
    if (found.every(r => r.status === 'rejected')) throw found[0].reason;
    const chans = new Map();
    for (const r of found) for (const c of r.status === 'fulfilled' ? r.value.channels || [] : []) chans.set(c.slug, c);
    // The channel's name must be the pattern (or, for a free-form ask, carry its words), and be what it holds:
    // "Toggles", not "tools with little toggles".
    const mine = new Set((head ? [...head.terms, ...(head.names || [])] : intent.must).flatMap(t => norm(t).trim().split(' ')).filter(Boolean).map(stem));
    const kin = h => [...mine].some(m => m === h || (Math.min(m.length, h.length) >= 4 && (m.startsWith(h) || h.startsWith(m))));
    const named = c => (head ? names(c.title, head) : intent.must.every(w => c.title.toLowerCase().includes(w)))
      && (!holds(c.title) || kin(stem(holds(c.title))));
    const top = [...chans.values()]
      .filter(c => (c.length || 0) >= 6 && c.status !== 'private' && !c['nsfw?'] && named(c))
      .sort((a, b) => curation(b) - curation(a))
      .slice(0, 4);
    const pages = await Promise.allSettled(top.map(c => {
      const last = Math.max(1, Math.ceil((c.length || 1) / 40)); // newest saves are on the last page
      return get(`${API}/channels/${enc(c.slug)}/contents?per=40&page=${last}`, { timeout: 7000, ttl: 6 * 3600e3 });
    }));
    // A save named only by its board's name ("Toggles") must also look like the pattern (the vision check).
    return pages.flatMap((p, i) => p.status === 'fulfilled' ? (p.value.contents || []).map(b => boardItem(b, top[i])) : []).filter(Boolean)
      .map(it => ({ ...it, boardOnly: head ? !names(`${it.own} ${it.desc || ''}`, head) : false }));
  },
};
