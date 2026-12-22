/**
 * window-foreground.js — окна с видом на улочку, часть 3: передний план
 * (дерево, фонарь, светлячки), финальная атмосфера, сборка buildWindowScene
 * и публичный createTextures(). Здесь же собирается итоговый объект текстур.
 */

import { TAU, clamp01, lerp, hex, css, mixRgb, mulberry32, toTexture, buildWood } from './core-wood.js';
import {
  buildPlaster, buildBrick, buildStone,
  buildSoftGlow, buildFlourDust, buildFlame, buildSteam, buildHeart
} from './masonry-sprites.js';
import { buildGingham, buildLinen, buildBurlap, buildWicker, buildRug } from './fabrics-rug.js';
import { buildLabels } from './labels.js';
import { buildChalkboard, buildSign } from './signage.js';
import { makeWindowContext, drawSky, drawClouds, drawFarTown, drawGround } from './window-sky.js';
import { drawHouses, drawSmoke, drawGroundLights } from './window-houses.js';

// ==========================================================================
//  8. ДЕРЕВО С ОСЕННЕЙ ЛИСТВОЙ (левый передний план)
// ==========================================================================
export function drawTree(ctx) {
  const { night, c, softEllipse } = ctx;
  const dark = night ? '#0c0e20' : '#32201d';
  const mid = night ? '#1a1932' : '#4a2f25';
  const lampX = 660;
  const lampY = 548;

  function limb(x0, y0, cx, cy, x1, y1, w0, w1, fill) {
    const N = 18;
    const left = [];
    const right = [];
    for (let i = 0; i <= N; i++) {
      const t = i / N;
      const mt = 1 - t;
      const x = mt * mt * x0 + 2 * mt * t * cx + t * t * x1;
      const y = mt * mt * y0 + 2 * mt * t * cy + t * t * y1;
      const dx = 2 * mt * (cx - x0) + 2 * t * (x1 - cx);
      const dy = 2 * mt * (cy - y0) + 2 * t * (y1 - cy);
      const len = Math.hypot(dx, dy) || 1;
      const nx = -dy / len;
      const ny = dx / len;
      const w = lerp(w0, w1, t) / 2;
      left.push([x + nx * w, y + ny * w]);
      right.push([x - nx * w, y - ny * w]);
    }
    c.beginPath();
    c.moveTo(left[0][0], left[0][1]);
    for (let i = 1; i <= N; i++) c.lineTo(left[i][0], left[i][1]);
    for (let i = N; i >= 0; i--) c.lineTo(right[i][0], right[i][1]);
    c.closePath();
    c.fillStyle = fill;
    c.fill();
  }

  // --- ствол и ветви ---
  const gTrunk = c.createLinearGradient(36, 0, 124, 0);
  if (night) {
    gTrunk.addColorStop(0, '#0b0d1e');
    gTrunk.addColorStop(0.52, '#1a1932');
    gTrunk.addColorStop(0.84, '#2c2b4c');
    gTrunk.addColorStop(1, '#3d3352');
  } else {
    gTrunk.addColorStop(0, '#2c1d1b');
    gTrunk.addColorStop(0.5, '#4a2f25');
    gTrunk.addColorStop(0.84, '#6b4532');
    gTrunk.addColorStop(1, '#85573b');
  }
  limb(78, 1034, 70, 900, 92, 772, 74, 36, gTrunk);
  limb(78, 796, 50, 742, 16, 636, 27, 8, mid);
  limb(84, 788, 58, 690, 88, 588, 22, 7, mid);
  limb(92, 796, 132, 720, 180, 640, 27, 8, dark);
  limb(92, 782, 150, 664, 214, 554, 21, 6, mid);
  limb(90, 772, 118, 630, 150, 520, 19, 6, dark);
  limb(150, 620, 196, 582, 244, 542, 9, 3, mid);
  limb(180, 646, 224, 632, 262, 612, 8, 2.6, dark);
  limb(58, 700, 44, 636, 34, 560, 10, 3, mid);
  limb(96, 800, 146, 742, 214, 692, 10, 3.4, dark);
  limb(108, 920, 140, 860, 150, 786, 9, 3, mid);
  // тонкие веточки, выглядывающие из листвы
  limb(244, 542, 262, 530, 284, 516, 4.5, 1.6, dark);
  limb(250, 460, 274, 452, 296, 438, 4, 1.4, mid);
  limb(150, 520, 128, 494, 106, 476, 5, 1.8, mid);
  limb(88, 588, 68, 566, 58, 546, 5, 1.8, dark);

  // кора
  c.save();
  c.lineCap = 'round';
  const brd = mulberry32(0xBA2C);
  for (let i = 0; i < 18; i++) {
    const yy = 798 + brd() * 204;
    const xx = 62 + brd() * 28;
    c.strokeStyle = night ? 'rgba(4,6,16,0.5)' : 'rgba(26,14,14,0.42)';
    c.lineWidth = lerp(1.4, 3.2, brd());
    c.beginPath();
    c.moveTo(xx, yy);
    c.quadraticCurveTo(xx + 4 + brd() * 6, yy + 14, xx + 2 + brd() * 8, yy + 30 + brd() * 18);
    c.stroke();
  }
  // тёплый блик по правой кромке ствола
  c.strokeStyle = night ? 'rgba(255,200,130,0.34)' : 'rgba(255,214,160,0.28)';
  c.lineWidth = 4.2;
  c.beginPath();
  c.moveTo(103, 1014);
  c.quadraticCurveTo(100, 900, 108, 802);
  c.stroke();
  c.strokeStyle = night ? 'rgba(166,178,235,0.22)' : 'rgba(255,236,200,0.2)';
  c.lineWidth = 2.2;
  c.beginPath();
  c.moveTo(99, 996);
  c.quadraticCurveTo(96, 900, 103, 820);
  c.stroke();
  c.restore();

  // --- листва ---
  const clusters = [
    [30, 80, 72], [110, 62, 84], [195, 70, 78], [270, 110, 64], [322, 166, 50],
    [36, 160, 80], [120, 146, 90], [210, 148, 84], [286, 204, 62],
    [20, 244, 76], [96, 240, 92], [178, 246, 88], [254, 270, 74], [306, 298, 44],
    [44, 330, 78], [128, 332, 90], [214, 340, 80], [278, 374, 52],
    [34, 412, 72], [112, 418, 84], [190, 426, 72], [250, 446, 50],
    [58, 490, 64], [134, 496, 74], [204, 504, 60],
    [44, 558, 56], [112, 564, 64], [172, 564, 52],
    [68, 602, 40], [126, 612, 38], [220, 604, 32]
  ];
  const leafDark = night ? ['#111b30', '#172238', '#1c2538', '#131b2e'] : ['#4c3a24', '#5b4528', '#62482a', '#3f3a2a'];
  const leafMid = night ? ['#30343f', '#3b3b42', '#454038', '#2c3748'] : ['#9b602e', '#b26d31', '#a8682e', '#8f7a3c'];
  const leafBright = night ? ['#6f5738', '#88673c', '#a3753e', '#b88444'] : ['#d99743', '#e7ae56', '#d08b39', '#eec66f', '#e2b45c'];
  const leafOlive = night ? ['#333f45', '#3d4a48', '#2b343d'] : ['#7e8648', '#939a58', '#6c7a42'];

  // тёмная подложка крон
  for (let i = 0; i < clusters.length; i++) {
    const cl = clusters[i];
    const r = cl[2];
    const warm = night ? clamp01(1 - Math.hypot(cl[0] - lampX, cl[1] - lampY) / 430) : 0;
    softEllipse(cl[0], cl[1] + 4, r * 1.14, r * 0.98, night ? [9, 15, 32] : [40, 28, 25], 0.9);
    softEllipse(cl[0] + r * 0.16, cl[1] - r * 0.14, r * 0.8, r * 0.68, night ? [42, 40, 50] : [106, 68, 34], 0.58);
    if (warm > 0.08) softEllipse(cl[0] + r * 0.34, cl[1] + r * 0.12, r * 0.7, r * 0.52, [156, 106, 52], warm * 0.5);
  }

  const lr = mulberry32(night ? 0xF011 : 0xF012);
  for (let ci = 0; ci < clusters.length; ci++) {
    const cl = clusters[ci];
    const r = cl[2];
    const count = Math.round(r * r * 0.0165);
    for (let i = 0; i < count; i++) {
      const a = lr() * TAU;
      const rad = Math.sqrt(lr()) * r * 0.99;
      const lx = cl[0] + Math.cos(a) * rad;
      const ly = cl[1] + Math.sin(a) * rad * 0.9 - 4;
      const lyLocal = (ly - cl[1]) / r;
      const warm = night
        ? clamp01(1 - Math.hypot(lx - lampX, ly - lampY) / 400) * 0.95
        : clamp01(1 - Math.hypot(lx - lampX, ly - lampY) / 340) * 0.34;
      const t = clamp01(0.44 + 0.26 * Math.cos(a) * (rad / r) + 0.3 * (-lyLocal) + (lr() - 0.5) * 0.64 + warm * 0.34);
      let arr;
      const pick = lr();
      if (pick < 0.1) arr = leafOlive;
      else if (t < 0.35) arr = leafDark;
      else if (t < 0.68) arr = leafMid;
      else arr = leafBright;
      let col = hex(arr[Math.floor(lr() * arr.length)]);
      if (warm > 0.03) {
        const target = night ? [224, 154, 76] : [255, 208, 134];
        col = mixRgb(col, target, clamp01(warm * (0.22 + lr() * 0.5)));
      }
      const len = lerp(10, 17.5, lr()) * (0.88 + 0.22 * (rad / r));
      const wid = len * lerp(0.19, 0.29, lr());
      c.save();
      c.translate(lx, ly);
      c.rotate(lr() * Math.PI);
      c.fillStyle = css(col, 0.95);
      c.beginPath();
      c.ellipse(0, 0, len * 0.5, wid, 0, 0, TAU);
      c.fill();
      if (lr() < 0.3) {
        c.fillStyle = night ? 'rgba(255,214,150,0.16)' : 'rgba(255,236,190,0.22)';
        c.beginPath();
        c.ellipse(-len * 0.12, -wid * 0.25, len * 0.26, wid * 0.36, 0, 0, TAU);
        c.fill();
      }
      c.restore();
    }
  }

  // кружащиеся листья в воздухе
  const fr = mulberry32(night ? 0xFA11 : 0xFA12);
  const fallCols = night ? ['#5a4a38', '#6e573c', '#7a5c3a', '#8a6a40'] : ['#d9963f', '#e6ad52', '#c07a34', '#eac36a', '#b86a30'];
  const nFall = night ? 6 : 10;
  for (let i = 0; i < nFall; i++) {
    const fx = lerp(236, 452, fr());
    const fy = lerp(620, 936, fr());
    const len = lerp(10, 16, fr());
    c.save();
    c.translate(fx, fy);
    c.rotate(fr() * TAU);
    c.fillStyle = css(hex(fallCols[Math.floor(fr() * fallCols.length)]), 0.9);
    c.beginPath();
    c.ellipse(0, 0, len * 0.5, len * 0.24, 0, 0, TAU);
    c.fill();
    c.restore();
  }
}

