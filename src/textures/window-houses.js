/**
 * window-houses.js — окна с видом на улочку, часть 2: окна и двери, навесы,
 * сами дома, дым из труб и световые блики на мостовой. Каждая функция
 * получает общий ctx из makeWindowContext (window-sky.js).
 */

import { TAU, lerp, mulberry32 } from './core-wood.js';
import { drawWall, drawChimney, drawGableRoof } from './window-sky.js';


export function drawWindow(ctx, x, y, w, h, opts) {
  const { night, rnd, c, UI, softEllipse } = ctx;
  const o = opts || {};
  const lit = o.lit !== false;
  const cx = x + w / 2;
  const cy = y + h / 2;
  c.save();
  // ореол тёплого света на стене
  if (lit) softEllipse(cx, cy, w * 1.45 + 18, h * 1.4 + 18, [255, 192, 116], night ? 0.34 : 0.22);
  // ставни позади наличника
  if (o.shutters) {
    const sw = Math.max(11, w * 0.26);
    const sc = o.shutters;
    for (let side = -1; side <= 1; side += 2) {
      const sx = side < 0 ? x - sw - 2 : x + w + 2;
      c.fillStyle = sc;
      c.beginPath();
      c.roundRect(sx, y - 2, sw, h + 4, 2.5);
      c.fill();
      c.strokeStyle = 'rgba(16,10,20,0.5)';
      c.lineWidth = 1.6;
      c.stroke();
      c.strokeStyle = 'rgba(16,10,20,0.32)';
      c.lineWidth = 1.3;
      for (let sy = y + 5; sy < y + h - 2; sy += 6) {
        c.beginPath();
        c.moveTo(sx + 2.5, sy);
        c.lineTo(sx + sw - 2.5, sy);
        c.stroke();
      }
      c.fillStyle = 'rgba(255,235,205,' + (night ? '0.1' : '0.17') + ')';
      c.fillRect(sx + 2, y + 1, 1.8, h - 2);
    }
  }
  // внешний наличник
  c.fillStyle = UI.frame;
  c.beginPath();
  c.roundRect(x - 5, y - 5, w + 10, h + 10, 3);
  c.fill();
  c.fillStyle = UI.frameHi;
  c.beginPath();
  c.roundRect(x - 3.4, y - 3.6, w + 6.8, 2.2, 1);
  c.fill();
  // стекло
  if (lit) {
    const g = c.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, UI.glassWarmA);
    g.addColorStop(0.55, UI.glassWarmB);
    g.addColorStop(1, UI.glassWarmC);
    c.fillStyle = g;
    c.fillRect(x, y, w, h);
    softEllipse(cx, y + h * 0.6, w * 0.54, h * 0.52, [255, 246, 206], 0.55);
    // шторы
    c.fillStyle = 'rgba(150,76,40,0.36)';
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x + w * 0.24, y);
    c.quadraticCurveTo(x + w * 0.1, y + h * 0.55, x + w * 0.16, y + h);
    c.lineTo(x, y + h);
    c.closePath();
    c.fill();
    c.beginPath();
    c.moveTo(x + w, y);
    c.lineTo(x + w * 0.78, y);
    c.quadraticCurveTo(x + w * 0.9, y + h * 0.55, x + w * 0.86, y + h);
    c.lineTo(x + w, y + h);
    c.closePath();
    c.fill();
    // ламбрекен
    c.fillStyle = 'rgba(122,58,34,0.46)';
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x + w, y);
    c.lineTo(x + w, y + h * 0.11);
    c.quadraticCurveTo(cx, y + h * 0.2, x, y + h * 0.11);
    c.closePath();
    c.fill();
  } else {
    const g = c.createLinearGradient(x, y, x + w, y + h);
    if (night) {
      g.addColorStop(0, '#27345e');
      g.addColorStop(0.5, '#18244a');
      g.addColorStop(1, '#0c1530');
    } else {
      g.addColorStop(0, UI.glassWarmA ? '#5d6996' : '#5d6996');
      g.addColorStop(0.55, '#3c466f');
      g.addColorStop(1, '#2b3256');
    }
    c.fillStyle = g;
    c.fillRect(x, y, w, h);
    c.fillStyle = 'rgba(255,236,208,' + (night ? '0.06' : '0.12') + ')';
    c.beginPath();
    c.moveTo(x + w * 0.12, y);
    c.lineTo(x + w * 0.42, y);
    c.lineTo(x + w * 0.12, y + h * 0.9);
    c.lineTo(x, y + h * 0.9);
    c.closePath();
    c.fill();
  }
  // силуэты за стеклом
  if (lit && o.silhouette) {
    c.save();
    c.beginPath();
    c.rect(x, y, w, h);
    c.clip();
    const sil = night ? 'rgba(74,42,36,0.8)' : 'rgba(112,56,32,0.6)';
    c.fillStyle = sil;
    if (o.silhouette === 'plant') {
      c.beginPath();
      c.roundRect(cx - 9, y + h - 20, 18, 17, 3);
      c.fill();
      for (let i = -2; i <= 2; i++) {
        c.beginPath();
        c.ellipse(cx + i * 6.2, y + h - 27 - Math.abs(i) * 2.2, 4.6, 11.5, i * 0.35, 0, TAU);
        c.fill();
      }
    } else if (o.silhouette === 'cat') {
      c.beginPath();
      c.ellipse(cx + 4, y + h - 11, 15, 13, 0, 0, TAU);
      c.fill();
      c.beginPath();
      c.arc(cx - 8, y + h - 24, 9.5, 0, TAU);
      c.fill();
      c.beginPath();
      c.moveTo(cx - 17, y + h - 30);
      c.lineTo(cx - 14, y + h - 41);
      c.lineTo(cx - 7, y + h - 33);
      c.closePath();
      c.fill();
      c.beginPath();
      c.moveTo(cx - 5, y + h - 32);
      c.lineTo(cx + 1, y + h - 41);
      c.lineTo(cx + 4, y + h - 30);
      c.closePath();
      c.fill();
      c.beginPath();
      c.ellipse(cx + 20, y + h - 8, 16, 5.5, 0.25, 0, TAU);
      c.fill();
    } else if (o.silhouette === 'bread') {
      c.beginPath();
      c.ellipse(cx - 11, y + h - 12, 18, 10.5, 0, 0, TAU);
      c.fill();
      c.beginPath();
      c.ellipse(cx + 14, y + h - 11, 13.5, 8.8, 0, 0, TAU);
      c.fill();
      c.beginPath();
      c.roundRect(cx - 29, y + h - 6.5, 60, 5, 2);
      c.fill();
      c.strokeStyle = 'rgba(255,228,170,0.36)';
      c.lineWidth = 1.6;
      for (let i = -1; i <= 1; i++) {
        c.beginPath();
        c.moveTo(cx - 17 + i * 8, y + h - 19);
        c.lineTo(cx - 14 + i * 8, y + h - 10);
        c.stroke();
      }
    }
    c.restore();
  }
  // переплёт
  c.fillStyle = UI.frame;
  if (o.mullions === 'wide') {
    const cols = o.cols || 3;
    for (let i = 1; i < cols; i++) c.fillRect(x + (w * i) / cols - 1.6, y, 3.2, h);
    if (o.transom) c.fillRect(x, y + h * 0.34 - 1.6, w, 3.2);
  } else {
    c.fillRect(cx - 1.6, y, 3.2, h);
    if (o.transom !== false) c.fillRect(x, y + h * 0.42 - 1.6, w, 3.2);
  }
  // блик по стеклу
  c.fillStyle = 'rgba(255,248,224,' + (lit ? (night ? '0.2' : '0.16') : '0.1') + ')';
  c.beginPath();
  c.moveTo(x + w * 0.58, y + 2);
  c.lineTo(x + w * 0.74, y + 2);
  c.lineTo(x + w * 0.44, y + h - 2);
  c.lineTo(x + w * 0.28, y + h - 2);
  c.closePath();
  c.fill();
  c.strokeStyle = 'rgba(18,10,16,0.3)';
  c.lineWidth = 1.4;
  c.strokeRect(x + 0.7, y + 0.7, w - 1.4, h - 1.4);
  // подоконник
  c.fillStyle = night ? '#3e3d5e' : '#b28d68';
  c.beginPath();
  c.roundRect(x - 8, y + h + 5, w + 16, 7.5, 2.5);
  c.fill();
  c.fillStyle = night ? 'rgba(172,182,232,0.26)' : 'rgba(255,236,206,0.56)';
  c.fillRect(x - 5.5, y + h + 6.2, w + 11, 1.8);
  c.fillStyle = 'rgba(14,8,18,0.32)';
  c.fillRect(x - 5, y + h + 12.5, w + 10, 3.6);
  // цветочный ящик
  if (o.flowerbox) {
    const fy = y + h + 13;
    c.fillStyle = night ? '#20203a' : '#5b3b29';
    c.beginPath();
    c.roundRect(x - 5, fy, w + 10, 12, 3);
    c.fill();
    c.fillStyle = night ? 'rgba(162,172,222,0.18)' : 'rgba(255,226,190,0.28)';
    c.fillRect(x - 3, fy + 1.4, w + 6, 1.8);
    const leafCols = night ? ['#1c2c3c', '#243a46', '#2c3f4a'] : ['#5c6f48', '#728256', '#4c6040'];
    for (let i = 0; i < 9; i++) {
      const lx = x + 3 + (i + 0.5) * ((w - 6) / 9) + (rnd() - 0.5) * 4;
      const ly = fy - 2 - rnd() * 8;
      c.fillStyle = leafCols[i % leafCols.length];
      c.beginPath();
      c.ellipse(lx, ly, 8 + rnd() * 4, 6 + rnd() * 3, rnd() * 1.2 - 0.6, 0, TAU);
      c.fill();
    }
    const flCols = night ? ['#b8704e', '#c99a6a', '#9c6a78', '#c79a54'] : ['#e0744f', '#f0a85e', '#f3d9a4', '#c9575c'];
    for (let i = 0; i < 11; i++) {
      const fx = x + 5 + rnd() * (w - 10);
      const fy2 = fy - 5 - rnd() * 10;
      c.fillStyle = flCols[Math.floor(rnd() * flCols.length)];
      c.beginPath();
      c.arc(fx, fy2, 2.2 + rnd() * 1.4, 0, TAU);
      c.fill();
    }
  }
  c.restore();
}

