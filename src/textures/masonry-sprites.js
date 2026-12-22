/**
 * masonry-sprites.js — стены и кладка (штукатурка, кирпич, песчаник) и
 * световые спрайты (свечение, мучная пыль, пламя, пар, сердечко).
 * Оба смысловых блока объединены в один модуль, чтобы выдержать размер
 * 600–800 строк; каждый билдер самодостаточен и получает свой seed.
 */

import {
  TAU, clamp, clamp01, lerp, smoothstep, hex, mulberry32, makePeriodicNoise,
  buildRamp, sampleRamp, makeCanvas, paintPixels, makeTile, toTexture, WRAP_OFFSETS
} from './core-wood.js';

// ============================================================================
//  ШТУКАТУРКА (кремовая, следы мастерка)
// ============================================================================

export function buildPlaster(seed, S = 1024) {
  const BS = S / 2;
  const seed0 = seed || 0x91A57E;
  const rnd = mulberry32(seed0);

  // --- Маска следов мастерка: мягкие дуги на чёрном фоне ('lighter').
  const maskCanvas = makeCanvas(S, S);
  const mc = maskCanvas.getContext('2d');
  mc.fillStyle = '#000';
  mc.fillRect(0, 0, S, S);
  mc.globalCompositeOperation = 'lighter';
  mc.lineCap = 'round';

  function softArc(cx, cy, r, a0, a1, lw, alpha, softness) {
    // несколько проходов с расширяющейся кистью дают мягкий край без filter/shadow.
    const widths = [1, softness === 3 ? 1.75 : 1.6, softness === 3 ? 2.9 : 2.5];
    const alphas = [1, 0.42, 0.2];
    for (let k = 0; k < WRAP_OFFSETS.length; k++) {
      const ox = WRAP_OFFSETS[k][0] * S;
      const oy = WRAP_OFFSETS[k][1] * S;
      for (let p = 0; p < 3; p++) {
        mc.strokeStyle = 'rgba(255,255,255,' + (alpha * alphas[p]).toFixed(4) + ')';
        mc.lineWidth = lw * widths[p];
        mc.beginPath();
        mc.arc(cx + ox, cy + oy, r, a0, a1);
        mc.stroke();
      }
    }
  }

  // Широкие мягкие мазки (следы лопатки/правила).
  for (let i = 0; i < 24; i++) {
    const r = lerp(190, 640, rnd());
    const cx = lerp(-160, S + 160, rnd());
    const cy = lerp(-160, S + 160, rnd());
    const a0 = rnd() * TAU;
    const span = lerp(0.35, 1.15, rnd());
    softArc(cx, cy, r, a0, a0 + span, lerp(38, 112, rnd()), lerp(0.05, 0.1, rnd()), 3);
  }
  // Мягкие гребни — край мастерка.
  for (let i = 0; i < 14; i++) {
    const r = lerp(130, 520, rnd());
    const cx = lerp(-100, S + 100, rnd());
    const cy = lerp(-100, S + 100, rnd());
    const a0 = rnd() * TAU;
    const span = lerp(0.22, 0.85, rnd());
    softArc(cx, cy, r, a0, a0 + span, lerp(8, 26, rnd()), lerp(0.05, 0.11, rnd()), 3);
  }
  // Совсем лёгкие тонкие следы кромки шпателя (немного, без «каракулей»).
  for (let i = 0; i < 6; i++) {
    const r = lerp(180, 560, rnd());
    const cx = lerp(-100, S + 100, rnd());
    const cy = lerp(-100, S + 100, rnd());
    const a0 = rnd() * TAU;
    const span = lerp(0.2, 0.7, rnd());
    softArc(cx, cy, r, a0, a0 + span, lerp(2.8, 6, rnd()), lerp(0.04, 0.08, rnd()), 2);
  }
  const maskData = mc.getImageData(0, 0, S, S).data;
  function trowelAt(u, v) {
    let px = Math.floor(u * S);
    let py = Math.floor(v * S);
    if (px < 0) px = 0; else if (px >= S) px = S - 1;
    if (py < 0) py = 0; else if (py >= S) py = S - 1;
    return maskData[(py * S + px) * 4] / 255;
  }

  const nCloud = makePeriodicNoise(seed0 + 1);
  const nFine = makePeriodicNoise(seed0 + 2);
  const nGrain = makePeriodicNoise(seed0 + 3);
  const nPit = makePeriodicNoise(seed0 + 4);
  const ramp = buildRamp([
    [0, '#c9b28c'], [0.25, '#dbc7a2'], [0.52, '#ead8b7'], [0.78, '#f3e5c9'], [1, '#fcf3df']
  ]);
  const rgbTmp = new Float32Array(3);

  function plasterPixel(u, v, W, H, bump, out) {
    const tv = trowelAt(u, v);
    const cloud = nCloud.fbm(u, v, 3, 3, 3) - 0.5;
    const fine = nFine.fbm(u, v, 22, 22, 2) - 0.5;
    const pit = smoothstep(0.74, 0.9, nPit.fbm(u, v, 20, 20, 1));

    if (bump) {
      const grit = nGrain.fbm(u, v, 96, 96, 1) - 0.5;
      let h = 0.5 + (tv - 0.12) * 1.4 + cloud * 0.46 + fine * 0.2 + grit * 0.09 - pit * 0.1;
      h = clamp01(h) * 255;
      out[0] = h; out[1] = h; out[2] = h; out[3] = 255;
      return;
    }

    let tone = 0.53 + cloud * 0.56 + fine * 0.19 + (tv - 0.12) * 0.7 - pit * 0.05;
    sampleRamp(ramp, tone, rgbTmp);
    let r = rgbTmp[0], g = rgbTmp[1], b = rgbTmp[2];
    // Тёплый/прохладный дрейф оттенка по стене.
    const warm = cloud * 0.05;
    r *= 1 + warm;
    b *= 1 - warm * 1.2;
    // Мелкая крупа штукатурки.
    const grit = nGrain.fbm(u, v, 82, 82, 1) - 0.5;
    r += grit * 7;
    g += grit * 6.5;
    b += grit * 5.5;
    r -= pit * 8;
    g -= pit * 9;
    b -= pit * 10;
    out[0] = r; out[1] = g; out[2] = b; out[3] = 255;
  }

  const mapCanvas = makeCanvas(S, S);
  paintPixels(mapCanvas, function (u, v, x, y, out, W, H) {
    plasterPixel(u, v, W, H, false, out);
  });
  const bumpCanvas = makeCanvas(BS, BS);
  paintPixels(bumpCanvas, function (u, v, x, y, out, W, H) {
    plasterPixel(u, v, W, H, true, out);
  });
  return makeTile(mapCanvas, bumpCanvas);
}