// ==========================================================================
//  9. ФОНАРЬ (правый передний план)
// ==========================================================================
export function drawLamp(ctx) {
  const { night, c, softEllipse } = ctx;
  const lx = 660;
  const iron = night ? '#0a0d1f' : '#211a28';
  const ironHi = night ? '#353c68' : '#5f4c60';
  const lxGlow = night ? 1 : 0.78;

  // тёплый ореол
  softEllipse(lx, 548, 215, 215, [255, 196, 116], 0.36 * lxGlow);
  softEllipse(lx, 548, 100, 100, [255, 224, 160], 0.6 * lxGlow);
  softEllipse(lx, 548, 44, 44, [255, 244, 210], 0.78 * lxGlow);

  // основание
  c.fillStyle = iron;
  c.beginPath(); c.roundRect(lx - 28, 984, 56, 16, 6); c.fill();
  c.beginPath(); c.roundRect(lx - 20, 968, 40, 22, 7); c.fill();
  c.beginPath();
  c.moveTo(lx - 12, 970);
  c.quadraticCurveTo(lx - 9, 946, lx - 6, 940);
  c.lineTo(lx + 6, 940);
  c.quadraticCurveTo(lx + 9, 946, lx + 12, 970);
  c.closePath();
  c.fill();
  c.fillStyle = 'rgba(255,206,140,' + (night ? '0.32' : '0.2') + ')';
  c.beginPath(); c.roundRect(lx - 22, 985.5, 44, 3.2, 2); c.fill();
  c.beginPath(); c.roundRect(lx - 15, 969, 30, 2.6, 1.5); c.fill();

  // ствол
  const g = c.createLinearGradient(lx - 8, 0, lx + 8, 0);
  g.addColorStop(0, iron);
  g.addColorStop(0.55, night ? '#1b2140' : '#32283a');
  g.addColorStop(1, ironHi);
  c.fillStyle = g;
  c.beginPath();
  c.moveTo(lx - 7, 970);
  c.lineTo(lx - 4.6, 620);
  c.lineTo(lx + 4.6, 620);
  c.lineTo(lx + 7, 970);
  c.closePath();
  c.fill();
  // кольца
  const rings = [900, 806, 700];
  for (let i = 0; i < rings.length; i++) {
    const ry = rings[i];
    c.fillStyle = iron;
    c.beginPath(); c.roundRect(lx - 10, ry, 20, 7, 3.5); c.fill();
    c.fillStyle = 'rgba(255,214,160,' + (night ? '0.32' : '0.22') + ')';
    c.beginPath(); c.roundRect(lx - 8, ry + 1, 16, 1.8, 1); c.fill();
  }
  // шейка и площадка
  c.fillStyle = iron;
  c.beginPath(); c.roundRect(lx - 11, 606, 22, 8, 3); c.fill();
  c.beginPath();
  c.moveTo(lx - 6, 606);
  c.lineTo(lx - 16, 592);
  c.lineTo(lx + 16, 592);
  c.lineTo(lx + 6, 606);
  c.closePath();
  c.fill();
  // завитки-кронштейны
  c.strokeStyle = iron;
  c.lineWidth = 4.2;
  c.lineCap = 'round';
  for (let dir = -1; dir <= 1; dir += 2) {
    c.beginPath();
    c.moveTo(lx + dir * 6, 612);
    c.bezierCurveTo(lx + dir * 30, 610, lx + dir * 30, 596, lx + dir * 15, 598);
    c.stroke();
  }
  // нижняя чаша фонаря
  c.fillStyle = iron;
  c.beginPath(); c.roundRect(lx - 17, 590, 34, 7, 3); c.fill();
  c.beginPath();
  c.moveTo(lx - 17, 588);
  c.lineTo(lx - 24, 572);
  c.lineTo(lx + 24, 572);
  c.lineTo(lx + 17, 588);
  c.closePath();
  c.fill();

  // стекло фонаря
  const glassTop = 520;
  const glassBot = 572;
  c.beginPath();
  c.moveTo(lx - 26, glassBot - 2);
  c.lineTo(lx - 19, glassTop + 4);
  c.quadraticCurveTo(lx, glassTop - 2, lx + 19, glassTop + 4);
  c.lineTo(lx + 26, glassBot - 2);
  c.closePath();
  const gg = c.createLinearGradient(lx, glassTop, lx, glassBot);
  gg.addColorStop(0, '#fff9dd');
  gg.addColorStop(0.38, '#ffe29c');
  gg.addColorStop(0.74, '#ffc466');
  gg.addColorStop(1, '#f09a42');
  c.fillStyle = gg;
  c.fill();
  softEllipse(lx, 549, 25, 33, [255, 250, 224], 0.86);

  // переплёт фонаря
  c.strokeStyle = iron;
  c.lineWidth = 3.4;
  c.beginPath();
  c.moveTo(lx - 26, glassBot - 2);
  c.lineTo(lx - 19, glassTop + 4);
  c.quadraticCurveTo(lx, glassTop - 2, lx + 19, glassTop + 4);
  c.lineTo(lx + 26, glassBot - 2);
  c.stroke();
  c.lineWidth = 2.4;
  c.beginPath();
  c.moveTo(lx, glassTop);
  c.lineTo(lx, glassBot - 2);
  c.moveTo(lx - 23, 549);
  c.lineTo(lx + 23, 549);
  c.stroke();
  // крыша-купол
  c.fillStyle = iron;
  c.beginPath();
  c.moveTo(lx - 25, glassTop + 2);
  c.quadraticCurveTo(lx - 22, glassTop - 14, lx, glassTop - 18);
  c.quadraticCurveTo(lx + 22, glassTop - 14, lx + 25, glassTop + 2);
  c.quadraticCurveTo(lx + 12, glassTop - 2, lx, glassTop - 2);
  c.quadraticCurveTo(lx - 12, glassTop - 2, lx - 25, glassTop + 2);
  c.closePath();
  c.fill();
  c.fillStyle = 'rgba(255,224,170,' + (night ? '0.34' : '0.26') + ')';
  c.beginPath();
  c.moveTo(lx - 18, glassTop - 5);
  c.quadraticCurveTo(lx - 8, glassTop - 13, lx - 2, glassTop - 13);
  c.quadraticCurveTo(lx - 9, glassTop - 7, lx - 12, glassTop - 3);
  c.closePath();
  c.fill();
  // шпиль с шариком
  c.fillStyle = iron;
  c.beginPath();
  c.moveTo(lx - 4, glassTop - 17);
  c.lineTo(lx, glassTop - 38);
  c.lineTo(lx + 4, glassTop - 17);
  c.closePath();
  c.fill();
  c.beginPath(); c.arc(lx, glassTop - 22, 3.6, 0, TAU); c.fill();
  // блик на стекле
  c.fillStyle = 'rgba(255,252,236,0.55)';
  c.beginPath();
  c.moveTo(lx - 13, glassTop + 12);
  c.lineTo(lx - 8, glassTop + 10);
  c.lineTo(lx - 12, glassBot - 10);
  c.lineTo(lx - 18, glassBot - 10);
  c.closePath();
  c.fill();
  // тёплые блики на железе
  c.fillStyle = 'rgba(255,214,150,' + (night ? '0.42' : '0.3') + ')';
  c.fillRect(lx - 2, 620, 2.2, 60);
  c.fillRect(lx - 2, 592, 2.2, 13);

  // мотыльки вокруг фонаря
  const mr = mulberry32(0x30F7);
  for (let i = 0; i < 7; i++) {
    const a = mr() * TAU;
    const d = 34 + mr() * 64;
    const mx = lx + Math.cos(a) * d;
    const my = 546 + Math.sin(a) * d * 0.8;
    softEllipse(mx, my, 4.2, 4.2, [255, 238, 190], 0.75);
    c.fillStyle = 'rgba(255,248,224,0.92)';
    c.beginPath();
    c.arc(mx, my, 1.25, 0, TAU);
    c.fill();
  }
}

