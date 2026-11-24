import type { VercelRequest, VercelResponse } from '@vercel/node';
import { randomBytes, timingSafeEqual } from 'node:crypto';
import { eq, and, gte, desc } from 'drizzle-orm';
import { db, schema } from './_lib/db.js';
import { PACK, ITEM, route, type Stream } from '../src/shared/catalog.js';
import { scoreAudit, dashboard } from '../src/shared/metrics.js';

const { sites, bins, scans, audits, interventions } = schema;
class HttpErr extends Error { constructor(public code: number, msg: string) { super(msg); } }
const fail = (code: number, msg: string): never => { throw new HttpErr(code, msg); };
const id = (n = 9) => randomBytes(n).toString('base64url');
const clean = (s: unknown, max = 120) => String(s ?? '').replace(/[\u0000-\u001f]/g, ' ').slice(0, max).trim();
const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'site';
const eqKey = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

async function siteBySlug(slug: string) { return (await db.query.sites.findFirst({ where: eq(sites.slug, clean(slug, 60)) })) || fail(404, 'Site not found'); }
async function admin(slug: string, k: string) { const s = await siteBySlug(slug); if (!eqKey(String(k || ''), s.adminKey)) fail(403, 'Admin key required'); return s; }
const pub = (s: typeof sites.$inferSelect) => ({ id: s.id, slug: s.slug, name: s.name, org: s.org, pack: s.pack, isDemo: s.isDemo, feePerTon: s.feePerTon });

