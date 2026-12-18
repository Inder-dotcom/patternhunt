# Patternhunt

Type a precise ask, get **the exact pattern at the craft bar**: real screens, shots, GIFs and videos, searched live where designers keep their best references. That means screens from shipped apps (Mobbin, Page Flows, Refero), designers' boards (Pinterest, Savee, Cosmos, Are.na), shots (Dribbble, Behance) and award galleries (Awwwards, Godly, Land-book), plus the PRs where product teams shipped it. Results are checked by a vision model in your browser. Nothing paid: the ask is read by a free model at the edge (Cloudflare Workers AI), ranking runs locally, the vision model runs in your browser, and every source is free.

!["ai patterns for suggestions in chat" on the live site](docs/screenshot.png)

**Live:** https://playgroundpage.github.io/patternhunt/

```
npm start            # http://localhost:4173  (Node 20+, zero dependencies)
npm run demo         # offline demo with mocked APIs
npm test
```

## How a hunt works

Every search is live. Nothing comes from a pre-built library: the index (below) holds only what earlier live hunts found and verified, so a repeat ask answers at once while the live search runs.

1. **Dissect the ask** (`lib/intent.js`, local, instant). The ask is mapped onto about 110 UI patterns (`lib/taxonomy.js`), each with the ways people say it ("cmd k menu" means command palette). It is split into parts:
   - **Pattern (head):** the exact thing wanted. AI inside an object is its own pattern. "AI editing table" means AI in tables and spreadsheets (AI columns, cells filled or changed by AI), not suggested edits plus the word "table". "AI patterns for AI processing" means the thinking or processing state. "AI patterns for suggestions in chat" means suggested prompts and replies. Neither means AI chat in general, so neither shows generic chat screens. Words that only mean the pattern together are read in any order, with filler in between ("suggestions … in chat", "ai … processing").
   - **Inside (context):** where it lives. "Empty state in AI chat" wants empty states, from AI chat products.
   - **About (domain):** a family said around the pattern. "Onboarding for AI products" wants onboarding, about AI. The family's own take wins where it has one: AI + feedback means thumbs up and regenerate, not toasts. AI + loading means the thinking state, not spinners.
   - **Must include:** the ask's other content words. In "AI patterns for legal research", results must mention legal research. Quality words ("smooth", "clean") and style references ("like Linear") are never required.
   - AI is split into 21 specific patterns: chat, suggestions, thinking state, inline suggestions, agent runs, copilot panel, prompt input, citations, AI search, tool calls, approvals, response feedback, model picker, context and attachments, suggested edits, errors, history, memory, image generation, voice and generative UI. A bare "AI" still covers all of them.
   - Platform words narrow the search: iOS → Swift, Android → Kotlin, Flutter → Dart. Style words (dark, glass, premium) and "flagship" are boosts, and `-word` excludes.
   - **Fresh:** asking for what's new ("latest", "launches", "launched this week", "new AI tools", "2026") runs the launch boards straight away. These words are never required in results.
   - The brief under the search bar shows how the ask was read, in one line that keeps every part of it: the pattern, the user's own words for it, the style, the platform, where it lives, what it's about and the words results must show.
   - **A second reading, for any ask** (`proxy/brief.js`, Llama 3.3 70B on Cloudflare Workers AI, free tier, no outside key). The model gets the ask and the parser's read, and answers with:
     - the exact pattern, as designers name it, and its other names;
     - what a screenshot of it shows, and words such a description would contain beyond the pattern's name;
     - whether the parser's read is exactly that pattern;
     - brands named only as a look to follow;
     - the real products known for it, each with its own name for the feature.
   - Where the parser read nothing ("duolingo gamification streaks") or the wrong pattern ("latest AI video editor" is not a code editor; "notion like slash menu" is not any popover), the model's pattern becomes the brief. Results must name it, and a description written for the search must also show it in other words: "an AI video editor UI shows a dashboard with charts" doesn't count, while "…a timeline of clips, audio tracks and an AI assistant panel" does.
   - Where the taxonomy names no products, the model's products are searched on their own sites. Its style references ("Linear" in "linear style changelog") are never required.
   - **Sharpen in one click.** Under the brief, the next search is already written:
     - the pattern's neighbours in its family (for "ai chat interface": suggested prompts, thinking state, ghost text, agent progress, copilot sidebar, prompt input). A family ask ("ai patterns") lists its own patterns;
     - the same ask on mobile, on desktop or in dark mode;
     - **Shipped by** lists the products known for the pattern, each with how many results show its work. A click narrows the feed to that product at once, with no new search. A product with nothing found yet runs a search for it.
   - A product named beside its pattern is required: "Claude ai chat interface" wants Claude's, though the pattern's names include "claude app".
   - The model's read is kept 30 days at the edge, so a repeat ask doesn't wait. The read starts as soon as you pause typing, so it's usually in hand by the time you press Enter. A new ask waits up to 8 seconds for it, then goes on with the parser's read. Indirect asks ("how Notion handles AI when you highlight text") are read as the interface moment meant, and craft words (premium, clean, modern) never become part of the pattern. The brief marks a model's read **Read by AI** and lists the products searched under **Shipped by**.
