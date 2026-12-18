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

## Set it up (5 minutes, free)

1. On huggingface.co: **New Space** → SDK **Docker** → **Blank** → visibility **Private** → hardware **CPU basic (free)**.
2. Upload the three files in this folder (`Dockerfile`, `settings.yml`, this `README.md`) to the Space.
3. Space **Settings → Variables and secrets → New secret**: `SEARXNG_SECRET` = any long random string.
4. Create a Hugging Face **access token** (Settings → Access Tokens → *Read*).
5. In the GitHub repo: **Settings → Secrets and variables → Actions**, add
   - `SEARXNG_URL` = the Space's direct URL, `https://<user>-<space>.hf.space/`
   - `SEARXNG_TOKEN` = the access token (lets the proxy reach the private Space).
6. Push to `main` (or re-run the workflow): the proxy uses it from then on.

Check it: `https://<user>-<space>.hf.space/search?q=command+palette+site:dribbble.com&categories=images&format=json`
(with the token as `Authorization: Bearer …`) answers JSON with `results`.

## Good to know

- Free Spaces sleep after 48 hours without visits; the first search after that waits while it wakes (about a minute) and Tavily answers meanwhile.
- SearXNG fetches results from Bing, Google, DuckDuckGo and Qwant. When one of them rate-limits the Space for a while, the others answer.
- These engines' own terms don't welcome automated queries; SearXNG is widely self-hosted, but keep it private and low-volume (the proxy caches every answer for a week).
