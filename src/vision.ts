import { rank, type Ranked } from './shared/zeroshot';
// On-device zero-shot classifier: MobileCLIP-S0 vision encoder (fp16, ~23 MB, cached by the browser after first load)
// + text embeddings for every catalog item precomputed offline (public/label-embeds.json).
const MODEL = 'Xenova/mobileclip_s0';
type State = { proc: any; vis: any; RawImage: any; labels: Record<string, number[]>; device: string; loadMs: number };
let p: Promise<State> | null = null;
export function loadModel(onProgress?: (pct: number) => void): Promise<State> {
  if (p) return p;
  p = (async () => {
    const t0 = performance.now();
    const tf = await import('@huggingface/transformers');
    tf.env.allowLocalModels = false;
    const files: Record<string, [number, number]> = {};
    const progress_callback = (e: any) => { if (e.status === 'progress' && e.total) { files[e.file] = [e.loaded, e.total]; const v = Object.values(files); onProgress?.(Math.round(100 * v.reduce((a, x) => a + x[0], 0) / v.reduce((a, x) => a + x[1], 0))); } };
    const [labels, proc] = await Promise.all([fetch('/label-embeds.json').then(r => r.json()), tf.AutoProcessor.from_pretrained(MODEL, { progress_callback })]);
    let vis: any, device = 'wasm';
    const gpu = (navigator as any).gpu && (await (navigator as any).gpu.requestAdapter().catch(() => null));
    if (gpu) { try { vis = await tf.CLIPVisionModelWithProjection.from_pretrained(MODEL, { dtype: 'fp16', device: 'webgpu', progress_callback }); device = 'webgpu'; } catch { vis = null; } }
    if (!vis) vis = await tf.CLIPVisionModelWithProjection.from_pretrained(MODEL, { dtype: 'fp16', device: 'wasm', progress_callback });
    onProgress?.(100);
    return { proc, vis, RawImage: tf.RawImage, labels: labels.items, device, loadMs: Math.round(performance.now() - t0) };
  })();
  p.catch(() => { p = null; });
  return p;
}
export async function classify(src: Blob | string): Promise<{ ranked: Ranked[]; ms: number; device: string }> {
  const m = await loadModel(); const t0 = performance.now();
  const img = typeof src === 'string' ? await m.RawImage.fromURL(src) : await m.RawImage.fromBlob(src);
  const { image_embeds } = await m.vis(await m.proc(img));
  return { ranked: rank(image_embeds.data as Float32Array, m.labels), ms: Math.round(performance.now() - t0), device: m.device };
}