const handlers: Record<string, (b: any) => Promise<unknown>> = {
  async createSite(b) {
    const name = clean(b.name, 80) || fail(400, 'Name your site'); const pack = PACK[b.pack] ? b.pack : 'us';
    const list: { label: string; stream: Stream }[] = (Array.isArray(b.bins) ? b.bins : []).slice(0, 24).map((x: any) => ({ label: clean(x.label, 60), stream: x.stream }))
      .filter((x: any) => x.label && PACK[pack].bins.some(pb => pb.id === x.stream));
    if (!list.length) fail(400, 'Add at least one bin');
    const site = { id: id(), slug: `${slugify(name)}-${id(3).toLowerCase().replace(/[^a-z0-9]/g, 'x')}`, name, org: clean(b.org, 80), pack, adminKey: id(18), feePerTon: Math.min(500, Math.max(0, Number(b.feePerTon) || 75)) };
    await db.insert(sites).values(site);
    await db.insert(bins).values(list.map(x => ({ id: id(), siteId: site.id, slug: id(5).toLowerCase().replace(/[^a-z0-9]/g, 'x'), label: x.label, stream: x.stream })));
    return { slug: site.slug, adminKey: site.adminKey };
  },
  async site(b) { const s = await siteBySlug(b.slug); const bs = await db.select().from(bins).where(eq(bins.siteId, s.id)); return { site: pub(s), bins: bs.map(x => ({ id: x.id, slug: x.slug, label: x.label, stream: x.stream })) }; },
  async bin(b) {
    const bn = (await db.query.bins.findFirst({ where: eq(bins.slug, clean(b.slug, 20)) })) || fail(404, 'Bin not found');
    const s = (await db.query.sites.findFirst({ where: eq(sites.id, bn.siteId) }))!;
    const siblings = await db.select().from(bins).where(eq(bins.siteId, s.id));
    return { site: pub(s), bin: { id: bn.id, slug: bn.slug, label: bn.label, stream: bn.stream }, siblings: siblings.map(x => ({ slug: x.slug, label: x.label, stream: x.stream })) };
  },
  async scan(b) {
    const itemKey = ITEM[b.itemKey] ? b.itemKey : fail(400, 'Unknown item');
    const bn = b.binSlug ? await db.query.bins.findFirst({ where: eq(bins.slug, clean(b.binSlug, 20)) }) : null;
    if (!bn) return { logged: false };
    const s = (await db.query.sites.findFirst({ where: eq(sites.id, bn.siteId) }))!;
    const recent = await db.select({ id: scans.id }).from(scans).where(and(eq(scans.binId, bn.id), gte(scans.createdAt, new Date(Date.now() - 1500))));
    if (recent.length > 3) fail(429, 'Slow down');
    const r = route(s.pack, itemKey);
    await db.insert(scans).values({ siteId: s.id, binId: bn.id, itemKey, stream: r.stream, binStream: bn.stream, caught: r.stream !== bn.stream, confidence: Math.max(0, Math.min(1, Number(b.confidence) || 0)), corrected: !!b.corrected, modelTop: ITEM[b.modelTop] ? b.modelTop : null, source: ['camera', 'upload', 'sample', 'search'].includes(b.source) ? b.source : 'camera' });
    return { logged: true, caught: r.stream !== bn.stream };
  },
  async audit(b) {
    const s = await admin(b.slug, b.k); const bn = (await db.query.bins.findFirst({ where: and(eq(bins.id, clean(b.binId, 20)), eq(bins.siteId, s.id)) })) || fail(404, 'Bin not found');
    const items: Record<string, number> = {}; for (const [k, n] of Object.entries(b.items || {})) if (ITEM[k] && Number(n) > 0) items[k] = Math.min(999, Math.floor(Number(n)));
    const sc = scoreAudit(s.pack, bn.stream as Stream, items); if (!sc.total) fail(400, 'Count at least one item');
    await db.insert(audits).values({ siteId: s.id, binId: bn.id, items, totalItems: sc.total, contaminants: sc.contaminants, totalKg: sc.kg, contaminantKg: sc.contaminantKg, auditor: clean(b.auditor, 60) });
    return sc;
  },
  async intervene(b) {
    const s = await admin(b.slug, b.k); const targets = (Array.isArray(b.targets) ? b.targets : []).filter((k: string) => ITEM[k]).slice(0, 6);
    await db.insert(interventions).values({ siteId: s.id, binId: b.binId ? clean(b.binId, 20) : null, kind: ['sign', 'training', 'bin-move', 'other'].includes(b.kind) ? b.kind : 'other', note: clean(b.note, 200), targets });
    return { ok: true };
  },
  async dash(b) {
    const s = await admin(b.slug, b.k);
    const [bs, as, ss, is] = await Promise.all([db.select().from(bins).where(eq(bins.siteId, s.id)), db.select().from(audits).where(eq(audits.siteId, s.id)),
      db.select().from(scans).where(eq(scans.siteId, s.id)).orderBy(desc(scans.createdAt)).limit(5000), db.select().from(interventions).where(eq(interventions.siteId, s.id))]);
    const d = dashboard(s.pack, s.feePerTon, bs, as, ss, is);
    return { site: pub(s), bins: bs.map(x => ({ id: x.id, slug: x.slug, label: x.label, stream: x.stream })), dash: d,
      recentScans: ss.slice(0, 12).map(x => ({ itemKey: x.itemKey, stream: x.stream, binStream: x.binStream, caught: x.caught, at: x.createdAt })),
      recentAudits: as.sort((x, y) => +y.createdAt - +x.createdAt).slice(0, 8).map(x => ({ binId: x.binId, total: x.totalItems, contaminants: x.contaminants, at: x.createdAt, auditor: x.auditor })) };
  },
};

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Cache-Control', 'no-store');
  try {
    if (req.method !== 'POST') fail(405, 'POST only');
    const { action, ...body } = (typeof req.body === 'string' ? JSON.parse(req.body) : req.body) || {};
    const h = handlers[action] || fail(400, 'Unknown action');
    res.status(200).json(await h(body));
  } catch (e) {
    const code = e instanceof HttpErr ? e.code : 500; if (code === 500) console.error(e);
    res.status(code).json({ error: code === 500 ? 'Server error' : (e as Error).message });
  }
}
