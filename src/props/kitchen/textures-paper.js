/**
 * props/kitchen/textures-paper.js — бумажные текстуры: этикетки, молочная
 * этикетка, циферблаты часов/радио/весов, табличка, карта печенья, ткань
 * фартука и бирка. Часть разбиения props-kitchen.js.
 */

import {
  TAU, DEG, FONT_SERIF, FONT_SANS, mulberry32, lerp, texture, roundRectPath, diamond, drawSpacedText,
  fitFontSize, drawWheatSprig,
} from './core.js';

/* ---------- 3.9. Этикетки, молоко, циферблаты ---------- */

export const LABEL_META = {
  flour: { title: 'МУКА', sub: 'ПШЕНИЧНАЯ · ВЫСШИЙ СОРТ', seed: 401 },
  rye: { title: 'РЖАНАЯ МУКА', sub: 'ОБДИРНАЯ · ДЛЯ ПОДОВОГО ХЛЕБА', seed: 402 },
  sugar: { title: 'САХАР', sub: 'ТРОСТНИКОВЫЙ · МЕЛКИЙ', seed: 403 },
  cinnamon: { title: 'КОРИЦА', sub: 'ЦЕЙЛОНСКАЯ · МОЛОТАЯ', seed: 404 },
  oats: { title: 'ОВСЯНКА', sub: 'ХЛОПЬЯ · ДЛЯ ПЕЧЕНЬЯ', seed: 405 },
  cookies: { title: 'ПЕЧЕНЬЕ', sub: 'С ВАНИЛЬЮ И КОРИЦЕЙ', seed: 406 },
  honey: { title: 'МЁД', sub: 'ЦВЕТОЧНЫЙ · ЛУГОВОЙ', seed: 407 },
};

