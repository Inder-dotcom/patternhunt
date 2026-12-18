# Patternhunt

Type a precise ask, get **real GIFs, videos and shots** of that exact interaction, fetched live from where it was built and shipped, then checked by a vision model in your browser. No LLM calls: understanding, ranking and vision all run locally, and every source is a free API.

!["flagship ai interaction patterns" on the live site](docs/screenshot.png)

**Live:** https://inder-dotcom.github.io/patternhunt/

```
npm start            # http://localhost:4173  (Node 20+, zero dependencies)
npm run demo         # offline demo with mocked APIs
npm test
```

## How a hunt works

Every search is live. Nothing comes from a pre-built library.

1. **Dissect the ask** (`lib/intent.js`, local, instant). The ask is mapped onto about 110 UI patterns (`lib/taxonomy.js`), each with the ways people say it ("cmd k menu" means command palette). It is split into parts:
   - **Pattern (head):** the exact thing wanted. "AI patterns for AI processing" means the thinking or processing state. "AI patterns for suggestions in chat" means suggested prompts and replies. Neither means AI chat in general, so neither shows generic chat screens. Words that only mean the pattern together are read in any order, with filler in between ("suggestions … in chat", "ai … processing").
   - **Inside (context):** where it lives. "Empty state in AI chat" wants empty states, from AI chat products.
   - **About (domain):** a family said around the pattern. "Onboarding for AI products" wants onboarding, about AI. The family's own take wins where it has one: AI + feedback means thumbs up and regenerate, not toasts. AI + loading means the thinking state, not spinners.
   - **Must include:** the ask's other content words. In "AI patterns for legal research", results must mention legal research. Quality words ("smooth", "clean") and style references ("like Linear") are never required.
   - AI is split into 21 specific patterns: chat, suggestions, thinking state, inline suggestions, agent runs, copilot panel, prompt input, citations, AI search, tool calls, approvals, response feedback, model picker, context and attachments, suggested edits, errors, history, memory, image generation, voice and generative UI. A bare "AI" still covers all of them.
   - Platform words narrow the search: iOS → Swift, Android → Kotlin, Flutter → Dart. Style words (dark, glass, premium) and "flagship" are boosts, and `-word` excludes.
   - The brief under the search bar shows how the ask was read.
2. **Fetch live, in parallel.** Each source is searched in the user's own words for the pattern, then in the words implementations use for it ("suggested prompts", "follow-up questions"):
   - **GitHub · shipped PRs:** merged pull requests whose title names the pattern. Product teams (Zed, Ghostty, PostHog, Payload, Expensify, Godot…) attach screenshots and screen recordings of the exact UI they shipped.
   - **GitHub · implementations:** repositories that implement the pattern, with the demo GIF, video or screenshot from their README.
   - **Reddit** design and dev subreddits, plus **YouTube** and **Vimeo** when keys are set.
3. **Rank on the text** (`lib/rank.js`). In Strict mode, the pattern must be named by the item itself, in its title or its repo or channel, not just mentioned in passing. The context and the required words may appear anywhere. AI-only patterns also need the item to be about AI: a strong word (AI, LLM, Copilot, Claude) or two weaker ones (assistant, model). Everyday words that are also pattern names ("toast", "card", "map") count only next to UI words. Templates, kits, tutorials and game mods are dropped. Ties go to motion, engagement, recency and shipped work.
4. **Check the pixels** (`public/vision.js`, in the browser). Once results show, a small open vision model (MobileCLIP, 45 MB, downloaded once and cached) looks at each image in a Web Worker:
   - Images that aren't interfaces are hidden: photos, games, code dumps and diagrams.
   - Images that look more like the asked pattern move up.
   - The vision check chip shows its progress, and a highlighted score means the image has been checked.
   - Images reach the model through the wsrv.nl resizer, or directly from hosts that allow it.

The vision prompts are pre-encoded in `public/vision-prompts.json`. Run `node scripts/prompts.mjs` after editing the taxonomy.

## Sources and keys

| Source | Key | Where |
|---|---|---|
| GitHub (PRs + repos) | optional `GITHUB_TOKEN` | Without a token, about 5 hunts a minute per visitor. With a public-read fine-grained token (API keys dialog), about 15 |
| Reddit | optional | Design and dev subreddits |
| YouTube | `YOUTUBE_API_KEY` | Google Cloud console → enable "YouTube Data API v3" → API key |
| Vimeo | `VIMEO_TOKEN` | developer.vimeo.com/apps → token with "public" scope |
| Dribbble + Behance | via the search proxy (below) | Live shots from both platforms |
| Hacker News, changelog feeds | Node server only | `npm start` (the server also searches Dribbble, Behance and Pinterest directly with `BRAVE_API_KEY`) |

On GitHub Pages the hunt runs in the visitor's browser. Keys entered under **API keys** stay in that browser and go straight to each API. `.github/workflows/pages.yml` runs the tests and a live smoke test (`scripts/smoke.mjs`), adds the vision runtime (`@huggingface/transformers`, served from the site itself), and deploys.

Query syntax: `"exact phrase"` forces words, `-word` excludes.

## Dribbble and Behance

Neither platform has a public search API (Dribbble's only lists your own shots, and Behance's is closed to new apps), and both forbid scraping. So shots come from **Tavily** (free: 1,000 searches a month, no card), which indexes them: one domain-scoped search returns pages and their images from both platforms. The Brave Search API also works. The key must stay secret, so the site calls a tiny **Cloudflare Worker** (`proxy/worker.js`, free plan). The worker:
- holds the search key as a Worker secret
- answers only this site's origin and only allowed hosts (Dribbble, Behance, Pinterest…)
- with Brave, spaces its calls about a second apart to stay within its rate limit
- caches each answer at the edge for 12 hours, shared across visitors

One-time setup, in the repo's **Settings → Secrets and variables → Actions**:
1. `TAVILY_API_KEY`: app.tavily.com, free plan (or `BRAVE_API_KEY`, which is paid).
2. `CLOUDFLARE_API_TOKEN`: dash.cloudflare.com → My Profile → API Tokens → "Edit Cloudflare Workers" template.
3. `CLOUDFLARE_ACCOUNT_ID`: shown on the Workers & Pages overview page. Open Workers once so your `workers.dev` subdomain exists.

The next Pages build deploys the worker and points the site at it. To host the proxy elsewhere, set the repository variable `DESIGN_PROXY_URL` instead.

## Notes

- Media is hotlinked with `referrerpolicy=no-referrer`. Anything that fails to load is removed rather than shown broken.
- Changelog feeds for the Node server are in `data/feeds.json`.
- `artifact/index.html` is the earlier Claude-hosted version (Claude web search, no media).
