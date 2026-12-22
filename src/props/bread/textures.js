/**
 * props/bread/textures.js — палитра и процедурные canvas-текстуры хлебной коллекции.
 *
 * Стиль: тёплая ремесленная миниатюра / дорогой кукольный домик — слегка утрированные
 * формы, мягкие фаски, матовая корочка, золотистый румянец, мука, кунжут, соль,
 * глазурь и лёгкий блеск. Внешних файлов и сети нет: все цвета, карты корочки,
 * плетение корзин, лён, дерево, пергамент, начинки, керамика и стекло рисуются
 * процедурно на canvas (или отключаются, если DOM недоступен — тогда остаются цвета).
 *
 * Совместимость: Three.js 0.185.1. Импорт: только three.
 *
 * ## Содержимое
 *   1. Палитра BREAD_PALETTE и мелкая математика: TAU, clamp, clamp01, lerp,
 *      smoothstep, mulberry32, hexParts, rgba.
 *   2. Canvas-генераторы: корочка и bump, плетение корзины, лён, дерево, пергамент,
 *      начинка, крапчатая керамика, альфа-карта стеклянного клоша.
 *   3. Ленивые THREE.CanvasTexture-обёртки (makeTexture, cachedTexture, _textureCache).
 *
 * ## Генераторы текстур
 *   makeCrustCanvas(o)       — пятнистая корочка: облака, пятнистость, крошка, поры, мука
 *                              (flour 0..1; база/тени/свет задаются через o).
 *   makeCrustBumpCanvas(seed)— серый bump: поры и бугорки корочки.
 *   makeWickerCanvases()     — пара map+bump для плетения корзины (16 x 8 прутьев).
 *   makeLinenCanvas()        — тканый лён с терракотовыми и шалфейными полосами.
 *   makeLinenBumpCanvas()    — bump-решётка ткани.
 *   makeWoodCanvas(base, dark, light, seed) — древесные волокна и сучки.
 *   makeParchmentCanvas()    — пергамент с заломами и подпалёнными краями.
 *   makeFillingCanvas(kind)  — начинка apple | berry (кусочки, тёмный ободок).
 *   makeSpeckleCanvas(base, speck, seed) — крапчатая керамика (cream/sage/terracotta).
 *   makeGlassAlphaCanvas()   — альфа-карта бликов стеклянного клоша.
 *
 * ## Соглашения
 * - Детерминированно: все генераторы используют mulberry32 с фиксированным seed;
 *   Math.random() не вызывается.
 * - Текстуры ленивые: создаются при первом обращении и кэшируются по ключу.
 * - Полотна — степени двойки (128/256/512), wrapS/wrapT = RepeatWrapping,
 *   anisotropy = 8; srgb: false → NoColorSpace (bump/alpha).
 * - Верх полотна = v=1 у Lathe/капсулы: мучная пудра гуще сверху (makeCrustCanvas).
 * - Если DOM недоступен (Node), генераторы возвращают null — меши остаются с
 *   базовыми цветами (удобно для серверных bbox-тестов).
 *
 * Остальные блоки коллекции: core.js (карты, материалы, геометрия, буле, кирпичик),
 * pastries.js (багет, круассан, синнабоны, булочки, крендель, пирог) и showcase.js
 * (клош, корзины, капкейки, связка багетов, печенье). Публичный фасад —
 * props-bread.js в корне src/.
 */

import * as THREE from 'three';

/* ================================================================== */
/*  1. Палитра и мелкая математика                                     */
/* ================================================================== */

/** Тёплая палитра пекарни (sRGB hex). Экспортируется для удобства сцены. */
export const BREAD_PALETTE = Object.freeze({
  crustLight: 0xd39a55,
  crust: 0xc98543,
  crustDeep: 0xb86b2e,
  rye: 0x7a4a2b,
  flour: 0xf2e6cf,
  cream: 0xefe0c4,
  sage: 0x7e8a63,
  terracotta: 0xb96543,
  brass: 0xc99a55,
  butter: 0xf2d288,
  chocolate: 0x4a2c1c,
  cherry: 0x9d2f2b,
});

