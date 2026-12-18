# Patternhunt

Type a precise ask, get **the exact pattern at the craft bar**: real screens, shots, GIFs and videos, searched live where designers keep their best references. That means screens from shipped apps (Mobbin, Page Flows, Refero), designers' boards (Pinterest, Savee, Cosmos, Are.na), shots (Dribbble, Behance) and award galleries (Awwwards, Godly, Land-book), plus the PRs where product teams shipped it. Results are checked by a vision model in your browser. No LLM calls: understanding, ranking and vision all run locally, and every source is free.

!["ai patterns for suggestions in chat" on the live site](docs/screenshot.png)

**Live:** https://inder-dotcom.github.io/patternhunt/

```
npm start            # http://localhost:4173  (Node 20+, zero dependencies)
npm run demo         # offline demo with mocked APIs
npm test
```

## How a hunt works

Every search is live. Nothing comes from a pre-built library.

1. **Dissect the ask** (`lib/intent.js`, local, instant). The ask is mapped onto about 110 UI patterns (`lib/taxonomy.js`), each with the ways people say it ("cmd k menu" means command palette). It is split into parts:
   - **Pattern (head):** the exact thing wanted. AI inside an object is its own pattern. "AI editing table" means AI in tables and spreadsheets (AI columns, cells filled or changed by AI), not suggested edits plus the word "table". "AI patterns for AI processing" means the thinking or processing state. "AI patterns for suggestions in chat" means suggested prompts and replies. Neither means AI chat in general, so neither shows generic chat screens. Words that only mean the pattern together are read in any order, with filler in between ("suggestions … in chat", "ai … processing").
   - **Inside (context):** where it lives. "Empty state in AI chat" wants empty states, from AI chat products.
   - **About (domain):** a family said around the pattern. "Onboarding for AI products" wants onboarding, about AI. The family's own take wins where it has one: AI + feedback means thumbs up and regenerate, not toasts. AI + loading means the thinking state, not spinners.
   - **Must include:** the ask's other content words. In "AI patterns for legal research", results must mention legal research. Quality words ("smooth", "clean") and style references ("like Linear") are never required.
   - AI is split into 21 specific patterns: chat, suggestions, thinking state, inline suggestions, agent runs, copilot panel, prompt input, citations, AI search, tool calls, approvals, response feedback, model picker, context and attachments, suggested edits, errors, history, memory, image generation, voice and generative UI. A bare "AI" still covers all of them.
   - Platform words narrow the search: iOS → Swift, Android → Kotlin, Flutter → Dart. Style words (dark, glass, premium) and "flagship" are boosts, and `-word` excludes.
   - The brief under the search bar shows how the ask was read, in one line that keeps every part of it: the pattern, the user's own words for it, the style, the platform, where it lives, what it's about and the words results must show.
2. **Fetch live, in parallel.** Each source is searched for the pattern as plainly as designers name it ("command palette", "ai chat suggested prompts", "saas pricing page"), because image search is literal and extra words lose results. The order of sources is the order of craft:
   - **Shipped products:** for about 80 patterns the taxonomy names the products known for them, best first. For example, AI in tables lists Notion AI autofill, Airtable AI field, Attio AI attributes, Clay, Coda, Excel Copilot and Sheets Gemini. Command palette lists Linear, Raycast and Superhuman. Mobile components list Apple's Human Interface Guidelines and Material 3, and AI patterns list Shape of AI. Each product is searched on its own site, and each picture on its pages comes with that page's own words for it: the alt text, the heading above and the lines around it. The best three run with every hunt; five more wait for **Search wider**.
   - **Shipped screens** (`lib/live/web.js`): Mobbin, Page Flows, Refero, Screensdesign, Nicelydone, SaaS Interface. These are real apps' screens, each with a description of what it shows, and the description is what's matched.
   - **Award galleries:** Awwwards, Godly, Land-book, Siteinspire, Saaspo, Lapa Ninja, One Page Love. These run first for website asks (landing, pricing, hero, scroll). For product asks they wait for **Search wider**.
   - **Boards:** Pinterest, Savee and Cosmos, through the search proxy. **Are.na** (`lib/live/arena.js`) is free and searched directly. Its channels named after the pattern ("UI Onboarding", "Command Palette") are ranked by curation: followers, the curator's following, size and freshness. Their newest saves come in.
   - **Shots:** Dribbble and Behance.
   - **Flagship products:** about 60 teams known for their craft (Linear, Notion, Airtable, Attio, Clay, Rows, Raycast, Arc, Superhuman, Vercel, Figma, Framer, Perplexity, Claude, Cursor…), searched together on their own pages. This runs for patterns whose products aren't named in the taxonomy.
   - Boards mostly repost shots, so when a pattern's products are known they wait for **Search wider**.
   - Search is literal. When fewer than three results from a group show the pattern, the group tries a second phrasing once: how designers title it ("ai table") if the ask said it differently ("ai editing table").
   - **Open web:** anywhere, with stock and template sites excluded. It always waits for **Search wider**.
   - **GitHub · shipped PRs:** merged pull requests whose title names the pattern. Product teams (Zed, Ghostty, PostHog, Payload…) attach recordings of the exact UI they shipped. **GitHub · implementations:** repositories with the demo from their README. **Reddit**, plus **YouTube** and **Vimeo** with keys.
