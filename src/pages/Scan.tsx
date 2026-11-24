import { useEffect, useRef, useState } from 'react';
import { Nav, Link } from '../Router';
import { rpc } from '../api';
import { loadModel, classify } from '../vision';
import { ITEMS, ITEM, PACK, PACKS, route, co2eKg, type Stream } from '../shared/catalog';
import { needsConfirm, type Ranked } from '../shared/zeroshot';

const SAMPLES = [['coffee-cup', 'Coffee cup'], ['pizza-box', 'Pizza box'], ['plastic-bag', 'Plastic bag'], ['batteries', 'Batteries'], ['banana-peel', 'Banana peel'], ['tn-bottle', 'Bottle'], ['tn-can', 'Can'], ['tn-cardboard', 'Cardboard']];
type Ctx = { site: { name: string; pack: string; org: string; isDemo: boolean }; bin: { slug: string; label: string; stream: Stream }; siblings: { slug: string; label: string; stream: Stream }[] };
type Res = { img: string; ranked: Ranked[]; ms: number; device: string; chosen: string; confirmed: boolean; source: string };

function search(q: string) {
  const s = q.toLowerCase().trim(); if (s.length < 2) return [];
  return ITEMS.map(i => { const hay = (i.name + ' ' + i.prompts.join(' ')).toLowerCase(); const words = s.split(/\s+/); const hit = words.filter(w => hay.includes(w)).length; return { i, score: hit / words.length + (i.name.toLowerCase().startsWith(s) ? 1 : 0) }; })
    .filter(x => x.score > 0.5).sort((a, b) => b.score - a.score).slice(0, 5).map(x => x.i);
}

export function Scan({ binSlug, pack: packQ }: { binSlug?: string; pack?: string }) {
  const [ctx, setCtx] = useState<Ctx | null>(null); const [err, setErr] = useState('');
  const [pack, setPack] = useState(packQ && PACK[packQ] ? packQ : 'us');
  const [model, setModel] = useState<{ pct: number; ready: boolean; ms?: number; device?: string; err?: string }>({ pct: 0, ready: false });
  const [busy, setBusy] = useState(false); const [res, setRes] = useState<Res | null>(null); const [q, setQ] = useState(''); const [logged, setLogged] = useState('');
  const file = useRef<HTMLInputElement>(null); const out = useRef<HTMLDivElement>(null);
  useEffect(() => { if (res) out.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }); }, [res]);
  useEffect(() => { if (binSlug) rpc<Ctx>('bin', { slug: binSlug }).then(c => { setCtx(c); setPack(c.site.pack); }).catch(e => setErr(e.message)); }, [binSlug]);
  useEffect(() => { loadModel(pct => setModel(m => ({ ...m, pct }))).then(s => setModel({ pct: 100, ready: true, ms: s.loadMs, device: s.device })).catch(e => setModel({ pct: 0, ready: false, err: String(e?.message || e) })); }, []);

  async function log(r: Res, key: string, corrected: boolean) {
    if (!binSlug) return; try { const o = await rpc<{ logged: boolean; caught: boolean }>('scan', { binSlug, itemKey: key, confidence: r.ranked[0].p, corrected, modelTop: r.ranked[0]?.key, source: r.source }); setLogged(o.caught ? 'Logged: a wrong-bin item caught before it went in.' : 'Logged: right bin.'); } catch { /* scanning still works offline */ }
  }
  async function run(src: Blob | string, source: string) {
    setBusy(true); setErr(''); setLogged(''); const img = typeof src === 'string' ? src : URL.createObjectURL(src);
    try { const o = await classify(src); const r: Res = { img, ...o, chosen: o.ranked[0].key, confirmed: !needsConfirm(o.ranked), source }; setRes(r); if (r.confirmed) log(r, r.chosen, false); }
    catch (e: any) { setErr('The on-device model could not run here: ' + (e?.message || e) + '. Type the item instead.'); }
    finally { setBusy(false); }
  }
  function pick(key: string, fromSearch = false) {
    if (fromSearch) { const r: Res = { img: '', ranked: [{ key, p: 1 }], ms: 0, device: 'search', chosen: key, confirmed: true, source: 'search' }; setRes(r); setQ(''); log(r, key, false); return; }
    if (!res) return; const r = { ...res, chosen: key, confirmed: true }; setRes(r); log(r, key, key !== res.ranked[0].key);
  }
  const P = PACK[pack];
  return <div className="scan-page">
    <Nav dark />
    <main className="page narrow">
      {err && !res && <p className="err" role="alert">{err}</p>}
      {ctx ? <div className="binctx" style={{ borderColor: P.bins.find(b => b.id === ctx.bin.stream)?.color }}>
        <span className="chip" style={{ background: P.bins.find(b => b.id === ctx.bin.stream)?.color }}>{P.bins.find(b => b.id === ctx.bin.stream)?.name}</span>
        <div><b>{ctx.bin.label}</b><small>{ctx.site.name} · {P.name}{ctx.site.isDemo ? ' · demo site' : ''}</small></div>
      </div> : <div className="packpick"><label htmlFor="pack">Rules for</label><select id="pack" value={pack} onChange={e => setPack(e.target.value)}>{PACKS.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></div>}
      <h1 className="display small">{ctx ? 'About to toss something here?' : 'Where does this go?'}</h1>
      <p className="muted">Take a photo of the item. The AI runs on this device, and the photo is never uploaded.</p>
      <div className="modelbar" aria-live="polite">{model.err ? <span className="err">Model unavailable ({model.err}). Use search below.</span> : model.ready ? <span>● On-device model ready · MobileCLIP-S0 · {model.device === 'webgpu' ? 'WebGPU' : 'WebAssembly'} · loaded in {((model.ms || 0) / 1000).toFixed(1)} s</span> : <span>Loading on-device model… {model.pct}% <i className="meter"><i style={{ width: model.pct + '%' }} /></i></span>}</div>
      <div className="shoot">
        <button className="big" disabled={busy || !model.ready} onClick={() => file.current?.click()}>{busy ? 'Looking…' : '📷  Take or upload a photo'}</button>
        <input ref={file} type="file" accept="image/*" capture="environment" className="sr" aria-label="Photo of the item" onChange={e => { const f = e.target.files?.[0]; if (f) run(f, 'camera'); e.target.value = ''; }} />
      </div>
      <p className="small muted">No item handy? Try a sample photo:</p>
      <div className="samples">{SAMPLES.map(([f, n]) => <button key={f} className="sample" disabled={busy || !model.ready} onClick={() => run(`/samples/${f}.jpg`, 'sample')} aria-label={`Sample: ${n}`}><img src={`/samples/${f}.jpg`} alt="" /><span>{n}</span></button>)}</div>
      <div className="searchbox"><label htmlFor="q">Or type it</label><input id="q" placeholder="e.g. pizza box, chip bag, battery" value={q} onChange={e => setQ(e.target.value)} />
        {q && <ul className="sugg">{search(q).map(i => <li key={i.key}><button className="ghost small" onClick={() => pick(i.key, true)}>{i.name}</button></li>)}{!search(q).length && <li className="muted small">No match. Try one word.</li>}</ul>}</div>
      <div ref={out}>{res && <Result res={res} pack={pack} ctx={ctx} onPick={pick} logged={logged} />}</div>
      {!binSlug && <p className="small muted center">Running a building? <Link to="/new">Put BinSight QR codes on your bins</Link> to track contamination.</p>}
    </main>
  </div>;
}

