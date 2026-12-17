# Patternhunt

Type a precise ask, get **real GIFs, videos and shots** of that exact interaction, ranked by how well they match. No LLM calls: query understanding and ranking run locally, and every source is a free API.

**Live:** https://inder-dotcom.github.io/patternhunt/

```
npm start            # http://localhost:4173  (Node 20+, zero dependencies)
npm run demo         # offline demo with mocked APIs
npm test
```

## Sources

| Source | Key | What it adds |
|---|---|---|
| Design platform index (`data/design.json`) | `BRAVE_API_KEY` secret | Weekly site-scoped searches for every phrase in `data/seeds.json` on Dribbble, Behance, Pinterest, Awwwards, Mobbin, Godly, Land-book, Lapa Ninja, Refero, Page Flows, Cosmos, Savee, LottieFiles and Codrops |
| Flagship changelogs & design publications (`data/feeds.json`) | none | Shipped features from Linear, GitHub, Vercel, Figma, Raycast, Cursor, Notion and others, with the video or GIF from each entry |
| Are.na | none | Curators' channels such as "AI interfaces": the highest-signal images and GIFs |
| Reddit design subs | optional | Screen recordings and GIFs of real work |
| Hacker News launches | none | Product launches, unfurled to their og:video or og:image |
| Brave Search | `BRAVE_API_KEY` | Dribbble and Behance shots (site-scoped image search) plus web video |
| YouTube | `YOUTUBE_API_KEY` | Product demos (embedded player) |
| Vimeo | `VIMEO_TOKEN` | Studio motion work |

Copy `.env.example` to `.env` and add the keys you have. Where to get them:
- YouTube: Google Cloud console → enable "YouTube Data API v3" → Credentials → API key
- Brave: api-dashboard.search.brave.com → free plan
- Vimeo: developer.vimeo.com/apps → new app → generate a token with "public" scope
- Reddit: reddit.com/prefs/apps → "script" app

`/api/health` shows which sources and feeds are live.

## How it stays on-brief

1. **Brief.** The ask is parsed into *must-match concepts* (each with a synonym set: "command palette" also matches cmd+k, command menu, ⌘K…), *boosts* (domain, platform, motion), a *quality tier* ("flagship", "enterprise-grade", "cutting-edge") and *excludes*.
2. **Gate.** Strict mode: a result must hit **every** concept, and templates, UI kits, tutorials and listicles are dropped. Balanced: 60% of concepts. Explore: any concept.
3. **Rank.** Concept coverage (title > curator context > description), then: top-tier product mentions and shipped work (when the tier is set), real motion over stills, engagement (views, saves, points), recency, and source quality.
4. **Dedupe.** The same media, URL or title is shown once across all sources.

Query syntax: `"exact phrase"` forces a concept; `-word` excludes it.

## Speed

Sources run in parallel and results stream in as each one returns (most land within a second). Hunts are cached for 20 minutes, API responses for hours, and unfurled pages for a day. The Brave free tier allows 1 request per second, so its 3 calls take about 2 seconds.

## Hosted build (GitHub Pages)

`.github/workflows/pages.yml` runs on every push and every 6 hours. It:
1. Runs the unit tests.
2. Crawls the changelogs into `data/index.json`.
3. Runs `scripts/smoke.mjs` against the real APIs and prints the top results for sample searches.
4. Deploys `site/`.

On Pages the hunt runs in the visitor's browser. Changelogs, Are.na and Reddit work without keys; YouTube and Vimeo use keys entered under **API keys**, which stay in that browser. Brave (Dribbble/Behance) and Hacker News need the Node server. Add `YOUTUBE_API_KEY`, `BRAVE_API_KEY` or `VIMEO_TOKEN` as repository secrets to include them in the CI smoke test.

## Notes

- Media is hotlinked with `referrerpolicy=no-referrer`. Anything that fails to load is removed rather than shown broken.
- Add or remove changelog feeds in `data/feeds.json`; unreachable ones show up in the startup log.
- `artifact/index.html` is the earlier Claude-hosted version (Claude web search, no media).