export function drawPaperLabelCanvas(ctx, w, h, meta) {
  const rng = mulberry32(meta.seed || 400);
  // бумага
  const g = ctx.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, '#f8f0dc');
  g.addColorStop(0.5, '#f1e4c6');
  g.addColorStop(1, '#e7d4ae');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  // волокна и пятнышки
  for (let i = 0; i < 1100; i++) {
    const x = rng() * w;
    const y = rng() * h;
    ctx.fillStyle = rng() < 0.55 ? 'rgba(120,85,45,0.06)' : 'rgba(255,252,240,0.12)';
    ctx.fillRect(x, y, 1 + rng() * 4, 1 + rng() * 2);
  }
  for (let i = 0; i < 12; i++) {
    const x = rng() * w;
    const y = rng() * h;
    const r = 20 + rng() * 50;
    const rg = ctx.createRadialGradient(x, y, 0, x, y, r);
    rg.addColorStop(0, 'rgba(150,105,55,0.08)');
    rg.addColorStop(1, 'rgba(150,105,55,0)');
    ctx.fillStyle = rg;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // виньетка
  const vg = ctx.createRadialGradient(w / 2, h / 2, h * 0.25, w / 2, h / 2, w * 0.68);
  vg.addColorStop(0, 'rgba(80,45,20,0)');
  vg.addColorStop(1, 'rgba(80,45,20,0.22)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, w, h);

  const ink = '#4e2f1b';
  const accent = '#a3542f';
  // рамки
  ctx.strokeStyle = ink;
  ctx.lineWidth = 5;
  roundRectPath(ctx, 14, 14, w - 28, h - 28, 18);
  ctx.stroke();
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2;
  roundRectPath(ctx, 26, 26, w - 52, h - 52, 12);
  ctx.stroke();
  for (const p of [[42, 42], [w - 42, 42], [42, h - 42], [w - 42, h - 42]]) {
    diamond(ctx, p[0], p[1], 7, accent);
  }

  // верхняя строка
  ctx.fillStyle = ink;
  ctx.textBaseline = 'alphabetic';
  ctx.font = '600 19px ' + FONT_SERIF;
  drawSpacedText(ctx, 'ПЕКАРНЯ · ТЁПЛЫЙ УГОЛ', w / 2, 64, 4);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(w / 2 - 128, 80);
  ctx.lineTo(w / 2 - 22, 80);
  ctx.moveTo(w / 2 + 22, 80);
  ctx.lineTo(w / 2 + 128, 80);
  ctx.stroke();
  diamond(ctx, w / 2, 80, 6, accent);
  diamond(ctx, w / 2 - 138, 80, 3, accent);
  diamond(ctx, w / 2 + 138, 80, 3, accent);

  // заголовок
  ctx.fillStyle = '#3d2413';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const titleSize = fitFontSize(ctx, meta.title, w - 120, 118, FONT_SERIF, 'bold');
  ctx.font = 'bold ' + titleSize + 'px ' + FONT_SERIF;
  // лёгкая тень-тиснение
  ctx.fillStyle = 'rgba(255,248,232,0.55)';
  ctx.fillText(meta.title, w / 2 + 2, h * 0.47 + 3);
  ctx.fillStyle = '#3d2413';
  ctx.fillText(meta.title, w / 2, h * 0.47);

  // подзаголовок
  ctx.fillStyle = ink;
  ctx.font = '600 18px ' + FONT_SANS;
  drawSpacedText(ctx, meta.sub, w / 2, h * 0.68, 1.6);

  // нижний орнамент и бренд
  const yb = h - 80;
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(w / 2 - 150, yb);
  ctx.lineTo(w / 2 - 26, yb);
  ctx.moveTo(w / 2 + 26, yb);
  ctx.lineTo(w / 2 + 150, yb);
  ctx.stroke();
  diamond(ctx, w / 2, yb, 6, accent);
  drawWheatSprig(ctx, w / 2 - 168, yb + 8, 42, 0.75, accent, 2);
  drawWheatSprig(ctx, w / 2 + 168, yb + 8, 42, -0.75, accent, 2);
  ctx.fillStyle = ink;
  ctx.font = 'bold 21px ' + FONT_SERIF;
  drawSpacedText(ctx, 'ТЁПЛЫЙ УГОЛ', w / 2, h - 42, 5);

  // лёгкая тень у кромки, чтобы этикетка читалась как наклейка
  ctx.strokeStyle = 'rgba(60,35,15,0.25)';
  ctx.lineWidth = 3;
  roundRectPath(ctx, 6, 6, w - 12, h - 12, 20);
  ctx.stroke();
}

export function paperLabelTex(label) {
  const meta = LABEL_META[label] || LABEL_META.flour;
  return texture('label-' + label, 512, 320, (ctx, w, h) => drawPaperLabelCanvas(ctx, w, h, meta), { srgb: true });
}

export function drawMilkLabel(ctx, w, h) {
  const rng = mulberry32(431);
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#e9f0ea');
  g.addColorStop(0.5, '#f6f1e2');
  g.addColorStop(1, '#e9dcc2');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 800; i++) {
    ctx.fillStyle = rng() < 0.5 ? 'rgba(120,95,60,0.06)' : 'rgba(255,255,250,0.2)';
    ctx.fillRect(rng() * w, rng() * h, 1 + rng() * 3, 1 + rng() * 2);
  }
  // рамка «молочная» с волнистым низом
  const ink = '#3f4a52';
  const accent = '#a3542f';
  ctx.strokeStyle = ink;
  ctx.lineWidth = 6;
  roundRectPath(ctx, 22, 22, w - 44, h - 44, 22);
  ctx.stroke();
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2.5;
  roundRectPath(ctx, 36, 36, w - 72, h - 72, 16);
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = ink;
  ctx.font = '600 30px ' + FONT_SERIF;
  drawSpacedText(ctx, 'ФЕРМЕРСКАЯ МОЛОЧНАЯ', w / 2, 100, 5);

  // капля молока в круге
  ctx.save();
  ctx.translate(w / 2, 190);
  ctx.fillStyle = '#f6ecd4';
  ctx.strokeStyle = ink;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, 0, 46, 0, TAU);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#dce8ea';
  ctx.beginPath();
  ctx.moveTo(0, -32);
  ctx.bezierCurveTo(22, -4, 28, 16, 0, 32);
  ctx.bezierCurveTo(-28, 16, -22, -4, 0, -32);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = ink;
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.beginPath();
  ctx.ellipse(-9, 6, 5, 9, -0.4, 0, TAU);
  ctx.fill();
  ctx.restore();

  ctx.fillStyle = '#2f2a24';
  ctx.font = 'bold ' + fitFontSize(ctx, 'МОЛОКО', w - 120, 112, FONT_SERIF, 'bold') + 'px ' + FONT_SERIF;
  ctx.fillText('МОЛОКО', w / 2, 318);

  ctx.fillStyle = accent;
  ctx.font = 'bold 38px ' + FONT_SANS;
  ctx.fillText('3,2%', w / 2, 382);

  ctx.fillStyle = ink;
  ctx.font = '600 22px ' + FONT_SANS;
  drawSpacedText(ctx, 'ЦЕЛЬНОЕ · СВЕЖЕЕ', w / 2, 420, 4);

  ctx.font = 'bold 24px ' + FONT_SERIF;
  drawSpacedText(ctx, 'ТЁПЛЫЙ УГОЛ', w / 2, 466, 6);
  drawWheatSprig(ctx, 62, 470, 46, 0.55, accent, 2.2);
  drawWheatSprig(ctx, w - 62, 470, 46, -0.55, accent, 2.2);
  ctx.textBaseline = 'alphabetic';
}

