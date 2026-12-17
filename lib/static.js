// Sources that work straight from the browser (their APIs allow cross-origin requests).
// Brave, Hacker News unfurling and raw RSS need a server, so the hosted build uses the
// prebuilt changelog index instead.
import feeds from './sources/feedsIndex.js';
import design from './sources/designIndex.js';
import arena from './sources/arena.js';
import youtube from './sources/youtube.js';
import vimeo from './sources/vimeo.js';
import reddit from './sources/reddit.js';
export { runHunt } from './engine.js';
export const sources = [design, feeds, arena, youtube, vimeo, reddit];
