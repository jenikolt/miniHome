/**
 * props/kitchen/textures-surface.js — процедурные canvas-текстуры поверхностей:
 * терракота, керамика, яйцо, тесто, медь, ткань радио, стёжка, подушка,
 * кошачий мех/шкуры и мучные декали. Часть разбиения props-kitchen.js.
 */

import { TAU, mulberry32, texture, hexToRgba } from './core.js';

/* ---------- 3.4. Терракота, глазурь, яйца, тесто ---------- */

export function drawTerracotta(ctx, w, h, mode) {
  const isBump = mode === 'bump';
  const rng = mulberry32(131);
  if (isBump) {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, w, h);
  } else {
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#c1704f');
    g.addColorStop(0.5, '#b96543');
    g.addColorStop(1, '#a5543a');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }
  for (let i = 0; i < 2200; i++) {
    const x = rng() * w;
    const y = rng() * h;
    const r = 0.5 + rng() * 2.2;
    ctx.fillStyle = isBump
      ? (rng() < 0.5 ? 'rgba(255,255,255,0.20)' : 'rgba(0,0,0,0.22)')
      : (rng() < 0.45 ? 'rgba(255,225,200,0.16)' : rng() < 0.5 ? 'rgba(90,45,25,0.18)' : 'rgba(240,200,160,0.10)');
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fill();
  }
  if (!isBump) {
    for (let i = 0; i < 26; i++) {
      const x = rng() * w;
      const y = rng() * h;
      const r = 14 + rng() * 46;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, rng() < 0.5 ? 'rgba(240,190,140,0.12)' : 'rgba(90,45,25,0.12)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
    // тонкие горизонтальные полосы гончарного круга
    for (let i = 0; i < 16; i++) {
      const y = i * (h / 16) + rng() * 4;
      ctx.strokeStyle = 'rgba(255,225,200,0.06)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
  }
}

export function terracottaTex(mode) {
  return texture('terracotta-' + mode, 256, 256, (ctx, w, h) => drawTerracotta(ctx, w, h, mode), {
    srgb: mode !== 'bump',
    repeat: true,
  });
}

export function drawCeramicSpeckle(ctx, w, h, mode, base, speck) {
  const isBump = mode === 'bump';
  const rng = mulberry32(149);
  ctx.fillStyle = isBump ? '#808080' : base;
  ctx.fillRect(0, 0, w, h);
  if (!isBump) {
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, 'rgba(255,250,235,0.25)');
    g.addColorStop(0.5, 'rgba(255,250,235,0)');
    g.addColorStop(1, 'rgba(80,55,30,0.12)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }
  for (let i = 0; i < 1200; i++) {
    const x = rng() * w;
    const y = rng() * h;
    const r = 0.4 + rng() * (rng() < 0.08 ? 2.6 : 1.1);
    ctx.fillStyle = isBump
      ? (rng() < 0.5 ? 'rgba(255,255,255,0.28)' : 'rgba(0,0,0,0.28)')
      : (rng() < 0.55 ? hexToRgba(speck, 0.22 + rng() * 0.2) : 'rgba(255,250,238,0.25)');
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fill();
  }
}

export function ceramicSpeckleTex(mode, base, speck, key) {
  return texture('ceramic-' + key + '-' + mode, 256, 256, (ctx, w, h) => drawCeramicSpeckle(ctx, w, h, mode, base, speck), {
    srgb: mode !== 'bump',
    repeat: true,
  });
}

export function drawEgg(ctx, w, h, mode) {
  const isBump = mode === 'bump';
  const rng = mulberry32(163);
  ctx.fillStyle = isBump ? '#808080' : '#f0dfc4';
  ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 900; i++) {
    const x = rng() * w;
    const y = rng() * h;
    ctx.fillStyle = isBump
      ? (rng() < 0.5 ? 'rgba(255,255,255,0.22)' : 'rgba(0,0,0,0.22)')
      : (rng() < 0.5 ? 'rgba(190,145,95,0.20)' : 'rgba(255,250,240,0.28)');
    ctx.beginPath();
    ctx.arc(x, y, 0.4 + rng() * 1.3, 0, TAU);
    ctx.fill();
  }
  if (!isBump) {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, 'rgba(255,248,235,0.25)');
    g.addColorStop(1, 'rgba(185,140,95,0.16)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }
}

export function eggTex(mode) {
  return texture('egg-' + mode, 256, 256, (ctx, w, h) => drawEgg(ctx, w, h, mode), {
    srgb: mode !== 'bump',
    repeat: true,
  });
}

export function drawDough(ctx, w, h, mode) {
  const isBump = mode === 'bump';
  const rng = mulberry32(181);
  ctx.fillStyle = isBump ? '#808080' : '#ecdcbe';
  ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 60; i++) {
    const x = rng() * w;
    const y = rng() * h;
    const r = 8 + rng() * 34;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, isBump ? 'rgba(255,255,255,0.16)' : (rng() < 0.5 ? 'rgba(255,250,240,0.30)' : 'rgba(195,165,120,0.14)'));
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  for (let i = 0; i < 900; i++) {
    const x = rng() * w;
    const y = rng() * h;
    ctx.fillStyle = isBump
      ? (rng() < 0.5 ? 'rgba(255,255,255,0.25)' : 'rgba(0,0,0,0.25)')
      : (rng() < 0.6 ? 'rgba(255,252,244,0.45)' : 'rgba(190,160,120,0.20)');
    ctx.beginPath();
    ctx.arc(x, y, 0.4 + rng() * 1.6, 0, TAU);
    ctx.fill();
  }
}

export function doughTex(mode) {
  return texture('dough-' + mode, 256, 256, (ctx, w, h) => drawDough(ctx, w, h, mode), {
    srgb: mode !== 'bump',
    repeat: true,
  });
}

/* ---------- 3.5. Медь (кованая фактура) ---------- */

export function drawCopper(ctx, w, h, mode) {
  const isBump = mode === 'bump';
  const rng = mulberry32(211);
  if (isBump) {
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#8c8c8c');
    g.addColorStop(0.5, '#7a7a7a');
    g.addColorStop(1, '#6a6a6a');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  } else {
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#c27a52');
    g.addColorStop(0.45, '#b86a45');
    g.addColorStop(0.75, '#a85e3e');
    g.addColorStop(1, '#bd724a');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }
  // кованые вмятины
  const dimples = [];
  for (let i = 0; i < 110; i++) dimples.push({ x: rng() * w, y: rng() * h, r: 14 + rng() * 26 });
  for (const d of dimples) {
    for (const dx of [-w, 0, w]) {
      for (const dy of [-h, 0, h]) {
        const x = d.x + dx;
        const y = d.y + dy;
        if (x < -d.r || x > w + d.r || y < -d.r || y > h + d.r) continue;
        const g = ctx.createRadialGradient(x - d.r * 0.3, y - d.r * 0.3, d.r * 0.1, x, y, d.r);
        if (isBump) {
          g.addColorStop(0, 'rgba(255,255,255,0.55)');
          g.addColorStop(0.55, 'rgba(128,128,128,0.0)');
          g.addColorStop(1, 'rgba(0,0,0,0.42)');
        } else {
          g.addColorStop(0, 'rgba(255,205,165,0.22)');
          g.addColorStop(0.55, 'rgba(184,106,69,0.0)');
          g.addColorStop(1, 'rgba(70,32,16,0.26)');
        }
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y, d.r, 0, TAU);
        ctx.fill();
      }
    }
  }
  if (!isBump) {
    // патина и царапинки
    for (let i = 0; i < 30; i++) {
      const x = rng() * w;
      const y = rng() * h;
      const r = 10 + rng() * 30;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, rng() < 0.5 ? 'rgba(90,120,100,0.10)' : 'rgba(255,215,170,0.14)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
    for (let i = 0; i < 130; i++) {
      ctx.strokeStyle = rng() < 0.5 ? 'rgba(255,220,185,0.10)' : 'rgba(80,35,18,0.12)';
      ctx.lineWidth = 0.6 + rng();
      const x = rng() * w;
      const y = rng() * h;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + (rng() - 0.5) * 34, y + (rng() - 0.5) * 14);
      ctx.stroke();
    }
  }
}