// ============================================================================
//  КИРПИЧ (старый терракотовый, светлый раствор, перевязка)
// ============================================================================

export function buildBrick(seed, S = 1024) {
  const BS = S / 2;
  const ROWS = 8;
  const COLS = 4;
  const seed0 = seed || 0xB21C4;
  const rnd = mulberry32(seed0);

  const brickColors = [
    '#b45a3c', '#a44e35', '#c06a45', '#b96543', '#9e4b32',
    '#c47750', '#b05a3e', '#aa5538', '#cf7d55', '#8a422d'
  ];
  const attrs = [];
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const pick = rnd();
      let idx;
      if (pick < 0.1) idx = 8;
      else if (pick < 0.2) idx = 9;
      else idx = Math.floor(rnd() * 8);
      attrs.push({
        base: hex(brickColors[idx]),
        tone: rnd() * 2 - 1,
        warm: rnd() * 2 - 1,
        eff: rnd(),
        blot: rnd(),
        phase: Math.floor(rnd() * 53)
      });
    }
  }

  const nWob = makePeriodicNoise(seed0 + 1);
  const nMottle = makePeriodicNoise(seed0 + 2);
  const nFine = makePeriodicNoise(seed0 + 3);
  const nEff = makePeriodicNoise(seed0 + 4);
  const nBlot = makePeriodicNoise(seed0 + 5);
  const nSpeck = makePeriodicNoise(seed0 + 6);
  const nMort = makePeriodicNoise(seed0 + 7);
  const nMortFine = makePeriodicNoise(seed0 + 8);

  const mortarRamp = buildRamp([
    [0, '#8a7a66'], [0.35, '#ac9980'], [0.65, '#c7b498'], [0.85, '#d8c8ac'], [1, '#e8dcc4']
  ]);
  const rgbTmp = new Float32Array(3);

  function brickPixel(u, v, W, H, bump, out) {
    const s = W / 1024;
    const rowF = v * ROWS;
    const row = Math.min(ROWS - 1, Math.floor(rowF));
    const lv = rowF - row;
    const stagger = (row & 1) ? 0.5 : 0;
    const colF = u * COLS + stagger;
    const col = ((Math.floor(colF) % COLS) + COLS) % COLS;
    const lu = colF - Math.floor(colF);
    const a = attrs[row * COLS + col];
    const brickW = W / COLS;
    const brickH = H / ROWS;

    // Расстояние внутрь кирпича от его края (px): >0 внутри кирпича.
    const dxIn = Math.min(lu, 1 - lu) * brickW - 5.2 * s;
    const dyIn = Math.min(lv, 1 - lv) * brickH - 4.6 * s;
    const rc = 12 * s;
    let edge;
    if (dxIn < rc && dyIn < rc) {
      const ax = rc - dxIn;
      const ay = rc - dyIn;
      edge = rc - Math.sqrt(ax * ax + ay * ay);
    } else {
      edge = Math.min(dxIn, dyIn);
    }
    // Живая неровная кромка ручной формовки.
    const wob = (nWob.fbm(u, v, 22, 22, 3) - 0.5) * 4.6 * s + (nWob.fbm(u, v, 6, 6, 1) - 0.5) * 3.0 * s;
    const edgeW = edge + wob;
    const brickMask = smoothstep(-0.8 * s - 0.35, 1.5 * s + 0.35, edgeW);

    const mott = nMottle.fbm(u, v, 5, 5, 3) - 0.5;
    const fine = nFine.fbm(u, v, 26, 26, 2) - 0.5;
    const speck = nSpeck.fbm(u, v, 70, 70, 1) - 0.5;

    // --- Раствор ---
    const m1 = nMort.fbm(u, v, 7, 9, 2) - 0.5;
    const m2 = nMortFine.fbm(u, v, 46, 46, 1) - 0.5;
    const mDist = Math.max(0, -edgeW);
    const ao = smoothstep(0, 11 * s, mDist);
    const mt = 0.5 + m1 * 0.58 + m2 * 0.42 + (lv < 0.5 ? 0.055 : -0.055) + (ao - 0.5) * 0.15;
    sampleRamp(mortarRamp, mt, rgbTmp);
    const aoDark = 1 - 0.25 * (1 - ao);
    const grain = speck * 0.95;
    let mr = rgbTmp[0] * (1 + grain) * aoDark;
    let mg = rgbTmp[1] * (1 + grain) * aoDark;
    let mb = rgbTmp[2] * (1 + grain * 0.86) * aoDark;

    // --- Кирпич ---
    const localTop = Math.max(0, lv * brickH - 4.6 * s);
    const localBot = Math.max(0, (1 - lv) * brickH - 4.6 * s);
    let bright = 0.86 + mott * 0.62 + fine * 0.27 + a.tone * 0.07 + (0.5 - lv) * 0.11;
    bright += brickMask * (1 - smoothstep(0, 10 * s, localTop)) * 0.10;
    bright -= brickMask * (1 - smoothstep(0, 10 * s, localBot)) * 0.09;
    let r = a.base[0] * bright;
    let g = a.base[1] * bright;
    let b = a.base[2] * bright;
    const warm = a.warm * 0.055;
    r *= 1 + warm;
    g *= 1 + warm * 0.2;
    b *= 1 - warm;

    // Тёмные подпалины.
    const blot = smoothstep(0.58, 0.84, nBlot.fbm(u, v + a.phase, 6, 7, 2)) * (0.35 + 0.65 * a.blot);
    r = lerp(r, 86, blot * 0.36);
    g = lerp(g, 45, blot * 0.36);
    b = lerp(b, 35, blot * 0.36);

    // Высолы — мягкий известковый налёт.
    const eff = smoothstep(0.53, 0.73, nEff.fbm(u, v + a.phase, 8, 8, 2)) * (0.3 + 0.7 * a.eff);
    r = lerp(r, 232, eff * 0.32);
    g = lerp(g, 219, eff * 0.32);
    b = lerp(b, 198, eff * 0.32);

    // Светлые крупинки и тёмные поры.
    const f01 = speck + 0.5;
    const sp = smoothstep(0.67, 0.86, f01);
    r = lerp(r, 240, sp * 0.25);
    g = lerp(g, 226, sp * 0.25);
    b = lerp(b, 208, sp * 0.25);
    const pore = smoothstep(0.3, 0.08, f01);
    const poreD = 1 - pore * 0.2;
    r *= poreD;
    g *= poreD;
    b *= poreD;

    if (bump) {
      const surf = 0.5 + fine * 0.7 + mott * 0.35;
      const brickHgt = 0.74 + smoothstep(0, 11 * s, edgeW) * 0.14 + (surf - 0.5) * 0.24 - pore * 0.13 - sp * 0.05;
      const mortHgt = 0.28 + smoothstep(0, 10 * s, mDist) * 0.11 + m1 * 0.12 + m2 * 0.07 + grain * 0.06;
      const h = clamp01(mortHgt + (brickHgt - mortHgt) * brickMask) * 255;
      out[0] = h; out[1] = h; out[2] = h; out[3] = 255;
      return;
    }

    out[0] = mr + (r - mr) * brickMask;
    out[1] = mg + (g - mg) * brickMask;
    out[2] = mb + (b - mb) * brickMask;
    out[3] = 255;
  }

  const mapCanvas = makeCanvas(S, S);
  paintPixels(mapCanvas, function (u, v, x, y, out, W, H) {
    brickPixel(u, v, W, H, false, out);
  });
  const bumpCanvas = makeCanvas(BS, BS);
  paintPixels(bumpCanvas, function (u, v, x, y, out, W, H) {
    brickPixel(u, v, W, H, true, out);
  });

  // Тонкие волосяные трещинки на паре кирпичей (рисуются в нормированных
  // координатах, поэтому одинаково ложатся и на карту цвета, и на bump).
  const cracks = [];
  for (let i = 0; i < 3; i++) {
    const row = Math.floor(rnd() * ROWS);
    const col = Math.floor(rnd() * COLS);
    const stagger = (row & 1) ? 0.5 : 0;
    let fu = lerp(0.22, 0.46, rnd());
    let fv = lerp(0.2, 0.34, rnd());
    const pts = [];
    const steps = 6;
    for (let k = 0; k < steps; k++) {
      const uu = (((col + fu - stagger) / COLS) % 1 + 1) % 1;
      pts.push([uu, (row + fv) / ROWS]);
      fu += lerp(0.012, 0.045, rnd());
      fv += lerp(0.03, 0.055, rnd());
    }
    cracks.push(pts);
  }
  function strokeCracks(ctx, W, H, isBump) {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (let c = 0; c < cracks.length; c++) {
      const pts = cracks[c];
      ctx.beginPath();
      for (let j = 0; j < pts.length; j++) {
        const X = pts[j][0] * W;
        const Y = pts[j][1] * H;
        if (j === 0) ctx.moveTo(X, Y); else ctx.lineTo(X, Y);
      }
      if (isBump) {
        ctx.strokeStyle = 'rgba(0,0,0,0.62)';
        ctx.lineWidth = Math.max(1, W / 760);
        ctx.stroke();
      } else {
        ctx.strokeStyle = 'rgba(56,27,19,0.52)';
        ctx.lineWidth = Math.max(1, W / 820);
        ctx.stroke();
        ctx.beginPath();
        for (let j = 0; j < pts.length; j++) {
          const X = pts[j][0] * W + 1.3;
          const Y = pts[j][1] * H + 0.7;
          if (j === 0) ctx.moveTo(X, Y); else ctx.lineTo(X, Y);
        }
        ctx.strokeStyle = 'rgba(255,224,192,0.17)';
        ctx.lineWidth = Math.max(0.8, W / 1150);
        ctx.stroke();
      }
    }
    ctx.restore();
  }
  strokeCracks(mapCanvas.getContext('2d'), S, S, false);
  strokeCracks(bumpCanvas.getContext('2d'), BS, BS, true);

  return makeTile(mapCanvas, bumpCanvas);
}