export function milkLabelTex() {
  return texture('milk-label', 512, 512, drawMilkLabel, { srgb: true });
}

export function drawClockDial(ctx, w, h) {
  const rng = mulberry32(457);
  const cx = w / 2;
  const cy = h / 2;
  const R = w * 0.47;
  // фон
  const g = ctx.createRadialGradient(cx - 30, cy - 40, 20, cx, cy, R * 1.15);
  g.addColorStop(0, '#fbf4e2');
  g.addColorStop(0.55, '#f1e6cc');
  g.addColorStop(1, '#dfceaa');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, TAU);
  ctx.fill();
  // старение бумаги
  for (let i = 0; i < 26; i++) {
    const ang = rng() * TAU;
    const rad = Math.pow(rng(), 0.7) * R * 0.9;
    const x = cx + Math.cos(ang) * rad;
    const y = cy + Math.sin(ang) * rad;
    const rr = 14 + rng() * 44;
    const rg = ctx.createRadialGradient(x, y, 0, x, y, rr);
    rg.addColorStop(0, 'rgba(150,105,55,0.09)');
    rg.addColorStop(1, 'rgba(150,105,55,0)');
    ctx.fillStyle = rg;
    ctx.fillRect(x - rr, y - rr, rr * 2, rr * 2);
  }
  for (let i = 0; i < 700; i++) {
    ctx.fillStyle = rng() < 0.5 ? 'rgba(110,75,40,0.07)' : 'rgba(255,252,240,0.16)';
    ctx.fillRect(cx - R + rng() * R * 2, cy - R + rng() * R * 2, 1 + rng() * 2, 1);
  }
  const ink = '#3b2417';
  const accent = '#a3542f';
  // концентрические кольца
  ctx.strokeStyle = accent;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(cx, cy, R * 0.955, 0, TAU);
  ctx.stroke();
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(cx, cy, R * 0.90, 0, TAU);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(163,84,47,0.65)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, R * 0.60, 0, TAU);
  ctx.stroke();
  // минутная шкала (60 делений)
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * TAU - Math.PI / 2;
    const major = i % 5 === 0;
    const r1 = R * (major ? 0.80 : 0.855);
    const r2 = R * 0.90;
    ctx.strokeStyle = major ? ink : 'rgba(59,36,23,0.72)';
    ctx.lineWidth = major ? 6 : 2.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
    ctx.lineTo(cx + Math.cos(a) * r2, cy + Math.sin(a) * r2);
    ctx.stroke();
  }
  // арабские цифры
  ctx.fillStyle = ink;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let n = 1; n <= 12; n++) {
    const a = (n / 12) * TAU - Math.PI / 2;
    const rr = R * 0.675;
    const x = cx + Math.cos(a) * rr;
    const y = cy + Math.sin(a) * rr + 3;
    const num = String(n);
    const size = num.length > 1 ? 62 : 72;
    ctx.font = 'bold ' + size + 'px ' + FONT_SERIF;
    ctx.fillStyle = 'rgba(255,250,235,0.65)';
    ctx.fillText(num, x + 2, y + 3);
    ctx.fillStyle = ink;
    ctx.fillText(num, x, y);
  }
  // надписи в центре (ниже оси)
  ctx.fillStyle = accent;
  ctx.font = 'bold 27px ' + FONT_SERIF;
  drawSpacedText(ctx, 'ТЁПЛЫЙ УГОЛ', cx, cy + R * 0.30, 4.5);
  ctx.fillStyle = ink;
  ctx.font = '600 17px ' + FONT_SANS;
  drawSpacedText(ctx, 'ПЕКАРНЯ · С 1987 ГОДА', cx, cy + R * 0.43, 2.6);
  drawWheatSprig(ctx, cx - 6, cy + R * 0.16, 46, 1.2, accent, 2.2);
  drawWheatSprig(ctx, cx + 6, cy + R * 0.16, 46, -1.2, accent, 2.2);
  // лёгкая внутренняя тень у ободка
  const inner = ctx.createRadialGradient(cx, cy, R * 0.72, cx, cy, R);
  inner.addColorStop(0, 'rgba(90,55,25,0)');
  inner.addColorStop(1, 'rgba(90,55,25,0.28)');
  ctx.fillStyle = inner;
  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, TAU);
  ctx.fill();
  ctx.textBaseline = 'alphabetic';
}