export function copperTex(mode) {
  return texture('copper-' + mode, 512, 512, (ctx, w, h) => drawCopper(ctx, w, h, mode), {
    srgb: mode !== 'bump',
    repeat: true,
  });
}

/* ---------- 3.6. Ткань радиоприёмника, стёганая ткань, подушка, мех ---------- */

export function drawRadioCloth(ctx, w, h, mode) {
  const isBump = mode === 'bump';
  const rng = mulberry32(233);
  ctx.fillStyle = isBump ? '#5a5a5a' : '#c9a467';
  ctx.fillRect(0, 0, w, h);
  // диагональное плетение «ёлочка»
  for (let i = -h; i < w + h; i += 12) {
    ctx.strokeStyle = isBump ? '#d0d0d0' : 'rgba(245,220,170,0.42)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + h, h);
    ctx.stroke();
    ctx.strokeStyle = isBump ? '#202020' : 'rgba(95,62,28,0.42)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(i + 6, 0);
    ctx.lineTo(i + 6 + h, h);
    ctx.stroke();
  }
  for (let i = h; i > -w; i -= 12) {
    ctx.strokeStyle = isBump ? 'rgba(200,200,200,0.55)' : 'rgba(240,210,160,0.30)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i - h, h);
    ctx.stroke();
  }
  for (let i = 0; i < 900; i++) {
    ctx.fillStyle = isBump
      ? (rng() < 0.5 ? 'rgba(255,255,255,0.20)' : 'rgba(0,0,0,0.22)')
      : (rng() < 0.5 ? 'rgba(255,235,190,0.18)' : 'rgba(90,55,25,0.18)');
    ctx.fillRect(rng() * w, rng() * h, 2, 2);
  }
}