export const TAU = Math.PI * 2;
export const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
export const clamp01 = (v) => Math.min(1, Math.max(0, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smoothstep = (a, b, x) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

/** Детерминированный генератор псевдослучайных чисел (mulberry32). */
export function mulberry32(seed) {
  let a = (seed >>> 0) || 1;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hexParts(hex) {
  let n = hex;
  if (typeof n === 'string') n = parseInt(n.replace('#', ''), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgba(hex, alpha) {
  const p = hexParts(hex);
  return 'rgba(' + p[0] + ',' + p[1] + ',' + p[2] + ',' + alpha + ')';
}

/* ================================================================== */
/*  2. Canvas-текстуры (ленивые, кэшируются)                           */
/* ================================================================== */

let _canvasProbe = null;

function canvasSupported() {
  if (_canvasProbe === null) {
    try {
      _canvasProbe = typeof document !== 'undefined' && typeof document.createElement === 'function';
    } catch (err) {
      _canvasProbe = false;
    }
  }
  return _canvasProbe;
}

export function createCanvas(w, h) {
  if (!canvasSupported()) return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

const _textureCache = new Map();

export function makeTexture(canvas, opts) {
  if (!canvas) return null;
  const o = opts || {};
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = o.srgb === false ? THREE.NoColorSpace : THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(o.repeatX || 1, o.repeatY || 1);
  t.anisotropy = 8;
  t.needsUpdate = true;
  return t;
}

export function cachedTexture(key, make) {
  if (_textureCache.has(key)) return _textureCache.get(key);
  const t = make();
  _textureCache.set(key, t);
  return t;
}

/* ---------- 2.1. Мягкие цветовые пятна ---------- */

export function paintBlob(ctx, x, y, r, color, alpha) {
  if (!(r > 0) || !(alpha > 0)) return;
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, rgba(color, alpha));
  g.addColorStop(0.55, rgba(color, alpha * 0.62));
  g.addColorStop(1, rgba(color, 0));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
}

function paintBlobWrapped(ctx, W, H, x, y, r, color, alpha) {
  for (let ox = -1; ox <= 1; ox++) {
    for (let oy = -1; oy <= 1; oy++) paintBlob(ctx, x + ox * W, y + oy * H, r, color, alpha);
  }
}

export function roundRectPath(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.lineTo(x + w - rr, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
  ctx.lineTo(x + w, y + h - rr);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
  ctx.lineTo(x + rr, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
  ctx.lineTo(x, y + rr);
  ctx.quadraticCurveTo(x, y, x + rr, y);
  ctx.closePath();
}

/* ---------- 2.2. Корочка: цвет и рельеф ---------- */

/** Пятнистая золотистая корочка; flour 0..1 добавляет мучную пудру в верхней части. */
export function makeCrustCanvas(o) {
  const opts = o || {};
  const size = opts.size || 512;
  const base = opts.base || '#c98543';
  const dark = opts.dark || '#a05c2b';
  const deeper = opts.deeper || '#7d4521';
  const light = opts.light || '#e0a960';
  const cream = opts.cream || '#f2e6cf';
  const flour = opts.flour || 0;
  const seed = opts.seed || 1;
  const c = createCanvas(size, size);
  if (!c) return null;
  const ctx = c.getContext('2d');
  const rnd = mulberry32(seed * 9173 + 101);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, size, size);

  // крупные тёплые/тёмные облака
  for (let i = 0; i < 44; i++) {
    const x = rnd() * size;
    const y = rnd() * size;
    const r = size * (0.07 + rnd() * 0.19);
    const col = rnd() < 0.55 ? dark : light;
    paintBlobWrapped(ctx, size, size, x, y, r, col, 0.06 + rnd() * 0.10);
  }
  // средняя пятнистость
  for (let i = 0; i < 230; i++) {
    const x = rnd() * size;
    const y = rnd() * size;
    const r = size * (0.006 + rnd() * 0.032);
    const col = rnd() < 0.5 ? dark : light;
    paintBlobWrapped(ctx, size, size, x, y, r, col, 0.05 + rnd() * 0.10);
  }
  // мелкая поджаристая крошка
  for (let i = 0; i < 1600; i++) {
    const x = rnd() * size;
    const y = rnd() * size;
    const rr = 0.4 + rnd() * 1.7;
    ctx.fillStyle = rgba(rnd() < 0.6 ? deeper : light, 0.06 + rnd() * 0.16);
    ctx.beginPath();
    ctx.arc(x, y, rr, 0, TAU);
    ctx.fill();
  }
  // пузырьки-поры
  for (let i = 0; i < 230; i++) {
    const x = rnd() * size;
    const y = rnd() * size;
    const r = 0.8 + rnd() * 2.2;
    paintBlob(ctx, x, y, r * 2.2, deeper, 0.16);
    ctx.fillStyle = rgba(deeper, 0.26);
    ctx.beginPath();
    ctx.arc(x, y, r * 0.6, 0, TAU);
    ctx.fill();
  }

  // мучная пудра — гуще сверху (верх полотна = v=1 у Lathe/капсулы)
  if (flour > 0) {
    for (let i = 0; i < 64; i++) {
      const x = rnd() * size;
      const y = size * (0.02 + Math.pow(rnd(), 1.6) * 0.64);
      const r = size * (0.03 + rnd() * 0.11);
      paintBlob(ctx, x, y, r, cream, (0.07 + rnd() * 0.16) * flour);
    }
    for (let i = 0; i < 620; i++) {
      const x = rnd() * size;
      const y = size * (0.01 + Math.pow(rnd(), 1.5) * 0.7);
      const rr = 0.5 + rnd() * 1.9;
      ctx.fillStyle = rgba(cream, (0.14 + rnd() * 0.34) * flour);
      ctx.beginPath();
      ctx.arc(x, y, rr, 0, TAU);
      ctx.fill();
    }
    for (let i = 0; i < 14; i++) {
      const x = rnd() * size;
      const y = size * (0.55 + rnd() * 0.45);
      const r = size * (0.04 + rnd() * 0.08);
      paintBlob(ctx, x, y, r, cream, 0.05 * flour);
    }
  }
  return c;
}

/** Серый bump: поры и бугорки корочки. */
export function makeCrustBumpCanvas(seed) {
  const size = 256;
  const c = createCanvas(size, size);
  if (!c) return null;
  const ctx = c.getContext('2d');
  const rnd = mulberry32((seed || 1) * 733 + 7);
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 70; i++) {
    const x = rnd() * size;
    const y = rnd() * size;
    const r = 8 + rnd() * 38;
    const light = rnd() < 0.5;
    paintBlob(ctx, x, y, r, light ? '#ffffff' : '#000000', 0.10 + rnd() * 0.12);
  }
  for (let i = 0; i < 420; i++) {
    const x = rnd() * size;
    const y = rnd() * size;
    const r = 1 + rnd() * 3.5;
    paintBlob(ctx, x, y, r * 2.2, '#000000', 0.20 + rnd() * 0.2);
    paintBlob(ctx, x - 1, y - 1, r, '#ffffff', 0.14);
  }
  return c;
}

/* ---------- 2.3. Плетение корзины ---------- */

export function makeWickerCanvases() {
  const size = 512;
  const cols = 16;
  const rows = 8;
  const c = createCanvas(size, size);
  const bmp = createCanvas(size, size);
  if (!c || !bmp) return null;
  const ctx = c.getContext('2d');
  const bctx = bmp.getContext('2d');
  const rnd = mulberry32(4242);
  const cw = size / cols;
  const ch = size / rows;
  ctx.fillStyle = '#5a3a1e';
  ctx.fillRect(0, 0, size, size);
  bctx.fillStyle = '#262626';
  bctx.fillRect(0, 0, size, size);

  // горизонтальные прутья
  for (let r = 0; r < rows; r++) {
    const y0 = r * ch;
    ctx.fillStyle = 'rgba(28,16,7,0.55)';
    ctx.fillRect(0, y0 + ch - 8, size, 8);
    const g = ctx.createLinearGradient(0, y0 + 3, 0, y0 + ch - 4);
    g.addColorStop(0, '#dcb072');
    g.addColorStop(0.22, '#c59557');
    g.addColorStop(0.62, '#a97840');
    g.addColorStop(1, '#7c5328');
    ctx.fillStyle = g;
    roundRectPath(ctx, -8, y0 + 4, size + 16, ch - 12, 18);
    ctx.fill();
    for (let k = 0; k < 5; k++) {
      const yy = y0 + 11 + k * 10 + rnd() * 4;
      ctx.strokeStyle = k % 2 ? 'rgba(255,226,176,0.14)' : 'rgba(70,40,15,0.15)';
      ctx.lineWidth = 1 + rnd() * 1.2;
      ctx.beginPath();
      ctx.moveTo(0, yy);
      ctx.bezierCurveTo(size * 0.33, yy + (rnd() - 0.5) * 5, size * 0.66, yy + (rnd() - 0.5) * 5, size, yy);
      ctx.stroke();
    }
    const bg = bctx.createLinearGradient(0, y0 + 5, 0, y0 + ch - 6);
    bg.addColorStop(0, '#dcdcdc');
    bg.addColorStop(0.5, '#b4b4b4');
    bg.addColorStop(1, '#6a6a6a');
    bctx.fillStyle = bg;
    roundRectPath(bctx, -8, y0 + 4, size + 16, ch - 12, 18);
    bctx.fill();
  }

  // вертикальные стойки: чередуются «поверх» и «под»
  for (let cidx = 0; cidx < cols; cidx++) {
    const x0 = cidx * cw + cw / 2;
    for (let r = 0; r < rows; r++) {
      const y0 = r * ch;
      const over = ((r + cidx) & 1) === 0;
      const w = 12 + (cidx % 2);
      if (over) {
        const g = ctx.createLinearGradient(x0 - w / 2, 0, x0 + w / 2, 0);
        g.addColorStop(0, '#7e5328');
        g.addColorStop(0.28, '#c89759');
        g.addColorStop(0.52, '#eec98e');
        g.addColorStop(0.77, '#bd8b4e');
        g.addColorStop(1, '#724920');
        ctx.fillStyle = g;
        roundRectPath(ctx, x0 - w / 2, y0 + 2, w, ch - 4, 7);
        ctx.fill();
        const bg = bctx.createLinearGradient(x0 - w / 2, 0, x0 + w / 2, 0);
        bg.addColorStop(0, '#4e4e4e');
        bg.addColorStop(0.5, '#f2f2f2');
        bg.addColorStop(1, '#4e4e4e');
        bctx.fillStyle = bg;
        roundRectPath(bctx, x0 - w / 2, y0 + 2, w, ch - 4, 7);
        bctx.fill();
      } else {
        const g = ctx.createLinearGradient(0, y0 + ch * 0.3, 0, y0 + ch * 0.7);
        g.addColorStop(0, 'rgba(40,22,9,0)');
        g.addColorStop(0.5, 'rgba(40,22,9,0.2)');
        g.addColorStop(1, 'rgba(40,22,9,0)');
        ctx.fillStyle = g;
        ctx.fillRect(x0 - 5, y0 + 6, 10, ch - 12);
      }
    }
  }
  return { map: c, bump: bmp };
}

/* ---------- 2.4. Лён, дерево, пергамент, начинка, керамика ---------- */

export function makeLinenCanvas() {
  const size = 256;
  const c = createCanvas(size, size);
  if (!c) return null;
  const ctx = c.getContext('2d');
  const rnd = mulberry32(808);
  ctx.fillStyle = '#eadcc0';
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 26; i++) {
    paintBlob(ctx, rnd() * size, rnd() * size, 30 + rnd() * 70, rnd() < 0.5 ? '#d8c6a4' : '#f6ecd8', 0.1 + rnd() * 0.1);
  }
  for (let i = 0; i < size; i += 3) {
    ctx.fillStyle = 'rgba(110,86,52,0.055)';
    ctx.fillRect(i, 0, 1, size);
    ctx.fillStyle = 'rgba(255,250,238,0.07)';
    ctx.fillRect(0, i, size, 1);
  }
  for (let i = 0; i < size; i += 12) {
    ctx.fillStyle = 'rgba(110,86,52,0.05)';
    ctx.fillRect(i, 0, 2, size);
  }
  // тканые полосы (идут кольцами по подкладке)
  for (const sx of [0.105, 0.895]) {
    ctx.fillStyle = 'rgba(185,101,67,0.72)';
    ctx.fillRect(size * sx - 9, 0, 9, size);
    ctx.fillStyle = 'rgba(126,138,99,0.62)';
    ctx.fillRect(size * sx - 16, 0, 4, size);
    ctx.fillRect(size * sx + 9, 0, 4, size);
  }
  return c;
}

export function makeLinenBumpCanvas() {
  const size = 128;
  const c = createCanvas(size, size);
  if (!c) return null;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < size; i += 4) {
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.fillRect(i, 0, 2, size);
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.fillRect(0, i, size, 2);
  }
  return c;
}

export function makeWoodCanvas(base, dark, light, seed) {
  const size = 512;
  const c = createCanvas(size, size);
  if (!c) return null;
  const ctx = c.getContext('2d');
  const rnd = mulberry32(seed || 11);
  ctx.fillStyle = base || '#5a3a22';
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 90; i++) {
    const y = rnd() * size;
    const amp = 2 + rnd() * 9;
    ctx.strokeStyle = rgba(rnd() < 0.6 ? (dark || '#3a2413') : (light || '#8a5c35'), 0.08 + rnd() * 0.18);
    ctx.lineWidth = 0.7 + rnd() * 2.2;
    ctx.beginPath();
    ctx.moveTo(-10, y);
    ctx.bezierCurveTo(size * 0.3, y + (rnd() - 0.5) * amp * 2, size * 0.7, y + (rnd() - 0.5) * amp * 2, size + 10, y + (rnd() - 0.5) * amp);
    ctx.stroke();
  }
  for (let k = 0; k < 2; k++) {
    const kx = size * (0.25 + rnd() * 0.5);
    const ky = (rnd() - 0.5) * size;
    for (let i = 0; i < 7; i++) {
      ctx.strokeStyle = rgba(dark || '#3a2413', 0.12 + i * 0.02);
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(kx, ky, 8 + i * 7, 3 + i * 3.2, 0, 0, TAU);
      ctx.stroke();
    }
  }
  const g = ctx.createLinearGradient(0, 0, 0, size);
  g.addColorStop(0, 'rgba(255,220,170,0.06)');
  g.addColorStop(1, 'rgba(0,0,0,0.10)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  return c;
}

export function makeParchmentCanvas() {
  const size = 256;
  const c = createCanvas(size, size);
  if (!c) return null;
  const ctx = c.getContext('2d');
  const rnd = mulberry32(515);
  ctx.fillStyle = '#eee2c6';
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 22; i++) {
    paintBlob(ctx, rnd() * size, rnd() * size, 20 + rnd() * 60, rnd() < 0.5 ? '#d9c8a3' : '#f8f0dd', 0.12 + rnd() * 0.14);
  }
  // лёгкие заломы
  for (let i = 0; i < 5; i++) {
    ctx.strokeStyle = 'rgba(150,125,85,0.16)';
    ctx.lineWidth = 1 + rnd();
    ctx.beginPath();
    ctx.moveTo(rnd() * size, rnd() * size);
    ctx.lineTo(rnd() * size, rnd() * size);
    ctx.stroke();
  }
  // подпалённые-затемнённые края
  const g = ctx.createRadialGradient(size / 2, size / 2, size * 0.32, size / 2, size / 2, size * 0.72);
  g.addColorStop(0, 'rgba(150,110,60,0)');
  g.addColorStop(1, 'rgba(150,110,60,0.28)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  return c;
}

export function makeFillingCanvas(kind) {
  const size = 256;
  const c = createCanvas(size, size);
  if (!c) return null;
  const ctx = c.getContext('2d');
  const rnd = mulberry32(kind === 'berry' ? 77 : 33);
  const berry = kind === 'berry';
  const base = berry ? '#5d2a24' : '#8a4a22';
  const chunks = berry ? ['#8d3a32', '#6f2a27', '#a54a3c', '#3e1a1a'] : ['#c07a3a', '#9a5628', '#d99b52', '#6e3c1d'];
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 60; i++) {
    paintBlob(ctx, rnd() * size, rnd() * size, 12 + rnd() * 30, berry ? '#7a332c' : '#5e3219', 0.2 + rnd() * 0.2);
  }
  for (let i = 0; i < 130; i++) {
    const x = rnd() * size;
    const y = rnd() * size;
    const w = 6 + rnd() * 18;
    const h = 5 + rnd() * 12;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rnd() * TAU);
    ctx.fillStyle = rgba(chunks[(rnd() * chunks.length) | 0], 0.55 + rnd() * 0.34);
    roundRectPath(ctx, -w / 2, -h / 2, w, h, 3 + rnd() * 3);
    ctx.fill();
    ctx.restore();
  }
  const g = ctx.createRadialGradient(size * 0.45, size * 0.42, 4, size * 0.5, size * 0.5, size * 0.62);
  g.addColorStop(0, 'rgba(255,205,140,0.16)');
  g.addColorStop(0.6, 'rgba(255,205,140,0.03)');
  g.addColorStop(1, 'rgba(20,8,4,0.3)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  return c;
}

export function makeSpeckleCanvas(base, speck, seed) {
  const size = 256;
  const c = createCanvas(size, size);
  if (!c) return null;
  const ctx = c.getContext('2d');
  const rnd = mulberry32(seed || 5);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 30; i++) {
    paintBlob(ctx, rnd() * size, rnd() * size, 20 + rnd() * 60, rnd() < 0.5 ? speck : '#ffffff', 0.05 + rnd() * 0.06);
  }
  for (let i = 0; i < 900; i++) {
    ctx.fillStyle = rgba(speck, 0.12 + rnd() * 0.35);
    ctx.beginPath();
    ctx.arc(rnd() * size, rnd() * size, 0.5 + rnd() * 1.5, 0, TAU);
    ctx.fill();
  }
  return c;
}

/* ---------- 2.5. Текстура-альфа для стеклянного клоша ---------- */

export function makeGlassAlphaCanvas() {
  const W = 256;
  const H = 256;
  const c = createCanvas(W, H);
  if (!c) return null;
  const ctx = c.getContext('2d');
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, 'rgb(76,76,76)');
  bg.addColorStop(0.35, 'rgb(38,38,38)');
  bg.addColorStop(0.75, 'rgb(24,24,24)');
  bg.addColorStop(1, 'rgb(48,48,48)');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  const streak = (u, width, top, bottom, strength) => {
    for (let y = 0; y < H; y += 4) {
      const t = clamp01((y - top * H) / ((bottom - top) * H));
      let a = 0;
      if (y >= top * H && y <= bottom * H) {
        a = Math.sin(t * Math.PI);
        a = a * a * strength;
      }
      const x = u * W;
      const g = ctx.createLinearGradient(x - width * W / 2, 0, x + width * W / 2, 0);
      g.addColorStop(0, 'rgba(255,255,255,0)');
      g.addColorStop(0.5, 'rgba(255,255,255,' + a.toFixed(3) + ')');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.fillRect(x - width * W / 2, y, width * W, 4);
    }
  };
  streak(0.115, 0.085, 0.16, 0.86, 0.76);
  streak(0.145, 0.022, 0.2, 0.8, 0.95);
  streak(0.44, 0.04, 0.3, 0.75, 0.5);
  streak(0.7, 0.07, 0.18, 0.82, 0.55);
  streak(0.84, 0.02, 0.3, 0.72, 0.45);

  // блик на макушке
  const topG = ctx.createLinearGradient(0, 0, 0, H * 0.16);
  topG.addColorStop(0, 'rgba(255,255,255,0.62)');
  topG.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = topG;
  ctx.fillRect(0, 0, W, H * 0.16);
  return c;
}
