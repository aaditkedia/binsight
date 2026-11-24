import { describe, it, expect } from 'vitest';
import { ITEMS, PACKS, route, isContaminant, co2eKg } from '../src/shared/catalog';
import { scoreAudit, dashboard } from '../src/shared/metrics';
import { rank, needsConfirm } from '../src/shared/zeroshot';
import emb from '../public/label-embeds.json';

describe('catalog & rule packs', () => {
  it('every pack routes every item to one of its own bins', () => { for (const p of PACKS) for (const i of ITEMS) expect(p.bins.map(b => b.id)).toContain(route(p.id, i.key).stream); });
  it('local rules differ where they really do', () => {
    expect(route('us', 'coffee_cup').stream).toBe('landfill'); expect(route('sf', 'coffee_cup').stream).toBe('compost');
    expect(route('nyc', 'cardboard').stream).toBe('paper'); expect(route('us-nocompost', 'food').stream).toBe('landfill');
    expect(route('us', 'battery').stream).toBe('dropoff');
  });
  it('every item has a precomputed text embedding', () => { for (const i of ITEMS) expect((emb as any).items[i.key]?.length).toBe((emb as any).dim); });
  it('CO2e is positive for recyclables and zero for unknown', () => { expect(co2eKg('alu_can', 15)).toBeGreaterThan(0); expect(co2eKg('nope', 15)).toBe(0); });
});

describe('audit scoring', () => {
  it('scores contamination by count and weight', () => {
    const s = scoreAudit('us', 'recycle', { pet_bottle: 6, alu_can: 2, coffee_cup: 2 });
    expect(s.total).toBe(10); expect(s.contaminants).toBe(2); expect(s.rate).toBeCloseTo(0.2); expect(isContaminant('us', 'coffee_cup', 'recycle')).toBe(true);
  });
  it('ignores unknown items and non-positive counts', () => { expect(scoreAudit('us', 'recycle', { bogus: 5, pet_bottle: 0 } as any).total).toBe(0); });
});

describe('dashboard before/after', () => {
  const bins = [{ id: 'b1', label: 'R', stream: 'recycle', slug: 'r' }];
  const a = (d: string, bad: number) => ({ binId: 'b1', items: { pet_bottle: 10 - bad, coffee_cup: bad }, createdAt: d });
  it('splits audits at the first intervention and computes the reduction', () => {
    const x = dashboard('us', 75, bins, [a('2026-10-01', 3), a('2026-10-05', 3), a('2026-10-20', 1), a('2026-10-25', 1)], [
      { binId: 'b1', itemKey: 'coffee_cup', stream: 'landfill', binStream: 'recycle', caught: true, corrected: false, confidence: 0.9, createdAt: '2026-10-21' }],
      [{ binId: 'b1', kind: 'sign', note: '', targets: [], createdAt: '2026-10-10' }]);
    expect(x.before.rate).toBeCloseTo(0.3); expect(x.after.rate).toBeCloseTo(0.1); expect(x.reduction).toBeCloseTo(2 / 3);
    expect(x.kpi.caught).toBe(1); expect(x.kpi.keptOutKg).toBeCloseTo(0.012); expect(x.perBin[0].topContaminants[0].key).toBe('coffee_cup');
  });
});

describe('zero-shot ranking', () => {
  it('softmax sums to 1 and picks the most similar label', () => {
    const r = rank([1, 0, 0], { a: [1, 0, 0], b: [0, 1, 0], c: [0, 0, 1] });
    expect(r[0].key).toBe('a'); expect(r.reduce((s, x) => s + x.p, 0)).toBeCloseTo(1); expect(needsConfirm(r)).toBe(false);
    expect(needsConfirm(rank([1, 1, 0], { a: [1, 0, 0], b: [0, 1, 0] }))).toBe(true);
  });
});
