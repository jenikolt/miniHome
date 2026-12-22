/**
 * fabrics-rug.js — ткани и лоза (gingham, linen, burlap, wicker), текстовые
 * хелперы с кириллицей и ручным трекингом, а также винтажный коврик rug.
 * Текстовые хелперы экспортируются для labels.js и signage.js.
 */

import {
  TAU, clamp, clamp01, lerp, smoothstep, mulberry32, hashInt, makePeriodicNoise,
  buildRamp, sampleRamp, makeCanvas, paintPixels, makeTile, toTexture, WRAP_OFFSETS
} from './core-wood.js';

// ============================================================================
//  ТКАНИ И ЛОЗА: gingham, linen, burlap, wicker
// ============================================================================

export function buildGingham(seed) {
  const S = 512;
  const BS = 256;
  const seed0 = seed || 0x61A9;
  const PERIODS = 4; // 4 полосы на тайл
  const THREADS = 96;
  const nWarp = makePeriodicNoise(seed0 + 1);
  const nWeft = makePeriodicNoise(seed0 + 2);
  const nFuzz = makePeriodicNoise(seed0 + 3);
  const nYarn = makePeriodicNoise(seed0 + 4);
  const cream = [242, 229, 204];
  const terra = [188, 92, 60];
  const w = 0.034;

  function ginghamPixel(u, v, W, H, bump, out) {
    const warpX = (nWarp.fbm(u, v, 3, 2, 1) - 0.5) * 0.012;
    const warpY = (nWeft.fbm(u, v, 2, 3, 1) - 0.5) * 0.012;
    const fx = (((u + warpX) * PERIODS) % 1 + 1) % 1;
    const fy = (((v + warpY) * PERIODS) % 1 + 1) % 1;
    const bx = 1 - smoothstep(0.5 - w, 0.5 + w, fx) + smoothstep(1 - w, 1 + w, fx);
    const by = 1 - smoothstep(0.5 - w, 0.5 + w, fy) + smoothstep(1 - w, 1 + w, fy);

    const cw = Math.cos(TAU * u * THREADS);
    const ch = Math.cos(TAU * v * THREADS);

    if (bump) {
      const fuzz = nFuzz.fbm(u, v, 52, 52, 1) - 0.5;
      let h = 0.5 + 0.17 * cw + 0.17 * ch + 0.09 * cw * ch + fuzz * 0.06;
      h = clamp01(h) * 255;
      out[0] = h; out[1] = h; out[2] = h; out[3] = 255;
      return;
    }

    // Двухслойное перекрытие полос: крем -> терракота -> глубокая терракота.
    let r = cream[0], g = cream[1], b = cream[2];
    const amtV = 0.44 * bx;
    r = lerp(r, terra[0], amtV); g = lerp(g, terra[1], amtV); b = lerp(b, terra[2], amtV);
    const amtH = 0.44 * by;
    r = lerp(r, terra[0], amtH); g = lerp(g, terra[1], amtH); b = lerp(b, terra[2], amtH);

    const fuzz = nFuzz.fbm(u, v, 44, 44, 1) - 0.5;
    const yarn = (nYarn.fbm(u, v, 80, 3, 1) - 0.5) * 0.045 + (nYarn.fbm(u, v, 3, 80, 1) - 0.5) * 0.045;
    const shade = 1 + 0.055 * cw + 0.055 * ch + fuzz * 0.11 + yarn;
    out[0] = clamp(r * shade, 0, 255);
    out[1] = clamp(g * shade, 0, 255);
    out[2] = clamp(b * shade, 0, 255);
    out[3] = 255;
  }

  const mapCanvas = makeCanvas(S, S);
  paintPixels(mapCanvas, function (u, v, x, y, out, W, H) {
    ginghamPixel(u, v, W, H, false, out);
  });
  const bumpCanvas = makeCanvas(BS, BS);
  paintPixels(bumpCanvas, function (u, v, x, y, out, W, H) {
    ginghamPixel(u, v, W, H, true, out);
  });
  return makeTile(mapCanvas, bumpCanvas);
}