// ============================================================================
//  КАМЕНЬ (тёплый песчаник / плитняк для пода печи)
// ============================================================================

export function buildStone(seed, S = 1024) {
  const BS = S / 2;
  const CELLS = 4;
  const seed0 = seed || 0x570AE;
  const rnd = mulberry32(seed0);

  const seeds = new Array(CELLS * CELLS);
  const attrs = new Array(CELLS * CELLS);
  for (let cy = 0; cy < CELLS; cy++) {
    for (let cx = 0; cx < CELLS; cx++) {
      const i = cy * CELLS + cx;
      seeds[i] = {
        fx: 0.5 + (rnd() - 0.5) * 0.58,
        fy: 0.5 + (rnd() - 0.5) * 0.58
      };
      attrs[i] = {
        tone: rnd() * 2 - 1,
        warm: rnd() * 2 - 1,
        lichen: rnd(),
        phase: Math.floor(rnd() * 41)
      };
    }
  }

  const nEdge = makePeriodicNoise(seed0 + 1);
  const nMottle = makePeriodicNoise(seed0 + 2);
  const nFine = makePeriodicNoise(seed0 + 3);
  const nStrata = makePeriodicNoise(seed0 + 4);
  const nPit = makePeriodicNoise(seed0 + 5);
  const nLich = makePeriodicNoise(seed0 + 6);
  const nJoint = makePeriodicNoise(seed0 + 7);
  const nPebble = makePeriodicNoise(seed0 + 8);

  const stoneRamp = buildRamp([
    [0, '#97785a'], [0.25, '#b5946c'], [0.5, '#c9aa80'], [0.75, '#dabd96'], [1, '#ecd5b2']
  ]);
  const jointRamp = buildRamp([
    [0, '#574634'], [0.35, '#735e47'], [0.65, '#8d785a'], [1, '#a99372']
  ]);
  const rgbTmp = new Float32Array(3);
  const rgbTmp2 = new Float32Array(3);
  const vor = { f1: 0, f2: 0, id: 0 };

  function voronoi(u, v) {
    const gx = u * CELLS;
    const gy = v * CELLS;
    const bx = Math.floor(gx);
    const by = Math.floor(gy);
    let f1 = 1e9;
    let f2 = 1e9;
    let id = 0;
    for (let oy = -1; oy <= 1; oy++) {
      for (let ox = -1; ox <= 1; ox++) {
        const nx = bx + ox;
        const ny = by + oy;
        const wx = ((nx % CELLS) + CELLS) % CELLS;
        const wy = ((ny % CELLS) + CELLS) % CELLS;
        const idx = wy * CELLS + wx;
        const s = seeds[idx];
        const px = nx + s.fx;
        const py = ny + s.fy;
        const dx = gx - px;
        const dy = gy - py;
        const d2 = dx * dx + dy * dy;
        if (d2 < f1) {
          f2 = f1;
          f1 = d2;
          id = idx;
        } else if (d2 < f2) {
          f2 = d2;
        }
      }
    }
    vor.f1 = f1;
    vor.f2 = f2;
    vor.id = id;
  }

  function stonePixel(u, v, W, H, bump, out) {
    const s = W / 1024;
    voronoi(u, v);
    const a = attrs[vor.id];
    // Расстояние до границы камня в пикселях (оценка через разность F2-F1).
    let edgePx = (Math.sqrt(vor.f2) - Math.sqrt(vor.f1)) * 0.5 * (W / CELLS);
    const wob = (nEdge.fbm(u, v, 13, 13, 2) - 0.5) * 7.5 * s + (nEdge.fbm(u, v, 34, 34, 1) - 0.5) * 2.4 * s;
    const edgeW = edgePx + wob;
    const stoneMask = smoothstep(2.6 * s, 6.8 * s, edgeW);

    const mott = nMottle.fbm(u, v, 6, 6, 3) - 0.5;
    const fine = nFine.fbm(u, v, 30, 30, 2) - 0.5;
    const strata = nStrata.fbm(u, v + a.phase, 3, 13, 2) - 0.5;
    const band = Math.sin((v * 19 + u * 2.0 + a.phase) * TAU) * 0.5;
    const f01 = nPit.fbm(u, v, 38, 38, 1);
    const pit = smoothstep(0.76, 0.92, f01);
    const pock = smoothstep(0.67, 0.84, nPit.fbm(u, v, 15, 15, 1));
    const lich = smoothstep(0.64, 0.8, nLich.fbm(u, v + a.phase, 7, 7, 2)) * (0.2 + 0.5 * a.lichen);

    // --- Камень ---
    let tone = 0.5 + mott * 0.42 + fine * 0.18 + a.tone * 0.14 + strata * 0.075 + band * 0.03 - pit * 0.045 - pock * 0.022;
    sampleRamp(stoneRamp, tone, rgbTmp);
    let r = rgbTmp[0];
    let g = rgbTmp[1];
    let b = rgbTmp[2];
    const warm = a.warm * 0.045;
    r *= 1 + warm;
    g *= 1 + warm * 0.25;
    b *= 1 - warm;
    // Лишайник — приглушённый шалфейно-серый.
    const lichAmt = lich * 0.34;
    r = lerp(r, 162, lichAmt);
    g = lerp(g, 160, lichAmt);
    b = lerp(b, 124, lichAmt);
    // Затёртая светлая кромка у швов.
    const wear = 1 - smoothstep(3.5 * s, 22 * s, edgeW);
    r = lerp(r, 238, wear * 0.13);
    g = lerp(g, 222, wear * 0.13);
    b = lerp(b, 192, wear * 0.13);
    // Тёмные поры и сколы.
    const dark = 1 - (pit * 0.1 + pock * 0.055);
    r *= dark;
    g *= dark * 0.99;
    b *= dark * 0.97;

    // --- Шов (песчано-землистая засыпка) ---
    const j1 = nJoint.fbm(u, v, 9, 9, 2) - 0.5;
    const j2 = nPebble.fbm(u, v, 40, 40, 1) - 0.5;
    const jt = 0.42 + j1 * 0.72 + j2 * 0.5;
    sampleRamp(jointRamp, jt, rgbTmp2);
    const depth = smoothstep(0, 13 * s, Math.max(0, -edgeW));
    const jShade = 0.76 + 0.26 * depth;
    const peb = smoothstep(0.67, 0.84, nPebble.fbm(u, v, 58, 58, 1));
    let jr = lerp(rgbTmp2[0], 198, peb * 0.34) * jShade;
    let jg = lerp(rgbTmp2[1], 176, peb * 0.34) * jShade;
    let jb = lerp(rgbTmp2[2], 138, peb * 0.34) * jShade;

    if (bump) {
      const stoneH = 0.68 + smoothstep(0, 22 * s, edgeW) * 0.16 + mott * 0.2 + fine * 0.1 - pit * 0.12 - pock * 0.05 + strata * 0.04;
      const jointH = 0.24 + depth * 0.11 + j1 * 0.1 + j2 * 0.07 + peb * 0.05;
      const h = clamp01(jointH + (stoneH - jointH) * stoneMask) * 255;
      out[0] = h; out[1] = h; out[2] = h; out[3] = 255;
      return;
    }

    out[0] = jr + (r - jr) * stoneMask;
    out[1] = jg + (g - jg) * stoneMask;
    out[2] = jb + (b - jb) * stoneMask;
    out[3] = 255;
  }

  const mapCanvas = makeCanvas(S, S);
  paintPixels(mapCanvas, function (u, v, x, y, out, W, H) {
    stonePixel(u, v, W, H, false, out);
  });
  const bumpCanvas = makeCanvas(BS, BS);
  paintPixels(bumpCanvas, function (u, v, x, y, out, W, H) {
    stonePixel(u, v, W, H, true, out);
  });
  return makeTile(mapCanvas, bumpCanvas);
}

