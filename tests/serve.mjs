// Minimal static file server. The app has no build step, so tests only need
// something that speaks HTTP — ES modules and service workers refuse file://.

import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.mp3': 'audio/mpeg',
};

export function startServer(root, port = 0, caching = 'no-store') {
  const server = createServer(async (req, res) => {
    try {
      let path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
      // As Cloudflare does it.
      if (path.endsWith('/index.html')) {
        res.writeHead(307, { location: path.slice(0, -'index.html'.length) });
        res.end();
        return;
      }
      if (path.endsWith('/')) path += 'index.html';
      // normalize collapses any ../ before it can escape the site root
      const file = join(root, normalize(path).replace(/^(\.\.[/\\])+/, ''));
      const body = await readFile(file);
      res.writeHead(200, {
        'content-type': TYPES[extname(file)] || 'application/octet-stream',
        'cache-control': caching,
      });
      res.end(body);
    } catch {
      res.writeHead(404, { 'content-type': 'text/plain' });
      res.end('not found');
    }
  });

  return new Promise((resolve) => {
    server.listen(port, '127.0.0.1', () => {
      const { port: actual } = server.address();
      resolve({
        base: `http://127.0.0.1:${actual}/`,
        stop: () => new Promise((done) => server.close(done)),
      });
    });
  });
}

// `npm run serve` — handy for poking at the app by hand.
if (import.meta.url === `file://${process.argv[1]}`) {
  const { base } = await startServer(new URL('..', import.meta.url).pathname, 8000);
  console.log(`serving ${base}`);
}
