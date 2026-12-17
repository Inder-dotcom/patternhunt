// Offline harness: `node --import ./test/mock-fetch.mjs server.js`
// Replaces fetch with fixtures shaped like the real APIs, and serves placeholder media on :4999.
import http from 'node:http';

const M = 'http://localhost:4999/m';
const svg = (label, w, h, hue) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><rect width="100%" height="100%" fill="hsl(${hue} 40% 18%)"/><rect x="8%" y="10%" width="84%" height="12%" rx="8" fill="hsl(${hue} 60% 60%)"/><rect x="8%" y="30%" width="50%" height="50%" rx="10" fill="hsl(${hue} 30% 30%)"/><text x="50%" y="94%" fill="#fff" font-family="sans-serif" font-size="${Math.round(w / 22)}" text-anchor="middle">${label}</text></svg>`;
http.createServer((req, res) => {
  const name = decodeURIComponent(req.url.split('/').pop().split('?')[0]);
  const [w, h] = /tall/.test(name) ? [600, 900] : /wide/.test(name) ? [1280, 720] : [800, 600];
  res.writeHead(200, { 'content-type': 'image/svg+xml', 'access-control-allow-origin': '*' });
  res.end(svg(name, w, h, [...name].reduce((a, c) => a + c.charCodeAt(0), 0) % 360));
}).listen(4999);

const now = Date.now(), ago = d => new Date(now - d * 864e5).toISOString();
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json' } });
const text = (s) => new Response(s, { status: 200, headers: { 'content-type': 'text/html' } });

const routes = [
  [/api\.are\.na\/v2\/search\/channels/, () => json({ channels: [
    { slug: 'ai-interfaces-x1', title: 'AI interfaces', length: 120, status: 'public', follower_count: 900 },
    { slug: 'agentic-ux', title: 'Agentic UX patterns', length: 60, status: 'public', follower_count: 400 },
    { slug: 'random-moodboard', title: 'moodboard', length: 300, status: 'public' },
  ] })],
  [/api\.are\.na\/v2\/channels\/ai-interfaces-x1\/contents/, () => json({ contents: [
    { id: 11, class: 'Image', title: 'Copilot side panel in Microsoft 365', image: { content_type: 'image/png', display: { url: `${M}/copilot-panel-wide.png` } }, created_at: ago(40), connection_count: 18 },
    { id: 12, class: 'Image', title: 'Notion AI inline rewrite', image: { content_type: 'image/gif', original: { url: `${M}/notion-inline.gif` }, display: { url: `${M}/notion-inline.jpg` } }, created_at: ago(90), connection_count: 30 },
    { id: 13, class: 'Media', title: 'Perplexity answer with sources', source: { url: 'https://www.youtube.com/watch?v=abcdefghijk' }, image: { display: { url: `${M}/perplexity-wide.png` } }, created_at: ago(120) },
    { id: 14, class: 'Text', title: 'note', content: 'hello' },
    { id: 15, class: 'Image', title: 'Screenshot 2025-03-01', image: { content_type: 'image/png', display: { url: `${M}/screenshot-tall.png` } }, created_at: ago(10) },
    { id: 16, class: 'Image', title: 'AI dashboard UI kit freebie', image: { content_type: 'image/png', display: { url: `${M}/kit.png` } } },
  ] })],
  [/api\.are\.na\/v2\/channels\/agentic-ux\/contents/, () => json({ contents: [
    { id: 21, class: 'Image', title: 'Cursor background agent progress', image: { content_type: 'image/gif', original: { url: `${M}/cursor-agent-wide.gif` } }, created_at: ago(20), connection_count: 40 },
    { id: 22, class: 'Image', title: 'Devin plan review step', image: { content_type: 'image/png', display: { url: `${M}/devin-tall.png` } }, created_at: ago(200) },
  ] })],
  [/api\.are\.na\/v2\/search\/blocks/, () => json({ blocks: [
    { id: 31, class: 'Image', title: 'Linear AI triage suggestions', image: { content_type: 'image/png', display: { url: `${M}/linear-triage-wide.png` } }, created_at: ago(30) },
    { id: 11, class: 'Image', title: 'Copilot side panel in Microsoft 365', image: { content_type: 'image/png', display: { url: `${M}/copilot-panel-wide.png` } } },
    { id: 32, class: 'Image', title: 'Pastel landing page', image: { content_type: 'image/png', display: { url: `${M}/landing.png` } } },
  ] })],
  [/reddit\.com/, () => json({ data: { children: [
    { data: { id: 'r1', title: 'I built an AI agent approval flow for our B2B app', subreddit: 'UI_Design', permalink: '/r/UI_Design/comments/r1/', score: 420, created_utc: now / 1000 - 86400 * 20, secure_media: { reddit_video: { fallback_url: `${M}/reddit-video.mp4` } }, preview: { images: [{ source: { url: `${M}/reddit-poster-wide.png` } }] } } },
    { data: { id: 'r2', title: 'Feedback on my portfolio', subreddit: 'UI_Design', permalink: '/r/UI_Design/comments/r2/', score: 5, url: `${M}/p.png` } },
  ] } })],
  [/hn\.algolia\.com/, () => json({ hits: [
    { objectID: 'h1', title: 'Show HN: An AI copilot for spreadsheets', url: 'https://sheetpilot.example/', points: 310, created_at: ago(60), author: 'pg' },
    { objectID: 'h2', title: 'The economics of bananas', url: 'https://bananas.example/', points: 900, created_at: ago(5) },
  ] })],
  [/sheetpilot\.example/, () => text(`<meta property="og:title" content="SheetPilot"><meta property="og:image" content="${M}/sheetpilot-wide.png"><meta property="og:description" content="AI copilot inside your spreadsheet">`)],
  [/linear\.app\/rss/, () => text(`<rss><channel>
    <item><title>Agents in Linear: assign issues to AI agents</title><link>https://linear.app/changelog/agents</link><pubDate>${new Date(now - 864e5 * 15).toUTCString()}</pubDate><content:encoded><![CDATA[<p>Delegate to agents.</p><img src="${M}/linear-agents-wide.png">]]></content:encoded></item>
    <item><title>Faster sync engine</title><link>https://linear.app/changelog/sync</link><description>Perf</description></item>
  </channel></rss>`)],
  [/googleapis\.com\/youtube\/v3\/search/, () => json({ items: [
    { id: { videoId: 'AAAAAAAAAAA' }, snippet: { title: 'GitHub Copilot agent mode: full demo', channelTitle: 'GitHub', publishedAt: ago(50), thumbnails: { high: { url: `${M}/yt-copilot-wide.png` } } } },
    { id: { videoId: 'BBBBBBBBBBB' }, snippet: { title: 'How to make an AI dashboard in Figma (beginner tutorial)', channelTitle: 'DesignCourse', publishedAt: ago(30), thumbnails: { high: { url: `${M}/yt-tut-wide.png` } } } },
  ] })],
  [/googleapis\.com\/youtube\/v3\/videos/, () => json({ items: [{ id: 'AAAAAAAAAAA', statistics: { viewCount: '820000' }, contentDetails: { duration: 'PT6M12S' } }, { id: 'BBBBBBBBBBB', statistics: { viewCount: '50000' }, contentDetails: { duration: 'PT25M' } }] })],
  [/search\.brave\.com\/res\/v1\/images/, (u) => json({ results: /dribbble/.test(decodeURIComponent(u)) ? [
    { title: 'AI Copilot — Enterprise Dashboard | Dribbble', url: 'https://dribbble.com/shots/1-ai-copilot', properties: { url: `${M}/dribbble-copilot.gif` }, thumbnail: { src: `${M}/dribbble-copilot-thumb.png` }, source: 'dribbble.com' },
    { title: 'Agent chat interface concept | Dribbble', url: 'https://dribbble.com/shots/2-agent', properties: { url: `${M}/dribbble-agent-tall.png` }, source: 'dribbble.com' },
  ] : [
    { title: 'Enterprise AI assistant — case study', url: 'https://www.behance.net/gallery/3', properties: { url: `${M}/behance-ai-wide.png` }, source: 'behance.net' },
  ] })],
  [/search\.brave\.com\/res\/v1\/videos/, () => json({ results: [{ title: 'Claude computer use UI walkthrough', url: 'https://www.youtube.com/watch?v=CCCCCCCCCCC', thumbnail: { src: `${M}/claude-cu-wide.png` }, video: { views: 120000, creator: 'Anthropic' } }] })],
];

const realFetch = globalThis.fetch;
globalThis.fetch = async (input, init) => {
  const u = String(input?.url || input);
  if (u.startsWith('http://localhost')) return realFetch(input, init);
  await new Promise(r => setTimeout(r, 80 + Math.random() * 300)); // simulate latency
  for (const [re, fn] of routes) if (re.test(u)) return fn(u);
  return new Response('not found', { status: 404 });
};
