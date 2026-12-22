/**
 * window-sky.js — окна с видом на улочку: общий контекст сцены и дальний план.
 * Часть 1 из 3: makeWindowContext, небо/звёзды/луна, облака, дальний город,
 * мостовая, стены, трубы и двускатные крыши. Продолжение — window-houses.js
 * (окна, двери, навесы, дома, дым, блики) и window-foreground.js (дерево,
 * фонарь, светлячки, финальная атмосфера и сборка createTextures).
 */

import { TAU, lerp, hex, css, mulberry32, makeCanvas } from './core-wood.js';
import { pathStar4 } from './signage.js';

// ============================================================================
//  ОКНА С ВИДОМ НА УЛОЧКУ: windowDusk / windowNight (768x1024)
// ============================================================================

export function makeWindowContext(mode, seed) {
  const W = 768;
  const H = 1024;
  const night = mode === 'night';
  const seed0 = seed || (night ? 0x91A7 : 0xD05C);
  const rnd = mulberry32(seed0);
  const canvas = makeCanvas(W, H);
  const c = canvas.getContext('2d');
  c.lineJoin = 'round';
  c.lineCap = 'round';

  // Палитра интерфейсных деталей (окна, рамы, двери).
  const UI = night ? {
    frame: '#1b1930', frameHi: '#4b4568', trim: '#2b2438',
    glassWarmA: '#fff8dc', glassWarmB: '#ffd67c', glassWarmC: '#ef983e'
  } : {
    frame: '#3e2a22', frameHi: '#754f38', trim: '#4a3026',
    glassWarmA: '#fff4c8', glassWarmB: '#ffd277', glassWarmC: '#f29a48'
  };

  // Цвета крыш: [night?] warm / deep / moss.
  function makeRoofPal(tone) {
    if (night) {
      if (tone === 'deep') {
        return { tiles: ['#583146', '#4b2a41', '#65384a', '#43263c', '#6f3d4a', '#3b2338'], hi: '#7a4352', mid: '#533049', lo: '#2c1c38', shadow: '#160f28', fascia: '#151226', ridge: '#30243f' };
      }
      if (tone === 'moss') {
        return { tiles: ['#4c4744', '#3f4d4a', '#5c4a48', '#3b4348', '#4e3a44', '#35444a'], hi: '#6a6a5e', mid: '#474a52', lo: '#262a3e', shadow: '#140f26', fascia: '#151226', ridge: '#383a4c' };
      }
      return { tiles: ['#6c3c48', '#7a4550', '#633648', '#884c52', '#593044', '#915657'], hi: '#9c5862', mid: '#683a4d', lo: '#38233f', shadow: '#160f28', fascia: '#151226', ridge: '#3a2848' };
    }
    if (tone === 'deep') {
      return { tiles: ['#8f4134', '#9c4a39', '#7d372d', '#aa5740', '#6d2f29', '#b36146'], hi: '#d28a62', mid: '#a4523c', lo: '#743628', shadow: '#3b1c1a', fascia: '#43261e', ridge: '#8a4634' };
    }
    if (tone === 'moss') {
      return { tiles: ['#9a6a4a', '#8a7a50', '#a4563c', '#7d7a4c', '#b46a48', '#6f7448'], hi: '#d8a26a', mid: '#a06a48', lo: '#6e4a36', shadow: '#38201c', fascia: '#43261e', ridge: '#a37048' };
    }
    return { tiles: ['#b8593c', '#c46a45', '#a54b34', '#d27b50', '#96422f', '#d68a5a'], hi: '#e0905f', mid: '#bd6442', lo: '#7d382b', shadow: '#40201c', fascia: '#4a2b22', ridge: '#c06a48' };
  }
  const ROOF = {
    warm: makeRoofPal('warm'),
    deep: makeRoofPal('deep'),
    moss: makeRoofPal('moss')
  };

  /** Мягкое радиальное пятно (свет, дымка, тень). */
  function softEllipse(x, y, rx, ry, rgb, a, rot) {
    if (a <= 0.0005) return;
    c.save();
    c.translate(x, y);
    if (rot) c.rotate(rot);
    c.scale(1, ry / Math.max(0.001, rx));
    const g = c.createRadialGradient(0, 0, 0, 0, 0, rx);
    g.addColorStop(0, css(rgb, a));
    g.addColorStop(0.55, css(rgb, a * 0.72));
    g.addColorStop(0.82, css(rgb, a * 0.24));
    g.addColorStop(1, css(rgb, 0));
    c.fillStyle = g;
    c.beginPath();
    c.arc(0, 0, rx, 0, TAU);
    c.fill();
    c.restore();
  }

  return { W, H, night, seed0, rnd, canvas, c, UI, ROOF, softEllipse };
}