export function buildLinen(seed) {
  const S = 512;
  const BS = 256;
  const seed0 = seed || 0x11E9;
  const TH = 72; // нитей основы/утка на тайл (полотняное переплетение)
  const nSlub = makePeriodicNoise(seed0 + 1);
  const nWarpSlub = makePeriodicNoise(seed0 + 2);
  const nFuzz = makePeriodicNoise(seed0 + 3);
  const nFleck = makePeriodicNoise(seed0 + 4);
  const ramp = buildRamp([
    [0, '#bfab84'], [0.25, '#d6c4a0'], [0.5, '#e7d7b7'], [0.75, '#f1e4ca'], [1, '#fcf6e6']
  ]);
  const rgbTmp = new Float32Array(3);
  const gapCol = [168, 150, 122];

  function linenPixel(u, v, W, H, bump, out) {
    // Лёгкая волнистость нитей.
    const wobU = (nWarpSlub.fbm(u, v, 3, 11, 1) - 0.5) * 0.012;
    const wobV = (nSlub.fbm(u, v, 11, 3, 1) - 0.5) * 0.012;
    const gx = (u + wobU) * TH;
    const gy = (v + wobV) * TH;
    const ix = ((Math.floor(gx) % TH) + TH) % TH;
    const iy = ((Math.floor(gy) % TH) + TH) % TH;
    const fx = gx - Math.floor(gx);
    const fy = gy - Math.floor(gy);
    const warpTop = ((ix + iy) & 1) === 0;
    const halfW = 0.45;
    const qx = Math.abs(fx - 0.5) / halfW;
    const qy = Math.abs(fy - 0.5) / halfW;
    const profX = qx < 1 ? Math.sqrt(1 - qx * qx) : 0;
    const profY = qy < 1 ? Math.sqrt(1 - qy * qy) : 0;
    const riseX = 0.56 + 0.44 * Math.pow(Math.sin(Math.PI * clamp01(fx)), 0.5);
    const riseY = 0.56 + 0.44 * Math.pow(Math.sin(Math.PI * clamp01(fy)), 0.5);
    const topProf = warpTop ? profX * riseY : profY * riseX;
    const underProf = warpTop ? profY * riseX : profX * riseY;
    // Утолщения-слобы вдоль нити (уток — вдоль X, основа — вдоль Y).
    const slub = warpTop ? (nWarpSlub.fbm(u, v, 2, 22, 2) - 0.5) : (nSlub.fbm(u, v, 22, 2, 2) - 0.5);
    const subSlub = warpTop ? (nSlub.fbm(u, v, 5, 38, 1) - 0.5) : (nWarpSlub.fbm(u, v, 38, 5, 1) - 0.5);
    const fuzz = nFuzz.fbm(u, v, 54, 54, 1) - 0.5;
    const fleck = smoothstep(0.82, 0.94, nFleck.fbm(u, v, 70, 70, 1));
    const topTone = warpTop ? hashInt(ix, 7, 211) : hashInt(iy, 11, 307);
    const underTone = warpTop ? hashInt(iy, 19, 601) : hashInt(ix, 23, 701);
    const warm = warpTop ? 0.028 : -0.018;

    if (bump) {
      const h = clamp01(0.16 + underProf * 0.24 + topProf * (0.46 + 0.16 * smoothstep(-0.3, 0.3, slub)) + fuzz * 0.03 - fleck * 0.04) * 255;
      out[0] = h; out[1] = h; out[2] = h; out[3] = 255;
      return;
    }

    // Верхняя нить.
    const topToneV = 0.56 + (topTone - 0.5) * 0.2 + slub * 0.72 + subSlub * 0.26 + warm + fuzz * 0.07;
    sampleRamp(ramp, topToneV, rgbTmp);
    const shadeTop = 0.72 + 0.36 * Math.pow(topProf, 0.58);
    const tr = rgbTmp[0] * shadeTop * (1 + warm);
    const tg = rgbTmp[1] * shadeTop;
    const tb = rgbTmp[2] * shadeTop * (1 - warm * 0.8);
    // Нижняя (уходящая под) нить — темнее и мягче.
    const underToneV = 0.4 + (underTone - 0.5) * 0.14 + slub * 0.42 + fuzz * 0.05;
    sampleRamp(ramp, underToneV, rgbTmp);
    const shadeU = 0.62 + 0.2 * underProf;
    const ur = rgbTmp[0] * shadeU;
    const ug = rgbTmp[1] * shadeU;
    const ub = rgbTmp[2] * shadeU;

    const covT = smoothstep(0.03, 0.3, topProf);
    const covU = smoothstep(0.03, 0.32, underProf);
    let r = gapCol[0];
    let g = gapCol[1];
    let b = gapCol[2];
    r = lerp(r, ur, covU);
    g = lerp(g, ug, covU);
    b = lerp(b, ub, covU);
    r = lerp(r, tr, covT);
    g = lerp(g, tg, covT);
    b = lerp(b, tb, covT);
    // Тонкие тёмные волокна и светлые узелки-слобы.
    const fk = 1 - fleck * 0.3 + fuzz * 0.12;
    r = clamp(r * fk, 0, 255);
    g = clamp(g * fk, 0, 255);
    b = clamp(b * fk, 0, 255);
    const nub = smoothstep(0.76, 0.9, nWarpSlub.fbm(u, v, 6, 34, 1)) * covT;
    r = lerp(r, 250, nub * 0.2);
    g = lerp(g, 244, nub * 0.2);
    b = lerp(b, 230, nub * 0.2);
    out[0] = r; out[1] = g; out[2] = b; out[3] = 255;
  }

  const mapCanvas = makeCanvas(S, S);
  paintPixels(mapCanvas, function (u, v, x, y, out, W, H) {
    linenPixel(u, v, W, H, false, out);
  });
  const bumpCanvas = makeCanvas(BS, BS);
  paintPixels(bumpCanvas, function (u, v, x, y, out, W, H) {
    linenPixel(u, v, W, H, true, out);
  });
  return makeTile(mapCanvas, bumpCanvas);
}

