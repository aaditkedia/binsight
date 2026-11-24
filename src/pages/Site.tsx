import { useCallback, useEffect, useState } from 'react';
import { Nav, Link, go } from '../Router';
import { rpc, pct, num, rememberSite } from '../api';
import { ITEMS, ITEM, PACK, route, type Stream } from '../shared/catalog';
import { scoreAudit, type Dash } from '../shared/metrics';
import QRCode from 'qrcode';
const qrData = (url: string) => QRCode.toDataURL(url, { margin: 1, width: 360 });
import { classify, loadModel } from '../vision';

type Bin = { id: string; slug: string; label: string; stream: Stream };
type Data = { site: { slug: string; name: string; org: string; pack: string; isDemo: boolean; feePerTon: number }; bins: Bin[]; dash: Dash;
  recentScans: { itemKey: string; stream: string; binStream: string; caught: boolean; at: string }[]; recentAudits: { binId: string; total: number; contaminants: number; at: string; auditor: string }[] };
const fmtDate = (s: string) => new Date(s).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

export function Site({ slug, k, tab }: { slug: string; k: string; tab: string }) {
  const [d, setD] = useState<Data | null>(null); const [err, setErr] = useState(''); const [toast, setToast] = useState('');
  const load = useCallback(() => rpc<Data>('dash', { slug, k }).then(x => { setD(x); if (!x.site.isDemo) rememberSite({ slug, k, name: x.site.name }); }).catch(e => setErr(e.message)), [slug, k]);
  useEffect(() => { load(); }, [load]);
  const flash = (m: string) => { setToast(m); setTimeout(() => setToast(''), 3500); };
  const setTab = (t: string) => go(`/s/${slug}?k=${k}&tab=${t}`);
  if (err) return <><Nav dark /><main className="page narrow"><p className="err">{err}</p><Link to="/">Home</Link></main></>;
  if (!d) return <><Nav dark /><main className="page"><p className="muted">Loading dashboard…</p></main></>;
  const P = PACK[d.site.pack];
  return <><Nav dark /><main className="page">
    <div className="sitehead"><div><p className="eyebrow dark">{d.site.org || 'SITE'} · {P.name}</p><h1 className="display small">{d.site.name}</h1></div>
      {d.site.isDemo && <span className="demo-badge" title="Audits and scans on this site are simulated so judges can explore a full history. Scans you make here are real and added live.">Demo site · simulated history + your live scans</span>}</div>
    {new URLSearchParams(location.search).get('new') && <div className="card banner"><b>Your site is live.</b> Bookmark this private admin link. Anyone with it can audit and see the dashboard: <code className="break">{location.origin}/s/{slug}?k={k}</code></div>}
    <div className="tabs" role="tablist">{[['impact', 'Impact'], ['audit', 'Audit a bin'], ['bins', 'Bins, QR & signs']].map(([id, n]) => <button key={id} role="tab" aria-selected={tab === id} className={tab === id ? 'on' : ''} onClick={() => setTab(id)}>{n}</button>)}</div>
    {tab === 'impact' && <Impact d={d} />}
    {tab === 'audit' && <Audit d={d} k={k} onSaved={(m) => { flash(m); load(); }} />}
    {tab === 'bins' && <Bins d={d} k={k} onLogged={(m) => { flash(m); load(); }} />}
    {toast && <div className="toast" role="status">{toast}</div>}
  </main></>;
}

