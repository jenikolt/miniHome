import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { networkInterfaces } from 'node:os';
import { extname } from 'node:path';
import { pwaFiles } from './pwa.mjs';

const files = pwaFiles(readFileSync(new URL('../index.html', import.meta.url), 'utf8'));
const mime = {
  '.html': 'text/html; charset=utf-8', '.webmanifest': 'application/manifest+json',
  '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png',
};
const port = 8080;
const addresses = new Map([['127.0.0.1', 'На этом компьютере']]);
for (const [name, nets] of Object.entries(networkInterfaces())) {
  for (const net of nets) {
    if (net.family === 'IPv4' && !net.internal && /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(net.address)) {
      addresses.set(net.address, `В Safari (${name})`);
    }
  }
}

function serve(req, res) {
  const name = req.url.split('?', 1)[0].slice(1) || 'index.html';
  const data = files.get(name);
  if (!data) return res.writeHead(404).end();
  if (req.method !== 'GET' && req.method !== 'HEAD') return res.writeHead(405, { Allow: 'GET, HEAD' }).end();
  res.writeHead(200, { 'Content-Type': mime[extname(name)], 'Content-Length': data.length, 'Cache-Control': 'no-cache' });
  res.end(data);
}

console.log('По Wi-Fi через HTTP доступен только просмотр. Для установки на iPhone опубликуйте dist/pwa по HTTPS.');
for (const [address, label] of addresses) {
  createServer(serve).on('error', (err) => {
    console.error(`Не удалось открыть ${address}:${port}: ${err.message}`);
  }).listen(port, address, () => {
    console.log(`${label}: http://${address}:${port}/`);
  });
}
if (addresses.size === 1) console.warn('Нет адреса частной сети. Подключитесь к Wi-Fi и перезапустите сервер.');
