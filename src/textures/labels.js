/**
 * labels.js — восемь бумажных этикеток 256x256 (flour, rye, sugar, cinnamon,
 * oats, cookies, honey, milk): пиктограммы, орнамент, чернила и подписи.
 */

import {
  TAU, smoothstep, mixHex, mulberry32, makePeriodicNoise,
  buildRamp, sampleRamp, makeCanvas, paintPixels, toTexture
} from './core-wood.js';
import { drawSpaced, fitTrackedSize } from './fabrics-rug.js';

// ============================================================================
//  ЭТИКЕТКИ (8 бумажных наклеек 256x256)
// ============================================================================

function drawSparkle(c, x, y, r, fill) {
  c.save();
  c.fillStyle = fill;
  c.beginPath();
  c.moveTo(x, y - r);
  c.quadraticCurveTo(x + r * 0.22, y - r * 0.22, x + r, y);
  c.quadraticCurveTo(x + r * 0.22, y + r * 0.22, x, y + r);
  c.quadraticCurveTo(x - r * 0.22, y + r * 0.22, x - r, y);
  c.quadraticCurveTo(x - r * 0.22, y - r * 0.22, x, y - r);
  c.closePath();
  c.fill();
  c.restore();
}

/** Пиктограммы этикеток. Рисуются в локальном боксе ~64x64 вокруг (0,0). */
function drawLabelIcon(c, kind, accent, ink) {
  const softAccent = mixHex(accent, '#f7ecd4', 0.5);
  const deepAccent = mixHex(accent, '#3a2318', 0.3);
  c.save();
  c.lineCap = 'round';
  c.lineJoin = 'round';

  function leaf(x0, y0, cx, cy, x1, y1, x2, y2) {
    c.beginPath();
    c.moveTo(x0, y0);
    c.quadraticCurveTo(cx, cy, x1, y1);
    c.quadraticCurveTo(x2, y2, x0, y0);
    c.closePath();
    c.fillStyle = softAccent;
    c.fill();
    c.strokeStyle = ink;
    c.lineWidth = 2;
    c.stroke();
  }

  function grain(cx, cy, rot, rx, ry, fillCol) {
    c.save();
    c.translate(cx, cy);
    c.rotate(rot);
    c.beginPath();
    c.ellipse(0, 0, rx, ry, 0, 0, TAU);
    c.fillStyle = fillCol;
    c.fill();
    c.strokeStyle = ink;
    c.lineWidth = 2.15;
    c.stroke();
    c.beginPath();
    c.moveTo(-rx * 0.55, 0);
    c.quadraticCurveTo(0, ry * 0.3, rx * 0.62, 0);
    c.strokeStyle = 'rgba(56,42,30,0.42)';
    c.lineWidth = 1.1;
    c.stroke();
    c.restore();
  }

  function drop(cx, cy, s, fillCol) {
    c.save();
    c.translate(cx, cy);
    c.scale(s, s);
    c.beginPath();
    c.moveTo(0, -11);
    c.bezierCurveTo(7.5, -1, 8.5, 8, 0, 9);
    c.bezierCurveTo(-8.5, 8, -7.5, -1, 0, -11);
    c.closePath();
    c.fillStyle = fillCol;
    c.fill();
    c.strokeStyle = ink;
    c.lineWidth = 2.3;
    c.stroke();
    c.beginPath();
    c.arc(-2.4, 2.4, 1.6, 0, TAU);
    c.fillStyle = 'rgba(255,250,235,0.75)';
    c.fill();
    c.restore();
  }

  function wheatIcon(withAwns) {
    // стебель
    c.strokeStyle = ink;
    c.lineWidth = 2.6;
    c.beginPath();
    c.moveTo(0, 31);
    c.quadraticCurveTo(-3, 10, 0, -8);
    c.stroke();
    // листья у основания
    leaf(-0.5, 27, -16, 24, -21, 10, -8, 15);
    leaf(0.5, 25, 14, 22, 21, 11, 8, 15);
    // пары зёрен
    const grainFill = mixHex(accent, '#f6e3b8', 0.25);
    grain(-7.5, 3, -0.6, 8.4, 4.3, grainFill);
    grain(7.5, 3, 0.6, 8.4, 4.3, grainFill);
    grain(-8, -8, -0.55, 8.4, 4.2, grainFill);
    grain(8, -8, 0.55, 8.4, 4.2, grainFill);
    grain(-6.2, -18, -0.45, 8.0, 4.1, grainFill);
    grain(6.2, -18, 0.45, 8.0, 4.1, grainFill);
    grain(0, -26, 0, 4.6, 8.0, grainFill);
    if (withAwns) {
      c.strokeStyle = ink;
      c.lineWidth = 1.5;
      const awns = [[-3.4, -27, -9, -35], [3.4, -27, 9, -35], [-10, -20, -18, -31], [10, -20, 18, -31], [-13, -10, -22, -18], [13, -10, 22, -18]];
      for (const a of awns) {
        c.beginPath();
        c.moveTo(a[0], a[1]);
        c.quadraticCurveTo((a[0] + a[2]) / 2 - 1, (a[1] + a[3]) / 2, a[2], a[3]);
        c.stroke();
      }
    }
  }

  if (kind === 'wheat') {
    wheatIcon(false);
  } else if (kind === 'rye') {
    wheatIcon(true);
  } else if (kind === 'sugar') {
    const cube = function (x, y, s) {
      c.save();
      c.beginPath();
      c.roundRect(x, y, s, s, 3.5);
      c.fillStyle = mixHex(accent, '#fff3d8', 0.35);
      c.fill();
      c.strokeStyle = ink;
      c.lineWidth = 2.7;
      c.stroke();
      // верхняя грань-блик
      c.strokeStyle = 'rgba(255,250,235,0.85)';
      c.lineWidth = 2.2;
      c.beginPath();
      c.moveTo(x + 4.2, y + 6.5);
      c.lineTo(x + 4.2, y + 11);
      c.moveTo(x + 4.2, y + s - 10.5);
      c.lineTo(x + 4.2, y + s - 6.5);
      c.stroke();
      // крупинки
      c.fillStyle = deepAccent;
      c.beginPath(); c.arc(x + s * 0.62, y + s * 0.36, 1.1, 0, TAU); c.fill();
      c.beginPath(); c.arc(x + s * 0.42, y + s * 0.64, 1.1, 0, TAU); c.fill();
      c.beginPath(); c.arc(x + s * 0.72, y + s * 0.7, 1.0, 0, TAU); c.fill();
      c.restore();
    };
    cube(-24, 5, 22);
    cube(2, 5, 22);
    cube(-11, -20, 23);
    drawSparkle(c, 25, -12, 5.5, accent);
    drawSparkle(c, -27, -15, 4.2, deepAccent);
    drawSparkle(c, 26, 14, 3.2, deepAccent);
  } else if (kind === 'cinnamon') {
    const stick = function (angle, ox, oy) {
      c.save();
      c.translate(ox, oy);
      c.rotate(angle);
      c.beginPath();
      c.roundRect(-29, -10, 51, 20, 9);
      c.fillStyle = mixHex(accent, '#f1c9a4', 0.32);
      c.fill();
      c.strokeStyle = ink;
      c.lineWidth = 2.8;
      c.stroke();
      // штрихи коры
      c.strokeStyle = 'rgba(70,38,24,0.55)';
      c.lineWidth = 1.6;
      for (let i = 0; i < 4; i++) {
        c.beginPath();
        c.moveTo(-22 + i * 10, -6.5 + (i % 2) * 2.5);
        c.quadraticCurveTo(-19 + i * 10, 0, -16 + i * 10, 6.5 - (i % 2) * 2.5);
        c.stroke();
      }
      // спиральный срез на торце
      c.beginPath();
      c.ellipse(21, 0, 8.2, 10, 0, 0, TAU);
      c.fillStyle = '#e9bf94';
      c.fill();
      c.strokeStyle = ink;
      c.lineWidth = 2.4;
      c.stroke();
      c.beginPath();
      c.ellipse(21, 0, 4.6, 6, 0, 0, TAU);
      c.strokeStyle = deepAccent;
      c.lineWidth = 1.8;
      c.stroke();
      c.beginPath();
      c.arc(21, 0, 1.7, 0, TAU);
      c.fillStyle = deepAccent;
      c.fill();
      c.restore();
    };
    stick(-0.2, -5, -9);
    stick(0.16, 4, 12);
    // порошок корицы
    const dots = [[-27, 23, 1.5], [-22, 27, 1.1], [-31, 19, 1.1], [24, -16, 1.3], [28, -11, 1.0]];
    c.fillStyle = deepAccent;
    for (const d of dots) {
      c.beginPath(); c.arc(d[0], d[1], d[2], 0, TAU); c.fill();
    }
    drawSparkle(c, 25, -24, 4.6, accent);
  } else if (kind === 'oats') {
    // три поникающих метёлочки
    const stems = [
      { ex: -22, ey: -11, c1x: -15, c1y: 6, grains: [[-25, -15, -0.95], [-29, -8, -1.0], [-19, -21, -0.72], [-21, -5, -0.8]] },
      { ex: 0, ey: -27, c1x: 2, c1y: 4, grains: [[-5, -22, -0.42], [5, -20, 0.42], [-4, -13, -0.38], [4.5, -11, 0.38], [0, -31, 0]] },
      { ex: 22, ey: -11, c1x: 15, c1y: 6, grains: [[25, -15, 0.95], [29, -8, 1.0], [19, -21, 0.72], [21, -5, 0.8]] }
    ];
    const oatFill = mixHex(accent, '#f1e0b6', 0.4);
    for (const st of stems) {
      c.strokeStyle = ink;
      c.lineWidth = 2.3;
      c.beginPath();
      c.moveTo(st.ex * 0.1, 30);
      c.quadraticCurveTo(st.c1x, st.c1y, st.ex, st.ey);
      c.stroke();
      for (const g of st.grains) {
        grain(g[0], g[1], g[2], 4.2, 8.0, oatFill);
      }
    }
    leaf(-1, 27, -13, 25, -20, 13, -7, 15);
    leaf(1, 27, 13, 25, 20, 13, 7, 15);
  } else if (kind === 'cookies') {
    c.save();
    c.rotate(-0.08);
    // неровный круг печенья
    c.beginPath();
    const N = 44;
    for (let i = 0; i <= N; i++) {
      const a = (i / N) * TAU;
      const rr = 25 + Math.sin(a * 5 + 0.6) * 1.5 + Math.cos(a * 9 + 0.3) * 0.7;
      const xx = Math.cos(a) * rr;
      const yy = Math.sin(a) * rr * 0.96;
      if (i === 0) c.moveTo(xx, yy); else c.lineTo(xx, yy);
    }
    c.closePath();
    c.fillStyle = mixHex(accent, '#f6d9a6', 0.42);
    c.fill();
    c.strokeStyle = ink;
    c.lineWidth = 3;
    c.stroke();
    // подрумяненный внутренний ободок
    c.strokeStyle = 'rgba(120,70,36,0.4)';
    c.lineWidth = 1.6;
    c.beginPath();
    c.arc(0, 0, 18.5, 0.2, Math.PI * 1.85);
    c.stroke();
    // шоколадные капли
    const chips = [[-11, -8, 4.2], [8, -13, 3.6], [13, 5, 4.4], [0, 9, 4.0], [-14, 9, 3.5], [-1, -18, 2.8], [17, -4, 2.2]];
    for (const ch of chips) {
      c.beginPath();
      c.ellipse(ch[0], ch[1], ch[2], ch[2] * 0.86, 0.4, 0, TAU);
      c.fillStyle = '#4a2c1a';
      c.fill();
      c.strokeStyle = ink;
      c.lineWidth = 1.3;
      c.stroke();
      c.beginPath();
      c.arc(ch[0] - ch[2] * 0.3, ch[1] - ch[2] * 0.32, ch[2] * 0.24, 0, TAU);
      c.fillStyle = 'rgba(255,226,190,0.5)';
      c.fill();
    }
    // крошки
    c.fillStyle = deepAccent;
    const crumbs = [[-27, -12, 1.4], [27, 13, 1.5], [-20, 24, 1.2], [22, -25, 1.3], [-29, 6, 1.0]];
    for (const cr of crumbs) {
      c.beginPath(); c.arc(cr[0], cr[1], cr[2], 0, TAU); c.fill();
    }
    c.restore();
  } else if (kind === 'honey') {
    // фоном — маленькие соты
    c.save();
    c.strokeStyle = mixHex(accent, '#f4e2b8', 0.15);
    c.lineWidth = 1.9;
    const hexes = [[-23, -17], [-12, -25.5], [-12, -8.5], [-23, 0], [-34, -8.5], [-1, -17]];
    for (const hx of hexes) {
      c.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = Math.PI / 6 + i * Math.PI / 3;
        const px = hx[0] + Math.cos(a) * 6.4;
        const py = hx[1] + Math.sin(a) * 6.4;
        if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
      }
      c.closePath();
      c.stroke();
    }
    c.restore();
    // палочка-медовница по диагонали
    c.strokeStyle = ink;
    c.lineWidth = 4.8;
    c.beginPath();
    c.moveTo(-25, -26);
    c.lineTo(5, 5);
    c.stroke();
    c.strokeStyle = mixHex(accent, '#f8e3ad', 0.45);
    c.lineWidth = 2.0;
    c.beginPath();
    c.moveTo(-25, -26);
    c.lineTo(5, 5);
    c.stroke();
    // головка с желобками
    c.save();
    c.translate(12, 12);
    c.rotate(-Math.PI / 4);
    c.beginPath();
    c.ellipse(0, 0, 14.5, 9.4, 0, 0, TAU);
    c.fillStyle = mixHex(accent, '#f7d58a', 0.35);
    c.fill();
    c.strokeStyle = ink;
    c.lineWidth = 2.8;
    c.stroke();
    c.strokeStyle = deepAccent;
    c.lineWidth = 2.0;
    for (let gx = -8; gx <= 8; gx += 5.3) {
      c.beginPath();
      c.moveTo(gx - 1.4, -7.6);
      c.quadraticCurveTo(gx + 3.4, 0, gx - 1.4, 7.6);
      c.stroke();
    }
    c.restore();
    // капля мёда
    drop(23, 12, 1.12, mixHex(accent, '#ffe08a', 0.32));
    drawSparkle(c, -25, 13, 5.0, accent);
    drawSparkle(c, 27, -19, 3.8, deepAccent);
  } else if (kind === 'milk') {
    // бутылка молока
    c.save();
    function bottlePath() {
      c.beginPath();
      c.moveTo(-12, -6);
      c.quadraticCurveTo(-15, -20, -7.5, -25);
      c.lineTo(-7.5, -32);
      c.lineTo(7.5, -32);
      c.lineTo(7.5, -25);
      c.quadraticCurveTo(15, -20, 12, -6);
      c.lineTo(12, 24);
      c.quadraticCurveTo(12, 31, 6, 31);
      c.lineTo(-6, 31);
      c.quadraticCurveTo(-12, 31, -12, 24);
      c.closePath();
    }
    bottlePath();
    c.fillStyle = 'rgba(250,244,228,0.92)';
    c.fill();
    c.strokeStyle = ink;
    c.lineWidth = 3;
    c.stroke();
    // молоко внутри
    c.save();
    bottlePath();
    c.clip();
    c.fillStyle = '#fffaf0';
    c.fillRect(-16, -1, 32, 36);
    c.strokeStyle = mixHex(accent, '#ffffff', 0.15);
    c.lineWidth = 2.4;
    c.beginPath();
    c.moveTo(-16, -1);
    c.quadraticCurveTo(-6, -5, 0, -1);
    c.quadraticCurveTo(6, 3, 16, -1);
    c.stroke();
    c.restore();
    // крышка
    c.beginPath();
    c.roundRect(-10, -39, 20, 8.5, 2.8);
    c.fillStyle = mixHex(accent, '#f4e6c4', 0.3);
    c.fill();
    c.strokeStyle = ink;
    c.lineWidth = 2.8;
    c.stroke();
    // бумажная этикетка
    c.beginPath();
    c.roundRect(-11.5, 5, 23, 14, 2.5);
    c.fillStyle = '#f6ecd4';
    c.fill();
    c.strokeStyle = ink;
    c.lineWidth = 1.8;
    c.stroke();
    c.strokeStyle = deepAccent;
    c.lineWidth = 1.4;
    c.beginPath();
    c.moveTo(-6.5, 10.5);
    c.lineTo(6.5, 10.5);
    c.moveTo(-4, 14.5);
    c.lineTo(4, 14.5);
    c.stroke();
    // блик стекла
    c.strokeStyle = 'rgba(255,255,250,0.85)';
    c.lineWidth = 2.2;
    c.beginPath();
    c.moveTo(-8.6, 4);
    c.lineTo(-8.6, 21);
    c.stroke();
    // капля рядом
    drop(24, 2, 0.95, '#fffaf0');
    drawSparkle(c, 23, -22, 4.8, accent);
    c.restore();
  }
  c.restore();
}

