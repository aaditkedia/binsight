// Precompute MobileCLIP-S0 text embeddings for every catalog item (prompt ensembling), so the browser only needs the 12 MB vision model.
import { AutoTokenizer, CLIPTextModelWithProjection } from '@huggingface/transformers';
import { writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
const { ITEMS } = await import(pathToFileURL('./scripts/.catalog.mjs').href);
const M = 'Xenova/mobileclip_s0';
const tok = await AutoTokenizer.from_pretrained(M);
const txt = await CLIPTextModelWithProjection.from_pretrained(M, { dtype: 'fp32' });
const T = ['a photo of {}.', 'a photo of {} in a trash can.', 'a close-up photo of {}.'];
const out = {};
for (const it of ITEMS) {
  const texts = it.prompts.flatMap(p => T.map(t => t.replace('{}', p)));
  const inp = tok(texts, { padding: 'max_length', truncation: true });
  const { text_embeds } = await txt(inp);
  const d = text_embeds.dims[1], v = new Float32Array(d);
  for (let r = 0; r < texts.length; r++) { let n = 0; for (let j = 0; j < d; j++) n += text_embeds.data[r * d + j] ** 2; n = Math.sqrt(n); for (let j = 0; j < d; j++) v[j] += text_embeds.data[r * d + j] / n; }
  let n = 0; for (const x of v) n += x * x; n = Math.sqrt(n);
  out[it.key] = Array.from(v, x => +(x / n).toFixed(5));
}
writeFileSync('public/label-embeds.json', JSON.stringify({ model: M, dim: Object.values(out)[0].length, items: out }));
console.log('wrote', Object.keys(out).length, 'items');