// ==========================================================================
//  1. НЕБО, ЗВЁЗДЫ/ЛУНА, ОБЛАКА, ПТИЦЫ
// ==========================================================================
export function drawSky(ctx) {
  const { W, night, seed0, c, softEllipse } = ctx;
  const stops = night
    ? [[0, '#050a1c'], [0.22, '#0a1532'], [0.45, '#14244e'], [0.64, '#223568'], [0.8, '#36487e'], [0.93, '#585986'], [1, '#776489']]
    : [[0, '#364374'], [0.18, '#56608e'], [0.36, '#8e6e96'], [0.52, '#c37f8c'], [0.66, '#e79372'], [0.78, '#f4aa62'], [0.9, '#f9c878'], [1, '#fbe1a2']];
  const g = c.createLinearGradient(0, 0, 0, 760);
  for (let i = 0; i < stops.length; i++) g.addColorStop(stops[i][0], stops[i][1]);
  c.fillStyle = g;
  c.fillRect(0, 0, W, 760);

  if (night) {
    // Звёзды: большинство мелкие, несколько — с лучиками и ореолом.
    const sr = mulberry32(seed0 + 101);
    for (let i = 0; i < 150; i++) {
      const sx = sr() * W;
      const sy = Math.pow(sr(), 1.25) * 545;
      const mag = sr();
      const r = 0.55 + mag * mag * 1.7;
      const a = 0.3 + mag * 0.68;
      const tint = sr();
      const col = tint < 0.2 ? [255, 224, 190] : tint < 0.45 ? [214, 224, 255] : [245, 240, 235];
      if (mag > 0.86) {
        softEllipse(sx, sy, 9 + mag * 7, 9 + mag * 7, col, 0.34);
        c.fillStyle = css(col, 0.95);
        pathStar4(c, sx, sy, 3.2 + mag * 3.4, 0.16);
        c.fill();
      }
      c.fillStyle = css(col, a);
      c.beginPath();
      c.arc(sx, sy, r, 0, TAU);
      c.fill();
    }
    // Луна (серп на отдельном слое, чтобы вырезать тень, не трогая небо).
    const mx = 604;
    const my = 146;
    softEllipse(mx, my, 190, 190, [186, 200, 255], 0.2);
    softEllipse(mx, my, 92, 92, [224, 230, 255], 0.22);
    const moonC = makeCanvas(180, 180);
    const mc = moonC.getContext('2d');
    mc.fillStyle = '#f5efd9';
    mc.beginPath(); mc.arc(90, 90, 42, 0, TAU); mc.fill();
    // лёгкие кратеры на освещённой части
    mc.fillStyle = 'rgba(196,186,160,0.4)';
    mc.beginPath(); mc.arc(70, 78, 8, 0, TAU); mc.fill();
    mc.beginPath(); mc.arc(84, 110, 5, 0, TAU); mc.fill();
    mc.beginPath(); mc.arc(60, 102, 3.6, 0, TAU); mc.fill();
    mc.globalCompositeOperation = 'destination-out';
    mc.beginPath(); mc.arc(104, 80, 37, 0, TAU); mc.fill();
    mc.globalCompositeOperation = 'source-over';
    c.drawImage(moonC, mx - 90, my - 90);
    // тёплое свечение у горизонта (далёкие огни города)
    softEllipse(400, 640, 380, 120, [255, 178, 110], 0.14);
  } else {
    // Закатное солнце у горизонта.
    softEllipse(336, 604, 330, 250, [255, 196, 118], 0.42);
    softEllipse(336, 604, 160, 140, [255, 224, 160], 0.62);
    const sg = c.createRadialGradient(336, 600, 0, 336, 600, 44);
    sg.addColorStop(0, '#fff7d6');
    sg.addColorStop(0.65, '#ffe08c');
    sg.addColorStop(1, 'rgba(255,196,110,0.0)');
    c.fillStyle = sg;
    c.beginPath(); c.arc(336, 600, 46, 0, TAU); c.fill();
    // высокие перистые облака
    softEllipse(120, 238, 130, 15, [255, 198, 168], 0.3, -0.06);
    softEllipse(610, 190, 150, 13, [255, 190, 160], 0.28, 0.05);
    softEllipse(480, 330, 120, 10, [255, 204, 156], 0.26, -0.03);
    // птицы
    const birds = [[458, 210, 9], [482, 194, 7], [510, 222, 8], [398, 262, 7], [428, 244, 6], [562, 176, 6], [436, 300, 5]];
    c.strokeStyle = 'rgba(58,36,52,0.68)';
    c.lineWidth = 2.1;
    for (let i = 0; i < birds.length; i++) {
      const b = birds[i];
      const flap = i % 2 === 0 ? 2.6 : -1.2;
      c.beginPath();
      c.moveTo(b[0] - b[2], b[1] + flap);
      c.quadraticCurveTo(b[0] - b[2] * 0.4, b[1] - b[2] * 0.55, b[0], b[1]);
      c.quadraticCurveTo(b[0] + b[2] * 0.4, b[1] - b[2] * 0.55, b[0] + b[2], b[1] + flap);
      c.stroke();
    }
  }
}

