// Design platforms we recognise, by hostname. Used to label results by where the work lives
// (an Are.na save of a Dribbble shot shows as Dribbble) and to drive site-scoped searches.
export const PLATFORMS = [
  // name, host match, origin, search lanes (image/video site-scoped queries)
  { name: 'Dribbble', host: /(^|\.)dribbble\.com$|cdn\.dribbble\.com$/, origin: 'Designer shot', site: 'dribbble.com', lane: 'image', suffix: 'ui' },
  { name: 'Behance', host: /(^|\.)behance\.net$/, origin: 'Designer shot', site: 'behance.net', lane: 'image', suffix: 'ui ux' },
  { name: 'Pinterest', host: /(^|\.)pinterest\.[a-z.]+$|pinimg\.com$/, origin: 'Curated', site: 'pinterest.com', lane: 'image', suffix: 'ui design' },
  { name: 'Awwwards', host: /(^|\.)awwwards\.com$/, origin: 'Gallery', site: 'awwwards.com', lane: 'image', suffix: 'website' },
  { name: 'Mobbin', host: /(^|\.)mobbin\.com$/, origin: 'Shipped', site: 'mobbin.com', lane: 'image', suffix: '' },
  { name: 'Godly', host: /(^|\.)godly\.website$/, origin: 'Gallery', site: 'godly.website', lane: 'image', suffix: '' },
  { name: 'Land-book', host: /(^|\.)land-book\.com$/, origin: 'Gallery', site: 'land-book.com', lane: 'image', suffix: '' },
  { name: 'Lapa Ninja', host: /(^|\.)lapa\.ninja$/, origin: 'Gallery', site: 'lapa.ninja', lane: 'image', suffix: '' },
  { name: 'Refero', host: /(^|\.)refero\.design$/, origin: 'Shipped', site: 'refero.design', lane: 'image', suffix: '' },
  { name: 'Page Flows', host: /(^|\.)pageflows\.com$/, origin: 'Shipped', site: 'pageflows.com', lane: 'image', suffix: '' },
  { name: 'Cosmos', host: /(^|\.)cosmos\.so$/, origin: 'Curated', site: 'cosmos.so', lane: 'image', suffix: '' },
  { name: 'Savee', host: /(^|\.)savee\.it$/, origin: 'Curated', site: 'savee.it', lane: 'image', suffix: '' },
  { name: 'LottieFiles', host: /(^|\.)lottiefiles\.com$/, origin: 'Designer shot', site: 'lottiefiles.com', lane: 'image', suffix: 'animation' },
  { name: 'Codrops', host: /(^|\.)tympanus\.net$/, origin: 'Article', site: 'tympanus.net', lane: 'image', suffix: '' },
  { name: 'Figma Community', host: /(^|\.)figma\.com$/, origin: 'Designer shot', site: null },
  { name: 'Framer', host: /(^|\.)framer\.(com|website)$/, origin: 'Designer shot', site: null },
  { name: 'X', host: /(^|\.)(x|twitter)\.com$|twimg\.com$/, origin: 'Community', site: null },
  { name: 'Instagram', host: /(^|\.)instagram\.com$/, origin: 'Community', site: null },
  { name: 'YouTube', host: /(^|\.)youtube\.com$|youtu\.be$/, origin: 'Video', site: null },
  { name: 'Vimeo', host: /(^|\.)vimeo\.com$/, origin: 'Video', site: null },
  { name: 'Medium', host: /(^|\.)medium\.com$|uxdesign\.cc$|muz\.li$|uxplanet\.org$/, origin: 'Article', site: null },
];

export function platformOf(url) {
  let h = '';
  try { h = new URL(url).hostname.toLowerCase().replace(/^www\./, ''); } catch { return null; }
  return PLATFORMS.find(p => p.host.test(h)) || null;
}

// Platforms with a site-scoped search lane, in priority order.
export const SEARCH_PLATFORMS = PLATFORMS.filter(p => p.site);