export function drawRoundWindow(ctx, cx, cy, r, opts) {
  const { night, c, UI, softEllipse } = ctx;
  const o = opts || {};
  const lit = o.lit !== false;
  c.save();
  if (lit) softEllipse(cx, cy, r * 2.3, r * 2.3, [255, 196, 122], night ? 0.32 : 0.22);
  c.fillStyle = UI.frame;
  c.beginPath();
  c.arc(cx, cy, r + 5, 0, TAU);
  c.fill();
  if (lit) {
    const g = c.createRadialGradient(cx, cy + r * 0.2, 0, cx, cy, r);
    g.addColorStop(0, UI.glassWarmA);
    g.addColorStop(0.6, UI.glassWarmB);
    g.addColorStop(1, UI.glassWarmC);
    c.fillStyle = g;
  } else {
    c.fillStyle = '#2b3558';
  }
  c.beginPath();
  c.arc(cx, cy, r, 0, TAU);
  c.fill();
  c.strokeStyle = UI.frame;
  c.lineWidth = 2.8;
  c.beginPath();
  c.moveTo(cx - r, cy);
  c.lineTo(cx + r, cy);
  c.moveTo(cx, cy - r);
  c.lineTo(cx, cy + r);
  c.stroke();
  c.strokeStyle = 'rgba(18,10,16,0.35)';
  c.lineWidth = 1.6;
  c.beginPath();
  c.arc(cx, cy, r, 0, TAU);
  c.stroke();
  c.fillStyle = 'rgba(255,236,200,0.55)';
  c.beginPath();
  c.moveTo(cx - 0.7 * r, cy - 0.7 * r);
  c.arc(cx, cy, r + 4.6, Math.PI * 1.08, Math.PI * 1.6);
  c.closePath();
  c.fill();
  c.restore();
}