// Облака: мягкие клочья с подсвеченным низом.
export function drawCloud(ctx, cx, cy, w, h, topRgb, botRgb, alpha, nBlobs) {
  const { rnd, softEllipse } = ctx;
  const n = nBlobs || 8;
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n;
    const env = Math.sin(t * Math.PI);
    const bx = cx + (t - 0.5) * w + (rnd() - 0.5) * w * 0.08;
    const by = cy - env * h * 0.22 + (rnd() - 0.5) * h * 0.16;
    const rx = w * (0.1 + 0.15 * env) * lerp(0.8, 1.25, rnd());
    const ry = h * (0.34 + 0.34 * env) * lerp(0.8, 1.2, rnd());
    softEllipse(bx + (rnd() - 0.5) * rx * 0.4, by + ry * 0.36, rx * 0.96, ry * 0.7, botRgb, alpha * 0.8);
    softEllipse(bx, by - ry * 0.22, rx, ry, topRgb, alpha);
  }
}

export function drawClouds(ctx) {
  const { night } = ctx;
  if (night) {
    drawCloud(ctx, 160, 196, 270, 46, [34, 48, 92], [82, 96, 146], 0.5);
    drawCloud(ctx, 560, 268, 270, 42, [32, 46, 90], [78, 92, 140], 0.44);
    drawCloud(ctx, 300, 366, 310, 32, [42, 54, 98], [96, 104, 148], 0.36);
    drawCloud(ctx, 668, 418, 210, 26, [50, 58, 102], [104, 108, 150], 0.3);
    drawCloud(ctx, 90, 424, 190, 22, [48, 56, 100], [100, 104, 146], 0.28);
  } else {
    drawCloud(ctx, 140, 158, 260, 52, [124, 104, 150], [255, 178, 130], 0.5);
    drawCloud(ctx, 566, 100, 290, 56, [114, 98, 148], [255, 182, 134], 0.48);
    drawCloud(ctx, 690, 252, 240, 44, [150, 114, 144], [255, 192, 138], 0.46);
    drawCloud(ctx, 330, 304, 270, 38, [166, 114, 140], [255, 188, 130], 0.44);
    drawCloud(ctx, 92, 372, 200, 30, [182, 128, 138], [255, 196, 142], 0.4);
    drawCloud(ctx, 486, 430, 220, 26, [205, 142, 130], [255, 196, 132], 0.34);
  }
}

