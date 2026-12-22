/**
 * ============================================================================
 *  textures.js — процедурные текстуры для диорамы «Комната пекаря» (minihome)
 * ============================================================================
 *
 *  Тёплая ремесленная миниатюра / дорогой кукольный домик: вечерний свет,
 *  охра, терракота, крем, шалфей, тёмный орех и латунь. Всё рисуется на
 *  Canvas 2D при вызове createTextures(): без внешних файлов, картинок и сети.
 *  Генерация полностью детерминирована (mulberry32 + периодический value-noise
 *  с фиксированными seed), поэтому при каждом запуске получаются те же текстуры.
 *
 *  ---------------------------------------------------------------------------
 *  ЭКСПОРТ
 *  ---------------------------------------------------------------------------
 *    import { createTextures } from './textures.js';
 *    const tex = createTextures();          // синхронно, один раз при старте
 *
 *  Возвращается плоский объект со следующими ключами (все значения —
 *  THREE.CanvasTexture либо пары { map, bumpMap }):
 *
 *  ТАЙЛЯЩИЕСЯ ПОВЕРХНОСТИ — { map, bumpMap }, оба RepeatWrapping,
 *  размер color map 1024x1024 (гингем, лён, мешковина, лоза — 512x512):
 *    woodFloor   1024 + bump 512   дубовые доски пола, тёплый медово-ореховый;
 *                                  доски идут вдоль U (по X), 8 рядов, стыки,
 *                                  гвоздики; рассчитан на repeat ~ 2-3 по комнате.
 *    woodTable   1024 + bump 512   светлый ясень/дуб столешницы, 4 широкие доски,
 *                                  лёгкая присыпка мукой; repeat ~ 1.2-2.
 *    woodDark    1024 + bump 512   тёмный орех мебели / прилавка, repeat ~ 1-2.
 *    plaster     1024 + bump 512   кремовая штукатурка со следами мастерка;
 *                                  repeat ~ 1.5-2.5 на стены.
 *    brick       1024 + bump 512   старый терракотовый кирпич на светлом
 *                                  растворе, перевязка; repeat ~ 1.5-2.5.
 *    stone       1024 + bump 512   тёплый песчаник-плитняк (пода печи, пол
 *                                  у очага), 4x4 камня; repeat ~ 1-2.
 *    gingham      512 + bump 256   клетка терракота/крем (скатерти, салфетки,
 *                                  занавески); repeat ~ 1.5-4.
 *    linen        512 + bump 256   кремовый лён; repeat ~ 2-4.
 *    burlap       512 + bump 256   мешковина (мешки, подкладки корзин);
 *                                  repeat ~ 1-3.
 *    wicker       512 + bump 512   плетение корзины (лоза, «шахматка»);
 *                                  repeat ~ 1-3 в зависимости от размера.
 *
 *  ОТДЕЛЬНЫЕ КАРТИНКИ — сами THREE.CanvasTexture (ClampToEdgeWrapping):
 *    rug          1024x512  узкий винтажный коврик: терракота/шалфей/крем,
 *                           геометрические медальоны, полосы; без бахромы;
 *                           вешать на пол как plane 1.7 x 0.85 (или 2:1).
 *    chalkboard   1024x1280 портретная грифельная доска без рамки: мелом
 *                           «СВЕЖАЯ ВЫПЕЧКА» и меню с ценами; для стены/стойки.
 *    sign         1400x300  вывеска «ПЕКАРНЯ · ТЁПЛЫЙ УГОЛ»: кремовые буквы
 *                           на ПРОЗРАЧНОМ фоне; вешать на деревянную основу
 *                           (material.transparent = true, depthWrite = false
 *                           или alphaTest ~ 0.1; кремовый цвет уже в текстуре).
 *    windowDusk    768x1024 иллюстрированный вид с улочки на закате: черепичные
 *                           крыши, тёплые окна, дерево, фонарь; без рамы.
 *    windowNight   768x1024 тот же уголок улицы синей ночью: луна, звёзды,
 *                           тёплые окна и фонарь; без рамы.
 *    labels       объект из 8 CanvasTexture 256x256: кремовая бумага, тёмные
 *                 чернила, тонкий орнамент и пиктограмма:
 *                   flour «МУКА», rye «РЖАНАЯ МУКА», sugar «САХАР»,
 *                   cinnamon «КОРИЦА», oats «ОВСЯНКА», cookies «ПЕЧЕНЬЕ»,
 *                   honey «МЁД», milk «МОЛОКО».
 *                 Квадратные этикетки-наклейки: plane на мешке/банке/коробке,
 *                 repeat 1x1 (или atlas-раскладка по вашему усмотрению).
 *
 *  ДОПОЛНИТЕЛЬНЫЕ СПРАЙТЫ — CanvasTexture 256x256 с альфа-каналом
 *  (ClampToEdgeWrapping, sRGB). У всех прозрачные края:
 *    softGlow      тёплое радиальное свечение; AdditiveBlending, depthWrite=false;
 *                  tint через material.color, размер ~ 1.5-3.0.
 *    flourDust     облачко мучной пыли / пятно муки; NormalBlending, opacity
 *                  0.4-0.9; декаль на стол или частица пуфа.
 *    flame         язычок пламени (бело-жёлтое ядро, оранжевые края);
 *                  AdditiveBlending; анимировать scale/rotation.
 *    steam         мягкое облачко пара; NormalBlending, opacity 0.3-0.7.
 *    heart         сердечко-спрайт с мягким свечением (для «любви»/эмоций).
 *
 *  ---------------------------------------------------------------------------
 *  КАК ИСПОЛЬЗОВАТЬ
 *  ---------------------------------------------------------------------------
 *    const tex = createTextures();
 *
 *    // Тайл: map и bumpMap уже с RepeatWrapping; задаём repeat и bumpScale.
 *    const floorMap = tex.woodFloor.map;
 *    floorMap.repeat.set(2.2, 2.2);
 *    tex.woodFloor.bumpMap.repeat.copy(floorMap.repeat);
 *    const floorMat = new THREE.MeshStandardMaterial({
 *      map: tex.woodFloor.map,
 *      bumpMap: tex.woodFloor.bumpMap,
 *      bumpScale: 0.035,              // 0.02-0.05 — мягкая фактура
 *      roughness: 0.72,
 *      metalness: 0.0
 *    });
 *
 *    // Прозрачная вывеска:
 *    const signMat = new THREE.MeshBasicMaterial({
 *      map: tex.sign, transparent: true, depthWrite: false,
 *      toneMapped: false               // кремовые буквы останутся яркими
 *    });
 *
 *    // Свечение/искры:
 *    const glow = new THREE.Sprite(new THREE.SpriteMaterial({
 *      map: tex.softGlow, color: 0xffc98a, transparent: true,
 *      blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.8
 *    }));
 *
 *  ---------------------------------------------------------------------------
 *  ТЕХНИЧЕСКИЕ ДЕТАЛИ
 *  ---------------------------------------------------------------------------
 *  • Все color maps: THREE.CanvasTexture, colorSpace = THREE.SRGBColorSpace,
 *    anisotropy = 8. Bump maps: colorSpace = THREE.NoColorSpace (линейные
 *    данные высоты), anisotropy = 8. Для тайлов wrapS = wrapT = RepeatWrapping;
 *    для отдельных картинок и спрайтов — ClampToEdgeWrapping.
 *  • Bump-карты — не «шум», а карта высоты (светлее = выше): швы досок и
 *    кладки темнее, гребни мастерка и лоза светлее. Масштаб bumpScale
 *    подбирайте в диапазоне 0.015-0.06.
 *  • Цвета и текстуры — только Canvas 2D (document.createElement('canvas')):
 *    скрипт не обращается к сети, не грузит шрифты и изображения; системные
 *    шрифты с кириллицей (Georgia, Segoe Print/Palatino) имеют безопасные
 *    fallback-цепочки. createTextures() синхронен и занимает ~2-4 c; вызывайте
 *    его один раз и переиспользуйте результат (текстуры не нужно пересоздавать).
 *  • Для корректного вывода на экран с ColorManagement (по умолчанию в
 *    three 0.185) просто используйте текстуры как обычно: sRGB уже выставлен.
 *  • Память: все CanvasTexture держат canvas в texture.image; при размонтировании
 *    сцены вызывайте texture.dispose() для каждого значения (и map, и bumpMap).
 *  • Детерминизм: у каждой текстуры собственный seed; mulberry32 и
 *    периодический value-noise не используют Math.random() и время.
 *
 *  © minihome · процедурная графика без внешних ассетов
 * ============================================================================
 */

