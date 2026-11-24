// Seeds the public demo site with six weeks of SIMULATED audits and scans (clearly labelled as demo data in the UI).
import { eq } from 'drizzle-orm';
import { db, schema } from '../api/_lib/db.js';
import { route, type Stream } from '../src/shared/catalog.js';
import { scoreAudit } from '../src/shared/metrics.js';
const { sites, bins, scans, audits, interventions } = schema;
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const pick = <T,>(xs: [T, number][]) => { const t = xs.reduce((a, x) => a + x[1], 0); let r = rnd() * t; for (const [v, w] of xs) if ((r -= w) <= 0) return v; return xs[0][0]; };
const SITE = { id: 'demo-wiley', slug: 'demo-wiley', name: 'Wiley Dining Court', org: 'Demo campus dining hall (simulated data)', pack: 'us', adminKey: 'demo', isDemo: true, feePerTon: 75 };
const B = [{ id: 'dw-rec1', slug: 'dwrec1', label: 'Tray return · Recycling', stream: 'recycle' }, { id: 'dw-cmp1', slug: 'dwcmp1', label: 'Tray return · Compost', stream: 'compost' },
  { id: 'dw-lf1', slug: 'dwlf1', label: 'Tray return · Landfill', stream: 'landfill' }, { id: 'dw-rec2', slug: 'dwrec2', label: 'Entrance · Recycling', stream: 'recycle' }];
// what people actually throw in each bin type; weight of contaminants shrinks after the targeted sign
const good: Record<string, [string, number][]> = { recycle: [['pet_bottle', 8], ['alu_can', 6], ['cup_plastic', 4], ['paperboard', 3], ['paper', 3], ['carton', 3], ['glass_bottle', 1], ['pp_tub', 2]],
  compost: [['food', 9], ['napkin', 7], ['peel', 4], ['grounds', 3], ['paper_plate', 3], ['bones', 2], ['pizza_box', 1]], landfill: [['chip_bag', 6], ['utensil', 5], ['straw', 3], ['sauce_packet', 4], ['eps', 2], ['coffee_cup', 4], ['glove', 1]] };
const bad: Record<string, [string, number][]> = { recycle: [['coffee_cup', 7], ['film', 5], ['food', 4], ['napkin', 4], ['chip_bag', 3], ['utensil', 2], ['eps', 2], ['pizza_box', 1], ['battery', 0.3]],
  compost: [['utensil', 5], ['cup_plastic', 3], ['sauce_packet', 3], ['film', 2], ['chip_bag', 2], ['straw', 2]], landfill: [['pet_bottle', 4], ['alu_can', 3], ['food', 5], ['napkin', 3], ['paper', 2], ['carton', 2]] };
const START = new Date('2026-10-12T15:00:00Z'), SIGN = new Date('2026-11-02T14:00:00Z'), END = new Date('2026-11-23T20:00:00Z');
await db.delete(sites).where(eq(sites.id, SITE.id));
await db.insert(sites).values(SITE); await db.insert(bins).values(B.map(b => ({ ...b, siteId: SITE.id })));
const A: any[] = [];
for (let d = new Date(START); d < END; d = new Date(+d + 86400e3)) {
  if (![1, 3, 5].includes(d.getUTCDay())) continue; // audits Mon/Wed/Fri
  const after = d >= SIGN; const weeksAfter = after ? (+d - +SIGN) / 6048e5 : 0;
  for (const b of B) {
    const n = 35 + Math.floor(rnd() * 25); const base = b.stream === 'recycle' ? 0.31 : b.stream === 'compost' ? 0.17 : 0.22;
    const pBad = Math.max(0.05, base * (after ? 0.62 - 0.07 * weeksAfter : 1) + (rnd() - 0.5) * 0.06);
    const items: Record<string, number> = {};
    for (let i = 0; i < n; i++) { const k = rnd() < pBad ? pick(bad[b.stream]) : pick(good[b.stream]); items[k] = (items[k] || 0) + 1; }
    const s = scoreAudit('us', b.stream as Stream, items);
    A.push({ siteId: SITE.id, binId: b.id, items, totalItems: s.total, contaminants: s.contaminants, totalKg: s.kg, contaminantKg: s.contaminantKg, auditor: pick([['Facilities · J. Ortiz', 1], ['Green Team · Priya', 1]]), createdAt: new Date(+d + rnd() * 4 * 3600e3) });
  }
}
await db.insert(audits).values(A);
await db.insert(interventions).values([{ siteId: SITE.id, binId: 'dw-rec1', kind: 'sign', note: 'BinSight smart sign: coffee cups, plastic bags, food scraps', targets: ['coffee_cup', 'film', 'food'], createdAt: SIGN },
  { siteId: SITE.id, binId: 'dw-rec2', kind: 'sign', note: 'BinSight smart sign: coffee cups, plastic bags, napkins', targets: ['coffee_cup', 'film', 'napkin'], createdAt: new Date(+SIGN + 3600e3) }]);
const S: any[] = [];
for (let i = 0; i < 240; i++) {
  const b = B[Math.floor(rnd() * B.length)]; const at = new Date(+SIGN + rnd() * (+END - +SIGN));
  const caughtTry = rnd() < 0.38; const k = caughtTry ? pick(bad[b.stream]) : pick(good[b.stream]); const r = route('us', k);
  const conf = 0.35 + rnd() * 0.6;
  S.push({ siteId: SITE.id, binId: b.id, itemKey: k, stream: r.stream, binStream: b.stream, caught: r.stream !== b.stream, confidence: +conf.toFixed(2), corrected: conf < 0.5, modelTop: k, source: 'camera', createdAt: at });
}
await db.insert(scans).values(S);
console.log('seeded', A.length, 'audits', S.length, 'scans');
