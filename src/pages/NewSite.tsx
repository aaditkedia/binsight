import { useState } from 'react';
import { Nav, go, Link } from '../Router';
import { rpc, rememberSite, savedSites } from '../api';
import { PACK, PACKS, type Stream } from '../shared/catalog';

export function NewSite() {
  const [name, setName] = useState(''); const [org, setOrg] = useState(''); const [pack, setPack] = useState('us'); const [fee, setFee] = useState(75);
  const [bins, setBins] = useState<{ label: string; stream: Stream }[]>(PACK.us.bins.filter(b => b.id !== 'dropoff').map(b => ({ label: `Lobby · ${b.name}`, stream: b.id })));
  const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const mine = savedSites();
  function changePack(p: string) { setPack(p); setBins(PACK[p].bins.filter(b => b.id !== 'dropoff').map(b => ({ label: `Lobby · ${b.name}`, stream: b.id }))); }
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setErr('');
    try { const r = await rpc<{ slug: string; adminKey: string }>('createSite', { name, org, pack, bins, feePerTon: fee }); rememberSite({ slug: r.slug, k: r.adminKey, name }); go(`/s/${r.slug}?k=${r.adminKey}&tab=bins&new=1`); }
    catch (e: any) { setErr(e.message); } finally { setBusy(false); }
  }
  return <><Nav dark /><main className="page narrow">
    <h1 className="display small">Set up a building</h1>
    <p className="muted">Name the place, choose the local rules, and list the bins people actually use. You’ll get printable QR stickers and a private dashboard link. No account needed.</p>
    {mine.length > 0 && <div className="card"><b>Your sites on this device</b><ul>{mine.map(s => <li key={s.slug}><Link to={`/s/${s.slug}?k=${s.k}`}>{s.name}</Link></li>)}</ul></div>}
    <form className="card" onSubmit={submit}>
      <div className="row2"><div><label htmlFor="n">Site name</label><input id="n" required value={name} onChange={e => setName(e.target.value)} placeholder="Hillenbrand Hall" /></div>
        <div><label htmlFor="o">Organization (optional)</label><input id="o" value={org} onChange={e => setOrg(e.target.value)} placeholder="Purdue Housing" /></div></div>
      <div className="row2"><div><label htmlFor="p">Local rule pack</label><select id="p" value={pack} onChange={e => changePack(e.target.value)}>{PACKS.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select><small className="muted">{PACK[pack].source}</small></div>
        <div><label htmlFor="f">Hauler contamination fee ($ per ton)</label><input id="f" type="number" min={0} max={500} value={fee} onChange={e => setFee(+e.target.value)} /><small className="muted">Used to estimate fees avoided. $75 is a typical US surcharge.</small></div></div>
      <fieldset className="bins"><legend>Bins</legend>
        {bins.map((b, i) => <div className="binrow" key={i}>
          <input aria-label={`Bin ${i + 1} label`} value={b.label} onChange={e => setBins(bins.map((x, j) => j === i ? { ...x, label: e.target.value } : x))} />
          <select aria-label={`Bin ${i + 1} stream`} value={b.stream} onChange={e => setBins(bins.map((x, j) => j === i ? { ...x, stream: e.target.value as Stream } : x))}>{PACK[pack].bins.map(pb => <option key={pb.id} value={pb.id}>{pb.name}</option>)}</select>
          <button type="button" className="ghost small" onClick={() => setBins(bins.filter((_, j) => j !== i))} aria-label={`Remove bin ${i + 1}`}>✕</button></div>)}
        <button type="button" className="ghost small" onClick={() => setBins([...bins, { label: 'New bin', stream: PACK[pack].bins[0].id }])}>+ Add bin</button>
      </fieldset>
      {err && <p className="err" role="alert">{err}</p>}
      <button disabled={busy || !name || !bins.length}>{busy ? 'Creating…' : 'Create site & QR codes'}</button>
    </form>
  </main></>;
}
