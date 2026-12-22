/**
 * signage.js — грифельная доска с меню и вывеска «ПЕКАРНЯ · ТЁПЛЫЙ УГОЛ»,
 * плюс общие векторные хелперы (ромб, четырёхлучевая звезда).
 */

import {
  TAU, clamp, clamp01, lerp, smoothstep, mulberry32, makePeriodicNoise,
  buildRamp, sampleRamp, makeCanvas, paintPixels, toTexture
} from './core-wood.js';
import { measureSpaced, drawSpaced } from './fabrics-rug.js';

// ============================================================================
//  ГРИФЕЛЬНАЯ ДОСКА (1024x1280): «СВЕЖАЯ ВЫПЕЧКА» + меню мелом
// ============================================================================

export function pathDiamond(ctx, cx, cy, rx, ry) {
  ctx.beginPath();
  ctx.moveTo(cx, cy - ry);
  ctx.lineTo(cx + rx, cy);
  ctx.lineTo(cx, cy + ry);
  ctx.lineTo(cx - rx, cy);
  ctx.closePath();
}

export function pathStar4(ctx, cx, cy, R, innerRatio) {
  const ir = R * (innerRatio === undefined ? 0.3 : innerRatio);
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = -Math.PI / 2 + i * Math.PI / 4;
    const rr = (i % 2 === 0) ? R : ir;
    const px = cx + Math.cos(a) * rr;
    const py = cy + Math.sin(a) * rr;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

export function buildChalkboard(seed) {
  const W = 1024;
  const H = 1280;
  const seed0 = seed || 0xC4A1C;
  const rnd = mulberry32(seed0);
  const bg = makeCanvas(W, H);

  // ---------- 1. Грифельная поверхность ----------
  const nA = makePeriodicNoise(seed0 + 1);
  const nB = makePeriodicNoise(seed0 + 2);
  const nC = makePeriodicNoise(seed0 + 3);
  const ramp = buildRamp([
    [0, '#101918'], [0.3, '#1a2926'], [0.58, '#263a34'], [0.82, '#334a41'], [1, '#40604f']
  ]);
  const rgb = new Float32Array(3);
  paintPixels(bg, function (u, v, x, y, out) {
    const nu = (u - 0.5) * 2;
    const nv = (v - 0.46) * 2;
    const rad = Math.sqrt(nu * nu * 0.9 + nv * nv * 0.82);
    const n1 = nA.fbm(u, v, 4, 5, 4) - 0.5;
    const n2 = nB.fbm(u, v, 26, 32, 3) - 0.5;
    const n3 = nC.fbm(u, v, 110, 140, 2) - 0.5;
    const tone = 0.57 - rad * 0.4 + n1 * 0.44 + n2 * 0.14 + n3 * 0.085;
    sampleRamp(ramp, tone, rgb);
    let r = rgb[0], g = rgb[1], b = rgb[2];
    const warm = n1 * 0.06;
    r *= 1 + warm;
    b *= 1 - warm * 0.6;
    out[0] = r; out[1] = g; out[2] = b; out[3] = 255;
  });

  const c = bg.getContext('2d');
  // Затёртые меловые разводы и следы тряпки.
  c.save();
  for (let i = 0; i < 10; i++) {
    const cx = lerp(70, W - 70, rnd());
    const cy = lerp(140, H - 140, rnd());
    const rx = lerp(160, 410, rnd());
    const ry = lerp(60, 170, rnd());
    const rot = lerp(-0.4, 0.4, rnd());
    c.save();
    c.translate(cx, cy);
    c.rotate(rot);
    c.scale(1, ry / rx);
    const gg = c.createRadialGradient(0, 0, 0, 0, 0, rx);
    gg.addColorStop(0, 'rgba(226,222,206,0.055)');
    gg.addColorStop(0.6, 'rgba(226,222,206,0.034)');
    gg.addColorStop(1, 'rgba(226,222,206,0)');
    c.fillStyle = gg;
    c.beginPath();
    c.arc(0, 0, rx, 0, TAU);
    c.fill();
    c.restore();
  }
  for (let i = 0; i < 4; i++) {
    const cy = lerp(200, H - 160, rnd());
    const hh = lerp(44, 100, rnd());
    const gg = c.createLinearGradient(0, cy - hh, 0, cy + hh);
    gg.addColorStop(0, 'rgba(225,222,208,0)');
    gg.addColorStop(0.5, 'rgba(225,222,208,0.05)');
    gg.addColorStop(1, 'rgba(225,222,208,0)');
    c.fillStyle = gg;
    c.save();
    c.translate(W / 2, cy);
    c.rotate(lerp(-0.07, 0.07, rnd()));
    c.fillRect(-W * 0.6, -hh, W * 1.2, hh * 2);
    c.restore();
  }
  c.restore();

  // ---------- 2. Меловой слой (рисуем на прозрачном canvas) ----------
  const inkCanvas = makeCanvas(W, H);
  const k = inkCanvas.getContext('2d');
  const CHALK = '#f2eddc';
  const CHALK_WARM = '#f5e2b8';
  const SERIF = 'Georgia, "Palatino Linotype", "Times New Roman", serif';
  const HAND = '"Segoe Print", "Segoe Script", "Comic Sans MS", Georgia, cursive';
  const chalkFont = function (size, weight) { return (weight || 700) + ' ' + size + 'px ' + SERIF; };

  function setChalk(color, blur) {
    k.fillStyle = color;
    k.strokeStyle = color;
    k.shadowColor = 'rgba(244,239,224,0.42)';
    k.shadowBlur = blur === undefined ? 3.2 : blur;
    k.shadowOffsetX = 0;
    k.shadowOffsetY = 0;
    k.lineCap = 'round';
    k.lineJoin = 'round';
  }

  function drawChalkChars(text, x, y, tracking, align, opts) {
    const o = opts || {};
    const chars = Array.from(text);
    const widths = [];
    let total = 0;
    for (let i = 0; i < chars.length; i++) {
      const w = k.measureText(chars[i]).width;
      widths.push(w);
      total += w + (i < chars.length - 1 ? tracking : 0);
    }
    let cur = align === 'center' ? x - total / 2 : align === 'right' ? x - total : x;
    const jr = o.jitter === undefined ? 0.015 : o.jitter;
    const jy = o.jdy === undefined ? 1.5 : o.jdy;
    k.textAlign = 'left';
    k.textBaseline = 'alphabetic';
    for (let i = 0; i < chars.length; i++) {
      const ch = chars[i];
      const dy = (rnd() - 0.5) * 2 * jy;
      const rot = (rnd() - 0.5) * 2 * jr;
      k.save();
      k.translate(cur + widths[i] / 2, y + dy);
      k.rotate(rot);
      k.fillText(ch, -widths[i] / 2, 0);
      k.restore();
      cur += widths[i] + tracking;
    }
    return total;
  }

  function chalkFlourish(y, half, lw) {
    setChalk('rgba(242,237,220,0.78)', 2.6);
    k.lineWidth = lw || 3.2;
    for (let dir = -1; dir <= 1; dir += 2) {
      k.beginPath();
      for (let i = 0; i <= 26; i++) {
        const t = i / 26;
        const x = 512 + dir * (24 + t * half);
        const yy = y + Math.sin(t * Math.PI * 3.0) * 3.2 * (1 - t * 0.25) + Math.sin(t * Math.PI) * 0;
        if (i === 0) k.moveTo(x, yy); else k.lineTo(x, yy);
      }
      k.stroke();
    }
    setChalk(CHALK_WARM, 3);
    k.fillStyle = CHALK_WARM;
    pathDiamond(k, 512, y, 7.5, 9.5);
    k.fill();
    for (let dir = -1; dir <= 1; dir += 2) {
      k.beginPath();
      k.arc(512 + dir * (half + 38), y, 3.4, 0, TAU);
      k.fill();
      k.beginPath();
      k.arc(512 + dir * (half + 55), y, 2.0, 0, TAU);
      k.fill();
    }
  }

  function miniDivider(y, half) {
    setChalk('rgba(242,237,220,0.72)', 2.4);
    k.lineWidth = 2.6;
    k.beginPath();
    k.moveTo(512 - half, y);
    k.lineTo(512 - 24, y);
    k.moveTo(512 + 24, y);
    k.lineTo(512 + half, y);
    k.stroke();
    for (let dir = -1; dir <= 1; dir += 2) {
      k.beginPath();
      k.arc(512 + dir * (half + 14), y, 2.4, 0, TAU);
      k.fill();
    }
    setChalk(CHALK_WARM, 2.6);
    k.fillStyle = CHALK_WARM;
    pathStar4(k, 512, y, 9, 0.3);
    k.fill();
  }

  function chalkWheat(cx, cy, h, lean) {
    k.save();
    k.translate(cx, cy);
    k.rotate(lean || 0);
    const top = -h * 0.5;
    const bot = h * 0.5;
    setChalk(CHALK, 3);
    k.lineWidth = 4.0;
    k.beginPath();
    k.moveTo(0, bot);
    k.quadraticCurveTo(-10, 0, 4, top + h * 0.3);
    k.stroke();
    const startY = top + h * 0.36;
    const grains = 6;
    for (let i = 0; i < grains; i++) {
      const t = i / (grains - 1);
      const gy = lerp(startY, top + h * 0.07, t);
      const gx = lerp(-2, 4, t);
      const side = (i % 2 === 0) ? -1 : 1;
      k.save();
      k.translate(gx + side * 8.5, gy);
      k.rotate(side * -0.72);
      setChalk(CHALK, 2.6);
      k.lineWidth = 3.2;
      k.beginPath();
      k.ellipse(0, 0, 6.2, 12.0, 0, 0, TAU);
      k.fillStyle = 'rgba(242,237,220,0.1)';
      k.fill();
      k.stroke();
      k.lineWidth = 1.8;
      k.strokeStyle = 'rgba(242,237,220,0.7)';
      k.beginPath();
      k.moveTo(0, -12);
      k.quadraticCurveTo(side * 4, -23, side * 9, -33);
      k.stroke();
      k.restore();
    }
    k.save();
    k.translate(4, top + h * 0.045);
    k.rotate(0.08);
    setChalk(CHALK, 2.6);
    k.lineWidth = 3.2;
    k.beginPath();
    k.ellipse(0, 0, 6.2, 12.5, 0, 0, TAU);
    k.fillStyle = 'rgba(242,237,220,0.1)';
    k.fill();
    k.stroke();
    k.beginPath();
    k.moveTo(0, -12.5);
    k.lineTo(2, -27);
    k.stroke();
    k.restore();
    // листья у основания
    setChalk(CHALK, 2.6);
    k.lineWidth = 3.4;
    k.beginPath();
    k.moveTo(0, bot - h * 0.17);
    k.quadraticCurveTo(-26, bot - h * 0.25, -38, bot - h * 0.06);
    k.stroke();
    k.beginPath();
    k.moveTo(0, bot - h * 0.13);
    k.quadraticCurveTo(24, bot - h * 0.21, 34, bot - h * 0.03);
    k.stroke();
    k.restore();
  }

  function chalkCroissant(cx, cy, s) {
    k.save();
    k.translate(cx, cy);
    k.scale(s, s);
    function bodyPath() {
      k.beginPath();
      k.moveTo(-86, 20);
      k.bezierCurveTo(-68, -26, -30, -52, 0, -52);
      k.bezierCurveTo(30, -52, 68, -26, 86, 20);
      k.bezierCurveTo(62, 6, 34, 26, 0, 30);
      k.bezierCurveTo(-34, 26, -62, 6, -86, 20);
      k.closePath();
    }
    setChalk(CHALK, 3.8);
    k.fillStyle = 'rgba(242,237,220,0.1)';
    bodyPath();
    k.fill();
    k.lineWidth = 4.6;
    k.strokeStyle = CHALK;
    bodyPath();
    k.stroke();
    // рёбра-сегменты
    k.lineWidth = 3.6;
    const ribs = [
      [-54, -27, -69, 0, -52, 19],
      [-30, -43, -45, -6, -28, 25],
      [-2, -50, -15, -6, -2, 29],
      [28, -43, 15, -6, 30, 24],
      [54, -27, 41, 0, 56, 18]
    ];
    for (let i = 0; i < ribs.length; i++) {
      const rb = ribs[i];
      k.beginPath();
      k.moveTo(rb[0], rb[1]);
      k.quadraticCurveTo(rb[2], rb[3], rb[4], rb[5]);
      k.stroke();
    }
    // штриховка тени снизу
    k.lineWidth = 2.2;
    k.strokeStyle = 'rgba(242,237,220,0.55)';
    for (let i = 0; i < 11; i++) {
      const x = -46 + i * 9.2;
      const yy = 15 + Math.sin(((i + 0.5) / 11) * Math.PI) * 6;
      k.beginPath();
      k.moveTo(x, yy);
      k.lineTo(x - 4, yy + 7);
      k.stroke();
    }
    // завитки-усики на кончиках
    setChalk(CHALK, 2.2);
    k.lineWidth = 2.8;
    k.beginPath();
    k.moveTo(-92, 26);
    k.quadraticCurveTo(-102, 20, -99, 11);
    k.stroke();
    k.beginPath();
    k.moveTo(92, 26);
    k.quadraticCurveTo(102, 20, 99, 11);
    k.stroke();
    k.restore();
  }

  function chalkCup(cx, cy, s) {
    k.save();
    k.translate(cx, cy);
    k.scale(s, s);
    // блюдце
    setChalk(CHALK, 3.2);
    k.lineWidth = 4.0;
    k.beginPath();
    k.ellipse(0, 46, 74, 15, 0, 0, TAU);
    k.stroke();
    k.lineWidth = 2.4;
    k.strokeStyle = 'rgba(242,237,220,0.6)';
    k.beginPath();
    k.ellipse(0, 42, 54, 9, 0, 0.15, Math.PI - 0.15);
    k.stroke();
    // корпус чашки
    setChalk(CHALK, 3.4);
    k.lineWidth = 4.6;
    k.strokeStyle = CHALK;
    k.beginPath();
    k.moveTo(-44, -30);
    k.bezierCurveTo(-44, -34, -40, -36, -34, -36);
    k.lineTo(34, -36);
    k.bezierCurveTo(40, -36, 44, -34, 44, -30);
    k.bezierCurveTo(46, 2, 40, 24, 28, 34);
    k.bezierCurveTo(18, 41, -18, 41, -28, 34);
    k.bezierCurveTo(-40, 24, -46, 2, -44, -30);
    k.closePath();
    k.stroke();
    // ручка
    k.beginPath();
    k.moveTo(42, -18);
    k.bezierCurveTo(73, -22, 75, 19, 38, 20);
    k.stroke();
    // ободок
    k.lineWidth = 3.6;
    k.beginPath();
    k.ellipse(0, -36, 40, 9, 0, 0, TAU);
    k.stroke();
    k.lineWidth = 2.4;
    k.strokeStyle = 'rgba(242,237,220,0.8)';
    k.beginPath();
    k.ellipse(0, -36, 31, 6, 0, 0, TAU);
    k.stroke();
    // волнистый поясок
    k.lineWidth = 2.6;
    k.strokeStyle = CHALK;
    k.beginPath();
    for (let i = 0; i <= 22; i++) {
      const t = i / 22;
      const x = -27 + t * 54;
      const yy = 8 + Math.sin(t * TAU * 2) * 3.6;
      if (i === 0) k.moveTo(x, yy); else k.lineTo(x, yy);
    }
    k.stroke();
    // сердечко на чашке
    setChalk(CHALK_WARM, 2.2);
    k.fillStyle = CHALK_WARM;
    k.beginPath();
    k.moveTo(0, 28);
    k.bezierCurveTo(-10, 17, -12, 12, -7, 10);
    k.bezierCurveTo(-3, 8.5, 0, 11.5, 0, 14);
    k.bezierCurveTo(0, 11.5, 3, 8.5, 7, 10);
    k.bezierCurveTo(12, 12, 10, 17, 0, 28);
    k.fill();
    // пар
    setChalk(CHALK, 3.4);
    k.lineWidth = 3.8;
    k.strokeStyle = 'rgba(242,237,220,0.72)';
    const steams = [
      [-20, -52, -10, -70, -24, -86, -12, -104],
      [2, -56, 14, -74, 0, -92, 12, -112],
      [24, -52, 34, -68, 22, -84, 32, -100]
    ];
    for (let i = 0; i < steams.length; i++) {
      const st = steams[i];
      k.beginPath();
      k.moveTo(st[0], st[1]);
      k.bezierCurveTo(st[2], st[3], st[4], st[5], st[6], st[7]);
      k.stroke();
    }
    k.restore();
  }

  // ---------- 3. Композиция ----------
  // Верхний орнамент
  chalkFlourish(64, 186, 3.0);

  // Заголовок
  const H1 = 'СВЕЖАЯ';
  const H2 = 'ВЫПЕЧКА';
  function headerFont(s) { return '700 ' + Math.round(s) + 'px ' + SERIF; }
  let hSize = 164;
  while (hSize > 84) {
    k.font = headerFont(hSize);
    const w1 = measureSpaced(k, H1, hSize * 0.055);
    const w2 = measureSpaced(k, H2, hSize * 0.055);
    if (Math.max(w1, w2) <= 824) break;
    hSize -= 2;
  }
  k.font = headerFont(hSize);
  const trackingH = hSize * 0.055;
  const base1 = 212;
  const base2 = base1 + Math.round(hSize * 0.93);

  setChalk(CHALK, 6.5);
  k.font = headerFont(hSize);
  drawChalkChars(H1, 512, base1, trackingH, 'center', { jitter: 0.012, jdy: 1.8 });
  setChalk(CHALK, 6.5);
  k.font = headerFont(hSize);
  drawChalkChars(H2, 512, base2, trackingH, 'center', { jitter: 0.012, jdy: 1.8 });

  // Волнистое подчёркивание
  const ulY = base2 + 27;
  setChalk('rgba(242,237,220,0.92)', 3.6);
  k.lineWidth = 4.6;
  k.beginPath();
  for (let i = 0; i <= 64; i++) {
    const t = i / 64;
    const x = 512 - 316 + t * 632;
    const y = ulY + Math.sin(t * TAU * 2.15 + 0.35) * 5.2 * Math.sin(Math.PI * t);
    if (i === 0) k.moveTo(x, y); else k.lineTo(x, y);
  }
  k.stroke();
  // завитки на концах подчёркивания
  setChalk('rgba(242,237,220,0.85)', 2.8);
  k.lineWidth = 3.2;
  k.beginPath();
  k.moveTo(512 - 316, ulY);
  k.quadraticCurveTo(512 - 336, ulY - 2, 512 - 330, ulY - 13);
  k.stroke();
  k.beginPath();
  k.moveTo(512 + 316, ulY);
  k.quadraticCurveTo(512 + 336, ulY - 2, 512 + 330, ulY - 13);
  k.stroke();

  // Подзаголовок рукописным «мелом»
  setChalk('rgba(242,237,220,0.92)', 3.2);
  k.font = '700 38px ' + HAND;
  const subText = 'из русской печи — с любовью';
  drawChalkChars(subText, 512, ulY + 62, 1.2, 'center', { jitter: 0.012, jdy: 1.6 });

  miniDivider(ulY + 100, 210);

  // Меню
  const items = [
    ['Хлеб на закваске', '180 ₽'],
    ['Багет «Тёплый угол»', '120 ₽'],
    ['Круассан с маслом', '110 ₽'],
    ['Булочка с корицей', '95 ₽'],
    ['Пирог с яблоками', '140 ₽'],
    ['Крендель с солью', '70 ₽'],
    ['Печенье с шоколадом', '40 ₽']
  ];
  const leftX = 108;
  const rightX = 916;
  const firstY = 556;
  const rowH = 64;
  const itemSize = 43;
  const priceSize = 44;
  setChalk(CHALK, 3.2);
  k.font = chalkFont(itemSize, 700);
  let maxRowW = 0;
  for (let i = 0; i < items.length; i++) {
    const nm = items[i][0];
    const pr = items[i][1];
    const y = firstY + i * rowH + (rnd() - 0.5) * 3;
    // название
    setChalk(CHALK, 3.0);
    k.font = chalkFont(itemSize, 700);
    const nameW = measureSpaced(k, nm, 0.3);
    drawChalkChars(nm, leftX, y, 0.3, 'left', { jitter: 0.01, jdy: 1.2 });
    // цена
    setChalk(CHALK_WARM, 3.0);
    k.font = chalkFont(priceSize, 700);
    const priceW = measureSpaced(k, pr, 0.4);
    drawChalkChars(pr, rightX, y, 0.4, 'right', { jitter: 0.008, jdy: 1.1 });
    // пунктир-дорожка
    const x0 = leftX + nameW + 18;
    const x1 = rightX - priceW - 18;
    maxRowW = Math.max(maxRowW, nameW + priceW + (x1 - x0));
    k.shadowBlur = 1.2;
    k.fillStyle = 'rgba(242,237,220,0.62)';
    for (let dx = x0 + 5; dx < x1 - 2; dx += 15) {
      k.beginPath();
      k.arc(dx + (rnd() - 0.5) * 1.4, y - 11 + (rnd() - 0.5) * 1.6, lerp(1.8, 2.5, rnd()), 0, TAU);
      k.fill();
    }
  }

  miniDivider(992, 230);

  // Нижние иллюстрации: круассан, чашка, колос
  chalkCroissant(198, 1104, 0.98);
  chalkCup(512, 1112, 0.86);
  chalkWheat(828, 1088, 172, 0.1);

  // Искры-звёздочки вокруг
  setChalk(CHALK_WARM, 2.2);
  k.fillStyle = CHALK_WARM;
  const sparkles = [[318, 1032, 8], [342, 1068, 4.5], [690, 1034, 7], [712, 1066, 4], [92, 1060, 6], [932, 1046, 6.5], [916, 1128, 4], [100, 1160, 4], [700, 1160, 4.2], [330, 1156, 4]];
  for (let i = 0; i < sparkles.length; i++) {
    pathStar4(k, sparkles[i][0], sparkles[i][1], sparkles[i][2], 0.3);
    k.fill();
  }

  // Нижняя подпись
  setChalk(CHALK, 3.4);
  k.font = '700 44px ' + HAND;
  const foot = 'Приятного аппетита!';
  const footW = drawChalkChars(foot, 512, 1234, 1.0, 'center', { jitter: 0.012, jdy: 1.6 });
  setChalk(CHALK_WARM, 2.4);
  k.fillStyle = CHALK_WARM;
  pathStar4(k, 512 - footW / 2 - 32, 1220, 8, 0.3);
  k.fill();
  pathStar4(k, 512 + footW / 2 + 32, 1220, 8, 0.3);
  k.fill();

  // ---------- 4. «Зернение» мела ----------
  const inkImg = k.getImageData(0, 0, W, H);
  const id = inkImg.data;
  const nChalkA = makePeriodicNoise(seed0 + 11);
  const nChalkB = makePeriodicNoise(seed0 + 12);
  let ii = 0;
  for (let y = 0; y < H; y++) {
    const v = (y + 0.5) / H;
    for (let x = 0; x < W; x++, ii += 4) {
      const a = id[ii + 3];
      if (a === 0) continue;
      const u = (x + 0.5) / W;
      const g1 = nChalkA.fbm(u, v, 190, 236, 2);
      const g2 = nChalkB.fbm(u, v, 38, 46, 2);
      const g = g1 * 0.72 + g2 * 0.28;
      let mod = 0.68 + 0.44 * smoothstep(0.24, 0.76, g);
      if (g < 0.19) mod *= 0.55;
      let na = a * clamp(mod, 0, 1);
      na = Math.pow(clamp01(na / 255), 1.07) * 255;
      id[ii + 3] = na;
    }
  }
  k.putImageData(inkImg, 0, 0);
  c.drawImage(inkCanvas, 0, 0);

  // ---------- 5. Финальная пыль и виньетка ----------
  c.save();
  for (let i = 0; i < 190; i++) {
    const x = rnd() * W;
    const y = rnd() * H;
    const a = rnd() * 0.07 + 0.012;
    c.fillStyle = 'rgba(242,237,220,' + a.toFixed(3) + ')';
    c.beginPath();
    c.arc(x, y, lerp(0.5, 1.7, rnd()), 0, TAU);
    c.fill();
  }
  const vg = c.createRadialGradient(512, 590, 250, 512, 640, 900);
  vg.addColorStop(0, 'rgba(8,14,13,0)');
  vg.addColorStop(0.7, 'rgba(8,14,13,0.12)');
  vg.addColorStop(1, 'rgba(5,10,10,0.48)');
  c.fillStyle = vg;
  c.fillRect(0, 0, W, H);
  c.restore();

  return toTexture(bg, true, false);
}

// ============================================================================
//  ВЫВЕСКА (1400x300): «ПЕКАРНЯ · ТЁПЛЫЙ УГОЛ», кремовые буквы, прозрачный фон
// ============================================================================

export function buildSign(seed) {
  const W = 1400;
  const H = 300;
  const seed0 = seed || 0x51A9;
  const rnd = mulberry32(seed0);
  const canvas = makeCanvas(W, H);
  const c = canvas.getContext('2d');

  const parts = [
    { text: 'ПЕКАРНЯ', size: 148, weight: 700, tracking: 7, kind: 'cream', pad: 0 },
    { text: '·', size: 124, weight: 700, tracking: 0, kind: 'dot', pad: 30 },
    { text: 'ТЁПЛЫЙ УГОЛ', size: 108, weight: 700, tracking: 5.2, kind: 'cream', pad: 0 }
  ];
  function fontOf(p, k) {
    return p.weight + ' ' + Math.round(p.size * k) + 'px Georgia, "Palatino Linotype", "Book Antiqua", "Times New Roman", serif';
  }
  let total = 0;
  for (let i = 0; i < parts.length; i++) {
    const p = parts[i];
    c.font = fontOf(p, 1);
    p.w = measureSpaced(c, p.text, p.tracking) + p.pad;
    total += p.w;
  }
  const k = Math.min(1, 1240 / total);
  total = 0;
  for (let i = 0; i < parts.length; i++) {
    const p = parts[i];
    c.font = fontOf(p, k);
    p.scale = k;
    p.trackingK = p.tracking * k;
    p.padK = p.pad * k;
    p.w = measureSpaced(c, p.text, p.trackingK) + p.padK;
    total += p.w;
  }
  let cur = (W - total) / 2;
  for (let i = 0; i < parts.length; i++) {
    const p = parts[i];
    p.x = cur + p.padK * 0.5;
    cur += p.w;
  }
  const baseline = 190;

  // Градиенты «кремового золота».
  const gCream = c.createLinearGradient(0, baseline - 118 * k, 0, baseline + 12);
  gCream.addColorStop(0, '#fffbea');
  gCream.addColorStop(0.38, '#f8ecca');
  gCream.addColorStop(0.74, '#ecd8ab');
  gCream.addColorStop(1, '#dfc28c');
  const gDot = c.createLinearGradient(0, baseline - 90 * k, 0, baseline + 6);
  gDot.addColorStop(0, '#ffe7ae');
  gDot.addColorStop(0.55, '#e9b76b');
  gDot.addColorStop(1, '#cf974a');

  function drawPart(p, pass) {
    c.save();
    c.font = fontOf(p, k);
    c.textBaseline = 'alphabetic';
    c.textAlign = 'left';
    if (pass === 'shadow') {
      c.fillStyle = 'rgba(36,19,10,0.58)';
      c.shadowColor = 'rgba(36,19,10,0.58)';
      c.shadowBlur = 8;
      c.shadowOffsetX = 1.5;
      c.shadowOffsetY = 4.5;
    } else if (pass === 'deep') {
      c.fillStyle = 'rgba(84,48,22,0.55)';
      c.shadowColor = 'transparent';
      c.shadowBlur = 0;
      c.shadowOffsetX = 0;
      c.shadowOffsetY = 0;
    } else {
      c.fillStyle = p.kind === 'dot' ? gDot : gCream;
      c.shadowColor = 'transparent';
      c.shadowBlur = 0;
      c.shadowOffsetX = 0;
      c.shadowOffsetY = 0;
    }
    drawSpaced(c, p.text, p.x, baseline + (pass === 'deep' ? 2.2 : 0), p.trackingK, 'left');
    c.restore();
  }
  // Тёплый ореол-подложка, мягкая тень, затем основной кремовый слой.
  for (let i = 0; i < parts.length; i++) drawPart(parts[i], 'shadow');
  for (let i = 0; i < parts.length; i++) drawPart(parts[i], 'deep');
  for (let i = 0; i < parts.length; i++) drawPart(parts[i], 'main');

  // Тонкий блик по верхней кромке букв.
  c.save();
  c.globalCompositeOperation = 'source-atop';
  const gHi = c.createLinearGradient(0, baseline - 100, 0, baseline - 26);
  gHi.addColorStop(0, 'rgba(255,255,248,0.32)');
  gHi.addColorStop(1, 'rgba(255,255,248,0)');
  c.fillStyle = gHi;
  c.fillRect(0, baseline - 130, W, 120);
  c.restore();

  // Подчёркивание с ромбом посередине.
  c.save();
  c.lineCap = 'round';
  const yU = 242;
  const leftGrad = c.createLinearGradient(262, 0, 670, 0);
  leftGrad.addColorStop(0, 'rgba(246,231,198,0)');
  leftGrad.addColorStop(0.18, 'rgba(246,231,198,0.78)');
  leftGrad.addColorStop(0.86, 'rgba(250,236,204,0.95)');
  leftGrad.addColorStop(1, 'rgba(246,231,198,0)');
  const rightGrad = c.createLinearGradient(730, 0, 1138, 0);
  rightGrad.addColorStop(0, 'rgba(246,231,198,0)');
  rightGrad.addColorStop(0.14, 'rgba(250,236,204,0.95)');
  rightGrad.addColorStop(0.82, 'rgba(246,231,198,0.78)');
  rightGrad.addColorStop(1, 'rgba(246,231,198,0)');
  c.strokeStyle = leftGrad;
  c.lineWidth = 2.8;
  c.beginPath();
  c.moveTo(262, yU);
  c.lineTo(666, yU);
  c.stroke();
  c.strokeStyle = rightGrad;
  c.beginPath();
  c.moveTo(734, yU);
  c.lineTo(1138, yU);
  c.stroke();
  // центральный ромб и малые ромбы
  function signDiamond(cx, cy, rx, ry, fill) {
    c.beginPath();
    c.moveTo(cx, cy - ry);
    c.lineTo(cx + rx, cy);
    c.lineTo(cx, cy + ry);
    c.lineTo(cx - rx, cy);
    c.closePath();
    c.fillStyle = fill;
    c.fill();
  }
  signDiamond(700, yU, 10, 12, '#f7e8c4');
  signDiamond(700, yU, 5.5, 6.6, '#d59c4e');
  signDiamond(672, yU, 4, 4.8, '#e9bf78');
  signDiamond(728, yU, 4, 4.8, '#e9bf78');
  signDiamond(650, yU, 2.4, 2.9, 'rgba(246,231,198,0.8)');
  signDiamond(750, yU, 2.4, 2.9, 'rgba(246,231,198,0.8)');
  // искры по бокам
  c.fillStyle = '#f7e8c4';
  pathStar4(c, 104, 108, 11, 0.28);
  c.fill();
  pathStar4(c, 1296, 108, 11, 0.28);
  c.fill();
  c.fillStyle = '#e5b56c';
  pathStar4(c, 82, 214, 5, 0.3);
  c.fill();
  pathStar4(c, 1318, 214, 5, 0.3);
  c.fill();
  c.fillStyle = 'rgba(247,232,196,0.8)';
  c.beginPath(); c.arc(142, 214, 2.4, 0, TAU); c.fill();
  c.beginPath(); c.arc(1258, 214, 2.4, 0, TAU); c.fill();
  c.restore();

  return toTexture(canvas, true, false);
}
