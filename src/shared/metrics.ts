import { ITEM, isContaminant, route, co2eKg, type Stream } from './catalog.js';

export interface AuditIn { binId: string; items: Record<string, number>; createdAt: string | Date; }
export interface ScanIn { binId: string | null; itemKey: string; stream: string; binStream: string | null; caught: boolean; corrected: boolean; confidence: number; createdAt: string | Date; }
export interface InterventionIn { id?: number; binId: string | null; kind: string; note: string; targets: string[]; createdAt: string | Date; }
export interface BinIn { id: string; label: string; stream: string; slug: string; }

/** Score a single bin audit: what fraction of items (and of weight) do not belong in this bin under this rule pack. */
export function scoreAudit(pack: string, binStream: Stream, items: Record<string, number>) {
  let total = 0, bad = 0, kg = 0, badKg = 0; const contaminants: Record<string, number> = {};
  for (const [k, n] of Object.entries(items)) {
    if (!ITEM[k] || !(n > 0)) continue; const m = (ITEM[k].mass * n) / 1000; total += n; kg += m;
    if (isContaminant(pack, k, binStream)) { bad += n; badKg += m; contaminants[k] = n; }
  }
  return { total, contaminants: bad, kg: +kg.toFixed(3), contaminantKg: +badKg.toFixed(3), rate: total ? bad / total : 0, rateKg: kg ? badKg / kg : 0, top: contaminants };
}

const weekKey = (d: Date) => { const x = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate())); x.setUTCDate(x.getUTCDate() - ((x.getUTCDay() + 6) % 7)); return x.toISOString().slice(0, 10); };

export function dashboard(pack: string, feePerTon: number, bins: BinIn[], audits: AuditIn[], scans: ScanIn[], interventions: InterventionIn[]) {
  const binById = Object.fromEntries(bins.map(b => [b.id, b]));
  const scored = audits.filter(a => binById[a.binId]).map(a => ({ ...a, at: new Date(a.createdAt), ...scoreAudit(pack, binById[a.binId].stream as Stream, a.items) })).sort((a, b) => +a.at - +b.at);
  const firstInt = interventions.map(i => new Date(i.createdAt)).sort((a, b) => +a - +b)[0];
  const pool = (xs: typeof scored) => { const t = xs.reduce((s, x) => s + x.total, 0), c = xs.reduce((s, x) => s + x.contaminants, 0); return { audits: xs.length, items: t, rate: t ? c / t : null }; };
  const before = firstInt ? pool(scored.filter(a => a.at < firstInt)) : pool(scored);
  const after = firstInt ? pool(scored.filter(a => a.at >= firstInt)) : { audits: 0, items: 0, rate: null };
  const weeks: Record<string, { items: number; bad: number }> = {};
  for (const a of scored) { const w = weekKey(a.at); weeks[w] ||= { items: 0, bad: 0 }; weeks[w].items += a.total; weeks[w].bad += a.contaminants; }
  const series = Object.entries(weeks).sort().map(([week, v]) => ({ week, rate: v.items ? v.bad / v.items : 0, items: v.items }));
  const perBin = bins.map(b => {
    const xs = scored.filter(a => a.binId === b.id); const top: Record<string, number> = {};
    for (const a of xs) for (const [k, n] of Object.entries(a.top)) top[k] = (top[k] || 0) + n;
    const last = xs.slice(-3); const recent = pool(last);
    const sc = scans.filter(s => s.binId === b.id);
    return { ...b, audits: xs.length, recentRate: recent.rate, topContaminants: Object.entries(top).sort((x, y) => y[1] - x[1]).slice(0, 5).map(([key, n]) => ({ key, name: ITEM[key]?.name || key, n, goesTo: route(pack, key).stream })), scans: sc.length, caught: sc.filter(s => s.caught).length };
  });
  const caught = scans.filter(s => s.caught);
  const divertedKg = caught.filter(s => s.stream !== 'landfill').reduce((t, s) => t + (ITEM[s.itemKey]?.mass || 0) / 1000, 0);
  const co2 = caught.filter(s => s.stream !== 'landfill').reduce((t, s) => t + co2eKg(s.itemKey, ITEM[s.itemKey]?.mass || 0), 0);
  const keptOutKg = caught.filter(s => s.binStream && s.binStream !== 'landfill').reduce((t, s) => t + (ITEM[s.itemKey]?.mass || 0) / 1000, 0);
  const hazards = caught.filter(s => ['battery', 'ewaste'].includes(s.itemKey)).length;
  const avgKg = scored.length ? scored.reduce((t, a) => t + a.kg, 0) / scored.length : 0;
  // Projection: treat each audit as one day's fill of one bin, then scale the before/after drop in contamination to a year for every bin at the site.
  const projKgYear = before.rate != null && after.rate != null ? Math.max(0, before.rate - after.rate) * avgKg * bins.length * 365 : 0;
  const reduction = before.rate != null && after.rate != null && before.rate > 0 ? (before.rate - after.rate) / before.rate : null;
  return {
    kpi: { scans: scans.length, caught: caught.length, catchRate: scans.length ? caught.length / scans.length : 0, confirmRate: scans.length ? scans.filter(s => s.corrected).length / scans.length : 0,
      divertedKg: +divertedKg.toFixed(2), co2eKg: +co2.toFixed(2), keptOutKg: +keptOutKg.toFixed(2), feeSaved: +(keptOutKg / 907.185 * feePerTon).toFixed(2), hazards, projKgYear: Math.round(projKgYear), projFeeYear: Math.round(projKgYear / 907.185 * feePerTon), audits: scored.length, auditedItems: scored.reduce((s, x) => s + x.total, 0) },
    before, after, reduction, series, perBin, interventions: interventions.map(i => ({ ...i, week: weekKey(new Date(i.createdAt)) })),
  };
}
export type Dash = ReturnType<typeof dashboard>;
