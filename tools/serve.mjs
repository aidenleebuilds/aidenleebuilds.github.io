// Zero-dependency static dev server.
// Always sends Cache-Control: no-store (Safari serves stale files otherwise).
// ?nojs=1 on a document request returns CSP script-src 'none', which is how the
// test suite proves the page works with scripting unavailable in a real browser.
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';

const ROOT = process.cwd();
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.avif': 'image/avif',
  '.woff2': 'font/woff2', '.json': 'application/json; charset=utf-8',
  '.ico': 'image/x-icon', '.txt': 'text/plain; charset=utf-8',
  '.pdf': 'application/pdf',
};

export function serve(port = 0, root = ROOT) {
  const server = createServer(async (req, res) => {
    const url = new URL(req.url, 'http://localhost');
    let pathname = decodeURIComponent(url.pathname);
    if (pathname.endsWith('/')) pathname += 'index.html';

    // Keep requests inside the project root.
    const filePath = join(root, normalize(pathname).replace(/^(\.\.[/\\])+/, ''));
    try {
      const info = await stat(filePath);
      if (!info.isFile()) throw new Error('not a file');
      const body = await readFile(filePath);
      const type = TYPES[extname(filePath).toLowerCase()] ?? 'application/octet-stream';
      const headers = { 'Content-Type': type, 'Cache-Control': 'no-store' };
      if (url.searchParams.has('nojs') && type.startsWith('text/html')) {
        headers['Content-Security-Policy'] = "script-src 'none'";
      }
      res.writeHead(200, headers);
      res.end(body);
    } catch {
      // GitHub Pages answers anything it cannot find with the body of
      // /404.html, at the path that was asked for and without redirecting.
      // Doing the same here is the only way to prove, locally, that the 404
      // still finds its stylesheet when it is served four folders deep.
      try {
        const body = await readFile(join(root, '404.html'));
        res.writeHead(404, {
          'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store',
        });
        res.end(body);
        return;
      } catch { /* no 404 page yet: fall through to the plain one */ }
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end('404');
    }
  });
  return new Promise((resolve) => {
    server.listen(port, '127.0.0.1', () => {
      const { port: actual } = server.address();
      resolve({ port: actual, origin: `http://127.0.0.1:${actual}`, close: () => server.close() });
    });
  });
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const { origin } = await serve(Number(process.env.PORT) || 4321);
  console.log(`serving ${ROOT} at ${origin} (no-store)`);
}
