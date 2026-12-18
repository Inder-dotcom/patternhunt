// Runs MobileCLIP's image encoder off the main thread. Model weights come from the Hugging Face
// hub once and stay in the browser cache; images are fetched through a CORS-friendly resizer.
import { env, AutoProcessor, CLIPVisionModelWithProjection, RawImage } from './vendor/transformers.min.js';

env.allowLocalModels = false;
env.backends.onnx.wasm.wasmPaths = new URL('./vendor/', self.location.href).href;
const MODEL = 'Xenova/mobileclip_s0';
let ready = null;
const load = () => (ready ||= Promise.all([
  AutoProcessor.from_pretrained(MODEL),
  CLIPVisionModelWithProjection.from_pretrained(MODEL, { dtype: 'fp32' }), // the q8 export is broken
]));
// Through wsrv.nl: any host, any format (GIF -> its first frame), small, with CORS headers.
const proxied = u => `https://wsrv.nl/?url=${encodeURIComponent(u)}&w=320&h=320&fit=inside&output=jpg&q=80&bg=white`;

/**
 * What the pixels say, for the filters: mean brightness (0-1), the most common hue (degrees) among the
 * clearly coloured pixels and their share of the picture, and its size. About 6,000 pixels sampled.
 */
function pixels(img) {
  const { data, width: w, height: h, channels: c } = img;
  const step = Math.max(1, Math.floor(Math.sqrt((w * h) / 6000)));
  const bins = new Array(36).fill(0);
  let lum = 0, n = 0, colored = 0;
  for (let y = 0; y < h; y += step) for (let x = 0; x < w; x += step) {
    const i = (y * w + x) * c, r = data[i] / 255, g = c >= 3 ? data[i + 1] / 255 : r, b = c >= 3 ? data[i + 2] / 255 : r;
    lum += 0.2126 * r + 0.7152 * g + 0.0722 * b; n++;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
    if (mx < 0.25 || mx > 0.98 && d < 0.1 || d / (mx || 1) < 0.35) continue;
    let hue = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
    hue = (hue * 60 + 360) % 360;
    bins[Math.floor(hue / 10)]++; colored++;
  }
  const top = bins.indexOf(Math.max(...bins));
  return { lum: n ? lum / n : null, hue: colored ? top * 10 + 5 : null, sat: n ? colored / n : 0, w, h };
}

async function embed(img) {
  const [proc, model] = await load();
  const { image_embeds } = await model(await proc(img));
  const v = image_embeds.data; let n = 0; for (const x of v) n += x * x; n = Math.sqrt(n) || 1;
  return Float32Array.from(v, x => x / n);
}

self.onmessage = async ({ data }) => {
  if (data.type === 'warm') { load().then(() => self.postMessage({ type: 'ready' }), e => self.postMessage({ type: 'fail', error: String(e?.message || e) })); return; }
  if (data.type !== 'embed') return;
  try {
    // A pasted or dropped picture comes as a Blob; a result by its address. Direct fetch works for hosts
    // that send CORS headers (raw.githubusercontent.com, i.redd.it…).
    const img = data.blob ? await RawImage.fromBlob(data.blob)
      : await RawImage.fromURL(proxied(data.src)).catch(() => RawImage.fromURL(data.src));
    let px = null;
    try { px = pixels(img); } catch {}
    self.postMessage({ type: 'vec', id: data.id, vec: await embed(img), px });
  } catch (e) {
    self.postMessage({ type: 'vec', id: data.id, error: String(e?.message || e).slice(0, 120) });
  }
};