function Impact({ d }: { d: Data }) {
  const x = d.dash, K = x.kpi;
  return <>
    <section className="kpis">
      <div className="hero-kpi"><span>Contamination rate</span><b>{pct(x.before.rate)} <em>→</em> {pct(x.after.rate)}</b><small>{x.reduction != null ? `${Math.round(x.reduction * 100)}% lower after the first smart sign · ${x.before.audits} audits before, ${x.after.audits} after` : `${x.before.audits} audits · post a smart sign to start a before/after test`}</small></div>
      <div><b>{num(K.caught, 0)}</b><span>wrong-bin items caught at the bin</span><small>{pct(K.catchRate)} of {num(K.scans, 0)} scans</small></div>
      <div><b>{num(K.keptOutKg)} kg</b><span>kept out of recycling & compost</span><small>{K.projKgYear ? <>projected {num(K.projKgYear, 0)} kg/yr fewer contaminants at this site</> : 'from scans at this site'}</small></div>
      <div><b>{num(K.co2eKg)} kg</b><span>CO₂e avoided</span><small>{num(K.divertedKg)} kg sent to the right stream · EPA WARM</small></div>
      <div><b>{K.hazards}</b><span>batteries & e-waste stopped</span><small>fire risks kept out of trucks</small></div>
    </section>
    <section className="card"><h2>Weekly contamination rate</h2><p className="small muted">Share of audited items that didn’t belong in the bin they were in. Gold lines mark interventions.</p><Chart series={x.series} marks={x.interventions} /></section>
    <section className="grid2">
      <div className="card"><h2>Bins</h2><table className="tbl"><thead><tr><th>Bin</th><th>Recent rate</th><th>Top contaminants</th><th>Caught</th></tr></thead><tbody>
        {x.perBin.map(b => <tr key={b.id}><td><span className="dot" style={{ background: PACK[d.site.pack].bins.find(pb => pb.id === b.stream)?.color }} />{b.label}</td><td><b>{pct(b.recentRate)}</b></td>
          <td className="small">{b.topContaminants.slice(0, 3).map(t => `${t.name} (${t.n})`).join(', ') || '—'}</td><td>{b.caught}/{b.scans}</td></tr>)}</tbody></table></div>
      <div className="card"><h2>Live feed</h2><ul className="feed">{d.recentScans.map((s, i) => <li key={i} className={s.caught ? 'caught' : ''}><b>{ITEM[s.itemKey]?.name}</b> {s.caught ? <>stopped from <i>{PACK[d.site.pack].bins.find(b => b.id === s.binStream)?.name}</i>, sent to {PACK[d.site.pack].bins.find(b => b.id === s.stream)?.name}</> : <>in the right bin</>}<time>{new Date(s.at).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}</time></li>)}</ul></div>
    </section>
    <section className="card method"><h2>How this is measured</h2><p>The <b>contamination rate</b> is pooled across bin audits: items that don’t belong under the {PACK[d.site.pack].name} rules, divided by all items counted. <b>Before</b> covers audits before the first logged intervention, and <b>after</b> covers audits since. <b>Caught</b> means a scan at a bin’s QR code where the item belonged in a different stream. Weights use typical item masses, and CO₂e uses rounded EPA WARM landfill-versus-recycling/compost factors. The yearly projection treats each audit as one day’s fill of one bin and scales the before/after drop across every bin for a year (about ${num(d.dash.kpi.projFeeYear, 0)} in contamination fees at ${d.site.feePerTon}/ton). These are estimates meant to show the trend, not a certified audit.</p></section>
  </>;
}