// ==========================================================================
//  2. ДАЛЬНИЙ ПЛАН: холмы, крыши, часовня, деревья, огоньки
// ==========================================================================
export function drawFarTown(ctx) {
  const { night, c, softEllipse } = ctx;
  const hill = night ? '#0e1838' : '#6d4f6d';
  c.fillStyle = hill;
  c.beginPath();
  c.moveTo(0, 846);
  c.lineTo(0, 664);
  c.bezierCurveTo(90, 638, 170, 654, 250, 652);
  c.bezierCurveTo(360, 636, 450, 648, 540, 654);
  c.bezierCurveTo(630, 642, 700, 646, 768, 654);
  c.lineTo(768, 846);
  c.closePath();
  c.fill();

  const farRoof = night ? '#162046' : '#76566e';
  const farHi = night ? '#24305a' : '#96697a';
  function farHouse(x0, x1, baseY, peakX, peakY) {
    c.fillStyle = farRoof;
    c.fillRect(x0, peakY + 16, x1 - x0, baseY - peakY);
    c.beginPath();
    c.moveTo(x0 - 4, peakY + 24);
    c.lineTo(peakX, peakY);
    c.lineTo(x1 + 4, peakY + 24);
    c.closePath();
    c.fillStyle = farHi;
    c.fill();
    c.fillStyle = 'rgba(14,10,28,0.35)';
    c.beginPath();
    c.moveTo(peakX, peakY);
    c.lineTo(x1 + 4, peakY + 24);
    c.lineTo(x1 + 4, peakY + 36);
    c.lineTo(peakX, peakY + 12);
    c.closePath();
    c.fill();
  }
  farHouse(-18, 98, 700, 46, 584);
  farHouse(274, 362, 690, 318, 590);
  farHouse(372, 462, 700, 420, 602);
  farHouse(470, 590, 692, 532, 588);
  farHouse(628, 706, 700, 664, 604);
  farHouse(700, 776, 700, 742, 618);

  // дальние деревья
  const farTree = night ? '#0c1532' : '#5f4562';
  const fTrees = [[6, 636, 30, 40], [116, 636, 24, 32], [286, 630, 22, 28], [470, 634, 28, 34], [608, 634, 24, 28], [756, 626, 32, 40]];
  for (let i = 0; i < fTrees.length; i++) {
    const t = fTrees[i];
    softEllipse(t[0], t[1], t[2], t[3], hex(farTree), 0.9);
    softEllipse(t[0] - t[2] * 0.4, t[1] + t[3] * 0.25, t[2] * 0.7, t[3] * 0.7, hex(farTree), 0.85);
    softEllipse(t[0] + t[2] * 0.45, t[1] + t[3] * 0.2, t[2] * 0.66, t[3] * 0.66, hex(farTree), 0.85);
  }

  // дальние тёплые окошки
  const tw = [[46, 642], [60, 644], [316, 632], [334, 630], [424, 640], [444, 638], [522, 632], [540, 630], [664, 646], [680, 644], [738, 650], [96, 650]];
  for (let i = 0; i < tw.length; i++) {
    const w0 = tw[i];
    softEllipse(w0[0], w0[1] + 3, 11, 8, [255, 196, 118], night ? 0.46 : 0.34);
    c.fillStyle = night ? '#ffe1a2' : '#ffd892';
    c.fillRect(w0[0] - 2.2, w0[1] - 1, 4.4, 6.2);
  }

  // Часовня с часами (слева от центра).
  const towerCol = night ? '#182246' : '#6b4b6a';
  const towerHi = night ? '#364272' : '#a67383';
  c.fillStyle = towerCol;
  c.fillRect(211, 520, 40, 200);
  c.fillStyle = towerHi;
  c.fillRect(242, 520, 9, 200);
  c.fillStyle = towerCol;
  c.beginPath();
  c.moveTo(202, 523);
  c.lineTo(231, 438);
  c.lineTo(260, 523);
  c.closePath();
  c.fill();
  c.fillStyle = towerHi;
  c.beginPath();
  c.moveTo(231, 438);
  c.lineTo(260, 523);
  c.lineTo(251, 523);
  c.lineTo(231, 461);
  c.closePath();
  c.fill();
  // крест
  c.strokeStyle = night ? '#858cb8' : '#8a6478';
  c.lineWidth = 2.6;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(231, 438);
  c.lineTo(231, 416);
  c.moveTo(225, 425);
  c.lineTo(237, 425);
  c.stroke();
  // часы
  softEllipse(231, 562, 38, 38, [255, 204, 130], night ? 0.42 : 0.22);
  c.fillStyle = night ? '#ffe4a8' : '#f6d9a0';
  c.beginPath(); c.arc(231, 562, 11, 0, TAU); c.fill();
  c.strokeStyle = night ? '#3a3050' : '#6a4a44';
  c.lineWidth = 2;
  c.stroke();
  c.beginPath();
  c.moveTo(231, 562);
  c.lineTo(231, 554);
  c.moveTo(231, 562);
  c.lineTo(237, 565);
  c.stroke();
  // бойница
  c.fillStyle = night ? '#0d1430' : '#4a3450';
  c.beginPath();
  c.moveTo(225, 612);
  c.lineTo(225, 596);
  c.quadraticCurveTo(231, 588, 237, 596);
  c.lineTo(237, 612);
  c.closePath();
  c.fill();

  // Малая колоколенка справа.
  const tower2 = night ? '#131d40' : '#5e4566';
  c.fillStyle = tower2;
  c.fillRect(709, 560, 26, 160);
  c.fillStyle = night ? '#28345e' : '#8a6178';
  c.fillRect(731, 560, 4, 160);
  c.fillStyle = tower2;
  c.beginPath();
  c.moveTo(704, 562);
  c.lineTo(722, 504);
  c.lineTo(740, 562);
  c.closePath();
  c.fill();
  c.strokeStyle = night ? '#858cb8' : '#8a6478';
  c.lineWidth = 2.2;
  c.beginPath();
  c.moveTo(722, 504);
  c.lineTo(722, 490);
  c.moveTo(718, 497);
  c.lineTo(726, 497);
  c.stroke();
  softEllipse(722, 586, 13, 15, [255, 196, 120], 0.42);
  c.fillStyle = night ? '#ffe0a2' : '#ffd692';
  c.beginPath();
  c.moveTo(718, 592);
  c.lineTo(718, 580);
  c.quadraticCurveTo(722, 574, 726, 580);
  c.lineTo(726, 592);
  c.closePath();
  c.fill();
}