2. **Fetch live, in parallel.** Each source is searched for the pattern as plainly as designers name it ("command palette", "ai chat suggested prompts", "saas pricing page"), because image search is literal and extra words lose results. The order of sources is the order of craft:
   - **Shipped products:** for about 80 patterns the taxonomy names the products known for them, best first. For example, AI in tables lists Notion AI autofill, Airtable AI field, Attio AI attributes, Clay, Coda, Excel Copilot and Sheets Gemini. Command palette lists Linear, Raycast and Superhuman. Mobile components list Apple's Human Interface Guidelines and Material 3, and AI patterns list Shape of AI. Each product is searched on its own site, and each picture on its pages comes with that page's own words for it: the alt text, the heading above and the lines around it. The best five are searched with every hunt. Recordings on those pages (a `<video>`, a link to an .mp4) come in as videos.
   - **Product demo videos:** the same products' own demos of the feature on YouTube ("Notion AI autofill"). A video from the product's own channel counts as shipped and skips the "is it UI" test, whatever its thumbnail shows. Other channels' videos get the usual checks, and tutorials stay out in Strict. This needs the proxy's YouTube key (below).
   - **Shipped screens** (`lib/live/web.js`): Mobbin, Page Flows, Refero, Screensdesign, Nicelydone, SaaS Interface. These are real apps' screens, each with a description of what it shows, and the description is what's matched.
   - **Award galleries:** Awwwards, Godly, Land-book, Siteinspire, Saaspo, Lapa Ninja, One Page Love. These run first for website asks (landing, pricing, hero, scroll). They run with every hunt.
   - **Boards:** Pinterest, Savee and Cosmos, through the search proxy. **Are.na** (`lib/live/arena.js`) is free and searched directly. Its channels named after the pattern ("UI Onboarding", "Command Palette") are ranked by curation: followers, the curator's following, size and freshness. A channel counts only when the pattern is what its name says it holds ("Toggles", "App / Onboarding"), not a detail of it ("tools with little toggles"). Their newest saves come in, and a save that only its channel's name names must also look like the pattern.
   - **Shots:** Dribbble and Behance.
   - **Flagship products:** about 60 teams known for their craft (Linear, Notion, Airtable, Attio, Clay, Rows, Raycast, Arc, Superhuman, Vercel, Figma, Framer, Perplexity, Claude, Cursor…), searched together on their own pages. This runs for patterns whose products aren't named in the taxonomy.
   - **Component kits:** 21st.dev, Aceternity UI, Magic UI, React Bits, shadcn/ui, Motion Primitives, Animata, Cult UI, Origin UI, Uiverse, Hover.dev, Skiper UI, UI8 and Untitled UI. Their previews are the component built and moving. They run first for component asks (toggle, slider, tabs, toast, AI prompt input, pricing, navbar…).
   - **Motion:** Design Spells, 60fps, Spotted in Prod, UI Sources, Codrops, SaaSFrame, LottieFiles, Rive, CodePen, Rauno, Emil Kowalski and Motion. They run first when the ask wants movement: GIFs or videos, or a pattern that is movement (micro-interactions, transitions, loaders, drag and drop, scroll effects).
   - **Fresh launches:** Product Hunt, Peerlist, Uneed, BetaList, Microlaunch, Launching Next and There's An AI For That, from the last month only, through search results (their pages aren't scraped). **Launched products, up close** then takes the two launches with the most on-brief pictures and searches the open web for each product and the pattern.
   - Search is literal. When fewer than three results from a group show the pattern, the group tries a second phrasing once: how designers title it ("ai table") if the ask said it differently ("ai editing table").
   - **Open web:** anywhere, with stock and template sites excluded. It runs with every hunt.
   - A source at today's free search limit says so on its chip; cached asks still work.
   - **GitHub · shipped PRs:** merged pull requests whose title names the pattern. Product teams (Zed, Ghostty, PostHog, Payload…) attach recordings of the exact UI they shipped. **GitHub · implementations:** repositories with the demo from their README. **Reddit**, plus **YouTube** and **Vimeo** with keys.