// ============================================================================
//  СПРАЙТЫ: softGlow, flourDust, flame, steam, heart
// ============================================================================

export function buildSoftGlow() {
  const S = 256;
  const canvas = makeCanvas(S, S);
  const c = canvas.getContext('2d');
  const g = c.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
  g.addColorStop(0, 'rgba(255,247,228,1)');
  g.addColorStop(0.14, 'rgba(255,238,204,0.9)');
  g.addColorStop(0.3, 'rgba(255,218,164,0.56)');
  g.addColorStop(0.52, 'rgba(255,188,120,0.25)');
  g.addColorStop(0.76, 'rgba(255,164,94,0.075)');
  g.addColorStop(1, 'rgba(255,150,80,0)');
  c.fillStyle = g;
  c.fillRect(0, 0, S, S);
  return toTexture(canvas, true, false);
}

export function buildFlourDust(seed) {
  const S = 256;
  const seed0 = seed || 0xF10D;
  const canvas = makeCanvas(S, S);
  const n1 = makePeriodicNoise(seed0 + 1);
  const n2 = makePeriodicNoise(seed0 + 2);
  const n3 = makePeriodicNoise(seed0 + 3);
  const n4 = makePeriodicNoise(seed0 + 4);
  paintPixels(canvas, function (u, v, x, y, out) {
    const px = (u - 0.5) * 2;
    const py = (v - 0.5) * 2;
    const d = Math.sqrt(px * px + py * py * 1.06);
    const edge = 1 - smoothstep(0.6, 0.98, d);
    if (edge <= 0.001) {
      out[0] = 252; out[1] = 247; out[2] = 236; out[3] = 0;
      return;
    }
    const warp = (n1.fbm(u, v, 3, 3, 3) - 0.5) * 0.5;
    const cloud = 1 - smoothstep(0.1, 0.82, d + warp * 0.45);
    const mott = 0.5 + 0.7 * n2.fbm(u, v, 9, 9, 4);
    const grain = 0.86 + 0.28 * (n3.fbm(u, v, 56, 56, 2) - 0.5) * 2;
    let a = Math.pow(clamp01(cloud), 0.82) * mott * grain * edge * 0.82;
    // редкие крупинки муки по краям пятна
    const speck = smoothstep(0.7, 0.9, n4.fbm(u, v, 38, 38, 2)) * edge;
    a = clamp01(a + speck * 0.3 * (0.4 + 0.6 * mott));
    // тонкая пыльца вокруг
    const haze = Math.exp(-d * d * 3.2) * 0.16 * edge;
    a = clamp01(a + haze);
    // тёплый оттенок в разреженных местах
    out[0] = 253 - (1 - a) * 8;
    out[1] = 247 - (1 - a) * 14;
    out[2] = 235 - (1 - a) * 22;
    out[3] = a * 255;
  });
  return toTexture(canvas, true, false);
}

