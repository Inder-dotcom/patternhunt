// The language model's read of an ask, from the site's search proxy (proxy/brief.js on Workers AI, free).
// The parser reads every ask at once; the model's read corrects it where the parser read the wrong pattern
// ("latest ai video editor" is not a code editor) or none at all ("duolingo streaks"), and names the products
// known for patterns the taxonomy doesn't list. Answers are kept 30 days at the edge, so repeat asks are instant.
import { get, enc, env } from '../http.js';

/** How the parser read the ask, for the model to check: the patterns' names ("Code editor IDE"; "inside AI chat"). */
export function parserRead(intent) {
  return (intent?.slots || []).map(s => `${s.role === 'in' ? 'inside ' : ''}${(s.names || []).slice(0, 2).join(' / ')}`).join('; ');
}

// One request per ask: a read started while the ask was typed is the one the search waits for.
const pending = new Map();
export function readBrief(q, intent) {
  const base = env().DESIGN_PROXY;
  if (!base) return Promise.resolve(null);
  const url = `${base.replace(/\/$/, '')}/brief?q=${enc(String(q).toLowerCase().trim())}&read=${enc(parserRead(intent))}&v=5`;
  if (!pending.has(url)) {
    const p = get(url, { timeout: 12000, ttl: 6 * 3600e3, headers: { origin: 'http://localhost:4173' } }).then(d => d?.brief || null);
    pending.set(url, p);
    p.catch(() => pending.delete(url)); // (a failed read can be tried again)
  }
  return pending.get(url);
}