// ==========================================================================
//  3. МОСТОВАЯ
// ==========================================================================
export function drawGround(ctx) {
  const { W, H, night, c, softEllipse } = ctx;
  const g = c.createLinearGradient(0, 844, 0, H);
  if (night) {
    g.addColorStop(0, '#2b2d52');
    g.addColorStop(0.35, '#191d3e');
    g.addColorStop(1, '#070b20');
  } else {
    g.addColorStop(0, '#7d5960');
    g.addColorStop(0.4, '#5d4351');
    g.addColorStop(1, '#2e2537');
  }
  c.fillStyle = g;
  c.fillRect(0, 844, W, H - 844);

  const rows = [
    { y: 848, h: 10, sw: 42, off: 0 },
    { y: 858, h: 12, sw: 48, off: 17 },
    { y: 870, h: 14, sw: 54, off: 6 },
    { y: 884, h: 17, sw: 62, off: 25 },
    { y: 901, h: 20, sw: 72, off: 10 },
    { y: 921, h: 25, sw: 84, off: 34 },
    { y: 946, h: 29, sw: 98, off: 14 },
    { y: 975, h: 35, sw: 116, off: 42 },
    { y: 1010, h: 40, sw: 138, off: 20 }
  ];
  const cols = night
    ? ['#242e58', '#2d3866', '#1e274e', '#323d6e', '#27305e', '#3b4372']
    : ['#7e5c63', '#8b6668', '#70505d', '#95716d', '#7c5965', '#866369'];
  const gr = mulberry32(0xC0BB);
  for (let r = 0; r < rows.length; r++) {
    const row = rows[r];
    c.fillStyle = night ? 'rgba(6,8,22,0.62)' : 'rgba(34,22,32,0.6)';
    c.fillRect(0, row.y, W, row.h);
    const gap = Math.max(2, row.h * 0.15);
    for (let x = -row.off; x < W + row.sw; x += row.sw) {
      const x0 = x + (gr() - 0.5) * 5;
      const wS = row.sw - gap + (gr() - 0.5) * 5;
      const hS = row.h - gap * 1.35 + (gr() - 0.5) * 2;
      const col = cols[Math.floor(gr() * cols.length)];
      const rad = Math.min(hS * 0.46, wS * 0.32, 10);
      const rx0 = x0 + gap * 0.5;
      const ry0 = row.y + gap * 0.55;
      c.beginPath();
      c.roundRect(rx0, ry0, wS, hS, rad);
      c.fillStyle = col;
      c.fill();
      // верхний светлый поясок
      c.fillStyle = night ? 'rgba(172,188,242,0.2)' : 'rgba(255,232,210,0.22)';
      c.beginPath();
      c.roundRect(rx0 + rad * 0.4, ry0 + 1.2, wS - rad * 0.8, Math.max(1.2, hS * 0.13), 2);
      c.fill();
      // нижняя тень
      c.fillStyle = 'rgba(8,6,16,0.3)';
      c.beginPath();
      c.roundRect(rx0 + rad * 0.5, ry0 + hS * 0.76, wS - rad, Math.max(1.2, hS * 0.13), 2);
      c.fill();
      // лёгкая вариация пятна на камне
      if (gr() < 0.4) {
        softEllipse(rx0 + wS * (0.3 + gr() * 0.4), ry0 + hS * 0.5, wS * 0.3, hS * 0.3, night ? [110, 128, 190] : [255, 224, 196], 0.08);
      }
    }
  }
}

