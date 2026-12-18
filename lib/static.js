// Sources that work straight from the browser, live, per ask (their APIs allow cross-origin requests).
import { githubPRs, githubRepos } from './live/github.js';
import arena from './live/arena.js';
import { webSources } from './live/web.js';
import youtube from './sources/youtube.js';
import vimeo from './sources/vimeo.js';
import reddit from './sources/reddit.js';
export { runHunt } from './engine.js';
export const sources = [...webSources, arena, githubPRs, githubRepos, reddit, youtube, vimeo];