export function clockDialTex() {
  return texture('clock-dial', 512, 512, drawClockDial, { srgb: true });
}

export function drawRadioDial(ctx, w, h) {
  const rng = mulberry32(479);
  // тёплое янтарное свечение
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#f7d691');
  g.addColorStop(0.45, '#efc172');
  g.addColorStop(1, '#dc9f4e');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  const vg = ctx.createRadialGradient(w / 2, h * 0.45, 10, w / 2, h * 0.45, w * 0.62);
  vg.addColorStop(0, 'rgba(255,238,190,0.55)');
  vg.addColorStop(0.7, 'rgba(255,220,150,0.05)');
  vg.addColorStop(1, 'rgba(90,45,15,0.42)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 500; i++) {
    ctx.fillStyle = rng() < 0.5 ? 'rgba(90,55,20,0.06)' : 'rgba(255,248,220,0.10)';
    ctx.fillRect(rng() * w, rng() * h, 1 + rng() * 3, 1);
  }
  const ink = '#3b2417';
  ctx.fillStyle = ink;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 30px ' + FONT_SERIF;
  drawSpacedText(ctx, 'ТЁПЛЫЙ УГОЛ', w / 2, 34, 5);
  ctx.font = '600 19px ' + FONT_SANS;
  drawSpacedText(ctx, 'РАДИОЛА · УКВ', w / 2, 62, 3);

  // шкала частот
  const x0 = 54;
  const x1 = w - 54;
  const baseY = 138;
  const freqs = [88, 92, 96, 100, 104, 108];
  ctx.strokeStyle = ink;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(x0, baseY);
  ctx.lineTo(x1, baseY);
  ctx.stroke();
  for (let i = 0; i <= 40; i++) {
    const t = i / 40;
    const x = lerp(x0, x1, t);
    const major = i % 4 === 0;
    const mid = i % 2 === 0;
    ctx.strokeStyle = ink;
    ctx.lineWidth = major ? 4 : mid ? 2.5 : 1.6;
    ctx.beginPath();
    ctx.moveTo(x, baseY);
    ctx.lineTo(x, baseY - (major ? 26 : mid ? 17 : 10));
    ctx.stroke();
  }
  ctx.fillStyle = ink;
  ctx.textAlign = 'center';
  ctx.font = 'bold 21px ' + FONT_SANS;
  freqs.forEach((f, i) => {
    const x = lerp(x0, x1, i / (freqs.length - 1));
    ctx.fillText(String(f), x, baseY - 42);
  });
  // красная стрелка настройки
  const nx = lerp(x0, x1, (100.5 - 88) / 20);
  ctx.strokeStyle = '#b23a2a';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(nx, baseY - 30);
  ctx.lineTo(nx, baseY + 24);
  ctx.stroke();
  ctx.fillStyle = '#b23a2a';
  ctx.beginPath();
  ctx.moveTo(nx - 8, baseY - 32);
  ctx.lineTo(nx + 8, baseY - 32);
  ctx.lineTo(nx, baseY - 48);
  ctx.closePath();
  ctx.fill();
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(59,36,23,0.8)';
  ctx.font = '600 16px ' + FONT_SANS;
  ctx.fillText('УКВ', x0, 166);
  ctx.textAlign = 'right';
  ctx.fillText('МГц', x1, 166);
  // нижние декоративные штрихи
  ctx.strokeStyle = 'rgba(59,36,23,0.5)';
  ctx.lineWidth = 2;
  for (const xx of [86, w - 86]) {
    ctx.beginPath();
    ctx.moveTo(xx - 28, 172);
    ctx.lineTo(xx + 28, 172);
    ctx.stroke();
  }
  ctx.textBaseline = 'alphabetic';
}