// ==========================================================================
//  4. ЭЛЕМЕНТЫ ДОМОВ
// ==========================================================================
export function drawWall(ctx, x, w, yTop, yBot, cols, seeded) {
  const { night, c, softEllipse } = ctx;
  const g = c.createLinearGradient(0, yTop, 0, yBot);
  g.addColorStop(0, cols[0]);
  g.addColorStop(0.45, cols[1]);
  g.addColorStop(1, cols[2]);
  c.fillStyle = g;
  c.fillRect(x, yTop, w, yBot - yTop);
  const gs = c.createLinearGradient(x, 0, x + w, 0);
  gs.addColorStop(0, 'rgba(16,10,24,0)');
  gs.addColorStop(0.56, 'rgba(16,10,24,0.02)');
  gs.addColorStop(1, 'rgba(16,10,24,' + (night ? '0.46' : '0.24') + ')');
  c.fillStyle = gs;
  c.fillRect(x, yTop, w, yBot - yTop);

  c.save();
  c.beginPath();
  c.rect(x, yTop, w, yBot - yTop);
  c.clip();
  const r = mulberry32(seeded || 7);
  const dd = night ? [12, 12, 32] : [92, 54, 44];
  for (let i = 0; i < 16; i++) {
    const px = x + r() * w;
    const py = lerp(yTop + 10, yBot - 12, r());
    softEllipse(px, py, lerp(10, 36, r()), lerp(6, 20, r()), dd, lerp(0.06, 0.18, r()));
  }
  for (let i = 0; i < 7; i++) {
    const px = x + r() * w;
    const py = lerp(yTop + 10, yBot - 30, r());
    softEllipse(px, py, lerp(6, 18, r()), lerp(14, 40, r()), night ? [120, 132, 184] : [255, 228, 188], lerp(0.05, 0.13, r()));
  }
  // потёки от карниза
  for (let i = 0; i < 5; i++) {
    const px = x + 8 + r() * (w - 16);
    const hgt = lerp(34, 78, r());
    const g2 = c.createLinearGradient(0, yTop, 0, yTop + hgt);
    g2.addColorStop(0, 'rgba(28,16,26,0.25)');
    g2.addColorStop(1, 'rgba(28,16,26,0)');
    c.fillStyle = g2;
    c.fillRect(px, yTop, lerp(2.5, 7, r()), hgt);
  }
  c.restore();

  // каменный цоколь
  c.fillStyle = night ? '#2b2d4a' : '#9a8169';
  c.fillRect(x, yBot - 13, w, 13);
  c.fillStyle = night ? 'rgba(162,172,222,0.24)' : 'rgba(255,236,206,0.4)';
  c.fillRect(x, yBot - 13, w, 2);
  c.strokeStyle = 'rgba(18,12,20,0.3)';
  c.lineWidth = 1.2;
  const br = mulberry32((seeded || 7) + 5);
  for (let px = x + 10 + br() * 10; px < x + w - 4; px += lerp(20, 34, br())) {
    c.beginPath();
    c.moveTo(px, yBot - 11);
    c.lineTo(px + 1.5, yBot);
    c.stroke();
  }
  c.strokeStyle = 'rgba(18,12,20,0.36)';
  c.lineWidth = 1.5;
  c.beginPath();
  c.moveTo(x, yBot - 13);
  c.lineTo(x + w, yBot - 13);
  c.stroke();
}