export function drawFireflies(ctx) {
  const { night, c, softEllipse } = ctx;
  if (!night) return;
  const fr = mulberry32(0xF1F1);
  for (let i = 0; i < 16; i++) {
    const fx = lerp(170, 744, fr());
    const fy = lerp(668, 940, fr());
    const a = lerp(0.45, 0.95, fr());
    softEllipse(fx, fy, 9, 9, [255, 214, 130], a * 0.55);
    c.fillStyle = css([255, 246, 206], a);
    c.beginPath();
    c.arc(fx, fy, lerp(1.1, 2.0, fr()), 0, TAU);
    c.fill();
  }
}

// ==========================================================================
//  10. ФИНАЛЬНАЯ АТМОСФЕРА
// ==========================================================================
export function finishScene(ctx) {
  const { W, H, night, c } = ctx;
  // верхняя дымка у горизонта и лёгкая виньетка
  const vg = c.createRadialGradient(384, 470, 250, 384, 520, 780);
  vg.addColorStop(0, 'rgba(10,8,24,0)');
  vg.addColorStop(0.72, 'rgba(10,8,24,0.16)');
  vg.addColorStop(1, 'rgba(6,6,20,' + (night ? '0.62' : '0.38') + ')');
  c.fillStyle = vg;
  c.fillRect(0, 0, W, H);
  const bgGrad = c.createLinearGradient(0, 900, 0, H);
  bgGrad.addColorStop(0, 'rgba(8,6,20,0)');
  bgGrad.addColorStop(1, 'rgba(8,6,20,' + (night ? '0.42' : '0.26') + ')');
  c.fillStyle = bgGrad;
  c.fillRect(0, 900, W, H - 900);
  // общая тёплая/холодная вуаль
  c.fillStyle = night ? 'rgba(18,26,66,0.1)' : 'rgba(255,176,110,0.045)';
  c.fillRect(0, 0, W, H);
}


