import { createServer } from 'node:http';
import { readFile, realpath } from 'node:fs/promises';
import { extname, join, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = await realpath(fileURLToPath(new URL('../', import.meta.url)));
const port = Number(process.env.PORT || 4173);
const types = {
  '.html': 'text/html; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.woff2': 'font/woff2',
  '.svg': 'image/svg+xml',
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
  '.pdf': 'application/pdf'
};

createServer(async (request, response) => {
  if (!['GET', 'HEAD'].includes(request.method)) {
    response.writeHead(405, { Allow: 'GET, HEAD' }).end();
    return;
  }

  let pathname;
  try {
    pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
  } catch {
    response.writeHead(400).end();
    return;
  }

  // Serve only the site's pages and public assets.
  const page = /^\/(?:[a-z]+\/)?(?:index\.html)?$/.test(pathname);
  const asset = /^\/(?:assets|media)\/(?:[\w-]+\/)*[\w-]+\.[a-z0-9]+$/.test(pathname);
  const searchFile = pathname === '/robots.txt' || pathname === '/sitemap.xml';
  if (!page && !asset && !searchFile) {
    if (/^\/(contacts|doctors|documents|navigation|patients|privacy|services)$/.test(pathname)) {
      response.writeHead(301, { Location: pathname + '/' + new URL(request.url, 'http://localhost').search }).end();
      return;
    }
    response.writeHead(404).end();
    return;
  }

  try {
    const path = await realpath(join(root, pathname, pathname.endsWith('/') ? 'index.html' : ''));
    const type = types[extname(path)];
    if (!path.startsWith(root + sep) || !type) {
      response.writeHead(404).end();
      return;
    }
    const data = await readFile(path);
    response.writeHead(200, {
      'Content-Type': type,
      'Content-Length': data.length,
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff'
    });
    response.end(request.method === 'HEAD' ? undefined : data);
  } catch {
    response.writeHead(404).end();
  }
}).listen(port, '127.0.0.1', () => {
  console.log(`Local preview: http://127.0.0.1:${port}`);
});
