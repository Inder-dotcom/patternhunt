// Sources that work straight from the browser, live, per ask (their APIs allow cross-origin requests).
import { githubPRs, githubRepos } from './live/github.js';
import design from './live/design.js';
import youtube from './sources/youtube.js';
import vimeo from './sources/vimeo.js';
import reddit from './sources/reddit.js';
export { runHunt } from './engine.js';
export const sources = [githubPRs, githubRepos, design, reddit, youtube, vimeo];
