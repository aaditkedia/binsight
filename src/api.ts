export async function rpc<T = any>(action: string, body: Record<string, unknown> = {}): Promise<T> {
  const r = await fetch('/api/rpc', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action, ...body }) });
  const j = await r.json().catch(() => ({ error: 'Network error' }));
  if (!r.ok) throw new Error(j.error || 'Request failed');
  return j as T;
}
export type SavedSite = { slug: string; k: string; name: string };
export const savedSites = (): SavedSite[] => JSON.parse(localStorage.getItem('bs_sites') || '[]');
export function rememberSite(s: SavedSite) { localStorage.setItem('bs_sites', JSON.stringify([s, ...savedSites().filter(x => x.slug !== s.slug)].slice(0, 20))); }
export const pct = (x: number | null | undefined, d = 0) => x == null ? '—' : (x * 100).toFixed(d) + '%';
export const num = (x: number, d = 1) => x.toLocaleString('en-US', { maximumFractionDigits: d });
