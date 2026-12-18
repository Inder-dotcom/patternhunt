// Pre-encodes the vision prompts (one vector per pattern/modifier, plus "is an interface" vs
// "is not" prompts) with MobileCLIP's text encoder, so browsers only download the image encoder.
// Re-run after editing lib/taxonomy.js:
//   npm i --no-save @huggingface/transformers@3 && node scripts/prompts.mjs
import fs from 'node:fs';
import { AutoTokenizer, CLIPTextModelWithProjection } from '@huggingface/transformers';
import TAX from '../lib/taxonomy.js';

const MODEL = 'Xenova/mobileclip_s0';
const tok = await AutoTokenizer.from_pretrained(MODEL);
const text = await CLIPTextModelWithProjection.from_pretrained(MODEL, { dtype: 'fp32' });
const unit = v => { const s = Math.hypot(...v) || 1; return v.map(x => x / s); };
async function embed(prompts) {
  const o = await text(tok(prompts, { padding: 'max_length', max_length: 77, truncation: true }));
  const d = o.text_embeds.dims[1];
  return prompts.map((_, j) => unit(Array.from(o.text_embeds.data.slice(j * d, (j + 1) * d))));
}
const mean = vs => unit(vs[0].map((_, k) => vs.reduce((s, v) => s + v[k], 0)));
// int8 with a per-vector scale, base64: ~700 bytes a vector.
const pack = v => { const m = Math.max(...v.map(Math.abs)); return { s: +(m / 127).toFixed(6), q: Buffer.from(Int8Array.from(v, x => Math.round((x / m) * 127)).buffer).toString('base64') }; };
const labels = {};
for (const l of [...TAX.patterns, ...TAX.modifiers]) {
  const prompts = [l.name, ...l.aliases.slice(0, 2)].flatMap(n => TAX.templates.map(t => t.replace('{}', n)));
  labels[l.id] = pack(mean(await embed(prompts)));
}
const ui = (await embed(TAX.ui)).map(pack);
const notUi = await embed(TAX.notUi);
fs.writeFileSync('public/vision-prompts.json', JSON.stringify({ model: MODEL, labels, ui, notUi: notUi.map((v, i) => ({ ...pack(v), p: TAX.notUi[i] })) }));
console.log(`${Object.keys(labels).length} label vectors → public/vision-prompts.json`);
