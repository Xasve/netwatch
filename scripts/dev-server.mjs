import { createServer } from 'node:http';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const port = process.env.PORT ?? 8080;

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
};

const server = createServer(async (req, res) => {
  const send = (status) => {
    res.writeHead(status, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end(`${status}\n`);
  };

  // A request target such as "//[" is not a valid URL; parsing it outside the try would
  // crash the server.
  let p;
  try {
    p = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
  } catch {
    return send(400);
  }
  if (p.includes('\0')) return send(400);
  if (p.endsWith('/')) p += 'index.html';

  const file = path.resolve(root, '.' + p);
  const rel = path.relative(root, file);
  if (
    rel.startsWith('..') ||
    path.isAbsolute(rel) ||
    rel.split(path.sep).some((s) => s.startsWith('.'))
  ) {
    return send(403);
  }

  try {
    if (!(await stat(file)).isFile()) return send(404);
  } catch {
    return send(404);
  }

  const type = MIME_TYPES[path.extname(file).toLowerCase()] ?? 'application/octet-stream';
  res.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'no-store' });
  createReadStream(file)
    .on('error', () => res.destroy())
    .pipe(res);
});

server.listen(port, '127.0.0.1', () => {
  console.log(`NetWatch running at http://localhost:${port}`);
});