export function drawDoor(ctx, x, yTop, w, yBase, opts) {
  const { night, c, UI, softEllipse } = ctx;
  const o = opts || {};
  const cx = x + w / 2;
  c.save();
  // наличник
  c.fillStyle = night ? '#24233e' : '#6a4a36';
  c.beginPath();
  c.moveTo(x - 6, yBase);
  c.lineTo(x - 6, yTop + w / 2);
  c.arc(cx, yTop + w / 2, w / 2 + 6, Math.PI, 0);
  c.lineTo(x + w + 6, yBase);
  c.closePath();
  c.fill();
  c.fillStyle = night ? '#191830' : '#432a20';
  c.beginPath();
  c.moveTo(x - 2.6, yBase);
  c.lineTo(x - 2.6, yTop + w / 2);
  c.arc(cx, yTop + w / 2, w / 2 + 2.6, Math.PI, 0);
  c.lineTo(x + w + 2.6, yBase);
  c.closePath();
  c.fill();
  // полотно двери
  const g = c.createLinearGradient(0, yTop, 0, yBase);
  g.addColorStop(0, night ? '#5b3a40' : '#9a5f3c');
  g.addColorStop(1, night ? '#2c2034' : '#5c3524');
  c.fillStyle = g;
  c.beginPath();
  c.moveTo(x, yBase);
  c.lineTo(x, yTop + w / 2);
  c.arc(cx, yTop + w / 2, w / 2, Math.PI, 0);
  c.lineTo(x + w, yBase);
  c.closePath();
  c.fill();
  c.strokeStyle = 'rgba(18,10,16,0.46)';
  c.lineWidth = 1.6;
  c.stroke();
  // доски
  c.strokeStyle = 'rgba(24,13,20,0.34)';
  c.lineWidth = 1.6;
  for (let i = 1; i < 3; i++) {
    const xx = x + (w * i) / 3;
    c.beginPath();
    c.moveTo(xx, yTop + w * 0.32 + 6);
    c.lineTo(xx, yBase - 2);
    c.stroke();
  }
  // филёнка
  c.strokeStyle = 'rgba(255,226,190,' + (night ? '0.12' : '0.19') + ')';
  c.lineWidth = 1.6;
  c.beginPath();
  c.roundRect(x + 6, yTop + w * 0.48 + 6, w - 12, Math.max(8, yBase - yTop - w * 0.52 - 12), 3);
  c.stroke();
  // окошко вверху
  if (o.glass !== false) {
    const gr = Math.max(6.5, w * 0.2);
    const gy = yTop + w * 0.44;
    const lit = o.litGlass !== false;
    if (lit) softEllipse(cx, gy, gr * 2.5, gr * 2.5, [255, 192, 118], night ? 0.32 : 0.2);
    c.fillStyle = UI.frame;
    c.beginPath();
    c.arc(cx, gy, gr + 3.2, 0, TAU);
    c.fill();
    if (lit) {
      const gg = c.createRadialGradient(cx, gy + 2, 0, cx, gy, gr);
      gg.addColorStop(0, UI.glassWarmA);
      gg.addColorStop(0.65, UI.glassWarmB);
      gg.addColorStop(1, UI.glassWarmC);
      c.fillStyle = gg;
    } else {
      c.fillStyle = '#17223e';
    }
    c.beginPath();
    c.arc(cx, gy, gr, 0, TAU);
    c.fill();
    c.strokeStyle = UI.frame;
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(cx - gr, gy);
    c.lineTo(cx + gr, gy);
    c.moveTo(cx, gy - gr);
    c.lineTo(cx, gy + gr);
    c.stroke();
  }
  // ручка
  c.fillStyle = night ? '#e2b46a' : '#ecc57c';
  c.beginPath();
  c.arc(x + w - 8.5, yTop + (yBase - yTop) * 0.58, 2.6, 0, TAU);
  c.fill();
  c.fillStyle = 'rgba(40,24,12,0.5)';
  c.beginPath();
  c.arc(x + w - 8.5, yTop + (yBase - yTop) * 0.58 + 2.4, 2.4, 0, TAU);
  c.fill();
  // венок
  if (o.wreath) {
    const wy = yTop + (yBase - yTop) * 0.6;
    c.strokeStyle = night ? '#2f4636' : '#4f6a3c';
    c.lineWidth = 6.2;
    c.beginPath();
    c.arc(cx, wy, 10.5, 0, TAU);
    c.stroke();
    c.strokeStyle = night ? '#3f5c44' : '#708c4e';
    c.lineWidth = 2.4;
    c.beginPath();
    c.arc(cx, wy, 10.5, Math.PI * 1.08, Math.PI * 1.82);
    c.stroke();
    const berries = [[cx - 9, wy - 5], [cx + 8, wy - 7], [cx + 11, wy + 6], [cx - 4, wy + 11]];
    for (let i = 0; i < berries.length; i++) {
      const b = berries[i];
      c.fillStyle = night ? '#c27a4e' : '#d9534a';
      c.beginPath();
      c.arc(b[0], b[1], 2.4, 0, TAU);
      c.fill();
      c.fillStyle = 'rgba(255,236,200,0.6)';
      c.beginPath();
      c.arc(b[0] - 0.7, b[1] - 0.8, 0.9, 0, TAU);
      c.fill();
    }
  }
  // приступка
  c.fillStyle = night ? '#34365a' : '#a08a72';
  c.beginPath();
  c.roundRect(x - 10, yBase - 1, w + 20, 9, 3);
  c.fill();
  c.fillStyle = night ? 'rgba(172,182,232,0.24)' : 'rgba(255,236,206,0.5)';
  c.fillRect(x - 7, yBase + 0.3, w + 14, 1.8);
  c.fillStyle = 'rgba(10,7,16,0.36)';
  c.fillRect(x - 7, yBase + 8, w + 14, 4.5);
  c.restore();
}