3. **Rank on the text** (`lib/rank.js`). In Strict mode, the pattern must be named by the item itself, in its title or its repo or channel, not just mentioned in passing. The context and the required words may appear anywhere. AI-only patterns also need the item to be about AI: a strong word (AI, LLM, Copilot, Claude) or two weaker ones (assistant, model).
   - **Descriptions that only repeat the search are no evidence.** The search writes each image's description knowing what was searched, so a plain table found for "ai editing table" comes back as "an AI editing table with columns for Name…". Runs of two or more of the search's own words in a description don't count. The family (AI), the domain and the pattern must show in the rest, or in the page the image came from. A label the description quotes ("a “Card locked” toggle") was read off the picture, so it counts.
   - **A caption of a person, an icon or a render is not interface work.** When the first sentence of an image's description says what the picture is ("A smiling woman…", "Portrait of…", "A 3D icon of…", "A minimalist logo…", "A glowing orb…") and no screen or device is in sight, it's dropped before any picture loads. Icons stay for small-control asks (a toggle, a slider), and orbs and gradients for glow, voice and motion asks.
   - **Vouched, if it looks the part.** On a design source (screen libraries, shots, boards, kits, motion), a description that names the pattern only in the search's words but adds one word of the family of its own ("…an assistant reply…") is kept for the vision check to decide. It shows only if the picture looks at least as much like the pattern as the hunt's other pictures. The page's own title and the picture's alt text, written by their authors and not for the search, count as evidence too.
   - **A pattern only the AI read named** ("card freeze toggle") shows in an image's description when the description names it with a word the search didn't use: a search for the card screen that comes back "…or freeze the card" counts. In a title, the ask's own words count in any order with only filler between ("Freeze / unfreeze the card"). A name only the model gave ("lock card") or loose words ("lock … face card") also need one of the ask's other words beside them ("banking"), or two of the model's evidence words.
   - "Toggle" and "switch" used as verbs ("ability to toggle columns", "switch to the new API") don't name the component.
   - Scenes matched only by loose words are dropped ("a man sits at a wooden table in a plant-filled room…"). A phone in hand showing the app is a product shot and stays.
   - A shipped product's picture whose page words don't name the pattern is kept only if the page is about the family (an AI page, for an AI pattern). It is held back until the vision check says it looks like the pattern.
   - Everyday words that are also pattern names ("toast", "card", "map") count only next to UI words. Templates, kits, tutorials and game mods are dropped. Among matches, source tier counts most: shipped screens and award galleries, then curated boards and shots, then developers' screenshots, then the open web. Ties go to motion, engagement and recency. A product's third and later result steps down, for variety.
