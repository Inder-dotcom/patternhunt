// The feed's order, shared by the page and the tests (no dependencies: the page imports it directly).

// Where the work comes from decides where it sits in the feed. Screen libraries, award galleries, product
// pages and demos, designers' shots and boards, kits, motion showcases and launches lead; developers'
// screenshots (PRs, READMEs), threads and the open web follow, in their own section, for the asks the
// design sources can't fill. (Pictures alone don't tell the two apart: a vision check can't say "polished
// shot" vs "dev screenshot" reliably, so the source decides.)
const DESIGN_SOURCES = new Set(['library', 'gallery', 'flagship', 'demo', 'platform', 'board', 'arena', 'motion', 'kit', 'launch', 'vimeo', 'feeds',
  'system', 'ai-system', 'motion-system']);
// Where design work lives, however it was found (an open-web search also turns up Dribbble shots).
const DESIGN_HOST = /(^|\.)(dribbble\.com|behance\.net|pinterest\.[a-z.]+|savee\.it|cosmos\.so|are\.na|mobbin\.com|pageflows\.com|refero\.design|screensdesign\.com|awwwards\.com|godly\.website|land-book\.com|lapa\.ninja|siteinspire\.com|onepagelove\.com|figma\.com|framer\.com|21st\.dev|aceternity\.com|magicui\.design|designspells\.com|60fps\.design|tympanus\.net|uimovement\.com|lottiefiles\.com|rive\.app|layers\.to|collectui\.com|saasframe\.io|nicelydone\.club)$/i;
const hostOf = u => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return ''; } };
/** 'design' (leads the feed) or 'build' (engineering and the open web, after it). */
export const tierOf = it => (DESIGN_SOURCES.has(it?.sourceKey) || it?.official || DESIGN_HOST.test(hostOf(it?.url)) ? 'design' : 'build');
// Open-source products with design-led teams: their PR screenshots are the product as shipped, at a craft
// bar, so they lead the engineering section.
const CRAFT_REPOS = new Set(['zed-industries/zed', 'ghostty-org/ghostty', 'posthog/posthog', 'payloadcms/payload', 'calcom/cal.com', 'supabase/supabase',
  'excalidraw/excalidraw', 'tldraw/tldraw', 'penpot/penpot', 'toeverything/affine', 'appflowy-io/appflowy', 'outline/outline', 'makeplane/plane',
  'twentyhq/twenty', 'dubinc/dub', 'documenso/documenso', 'formbricks/formbricks', 'bluesky-social/social-app', 'lobehub/lobe-chat', 'open-webui/open-webui',
  'raycast/extensions', 'shadcn-ui/ui', 'radix-ui/primitives', 'vercel/ai-chatbot', 'vercel/next.js', 'gitbutlerapp/gitbutler', 'logseq/logseq', 'mastodon/mastodon',
  'element-hq/element-web', 'element-hq/element-x-ios', 'element-hq/element-x-android', 'immich-app/immich', 'home-assistant/frontend', 'wordpress/gutenberg',
  'discourse/discourse', 'tryghost/ghost', 'directus/directus', 'medusajs/medusa', 'getsentry/sentry', 'metabase/metabase', 'langgenius/dify', 'brave/brave-core',
  'brave/brave-browser', 'expensify/app', 'duckduckgo/ios', 'duckduckgo/android', 'duckduckgo/macos-browser', 'mozilla-mobile/firefox-ios', 'mozilla-mobile/fenix',
  'signalapp/signal-android', 'signalapp/signal-ios', 'signalapp/signal-desktop', 'wikimedia/wikipedia-ios', 'nextcloud/server', 'standardnotes/app', 'mattermost/mattermost',
  'rocketchat/rocket.chat', 'n8n-io/n8n', 'appsmithorg/appsmith', 'toolJet/toolJet', 'nocodb/nocodb', 'baserow/baserow', 'grafana/grafana',
  'jellyfin/jellyfin-web', 'microsoft/vscode', 'warpdotdev/warp', 'tauri-apps/tauri', 'mermaid-js/mermaid', 'reactflow/react-flow', 'xyflow/xyflow',
  'framer/motion', 'motiondivision/motion', 'pmndrs/react-spring', 'emilkowalski/sonner', 'emilkowalski/vaul', 'pacocoursey/cmdk', 'tremorlabs/tremor',
  'nextui-org/nextui', 'heroui-inc/heroui', 'mantinedev/mantine', 'chakra-ui/chakra-ui', 'ant-design/ant-design', 'mui/material-ui', 'primer/react',
  'shopify/polaris', 'adobe/react-spectrum', 'hashicorp/design-system',
  // The design systems of the teams that set the enterprise bar, and the mission software built on them.
  'carbon-design-system/carbon', 'carbon-design-system/carbon-for-ai', 'microsoft/fluentui', 'palantir/blueprint', 'nasa/openmct',
  'cloudscape-design/components', 'salesforce-ux/design-system', 'elastic/eui', 'atlassian/atlaskit', 'gitlab-org/gitlab-ui', 'sap/ui5-webcomponents',
  'twilio-labs/paste', 'uswds/uswds', 'alphagov/govuk-frontend', 'primer/css', 'material-components/material-web'].map(r => r.toLowerCase()));