export function drawAwning(ctx, x, yTop, yBot, w, opts) {
  const { night, c } = ctx;
  const o = opts || {};
  const stripes = o.stripes || 10;
  const sw = w / stripes;
  const drop = o.drop === undefined ? 9 : o.drop;
  const colA = night ? '#7c4140' : '#b8543c';
  const colB = night ? '#c8a274' : '#f1e2c4';
  const colAs = night ? '#572f3a' : '#8f3d2c';
  const colBs = night ? '#9e7a56' : '#d8c19a';
  // тень под навесом
  const gs = c.createLinearGradient(0, yBot - 2, 0, yBot + 28);
  gs.addColorStop(0, 'rgba(14,8,18,0.5)');
  gs.addColorStop(1, 'rgba(14,8,18,0)');
  c.fillStyle = gs;
  c.fillRect(x + 3, yBot - 2, w - 6, 30);
  for (let i = 0; i < stripes; i++) {
    const x0 = x + i * sw;
    const col = i % 2 === 0 ? colA : colB;
    const colS = i % 2 === 0 ? colAs : colBs;
    c.beginPath();
    c.moveTo(x0, yTop);
    c.lineTo(x0 + sw, yTop);
    c.lineTo(x0 + sw, yBot);
    c.quadraticCurveTo(x0 + sw * 0.5, yBot + drop * 1.8, x0, yBot);
    c.closePath();
    const g = c.createLinearGradient(0, yTop, 0, yBot + drop);
    g.addColorStop(0, colS);
    g.addColorStop(0.55, col);
    g.addColorStop(1, colS);
    c.fillStyle = g;
    c.fill();
    c.strokeStyle = 'rgba(20,11,16,0.35)';
    c.lineWidth = 1.1;
    c.stroke();
    c.fillStyle = 'rgba(255,240,214,' + (night ? '0.15' : '0.28') + ')';
    c.fillRect(x0 + 2, yTop + 2, sw - 4, 2.2);
  }
  // вал
  c.fillStyle = night ? '#2a2136' : '#4a2c22';
  c.beginPath();
  c.roundRect(x - 5, yTop - 5, w + 10, 8, 3.5);
  c.fill();
  c.fillStyle = 'rgba(255,236,205,' + (night ? '0.14' : '0.3') + ')';
  c.fillRect(x - 1, yTop - 4, w + 2, 1.8);
}