export function drawChimney(ctx, x, topY, bottomY, w) {
  const { night, c } = ctx;
  const cols = night ? ['#3a2940', '#4a3048', '#30233c'] : ['#ad6952', '#c07a5c', '#985a48'];
  const g = c.createLinearGradient(x, 0, x + w, 0);
  g.addColorStop(0, cols[0]);
  g.addColorStop(0.45, cols[1]);
  g.addColorStop(1, cols[2]);
  c.fillStyle = g;
  c.fillRect(x, topY, w, bottomY - topY);
  // кирпичные швы
  c.strokeStyle = 'rgba(28,16,20,0.32)';
  c.lineWidth = 1.2;
  for (let yy = topY + 9; yy < bottomY; yy += 9) {
    c.beginPath();
    c.moveTo(x + 1, yy);
    c.lineTo(x + w - 1, yy);
    c.stroke();
  }
  // карниз-колпак
  c.fillStyle = night ? '#3b3d5f' : '#d9b28a';
  c.beginPath();
  c.roundRect(x - 4, topY - 6, w + 8, 8, 3);
  c.fill();
  c.fillStyle = 'rgba(255,236,208,' + (night ? '0.14' : '0.32') + ')';
  c.fillRect(x - 2, topY - 5.2, w + 4, 1.8);
  // дымовые горшочки
  c.fillStyle = night ? '#2f2c4a' : '#a45c44';
  c.beginPath();
  c.roundRect(x + w * 0.2, topY - 16, w * 0.24, 12, 2.5);
  c.fill();
  c.beginPath();
  c.roundRect(x + w * 0.56, topY - 16, w * 0.24, 12, 2.5);
  c.fill();
  c.fillStyle = 'rgba(255,236,208,' + (night ? '0.15' : '0.28') + ')';
  c.fillRect(x + w * 0.2 + 1.6, topY - 15.4, w * 0.24 - 3.2, 1.5);
  c.fillRect(x + w * 0.56 + 1.6, topY - 15.4, w * 0.24 - 3.2, 1.5);
}

