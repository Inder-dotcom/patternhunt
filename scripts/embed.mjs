// The pattern model, built offline (GitHub Actions, free CPU): CLIP looks at every indexed
// image/GIF frame/video frame and scores it against every pattern in data/taxonomy.json.
// Output (served statically, ranked in the browser with no model download):
//   data/model.json  labels, per-label stats, item metadata, ui-likelihood
//   data/sims.bin    uint8 [N x L] image-label similarity, then [N x L] text-label similarity
//   data/vecs.bin    int8  [N x D] image embeddings (free-form queries outside the taxonomy)
// Embeddings are cached per media URL in .cache/emb so weekly rebuilds only see new items.
//   npm i --no-save @huggingface/transformers@3 && node scripts/embed.mjs
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { AutoProcessor, AutoTokenizer, CLIPVisionModelWithProjection, CLIPTextModelWithProjection, RawImage } from '@huggingface/transformers';
import sharp from 'sharp';

const MODEL = process.env.CLIP_MODEL || 'Xenova/clip-vit-base-patch16';
const CACHE = process.env.EMB_CACHE || '.cache/emb';
const CONC = +(process.env.EMB_CONC || 8);
const LIMIT = +(process.env.EMB_LIMIT || 1e9);
fs.mkdirSync(CACHE, { recursive: true });
const run = promisify(execFile);
const readJSON = f => (fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : { items: [] });

// ---------- corpus ----------
const tax = readJSON('data/taxonomy.json');
const files = [['data/corpus.json', 'corpus'], ['data/design.json', 'design'], ['data/index.json', 'feeds']];
const seen = new Set(), items = [];
for (const [f, tag] of files) for (const it of readJSON(f).items || []) {
  const k = String(it.media?.src || '').split('?')[0];
  if (!k || seen.has(k)) continue;
  seen.add(k); items.push({ ...it, sourceKey: it.sourceKey || tag });
}
console.log(`${items.length} items to model`);

// ---------- model ----------
const processor = await AutoProcessor.from_pretrained(MODEL);
const tokenizer = await AutoTokenizer.from_pretrained(MODEL);
const vision = await CLIPVisionModelWithProjection.from_pretrained(MODEL, { dtype: 'fp32' });
const textModel = await CLIPTextModelWithProjection.from_pretrained(MODEL, { dtype: 'fp32' });
const unit = v => { let n = 0; for (const x of v) n += x * x; n = Math.sqrt(n) || 1; return Float32Array.from(v, x => x / n); };
async function embedTexts(texts) {
  const out = [];
  for (let i = 0; i < texts.length; i += 64) {
    const t = tokenizer(texts.slice(i, i + 64), { padding: true, truncation: true });
    const { text_embeds } = await textModel(t);
    const [n, d] = text_embeds.dims;
    for (let j = 0; j < n; j++) out.push(unit(text_embeds.data.slice(j * d, (j + 1) * d)));
  }
  return out;
}
const mean = vs => unit(vs[0].map((_, k) => vs.reduce((s, v) => s + v[k], 0) / vs.length));
const dot = (a, b) => { let s = 0; for (let k = 0; k < a.length; k++) s += a[k] * b[k]; return s; };

// Labels: patterns and modifiers, each a mean of prompt templates x its name and top aliases.
const labels = [...tax.patterns.map(p => ({ ...p, kind: 'pattern' })), ...tax.modifiers.map(m => ({ ...m, kind: 'modifier' }))];
const labelVecs = [];
for (const l of labels) {
  const names = [l.name, ...l.aliases.slice(0, 2)];
  const prompts = names.flatMap(n => tax.templates.map(t => t.replace('{}', n)));
  labelVecs.push(mean(await embedTexts(prompts)));
}
const uiVecs = await embedTexts(tax.ui), notVecs = await embedTexts(tax.notUi);
const D = labelVecs[0].length, L = labels.length;