function Result({ res, pack, ctx, onPick, logged }: { res: Res; pack: string; ctx: Ctx | null; onPick: (k: string) => void; logged: string }) {
  const it = ITEM[res.chosen]; const r = route(pack, res.chosen); const p = res.ranked.find(x => x.key === res.chosen)?.p ?? 0;
  const wrong = ctx && ctx.bin.stream !== r.stream; const right = ctx && !wrong; const nearby = ctx?.siblings.find(s => s.stream === r.stream);
  const co2 = r.stream !== 'landfill' && r.stream !== 'dropoff' ? co2eKg(res.chosen, it.mass) * 1000 : 0;
  return <section className={'result' + (wrong ? ' wrong' : right ? ' right' : '')} aria-live="polite">
    <div className="rhead">{res.img && <img src={res.img} alt="Your photo" />}<div>
      <p className="eyebrow dark">{res.source === 'search' ? 'YOU TYPED' : `THE MODEL SEES · ${res.ms} ms on device`}</p>
      <h2>{it.name}</h2>
      {res.source !== 'search' && <div className="conf"><i style={{ width: Math.round(p * 100) + '%' }} /><span>{Math.round(p * 100)}% sure</span></div>}
    </div></div>
    {!res.confirmed && <div className="confirm"><b>Not quite sure. Which is it?</b><div>{res.ranked.slice(0, 4).map(x => <button key={x.key} className="ghost small" onClick={() => onPick(x.key)}>{ITEM[x.key].name} · {Math.round(x.p * 100)}%</button>)}</div></div>}
    {res.confirmed && <>
      {wrong && <div className="alert"><b>Not this bin.</b> {nearby ? <>Use <u>{nearby.label}</u> instead.</> : <>It goes in {r.bin.name}.</>}</div>}
      {right && <div className="ok">✓ Right bin. Go ahead.</div>}
      <div className="dest" style={{ background: r.bin.color }}><small>GOES IN</small><b>{r.bin.name}</b></div>
      {r.note ? <p className="tip note">{r.note}</p> : <p className="tip">{it.tip}</p>}
      {res.chosen === 'battery' && <p className="hazard">⚠ Fire risk: crushed lithium batteries ignite in trucks and sorting plants. Never bin them.</p>}
      {co2 > 0 && <p className="small muted">Sorting this right avoids about {co2 < 1 ? co2.toFixed(2) : co2.toFixed(0)} g CO₂e versus landfill (EPA WARM estimate).</p>}
      {res.source !== 'search' && <details className="small"><summary>Not right? Pick the item</summary><div className="chips">{res.ranked.slice(1, 7).map(x => <button key={x.key} className="ghost small" onClick={() => onPick(x.key)}>{ITEM[x.key].name}</button>)}</div></details>}
      {logged && <p className="small logged">{logged}</p>}
    </>}
  </section>;
}