export function drawGableRoof(ctx, xL, xR, eavesY, peakX, peakY, tone, seeded) {
  const { night, c, ROOF, softEllipse } = ctx;
  const pal = ROOF[tone];
  const left = xL - 12;
  const right = xR + 12;
  const tr = mulberry32(seeded || 1);
  c.save();
  c.beginPath();
  c.moveTo(left, eavesY + 7);
  c.lineTo(peakX, peakY);
  c.lineTo(right, eavesY + 7);
  c.lineTo(right, eavesY + 18);
  c.lineTo(left, eavesY + 18);
  c.closePath();
  const g = c.createLinearGradient(peakX, peakY, peakX, eavesY + 18);
  g.addColorStop(0, pal.hi);
  g.addColorStop(0.5, pal.mid);
  g.addColorStop(1, pal.lo);
  c.fillStyle = g;
  c.fill();
  c.clip();
  const rowStep = 12.5;
  let rowIdx = 0;
  for (let ry = peakY + 4; ry < eavesY + 18; ry += rowStep, rowIdx++) {
    // тень под рядом
    c.fillStyle = pal.shadow;
    c.globalAlpha = 0.36;
    c.fillRect(left - 4, ry + rowStep - 2.4, right - left + 8, 2.6);
    c.globalAlpha = 1;
    const off = (rowIdx & 1) * 8.8;
    const tw = 17.5;
    for (let tx = left - 18 + off; tx < right + 18; tx += tw) {
      const col = pal.tiles[Math.floor(tr() * pal.tiles.length)];
      // черепица со скруглённым низом
      c.beginPath();
      c.moveTo(tx + 0.9, ry);
      c.lineTo(tx + tw - 0.9, ry);
      c.lineTo(tx + tw - 0.9, ry + rowStep - 3.5);
      c.quadraticCurveTo(tx + tw - 0.9, ry + rowStep + 2.2, tx + tw * 0.5, ry + rowStep + 2.2);
      c.quadraticCurveTo(tx + 0.9, ry + rowStep + 2.2, tx + 0.9, ry + rowStep - 3.5);
      c.closePath();
      c.fillStyle = col;
      c.fill();
      // верхний блик
      if (tr() < 0.58) {
        c.fillStyle = 'rgba(255,236,206,' + (night ? '0.1' : '0.16') + ')';
        c.beginPath();
        c.roundRect(tx + 2.6, ry + 1.3, tw - 5.2, 2.4, 1.2);
        c.fill();
      }
      // тёмный правый край
      c.fillStyle = 'rgba(22,12,18,0.2)';
      c.fillRect(tx + tw - 2.8, ry + 2.5, 1.7, rowStep);
    }
  }
  // моховые / пыльные пятна
  for (let i = 0; i < 8; i++) {
    const mx = lerp(left, right, tr());
    const my = lerp(peakY + 18, eavesY + 4, tr());
    const mr = lerp(10, 30, tr());
    softEllipse(mx, my, mr, mr * 0.42, night ? [44, 62, 78] : [104, 110, 74], 0.22, (tr() - 0.5) * 0.5);
  }
  c.restore();

  // тень под свесом на стене
  const gs = c.createLinearGradient(0, eavesY + 10, 0, eavesY + 36);
  gs.addColorStop(0, 'rgba(16,10,20,0.52)');
  gs.addColorStop(1, 'rgba(16,10,20,0)');
  c.fillStyle = gs;
  c.fillRect(left + 4, eavesY + 10, right - left - 8, 28);
  // карнизная доска
  c.fillStyle = pal.fascia;
  c.beginPath();
  c.roundRect(left, eavesY + 8, right - left, 11, 3.5);
  c.fill();
  c.fillStyle = 'rgba(255,230,196,' + (night ? '0.11' : '0.2') + ')';
  c.fillRect(left + 6, eavesY + 9.4, right - left - 12, 2);
  // коньковый гребень + светлая кромка
  c.strokeStyle = pal.ridge;
  c.lineWidth = 4.4;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(left + 1, eavesY + 7);
  c.lineTo(peakX, peakY);
  c.lineTo(right - 1, eavesY + 7);
  c.stroke();
  c.strokeStyle = 'rgba(255,238,214,' + (night ? '0.28' : '0.46') + ')';
  c.lineWidth = 1.6;
  c.beginPath();
  c.moveTo(left + 6, eavesY + 3.4);
  c.lineTo(peakX, peakY - 3.4);
  c.lineTo(right - 6, eavesY + 3.4);
  c.stroke();
}