export function buildBurlap(seed) {
  const S = 512;
  const BS = 256;
  const seed0 = seed || 0xB011A;
  const TH = 16; // нитей на тайл
  const rnd = mulberry32(seed0);
  const nWob = makePeriodicNoise(seed0 + 1);
  const nSlub = makePeriodicNoise(seed0 + 2);
  const nFuzz = makePeriodicNoise(seed0 + 3);
  const ramp = buildRamp([
    [0, '#514234'], [0.28, '#7b6a52'], [0.52, '#9c886b'], [0.76, '#bca688'], [1, '#d2bfa2']
  ]);
  const rgbTmp = new Float32Array(3);
  const gap = [56, 45, 33];

  function yarnColor(ix, iy, along, isWarp) {
    // Индивидуальный оттенок каждой нити + продольные утолщения.
    const h1 = hashInt(ix, iy, isWarp ? 17 : 31);
    const h2 = hashInt(ix, iy, isWarp ? 43 : 59);
    return { h1: h1, h2: h2 };
  }

  function burlapPixel(u, v, W, H, bump, out) {
    const wobU = (nWob.fbm(u, v, 4, 8, 1) - 0.5) * 0.34;
    const wobV = (nWob.fbm(u, v, 8, 4, 1) - 0.5) * 0.34;
    const gu = u * TH + wobU;
    const gv = v * TH + wobV;
    const ix = ((Math.floor(gu) % TH) + TH) % TH;
    const iy = ((Math.floor(gv) % TH) + TH) % TH;
    const fx = gu - Math.floor(gu);
    const fy = gv - Math.floor(gv);
    const warpTop = ((ix + iy) & 1) === 0;

    // Профиль поперечника нити (полуширина 0.37 периода) и «погружение»
    // к краям ячейки, где нить уходит под соседнюю.
    const halfW = 0.37;
    const dx = (fx - 0.5) / halfW;
    const dy = (fy - 0.5) / halfW;
    const profX = dx >= -1 && dx <= 1 ? Math.sqrt(1 - dx * dx) : 0;
    const profY = dy >= -1 && dy <= 1 ? Math.sqrt(1 - dy * dy) : 0;
    const riseX = 0.6 + 0.4 * Math.pow(Math.sin(Math.PI * clamp01(fx)), 0.55);
    const riseY = 0.6 + 0.4 * Math.pow(Math.sin(Math.PI * clamp01(fy)), 0.55);
    const topWarp = warpTop;
    const profTop = (topWarp ? profX * riseY : profY * riseX);
    const topIsWarp = topWarp;

    const slub = nSlub.fbm(u, v, 3, 20, 1) - 0.5;
    const fuzz = nFuzz.fbm(u, v, 40, 40, 1) - 0.5;
    const tx = topIsWarp ? ix : ix;
    const ty = topIsWarp ? iy : iy;
    const hh = topIsWarp ? hashInt(ix, 7, 101) : hashInt(iy, 13, 211);
    const hh2 = topIsWarp ? hashInt(iy, 5, 307) : hashInt(ix, 11, 409);
    const yarnTone = 0.52 + (hh - 0.5) * 0.42 + (hh2 - 0.5) * 0.2 + slub * 0.42;

    if (bump) {
      let h = 0.055 + profTop * 0.62 + (riseX + riseY - 1.4) * 0.12 + fuzz * 0.05;
      if (profTop < 0.02) h = 0.04 + fuzz * 0.03;
      h = clamp01(h) * 255;
      out[0] = h; out[1] = h; out[2] = h; out[3] = 255;
      return;
    }

    sampleRamp(ramp, yarnTone, rgbTmp);
    // Скругление нити: центр светлее, края в тени; блик по гребню.
    const shade = 0.56 + 0.48 * Math.pow(profTop, 0.62) + Math.pow(profTop, 3.2) * 0.11;
    let r = rgbTmp[0] * shade;
    let g = rgbTmp[1] * shade;
    let b = rgbTmp[2] * shade;
    // Тонкие продольные волокна джута.
    const fiber = topIsWarp
      ? (nSlub.fbm(u, v, 40, 3, 1) - 0.5)
      : (nSlub.fbm(u, v, 3, 40, 1) - 0.5);
    const fk = 1 + fiber * 0.72 + fuzz * 0.2;
    r *= fk; g *= fk; b *= fk;
    // Тёмные просветы между нитями.
    const cov = smoothstep(0.02, 0.24, profTop);
    r = lerp(gap[0], r, cov);
    g = lerp(gap[1], g, cov);
    b = lerp(gap[2], b, cov);
    out[0] = r; out[1] = g; out[2] = b; out[3] = 255;
  }

  const mapCanvas = makeCanvas(S, S);
  paintPixels(mapCanvas, function (u, v, x, y, out, W, H) {
    burlapPixel(u, v, W, H, false, out);
  });
  // Отдельные торчащие волокна джута (рисуем кистью с обёрткой через край).
  const c = mapCanvas.getContext('2d');
  c.save();
  c.lineCap = 'round';
  for (let i = 0; i < 260; i++) {
    const x0 = rnd() * S;
    const y0 = rnd() * S;
    const len = lerp(7, 26, rnd());
    const ang = rnd() * TAU;
    const curl = (rnd() - 0.5) * 0.9;
    const light = rnd() < 0.6;
    c.strokeStyle = light
      ? 'rgba(226,212,186,' + lerp(0.14, 0.36, rnd()).toFixed(3) + ')'
      : 'rgba(56,44,32,' + lerp(0.14, 0.34, rnd()).toFixed(3) + ')';
    c.lineWidth = lerp(0.7, 1.6, rnd());
    for (let k = 0; k < WRAP_OFFSETS.length; k++) {
      const ox = WRAP_OFFSETS[k][0] * S;
      const oy = WRAP_OFFSETS[k][1] * S;
      c.beginPath();
      c.moveTo(x0 + ox, y0 + oy);
      c.quadraticCurveTo(
        x0 + ox + Math.cos(ang + curl) * len * 0.5,
        y0 + oy + Math.sin(ang + curl) * len * 0.5,
        x0 + ox + Math.cos(ang) * len,
        y0 + oy + Math.sin(ang) * len
      );
      c.stroke();
    }
  }
  c.restore();

  const bumpCanvas = makeCanvas(BS, BS);
  paintPixels(bumpCanvas, function (u, v, x, y, out, W, H) {
    burlapPixel(u, v, W, H, true, out);
  });
  return makeTile(mapCanvas, bumpCanvas);
}

