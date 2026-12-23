// Serves dist/ (or the folder in DIST) under /isledesk/ only, the way GitHub Pages does. A wrong
// absolute asset path therefore fails here instead of after deployment.
import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, resolve, sep } from 'node:path';

const PREFIX = '/isledesk/';
const root = resolve(process.env.DIST ?? 'dist');
const port = Number(process.env.PORT ?? 4180);
const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
};

createServer((request, response) => {
  const { pathname } = new URL(request.url, 'http://localhost');
  const file = pathname.startsWith(PREFIX)
    ? resolve(root, decodeURIComponent(pathname.slice(PREFIX.length)) || 'index.html')
    : '';
  if (!file.startsWith(root + sep) || !existsSync(file) || !statSync(file).isFile()) {
    response.writeHead(404).end('Not found');
    return;
  }
  response.writeHead(200, { 'content-type': types[extname(file)] ?? 'application/octet-stream' });
  createReadStream(file).pipe(response);
}).listen(port, '127.0.0.1', () => console.log(`http://127.0.0.1:${port}${PREFIX}`));
