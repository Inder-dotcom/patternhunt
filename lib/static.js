// Sources that work straight from the browser, live, per ask (their APIs allow cross-origin requests).
import { githubPRs, githubRepos } from './live/github.js';
import arena from './live/arena.js';
import { webSources } from './live/web.js';
import youtube from './sources/youtube.js';
import vimeo from './sources/vimeo.js';
import reddit from './sources/reddit.js';
import index, { indexInfo } from './live/index.js';
import { runHunt as hunt } from './engine.js';
import { readBrief } from './live/brief.js';
import { understand } from './intent.js';
// The ask read while it is typed (on a pause), so the search starts with its read already in hand.
export const readAhead = q => readBrief(q, understand(q)).catch(() => null);
// Every hunt asks the proxy's language model to check how the ask was read (skipped when there's no proxy).
// Every source runs with every hunt (nothing waits for "Search wider").
export const runHunt = (q, strict, all, emit, o = {}) => hunt(q, strict, all, emit, { brief: readBrief, eager: true, ...o });
// The index answers first (one cached read): what designers' hunts already verified for this pattern.
export { indexInfo };
export const sources = [index, ...webSources, arena, githubPRs, githubRepos, reddit, youtube, vimeo];