export function radioClothTex(mode) {
  return texture('radiocloth-' + mode, 256, 256, (ctx, w, h) => drawRadioCloth(ctx, w, h, mode), {
    srgb: mode !== 'bump',
    repeat: true,
  });
}

export function drawQuilt(ctx, w, h, mode) {
  const isBump = mode === 'bump';
  const rng = mulberry32(251);
  ctx.fillStyle = isBump ? '#787878' : '#b25f42';
  ctx.fillRect(0, 0, w, h);
  if (!isBump) {
    for (let i = 0; i < 40; i++) {
      const x = rng() * w;
      const y = rng() * h;
      const r = 20 + rng() * 60;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, rng() < 0.5 ? 'rgba(245,190,150,0.10)' : 'rgba(90,40,25,0.12)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
    // мелкая тканевая фактура
    for (let i = 0; i < 1400; i++) {
      ctx.fillStyle = rng() < 0.5 ? 'rgba(255,225,200,0.08)' : 'rgba(70,30,18,0.10)';
      ctx.fillRect(rng() * w, rng() * h, 2, 1);
    }
  }
  // ромбовидная стёжка
  const spacing = 128;
  const drawDiag = (dir) => {
    for (let k = -w; k < w + h; k += spacing) {
      for (const off of [-1, 0, 1]) {
        const base = k + off * w;
        const x1 = dir > 0 ? base : base + w;
        const x2 = dir > 0 ? base + h : base - h;
        // основная строчка
        ctx.strokeStyle = isBump ? '#262626' : 'rgba(70,30,18,0.55)';
        ctx.lineWidth = isBump ? 6 : 4;
        ctx.beginPath();
        ctx.moveTo(x1, 0);
        ctx.lineTo(x2, h);
        ctx.stroke();
        // светлый валик рядом
        ctx.strokeStyle = isBump ? '#d8d8d8' : 'rgba(255,220,185,0.30)';
        ctx.lineWidth = isBump ? 4 : 3;
        ctx.beginPath();
        ctx.moveTo(x1 + 5, 0);
        ctx.lineTo(x2 + 5, h);
        ctx.stroke();
        // стежки
        ctx.strokeStyle = isBump ? '#1a1a1a' : 'rgba(245,230,200,0.62)';
        ctx.lineWidth = isBump ? 3 : 2;
        ctx.setLineDash([8, 9]);
        ctx.beginPath();
        ctx.moveTo(x1 + 2, 0);
        ctx.lineTo(x2 + 2, h);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }
  };
  drawDiag(1);
  drawDiag(-1);
  // узелки-стежки в пересечениях
  for (let ix = 0; ix < 4; ix++) {
    for (let iy = 0; iy < 4; iy++) {
      const x = ix * spacing + ((iy % 2) ? spacing / 2 : 0);
      const y = iy * spacing + spacing / 2;
      ctx.fillStyle = isBump ? '#eaeaea' : 'rgba(255,236,205,0.72)';
      ctx.beginPath();
      ctx.arc(x, y, 5, 0, TAU);
      ctx.fill();
    }
  }
}

export function quiltTex(mode) {
  return texture('quilt-' + mode, 512, 512, (ctx, w, h) => drawQuilt(ctx, w, h, mode), {
    srgb: mode !== 'bump',
    repeat: true,
  });
}

export function drawCushion(ctx, w, h, mode) {
  const isBump = mode === 'bump';
  const rng = mulberry32(271);
  ctx.fillStyle = isBump ? '#808080' : '#d6a39b';
  ctx.fillRect(0, 0, w, h);
  // вельветовые рубчики
  for (let i = 0; i < w; i += 6) {
    ctx.fillStyle = isBump ? 'rgba(255,255,255,0.22)' : 'rgba(255,225,215,0.16)';
    ctx.fillRect(i, 0, 2, h);
    ctx.fillStyle = isBump ? 'rgba(0,0,0,0.22)' : 'rgba(120,60,55,0.14)';
    ctx.fillRect(i + 2, 0, 2, h);
  }
  for (let i = 0; i < 1200; i++) {
    ctx.fillStyle = isBump
      ? (rng() < 0.5 ? 'rgba(255,255,255,0.2)' : 'rgba(0,0,0,0.2)')
      : (rng() < 0.5 ? 'rgba(255,235,225,0.14)' : 'rgba(110,55,55,0.14)');
    ctx.fillRect(rng() * w, rng() * h, 1 + rng() * 2, 1 + rng() * 2);
  }
  if (!isBump) {
    for (let i = 0; i < 16; i++) {
      const x = rng() * w;
      const y = rng() * h;
      const r = 20 + rng() * 50;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, rng() < 0.5 ? 'rgba(255,220,205,0.14)' : 'rgba(120,60,60,0.12)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
  }
}

export function cushionTex(mode) {
  return texture('cushion-' + mode, 256, 256, (ctx, w, h) => drawCushion(ctx, w, h, mode), {
    srgb: mode !== 'bump',
    repeat: true,
  });
}

export function furBumpTex() {
  return texture('cat-fur-bump', 256, 256, (ctx, w, h) => {
    const rng = mulberry32(283);
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 5200; i++) {
      const x = rng() * w;
      const y = rng() * h;
      const len = 4 + rng() * 12;
      const ang = rng() * TAU;
      ctx.strokeStyle = rng() < 0.5 ? 'rgba(255,255,255,0.30)' : 'rgba(0,0,0,0.28)';
      ctx.lineWidth = 0.7 + rng() * 1.1;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
      ctx.stroke();
    }
  }, { srgb: false, repeat: true });
}

/* ---------- 3.7. Кошачьи шкуры (тело, голова, хвост) ---------- */

// Полоса табби: от широкого основания к острому кончику, с мягким краем.
function tabbyMark(ctx, x, y, bx, by, tx, ty, width, opacity) {
  const angle = Math.atan2(by - y, bx - x);
  const nx = -Math.sin(angle) * width, ny = Math.cos(angle) * width;
  ctx.save();
  ctx.fillStyle = '#91441f';
  for (let i = 1; i <= 4; i++) {
    const k = 0.40 + i * 0.20;
    const dx = nx * k, dy = ny * k;
    ctx.globalAlpha = opacity * (0.48 - 0.095 * i);
    ctx.beginPath();
    ctx.moveTo(x - dx, y - dy);
    ctx.quadraticCurveTo(bx - dx, by - dy, tx, ty);
    ctx.quadraticCurveTo(bx + dx, by + dy, x + dx, y + dy);
    ctx.quadraticCurveTo(x - dy, y + dx, x - dx, y - dy);
    ctx.fill();
  }
  ctx.restore();
}

// Прядки повторяют направление роста шерсти, в том числе у границ полос.
function catFur(ctx, w, h, rng, count, direction) {
  for (let i = 0; i < count; i++) {
    const x = rng() * w, y = rng() * h;
    const angle = direction(x / w, y / h) + (rng() - 0.5) * 0.65;
    const len = 4 + rng() * 12;
    const dx = Math.cos(angle) * len, dy = Math.sin(angle) * len;
    ctx.fillStyle = rng() < 0.54 ? 'rgba(255,230,182,0.27)' : 'rgba(119,56,23,0.18)';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + dx, y + dy);
    ctx.lineTo(x - dy * 0.18, y + dx * 0.18);
    ctx.fill();
  }
}

export function drawCatBody(ctx, w, h) {
  // UV: u = вдоль тела (x), v = вокруг оси X (верх/перед/низ/зад).
  const rng = mulberry32(307);
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#f2e2c8');     // низ (живот)
  g.addColorStop(0.16, '#f0dcc0');
  g.addColorStop(0.28, '#dc9354');
  g.addColorStop(0.5, '#dc9354');   // спина
  g.addColorStop(0.74, '#e5a466');
  g.addColorStop(0.86, '#f1dfc5');
  g.addColorStop(1, '#f2e2c8');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  // мягкие мраморные разводы
  for (let i = 0; i < 90; i++) {
    const x = rng() * w;
    const y = h * (0.24 + rng() * 0.54);
    const r = 12 + rng() * 42;
    const rg = ctx.createRadialGradient(x, y, 0, x, y, r);
    rg.addColorStop(0, rng() < 0.5 ? 'rgba(255,205,150,0.16)' : 'rgba(165,85,35,0.14)');
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rg;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // На крупе дуги огибают бедро, у лопаток становятся короче.
  // Основание по спине, длина, смещение кончика и изгиб (доли UV).
  const stripes = [
    [0.11, 0.22, 0.025, -0.055], [0.19, 0.31, 0.080, -0.080],
    [0.28, 0.28, 0.100, -0.041], [0.36, 0.21, 0.063, -0.002],
    [0.44, 0.29, 0.064, 0.007], [0.52, 0.24, 0.011, 0.041],
    [0.59, 0.27, 0.002, 0.052], [0.66, 0.22, 0.032, 0.046],
    [0.74, 0.18, 0.049, 0.026],
  ];
  for (const [u, len, shift, bend] of stripes) {
    const width = w * (0.014 + rng() * 0.010);
    for (const side of [-1, 1]) {
      const span = (len + 0.035 * (rng() - 0.5)) * side;
      tabbyMark(ctx, u * w, 0.5 * h, (u + bend) * w, (0.5 + span * 0.55) * h,
        (u + shift) * w, (0.5 + span) * h, width, 0.93);
    }
  }
  tabbyMark(ctx, 0.15 * w, 0.36 * h, 0.14 * w, 0.28 * h, 0.17 * w, 0.22 * h, 6, 0.78);
  tabbyMark(ctx, 0.37 * w, 0.39 * h, 0.32 * w, 0.32 * h, 0.34 * w, 0.28 * h, 5, 0.75);
  tabbyMark(ctx, 0.55 * w, 0.37 * h, 0.55 * w, 0.29 * h, 0.56 * w, 0.21 * h, 5, 0.80);
  // тёмная полоса вдоль позвоночника
  const spine = ctx.createLinearGradient(0, h * 0.44, 0, h * 0.56);
  spine.addColorStop(0, 'rgba(150,72,28,0)');
  spine.addColorStop(0.5, 'rgba(150,72,28,0.35)');
  spine.addColorStop(1, 'rgba(150,72,28,0)');
  ctx.fillStyle = spine;
  ctx.fillRect(0, h * 0.44, w, h * 0.12);
  catFur(ctx, w, h, rng, 4200, (u, v) => Math.PI + (0.5 - v) * (2.7 + 0.6 * Math.sin(TAU * u)));
}

export function catBodyTex() {
  return texture('cat-body', 512, 256, drawCatBody, { srgb: true });
}

export function drawCatHead(ctx, w, h) {
  // u: 0.25 — морда (+Z), 0.75 — затылок; v=1 — макушка (y=0), v=0 — низ (y=h).
  const rng = mulberry32(331);
  ctx.fillStyle = '#dd9555';
  ctx.fillRect(0, 0, w, h);
  // тёплые разводы
  for (let i = 0; i < 70; i++) {
    const x = rng() * w;
    const y = rng() * h;
    const r = 16 + rng() * 54;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, rng() < 0.5 ? 'rgba(255,205,150,0.16)' : 'rgba(165,85,35,0.15)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // затемнение макушки и затылка
  const topShade = ctx.createLinearGradient(0, 0, 0, h * 0.5);
  topShade.addColorStop(0, 'rgba(175,95,40,0.35)');
  topShade.addColorStop(1, 'rgba(175,95,40,0)');
  ctx.fillStyle = topShade;
  ctx.fillRect(0, 0, w, h * 0.5);

  const cx = w * 0.25;
  // Лобная «М» расходится над светлыми надбровными дугами.
  tabbyMark(ctx, cx, 13, cx, 45, cx, 78, 8, 1);
  for (const side of [-1, 1]) {
    const brow = cx + side * 37;
    const light = ctx.createRadialGradient(brow, 107, 4, brow, 107, 34);
    light.addColorStop(0, 'rgba(255,236,190,0.85)');
    light.addColorStop(1, 'rgba(255,224,172,0)');
    ctx.fillStyle = light;
    ctx.fillRect(brow - 34, 73, 68, 68);
    tabbyMark(ctx, cx + 31 * side, 12, cx + 8 * side, 59, cx + 18 * side, 84, 7, 1);
    tabbyMark(ctx, cx + 58 * side, 22, cx + 42 * side, 57, cx + 30 * side, 69, 6, 0.85);
    tabbyMark(ctx, cx + 48 * side, 77, cx + 35 * side, 74, cx + 17 * side, 86, 5, 0.93);
    // Виски и скулы: полоски сходятся к внешним уголкам глаз.
    tabbyMark(ctx, cx + 110 * side, 81, cx + 86 * side, 100, cx + 52 * side, 109, 9, 0.94);
    tabbyMark(ctx, cx + 119 * side, 109, cx + 95 * side, 131, cx + 57 * side, 126, 8, 0.88);
    tabbyMark(ctx, cx + 117 * side, 138, cx + 93 * side, 153, cx + 69 * side, 145, 7, 0.84);
  }
  for (let k = -2; k <= 2; k++) {
    const x = w * 0.75 + k * 20;
    tabbyMark(ctx, x, 12, x + k * 2, 52, x + k * 11, 83, 8, 0.85);
  }
  // светлая мордочка/подбородок
  const muzzleShade = ctx.createRadialGradient(cx, h * 0.68, 4, cx, h * 0.68, 86);
  muzzleShade.addColorStop(0, 'rgba(250,235,210,0.92)');
  muzzleShade.addColorStop(0.55, 'rgba(248,228,198,0.6)');
  muzzleShade.addColorStop(1, 'rgba(248,228,198,0)');
  ctx.fillStyle = muzzleShade;
  ctx.fillRect(cx - 100, h * 0.42, 200, h * 0.58);
  catFur(ctx, w, h, rng, 2700, (u, v) => Math.atan2((v - 0.5) * 3, Math.sin(TAU * (u - 0.25))));
}

export function catHeadTex() {
  return texture('cat-head', 512, 256, drawCatHead, { srgb: true });
}

export function drawCatTail(ctx, w, h) {
  ctx.fillStyle = '#dd9555';
  ctx.fillRect(0, 0, w, h);
  // полосы поперёк хвоста (вертикальные ленты по u)
  const bands = 9;
  for (let b = 0; b < bands; b++) {
    const cx = ((b + 0.4) / bands) * w * 0.86;
    const grad = ctx.createLinearGradient(cx - 14, 0, cx + 14, 0);
    grad.addColorStop(0, 'rgba(150,72,28,0)');
    grad.addColorStop(0.5, 'rgba(150,72,28,0.86)');
    grad.addColorStop(1, 'rgba(150,72,28,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(cx - 14, 0, 28, h);
  }
  // светлая нижняя сторона
  const under = ctx.createLinearGradient(0, h * 0.53, 0, h);
  under.addColorStop(0, 'rgba(245,225,195,0)');
  under.addColorStop(0.54, 'rgba(245,225,195,0.42)');
  under.addColorStop(1, 'rgba(245,225,195,0)');
  ctx.fillStyle = under;
  ctx.fillRect(0, 0, w, h);
  catFur(ctx, w, h, mulberry32(347), 1800, () => 0);
  const tip = ctx.createLinearGradient(w * 0.86, 0, w, 0);
  tip.addColorStop(0, 'rgba(154,79,37,0)');
  tip.addColorStop(1, '#9a4f25');
  ctx.fillStyle = tip;
  ctx.fillRect(w * 0.86, 0, w * 0.14, h);
}

export function catTailTex() {
  return texture('cat-tail', 512, 128, drawCatTail, { srgb: true });
}

/* ---------- 3.8. Декали муки ---------- */

export function drawFlourHalo(ctx, w, h) {
  const rng = mulberry32(353);
  ctx.clearRect(0, 0, w, h);
  const cx = w / 2;
  const cy = h / 2;
  const g = ctx.createRadialGradient(cx, cy, 8, cx, cy, w * 0.46);
  g.addColorStop(0, 'rgba(250,244,230,0.82)');
  g.addColorStop(0.42, 'rgba(248,241,224,0.52)');
  g.addColorStop(0.75, 'rgba(246,238,220,0.20)');
  g.addColorStop(1, 'rgba(246,238,220,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(cx, cy, w * 0.47, 0, TAU);
  ctx.fill();
  // пыльные крапинки, рассеянные к краю
  for (let i = 0; i < 900; i++) {
    const ang = rng() * TAU;
    const rad = Math.pow(rng(), 0.55) * w * 0.46;
    const x = cx + Math.cos(ang) * rad;
    const y = cy + Math.sin(ang) * rad;
    const fade = 1 - rad / (w * 0.47);
    ctx.fillStyle = 'rgba(250,244,230,' + (0.10 + rng() * 0.5 * fade) + ')';
    ctx.beginPath();
    ctx.arc(x, y, 0.5 + rng() * 2.4 * (0.4 + fade), 0, TAU);
    ctx.fill();
  }
  // несколько мелких комочков
  for (let i = 0; i < 22; i++) {
    const ang = rng() * TAU;
    const rad = Math.pow(rng(), 0.8) * w * 0.32;
    const x = cx + Math.cos(ang) * rad;
    const y = cy + Math.sin(ang) * rad;
    const rr = 2 + rng() * 5;
    const gg = ctx.createRadialGradient(x - rr * 0.3, y - rr * 0.3, 0, x, y, rr);
    gg.addColorStop(0, 'rgba(255,252,244,0.8)');
    gg.addColorStop(1, 'rgba(240,232,214,0.15)');
    ctx.fillStyle = gg;
    ctx.beginPath();
    ctx.arc(x, y, rr, 0, TAU);
    ctx.fill();
  }
}

export function flourHaloTex() {
  return texture('flour-halo', 256, 256, drawFlourHalo, { srgb: true });
}

export function drawFlourSmear(ctx, w, h) {
  const rng = mulberry32(367);
  ctx.clearRect(0, 0, w, h);
  // несколько наложенных друг на друга пятен
  for (let i = 0; i < 16; i++) {
    const x = w * (0.3 + rng() * 0.4);
    const y = h * (0.3 + rng() * 0.4);
    const r = w * (0.12 + rng() * 0.22);
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(252,247,235,' + (0.14 + rng() * 0.22) + ')');
    g.addColorStop(0.6, 'rgba(250,244,228,0.12)');
    g.addColorStop(1, 'rgba(250,244,228,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // следы «кисти» / рассеянные брызги
  for (let i = 0; i < 260; i++) {
    const ang = rng() * TAU;
    const rad = Math.pow(rng(), 0.6) * w * 0.46;
    const x = w / 2 + Math.cos(ang) * rad;
    const y = h / 2 + Math.sin(ang) * rad;
    ctx.fillStyle = 'rgba(252,248,238,' + (0.15 + rng() * 0.45) + ')';
    ctx.beginPath();
    ctx.arc(x, y, 0.5 + rng() * 2.2, 0, TAU);
    ctx.fill();
  }
}

export function flourSmearTex() {
  return texture('flour-smear', 256, 256, drawFlourSmear, { srgb: true });
}