export function buildWicker(seed) {
  const S = 512;
  const BS = 512;
  const seed0 = seed || 0x71C4E;
  const N = 8; // 8x8 переплетений на тайл
  const nFiberH = makePeriodicNoise(seed0 + 1);
  const nFiberV = makePeriodicNoise(seed0 + 2);
  const nWob = makePeriodicNoise(seed0 + 3);
  const nGrain = makePeriodicNoise(seed0 + 4);
  const hRamp = buildRamp([
    [0, '#6f4523'], [0.25, '#9b6a38'], [0.5, '#bd8b4f'], [0.72, '#d3a769'], [0.9, '#e8c78d'], [1, '#f5dfb0']
  ]);
  const vRamp = buildRamp([
    [0, '#5f3a1e'], [0.25, '#83562d'], [0.5, '#a4703a'], [0.72, '#bb8448'], [0.9, '#d2a268'], [1, '#e8c188']
  ]);
  const gapCol = [52, 32, 18];
  const rgbTmp = new Float32Array(3);

  function wickerPixel(u, v, W, H, bump, out) {
    // Лёгкая ручная «волна» прутьев.
    const wobU = (nWob.fbm(u, v, 3, 5, 1) - 0.5) * 0.018;
    const wobV = (nWob.fbm(u, v, 5, 3, 1) - 0.5) * 0.018;
    const gx = (u + wobU) * N;
    const gy = (v + wobV) * N;
    const ix = ((Math.floor(gx) % N) + N) % N;
    const iy = ((Math.floor(gy) % N) + N) % N;
    const fx = gx - Math.floor(gx);
    const fy = gy - Math.floor(gy);
    const horizTop = ((ix + iy) & 1) === 0;

    // Полуширина прута и его высота вдоль ячейки.
    const hw = 0.37;
    const qx = Math.abs(fx - 0.5) / hw;
    const qy = Math.abs(fy - 0.5) / hw;
    const profX = qx < 1 ? Math.sqrt(1 - qx * qx) : 0;
    const profY = qy < 1 ? Math.sqrt(1 - qy * qy) : 0;
    const alongX = Math.pow(Math.sin(Math.PI * clamp01(fx)), 0.42);
    const alongY = Math.pow(Math.sin(Math.PI * clamp01(fy)), 0.42);

    const topH = horizTop ? profY * alongX : profX * alongY;
    const botH = horizTop ? profX * alongY : profY * alongX;
    const covTop = smoothstep(0.03, 0.2, topH);
    const covBot = smoothstep(0.03, 0.24, botH);

    const cellTone = hashInt(horizTop ? ix : iy, horizTop ? iy : ix, 503);
    const rowToneH = hashInt(iy, 71, 97);
    const colToneV = hashInt(ix, 37, 83);
    const grain = nGrain.fbm(u, v, 36, 36, 1) - 0.5;

    if (bump) {
      const gapH = 0.06 + grain * 0.03;
      const botHgt = 0.2 + botH * 0.3;
      const topHgt = 0.5 + topH * 0.46 + alongX * 0.02;
      let h = gapH;
      h = lerp(h, botHgt, covBot);
      h = lerp(h, topHgt, covTop);
      h = clamp01(h + grain * 0.03) * 255;
      out[0] = h; out[1] = h; out[2] = h; out[3] = 255;
      return;
    }

    // --- Нижний (уходящий под) прут ---
    const botWarp = !horizTop;
    const botTone = 0.48 + (botWarp ? (colToneV - 0.5) * 0.34 : (rowToneH - 0.5) * 0.34) + (cellTone - 0.5) * 0.1 + grain * 0.14;
    sampleRamp(botWarp ? vRamp : hRamp, botTone, rgbTmp);
    const botShade = 0.42 + 0.34 * Math.pow(botH, 0.7);
    let br = rgbTmp[0] * botShade;
    let bg = rgbTmp[1] * botShade;
    let bb = rgbTmp[2] * botShade;

    // --- Верхний прут ---
    const fiber = horizTop
      ? nFiberH.fbm(u, v, 22, 74, 1) - 0.5
      : nFiberV.fbm(u, v, 74, 22, 1) - 0.5;
    let topTone = 0.56 + (horizTop ? (rowToneH - 0.5) * 0.32 : (colToneV - 0.5) * 0.32) + (cellTone - 0.5) * 0.16 + grain * 0.13 + fiber * 0.2;
    sampleRamp(horizTop ? hRamp : vRamp, topTone, rgbTmp);
    const topShade = 0.5 + 0.55 * Math.pow(topH, 0.62) + Math.pow(topH, 3.0) * 0.2;
    let tr = rgbTmp[0] * topShade * (1 + fiber * 0.35);
    let tg = rgbTmp[1] * topShade * (1 + fiber * 0.35);
    let tb = rgbTmp[2] * topShade * (1 + fiber * 0.3);
    // Тёплый отблеск лакированной лозы по гребню.
    const glint = Math.pow(topH, 5.0) * 0.18;
    tr = lerp(tr, 255, glint * 0.55);
    tg = lerp(tg, 234, glint * 0.55);
    tb = lerp(tb, 190, glint * 0.55);

    // --- Сборка: щель -> нижний прут -> верхний прут ---
    const gapNoise = 1 + grain * 0.3;
    let r = gapCol[0] * gapNoise;
    let g = gapCol[1] * gapNoise;
    let b = gapCol[2] * gapNoise;
    r = lerp(r, br, covBot * 0.94);
    g = lerp(g, bg, covBot * 0.94);
    b = lerp(b, bb, covBot * 0.94);
    // Тень от верхнего прута на нижнем.
    const shadow = 1 - covTop * 0.4;
    r *= 1 - (1 - shadow) * 0;
    r = lerp(r, tr, covTop);
    g = lerp(g, tg, covTop);
    b = lerp(b, tb, covTop);
    out[0] = r; out[1] = g; out[2] = b; out[3] = 255;
  }

  const mapCanvas = makeCanvas(S, S);
  paintPixels(mapCanvas, function (u, v, x, y, out, W, H) {
    wickerPixel(u, v, W, H, false, out);
  });
  const bumpCanvas = makeCanvas(BS, BS);
  paintPixels(bumpCanvas, function (u, v, x, y, out, W, H) {
    wickerPixel(u, v, W, H, true, out);
  });
  return makeTile(mapCanvas, bumpCanvas);
}