function buildLabel(def) {
  const S = 256;
  const seed = def.seed;
  const canvas = makeCanvas(S, S);
  const rnd = mulberry32(seed);

  // --- Кремовая бумага: облака тона, волокна, крапинки, тёплые края ---
  const nA = makePeriodicNoise(seed + 1);
  const nB = makePeriodicNoise(seed + 2);
  const nC = makePeriodicNoise(seed + 3);
  const ramp = buildRamp([
    [0, '#d6c099'], [0.32, '#e4d1ad'], [0.6, '#efe0c0'], [0.84, '#f7ecd4'], [1, '#fdf7e8']
  ]);
  const rgbTmp = new Float32Array(3);
  paintPixels(canvas, function (u, v, x, y, out, W, H) {
    const n1 = nA.fbm(u, v, 3, 3, 4) - 0.5;
    const n2 = nB.fbm(u, v, 30, 30, 3) - 0.5;
    const fiber = nC.fbm(u, v, 9, 90, 2) - 0.5;
    const fiber2 = nC.fbm(u, v, 80, 10, 2) - 0.5;
    const dx = (u - 0.5) * 2;
    const dy = (v - 0.5) * 2;
    const edge = Math.max(Math.abs(dx), Math.abs(dy));
    const vign = smoothstep(0.7, 1.05, edge);
    // лёгкое «водяное» пятнышко у одного края
    const stain = Math.exp(-((dx - 0.62) * (dx - 0.62) / 0.08 + (dy - 0.58) * (dy - 0.58) / 0.05));
    let tone = 0.64 + n1 * 0.36 + n2 * 0.18 + fiber * 0.14 + fiber2 * 0.08 - vign * 0.36 - stain * 0.2;
    sampleRamp(ramp, tone, rgbTmp);
    let r = rgbTmp[0];
    let g = rgbTmp[1];
    let b = rgbTmp[2];
    // тёплые засаленные края
    r -= vign * 15;
    g -= vign * 22;
    b -= vign * 32;
    // крапинки и волоконца
    const sp = smoothstep(0.75, 0.9, nC.fbm(u, v, 68, 68, 2));
    r -= sp * 22;
    g -= sp * 24;
    b -= sp * 26;
    out[0] = r; out[1] = g; out[2] = b; out[3] = 255;
  });

  const c = canvas.getContext('2d');
  const ink = '#382a1e';
  const inkSoft = 'rgba(56,42,30,0.72)';
  const accent = def.accent;

  // --- Рамка с угловыми ромбами ---
  c.save();
  c.lineJoin = 'round';
  c.strokeStyle = ink;
  c.lineWidth = 2.6;
  c.strokeRect(10, 10, S - 20, S - 20);
  c.strokeStyle = 'rgba(56,42,30,0.55)';
  c.lineWidth = 1;
  c.strokeRect(16, 16, S - 32, S - 32);
  // двойная линия с внутренней стороны
  c.strokeStyle = 'rgba(56,42,30,0.4)';
  c.lineWidth = 1;
  c.strokeRect(20, 20, S - 40, S - 40);
  // угловые ромбики
  const cornerPts = [[16, 16], [S - 16, 16], [16, S - 16], [S - 16, S - 16]];
  for (const p of cornerPts) {
    c.save();
    c.translate(p[0], p[1]);
    c.beginPath();
    c.moveTo(0, -6);
    c.lineTo(6, 0);
    c.lineTo(0, 6);
    c.lineTo(-6, 0);
    c.closePath();
    c.fillStyle = accent;
    c.fill();
    c.strokeStyle = ink;
    c.lineWidth = 1.4;
    c.stroke();
    c.beginPath();
    c.arc(0, 0, 1.5, 0, TAU);
    c.fillStyle = ink;
    c.fill();
    c.restore();
  }
  // бусины на серединах сторон рамки
  const midPts = [[S / 2, 10], [S / 2, S - 10], [10, S / 2], [S - 10, S / 2]];
  for (const p of midPts) {
    c.beginPath();
    c.arc(p[0], p[1], 2.1, 0, TAU);
    c.fillStyle = accent;
    c.fill();
    c.strokeStyle = ink;
    c.lineWidth = 1.1;
    c.stroke();
  }
  c.restore();

  // --- Пиктограмма ---
  const two = def.lines.length > 1;
  c.save();
  c.translate(128, two ? 55 : 60);
  const sc = def.iconScale || 0.82;
  c.scale(sc, sc);
  drawLabelIcon(c, def.icon, accent, ink);
  c.restore();

  function divider(y, half) {
    c.save();
    c.strokeStyle = 'rgba(56,42,30,0.58)';
    c.lineWidth = 1.15;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(128 - half, y);
    c.lineTo(128 - 9, y);
    c.moveTo(128 + 9, y);
    c.lineTo(128 + half, y);
    c.stroke();
    c.beginPath();
    c.moveTo(128, y - 4.6);
    c.lineTo(128 + 4.6, y);
    c.lineTo(128, y + 4.6);
    c.lineTo(128 - 4.6, y);
    c.closePath();
    c.fillStyle = accent;
    c.fill();
    c.strokeStyle = ink;
    c.lineWidth = 1.25;
    c.stroke();
    c.fillStyle = ink;
    c.beginPath(); c.arc(128 - half - 6, y, 1.3, 0, TAU); c.fill();
    c.beginPath(); c.arc(128 + half + 6, y, 1.3, 0, TAU); c.fill();
    c.restore();
  }

  // --- Заголовок ---
  const titleFont = function (s) { return '700 ' + s + 'px Georgia, "Times New Roman", serif'; };
  c.textBaseline = 'alphabetic';
  c.fillStyle = ink;
  c.shadowColor = 'rgba(56,42,30,0.18)';
  c.shadowBlur = 1.2;
  c.shadowOffsetY = 0.8;
  let subY;
  let div2Y;
  if (two) {
    divider(93, 34);
    const s1 = fitTrackedSize(c, def.lines[0], 178, titleFont, 0.06, def.sizes[0], 18);
    c.font = titleFont(s1);
    c.fillStyle = ink;
    drawSpaced(c, def.lines[0], 128, 133, s1 * 0.06, 'center');
    const s2 = fitTrackedSize(c, def.lines[1], 186, titleFont, 0.06, def.sizes[1], 18);
    c.font = titleFont(s2);
    c.fillStyle = ink;
    drawSpaced(c, def.lines[1], 128, 173, s2 * 0.06, 'center');
    div2Y = 188;
    subY = 210;
  } else {
    divider(99, 32);
    const s = fitTrackedSize(c, def.lines[0], 194, titleFont, 0.055, def.sizes[0], 18);
    c.font = titleFont(s);
    c.fillStyle = ink;
    drawSpaced(c, def.lines[0], 128, 156, s * 0.055, 'center');
    div2Y = 173;
    subY = 198;
  }
  c.shadowColor = 'transparent';
  c.shadowBlur = 0;
  c.shadowOffsetY = 0;

  divider(div2Y, 26);

  // --- Подпись ---
  const subFont = function (s) { return '600 ' + s + 'px Georgia, "Times New Roman", serif'; };
  const ss = fitTrackedSize(c, def.sub, 184, subFont, 0.16, 15, 9);
  c.font = subFont(ss);
  c.fillStyle = inkSoft;
  drawSpaced(c, def.sub, 128, subY, ss * 0.16, 'center');

  // --- Нижние три точки ---
  c.fillStyle = 'rgba(56,42,30,0.55)';
  for (let i = -1; i <= 1; i++) {
    c.beginPath();
    c.arc(128 + i * 9, Math.min(222, subY + 14), i === 0 ? 1.8 : 1.3, 0, TAU);
    c.fill();
  }

  return toTexture(canvas, true, false);
}