// ==========================================================================
//  5. ДОМА
// ==========================================================================
export function drawHouses(ctx) {
  const { night, c, softEllipse } = ctx;
  // ----- H1: левый, тёплый охристый, частично за деревом -----
  drawChimney(ctx, 58, 540, 640, 21);
  drawWall(ctx, -58, 188, 698, 846, night ? ['#3c324c', '#302840', '#1f1b32'] : ['#dfb184', '#cf9d72', '#a87552'], 101);
  drawGableRoof(ctx, -58, 130, 694, 40, 566, 'deep', 201);
  drawWindow(ctx, 2, 724, 42, 54, { lit: true, silhouette: 'plant', flowerbox: true, shutters: night ? '#28334a' : '#6a7b60' });
  drawWindow(ctx, 74, 728, 38, 50, { lit: false });
  drawWindow(ctx, 6, 792, 46, 38, { lit: true, transom: false });

  // ----- H2: пыльно-розовый фахверк -----
  drawChimney(ctx, 234, 534, 626, 20);
  drawWall(ctx, 120, 156, 682, 846, night ? ['#473048', '#3a283e', '#231e35'] : ['#d7a184', '#c48d76', '#986252'], 102);
  drawGableRoof(ctx, 120, 276, 680, 192, 558, 'warm', 202);
  // фахверк
  (function timber() {
    const col = night ? '#1b1930' : '#4a3028';
    const hi = night ? 'rgba(150,160,214,0.2)' : 'rgba(255,224,182,0.26)';
    c.save();
    c.fillStyle = col;
    // стойки
    c.fillRect(120, 684, 9, 162);
    c.fillRect(267, 684, 9, 162);
    // балка межэтажная
    c.fillRect(120, 764, 156, 9);
    // раскосы
    function brace(x0, y0, x1, y1) {
      const dx = x1 - x0, dy = y1 - y0;
      const len = Math.hypot(dx, dy);
      const nx = -dy / len * 3.4, ny = dx / len * 3.4;
      c.beginPath();
      c.moveTo(x0 + nx, y0 + ny);
      c.lineTo(x1 + nx, y1 + ny);
      c.lineTo(x1 - nx, y1 - ny);
      c.lineTo(x0 - nx, y0 - ny);
      c.closePath();
      c.fill();
    }
    brace(131, 690, 154, 764);
    brace(265, 690, 242, 764);
    brace(131, 846, 154, 774);
    brace(265, 846, 242, 774);
    c.fillStyle = hi;
    c.fillRect(123, 686, 2.2, 158);
    c.fillRect(270, 686, 2.2, 158);
    c.restore();
  })();
  drawWindow(ctx, 138, 704, 42, 52, { lit: true, shutters: night ? '#2a3646' : '#6a7b60', flowerbox: true });
  drawWindow(ctx, 208, 708, 40, 48, { lit: false });
  drawWindow(ctx, 140, 782, 50, 44, { lit: true, silhouette: 'plant' });
  drawDoor(ctx, 212, 782, 46, 846, { wreath: true, litGlass: true });

  // ----- H3: центральный «пряничный» дом с пекарней -----
  drawChimney(ctx, 424, 520, 630, 20);
  drawWall(ctx, 268, 204, 700, 846, night ? ['#46344e', '#392b42', '#231e37'] : ['#eccd9c', '#ddb886', '#b1855d'], 103);
  drawGableRoof(ctx, 268, 472, 700, 370, 548, 'warm', 203);
  drawRoundWindow(ctx, 370, 648, 14, { lit: true });
  drawWindow(ctx, 292, 706, 42, 48, { lit: true, shutters: night ? '#2d3a4c' : '#72835f', transom: true });
  drawWindow(ctx, 406, 706, 42, 48, { lit: true, silhouette: 'plant', shutters: night ? '#2d3a4c' : '#72835f', transom: true });
  // медальон-вывеска между окнами
  (function plaque() {
    c.save();
    c.translate(370, 734);
    softEllipse(0, 2, 26, 26, [255, 200, 128], night ? 0.32 : 0.18);
    c.fillStyle = night ? '#22343c' : '#34544b';
    c.beginPath();
    c.arc(0, 0, 17, 0, TAU);
    c.fill();
    c.strokeStyle = night ? '#b89a6a' : '#edd6a6';
    c.lineWidth = 2.4;
    c.stroke();
    c.strokeStyle = 'rgba(237,214,166,0.5)';
    c.lineWidth = 1.1;
    c.beginPath();
    c.arc(0, 0, 13, 0, TAU);
    c.stroke();
    // колосок
    c.strokeStyle = night ? '#e6c88e' : '#f6e4be';
    c.fillStyle = night ? '#e6c88e' : '#f6e4be';
    c.lineWidth = 2.0;
    c.beginPath();
    c.moveTo(0, 9);
    c.quadraticCurveTo(-2, 1, 0, -8);
    c.stroke();
    for (let i = 0; i < 3; i++) {
      const yy = 1 - i * 4.4;
      c.beginPath();
      c.ellipse(-3.7, yy, 2.6, 1.7, -0.6, 0, TAU);
      c.fill();
      c.beginPath();
      c.ellipse(3.7, yy, 2.6, 1.7, 0.6, 0, TAU);
      c.fill();
    }
    c.beginPath();
    c.ellipse(0, -11, 1.9, 3.2, 0, 0, TAU);
    c.fill();
    c.restore();
  })();
  // витрина и дверь пекарни
  drawWindow(ctx, 290, 794, 92, 44, { lit: true, silhouette: 'bread', mullions: 'wide', cols: 3, transom: true });
  drawDoor(ctx, 398, 786, 46, 846, { wreath: true, litGlass: true });
  drawAwning(ctx, 282, 768, 786, 176, { stripes: 10, drop: 8 });

  // ----- H4: шалфейно-кремовый дом -----
  drawChimney(ctx, 486, 546, 640, 19);
  drawWall(ctx, 458, 150, 688, 846, night ? ['#34404a', '#2c3744', '#1d2638'] : ['#c2c19a', '#a9a985', '#7e8166'], 104);
  drawGableRoof(ctx, 458, 608, 688, 536, 570, 'warm', 204);
  drawWindow(ctx, 476, 718, 42, 52, { lit: true, shutters: night ? '#2b3c44' : '#5d7a76', flowerbox: true });
  drawWindow(ctx, 540, 722, 38, 48, { lit: false, shutters: night ? '#2b3c44' : '#5d7a76' });
  drawDoor(ctx, 474, 786, 46, 846, { wreath: true, litGlass: true });
  drawWindow(ctx, 538, 794, 42, 40, { lit: true, silhouette: 'plant', transom: true });

  // ----- H5: терракотовый дом справа (частично за фонарём) -----
  drawChimney(ctx, 756, 540, 644, 20);
  drawWall(ctx, 596, 210, 700, 846, night ? ['#4a2f3e', '#3b2838', '#241d32'] : ['#c9806a', '#b56e5a', '#8c4e44'], 105);
  drawGableRoof(ctx, 596, 806, 698, 705, 566, 'deep', 205);
  drawWindow(ctx, 620, 720, 44, 56, { lit: true, silhouette: 'cat', shutters: night ? '#22333c' : '#4f6a62', flowerbox: true });
  drawWindow(ctx, 696, 726, 42, 50, { lit: false });
  drawDoor(ctx, 624, 786, 48, 846, { wreath: true, litGlass: true });
  drawWindow(ctx, 700, 794, 54, 42, { lit: true, transom: true });
}