export function buildFlame(seed) {
  const S = 256;
  const seed0 = seed || 0xF1A3;
  const canvas = makeCanvas(S, S);
  const n1 = makePeriodicNoise(seed0 + 1);
  const n2 = makePeriodicNoise(seed0 + 2);
  paintPixels(canvas, function (u, v, x, y, out) {
    const px = (u - 0.5) * 2;
    const py = (v - 0.5) * 2;
    // s = 0 у основания пламени (внизу), 1 у кончика (вверху)
    const s = clamp01((0.86 - py) / 1.72);
    const wob = (n1.fbm(u, v, 3, 4, 3) - 0.5) * 0.34 * Math.pow(s, 0.7);
    const cx = wob + Math.sin(s * 5.2 + 0.4) * 0.085 * s + 0.02;
    const width = 0.5 * Math.pow(Math.sin(Math.PI * clamp01(0.06 + 0.93 * s)), 0.78) * (1 - 0.22 * s);
    const dx = (px - cx) / Math.max(0.001, width);
    let shape = dx >= -1 && dx <= 1 ? Math.pow(1 - dx * dx, 0.9) : 0;
    shape *= smoothstep(0.0, 0.055, s) * (1 - smoothstep(0.94, 1.0, s));
    // дополнительный язычок-завиток у основания
    const w2 = (n2.fbm(u, v, 4, 5, 2) - 0.5) * 0.12;
    shape = clamp01(shape + w2 * (1 - s) * 0.35);

    const core = Math.pow(clamp01((shape - 0.32) / 0.68), 1.9) * (1 - smoothstep(0.5, 0.86, s));
    const heat = clamp01(shape * (1.06 - 0.24 * s) + core * 0.35);

    // цвет: край — красно-оранжевый, середина — золото, ядро — почти белое
    let r, g, b;
    if (heat < 0.45) {
      const t = heat / 0.45;
      r = 255;
      g = lerp(88, 152, t);
      b = lerp(24, 38, t);
    } else if (heat < 0.8) {
      const t = (heat - 0.45) / 0.35;
      r = 255;
      g = lerp(152, 216, t);
      b = lerp(38, 98, t);
    } else {
      const t = (heat - 0.8) / 0.2;
      r = 255;
      g = lerp(216, 252, t);
      b = lerp(98, 216, t);
    }
    const edgeA = smoothstep(0.015, 0.3, shape);
    const halo = Math.exp(-Math.pow(dx * 0.9, 2) - Math.pow((s - 0.33) / 0.3, 2)) * 0.2;
    const alpha = clamp01(edgeA * (0.86 + 0.14 * core) + halo * (1 - edgeA) * 0.7);
    // лёгкая искра у самого основания
    if (alpha <= 0.002) {
      out[0] = 255; out[1] = 150; out[2] = 60; out[3] = 0;
      return;
    }
    if (edgeA < 0.25 && halo > 0) {
      const hm = halo * 0.9;
      r = lerp(255, r, edgeA / 0.25);
      g = lerp(150, g, edgeA / 0.25);
      b = lerp(56, b, edgeA / 0.25);
    }
    out[0] = r; out[1] = g; out[2] = b; out[3] = alpha * 255;
  });
  return toTexture(canvas, true, false);
}