function Chart({ series, marks }: { series: Dash['series']; marks: Dash['interventions'] }) {
  if (!series.length) return <p className="muted">No audits yet. Run one in the Audit tab.</p>;
  const W = 900, H = 240, L = 40, B = 28, max = Math.max(0.4, ...series.map(s => s.rate)) * 1.1;
  const xs = (i: number) => L + (series.length === 1 ? (W - L) / 2 : (i * (W - L - 20)) / (series.length - 1)); const ys = (r: number) => H - B - (r / max) * (H - B - 10);
  const pts = series.map((s, i) => `${xs(i)},${ys(s.rate)}`).join(' ');
  const mk = [...new Set(marks.map(m => m.week))].map(w => { const i = series.findIndex(s => s.week >= w); return i < 0 ? null : { i, w }; }).filter(Boolean) as { i: number; w: string }[];
  return <svg viewBox={`0 0 ${W} ${H}`} className="chart" role="img" aria-label={`Contamination by week: ${series.map(s => `${s.week} ${Math.round(s.rate * 100)}%`).join(', ')}`}>
    {[0, 0.1, 0.2, 0.3, 0.4].filter(g => g <= max).map(g => <g key={g}><line x1={L} x2={W} y1={ys(g)} y2={ys(g)} className="grid" /><text x={L - 6} y={ys(g) + 4} textAnchor="end">{g * 100}%</text></g>)}
    {mk.map(m => <g key={m.w}><line x1={xs(m.i) - (series.length > 1 ? (xs(1) - xs(0)) / 2 : 0)} x2={xs(m.i) - (series.length > 1 ? (xs(1) - xs(0)) / 2 : 0)} y1={8} y2={H - B} className="mark" /><text x={xs(m.i) - (series.length > 1 ? (xs(1) - xs(0)) / 2 : 0) + 6} y={20} className="marktext">Smart sign posted</text></g>)}
    <polyline points={pts} className="line" />
    {series.map((s, i) => <g key={s.week}><circle cx={xs(i)} cy={ys(s.rate)} r={4.5} className="pt" /><text x={xs(i)} y={ys(s.rate) - 10} textAnchor="middle" className="val">{Math.round(s.rate * 100)}%</text><text x={xs(i)} y={H - 8} textAnchor="middle">{fmtDate(s.week + 'T12:00:00Z')}</text></g>)}
  </svg>;
}

function Audit({ d, k, onSaved }: { d: Data; k: string; onSaved: (m: string) => void }) {
  const [binId, setBin] = useState(d.bins[0]?.id || ''); const [items, setItems] = useState<Record<string, number>>({}); const [who, setWho] = useState(''); const [busy, setBusy] = useState(false); const [cam, setCam] = useState('');
  const bin = d.bins.find(b => b.id === binId)!; const sc = scoreAudit(d.site.pack, bin.stream, items);
  const add = (key: string, n: number) => setItems(s => ({ ...s, [key]: Math.max(0, (s[key] || 0) + n) }));
  const belongs = ITEMS.filter(i => route(d.site.pack, i.key).stream === bin.stream), wrong = ITEMS.filter(i => route(d.site.pack, i.key).stream !== bin.stream);
  async function photo(f: File) { setCam('Identifying…'); try { await loadModel(); const r = await classify(f); add(r.ranked[0].key, 1); setCam(`Added: ${ITEM[r.ranked[0].key].name} (${Math.round(r.ranked[0].p * 100)}%)`); } catch (e: any) { setCam('Model error: ' + e.message); } }
  async function save() { setBusy(true); try { const r = await rpc<{ rate: number; total: number }>('audit', { slug: d.site.slug, k, binId, items, auditor: who }); setItems({}); onSaved(`Audit saved: ${r.total} items, ${pct(r.rate)} contamination.`); } catch (e: any) { onSaved(e.message); } finally { setBusy(false); } }
  const Tile = ({ i, bad }: { i: typeof ITEMS[number]; bad?: boolean }) => <div className={'tile' + (bad ? ' bad' : '') + (items[i.key] ? ' on' : '')}><span>{i.name}</span><div><button className="ghost small" aria-label={`Remove one ${i.name}`} onClick={() => add(i.key, -1)}>−</button><b>{items[i.key] || 0}</b><button className="small" aria-label={`Add one ${i.name}`} onClick={() => add(i.key, 1)}>+</button></div></div>;
  return <div className="grid2 wide">
    <div>
      <div className="card"><div className="row2"><div><label htmlFor="b">Bin being audited</label><select id="b" value={binId} onChange={e => { setBin(e.target.value); setItems({}); }}>{d.bins.map(b => <option key={b.id} value={b.id}>{b.label}</option>)}</select></div>
        <div><label htmlFor="w">Auditor</label><input id="w" value={who} onChange={e => setWho(e.target.value)} placeholder="Green team" /></div></div>
        <p className="small muted">Tip out the bin and tap + for each item, or photograph items one by one.</p>
        <label className="btn ghost small filebtn">📷 Identify an item by photo<input type="file" accept="image/*" capture="environment" className="sr" onChange={e => { const f = e.target.files?.[0]; if (f) photo(f); e.target.value = ''; }} /></label> <span className="small">{cam}</span></div>
      <h3 className="sub">Contaminants (don’t belong in {PACK[d.site.pack].bins.find(b => b.id === bin.stream)?.name})</h3><div className="tiles">{wrong.map(i => <Tile key={i.key} i={i} bad />)}</div>
      <h3 className="sub">Belongs here</h3><div className="tiles">{belongs.map(i => <Tile key={i.key} i={i} />)}</div>
    </div>
    <aside className="card sticky"><h2>This audit</h2>
      <div className="bigrate" style={{ color: sc.rate > 0.2 ? 'var(--red)' : sc.rate > 0.1 ? 'var(--warn)' : 'var(--ok)' }}>{pct(sc.rate)}</div><p className="center small muted">contamination by count · {pct(sc.rateKg)} by weight</p>
      <p>{sc.total} items · {num(sc.kg, 2)} kg · {sc.contaminants} contaminants</p>
      <ul className="small">{Object.entries(sc.top).sort((a, b) => b[1] - a[1]).map(([key, n]) => <li key={key}>{ITEM[key].name} × {n} → {route(d.site.pack, key).bin.name}</li>)}</ul>
      <button disabled={busy || !sc.total} onClick={save}>{busy ? 'Saving…' : 'Save audit'}</button></aside>
  </div>;
}