import * as THREE from 'three';

// ============================================================================
//  БАЗОВЫЕ УТИЛИТЫ
// ============================================================================

export const TAU = Math.PI * 2;
const ANISOTROPY = 8;
const RAMP_STEPS = 512;

export function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

export function clamp01(v) {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function smoothstep(e0, e1, x) {
  const t = clamp01((x - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
}

/** '#rrggbb' -> [r, g, b] (0..255). */
export function hex(h) {
  const s = h.charAt(0) === '#' ? h.slice(1) : h;
  return [
    parseInt(s.slice(0, 2), 16),
    parseInt(s.slice(2, 4), 16),
    parseInt(s.slice(4, 6), 16)
  ];
}

/** CSS rgba() из [r,g,b] (0..255) и альфы. Без шаблонных строк — код переносим. */
export function css(c, a) {
  const al = a === undefined ? 1 : a;
  return 'rgba(' + Math.round(c[0]) + ',' + Math.round(c[1]) + ',' + Math.round(c[2]) + ',' + al + ')';
}

/** '#rrggbb' + альфа -> CSS rgba(). */
function cssA(hexColor, a) {
  return css(hex(hexColor), a);
}

/** Смешать два hex-цвета (t=0 -> a, t=1 -> b) и вернуть CSS-строку. */
export function mixHex(a, b, t) {
  return css(mixRgb(hex(a), hex(b), t));
}

/** Осветлить (f > 0) или затемнить (f < 0) hex-цвет; вернуть CSS-строку. */
function shadeHex(h, f) {
  const c = hex(h);
  if (f >= 0) return css(mixRgb(c, [255, 243, 220], f));
  return css(mixRgb(c, [18, 12, 22], -f));
}

export function mixRgb(a, b, t) {
  return [
    a[0] + (b[0] - a[0]) * t,
    a[1] + (b[1] - a[1]) * t,
    a[2] + (b[2] - a[2]) * t
  ];
}

/** Детерминированный PRNG (mulberry32). Возвращает функцию () => [0, 1). */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Быстрый целочисленный хеш -> [0, 1). */
export function hashInt(a, b, c) {
  let h = Math.imul((a | 0) + 1, 374761393) ^ Math.imul((b | 0) + 1, 668265263) ^ Math.imul((c | 0) + 1, 2147483647);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h = h ^ (h >>> 16);
  return (h >>> 0) / 4294967296;
}

/**
 * Периодический value-noise: поля бесшовны на торе [0,1)x[0,1).
 * value(x, y, px, py) — шум с периодами px, py по осям.
 * fbm(u, v, px, py, octaves) — фрактальная сумма; все px*2^o, py*2^o целые,
 * поэтому результат периодичен по u и v с периодом 1.
 */
export function makePeriodicNoise(seed) {
  const s = (seed >>> 0) || 1;
  const cache = new Map();

  function hash(ix, iy) {
    let h = Math.imul(ix | 0, 0x27d4eb2d) ^ Math.imul(iy | 0, 0x165667b1) ^ Math.imul(s, 0x9e3779b1);
    h = Math.imul(h ^ (h >>> 15), 0x85ebca6b);
    h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
    h = h ^ (h >>> 16);
    return (h >>> 0) / 4294967296;
  }

  // Таблица случайных значений узлов решётки периода px x py.
  // Строится один раз на (px, py) и переиспользуется: без этого попиксельные
  // проходы (fbm вызывается миллионы раз) тратят основное время на хеши.
  function lattice(px, py) {
    const key = px * 1048576 + py;
    let tab = cache.get(key);
    if (tab) return tab;
    tab = new Float32Array(px * py);
    const sy = Math.imul(s, 0x9e3779b1);
    for (let y = 0; y < py; y++) {
      const row = y * px;
      const hy = Math.imul(y, 0x165667b1);
      for (let x = 0; x < px; x++) {
        let h = Math.imul(x, 0x27d4eb2d) ^ hy ^ sy;
        h = Math.imul(h ^ (h >>> 15), 0x85ebca6b);
        h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
        h = h ^ (h >>> 16);
        tab[row + x] = (h >>> 0) / 4294967296;
      }
    }
    cache.set(key, tab);
    return tab;
  }

  function value(x, y, px, py) {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const tx = x - ix;
    const ty = y - iy;
    const ux = tx * tx * (3 - 2 * tx);
    const uy = ty * ty * (3 - 2 * ty);
    let x0 = ix % px;
    if (x0 < 0) x0 += px;
    let y0 = iy % py;
    if (y0 < 0) y0 += py;
    const x1 = x0 + 1 === px ? 0 : x0 + 1;
    const y1 = y0 + 1 === py ? 0 : y0 + 1;
    const tab = lattice(px, py);
    const r0 = y0 * px;
    const r1 = y1 * px;
    const a = tab[r0 + x0];
    const b = tab[r0 + x1];
    const c = tab[r1 + x0];
    const d = tab[r1 + x1];
    return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
  }

  function fbm(u, v, px, py, octaves, gain) {
    const g = gain === undefined ? 0.5 : gain;
    const n = octaves || 4;
    let amp = 1;
    let sum = 0;
    let norm = 0;
    let fx = px;
    let fy = py;
    let X = u * px;
    let Y = v * py;
    for (let o = 0; o < n; o++) {
      const ix = Math.floor(X);
      const iy = Math.floor(Y);
      const tx = X - ix;
      const ty = Y - iy;
      const ux = tx * tx * (3 - 2 * tx);
      const uy = ty * ty * (3 - 2 * ty);
      let x0 = ix;
      if (x0 < 0 || x0 >= fx) {
        x0 %= fx;
        if (x0 < 0) x0 += fx;
      }
      let y0 = iy;
      if (y0 < 0 || y0 >= fy) {
        y0 %= fy;
        if (y0 < 0) y0 += fy;
      }
      const x1 = x0 + 1 === fx ? 0 : x0 + 1;
      const y1 = y0 + 1 === fy ? 0 : y0 + 1;
      const tab = lattice(fx, fy);
      const r0 = y0 * fx;
      const r1 = y1 * fx;
      const a = tab[r0 + x0];
      const b = tab[r0 + x1];
      const c = tab[r1 + x0];
      const d = tab[r1 + x1];
      sum += amp * (a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy);
      norm += amp;
      amp *= g;
      fx *= 2;
      fy *= 2;
      X *= 2;
      Y *= 2;
    }
    return sum / norm;
  }

  return { hash: hash, value: value, fbm: fbm };
}

/** Собрать LUT-палитру из остановок [[позиция 0..1, '#hex'], ...]. */
export function buildRamp(stops) {
  const lut = new Float32Array(RAMP_STEPS * 3);
  const cols = stops.map(function (s) { return [s[0], hex(s[1])]; });
  for (let i = 0; i < RAMP_STEPS; i++) {
    const t = i / (RAMP_STEPS - 1);
    let k = 0;
    while (k < cols.length - 2 && t > cols[k + 1][0]) k++;
    const a = cols[k];
    const b = cols[k + 1];
    const f = b[0] === a[0] ? 0 : clamp01((t - a[0]) / (b[0] - a[0]));
    lut[i * 3] = a[1][0] + (b[1][0] - a[1][0]) * f;
    lut[i * 3 + 1] = a[1][1] + (b[1][1] - a[1][1]) * f;
    lut[i * 3 + 2] = a[1][2] + (b[1][2] - a[1][2]) * f;
  }
  return lut;
}

/** Взять цвет из LUT в out[0..2]. */
export function sampleRamp(lut, t, out) {
  const f = clamp01(t) * (RAMP_STEPS - 1);
  const i = Math.floor(f);
  const j = Math.min(RAMP_STEPS - 1, i + 1);
  const k = f - i;
  const a = i * 3;
  const b = j * 3;
  out[0] = lut[a] + (lut[b] - lut[a]) * k;
  out[1] = lut[a + 1] + (lut[b + 1] - lut[a + 1]) * k;
  out[2] = lut[a + 2] + (lut[b + 2] - lut[a + 2]) * k;
}

// ============================================================================
//  CANVAS / THREE ХЕЛПЕРЫ
// ============================================================================

export function makeCanvas(w, h) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  return canvas;
}

/**
 * Залить canvas попиксельно. fn(u, v, x, y, out, W, H) заполняет out[0..3]
 * значениями 0..255. u, v — центр пикселя в [0, 1).
 */
export function paintPixels(canvas, fn) {
  const W = canvas.width;
  const H = canvas.height;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(W, H);
  const data = img.data;
  const out = new Float32Array(4);
  let idx = 0;
  for (let y = 0; y < H; y++) {
    const v = (y + 0.5) / H;
    for (let x = 0; x < W; x++, idx += 4) {
      out[0] = 0; out[1] = 0; out[2] = 0; out[3] = 255;
      fn((x + 0.5) / W, v, x, y, out, W, H);
      data[idx] = out[0];
      data[idx + 1] = out[1];
      data[idx + 2] = out[2];
      data[idx + 3] = out[3];
    }
  }
  ctx.putImageData(img, 0, 0);
  return ctx;
}

/** Обёртка для THREE.CanvasTexture: sRGB/linear, анизотропия 8, wrap. */
export function toTexture(canvas, color, repeat) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = color === false ? THREE.NoColorSpace : THREE.SRGBColorSpace;
  tex.anisotropy = ANISOTROPY;
  tex.wrapS = tex.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}

/** Пара { map, bumpMap } для тайлящейся поверхности. */
export function makeTile(colorCanvas, bumpCanvas) {
  return {
    map: toTexture(colorCanvas, true, true),
    bumpMap: toTexture(bumpCanvas, false, true)
  };
}

/** Сдвиги для бесшовной отрисовки кистями/дугами через край тайла. */
export const WRAP_OFFSETS = [
  [0, 0], [-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, -1], [-1, 1], [1, 1]
];

// ============================================================================
//  ДЕРЕВО (пол, столешница, тёмный орех)
// ============================================================================

/**
 * Сгенерировать доски для каждого ряда. Все координаты нормированы [0,1):
 * доска может «перетекать» через край тайла, поэтому швы бесшовны.
 */
function makeBoards(rows, rnd, minLen, maxLen, tintRange, rowTintRange) {
  const boardsByRow = [];
  const rowTints = [];
  for (let r = 0; r < rows; r++) {
    rowTints.push((rnd() * 2 - 1) * rowTintRange);
    const arr = [];
    let pos = rnd();
    let covered = 0;
    let guard = 0;
    while (covered < 1 - 1e-6 && guard++ < 24) {
      let len = minLen + (maxLen - minLen) * rnd();
      const remain = 1 - covered;
      if (len >= remain - minLen * 0.6) len = remain;
      len = Math.min(len, remain);
      arr.push({
        start: ((pos % 1) + 1) % 1,
        len: len,
        tint: (rnd() * 2 - 1) * tintRange,
        warm: rnd() * 2 - 1,
        phase: Math.floor(rnd() * 67)
      });
      pos += len;
      covered += len;
    }
    boardsByRow.push(arr);
  }
  return { boardsByRow: boardsByRow, rowTints: rowTints };
}

function drawNail(ctx, x, y, r) {
  const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r * 1.15);
  g.addColorStop(0, '#c9a877');
  g.addColorStop(0.35, '#7a5a3a');
  g.addColorStop(0.8, '#3a281b');
  g.addColorStop(1, 'rgba(40,26,16,0.92)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = 'rgba(30,18,10,0.55)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,230,190,0.5)';
  ctx.beginPath();
  ctx.arc(x - r * 0.35, y - r * 0.35, r * 0.26, 0, TAU);
  ctx.fill();
}