export function buildSteam(seed) {
  const S = 256;
  const seed0 = seed || 0x57EA;
  const canvas = makeCanvas(S, S);
  const n1 = makePeriodicNoise(seed0 + 1);
  const n2 = makePeriodicNoise(seed0 + 2);
  const n3 = makePeriodicNoise(seed0 + 3);
  paintPixels(canvas, function (u, v, x, y, out) {
    const px = (u - 0.5) * 2;
    const py = (v - 0.5) * 2;
    // rise: 0 внизу, 1 вверху
    const rise = clamp01((0.88 - py) / 1.72);
    const nA = n1.fbm(u, v, 3, 4, 3) - 0.5;
    const nB = n2.fbm(u, v, 7, 6, 3) - 0.5;
    const nC = n3.fbm(u, v, 18, 14, 2) - 0.5;
    // извилистый столбик, расширяющийся кверху
    const cx = Math.sin(rise * 5.2 + 0.4) * 0.16 * (0.35 + rise) + nA * 0.4;
    const width = 0.24 + 0.36 * Math.pow(rise, 0.72);
    const dx = (px - cx) / width;
    // основное тело пара + отдельные клубы + тонкий хвостик у основания
    const body = Math.exp(-dx * dx * 1.35);
    const billow = smoothstep(-0.14, 0.3, nB + nC * 0.55) * Math.exp(-dx * dx * 0.8);
    const tail = Math.exp(-Math.pow((rise - 0.22) / 0.24, 2)) * Math.exp(-dx * dx * 2.6) * 0.9;
    let a = body * (0.42 + 0.38 * smoothstep(0.0, 0.4, rise)) + billow * 0.42 + tail * 0.3;
    a *= smoothstep(0.0, 0.14, rise) * (1 - smoothstep(0.68, 1.0, rise));
    // мягкий круглый край
    const rr = Math.sqrt(px * px + py * py);
    a *= 1 - smoothstep(0.66, 0.98, rr);
    a = clamp01(a) * 0.85;
    out[0] = 252;
    out[1] = 248;
    out[2] = 240;
    out[3] = a * 255;
  });
  return toTexture(canvas, true, false);
}

