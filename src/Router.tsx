import { useEffect, useState } from 'react';
import { Landing } from './pages/Landing';
import { Scan } from './pages/Scan';
import { NewSite } from './pages/NewSite';
import { Site } from './pages/Site';
import { Model } from './pages/Model';
export const go = (to: string) => { history.pushState(null, '', to); dispatchEvent(new PopStateEvent('popstate')); scrollTo(0, 0); };
export function Link({ to, children, className, ...rest }: { to: string; children: React.ReactNode; className?: string; [k: string]: unknown }) {
  return <a href={to} className={className} {...rest} onClick={e => { if (e.metaKey || e.ctrlKey) return; e.preventDefault(); go(to); }}>{children}</a>;
}
export function Nav({ dark }: { dark?: boolean }) {
  return <nav className={'nav' + (dark ? ' bar' : '')} aria-label="Main"><Link to="/" className="brand">BIN<span>SIGHT</span></Link>
    <div><Link to="/scan">Scan an item</Link><Link to="/s/demo-wiley?k=demo">Live demo</Link><Link to="/model">The model</Link><Link to="/new" className="btn small">Set up a building</Link></div></nav>;
}
export function Router() {
  const [path, setPath] = useState(location.pathname);
  useEffect(() => { const f = () => setPath(location.pathname); addEventListener('popstate', f); return () => removeEventListener('popstate', f); }, []);
  const q = new URLSearchParams(location.search);
  let m = path.match(/^\/b\/([\w-]+)/); if (m) return <Scan binSlug={m[1]} key={m[1]} />;
  m = path.match(/^\/s\/([\w-]+)/); if (m) return <Site slug={m[1]} k={q.get('k') || ''} tab={q.get('tab') || 'impact'} key={m[1]} />;
  if (path === '/scan') return <Scan pack={q.get('pack') || 'us'} />;
  if (path === '/new') return <NewSite />;
  if (path === '/model') return <Model />;
  return <Landing />;
}
