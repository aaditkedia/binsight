// Local production-like server: serves dist/ and runs api/rpc.ts, so the app can be tested without the Vercel CLI.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
import handler from '../api/rpc.js';
const T: Record<string, string> = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.png': 'image/png', '.wasm': 'application/wasm' };
createServer(async (req, res) => {
  const url = new URL(req.url!, 'http://x');
  if (url.pathname === '/api/rpc') {
    let b = ''; req.on('data', c => (b += c)); await new Promise(r => req.on('end', r));
    const r: any = { setHeader: (k: string, v: string) => res.setHeader(k, v), status(c: number) { res.statusCode = c; return r; }, json(o: unknown) { res.setHeader('content-type', 'application/json'); res.end(JSON.stringify(o)); } };
    return handler({ method: req.method, body: b } as any, r);
  }
  const p = join('dist', url.pathname === '/' ? 'index.html' : url.pathname);
  try { const f = await readFile(p); res.setHeader('content-type', T[extname(p)] || 'application/octet-stream'); res.end(f); }
  catch { res.setHeader('content-type', 'text/html'); res.end(await readFile('dist/index.html')); }
}).listen(Number(process.env.PORT || 4173), () => console.log('http://localhost:' + (process.env.PORT || 4173)));
