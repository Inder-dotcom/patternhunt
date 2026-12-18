// Patternhunt server: zero dependencies. `node server.js` then open http://localhost:4173
import http from 'node:http';
import { readFileSync, existsSync, statSync, createReadStream } from 'node:fs';
import { join, extname, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runHunt } from './lib/engine.js';
import { cached, remember } from './lib/http.js';
import { githubPRs, githubRepos } from './lib/live/github.js';
import arena from './lib/live/arena.js';
import { webSources } from './lib/live/web.js';
import index from './lib/live/index.js';
import { readBrief } from './lib/live/brief.js';
import youtube from './lib/sources/youtube.js';
import vimeo from './lib/sources/vimeo.js';
import brave from './lib/sources/brave.js';
import reddit from './lib/sources/reddit.js';
import hn from './lib/sources/hn.js';
import feeds, { warmFeeds, feedStatus } from './lib/sources/feeds.js';

const ROOT = fileURLToPath(new URL('.', import.meta.url));
// Minimal .env loader (KEY=value lines).
const envFile = join(ROOT, '.env');
if (existsSync(envFile)) for (const line of readFileSync(envFile, 'utf8').split(/\r?\n/)) {
  const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
  if (m && !(m[1] in process.env)) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
}

// Locally every source runs at once (set DESIGN_PROXY to use the deployed proxy's site groups).
const SOURCES = [index, ...webSources, arena, githubPRs, githubRepos, feeds, brave, youtube, vimeo, reddit, hn];
const PORT = +process.env.PORT || 4173;
const SOURCE_TIMEOUT = +process.env.SOURCE_TIMEOUT_MS || 9000;
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.json': 'application/json', '.png': 'image/png', '.ico': 'image/x-icon', '.mjs': 'text/javascript; charset=utf-8', '.wasm': 'application/wasm' };

async function hunt(req, res, url) {
  const q = (url.searchParams.get('q') || '').trim();
  const strict = url.searchParams.get('strict') || 'strict';
  res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-cache', connection: 'keep-alive', 'x-accel-buffering': 'no' });
  let closed = false;
  req.on('close', () => { closed = true; });
  const send = (event, data) => { if (!closed) res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`); };
  if (!q) { send('error', { message: 'Empty query' }); return res.end(); }
  const cacheKey = `hunt|${strict}|${q.toLowerCase()}`;
  const replay = cached(cacheKey);
  if (replay) { for (const [e, d] of replay) send(e, e === 'done' ? { ...d, cached: true } : d); return res.end(); }
  const log = [];
  const done = await runHunt(q, strict, SOURCES, (e, d) => { log.push([e, d]); send(e, d); }, { timeout: SOURCE_TIMEOUT, eager: true, brief: readBrief });
  if (done.kept) remember(cacheKey, log, 20 * 60e3);
  res.end();
}

function health(res) {
  res.writeHead(200, { 'content-type': 'application/json' });
  res.end(JSON.stringify({
    sources: SOURCES.map(s => ({ key: s.key, name: s.name, enabled: s.enabled(), needs: s.needs, optional: s.optional || null })),
    feeds: feedStatus,
  }, null, 2));
}

function serveStatic(res, path) {
  // Same layout as the GitHub Pages build: public/ at the root, plus /lib and /data.
  // /vendor is the in-browser vision runtime (npm i --no-save @huggingface/transformers@3).
  const m = path.match(/^\/(lib|data|vendor)\//);
  const VENDOR = join(ROOT, 'node_modules/@huggingface/transformers/dist');
  const dir = !m ? join(ROOT, 'public') : m[1] === 'vendor' ? VENDOR : join(ROOT, m[1]);
  const file = m?.[1] === 'vendor' ? normalize(join(VENDOR, path.slice('/vendor/'.length))) : normalize(join(m ? ROOT : dir, path === '/' ? 'index.html' : path));
  if (!file.startsWith(dir) || !existsSync(file) || !statSync(file).isFile()) { res.writeHead(404); return res.end('Not found'); }
  res.writeHead(200, { 'content-type': TYPES[extname(file)] || 'application/octet-stream', 'cache-control': 'no-cache' });
  createReadStream(file).pipe(res);
}

http.createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost');
  if (url.pathname === '/api/hunt') return hunt(req, res, url).catch(e => { try { res.end(); } catch {} console.error(e); });
  if (url.pathname === '/api/health') return health(res);
  serveStatic(res, url.pathname);
}).listen(PORT, () => {
  const on = SOURCES.filter(s => s.enabled()).map(s => s.name);
  const off = SOURCES.filter(s => !s.enabled()).map(s => `${s.name} (set ${s.needs})`);
  console.log(`Patternhunt on http://localhost:${PORT}\n  live: ${on.join(', ')}${off.length ? `\n  off:  ${off.join(', ')}` : ''}`);
  warmFeeds().then(() => {
    const bad = Object.entries(feedStatus).filter(([, v]) => !v.ok).map(([k]) => k);
    console.log(`  feeds indexed: ${Object.values(feedStatus).filter(v => v.ok).length}/${Object.keys(feedStatus).length}${bad.length ? ` (unreachable: ${bad.join(', ')})` : ''}`);
  });
});
