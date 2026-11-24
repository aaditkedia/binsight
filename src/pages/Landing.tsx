import { Link, Nav } from '../Router';
const RIBBON = ['On-device AI', 'Right bin in one photo', 'QR on every bin', 'Local rule packs', 'Bin audits', 'Targeted smart signs', 'Before / after proof', 'CO₂e & fees avoided', 'Battery fire alerts'];
export function Landing() {
  return <>
    <header className="hero">
      <Nav />
      <div className="hero-inner">
        <p className="eyebrow">BINSIGHT · RETHINKING WASTE</p>
        <h1 className="display">Stop contamination<br /><em>at the bin.</em></h1>
        <div className="rule" />
        <p className="lede">About one in four items tossed in a US recycling bin doesn’t belong there, and one wrong item can send a whole load to landfill. BinSight puts a QR sticker on every bin. One phone photo tells people where the item goes. Every scan and audit then shows the building which mistakes to fix and whether the fix worked.</p>
        <div className="cta"><Link to="/scan" className="btn light">Scan an item</Link><Link to="/s/demo-wiley?k=demo" className="btn outline">Open the live dashboard</Link></div>
        <p className="tiny">No app · No account to scan · Photos never leave the phone</p>
      </div>
      <div className="ribbon" aria-hidden="true"><div className="track">{[...RIBBON, ...RIBBON, ...RIBBON].map((r, i) => <span key={i}>{r}<b>✦</b></span>)}</div></div>
    </header>
    <main className="land">
      <section className="figs">
        {[['~25%', 'of what goes into US recycling bins is contamination (Waste Management)'], ['24%', 'of the waste US landfills receive is food (EPA)'], ['245', 'fires at 64 US waste facilities were traced to lithium batteries, 2013–2020 (EPA)'], ['0', 'new hardware. A printed QR sticker and the phone people already carry']]
          .map(([n, t]) => <div key={n}><b>{n}</b><span>{t}</span></div>)}
      </section>
      <section id="how" className="steps">
        {[['01', 'Scan at the bin', 'Each bin gets a QR sticker. Someone holding a coffee cup scans it and snaps a photo. A 23 MB vision model running on their phone names the item and tells them which bin it goes in under local rules, before it goes in the wrong one.'],
          ['02', 'Audit in minutes', 'Facilities staff or a green team tip out a bin and tap-count what they find, or photograph each item. BinSight scores the bin’s contamination rate by count and by estimated weight.'],
          ['03', 'Fix the top mistakes', 'BinSight ranks the top contaminants for each bin and prints a smart sign about exactly those items, with the bin’s own QR code on it. Posting the sign is logged as an intervention.'],
          ['04', 'Prove it worked', 'Audits after the sign are compared with the baseline. The dashboard shows how much the contamination rate dropped, wrong-bin items caught at the bin, kg kept out of recycling, CO₂e avoided using EPA WARM factors, and contamination fees saved.']]
          .map(([n, t, d]) => <article key={n}><span className="num">{n}</span><h2>{t}</h2><p>{d}</p></article>)}
      </section>
      <section className="split">
        <div><img src="/samples/coffee-cup.jpg" alt="A paper coffee cup on a cafeteria tray" /></div>
        <div>
          <p className="eyebrow dark">THE MOST COMMON MISTAKE ON CAMPUS</p>
          <h2 className="display small">The coffee cup</h2>
          <p>It looks like paper, but it has a plastic lining, so most recycling programs can’t take it. San Francisco composts it. BinSight knows the difference because each building picks a rule pack (US single-stream, NYC DSNY or SF Recology), so the answer matches the bins in front of you.</p>
          <Link to="/scan" className="btn">Try it with a photo</Link>
        </div>
      </section>
      <section className="why">
        <h2 className="display small">Why not a smart bin?</h2>
        <p>Robotic sorting bins win hackathons, but each one costs hundreds of dollars, needs power and only fixes one spot. BinSight works on every bin a campus already owns, costs nothing per scan because the model runs on the phone, and gives facilities the before-and-after numbers they need to keep funding the program.</p>
        <div className="cta center"><Link to="/new" className="btn">Set up your building</Link><Link to="/model" className="btn ghost">How accurate is it?</Link></div>
      </section>
    </main>
    <footer className="foot">BinSight · Arbiter Hacks V1 · Theme track: Rethinking Waste · Open source (MIT)</footer>
  </>;
}