export function buildLabels() {
  const defs = [
    { key: 'flour', lines: ['МУКА'], sizes: [54], sub: 'высший сорт', accent: '#c9974a', icon: 'wheat', seed: 0x1A001 },
    { key: 'rye', lines: ['РЖАНАЯ', 'МУКА'], sizes: [34, 38], sub: 'цельнозерновая', accent: '#a5643e', icon: 'rye', seed: 0x1A002 },
    { key: 'sugar', lines: ['САХАР'], sizes: [49], sub: 'тростниковый', accent: '#d2a55c', icon: 'sugar', seed: 0x1A003 },
    { key: 'cinnamon', lines: ['КОРИЦА'], sizes: [44], sub: 'молотая', accent: '#b76142', icon: 'cinnamon', seed: 0x1A004 },
    { key: 'oats', lines: ['ОВСЯНКА'], sizes: [41], sub: 'нежные хлопья', accent: '#8d9a70', icon: 'oats', seed: 0x1A005 },
    { key: 'cookies', lines: ['ПЕЧЕНЬЕ'], sizes: [40], sub: 'домашнее', accent: '#c58f4e', icon: 'cookies', seed: 0x1A006 },
    { key: 'honey', lines: ['МЁД'], sizes: [58], sub: 'липовый', accent: '#d39a3c', icon: 'honey', seed: 0x1A007 },
    { key: 'milk', lines: ['МОЛОКО'], sizes: [43], sub: 'фермерское', accent: '#96a08c', icon: 'milk', seed: 0x1A008 }
  ];
  const out = {};
  for (let i = 0; i < defs.length; i++) {
    out[defs[i].key] = buildLabel(defs[i]);
  }
  return out;
}
