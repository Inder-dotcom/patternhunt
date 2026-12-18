// GitHub, live: the richest free source of real, shipped interface media.
//  - Merged pull requests whose title names the pattern: product teams (Zed, PostHog, Ghostty,
//    Payload…) attach screenshots and screen recordings of the exact UI change they shipped.
//  - Repositories implementing the pattern: their README demo GIFs, videos and screenshots.
// Unauthenticated search allows 10 calls/min per visitor; a token (API keys) raises it to 30.
import { get, enc, env } from '../http.js';

const API = 'https://api.github.com';
const BADGE = /shields\.io|badge|travis-ci|codecov|circleci|coveralls|gitter|discord|opencollective|sponsor|buymeacoffee|ko-fi|patreon|vercel\.com\/button|deploy|logo|icon|avatar|contrib\.rocks|star-history|api\.star|readme-stats|npmjs|bundlephobia|packagephobia|githubusercontent\.com\/u\/|emoji|twitter|product-?hunt|\/(instagram|linkedin|facebook|youtube|github|x|discord|slack)\.(png|jpe?g)$|\.svg(\?|$)/i;
const ATTACH = /^https:\/\/github\.com\/user-attachments\/assets\/[0-9a-f-]{36}$/i;

function headers() {
  const t = env().GITHUB_TOKEN;
  return t ? { authorization: `Bearer ${t}` } : {};
}
async function search(kind, q, per) {
  try {
    return await get(`${API}/search/${kind}?q=${enc(q)}&per_page=${per}${kind === 'issues' ? '&sort=reactions' : ''}`, { headers: headers(), timeout: 8000, ttl: 3600e3 });
  } catch (e) {
    if (/\b(403|429)\b/.test(e.message)) throw new Error(`rate limit reached${env().GITHUB_TOKEN ? '' : ': add a GitHub token under API keys'}`);
    throw e;
  }
}