export function radioDialTex() {
  return texture('radio-dial', 512, 192, drawRadioDial, { srgb: true });
}

export function drawScaleDial(ctx, w, h) {
  const rng = mulberry32(503);
  const cx = w / 2;
  const cy = h / 2;
  const R = w * 0.47;
  const g = ctx.createRadialGradient(cx - 24, cy - 30, 16, cx, cy, R);
  g.addColorStop(0, '#fbf3df');
  g.addColorStop(0.65, '#f2e6c9');
  g.addColorStop(1, '#dcc79f');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, TAU);
  ctx.fill();
  for (let i = 0; i < 20; i++) {
    const ang = rng() * TAU;
    const rad = Math.pow(rng(), 0.7) * R * 0.85;
    const x = cx + Math.cos(ang) * rad;
    const y = cy + Math.sin(ang) * rad;
    const rr = 12 + rng() * 36;
    const rg = ctx.createRadialGradient(x, y, 0, x, y, rr);
    rg.addColorStop(0, 'rgba(140,95,45,0.08)');
    rg.addColorStop(1, 'rgba(140,95,45,0)');
    ctx.fillStyle = rg;
    ctx.fillRect(x - rr, y - rr, rr * 2, rr * 2);
  }
  const ink = '#3b2417';
  const accent = '#a3542f';
  // дуги
  ctx.strokeStyle = ink;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, cy, R * 0.90, 0, TAU);
  ctx.stroke();
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(cx, cy, R * 0.86, 0, TAU);
  ctx.stroke();
  // шкала: 0..1000 г по дуге от 135° до 405°
  const a0 = 135 * DEG;
  const a1 = 405 * DEG;
  ctx.lineCap = 'round';
  for (let i = 0; i <= 100; i++) {
    const t = i / 100;
    const a = lerp(a0, a1, t);
    const major = i % 10 === 0;
    const mid = i % 5 === 0;
    const r1 = R * (major ? 0.70 : mid ? 0.765 : 0.805);
    const r2 = R * 0.855;
    ctx.strokeStyle = major ? ink : 'rgba(59,36,23,0.7)';
    ctx.lineWidth = major ? 6 : mid ? 4 : 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
    ctx.lineTo(cx + Math.cos(a) * r2, cy + Math.sin(a) * r2);
    ctx.stroke();
  }
  // подписи 0, 200, 400, 600, 800, 1000
  ctx.fillStyle = ink;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 38px ' + FONT_SERIF;
  const labels = [0, 200, 400, 600, 800, 1000];
  for (const v of labels) {
    const a = lerp(a0, a1, v / 1000);
    const rr = R * 0.575;
    const x = cx + Math.cos(a) * rr;
    const y = cy + Math.sin(a) * rr;
    ctx.fillText(String(v), x, y);
  }
  ctx.font = 'bold 30px ' + FONT_SERIF;
  ctx.fillStyle = accent;
  ctx.fillText('г', cx + Math.cos(lerp(a0, a1, 1)) * R * 0.36, cy + Math.sin(lerp(a0, a1, 1)) * R * 0.36);
  // центр
  ctx.fillStyle = ink;
  ctx.font = 'bold 32px ' + FONT_SERIF;
  drawSpacedText(ctx, 'ТЁПЛЫЙ УГОЛ', cx, cy + 34, 4);
  ctx.font = '600 16px ' + FONT_SANS;
  ctx.fillStyle = accent;
  drawSpacedText(ctx, 'КУХОННЫЕ ВЕСЫ · ДО 1 КГ', cx, cy + 62, 2);
  drawWheatSprig(ctx, cx - 8, cy - 2, 48, 1.25, accent, 2.2);
  drawWheatSprig(ctx, cx + 8, cy - 2, 48, -1.25, accent, 2.2);
  // внутренняя тень
  const inner = ctx.createRadialGradient(cx, cy, R * 0.74, cx, cy, R);
  inner.addColorStop(0, 'rgba(90,55,25,0)');
  inner.addColorStop(1, 'rgba(90,55,25,0.30)');
  ctx.fillStyle = inner;
  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, TAU);
  ctx.fill();
  ctx.textBaseline = 'alphabetic';
}

