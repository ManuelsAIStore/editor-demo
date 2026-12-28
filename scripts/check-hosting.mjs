// node scripts/check-hosting.mjs <https address>: certificate, HTTP/2, compression, cache rules, 404 page, HTTPS redirect
import http2 from 'node:http2';
import tls from 'node:tls';
const url = new URL(process.argv[2]);
const say = (ok, what, detail = '') => console.log(ok ? 'yes' : 'NO ', what, detail);
const socket = await new Promise((resolve, reject) => {
  const s = tls.connect({ host: url.hostname, port: 443, servername: url.hostname, ALPNProtocols: ['h2', 'http/1.1'] }, () => resolve(s)).on('error', reject);
});
const cert = socket.getPeerCertificate();
say(socket.authorized, 'HTTPS with a valid certificate', `${cert.issuer.O}, until ${cert.valid_to}, ${socket.getProtocol()}`);
say(socket.alpnProtocol === 'h2', 'HTTP/2', socket.alpnProtocol || '');
socket.end();
const get = (path, headers = {}) => new Promise((resolve, reject) => {
  const client = http2.connect(url.origin).on('error', reject);
  let head, size = 0;
  client.request({ ':path': path, ...headers }).on('response', (h) => (head = h)).on('data', (d) => (size += d.length))
    .on('end', () => { client.close(); resolve({ head, size }); }).on('error', reject).end();
});
const html = await (await fetch(url)).text();
const css = html.match(/href="([^"]*\/_astro\/[^"]*\.css)"/)[1], picture = html.match(/src="([^"]*\/p\/[^"]*)"/)[1];
for (const [name, path] of [['page', url.pathname], ['styles', css]]) {
  const plain = await get(path), packed = await get(path, { 'accept-encoding': 'gzip, br' });
  say(packed.head['content-encoding'], `compression, ${name}`, `${packed.head['content-encoding'] ?? 'none'}, ${plain.size} to ${packed.size} bytes`);
}
for (const [name, path, want] of [['page', url.pathname, /no-cache/], ['styles', css, /immutable/], ['picture', picture, /immutable/]]) {
  const value = (await get(path)).head['cache-control'] ?? 'none';
  say(want.test(value), `cache rule, ${name}`, value);
}
const missing = await fetch(new URL('gibt-es-nicht', url));
say(missing.status === 404 && (await missing.text()).includes('Seite nicht gefunden'), 'own 404 page', String(missing.status));
say(/noindex/.test((await get(url.pathname)).head['x-robots-tag'] ?? ''), 'hidden from search engines');
const plain = await fetch(url.href.replace('https:', 'http:'), { redirect: 'manual' });
say(plain.status === 301 && plain.headers.get('location')?.startsWith('https:'), 'http goes to https', String(plain.status));
say((await fetch(new URL('kontakt-test.php', url))).status === 404, 'test form is offline');