/** Media in Markdown/HTML. Images are embedded; a bare attachment URL on its own line is a video. */
export function mediaIn(md, base) {
  const out = [];
  const push = (u, hint) => {
    u = String(u || '').trim().replace(/&amp;/g, '&');
    if (!u || u.startsWith('data:') || BADGE.test(u)) return;
    if (!/^https?:/i.test(u)) { if (!base) return; u = base + u.replace(/^\.?\//, ''); }
    u = u.replace(/^https:\/\/github\.com\/([^/]+\/[^/]+)\/(?:blob|raw)\/(.+)$/, 'https://raw.githubusercontent.com/$1/$2').replace(/\?raw=true$/, '');
    const p = u.split(/[?#]/)[0].toLowerCase();
    let type = /\.(mp4|webm|mov|m4v)$/.test(p) ? 'video' : /\.gif$/.test(p) ? 'gif'
      : /\.(png|jpe?g|webp|avif)$/.test(p) || /user-images\.githubusercontent|private-user-images|camo\.githubusercontent/.test(u) ? 'image' : null;
    if (!type && ATTACH.test(u)) type = hint === 'bare' ? 'video' : 'image';
    if (type) out.push(type === 'video' ? { type, src: u, poster: null } : { type, src: u });
  };
  for (const m of md.matchAll(/!\[[^\]]*\]\(\s*<?([^)\s>]+)>?(?:\s+"[^"]*")?\s*\)/g)) push(m[1]);
  for (const m of md.matchAll(/<(img|source|video)\b[^>]*?\bsrc\s*=\s*["']([^"']+)["']/gi)) push(m[2], m[1].toLowerCase() === 'img' ? 'img' : 'bare');
  for (const m of md.matchAll(/^[ \t]*(https:\/\/github\.com\/user-attachments\/assets\/[0-9a-f-]{36})[ \t]*$/gim)) push(m[1], 'bare');
  for (const m of md.matchAll(/^[ \t]*(https:\/\/\S+\.(?:mp4|mov|webm|gif))[ \t]*$/gim)) push(m[1], 'bare');
  // Motion first (the demo), then screenshots.
  return [...new Map(out.map(x => [x.src, x])).values()].sort((a, b) => (b.type !== 'image') - (a.type !== 'image'));
}

const lane = (intent, platformQ = true) => [platformQ && intent.platform?.gh].filter(Boolean).join(' ');
const quoted = p => `"${p.replace(/"/g, '')}"`;
/** How the head pattern is titled: "suggested prompts" OR "follow-up questions" OR … (3 per search). */
function titleQuery(intent, part = 0) {
  return intent.phrases.slice(part * 3, part * 3 + 3).map(quoted).join(' OR ');
}
/** The word that pins the head to where the user wants it: the context ("… in chat") or the domain ("… for ai"). */
export function pinWord(intent) {
  const ctx = intent.slots.find(s => s.role === 'in');
  const fam = new Set(['ai', 'llm', 'the', 'a', 'an']);
  if (ctx) return ctx.said.split(' ').filter(w => !fam.has(w)).sort((a, b) => b.length - a.length)[0] || null;
  // A head that already belongs to the domain (AI suggestions) needs no pin: search more of its phrasings instead.
  if (intent.domain == null || intent.slots.some(s => s.role === 'head' && s.needs === intent.domain)) return null;
  return [...intent.domainWords][0];
}

/** At most two searches: the head's first phrasings, then either it pinned to context/domain or its next phrasings. */
export function prQueries(intent) {
  const tail = `${lane(intent)} is:pr is:merged in:title`;
  const qs = [`${titleQuery(intent, 0)} ${tail}`];
  const pin = pinWord(intent);
  if (pin) qs.push(`${quoted(intent.phrases[0])} ${pin} ${tail}`);
  else if (intent.phrases.length > 3) qs.push(`${titleQuery(intent, 1)} ${tail}`);
  return qs.map(q => q.replace(/\s+/g, ' ').trim());
}

async function pulls(intent) {
  if (!intent.phrases.length) return [];
  // Split so one popular phrasing can't crowd out the rest.
  const rs = await Promise.all(prQueries(intent).map(q => search('issues', q, 100)));
  const items = [];
  for (const pr of rs.flatMap(r => r.items || [])) {
    const repo = pr.repository_url.split('/').slice(-2).join('/');
    const media = mediaIn(pr.body || '', null).slice(0, 1);
    const reactions = pr.reactions?.total_count || 0;
    media.forEach((m, k) => items.push({
      id: `ghpr-${pr.id}-${k}`, title: pr.title, desc: String(pr.body || '').replace(/<[^>]+>|!\[[^\]]*\]\([^)]*\)|https?:\/\/\S+/g, ' ').slice(0, 500),
      context: repo, url: pr.html_url, media: m, source: 'GitHub PR', sourceKey: 'github-pr', origin: 'Shipped',
      author: repo.split('/')[0], date: pr.closed_at || pr.created_at,
      pop: Math.min(1, Math.log10(1 + reactions * 3 + (pr.comments || 0)) / 2.2),
    }));
  }
  return items;
}

async function repos(intent) {
  if (!intent.phrases.length) return [];
  const r = await search('repositories', `${titleQuery(intent)} ${lane(intent)} in:name,description,topics stars:>30 archived:false`, 16);
  const list = (r.items || []).slice(0, 16);
  const items = [];
  await Promise.all(list.map(async repo => {
    let md = '';
    for (const f of ['README.md', 'readme.md']) {
      md = await get(`https://raw.githubusercontent.com/${repo.full_name}/${repo.default_branch}/${f}`, { type: 'text', timeout: 6000, ttl: 6 * 3600e3, max: 4e5 }).catch(() => '');
      if (md) break;
    }
    mediaIn(md, `https://raw.githubusercontent.com/${repo.full_name}/${repo.default_branch}/`).slice(0, 1).forEach((m, k) => items.push({
      id: `ghrepo-${repo.id}-${k}`, title: `${repo.name}${repo.description ? ` — ${repo.description}` : ''}`.slice(0, 220),
      desc: (repo.topics || []).join(' '), context: `${repo.full_name} · ${(repo.stargazers_count / 1000).toFixed(1)}k★`,
      url: repo.html_url, media: m, source: 'GitHub', sourceKey: 'github-repo', origin: 'Open source',
      author: repo.owner?.login, date: repo.pushed_at, pop: Math.min(1, Math.log10(1 + repo.stargazers_count) / 4.7),
    }));
  }));
  return items;
}

export const githubPRs = {
  key: 'github-pr', name: 'GitHub · shipped PRs', needs: null, optional: 'GITHUB_TOKEN for more searches per minute',
  enabled: () => true,
  search: plan => pulls(plan.intent),
};
export const githubRepos = {
  key: 'github-repo', name: 'GitHub · implementations', needs: null,
  enabled: () => true,
  search: plan => repos(plan.intent),
};
