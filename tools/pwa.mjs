import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

const source = name => readFileSync(new URL('../src/pwa/' + name, import.meta.url));
const head = `  <link rel="manifest" href="./manifest.webmanifest">
  <link rel="apple-touch-icon" sizes="180x180" href="./icon-180.png">
  <meta name="mobile-web-app-capable" content="yes">
  <meta name="apple-mobile-web-app-capable" content="yes">
  <meta name="apple-mobile-web-app-title" content="Тёплый угол">
  <meta name="apple-mobile-web-app-status-bar-style" content="default">
  <link rel="stylesheet" href="./install.css">
  <script type="module" src="./install.js"></script>`;

export function pwaFiles(html) {
  const files = new Map();
  files.set('index.html', Buffer.from(html.replace('</head>', head + '\n</head>')));
  for (const name of ['manifest.webmanifest', 'install.css', 'install.js', 'icon-180.png', 'icon-192.png', 'icon-512.png']) {
    files.set(name, source(name));
  }
  const worker = source('sw.js');
  const hash = createHash('sha256').update(worker);
  for (const [name, data] of files) hash.update(name).update(data);
  const version = hash.digest('hex').slice(0, 16);
  const assets = Array.from(files.keys(), name => name === 'index.html' ? './' : name);
  files.set('sw.js', Buffer.from(`const VERSION = '${version}';\nconst ASSETS = ${JSON.stringify(assets)};\n${worker}`));
  return files;
}