// ============================================================================
//  ТЕКСТОВЫЕ ХЕЛПЕРЫ (кириллица, ручной трекинг, автоподгонка)
// ============================================================================

/** Ширина строки с ручным межбуквенным трекингом (px). */
export function measureSpaced(ctx, text, tracking) {
  const chars = Array.from(text);
  let w = 0;
  for (let i = 0; i < chars.length; i++) {
    w += ctx.measureText(chars[i]).width;
    if (i < chars.length - 1) w += tracking;
  }
  return w;
}

/**
 * Нарисовать строку с ручным трекингом. align: 'left' | 'center' | 'right'.
 * Возвращает ширину строки. ctx.font/fillStyle должны быть выставлены заранее.
 */
export function drawSpaced(ctx, text, x, y, tracking, align) {
  const chars = Array.from(text);
  const widths = [];
  let total = 0;
  for (let i = 0; i < chars.length; i++) {
    const w = ctx.measureText(chars[i]).width;
    widths.push(w);
    total += w + (i < chars.length - 1 ? tracking : 0);
  }
  let cur = align === 'center' ? x - total / 2 : align === 'right' ? x - total : x;
  const prevAlign = ctx.textAlign;
  ctx.textAlign = 'left';
  for (let i = 0; i < chars.length; i++) {
    ctx.fillText(chars[i], cur, y);
    cur += widths[i] + tracking;
  }
  ctx.textAlign = prevAlign;
  return total;
}

/** Подобрать размер шрифта под maxWidth с учётом трекинга (trackingRatio * size). */
export function fitTrackedSize(ctx, text, maxWidth, fontFn, trackingRatio, startSize, minSize) {
  let size = startSize;
  const step = startSize > 60 ? 2 : 0.5;
  while (size > minSize) {
    ctx.font = fontFn(size);
    if (measureSpaced(ctx, text, size * trackingRatio) <= maxWidth) break;
    size -= step;
  }
  ctx.font = fontFn(size);
  return size;
}

// ============================================================================
//  КОВРИК (винтажный, 1024x512, без бахромы)
// ============================================================================

