// Sources that work straight from the browser (their APIs allow cross-origin requests).
// Brave, Hacker News unfurling and raw RSS need a server, so the hosted build uses the
// prebuilt changelog index instead.
import model from './sources/model.js';
import youtube from './sources/youtube.js';
import vimeo from './sources/vimeo.js';
import reddit from './sources/reddit.js';
export { runHunt } from './engine.js';
// The pattern model holds the crawled corpus plus the feed and design-platform indexes.
export const sources = [model, youtube, vimeo, reddit];