/**
 * Иллюстрированный вид из окна пекарни на старую улочку.
 * mode: 'dusk' (закат) | 'night' (синяя ночь). Композиция общая, поэтому
 * два состояния можно плавно сменять/кроссфейдить без скачка геометрии.
 */

export function buildWindowScene(mode, seed) {
  const ctx = makeWindowContext(mode, seed);

  // ==========================================================================
  //  1. НЕБО, ЗВЁЗДЫ/ЛУНА, ОБЛАКА, ПТИЦЫ
  // ==========================================================================
  drawSky(ctx);
  drawClouds(ctx);

  // ==========================================================================
  //  2–11. ДАЛЬНИЙ ПЛАН, МОСТОВАЯ, ДОМА, ДЫМ, СВЕТ, ДЕРЕВО, ФОНАРЬ, АТМОСФЕРА
  // ==========================================================================
  drawFarTown(ctx);
  drawGround(ctx);
  drawHouses(ctx);

  // дым из труб
  drawSmoke(ctx, 68, 520, 0.85, -1);
  drawSmoke(ctx, 247, 514, 0.92, 1);
  drawSmoke(ctx, 434, 500, 1.18, -1);
  drawSmoke(ctx, 496, 526, 0.82, 1);
  drawSmoke(ctx, 766, 520, 0.9, -1);

  drawGroundLights(ctx);
  drawTree(ctx);
  drawLamp(ctx);
  drawFireflies(ctx);
  finishScene(ctx);

  return toTexture(ctx.canvas, true, false);
}

