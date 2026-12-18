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

self.onmessage = async ({ data }) => {
  if (data.type === 'warm') { load().then(() => self.postMessage({ type: 'ready' }), e => self.postMessage({ type: 'fail', error: String(e?.message || e) })); return; }
  if (data.type !== 'embed') return;
  try {
    const [proc, model] = await load();
    // Direct fetch works for hosts that send CORS headers (raw.githubusercontent.com, i.redd.it…).
    const img = await RawImage.fromURL(proxied(data.src)).catch(() => RawImage.fromURL(data.src));
    const { image_embeds } = await model(await proc(img));
    const v = image_embeds.data; let n = 0; for (const x of v) n += x * x; n = Math.sqrt(n) || 1;
    self.postMessage({ type: 'vec', id: data.id, vec: Float32Array.from(v, x => x / n) });
  } catch (e) {
    self.postMessage({ type: 'vec', id: data.id, error: String(e?.message || e).slice(0, 120) });
  }
};