4. **Check the pixels** (`public/vision.js`, in the browser). Once results show, a small open vision model (MobileCLIP, 45 MB, downloaded once and cached) looks at each image in a Web Worker:
   - Images that aren't interfaces are hidden. The model weighs 10 descriptions of interfaces (a chat, a landing page, a mobile screen, a web app with a sidebar…) against 32 of everything else: photos, portraits and faces, fashion and group photos, logos, app icons, icon grids and 3D icons, gradients, glowing orbs and abstract renders, illustrations and characters, posters, games, code dumps and diagrams. On 1,321 labelled images (Are.na channels and live hunts) it hides 94–99% of portraits, 78–86% of icons, 91–96% of abstract renders and 98–100% of illustrations, and none of the design sources' screens. Before, it hid 36% of icons and 80% of renders.
   - The bar is 40% sure in Strict, 25% in Balanced and 15% in Explore. Exploring loosens what counts as the pattern, not what counts as an interface. Icons don't count against small-control asks (toggle, slider, loader), and orbs and renders don't count against glow, voice and motion asks. A product page's pictures must clearly be screens (75% sure), because those pages also carry title cards, illustrations and staff photos.
   - **Nothing unchecked flashes up.** Pictures from boards, shots, product pages, kits, launches and the web wait for the check. Screen libraries, galleries and official demos show at once. The stat line counts what's being checked.
   - **It never fails silently.** If the model can't start in the browser, the chip says so ("off") and results show on their words alone; the next search tries again. If no check lands for 6 seconds (a slow line, a busy device), results show unchecked and anything off-brief is hidden as the check catches up. Pictures that can't be fetched for the check are shown and counted ("8 unchecked").
   - Up to three Web Workers check images side by side, best-ranked first. The model is downloaded once and starts loading as soon as you type. Pictures held back for their looks show only if they look clearly more like the pattern than the hunt's other images (+0.5σ). Product-page pictures that look nothing like it (blog headers, other features, under −1σ) are hidden. Screen libraries, galleries and design platforms skip this test, since they only hold interface work and a dense command palette can read as "code". On design sources, "code" and "terminal" don't count against an image (but "a logo" does: a /log/ pattern used to drop it).
   - Images that look more like the asked pattern move up.
   - **Copies merge:** the same picture saved on Pinterest, Are.na and Dribbble shows once, from its best-ranked result. Copies measure 0.98–1.0 alike; different apps of one pattern stay under 0.9.
   - **More like this** (on hover, or M in the viewer) reorders the results by how much they look like the chosen one.
   - The vision check chip shows its progress, and a highlighted score means the image has been checked.
   - Images reach the model through the wsrv.nl resizer, or directly from hosts that allow it.
   - Cards load the largest size the source serves: Pinterest 736px instead of 236px thumbnails, Dribbble 1024px instead of 400px previews, and Behance 1400px modules. Dribbble opens at 1600px in the viewer.
   - A zero-shot "craft" score was tested on 79 live images and not used. It preferred mobile mockup trios to real shipped desktop screens, so source curation stays the quality signal. A second test (91 live images, three prompt sets: "polished UI design" against "developer's screenshot") told design sources from GitHub barely better than chance (AUC 0.51–0.62).
5. **Lay out the feed** (`lib/feed.js`). The feed is for designers, so design work leads and engineering follows:
   - **Design work first:** screen libraries, award galleries, product pages and official demos, Dribbble and Behance, Pinterest, Savee, Cosmos and Are.na boards, kits, motion showcases and launches. A find on the open web counts as design work when it lives on a design site (a Dribbble shot, a Figma Community file).
   - **Engineering and the open web after it, folded:** GitHub PR screenshots, READMEs, threads and other web pages sit under a "From engineering & the open web" bar. They are hidden until asked for, unless the design sources found fewer than 8 results. Among them, PRs from design-led product teams (Zed, PostHog, Cal.com, Excalidraw, tldraw, Bluesky, Signal and others) come first.
   - **Taste:** among equals (+6), work by product teams designers hold up as the bar leads: Linear, Raycast, Vercel, Arc, Stripe, Notion, Figma, Framer, Apple, Superhuman, Perplexity, the AI labs' own apps (Claude, ChatGPT), Airbnb, Spotify, Duolingo, Mercury and others. It counts when the result is from the product's own pages or its caption names it, as written ("Linear", not "linear gradient").
   - **No runs:** among the next 12 by score, the pick is the best after −6 for each of the last 5 results from the same site, product or repository, and −8 if its page was among the last 12. Six Mobbin screens in a row give way to the Dribbble shot a few points down.
   - **Pictures that hold up:** images whose longest side is under 480px sort 12 points lower (under 760px, 5 lower), as do page-long strips (−6) and Are.na saves of web links, whose picture is a screenshot of the page (−10). Sizes count from the next re-render after an image loads, so nothing jumps while scrolling. Videos aren't judged by their poster.
   - Sorting by newest or most popular keeps the two parts and their own order. More like this is one list, by likeness.
