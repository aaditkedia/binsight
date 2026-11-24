import { useEffect, useState } from 'react';
import { Nav, Link } from '../Router';
import { ITEMS } from '../shared/catalog';
type Ev = { images: number; accuracy: number; accuracyMaterialVote: number; recyclableVsTrashAccuracy?: number; perClass: Record<string, number>; confusion: Record<string, Record<string, number>>; msPerImageNodeCPU: number; model: string };
export function Model() {
  const [e, setE] = useState<Ev | null>(null);
  useEffect(() => { fetch('/eval-trashnet.json').then(r => r.json()).then(setE); }, []);
  const cls = e ? Object.keys(e.perClass) : [];
  return <><Nav dark /><main className="page narrow">
    <p className="eyebrow dark">THE MODEL</p><h1 className="display small">Zero-shot vision that runs on the phone</h1>
    <p>BinSight uses <b>MobileCLIP-S0</b>, Apple’s open image-text model, through Transformers.js. The vision encoder (fp16, about 23 MB) downloads once, then runs in the browser with WebGPU or WebAssembly. Photos are never uploaded, so it works for students, works on spotty dining-hall Wi-Fi, and costs nothing per scan.</p>
    <p>Instead of training a fixed classifier, we describe each of <b>{ITEMS.length} common waste items</b> in plain English (“a greasy pizza box”, “a paper coffee cup with a sleeve”), with three prompt templates per description. The text embeddings are precomputed offline and averaged. At scan time, the phone embeds the photo and picks the closest description. A local rule pack then maps the item to a bin. Adding an item or a city means adding a sentence, not collecting a dataset. When the top two guesses are close, the app asks the person to confirm, and that confirmation is logged as a label for future tuning.</p>
    {e && <section className="card"><h2>Benchmark: TrashNet, all {e.images.toLocaleString()} photos</h2>
      <p className="small muted">TrashNet (Yang & Thung, Stanford) has six material classes. We never trained or tuned on it, so this is a true zero-shot score. Reproduce it with <code>npm run eval</code>.</p>
      <div className="stats3"><div><b>{(e.accuracy * 100).toFixed(1)}%</b><span>6-class material accuracy</span></div>{e.recyclableVsTrashAccuracy != null && <div><b>{(e.recyclableVsTrashAccuracy * 100).toFixed(1)}%</b><span>right bin: recycling vs landfill</span></div>}<div><b>{e.msPerImageNodeCPU} ms</b><span>per photo on a laptop CPU</span></div></div>
      <table className="tbl cm"><thead><tr><th>true ↓ / predicted →</th>{cls.map(c => <th key={c}>{c}</th>)}<th>recall</th></tr></thead>
        <tbody>{cls.map(r => <tr key={r}><th>{r}</th>{cls.map(c => { const n = e.confusion[r][c]; const t = Object.values(e.confusion[r]).reduce((a, b) => a + b, 0); return <td key={c} style={{ background: `rgba(63,125,58,${(n / t).toFixed(2)})`, color: n / t > 0.5 ? '#fff' : undefined }}>{n}</td>; })}<td><b>{(e.perClass[r] * 100).toFixed(0)}%</b></td></tr>)}</tbody></table>
      <p className="small muted">The weakest class is TrashNet’s “trash” (mixed wrappers and packaging), which is also where people are least sure. That’s why BinSight asks people to confirm uncertain items instead of guessing.</p></section>}
    <section className="card"><h2>What it recognizes</h2><p className="small">{ITEMS.map(i => i.name).join(' · ')}</p></section>
    <p><Link to="/scan" className="btn">Try it</Link></p>
  </main></>;
}
