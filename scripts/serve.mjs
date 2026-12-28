// node scripts/serve.mjs <folder> <port>: shows a built copy like GitHub Pages does, in the folder /editor-demo/, compressed
import { createServer } from 'node:http';
import { existsSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { gzipSync } from 'node:zlib';
const [, , folder = 'dist', port = '4330'] = process.argv;
const TYPES = { html: 'text/html; charset=utf-8', css: 'text/css', js: 'text/javascript', svg: 'image/svg+xml', webp: 'image/webp', woff2: 'font/woff2', yml: 'text/yaml', json: 'application/json' };
createServer((request, response) => {
  const { pathname } = new URL(request.url, 'http://localhost');
  if (!pathname.startsWith('/editor-demo/')) return response.writeHead(302, { location: '/editor-demo/' }).end();
  let file = path.join(folder, path.normalize(decodeURIComponent(pathname.slice('/editor-demo/'.length))));
  if (existsSync(file) && statSync(file).isDirectory()) file = path.join(file, 'index.html');
  const there = existsSync(file);
  if (!there) file = path.join(folder, '404.html');
  const type = TYPES[path.extname(file).slice(1)] ?? 'application/octet-stream';
  const body = readFileSync(file);
  const packed = /text|json|svg/.test(type);
  response.writeHead(there ? 200 : 404, { 'content-type': type, 'cache-control': 'max-age=600', ...(packed && { 'content-encoding': 'gzip' }) }).end(packed ? gzipSync(body) : body);
}).listen(Number(port), () => console.log(`http://localhost:${port}/editor-demo/`));