6. **Take it to the canvas.** In the viewer, **Copy image** (C) puts the picture on the clipboard as a PNG at up to 2400px, to paste straight into Figma, FigJam or Keynote. It goes through the same open image proxy as the vision check. **P** pins it to your board, **M** shows more like it, and ← → step through.

The vision prompts are pre-encoded in `public/vision-prompts.json`. Run `node scripts/prompts.mjs` after editing the taxonomy.

## Sources and keys

| Source | Key | Where |
|---|---|---|
| GitHub (PRs + repos) | optional `GITHUB_TOKEN` | Without a token, about 5 hunts a minute per visitor. With a public-read fine-grained token (API keys dialog), about 15 |
| Reddit | optional | Design and dev subreddits |
| YouTube | `YOUTUBE_API_KEY` | Google Cloud console → enable "YouTube Data API v3" → API key. As a repository secret, it gives every visitor the products' demo videos through the proxy |
| Vimeo | `VIMEO_TOKEN` | developer.vimeo.com/apps → token with "public" scope |
| Screen libraries, galleries, boards, shots, open web | via the search proxy (below) | Mobbin, Page Flows, Refero, Awwwards, Godly, Pinterest, Savee, Cosmos, Dribbble, Behance… |
| Are.na | none | Curated channels, straight from the browser |
| Hacker News, changelog feeds | Node server only | `npm start` (the server also searches Dribbble, Behance and Pinterest directly with `BRAVE_API_KEY`) |

On GitHub Pages the hunt runs in the visitor's browser. Keys entered under **API keys** stay in that browser and go straight to each API. `.github/workflows/pages.yml` runs the tests and a live smoke test (`scripts/smoke.mjs`), adds the vision runtime (`@huggingface/transformers`, served from the site itself), and deploys.

Query syntax: `"exact phrase"` forces words, `-word` excludes.

## Design sites (search proxy)

Mobbin, Dribbble, Behance, Pinterest, Savee and the galleries have no open search API, and their terms forbid scraping. So they're searched through **Tavily** (free: 1,000 searches a month, no card), which indexes them. One domain-scoped search covers a whole group of sites and returns five images, each with a description of what it shows. The key must stay secret, so the site calls a tiny **Cloudflare Worker** (`proxy/worker.js`, free plan):
- `GET /web?q=&group=` searches one group: `libraries`, `galleries`, `boards`, `shots`, `flagship`, `kits`, `motion`, `launches` or `web`. With `alt=`, a second phrasing runs only when the first finds fewer than two images. `launches` asks for the last month only.
- `GET /web?q=&group=products&sites=notion.com` searches up to six product sites. It returns every picture on their best pages with the page's own words for it, plus the search's described images. Stock and template sites are refused.
- `GET /videos?q=` searches YouTube for embeddable videos (with the optional `YOUTUBE_API_KEY` secret: free, 100 searches a day). Answers are kept a week, and `DAILY_VIDEO_SEARCHES` (default 80) caps a day.
- `GET /brief?q=&read=` reads an ask with Workers AI (the `AI` binding in `proxy/wrangler.toml`; free: 10,000 neurons a day, about 130 new asks). Answers are kept 30 days, and `DAILY_BRIEFS` (default 120) caps a day. It costs no Tavily searches. If the Cloudflare token can't deploy the binding, the workflow deploys without it, and asks are read by the parser alone.
- It holds the search key as a Worker secret and answers only this site's origins.
- Every source runs with every hunt: there is no "Search wider" step.
- **Unlimited and free:** with its own SearXNG (open-source metasearch over Bing, Google, DuckDuckGo and Qwant images, run free as a private Hugging Face Space; setup in `searxng/README.md`, secrets `SEARXNG_URL` and `SEARXNG_TOKEN`), the proxy searches the design sites there first, with no quota. Tavily then only answers what it finds next to nothing for, so the figures below apply to those searches alone.
- Each answer is cached at the edge for a week (launches: 12 hours) and shared by every visitor, so an ask anyone made this week costs nothing.
- A new ask spends about 12–20 searches: 1–2 for each design group (libraries, galleries, boards, shots, flagship or products, kits, motion, launches, open web), up to 5 on a pattern's products (once a week per pattern) and 2–3 on launched products up close.
- A daily budget (`DAILY_SEARCHES`, default 400, counted per Cloudflare location) stops a burst from draining the month. Cached asks keep working past it.
- The free Tavily plan (1,000 searches a month) covers roughly 50–80 new asks a month; repeats, Are.na, GitHub, Reddit and the vision check cost nothing. Beyond that, Tavily's pay-as-you-go credits lift the ceiling.
- The Brave Search API (`BRAVE_API_KEY`, paid) still serves the older `/design` route.