export function buildHeart(seed) {
  const S = 256;
  const seed0 = seed || 0x4EA27;
  const canvas = makeCanvas(S, S);
  const n1 = makePeriodicNoise(seed0 + 1);

  // Параметрический контур сердца: x = 16 sin^3 t,
  // y = 13 cos t - 5 cos 2t - 2 cos 3t - cos 4t. Масштабируем под 256x256.
  const P = [];
  const NP = 160;
  for (let i = 0; i < NP; i++) {
    const t = (i / NP) * TAU;
    const sx = 16 * Math.pow(Math.sin(t), 3);
    const sy = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
    P.push([128 + sx * 5.7, 128 - (sy + 2.5) * 5.7]);
  }

  // Точное расстояние до контура (px): <0 внутри, >0 снаружи.
  function heartSDF(x, y) {
    let inside = false;
    let best = 1e9;
    for (let i = 0, j = NP - 1; i < NP; j = i, i++) {
      const ax = P[j][0], ay = P[j][1], bx = P[i][0], by = P[i][1];
      if (((ay > y) !== (by > y)) && (x < (bx - ax) * (y - ay) / (by - ay) + ax)) inside = !inside;
      const vx = bx - ax, vy = by - ay;
      const wx = x - ax, wy = y - ay;
      const len2 = vx * vx + vy * vy;
      let t = len2 > 0 ? (wx * vx + wy * vy) / len2 : 0;
      if (t < 0) t = 0; else if (t > 1) t = 1;
      const dx = x - (ax + vx * t), dy = y - (ay + vy * t);
      const d2 = dx * dx + dy * dy;
      if (d2 < best) best = d2;
    }
    const d = Math.sqrt(best);
    return inside ? -d : d;
  }

  paintPixels(canvas, function (u, v, x, y, out) {
    const d = heartSDF(x + 0.5, y + 0.5);
    const inside = smoothstep(1.4, -1.2, d);
    // мягкое тёплое свечение вокруг
    const glowN = Math.max(0, d);
    const glow = Math.exp(-glowN / 9.5) * 0.42 + Math.exp(-glowN / 30) * 0.16;
    let alpha = clamp01(inside + glow * (1 - inside));
    alpha *= 1 - smoothstep(104, 126, Math.max(Math.abs(x + 0.5 - 128), Math.abs(y + 0.5 - 128)));
    // цвет: кораллово-терракотовый градиент с бликом в верхней левой доле
    const nx = (x + 0.5 - 128) / 90;
    const ny = (y + 0.5 - 128) / 90;
    const hl = Math.exp(-(((nx + 0.36) * (nx + 0.36)) / 0.1 + ((ny + 0.38) * (ny + 0.38)) / 0.07));
    const edge = inside > 0.01 ? clamp01((-d) / 26) : 0;
    const grad = clamp01(0.48 + 0.36 * (-ny) - 0.12 * nx + edge * 0.16);
    let r = lerp(196, 240, grad);
    let g = lerp(68, 118, grad);
    let b = lerp(58, 96, grad);
    // снаружи (свечение) — теплее и краснее
    if (inside < 0.99) {
      r = lerp(244, r, inside);
      g = lerp(128, g, inside);
      b = lerp(106, b, inside);
    }
    r = lerp(r, 255, hl * 0.62 * inside);
    g = lerp(g, 236, hl * 0.62 * inside);
    b = lerp(b, 218, hl * 0.62 * inside);
    // лёгкая тёмная кромка у нижнего края для объёма
    const rim = inside * Math.exp(-Math.pow((d + 3) / 2.2, 2));
    r *= 1 - rim * 0.1;
    g *= 1 - rim * 0.14;
    b *= 1 - rim * 0.14;
    const grain = (n1.fbm(u, v, 28, 28, 2) - 0.5) * 9;
    r += grain;
    g += grain * 0.7;
    b += grain * 0.6;
    if (alpha <= 0.002) {
      out[0] = 230; out[1] = 110; out[2] = 96; out[3] = 0;
      return;
    }
    out[0] = clamp(r, 0, 255);
    out[1] = clamp(g, 0, 255);
    out[2] = clamp(b, 0, 255);
    out[3] = alpha * 255;
  });
  return toTexture(canvas, true, false);
}