function Bins({ d, k, onLogged }: { d: Data; k: string; onLogged: (m: string) => void }) {
  const [qr, setQr] = useState<Record<string, string>>({});
  useEffect(() => { Promise.all(d.bins.map(async b => [b.id, await qrData(`${location.origin}/b/${b.slug}`)] as const)).then(e => setQr(Object.fromEntries(e))); }, [d.bins]);
  async function sign(b: Bin) {
    const pb = d.dash.perBin.find(x => x.id === b.id); let targets = (pb?.topContaminants || []).map(t => t.key);
    if (!targets.length) targets = ITEMS.filter(i => route(d.site.pack, i.key).stream !== b.stream).slice(0, 3).map(i => i.key);
    const { makeSign } = await import('../sign'); const doc = await makeSign({ pack: d.site.pack, stream: b.stream, label: b.label, site: d.site.name, url: `${location.origin}/b/${b.slug}`, targets });
    doc.save(`binsight-sign-${b.slug}.pdf`); return targets;
  }
  async function posted(b: Bin) { const pb = d.dash.perBin.find(x => x.id === b.id); try { await rpc('intervene', { slug: d.site.slug, k, binId: b.id, kind: 'sign', note: `Smart sign posted at ${b.label}`, targets: (pb?.topContaminants || []).slice(0, 3).map(t => t.key) }); onLogged('Logged. New audits will be compared with this bin’s baseline.'); } catch (e: any) { onLogged(e.message); } }
  return <div className="bincards">{d.bins.map(b => { const pb = d.dash.perBin.find(x => x.id === b.id); const col = PACK[d.site.pack].bins.find(x => x.id === b.stream)?.color; return <article className="card bincard" key={b.id} style={{ borderTopColor: col }}>
    <h2>{b.label}</h2><p className="small muted">{PACK[d.site.pack].bins.find(x => x.id === b.stream)?.name} · recent contamination {pct(pb?.recentRate)}</p>
    {qr[b.id] && <img className="qr" src={qr[b.id]} alt={`QR code for ${b.label}`} />}
    <p className="small"><a href={`/b/${b.slug}`} target="_blank" rel="noreferrer">/b/{b.slug}</a></p>
    <p className="small"><b>Sign will target:</b> {(pb?.topContaminants || []).slice(0, 3).map(t => t.name).join(', ') || 'common mistakes (no audits yet)'}</p>
    <button className="small" onClick={() => sign(b)}>Download smart sign (PDF)</button> <button className="ghost small" onClick={() => posted(b)}>I posted it</button>
  </article>; })}</div>;
}
