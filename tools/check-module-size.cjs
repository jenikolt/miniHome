// Проверка размера JS-модулей: 600–800 строк и <30 000 токенов для содержательных блоков.
// Запуск: node tools/check-module-size.cjs [--write]
// --write обновляет qa/MODULE_SIZES.md
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const SRC = path.join(ROOT, 'src');
const FACADES = new Set(['main.js', 'textures.js', 'props-bread.js', 'props-kitchen.js', 'audio.js', 'world.js', 'pwa/install.js', 'pwa/sw.js']);
const MAX_LINES = 800;
const MIN_LINES = 600;
const MAX_TOKENS = 30000;

function walk(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out);
    else if (e.isFile() && /\.(c|m)?js$/.test(e.name)) out.push(p);
  }
  return out;
}

const files = walk(SRC).sort();
const rows = [];
const errors = [];
const counts = { content: 0, facades: 0 };

for (const file of files) {
  const rel = path.relative(SRC, file).split(path.sep).join('/');
  const text = fs.readFileSync(file, 'utf8');
  const lines = text.split(/\r?\n/).length;
  const bytes = Buffer.byteLength(text, 'utf8');
  const tokens = Math.ceil(bytes / 4);
  const isFacade = FACADES.has(rel) || /(^|\/)index\.js$/.test(rel);
  let status = 'OK';
  if (lines > MAX_LINES) { status = 'TOO_LONG'; errors.push(rel + ': ' + lines + ' строк > ' + MAX_LINES); }
  if (tokens > MAX_TOKENS) { status = 'TOO_HEAVY'; errors.push(rel + ': ~' + tokens + ' токенов > ' + MAX_TOKENS); }
  if (!isFacade && lines < MIN_LINES) { status = 'TOO_SHORT'; errors.push(rel + ': ' + lines + ' строк < ' + MIN_LINES); }
  if (isFacade) counts.facades++; else counts.content++;
  rows.push({ rel, lines, bytes, tokens, role: isFacade ? 'фасад/точка входа' : 'содержательный блок', status });
}

const content = rows.filter((r) => r.role === 'содержательный блок');
const minL = Math.min(...content.map((r) => r.lines));
const maxL = Math.max(...content.map((r) => r.lines));
const maxT = Math.max(...rows.map((r) => r.tokens));

const md = [];
md.push('# Размеры JS-модулей');
md.push('');
md.push('Сгенерировано: `node tools/check-module-size.cjs --write`.');
md.push('');
md.push('- Содержательных блоков: **' + counts.content + '** (все ' + minL + '–' + maxL + ' строк).');
md.push('- Тонких фасадов/точек входа: **' + counts.facades + '** (только реэкспорт/сборка, <800 строк).');
md.push('- Максимум токенов в любом файле: **~' + maxT + '** (<30 000). Оценка: `ceil(UTF-8 bytes / 4)`.');
md.push('- Строки считаются как `text.split(/\\r?\\n/).length`, включая пустые строки и финальный перевод строки.');
md.push('');
md.push('| Файл | Строк | Байт | ~Токенов | Роль | Статус |');
md.push('|---|---:|---:|---:|---|---|');
for (const r of rows) md.push('| `src/' + r.rel + '` | ' + r.lines + ' | ' + r.bytes + ' | ' + r.tokens + ' | ' + r.role + ' | ' + r.status + ' |');
md.push('');
if (errors.length) { md.push('## Ошибки'); for (const e of errors) md.push('- ' + e); } else md.push('Все проверки пройдены: превышений и недоборов нет.');
md.push('');

const out = md.join('\n');
if (process.argv.includes('--write')) fs.writeFileSync(path.join(ROOT, 'qa', 'MODULE_SIZES.md'), out, 'utf8');
console.log('content=' + counts.content + ' facades=' + counts.facades + ' lines=' + minL + '..' + maxL + ' maxTokens~' + maxT);
for (const r of rows) console.log('  ' + (r.status === 'OK' ? 'OK  ' : r.status.padEnd(4)) + ' ' + r.rel.padEnd(36) + String(r.lines).padStart(4) + ' lines  ' + String(r.tokens).padStart(5) + ' tok  ' + r.role);
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