3. **Rank on the text** (`lib/rank.js`). In Strict mode, the pattern must be named by the item itself, in its title or its repo or channel, not just mentioned in passing. The context and the required words may appear anywhere. AI-only patterns also need the item to be about AI: a strong word (AI, LLM, Copilot, Claude) or two weaker ones (assistant, model).
   - **Descriptions that only repeat the search are no evidence.** The search writes each image's description knowing what was searched, so a plain table found for "ai editing table" comes back as "an AI editing table with columns for Name…". Runs of two or more of the search's own words in a description don't count. The family (AI), the domain and the pattern must show in the rest, or in the page the image came from.
   - Scenes matched only by loose words are dropped ("a man sits at a wooden table in a plant-filled room…").
   - A shipped product's picture whose page words don't name the pattern is kept only if the page is about the family (an AI page, for an AI pattern). It is held back until the vision check says it looks like the pattern.
   - Everyday words that are also pattern names ("toast", "card", "map") count only next to UI words. Templates, kits, tutorials and game mods are dropped. Among matches, source tier counts most: shipped screens and award galleries, then curated boards and shots, then developers' screenshots, then the open web. Ties go to motion, engagement and recency. A product's third and later result steps down, for variety.
4. **Check the pixels** (`public/vision.js`, in the browser). Once results show, a small open vision model (MobileCLIP, 45 MB, downloaded once and cached) looks at each image in a Web Worker:
   - Images that aren't interfaces are hidden: photos, games, code dumps and diagrams. A product page's pictures must clearly be screens (75% sure), because those pages also carry title cards, illustrations and staff photos. Pictures held back for their looks show only if they look clearly more like the pattern than the hunt's other images (+0.5σ). Product-page pictures that look nothing like it (blog headers, other features, under −1σ) are hidden. Screen libraries, galleries and design platforms skip this test, since they only hold interface work and a dense command palette can read as "code". On boards, "code" and "terminal" don't count against an image.
   - Images that look more like the asked pattern move up.
   - **Copies merge:** the same picture saved on Pinterest, Are.na and Dribbble shows once, from its best-ranked result. Copies measure 0.98–1.0 alike; different apps of one pattern stay under 0.9.
   - **More like this** (on hover, or M in the viewer) reorders the results by how much they look like the chosen one.
   - The vision check chip shows its progress, and a highlighted score means the image has been checked.
   - Images reach the model through the wsrv.nl resizer, or directly from hosts that allow it.
   - Cards load the largest size the source serves: Pinterest 736px instead of 236px thumbnails, Dribbble 1024px instead of 400px previews, and Behance 1400px modules. Dribbble opens at 1600px in the viewer.
   - A zero-shot "craft" score was tested on 79 live images and not used. It preferred mobile mockup trios to real shipped desktop screens, so source curation stays the quality signal.

The vision prompts are pre-encoded in `public/vision-prompts.json`. Run `node scripts/prompts.mjs` after editing the taxonomy.

