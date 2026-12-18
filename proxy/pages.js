// Pictures in a product page's own markdown (from the search's raw page content), with what the page
// says around each one. Kept apart from worker.js so tests can load it without the worker.
// Pictures that are never the product's interface: logos, faces, badges, social cards, tracking pixels.
const NOT_SHOT = /(^|[^a-z])(logos?|logomark|icons?|favicon|avatars?|headshots?|portraits?|sprites?|badges?|emoji|wordmark|og[-_]?image|share[-_]?card|social[-_]?card|twitter[-_]?card|trustpilot|capterra|g2|testimonials?|founders?|spacer|1x1)([^a-z]|$)/i;
const textOf = line => String(line || '')
  .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ').replace(/<[^>]+>/g, ' ').replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
  .replace(/[*_`>|#~]+/g, ' ').replace(/\s+/g, ' ').trim();

// Alt text that is only an address or a file name ("Group 2224 (1).png") says nothing: dropped, or cut to its words.
function cleanAlt(a) {
  if (/^(https?:)?\/\//i.test(a) || /^\S+\/\S+$/.test(a)) return '';
  if (!/\.(png|jpe?g|gif|webp|avif|svg)$/i.test(a)) return a.slice(0, 200);
  const w = a.replace(/\.[a-z]+$/i, '').replace(/[-_()\d]+/g, ' ').replace(/\s+/g, ' ').trim();
  return w.split(' ').filter(x => /[a-z]{3,}/i.test(x)).length >= 2 ? w.slice(0, 200) : '';
}

const VIDEO = /\.(mp4|webm|mov)(\?|#|$)/i;

/**
 * The pictures in a page's markdown, with what the page says around each: its alt text, the heading above, the words
 * before and after. Recordings of the feature (a <video>, a link to an .mp4) come too, marked video.
 */
export function pageImages(md, pageUrl) {
  const out = [], lines = String(md || '').split('\n');
  let heading = '', before = '';
  for (let i = 0; i < lines.length; i++) {
    const h = lines[i].match(/^\s{0,3}#{1,6}\s+(.+?)\s*#*\s*$/);
    if (h) { heading = textOf(h[1]).slice(0, 140); before = ''; continue; }
    // ![alt](src "title") · <img src alt> · <video src> / <source src> · [words](clip.mp4)
    const re = /!\[([^\]]*)\]\(\s*<?([^)\s>]+)>?(?:\s+["'][^"']*["'])?\s*\)|<img\b[^>]*?\bsrc=["']([^"']+)["'][^>]*>|<(?:video|source)\b[^>]*?\bsrc=["']([^"']+)["'][^>]*>|(?<!!)\[([^\]]*)\]\(\s*<?([^)\s>]+\.(?:mp4|webm|mov)(?:\?[^)\s>]*)?)>?\s*\)/gi;
    let m, found = false;
    while ((m = re.exec(lines[i]))) {
      found = true;
      const alt = cleanAlt(textOf(m[1] ?? m[5] ?? (m[0].match(/\b(?:alt|title|aria-label)=["']([^"']*)["']/i)?.[1] || '')));
      let src;
      try { src = new URL(m[2] || m[3] || m[4] || m[6], pageUrl).href; } catch { continue; }
      if (!/^https:/.test(src) || /\.svg(\?|#|$)/i.test(src) || NOT_SHOT.test(src) || NOT_SHOT.test(alt)) continue;
      const video = !!(m[4] || m[6]) || VIDEO.test(src);
      const w = +(src.match(/[?&](?:w|width)=(\d+)/i)?.[1] || 0);
      if (w && w < 320) continue;
      let after = '';
      for (let j = i + 1; j < Math.min(lines.length, i + 4) && !after; j++) if (!/^\s{0,3}#/.test(lines[j])) after = textOf(lines[j]).slice(0, 200);
      out.push({ src, alt, heading, near: `${before} ${after}`.trim(), ...(video ? { video: true } : {}) });
    }
    if (!found) { const t = textOf(lines[i]); if (t.length > 2) before = t.slice(-200); }
  }
  return out;
}