export function buildRug(seed) {
  const W = 1024;
  const H = 512;
  const seed0 = seed || 0x7061;
  const rnd = mulberry32(seed0);
  const canvas = makeCanvas(W, H);
  const c = canvas.getContext('2d');

  const C = {
    deepest: '#3b1c17', deep: '#4a241c', madder: '#8f3f2c', terra: '#b4533a',
    terraHi: '#c56a4b', cream: '#ead8b3', creamHi: '#f5ead0',
    sage: '#788563', sageDeep: '#5c6a4c', sageHi: '#9ba584',
    ochre: '#cf9a4f', ochreDeep: '#a97734', field: '#ad4d37', fieldDeep: '#9c4432'
  };

  function diamond(cx, cy, rx, ry, fill, stroke, lw) {
    c.beginPath();
    c.moveTo(cx, cy - ry);
    c.lineTo(cx + rx, cy);
    c.lineTo(cx, cy + ry);
    c.lineTo(cx - rx, cy);
    c.closePath();
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw || 1.5; c.lineJoin = 'round'; c.stroke(); }
  }

  function circle(cx, cy, r, fill, stroke, lw) {
    c.beginPath();
    c.arc(cx, cy, r, 0, TAU);
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw || 1.4; c.stroke(); }
  }

  function star8(cx, cy, R, fill, stroke, lw, innerRatio) {
    const ir = R * (innerRatio === undefined ? 0.42 : innerRatio);
    c.beginPath();
    for (let i = 0; i < 16; i++) {
      const a = -Math.PI / 2 + i * Math.PI / 8;
      const rr = (i % 2 === 0) ? R : ir;
      const px = cx + Math.cos(a) * rr;
      const py = cy + Math.sin(a) * rr;
      if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
    }
    c.closePath();
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw || 1.4; c.stroke(); }
  }

  // ---- 1. Кайма и поле -----------------------------------------------------
  c.fillStyle = C.deepest;
  c.fillRect(0, 0, W, H);
  c.fillStyle = C.madder;
  c.fillRect(5, 5, W - 10, H - 10);
  c.fillStyle = C.ochre;
  c.fillRect(9, 9, W - 18, H - 18);
  c.fillStyle = C.deep;
  c.fillRect(13, 13, W - 26, H - 26);
  c.fillStyle = C.sage;
  c.fillRect(19, 19, W - 38, H - 38);
  c.fillStyle = C.deep;
  c.fillRect(81, 81, W - 162, H - 162);
  c.fillStyle = C.cream;
  c.fillRect(87, 87, W - 174, H - 174);
  c.fillStyle = C.deep;
  c.fillRect(93, 93, W - 186, H - 186);
  c.fillStyle = C.field;
  c.fillRect(99, 99, W - 198, H - 198);

  // Тонкие полосы-«охраны» в поле у каймы.
  c.strokeStyle = C.deep;
  c.lineWidth = 2;
  c.strokeRect(99, 99, W - 198, H - 198);
  c.strokeStyle = 'rgba(245,234,208,0.4)';
  c.lineWidth = 1.2;
  c.strokeRect(103, 103, W - 206, H - 206);

  // ---- 2. Мотивы каймы -----------------------------------------------------
  function borderMotif(cx, cy) {
    diamond(cx, cy, 12, 14, C.cream, C.deep, 1.6);
    diamond(cx, cy, 6.4, 7.6, C.terra, null, 0);
    circle(cx, cy, 2.2, C.ochre, null, 0);
    circle(cx - 19, cy, 2.3, C.cream, null, 0);
    circle(cx + 19, cy, 2.3, C.cream, null, 0);
    // маленькие «рожки» по углам ромба
    diamond(cx - 17, cy - 9, 2.4, 3.0, C.ochre, null, 0);
    diamond(cx + 17, cy - 9, 2.4, 3.0, C.ochre, null, 0);
  }
  for (let x = 116; x <= W - 116; x += 44) {
    borderMotif(x, 50);
    borderMotif(x, H - 50);
  }
  for (let y = 116; y <= H - 116; y += 44) {
    borderMotif(50, y);
    borderMotif(W - 50, y);
  }

  function cornerBlock(x, y) {
    c.fillStyle = C.deep;
    c.fillRect(x - 2, y - 2, 84, 84);
    c.fillStyle = C.cream;
    c.fillRect(x + 2, y + 2, 76, 76);
    c.fillStyle = C.deep;
    c.fillRect(x + 6, y + 6, 68, 68);
    c.fillStyle = C.madder;
    c.fillRect(x + 9, y + 9, 62, 62);
    const cx = x + 40;
    const cy = y + 40;
    diamond(cx, cy, 30, 30, C.sage, C.deep, 2.2);
    diamond(cx, cy, 23, 23, C.deep, null, 0);
    diamond(cx, cy, 20.5, 20.5, C.cream, C.deep, 1.4);
    diamond(cx, cy, 14.5, 14.5, C.terra, C.deep, 1.6);
    diamond(cx, cy, 8.5, 8.5, C.ochre, C.deep, 1.4);
    circle(cx, cy, 2.8, C.deep, null, 0);
    // зубчики по углам блока
    diamond(x + 13.5, y + 9.2, 3.2, 3.2, C.ochre, C.deep, 1);
    diamond(x + 66.5, y + 9.2, 3.2, 3.2, C.ochre, C.deep, 1);
    diamond(x + 9.2, y + 13.5, 3.2, 3.2, C.ochre, C.deep, 1);
    diamond(x + 9.2, y + 66.5, 3.2, 3.2, C.ochre, C.deep, 1);
    diamond(x + 70.8, y + 13.5, 3.2, 3.2, C.ochre, C.deep, 1);
    diamond(x + 70.8, y + 66.5, 3.2, 3.2, C.ochre, C.deep, 1);
    diamond(x + 13.5, y + 70.8, 3.2, 3.2, C.ochre, C.deep, 1);
    diamond(x + 66.5, y + 70.8, 3.2, 3.2, C.ochre, C.deep, 1);
  }
  cornerBlock(19, 19);
  cornerBlock(W - 99, 19);
  cornerBlock(19, H - 99);
  cornerBlock(W - 99, H - 99);

  // ---- 3. Фон поля: мелкая «искра» ----------------------------------------
  for (let gy = 0; gy < 7; gy++) {
    for (let gx = 0; gx < 22; gx++) {
      const px = 112 + gx * 38 + ((gy & 1) ? 19 : 0);
      const py = 146 + gy * 37;
      if (px > 916 || py > 366) continue;
      diamond(px, py, 3.2, 3.2, 'rgba(234,216,179,0.26)', null, 0);
      circle(px + 9, py + 8, 1.2, 'rgba(245,234,208,0.22)', null, 0);
    }
  }

  // ---- 4. Зигзаговые полосы сверху и снизу поля ---------------------------
  function zigzagBand(y0, h) {
    c.fillStyle = C.deep;
    c.fillRect(100, y0, W - 200, h);
    const yTop = y0 + 5;
    const yBot = y0 + h - 5;
    c.fillStyle = C.deepest;
    c.fillRect(100, yTop, W - 200, yBot - yTop);
    const cols = [C.cream, C.sage, C.ochre, C.terraHi];
    const step = 18;
    let i = 0;
    for (let x = 100; x < W - 100 - 1; x += step, i++) {
      const x1 = Math.min(x + step, W - 100);
      c.beginPath();
      c.moveTo(x, yBot);
      c.lineTo((x + x1) / 2, yTop + 1);
      c.lineTo(x1, yBot);
      c.closePath();
      c.fillStyle = cols[i % cols.length];
      c.fill();
    }
    c.fillStyle = C.cream;
    c.fillRect(100, yTop - 2, W - 200, 1.6);
    c.fillRect(100, yBot, W - 200, 1.6);
  }
  zigzagBand(107, 25);
  zigzagBand(H - 107 - 25, 25);

  // ---- 5. Медальоны --------------------------------------------------------
  function medallion(cx, cy, rx, ry, variant) {
    const band = variant === 1 ? C.ochre : C.sage;
    const bandDeep = variant === 1 ? C.ochreDeep : C.sageDeep;
    diamond(cx, cy, rx + 4.5, ry + 4.5, C.deep, null, 0);
    diamond(cx, cy, rx, ry, C.cream, C.deep, 1.8);
    diamond(cx, cy, rx * 0.93, ry * 0.93, C.terra, C.deep, 2.2);
    diamond(cx, cy, rx * 0.855, ry * 0.855, C.deep, null, 0);
    diamond(cx, cy, rx * 0.80, ry * 0.80, C.creamHi, C.deep, 1.4);
    diamond(cx, cy, rx * 0.755, ry * 0.755, C.deep, null, 0);
    diamond(cx, cy, rx * 0.70, ry * 0.70, band, C.deep, 1.8);
    // зубчатые акценты на широкой ленте: ромбики-«искры» по диагонали.
    for (let sx = -1; sx <= 1; sx += 2) {
      for (let sy = -1; sy <= 1; sy += 2) {
        const dx = rx * 0.325 * sx;
        const dy = ry * 0.325 * sy;
        diamond(cx + dx, cy + dy, 3.6, 5.2, bandDeep, C.cream, 1.2);
      }
    }
    // кардинальные точки на ленте
    circle(cx, cy - ry * 0.655, 3.4, C.cream, C.deep, 1.2);
    circle(cx, cy + ry * 0.655, 3.4, C.cream, C.deep, 1.2);
    circle(cx - rx * 0.655, cy, 3.0, C.cream, C.deep, 1.2);
    circle(cx + rx * 0.655, cy, 3.0, C.cream, C.deep, 1.2);

    diamond(cx, cy, rx * 0.585, ry * 0.585, C.deep, null, 0);
    diamond(cx, cy, rx * 0.545, ry * 0.545, C.cream, C.deep, 1.6);
    diamond(cx, cy, rx * 0.49, ry * 0.49, C.deep, null, 0);
    diamond(cx, cy, rx * 0.44, ry * 0.44, variant === 1 ? C.sage : C.terra, C.deep, 1.8);
    // мелкие «шаги» на терракотовой/шалфейной ленте
    for (let k = 0; k < 4; k++) {
      const a = Math.PI / 4 + k * Math.PI / 2;
      circle(cx + Math.cos(a) * rx * 0.375, cy + Math.sin(a) * ry * 0.375, 2.4, C.cream, null, 0);
    }
    diamond(cx, cy, rx * 0.345, ry * 0.345, C.deep, null, 0);
    diamond(cx, cy, rx * 0.31, ry * 0.31, C.ochre, C.deep, 1.4);
    diamond(cx, cy, rx * 0.25, ry * 0.25, C.deep, null, 0);
    diamond(cx, cy, rx * 0.22, ry * 0.22, C.cream, C.deep, 1.2);
    // центр — восьмилучевая звезда-розетка
    star8(cx, cy, rx * 0.195, C.deep, null, 0, 0.45);
    star8(cx, cy, rx * 0.16, C.terra, C.deep, 1.1, 0.47);
    circle(cx, cy, rx * 0.055, C.cream, null, 0);
  }

  const MX = [160, 336, 512, 688, 864];
  const MRX = [51, 59, 76, 59, 51];
  const MRY = [92, 100, 108, 100, 92];
  const MVAR = [0, 1, 0, 1, 0];
  // Звёзды и малые ромбы в промежутках — рисуем до медальонов, чтобы
  // крупные формы перекрыли возможные заходы на тёмный контур.
  const STARS = [
    { x: 244, y: 256, R: 15, big: true },
    { x: 415.5, y: 256, R: 11, big: false },
    { x: 608.5, y: 256, R: 11, big: false },
    { x: 780, y: 256, R: 15, big: true }
  ];
  for (const st of STARS) {
    if (st.big) {
      diamond(st.x, st.y - 36, 4, 6.5, C.ochre, C.deep, 1.4);
      diamond(st.x, st.y + 36, 4, 6.5, C.ochre, C.deep, 1.4);
      circle(st.x, st.y - 52, 2.2, C.cream, C.deep, 1);
      circle(st.x, st.y + 52, 2.2, C.cream, C.deep, 1);
      diamond(st.x - 24, st.y, 3, 4.2, C.sage, C.deep, 1.2);
      diamond(st.x + 24, st.y, 3, 4.2, C.sage, C.deep, 1.2);
    } else {
      circle(st.x, st.y - 25, 2.4, C.cream, C.deep, 1);
      circle(st.x, st.y + 25, 2.4, C.cream, C.deep, 1);
    }
    star8(st.x, st.y, st.R, C.cream, C.deep, 1.8, 0.42);
    star8(st.x, st.y, st.R * 0.52, C.ochre, C.deep, 1.1, 0.45);
    circle(st.x, st.y, st.R * 0.17, C.deep, null, 0);
  }
  // Уголки поля.
  const CORNERS = [[124, 150], [900, 150], [124, 362], [900, 362]];
  for (const co of CORNERS) {
    diamond(co[0], co[1], 11, 13, C.sage, C.deep, 1.8);
    diamond(co[0], co[1], 6.5, 7.8, C.deep, null, 0);
    diamond(co[0], co[1], 4.6, 5.6, C.ochre, C.deep, 1.1);
    circle(co[0] - 17, co[1], 2.0, C.cream, C.deep, 0.9);
    circle(co[0] + 17, co[1], 2.0, C.cream, C.deep, 0.9);
    circle(co[0], co[1] - 20, 2.0, C.cream, C.deep, 0.9);
    circle(co[0], co[1] + 20, 2.0, C.cream, C.deep, 0.9);
  }
  for (let i = 0; i < 5; i++) {
    medallion(MX[i], 256, MRX[i], MRY[i], MVAR[i]);
  }

  // ---- 6. Лёгкая винтажная обработка: тканое зерно, выцветание, потёртости
  const img = c.getImageData(0, 0, W, H);
  const d = img.data;
  const nWear = makePeriodicNoise(seed0 + 1);
  const nWeave = makePeriodicNoise(seed0 + 2);
  const nStain = makePeriodicNoise(seed0 + 3);
  let idx = 0;
  for (let y = 0; y < H; y++) {
    const v = (y + 0.5) / H;
    for (let x = 0; x < W; x++, idx += 4) {
      const u = (x + 0.5) / W;
      let r = d[idx], g = d[idx + 1], b = d[idx + 2];
      // Шероховатость плетения (нити ~3px).
      const tx = Math.sin(x * 1.85 + Math.sin(y * 0.31) * 0.7);
      const ty = Math.sin(y * 1.85 + Math.sin(x * 0.23) * 0.7);
      const fuzz = nWeave.fbm(u, v, 64, 64, 2) - 0.5;
      const weave = 1 + 0.03 * tx + 0.03 * ty + 0.02 * tx * ty + fuzz * 0.09;
      // Выцветшие/потёртые участки.
      const wearMask = smoothstep(0.48, 0.76, nWear.fbm(u, v, 3, 2, 4) * 0.7 + nStain.fbm(u, v, 7, 4, 3) * 0.3);
      const fade = wearMask * 0.44;
      const lum = r * 0.3 + g * 0.59 + b * 0.11;
      r = lerp(r, lum * 0.55 + 206 * 0.45, fade * 0.55);
      g = lerp(g, lum * 0.55 + 190 * 0.45, fade * 0.55);
      b = lerp(b, lum * 0.55 + 162 * 0.45, fade * 0.55);
      // Лёгкие тёмные потёртости у каймы.
      const edge = Math.min(Math.min(u, 1 - u) * W, Math.min(v, 1 - v) * H);
      const edgeDark = 1 - 0.17 * (1 - smoothstep(0, 46, edge));
      // Тонкий винтажный «налёт».
      const stain = smoothstep(0.56, 0.84, nStain.fbm(u, v, 5, 3, 3)) * 0.16;
      const shade = weave * edgeDark * (1 - stain * 0.35);
      r = clamp(r * shade - stain * 10, 0, 255);
      g = clamp(g * shade - stain * 12, 0, 255);
      b = clamp(b * shade - stain * 14, 0, 255);
      d[idx] = r;
      d[idx + 1] = g;
      d[idx + 2] = b;
    }
  }
  c.putImageData(img, 0, 0);
  return toTexture(canvas, true, false);
}