## Sources and keys

| Source | Key | Where |
|---|---|---|
| GitHub (PRs + repos) | optional `GITHUB_TOKEN` | Without a token, about 5 hunts a minute per visitor. With a public-read fine-grained token (API keys dialog), about 15 |
| Reddit | optional | Design and dev subreddits |
| YouTube | `YOUTUBE_API_KEY` | Google Cloud console → enable "YouTube Data API v3" → API key |
| Vimeo | `VIMEO_TOKEN` | developer.vimeo.com/apps → token with "public" scope |
| Screen libraries, galleries, boards, shots, open web | via the search proxy (below) | Mobbin, Page Flows, Refero, Awwwards, Godly, Pinterest, Savee, Cosmos, Dribbble, Behance… |
| Are.na | none | Curated channels, straight from the browser |
| Hacker News, changelog feeds | Node server only | `npm start` (the server also searches Dribbble, Behance and Pinterest directly with `BRAVE_API_KEY`) |

On GitHub Pages the hunt runs in the visitor's browser. Keys entered under **API keys** stay in that browser and go straight to each API. `.github/workflows/pages.yml` runs the tests and a live smoke test (`scripts/smoke.mjs`), adds the vision runtime (`@huggingface/transformers`, served from the site itself), and deploys.

Query syntax: `"exact phrase"` forces words, `-word` excludes.

## Design sites (search proxy)

Mobbin, Dribbble, Behance, Pinterest, Savee and the galleries have no open search API, and their terms forbid scraping. So they're searched through **Tavily** (free: 1,000 searches a month, no card), which indexes them. One domain-scoped search covers a whole group of sites and returns five images, each with a description of what it shows. The key must stay secret, so the site calls a tiny **Cloudflare Worker** (`proxy/worker.js`, free plan):
- `GET /web?q=&group=` searches one group: `libraries`, `galleries`, `boards`, `shots`, `flagship` or `web`. With `alt=`, a second phrasing runs only when the first finds fewer than two images.
- `GET /web?q=&group=products&sites=notion.com` searches up to six product sites. It returns every picture on their best pages with the page's own words for it, plus the search's described images. Stock and template sites are refused.
- It holds the search key as a Worker secret and answers only this site's origins.
- Each answer is cached at the edge for 12 hours and shared across visitors, so repeat asks are free. Product searches are cached for a week, so a pattern's products cost their searches once a week, whatever words the ask used.
- A daily budget (`DAILY_SEARCHES`, default 100, counted per Cloudflare location) stops a burst from draining the month. Cached asks keep working past it.
- A hunt spends about 2–4 searches on shots and libraries (or galleries, for website asks). A group whose results rarely show the pattern spends 1 more on a second phrasing.
- For a pattern with known products, the first ask of the week spends 3 more on its products. Otherwise flagship products and boards cost 1–2 each.
- **Search wider** spends 2–3 searches on the groups, plus up to 5 on more products.
- That's roughly 150–250 new asks a month on the free plan. Are.na, GitHub and Reddit cost nothing.
- The Brave Search API (`BRAVE_API_KEY`, paid) still serves the older `/design` route.

One-time setup, in the repo's **Settings → Secrets and variables → Actions**:
1. `TAVILY_API_KEY`: app.tavily.com, free plan (or `BRAVE_API_KEY`, which is paid).
2. `CLOUDFLARE_API_TOKEN`: dash.cloudflare.com → My Profile → API Tokens → "Edit Cloudflare Workers" template.
3. `CLOUDFLARE_ACCOUNT_ID`: shown on the Workers & Pages overview page. Open Workers once so your `workers.dev` subdomain exists.

The next Pages build deploys the worker and points the site at it. To host the proxy elsewhere, set the repository variable `DESIGN_PROXY_URL` instead.

## Notes

- Media is hotlinked with `referrerpolicy=no-referrer`. Anything that fails to load is removed rather than shown broken.
- Changelog feeds for the Node server are in `data/feeds.json`.
- `artifact/index.html` is the earlier Claude-hosted version (Claude web search, no media).