export function scaleDialTex() {
  return texture('scale-dial', 512, 512, drawScaleDial, { srgb: true });
}

export function drawPlaque(ctx, w, h) {
  // латунная табличка с гравировкой
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#d8ae6d');
  g.addColorStop(0.5, '#c99a55');
  g.addColorStop(1, '#a87a3e');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = 'rgba(70,45,18,0.8)';
  ctx.lineWidth = 5;
  roundRectPath(ctx, 7, 7, w - 14, h - 14, 10);
  ctx.stroke();
  ctx.fillStyle = 'rgba(60,36,15,0.92)';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 30px ' + FONT_SERIF;
  drawSpacedText(ctx, 'ТЁПЛЫЙ УГОЛ', w / 2, h / 2 + 2, 5);
  ctx.textBaseline = 'alphabetic';
}

export function plaqueTex() {
  return texture('plaque', 256, 64, drawPlaque, { srgb: true });
}

export function drawCookieMap(ctx, w, h) {
  const rng = mulberry32(541);
  const cx = w / 2;
  const cy = h / 2;
  ctx.fillStyle = '#c88a4a';
  ctx.fillRect(0, 0, w, h);
  const g = ctx.createRadialGradient(cx, cy, 8, cx, cy, w * 0.5);
  g.addColorStop(0, '#e0ad68');
  g.addColorStop(0.62, '#cf9450');
  g.addColorStop(0.9, '#b4763a');
  g.addColorStop(1, '#9a5e2c');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 400; i++) {
    ctx.fillStyle = rng() < 0.5 ? 'rgba(255,225,175,0.15)' : 'rgba(120,70,30,0.13)';
    ctx.beginPath();
    ctx.arc(rng() * w, rng() * h, 0.7 + rng() * 2.4, 0, TAU);
    ctx.fill();
  }
  // трещинки
  for (let i = 0; i < 12; i++) {
    const a = rng() * TAU;
    const r0 = rng() * w * 0.2;
    ctx.strokeStyle = 'rgba(110,65,28,0.35)';
    ctx.lineWidth = 1.6 + rng() * 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
    ctx.quadraticCurveTo(cx + Math.cos(a + 0.3) * w * 0.3, cy + Math.sin(a + 0.3) * w * 0.3, cx + Math.cos(a + 0.1) * w * 0.42, cy + Math.sin(a + 0.1) * w * 0.42);
    ctx.stroke();
  }
  // шоколадные капли
  for (let i = 0; i < 16; i++) {
    const a = rng() * TAU;
    const r = Math.pow(rng(), 0.7) * w * 0.36;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    const rr = 8 + rng() * 11;
    const gg = ctx.createRadialGradient(x - rr * 0.3, y - rr * 0.3, 1, x, y, rr);
    gg.addColorStop(0, '#6d4528');
    gg.addColorStop(0.7, '#4a2c1c');
    gg.addColorStop(1, '#2f1a10');
    ctx.fillStyle = gg;
    ctx.beginPath();
    ctx.ellipse(x, y, rr, rr * (0.7 + rng() * 0.3), rng() * TAU, 0, TAU);
    ctx.fill();
  }
}

export function cookieMapTex() {
  return texture('cookie-map', 256, 256, drawCookieMap, { srgb: true });
}

/* ---------- 3.10. Ткань фартука (единая карта) ---------- */

