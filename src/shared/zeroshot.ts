export interface Ranked { key: string; p: number; }
/** Cosine similarity between an L2-normalised image embedding and each item's prompt-ensembled text embedding, softmax with CLIP's logit scale. */
export function rank(img: ArrayLike<number>, labels: Record<string, number[]>, scale = 100): Ranked[] {
  let n = 0; for (let i = 0; i < img.length; i++) n += img[i] * img[i]; n = Math.sqrt(n) || 1;
  const s = Object.entries(labels).map(([key, v]) => { let d = 0; for (let i = 0; i < v.length; i++) d += v[i] * img[i]; return { key, z: (d / n) * scale }; });
  const m = Math.max(...s.map(x => x.z)); const e = s.map(x => ({ key: x.key, p: Math.exp(x.z - m) })); const t = e.reduce((a, x) => a + x.p, 0);
  return e.map(x => ({ key: x.key, p: x.p / t })).sort((a, b) => b.p - a.p);
}
/** Ask the user to confirm when the model is unsure: low top probability or a close runner-up. */
export const needsConfirm = (r: Ranked[]) => r[0].p < 0.45 || r[0].p - (r[1]?.p ?? 0) < 0.15;