// ==========================================================================
//  6. ДЫМ ИЗ ТРУБ
// ==========================================================================
export function drawSmoke(ctx, x, y, size, dir) {
  const { night, softEllipse } = ctx;
  const col = night ? [128, 140, 190] : [230, 198, 188];
  for (let i = 0; i < 8; i++) {
    const t = i / 7;
    const px = x + (dir || 1) * (t * t * 30 + Math.sin(t * 5.2 + x * 0.07) * 13 * t);
    const py = y - t * 96 * (size || 1);
    const rr = (6 + t * 19) * (size || 1);
    softEllipse(px, py, rr * 1.3, rr * 0.88, col, (0.3 - t * 0.235) * (night ? 0.95 : 1), 0.15);
  }
}

// ==========================================================================
//  7. СВЕТ НА МОСТОВОЙ
// ==========================================================================
export function drawGroundLights(ctx) {
  const { W, night, c } = ctx;
  // контактная тень у основания домов
  const cs = c.createLinearGradient(0, 842, 0, 872);
  cs.addColorStop(0, 'rgba(10,7,18,0.62)');
  cs.addColorStop(0.5, 'rgba(10,7,18,0.3)');
  cs.addColorStop(1, 'rgba(10,7,18,0)');
  c.fillStyle = cs;
  c.fillRect(0, 842, W, 32);

  // тёплые пятна на мостовой
  const pools = [
    [340, 900, 108, 24, 0.38],
    [170, 894, 62, 16, 0.3],
    [28, 898, 46, 13, 0.24],
    [418, 898, 48, 13, 0.22],
    [560, 896, 56, 15, 0.28],
    [730, 900, 64, 16, 0.32],
    [650, 900, 46, 13, 0.26],
    [660, 936, 210, 48, 0.5]
  ];
  for (let i = 0; i < pools.length; i++) {
    const p = pools[i];
    const a = p[4] * (night ? 1.15 : 0.86);
    c.save();
    c.translate(p[0], p[1]);
    c.scale(1, p[3] / p[2]);
    const g = c.createRadialGradient(0, 0, 0, 0, 0, p[2]);
    g.addColorStop(0, 'rgba(255,206,134,' + (a * 0.92).toFixed(3) + ')');
    g.addColorStop(0.5, 'rgba(255,184,110,' + (a * 0.46).toFixed(3) + ')');
    g.addColorStop(1, 'rgba(255,170,96,0)');
    c.fillStyle = g;
    c.beginPath();
    c.arc(0, 0, p[2], 0, TAU);
    c.fill();
    c.restore();
  }
  // блики-отражения на камнях
  const wr = mulberry32(0x11A7);
  const zones = [[660, 924, 215, 58], [340, 898, 104, 24], [170, 892, 60, 14], [560, 894, 56, 14], [730, 896, 62, 14], [650, 896, 44, 12]];
  for (let z = 0; z < zones.length; z++) {
    const s = zones[z];
    for (let i = 0; i < 14; i++) {
      const dx = (wr() - 0.5) * 2 * s[2];
      const dy = (wr() - 0.5) * 2 * s[3];
      const len = lerp(8, 30, wr()) * (1 - (Math.abs(dx) / s[2]) * 0.55);
      if (len < 3) continue;
      c.strokeStyle = 'rgba(255,218,158,' + lerp(0.1, 0.42, wr()).toFixed(3) + ')';
      c.lineWidth = lerp(1.3, 3.2, wr());
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(s[0] + dx - len / 2, s[1] + dy);
      c.lineTo(s[0] + dx + len / 2, s[1] + dy);
      c.stroke();
    }
  }
}