// ============================================================================
//  ПУБЛИЧНЫЙ API
// ============================================================================

/**
 * Создать весь набор процедурных текстур пекарни.
 * Синхронно, без сети и внешних файлов; детерминировано (одинаковый результат
 * при каждом вызове). В браузере занимает ~2-4 c, поэтому вызывайте один раз
 * при инициализации сцены и переиспользуйте полученный объект.
 *
 * @returns {{
 *   woodFloor: {map: THREE.CanvasTexture, bumpMap: THREE.CanvasTexture},
 *   woodTable: {map: THREE.CanvasTexture, bumpMap: THREE.CanvasTexture},
 *   woodDark: {map: THREE.CanvasTexture, bumpMap: THREE.CanvasTexture},
 *   plaster: {map: THREE.CanvasTexture, bumpMap: THREE.CanvasTexture},
 *   brick: {map: THREE.CanvasTexture, bumpMap: THREE.CanvasTexture},
 *   stone: {map: THREE.CanvasTexture, bumpMap: THREE.CanvasTexture},
 *   gingham: {map: THREE.CanvasTexture, bumpMap: THREE.CanvasTexture},
 *   linen: {map: THREE.CanvasTexture, bumpMap: THREE.CanvasTexture},
 *   burlap: {map: THREE.CanvasTexture, bumpMap: THREE.CanvasTexture},
 *   wicker: {map: THREE.CanvasTexture, bumpMap: THREE.CanvasTexture},
 *   rug: THREE.CanvasTexture,
 *   chalkboard: THREE.CanvasTexture,
 *   sign: THREE.CanvasTexture,
 *   windowDusk: THREE.CanvasTexture,
 *   windowNight: THREE.CanvasTexture,
 *   labels: Object<string, THREE.CanvasTexture>,
 *   softGlow: THREE.CanvasTexture,
 *   flourDust: THREE.CanvasTexture,
 *   flame: THREE.CanvasTexture,
 *   steam: THREE.CanvasTexture,
 *   heart: THREE.CanvasTexture
 * }}
 */