/** A design-led product team's repository ("zed-industries/zed · …"). */
export const craftRepo = it => CRAFT_REPOS.has(String(it?.context || '').split(' ')[0].toLowerCase());

// Product teams designers hold up as the bar (Linear, Raycast, Vercel, Arc, Stripe, Apple, the AI labs' own
// apps…): their shipped work leads among equals. Names as written: "Linear" the product, not "linear" the
// curve, "Arc" the browser, not an arc. (Ambiguous everyday names, Craft or Family, are left out.)
const TASTE = /\b(Linear(?! (?:gradient|progress|regression|scale|layout|interpolation|motion))|Raycast|Vercel|v0|Arc(?: Browser| Search)?|Stripe|Notion|Figma|Framer|Apple|Things 3|Superhuman|Perplexity|Claude|Anthropic|ChatGPT|OpenAI|Cursor(?= (?:AI|IDE|editor|app))|Zed|Warp|Airbnb|Spotify|Duolingo|Mercury|Revolut|Monzo|Granola|Readwise|Attio|Amie|mymind|Tana|Loom|Teenage Engineering|Rive|Spline|Runway|Midjourney|Krea|Lovable|Replit|Supabase|Resend|PostHog|Cal\.com|Dia(?= browser| Browser)|Rauno|Emil Kowalski|Palantir)\b/;
/** Work by a product team known for its craft: its product's page, or a caption that names it. */
export const tasteOf = it => TASTE.test(`${it?.source || ''} ${it?.title || ''} ${String(it?.context || '').slice(0, 120)} ${String(it?.desc || '').slice(0, 240)}`);

/** Source a run is counted by: a PR's repository, else the site or product. */
const runOf = it => (it.sourceKey === 'github-pr' ? String(it.context || '').split(' ')[0] : it.source || it.sourceKey);
const pageOf = it => it.variety || it.url || it.id;

/**
 * How a picture holds up at full size, from its loaded pixels: a thumbnail-sized image, a strip of a page or
 * a saved page's screenshot is a weak reference however well it matches. (Videos and embeds show their poster: not judged.)
 */
export function quality(it) {
  const p = it?.px, t = it?.media?.type;
  // (A saved web page's screenshot or share card shows the page, rarely the pattern up close.)
  const shot = it?.pageShot ? -10 : 0;
  if (!p?.w || !p?.h || (t !== 'image' && t !== 'gif')) return shot;
  const long = Math.max(p.w, p.h), ar = p.w / p.h;
  const size = t === 'gif' ? (long < 300 ? -10 : 0) : long < 480 ? -12 : long < 760 ? -5 : 0;
  return shot + size + (ar > 3.2 || ar < 0.3 ? -6 : 0);
}

/**
 * Best first with no long run from one site, product or page: among the next dozen by score, the one that
 * scores best after −6 for each of the last five from its source and −8 if its page was among the last
 * dozen. (Past the first 80, plain order: nobody scrolls that far to compare.)
 */
export function mix(list, key = it => it.score) {
  const pool = list.map(it => ({ it, k: key(it) })).sort((a, b) => b.k - a.k);
  const out = [];
  while (pool.length) {
    if (out.length >= 80) { out.push(...pool.map(p => p.it)); break; }
    const runs = out.slice(-5).map(runOf), pages = new Set(out.slice(-12).map(pageOf));
    let best = 0, bv = -Infinity;
    for (let i = 0; i < Math.min(12, pool.length); i++) {
      const { it, k } = pool[i], src = runOf(it);
      const v = k - 6 * runs.filter(r => r === src).length - (pages.has(pageOf(it)) ? 8 : 0);
      if (v > bv) { bv = v; best = i; }
    }
    out.push(pool.splice(best, 1)[0].it);
  }
  return out;
}

/**
 * The feed: design work, then engineering and the open web. Ranked by score (plus how the picture holds
 * up, the work of product teams known for their craft first among equals, and what designers saved most)
 * and mixed by source; any other order (newest, popular) is kept as given within each part.
 */
export function arrange(list, { ranked = true } = {}) {
  const design = [], build = [];
  for (const it of list) (tierOf(it) === 'design' ? design : build).push(it);
  if (!ranked) return { design, build };
  // (learned: what designers did with it, from the index: pins, copies, opens against views, and its source's pin rate.)
  const key = it => it.score + quality(it) + (tasteOf(it) ? 6 : 0) + (it.learned || 0);
  return { design: mix(design, key), build: mix(build, it => key(it) + (craftRepo(it) ? 6 : 0)) };
}