One-time setup, in the repo's **Settings → Secrets and variables → Actions**:
1. `TAVILY_API_KEY`: app.tavily.com, free plan (or `BRAVE_API_KEY`, which is paid).
2. `CLOUDFLARE_API_TOKEN`: dash.cloudflare.com → My Profile → API Tokens → "Edit Cloudflare Workers" template.
3. `CLOUDFLARE_ACCOUNT_ID`: shown on the Workers & Pages overview page. Open Workers once so your `workers.dev` subdomain exists.
4. Optional: `YOUTUBE_API_KEY` (Google Cloud console → enable "YouTube Data API v3" → Credentials → API key) for the products' demo videos.

The next Pages build deploys the worker and points the site at it. To host the proxy elsewhere, set the repository variable `DESIGN_PROXY_URL` instead.

## The index and the feedback loop

The site learns from what designers do, with no accounts. One SQLite Durable Object (`proxy/store.js`, Cloudflare free plan) sits behind the proxy; `lib/signals.js` holds what the page, the proxy and the tests share.

- **The index.** A result that passed a visitor's vision check in Strict or Balanced is filed under the ask's patterns (`POST /ingest`), with its packed vision vector and pixel tags. A result is **trusted** once two different visitors' checks saw the same picture (their vectors must agree, so a made-up vector can't vouch for anything). The next hunt for that pattern gets the index's results first (`GET /recall`, cached two minutes at the edge, no search spent). Trusted ones come with their vectors, so the browser shows them without downloading and checking them again. Every one is still scored against the new ask.
- **Signals** (`POST /signal`, sent as text/plain by `sendBeacon`): hunts, views (a card at least half on screen), opens, pins (with where they sat in the feed), copies, clicks to the source, "More like this", "Not a match" reports, and which suggestion was taken.
- **Ranking from use.** Each result moves up by its pins, copies, opens and source clicks against its views (0 to +10, `boostOf`). Each source gets a weight from its pin rate, −4 to +4, once there are 200 views (`sourceWeights`). The three results pinned most for a pattern get +12 and a **Saved most** badge. Two different visitors' reports take a result out of the index.
- **Autocomplete** under the search box: the taxonomy's pattern names and the phrases designers use, and the last word completed ("fintech onbo" → "fintech onboarding"). Asks three or more designers made show as "asked by designers" (`GET /suggest`).
- **Did you mean.** A misspelt ask ("comand pallete") is offered spelt right when that names a pattern.
- **Image search.** Paste, drop or choose a picture, or open `?like=<address>`. The vision model embeds it, and the index's 15 nearest verified results vote for the patterns they were found for (`POST /like`). If three or more agree (at least 40% of the vote), that pattern is searched; otherwise the model's own read of the picture is. Results are ranked by likeness to your picture. The runners-up are one click away.
- **Look filters**, read off each picture's pixels: dark or light, accent colour, phone or desktop, moving.
- **Shared boards.** "Share link" stores the board (`POST /boards`) and copies a read-only `?board=` link with "Save all to my board".
- **Insights** (`insights.html`, `GET /insights`): hunts and pins per day, pins pinned most, asks asked most, asks coming up short (few or no results), asks no pattern matched (the next patterns to add), pin rate by source, where pins land in the feed, and which refinements are used.
- **Privacy.** No accounts, cookies or IP addresses are kept. A visitor is counted as a hash of the day's random salt, their address and browser; the salt is deleted after two days, so yesterday's visitors can't be linked to today's. An ask appears in autocomplete or insights only after three different visitors made it. Visitors can turn sharing off in the footer, and nothing is sent when the browser asks sites not to track (Do Not Track, Global Privacy Control). Daily allowances per visitor (1,500 indexed results, 4,000 events, 30 boards, 300 image searches) stop one browser from flooding it. A daily cron (`23 4 * * *`) forgets visitor hashes, salts and allowances, and asks fewer than three people made once they are a month old.
- **Quality test set.** `eval/asks.json` holds 118 designer asks with the pattern each means; `node scripts/eval.mjs` lists the misses (now 117/118 read right). The tests fail below 97%.