export function drawApronCloth(ctx, w, h) {
  const rng = mulberry32(577);
  // лён тёплого оттенка
  ctx.fillStyle = '#e9dbc0';
  ctx.fillRect(0, 0, w, h);
  // плетение
  const step = 6;
  for (let i = 0; i < w; i += step) {
    ctx.fillStyle = 'rgba(255,250,235,0.16)';
    ctx.fillRect(i, 0, 2, h);
    ctx.fillStyle = 'rgba(125,100,65,0.08)';
    ctx.fillRect(i + 2, 0, 2, h);
  }
  for (let j = 0; j < h; j += step) {
    ctx.fillStyle = 'rgba(255,250,235,0.13)';
    ctx.fillRect(0, j, w, 2);
    ctx.fillStyle = 'rgba(125,100,65,0.07)';
    ctx.fillRect(0, j + 2, w, 2);
  }
  // мягкие продольные складки-тени (по u)
  for (let i = 0; i < 7; i++) {
    const x = (i + 0.5) / 7 * w + (rng() - 0.5) * 30;
    const bw = 18 + rng() * 26;
    const g = ctx.createLinearGradient(x - bw, 0, x + bw, 0);
    g.addColorStop(0, 'rgba(120,90,55,0)');
    g.addColorStop(0.5, rng() < 0.5 ? 'rgba(120,90,55,0.12)' : 'rgba(255,248,230,0.14)');
    g.addColorStop(1, 'rgba(120,90,55,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - bw, 0, bw * 2, h);
  }
  // тканевые волокна
  for (let i = 0; i < 1800; i++) {
    const x = rng() * w;
    const y = rng() * h;
    ctx.fillStyle = rng() < 0.5 ? 'rgba(255,248,230,0.12)' : 'rgba(130,100,65,0.10)';
    ctx.fillRect(x, y, 1 + rng() * 3, 1);
  }
  // мучные следы (деликатные)
  for (let i = 0; i < 16; i++) {
    const x = w * (0.15 + rng() * 0.7);
    const y = h * (0.45 + rng() * 0.45);
    const r = 26 + rng() * 70;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(255,250,240,' + (0.10 + rng() * 0.16) + ')');
    g.addColorStop(1, 'rgba(255,250,240,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // декоративные полосы у подола: терракота + шалфей
  const yHem = h * 0.855;
  ctx.fillStyle = 'rgba(185,101,67,0.82)';
  ctx.fillRect(0, yHem, w, 16);
  ctx.fillStyle = 'rgba(185,101,67,0.55)';
  ctx.fillRect(0, yHem + 26, w, 5);
  ctx.fillStyle = 'rgba(126,138,99,0.62)';
  ctx.fillRect(0, yHem - 12, w, 5);
  // мелкие ромбики-вышивка над полосой
  ctx.fillStyle = 'rgba(163,84,47,0.62)';
  for (let x = 18; x < w; x += 38) {
    diamond(ctx, x, yHem - 28, 5, 'rgba(163,84,47,0.55)');
  }
  // край подола чуть темнее
  const edge = ctx.createLinearGradient(0, h - 26, 0, h);
  edge.addColorStop(0, 'rgba(90,65,40,0)');
  edge.addColorStop(1, 'rgba(90,65,40,0.28)');
  ctx.fillStyle = edge;
  ctx.fillRect(0, h - 26, w, 26);
}

export function apronClothTex() {
  return texture('apron-cloth', 512, 1024, drawApronCloth, { srgb: true });
}

/* ---------- 3.11. Бирка на бечёвке ---------- */

export function drawTag(ctx, w, h) {
  const rng = mulberry32(601);
  ctx.fillStyle = '#e8d7b4';
  ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 200; i++) {
    ctx.fillStyle = rng() < 0.5 ? 'rgba(120,85,45,0.08)' : 'rgba(255,250,235,0.16)';
    ctx.fillRect(rng() * w, rng() * h, 1 + rng() * 3, 1 + rng() * 2);
  }
  ctx.strokeStyle = '#7a4a2b';
  ctx.lineWidth = 3;
  roundRectPath(ctx, 5, 5, w - 10, h - 10, 10);
  ctx.stroke();
  // отверстие для бечёвки
  ctx.fillStyle = '#5b3a24';
  ctx.beginPath();
  ctx.arc(w / 2, 20, 7, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#5a3520';
  ctx.textAlign = 'center';
  ctx.font = 'bold 17px ' + FONT_SERIF;
  drawSpacedText(ctx, 'ТЁПЛЫЙ', w / 2, 64, 1.5);
  drawSpacedText(ctx, 'УГОЛ', w / 2, 86, 3);
  ctx.strokeStyle = '#a3542f';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(22, 98);
  ctx.lineTo(w - 22, 98);
  ctx.stroke();
  drawWheatSprig(ctx, w / 2, 138, 30, 0.0, '#a3542f', 1.8);
  ctx.textBaseline = 'alphabetic';
}

export function tagTex() {
  return texture('twine-tag', 128, 160, drawTag, { srgb: true });
}