// ---------- images ----------
const UA = { 'user-agent': 'Mozilla/5.0 (patternhunt indexer)' };
async function frameOf(m) {
  const url = m.type === 'video' || m.type === 'embed' ? (m.poster || (m.type === 'video' ? m.src : null)) : m.src;
  if (!url) return null;
  if (m.type === 'video' && !m.poster) {
    // A real frame from the middle-ish of the clip (ffmpeg reads the URL directly, only what it needs).
    const out = path.join(CACHE, `f-${crypto.randomUUID()}.jpg`);
    try {
      await run('ffmpeg', ['-v', 'error', '-ss', '2', '-i', url, '-frames:v', '1', '-vf', 'scale=448:-2', '-y', out], { timeout: 25000 });
      const buf = fs.readFileSync(out);
      return buf;
    } catch { return null; } finally { fs.rmSync(out, { force: true }); }
  }
  const r = await fetch(url, { headers: UA, signal: AbortSignal.timeout(15000), redirect: 'follow' }).catch(() => null);
  if (!r?.ok) return null;
  const len = +r.headers.get('content-length') || 0;
  if (len > 25e6) return null;
  return Buffer.from(await r.arrayBuffer());
}
async function toRaw(buf) {
  const meta = await sharp(buf, { animated: false, limitInputPixels: 1e8 }).metadata();
  // GIFs: the middle frame shows the interaction, the first is often a blank start state.
  const page = meta.pages > 1 ? Math.floor(meta.pages / 2) : 0;
  const { data, info } = await sharp(buf, { page, limitInputPixels: 1e8 }).flatten({ background: '#ffffff' })
    .resize(448, 448, { fit: 'inside', withoutEnlargement: true }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  return { raw: new RawImage(new Uint8ClampedArray(data), info.width, info.height, 3), w: meta.width, h: meta.pageHeight || meta.height };
}
const keyOf = it => crypto.createHash('sha1').update(`${MODEL}|${String(it.media.src).split('?')[0]}`).digest('hex');
async function imageEmbed(it) {
  const f = path.join(CACHE, `${keyOf(it)}.json`);
  if (fs.existsSync(f)) return JSON.parse(fs.readFileSync(f, 'utf8'));
  let rec = { fail: true };
  try {
    const buf = await frameOf(it.media);
    if (buf) {
      const { raw, w, h } = await toRaw(buf);
      if (w >= 120 && h >= 90) {
        const { image_embeds } = await vision(await processor(raw));
        rec = { v: Array.from(unit(image_embeds.data), x => Math.round(x * 1e4) / 1e4), w, h };
      } else rec = { fail: true, small: true };
    }
  } catch (e) { rec = { fail: true, err: String(e.message).slice(0, 80) }; }
  fs.writeFileSync(f, JSON.stringify(rec));
  return rec;
}

const todo = items.slice(0, LIMIT);
const recs = new Array(todo.length);
let done = 0, t0 = Date.now();
await Promise.all(Array.from({ length: CONC }, async (_, w) => {
  for (let i = w; i < todo.length; i += CONC) {
    recs[i] = await imageEmbed(todo[i]);
    if (++done % 100 === 0) console.log(`  ${done}/${todo.length} images · ${((Date.now() - t0) / done).toFixed(0)}ms each`);
  }
}));

// ---------- text side (title + curator context) ----------
const keep = todo.map((it, i) => [it, recs[i]]).filter(([, r]) => r && !r.fail);
console.log(`${keep.length}/${todo.length} images embedded`);
const textVecs = await embedTexts(keep.map(([it]) => `${it.title || ''}. ${it.context || ''}`.slice(0, 300)));

// ---------- outputs ----------
const N = keep.length;
const simsImg = new Float32Array(N * L), simsTxt = new Float32Array(N * L);
const vecs = new Int8Array(N * D);
const outItems = keep.map(([it, r], i) => {
  const v = r.v;
  for (let k = 0; k < D; k++) vecs[i * D + k] = Math.max(-127, Math.min(127, Math.round(v[k] * 127 * 4)));
  for (let l = 0; l < L; l++) { simsImg[i * L + l] = dot(v, labelVecs[l]); simsTxt[i * L + l] = dot(textVecs[i], labelVecs[l]); }
  // P(interface) via CLIP zero-shot over "screenshot of an app" vs "photo of food/people/..." prompts.
  const lg = [...uiVecs, ...notVecs].map(u => 100 * dot(v, u)), mx = Math.max(...lg);
  const ex = lg.map(x => Math.exp(x - mx)), z = ex.reduce((a, b) => a + b, 0);
  const ui = ex.slice(0, uiVecs.length).reduce((a, b) => a + b, 0) / z;
  const { seed, ...rest } = it;
  return { ...rest, ui: Math.round(ui * 100) / 100, ar: Math.round((r.w / r.h) * 100) / 100 };
});
// Quantize similarities to uint8 over a fixed range (CLIP cosine sits in ~0.05–0.40).
const LO = 0.05, HI = 0.40;
const q8 = a => Uint8Array.from(a, s => Math.max(0, Math.min(255, Math.round(((s - LO) / (HI - LO)) * 255))));
const stats = a => labels.map((_, l) => {
  let s = 0, s2 = 0; for (let i = 0; i < N; i++) { const x = a[i * L + l]; s += x; s2 += x * x; }
  const m = s / N; return [Math.round(m * 1e4) / 1e4, Math.round(Math.sqrt(Math.max(1e-8, s2 / N - m * m)) * 1e4) / 1e4];
});
fs.writeFileSync('data/sims.bin', Buffer.concat([Buffer.from(q8(simsImg)), Buffer.from(q8(simsTxt))]));
fs.writeFileSync('data/vecs.bin', Buffer.from(vecs.buffer));
fs.writeFileSync('data/model.json', JSON.stringify({
  built: new Date().toISOString(), model: MODEL, dim: D, n: N, range: [LO, HI], vecScale: 127 * 4,
  labels: labels.map(({ id, name, aliases, kind }) => ({ id, name, aliases, kind })), groups: tax.groups || [],
  statsImg: stats(simsImg), statsTxt: stats(simsTxt), items: outItems,
}));
console.log(`model: ${N} items x ${L} labels → data/model.json, sims.bin (${(2 * N * L / 1e6).toFixed(1)} MB), vecs.bin (${(N * D / 1e6).toFixed(1)} MB)`);