The workflow deploys the worker with the index, falling back to deploying without it if the token can't (`wrangler.noindex.toml`). The site still works then, with no learning.

### Browser extension (`extension/`)

Chrome MV3. Right-click a picture: **Save to Patternhunt** (opens the site with `?save=`, which pins it) or **Find patterns like this** (`?like=`). Right-click selected text to search it. The popup is a search box. To use it now: `chrome://extensions` → Developer mode → Load unpacked → the `extension` folder. Publishing to the Chrome Web Store needs your own developer account (one-time $5).

### Figma plugin (`figma-plugin/`)

Search the index from Figma or FigJam and click a result to place it on the canvas as an image (fetched as a PNG through wsrv.nl). It reads `GET /recall?q=`, which the proxy answers for the plugin's sandboxed frame (origin `null`); the plugin can't write. To use it now: Figma desktop → Plugins → Development → Import plugin from manifest → `figma-plugin/manifest.json`. Publishing to the Community needs your own Figma account.

## What the best references do

What Patternhunt takes from the references designers rate highest (research, December 2026):

- [Mobbin](https://mobbin.com/blog/craft-at-mobbin) and Refero hand-tag real shipped apps by screen, flow and pattern, so a search returns the pattern, not a page about it. Patternhunt leads with their screens, maps every ask onto a pattern taxonomy, and checks pictures against it.
- Savee, Cosmos and Are.na are curated by taste, not keywords ([overview](https://moderndiplomacy.eu/2026/04/09/best-reference-sites-for-designers-who-take-their-craft-seriously/), [another](https://blog.streamlinehq.com/best-design-inspiration-websites/)). Boards come in ranked by their curators, and a save must look like the pattern.
- Design-led teams set the bar ([Linear](https://sequoiacap.com/article/linear-spotlight), [Karri Saarinen's rules](https://www.figma.com/blog/karri-saarinens-10-rules-for-crafting-products-that-stand-out/)): their shipped work leads among equals.
- Interaction craft lives in motion and small details ([Rauno Freiberg](https://rauno.me/craft/interaction-design), Emil Kowalski): motion showcases run first when the ask is about movement.
- AI patterns have their own libraries ([Shape of AI](https://uiuxshowcase.com/resources/shape-of-ai-this-is-the-ux-of-ai), [AI UX Playground](https://aiuxplayground.com/patterns), [Microsoft HAX](https://www.microsoft.com/en-us/haxtoolkit/design-library-overview/)). Their vocabulary shapes the 21 AI patterns and their search phrasings.

## Notes

- Media is hotlinked with `referrerpolicy=no-referrer`. Anything that fails to load is removed rather than shown broken.
- Changelog feeds for the Node server are in `data/feeds.json`.
- `artifact/index.html` is the earlier Claude-hosted version (Claude web search, no media).
