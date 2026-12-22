// Сборка автономного index.html из готового бандла dist/bundle.js.
// Бандл собирает build.ps1 (esbuild CLI), чтобы обойти ограничения песочницы.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { pwaFiles } from './tools/pwa.mjs';

const root = path.dirname(fileURLToPath(import.meta.url));
const bundlePath = path.join(root, 'dist', 'bundle.js');
if (!fs.existsSync(bundlePath)) {
  throw new Error('Нет dist/bundle.js. Сначала запустите: pwsh ./build.ps1');
}
const script = fs.readFileSync(bundlePath, 'utf8').replace(/<\/script/gi, '<\\/script');
const css = fs.readFileSync(path.join(root, 'src/styles.css'), 'utf8');
const template = fs.readFileSync(path.join(root, 'src/index.template.html'), 'utf8');
const html = template
  .replace('/*__STYLES__*/', () => css)
  .replace('/*__SCRIPT__*/', () => script);

if (!html.includes('id="stage"') || html.includes('/*__SCRIPT__*/')) {
  throw new Error('Шаблон собран неверно: не найден скрипт или разметка.');
}
const out = path.join(root, 'index.html');
fs.writeFileSync(out, html, 'utf8');
const pwaDir = path.join(root, 'dist', 'pwa');
fs.mkdirSync(pwaDir, { recursive: true });
for (const [name, data] of pwaFiles(html)) {
  fs.writeFileSync(path.join(pwaDir, name), data);
}
// GitHub Pages отдаёт файлы как есть, без обработки Jekyll.
fs.writeFileSync(path.join(pwaDir, '.nojekyll'), '');
console.log('PWA для публикации по HTTPS: ' + pwaDir);
const kb = (n) => (n / 1024).toFixed(1) + ' КБ';
console.log('index.html: ' + kb(Buffer.byteLength(html)) + ' (скрипт ' + kb(Buffer.byteLength(script)) + ', стили ' + kb(Buffer.byteLength(css)) + ')');
