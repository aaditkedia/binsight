// Evaluate BinSight's zero-shot pipeline on TrashNet (Yang & Thung, 2,527 photos, 6 material classes). No training on TrashNet.
import { AutoProcessor, CLIPVisionModelWithProjection, RawImage } from '@huggingface/transformers';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
const { ITEM, route } = await import(pathToFileURL('./scripts/.catalog.mjs').href);
const { rank } = await import(pathToFileURL('./scripts/.zeroshot.mjs').href);
const DIR = process.argv[2] || '../data/dataset-resized', PER = +(process.argv[3] || 1e9);
const M = 'Xenova/mobileclip_s0';
const proc = await AutoProcessor.from_pretrained(M);
const vis = await CLIPVisionModelWithProjection.from_pretrained(M, { dtype: 'fp16' });
const labels = JSON.parse(readFileSync('public/label-embeds.json', 'utf8')).items;
const classes = ['cardboard', 'glass', 'metal', 'paper', 'plastic', 'trash'];
const cm = Object.fromEntries(classes.map(c => [c, Object.fromEntries(classes.map(d => [d, 0]))]));
let n = 0, ok = 0, ok2 = 0, ok3 = 0, t0 = Date.now();
for (const c of classes) {
  const files = readdirSync(`${DIR}/${c}`).filter(f => f.endsWith('.jpg')).sort().slice(0, PER);
  for (const f of files) {
    const img = await RawImage.read(`${DIR}/${c}/${f}`);
    const { image_embeds } = await vis(await proc(img));
    const r = rank(image_embeds.data, labels);
    const pred = ITEM[r[0].key].tn; cm[c][pred]++; n++; if (pred === c) ok++;
    const agg = {}; for (const x of r) agg[ITEM[x.key].tn] = (agg[ITEM[x.key].tn] || 0) + x.p; if (route('us', r[0].key).stream === (c === 'trash' ? 'landfill' : 'recycle')) ok3++;
    if (Object.entries(agg).sort((a, b) => b[1] - a[1])[0][0] === c) ok2++;
  }
  console.log(c, 'done', cm[c][c], '/', files.length);
}
const ms = (Date.now() - t0) / n;
const per = Object.fromEntries(classes.map(c => [c, +(cm[c][c] / Object.values(cm[c]).reduce((a, b) => a + b, 0)).toFixed(3)]));
const res = { dataset: 'TrashNet (dataset-resized)', images: n, accuracy: +(ok / n).toFixed(4), accuracyMaterialVote: +(ok2 / n).toFixed(4), recyclableVsTrashAccuracy: +(ok3 / n).toFixed(4), perClass: per, confusion: cm, msPerImageNodeCPU: +ms.toFixed(1), model: M + ' (fp16 vision, 22.9 MB)', note: 'Zero-shot: no TrashNet images used for training or prompt tuning.' };
writeFileSync('public/eval-trashnet.json', JSON.stringify(res, null, 1));
console.log(JSON.stringify(res, null, 1));