export function createTextures(size = 1024) {
  const bumpSize = size / 2;
  // --- дерево ---
  const woodFloor = buildWood({
    seed: 0xF100A,
    rows: 8,
    size, bumpSize,
    rampStops: [[0, '#5a3418'], [0.28, '#875125'], [0.52, '#aa6d35'], [0.76, '#c58c4d'], [1, '#e4b97e']],
    minLen: 0.3,
    maxLen: 0.68,
    tintRange: 0.075,
    rowTintRange: 0.024,
    coarseAmp: 1.14,
    fineAmp: 0.92,
    hairAmp: 0.36,
    warpAmp: 0.1,
    warp2Amp: 0.032,
    grain: [[2, 8, 3], [3, 38, 4], [2, 92, 3]],
    warmTint: 0.04,
    knotCount: 3,
    knotStrength: 0.9,
    seamWidth: 2.3,
    seamColor: '#3a2416',
    seamAlpha: 0.9,
    bevelLight: 0.1,
    nails: true
  });

  const woodTable = buildWood({
    seed: 0x7AB1E,
    rows: 4,
    size, bumpSize,
    rampStops: [[0, '#8f6b3d'], [0.28, '#b48c58'], [0.52, '#cda873'], [0.76, '#e2c391'], [1, '#f4e0b9']],
    minLen: 0.52,
    maxLen: 0.96,
    tintRange: 0.045,
    rowTintRange: 0.016,
    coarseAmp: 1.0,
    fineAmp: 0.78,
    hairAmp: 0.3,
    warpAmp: 0.08,
    warp2Amp: 0.026,
    grain: [[2, 6, 3], [3, 30, 4], [2, 80, 3]],
    warmTint: 0.035,
    knotCount: 1,
    knotStrength: 0.6,
    seamWidth: 1.7,
    seamColor: '#6a4c2e',
    seamAlpha: 0.72,
    bevelLight: 0.07,
    flour: 0.5,
    nails: false
  });

  const woodDark = buildWood({
    seed: 0xDA4C,
    rows: 4,
    size, bumpSize,
    rampStops: [[0, '#1e120b'], [0.28, '#342014'], [0.52, '#4c2e1c'], [0.76, '#6b4329'], [1, '#8f603c']],
    minLen: 0.38,
    maxLen: 0.82,
    tintRange: 0.055,
    rowTintRange: 0.018,
    coarseAmp: 1.0,
    fineAmp: 0.72,
    hairAmp: 0.28,
    warpAmp: 0.085,
    warp2Amp: 0.026,
    grain: [[2, 6, 3], [3, 28, 4], [2, 72, 3]],
    warmTint: 0.038,
    knotCount: 1,
    knotStrength: 0.7,
    seamWidth: 1.9,
    seamColor: '#150d09',
    seamAlpha: 0.86,
    bevelLight: 0.06,
    nails: false
  });

  // --- стены и кладка ---
  const plaster = buildPlaster(0x91A57E, size);
  const brick = buildBrick(0xB21C4, size);
  const stone = buildStone(0x570AE, size);

  // --- ткани и лоза ---
  const gingham = buildGingham(0x61A9);
  const linen = buildLinen(0x11E9);
  const burlap = buildBurlap(0xB011A);
  const wicker = buildWicker(0x71C4E);

  // --- отдельные картинки ---
  const rug = buildRug(0x7061);
  const chalkboard = buildChalkboard(0xC4A1C);
  const sign = buildSign(0x51A9);
  const windowDusk = buildWindowScene('dusk', 0xD05C);
  const windowNight = buildWindowScene('night', 0x91A7);
  const labels = buildLabels();

  // --- спрайты ---
  const softGlow = buildSoftGlow();
  const flourDust = buildFlourDust(0xF10D);
  const flame = buildFlame(0xF1A3);
  const steam = buildSteam(0x57EA);
  const heart = buildHeart(0x4EA27);

  return {
    woodFloor: woodFloor,
    woodTable: woodTable,
    woodDark: woodDark,
    plaster: plaster,
    brick: brick,
    stone: stone,
    gingham: gingham,
    linen: linen,
    burlap: burlap,
    wicker: wicker,
    rug: rug,
    chalkboard: chalkboard,
    sign: sign,
    windowDusk: windowDusk,
    windowNight: windowNight,
    labels: labels,
    softGlow: softGlow,
    flourDust: flourDust,
    flame: flame,
    steam: steam,
    heart: heart
  };
}
