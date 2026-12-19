---
title: patternhunt-search
sdk: docker
app_port: 8080
private: true
---

# Patternhunt's own search (free, no quota)

[SearXNG](https://github.com/searxng/searxng) is an open-source metasearch engine. Patternhunt's proxy asks
it for images on the design sites (Mobbin, Dribbble, Awwwards…), so searches cost nothing and have no monthly
quota. Tavily stays as the fallback when it finds next to nothing.

## Set it up (2 minutes, free)

1. On huggingface.co (free account): **Settings → Access Tokens → Create new token**, type **Write**.
2. In the GitHub repo: **Settings → Secrets and variables → Actions → New repository secret**:
   `HF_TOKEN` = that token.
3. Re-run the **Build and deploy** workflow (or push to `main`).

CI then creates the private Space `patternhunt-search` on your account (Docker, free CPU), uploads this folder,
waits until it answers, and points the proxy at it. Every later push updates it; nothing changes if this
folder didn't. The proxy reaches the private Space with the same token.

Doing it by hand instead: create a private Docker Space, upload `Dockerfile`, `settings.yml` and this file,
add the Space secret `SEARXNG_SECRET` (any long random string), then set the repo secrets `SEARXNG_URL`
(`https://<user>-<space>.hf.space/`) and `SEARXNG_TOKEN` (a *Read* token). These win over `HF_TOKEN`.

Check it: `https://<user>-patternhunt-search.hf.space/search?q=command+palette&categories=images&format=json`
(with the token as `Authorization: Bearer …`) answers JSON with `results`.

## Good to know

- Free Spaces sleep after 48 hours without visits; the first search after that waits while it wakes (about a minute) and Tavily answers meanwhile.
- SearXNG fetches images from Bing, DuckDuckGo and Brave. When one of them rate-limits the Space for a while, the others answer.
- These engines' own terms don't welcome automated queries; SearXNG is widely self-hosted, but keep it private and low-volume (the proxy caches every answer for a week).