/**
 * Процедурное дерево: цвет + bump. Бесшовно по обеим осям.
 * cfg: seed, rows, size, bumpSize, rampStops, minLen, maxLen, tintRange,
 * rowTintRange, coarseAmp, fineAmp, hairAmp, warpAmp, warp2Amp, grain
 * ([[px,py,oct],[px,py,oct],[px,py,oct]]), warmTint, knotCount, knotStrength,
 * seamWidth, seamColor, seamAlpha, bevelLight, flour, nails, grainBump.
 */
export function buildWood(cfg) {
  const size = cfg.size || 1024;
  const bumpSize = cfg.bumpSize || 512;
  const seed = cfg.seed;
  const rows = cfg.rows || 4;
  const rnd = mulberry32(seed);

  const minLen = cfg.minLen === undefined ? 0.3 : cfg.minLen;
  const maxLen = cfg.maxLen === undefined ? 0.7 : cfg.maxLen;
  const tintRange = cfg.tintRange === undefined ? 0.07 : cfg.tintRange;
  const rowTintRange = cfg.rowTintRange === undefined ? 0.025 : cfg.rowTintRange;
  const gen = makeBoards(rows, rnd, minLen, maxLen, tintRange, rowTintRange);
  const boardsByRow = gen.boardsByRow;
  const rowTints = gen.rowTints;

  const ramp = buildRamp(cfg.rampStops);
  const coarseAmp = cfg.coarseAmp === undefined ? 1.15 : cfg.coarseAmp;
  const fineAmp = cfg.fineAmp === undefined ? 0.9 : cfg.fineAmp;
  const hairAmp = cfg.hairAmp === undefined ? 0.36 : cfg.hairAmp;
  const warpAmp = cfg.warpAmp === undefined ? 0.1 : cfg.warpAmp;
  const warp2Amp = cfg.warp2Amp === undefined ? 0.032 : cfg.warp2Amp;
  const grain = cfg.grain || [[2, 8, 3], [3, 36, 4], [2, 88, 3]];
  const warmTint = cfg.warmTint === undefined ? 0.035 : cfg.warmTint;
  const seamWidth = cfg.seamWidth === undefined ? 2.1 : cfg.seamWidth;
  const seamRgb = hex(cfg.seamColor || '#3a2416');
  const seamAlpha = cfg.seamAlpha === undefined ? 0.88 : cfg.seamAlpha;
  const bevelLight = cfg.bevelLight === undefined ? 0.09 : cfg.bevelLight;
  const flour = cfg.flour || 0;
  const grainBump = cfg.grainBump === undefined ? 0.85 : cfg.grainBump;
  const knotStrength = cfg.knotStrength === undefined ? 1 : cfg.knotStrength;

  // Узлы дерева: позиции не зависят от разрешения (нормированные координаты).
  const knots = [];
  const knotCount = cfg.knotCount || 0;
  for (let i = 0; i < knotCount; i++) {
    const r = Math.floor(rnd() * rows);
    const rowBoards = boardsByRow[r];
    const b = rowBoards[Math.floor(rnd() * rowBoards.length)];
    const rx = lerp(0.026, 0.046, rnd());
    knots.push({
      x: b.start + b.len * lerp(0.28, 0.72, rnd()),
      y: (r + lerp(0.36, 0.64, rnd())) / rows,
      rx: rx,
      ry: rx * lerp(0.34, 0.56, rnd()),
      strength: lerp(0.75, 1.2, rnd()) * knotStrength
    });
  }

  const nWarp = makePeriodicNoise(seed + 11);
  const nWarp2 = makePeriodicNoise(seed + 23);
  const nCoarse = makePeriodicNoise(seed + 37);
  const nFine = makePeriodicNoise(seed + 53);
  const nHair = makePeriodicNoise(seed + 71);
  const nDust = makePeriodicNoise(seed + 89);
  const nDust2 = makePeriodicNoise(seed + 97);
  const rgbTmp = new Float32Array(3);

  function woodPixel(u, v, W, H, bump, out) {
    const row = Math.min(rows - 1, Math.floor(v * rows));
    const rowBoards = boardsByRow[row];
    let board = rowBoards[0];
    let jointD = 1e9;
    for (let i = 0; i < rowBoards.length; i++) {
      const b = rowBoards[i];
      let lu = u - b.start;
      lu -= Math.floor(lu);
      if (lu < b.len) {
        board = b;
        jointD = Math.min(lu, b.len - lu);
        break;
      }
    }
    const fy = v * rows - row;
    const rowDistPx = Math.min(fy, 1 - fy) * (H / rows);
    const jointDistPx = jointD * W;
    const sd = Math.min(rowDistPx, jointDistPx);
    const scale = W / size;
    const seamW = seamWidth * scale;
    const seam = 1 - smoothstep(seamW * 0.35, seamW, sd);
    const bevel = smoothstep(seamW * 0.9, seamW * 1.45, sd) * (1 - smoothstep(seamW * 1.45, seamW * 2.7, sd));

    // Зерно: вытянутые вдоль X полосы с медленным изгибом.
    const vBase = v + board.phase;
    const w1 = nWarp.fbm(u, vBase, 2, 3, 2) - 0.5;
    const w2 = nWarp2.fbm(u, vBase, 3, 7, 1) - 0.5;
    const vg = v + board.phase + w1 * warpAmp + w2 * warp2Amp;
    const coarse = nCoarse.fbm(u, vg, grain[0][0], grain[0][1], 2) - 0.5;
    const fine = nFine.fbm(u, vg, grain[1][0], grain[1][1], bump ? 2 : 3) - 0.5;
    let hair = 0;
    if (!bump) hair = nHair.fbm(u, vg, grain[2][0], grain[2][1], 2) - 0.5;

    let tone = 0.5 + coarse * coarseAmp + fine * fineAmp + hair * hairAmp + board.tint + rowTints[row];
    tone += bevel * bevelLight;

    // Узлы: тёмное ядро и концентрические кольца, слегка «съедающие» тон.
    for (let k = 0; k < knots.length; k++) {
      const kn = knots[k];
      let dx = u - kn.x;
      dx -= Math.round(dx);
      let dy = v - kn.y;
      dy -= Math.round(dy);
      const rr = Math.sqrt((dx / kn.rx) * (dx / kn.rx) + (dy / kn.ry) * (dy / kn.ry));
      if (rr < 2.4) {
        const fall = Math.exp(-rr * rr * 1.35);
        const ring = 0.5 + 0.5 * Math.cos(rr * 11 + (fine + 0.5) * 3);
        tone -= fall * (0.15 + 0.14 * ring) * kn.strength;
      }
    }

    if (bump) {
      let h = 0.56 + (tone - 0.5) * grainBump + fine * 0.5 - seam * 0.62 + bevel * 0.12;
      h = clamp01(h) * 255;
      out[0] = h; out[1] = h; out[2] = h; out[3] = 255;
      return;
    }

    sampleRamp(ramp, tone, rgbTmp);
    let r = rgbTmp[0], g = rgbTmp[1], b = rgbTmp[2];

    // Тёплый/холодный подтон конкретной доски.
    const warm = board.warm * warmTint;
    r *= 1 + warm;
    g *= 1 + warm * 0.35;
    b *= 1 - warm * 0.8;

    // Затемнение шва (стык досок / продольная щель).
    if (seam > 0.001) {
      const k = seam * seamAlpha;
      r = lerp(r, seamRgb[0], k);
      g = lerp(g, seamRgb[1], k);
      b = lerp(b, seamRgb[2], k);
    }

    // Лёгкая присыпка мукой (только столешница).
    if (flour > 0) {
      const dn = nDust.fbm(u, v, 2, 2, 3);
      const dn2 = nDust2.fbm(u, v, 9, 9, 2);
      const patch = smoothstep(0.57, 0.75, dn * 0.72 + dn2 * 0.28);
      const specks = smoothstep(0.66, 0.82, dn2) * 0.5;
      const fa = clamp01(patch * 0.62 + specks * 0.3) * flour;
      r = lerp(r, 247, fa);
      g = lerp(g, 239, fa);
      b = lerp(b, 224, fa);
    }

    out[0] = r; out[1] = g; out[2] = b; out[3] = 255;
  }

  const mapCanvas = makeCanvas(size, size);
  paintPixels(mapCanvas, function (u, v, x, y, out, W, H) {
    woodPixel(u, v, W, H, false, out);
  });

  if (cfg.nails) {
    const c = mapCanvas.getContext('2d');
    const rowH = size / rows;
    for (let r = 0; r < rows; r++) {
      const rowBoards = boardsByRow[r];
      for (let i = 0; i < rowBoards.length; i++) {
        const b = rowBoards[i];
        const inset = 14 / size;
        const ends = [b.start + inset, b.start + b.len - inset];
        for (let e = 0; e < 2; e++) {
          const nx = (((ends[e] % 1) + 1) % 1) * size;
          for (let n = 0; n < 2; n++) {
            const ny = (r + (n === 0 ? 0.23 : 0.77)) * rowH + (rnd() - 0.5) * 4;
            drawNail(c, nx + (rnd() - 0.5) * 2, ny, lerp(2.15, 2.75, rnd()));
          }
        }
      }
    }
  }

  const bumpCanvas = makeCanvas(bumpSize, bumpSize);
  paintPixels(bumpCanvas, function (u, v, x, y, out, W, H) {
    woodPixel(u, v, W, H, true, out);
  });

  return makeTile(mapCanvas, bumpCanvas);
}
