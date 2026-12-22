/**
 * props/bread/showcase.js — витрина и бонусные пропсы: клош на подставке,
 * плетёные корзины с багетами и булочками, капкейки, связка багетов с биркой
 * «ТЁПЛЫЙ УГОЛ» и стопка печенья с шоколадной крошкой.
 * Публичные экспорты реэкспортирует корневой props-bread.js.
 */

import * as THREE from 'three';
import {
  TAU, clamp, clamp01, mulberry32, createCanvas, makeTexture, cachedTexture,
  paintBlob, roundRectPath,
} from './textures.js';
import {
  MAT_DEFS, M, makeGroup, addMesh, cachedGeometry, latheGeometry, createPlate,
  mergeGeoms, curve3, finalize,
} from './core.js';
import { createBaguette, createCroissant, createBun, createPie } from './pastries.js';

/* ---------- 6.2. Клош на деревянной подставке ---------- */

const CAKE_STAND_PROFILE = [
  [0, 0], [0.22, 0], [0.246, 0.012], [0.243, 0.03], [0.21, 0.045], [0.12, 0.06],
  [0.075, 0.08], [0.058, 0.105], [0.055, 0.13], [0.065, 0.15], [0.10, 0.165],
  [0.20, 0.178], [0.285, 0.19], [0.30, 0.198], [0.30, 0.205], [0.29, 0.208],
  [0.24, 0.208], [0, 0.208],
];

const CAKE_DOME_H = 0.46;
const CAKE_DOME_R = 0.283;

function clocheProfile(R, H) {
  const pts = [[R, 0]];
  const cylH = H * 0.42;
  for (let i = 1; i <= 5; i++) {
    const t = i / 5;
    pts.push([R - 0.003 * t, cylH * t]);
  }
  const rr = R - 0.003;
  const domeH = H - cylH;
  for (let i = 1; i <= 14; i++) {
    const a = (i / 14) * (Math.PI / 2);
    pts.push([rr * Math.cos(a), cylH + domeH * Math.sin(a)]);
  }
  return pts;
}

const CAKE_KNOB_PROFILE = [
  [0.014, 0], [0.02, 0.008], [0.016, 0.018], [0.022, 0.03], [0.036, 0.044],
  [0.04, 0.057], [0.033, 0.069], [0.018, 0.078], [0, 0.08],
];

/**
 * createCakeDome(opts) — деревянная точёная подставка (d≈0.60, h≈0.21), керамическая
 * тарелка, стеклянный клош и выпечка внутри; общая высота ≈0.75.
 * Стекло — MeshPhysicalMaterial с alphaMap-бликами, без теней (userData.noShadow).
 * Origin — центр основания, «лицо» +z.
 *
 * @param {Object} [opts]
 * @param {'croissants'|'pie'} [opts.contents='croissants'] — что под клошом.
 * @param {number} [opts.seed=1] — вариант раскладки круассанов.
 * @returns {THREE.Group} group.userData: { kind, prop, size, glass, contents }
 */
export function createCakeDome(opts) {
  const o = opts || {};
  const contents = o.contents === 'pie' ? 'pie' : 'croissants';
  const seed = o.seed === undefined ? 1 : Number(o.seed) || 1;
  const g = makeGroup('cakeDome');
  const standTop = 0.208;

  addMesh(g, cachedGeometry('cakeStand', () => latheGeometry(CAKE_STAND_PROFILE, 72)), M('wood'), {
    name: 'cakeStand',
  });
  const band = cachedGeometry('cakeStandBand', () => {
    const t = new THREE.TorusGeometry(0.059, 0.0055, 8, 36);
    t.rotateX(Math.PI / 2);
    return t;
  });
  addMesh(g, band, M('brass'), { position: [0, 0.112, 0], name: 'cakeStandBand' });

  const plate = createPlate(0.255, 'ceramicCream', 'terracotta');
  plate.position.set(0, standTop, 0);
  g.add(plate);
  const plateTop = standTop + 0.02;

  // выпечка внутри
  let pastry = null;
  if (contents === 'pie') {
    pastry = createPie({ filling: 'apple' });
    pastry.scale.setScalar(0.68);
    pastry.position.set(0, plateTop, 0);
    g.add(pastry);
  } else {
    const spots = [
      [0.095, 0.1, 0.15],
      [-0.092, -0.062, 2.55],
      [0.092, -0.062, -2.55],
    ];
    pastry = makeGroup('cakeDomeCroissants');
    for (let i = 0; i < spots.length; i++) {
      const cro = createCroissant({ seed: seed + i * 3 });
      cro.scale.setScalar(0.72);
      cro.position.set(spots[i][0], (i === 0 ? 0.018 : 0.012), spots[i][1]);
      cro.rotation.y = spots[i][2];
      pastry.add(cro);
    }
    pastry.position.y = plateTop;
    g.add(pastry);
  }

  // стеклянный клош
  const cloche = makeGroup('cloche');
  cloche.position.y = standTop;
  const glassGeom = cachedGeometry('cakeClocheGlass', () => latheGeometry(clocheProfile(CAKE_DOME_R, CAKE_DOME_H), 80));
  const glassMesh = addMesh(cloche, glassGeom, M('glass'), {
    name: 'cakeClocheGlass', noShadow: true, renderOrder: 6,
  });
  const rimGeom = cachedGeometry('cakeClocheRim', () => {
    const t = new THREE.TorusGeometry(CAKE_DOME_R - 0.001, 0.006, 8, 80);
    t.rotateX(Math.PI / 2);
    return t;
  });
  addMesh(cloche, rimGeom, M('glassEdge'), {
    position: [0, 0.005, 0], name: 'cakeClocheRim', noShadow: true, renderOrder: 5,
  });
  const knob = addMesh(cloche, cachedGeometry('cakeClocheKnob', () => latheGeometry(CAKE_KNOB_PROFILE, 32)), M('brass'), {
    position: [0, CAKE_DOME_H - 0.002, 0], name: 'cakeClocheKnob',
  });
  g.add(cloche);

  g.userData.glass = glassMesh;
  g.userData.knob = knob;
  g.userData.contents = contents;
  g.userData.pastry = pastry;
  return finalize(g, 'cakeDome');
}

/* ================================================================== */
/*  7. Плетёные корзины                                                 */
/* ================================================================== */

function basketOuterRadius(topR, bottomR, h, y) {
  return bottomR + (topR - bottomR) * Math.pow(clamp01((y - 0.018) / (h - 0.018)), 1.18);
}

function basketProfile(topR, bottomR, h, wall) {
  const w = wall === undefined ? 0.016 : wall;
  const pts = [];
  pts.push([0, 0.006]);
  pts.push([bottomR * 0.7, 0.001]);
  pts.push([bottomR * 0.9, 0.003]);
  pts.push([bottomR, 0.018]);
  for (let i = 1; i <= 7; i++) {
    const t = i / 7;
    pts.push([bottomR + (topR - bottomR) * Math.pow(t, 1.18), 0.018 + (h - 0.018) * t]);
  }
  pts.push([topR + 0.007, h + 0.002]);
  pts.push([topR + 0.006, h + 0.014]);
  pts.push([topR - 0.01, h + 0.019]);
  pts.push([topR - w, h + 0.006]);
  for (let i = 7; i >= 0; i--) {
    const t = i / 7;
    pts.push([
      Math.max(0.02, bottomR - w + (topR - bottomR) * Math.pow(t, 1.18)),
      0.024 + (h - 0.03) * t,
    ]);
  }
  pts.push([0, 0.03]);
  return pts;
}

function liningProfile(topR, bottomR, h, wall) {
  const w = wall === undefined ? 0.016 : wall;
  const pts = [];
  pts.push([0.02, 0.032]);
  pts.push([bottomR * 0.45, 0.034]);
  for (let i = 0; i <= 7; i++) {
    const t = i / 7;
    const r = Math.max(0.03, bottomR - w - 0.003 + (topR - bottomR) * Math.pow(t, 1.18));
    pts.push([r, 0.032 + (h - 0.052) * t]);
  }
  pts.push([topR - 0.006, h + 0.016]);
  pts.push([topR + 0.004, h + 0.027]);
  pts.push([topR + 0.018, h + 0.016]);
  pts.push([basketOuterRadius(topR, bottomR, h, h - 0.02) + 0.014, h - 0.02]);
  pts.push([basketOuterRadius(topR, bottomR, h, h - 0.075) + 0.016, h - 0.075]);
  return pts;
}

function addWickerBasket(g, topR, bottomR, h, rimTube) {
  const wall = 0.016;
  const key = topR.toFixed(3) + ':' + bottomR.toFixed(3) + ':' + h.toFixed(3);
  const body = cachedGeometry('basketBody:' + key, () =>
    latheGeometry(basketProfile(topR, bottomR, h, wall), 72));
  addMesh(g, body, M('wicker'), { name: 'basketBody' });
  const rim = cachedGeometry('basketRim:' + key + ':' + rimTube, () => {
    const t = new THREE.TorusGeometry(topR + 0.001, rimTube, 10, 72);
    t.rotateX(Math.PI / 2);
    return t;
  });
  addMesh(g, rim, M('wicker'), { position: [0, h + 0.014, 0], name: 'basketRim' });
  const lining = cachedGeometry('basketLining:' + key, () =>
    latheGeometry(liningProfile(topR, bottomR, h, wall), 72));
  addMesh(g, lining, M('linen'), { name: 'basketLining' });
}

function addBasketHandles(g, topR, h, span, rise, out) {
  const sp = span === undefined ? 0.075 : span;
  const ri = rise === undefined ? 0.095 : rise;
  const o = out === undefined ? 0.055 : out;
  for (const sgn of [-1, 1]) {
    const pts = [
      [sgn * (topR - 0.015), h + 0.004, -sp],
      [sgn * (topR + o * 0.55), h + 0.03, -sp * 0.62],
      [sgn * (topR + o), h + ri * 0.62, -sp * 0.18],
      [sgn * (topR + o), h + ri, 0],
      [sgn * (topR + o), h + ri * 0.62, sp * 0.18],
      [sgn * (topR + o * 0.55), h + 0.03, sp * 0.62],
      [sgn * (topR - 0.015), h + 0.004, sp],
    ];
    const tg = new THREE.TubeGeometry(curve3(pts, false), 36, 0.014, 8, false);
    addMesh(g, tg, M('wicker'), { name: 'basketHandle' });
  }
}

/* ---------- 7.1. Корзина с багетами ---------- */

/**
 * createBaguetteBasket(opts) — плетёная корзина с льняной подкладкой, ручками и
 * 3 багетами, h≈0.76 (верх багетов), d≈0.60 (по ручкам). Origin — центр основания.
 * Багеты короче стандартных (0.68–0.72), наклонены веером.
 *
 * @param {Object} [opts]
 * @param {number} [opts.seed=1] — вариант раскладки.
 * @returns {THREE.Group}
 */
export function createBaguetteBasket(opts) {
  const o = opts || {};
  const seed = o.seed === undefined ? 1 : Number(o.seed) || 1;
  const g = makeGroup('baguetteBasket');
  const topR = 0.25;
  const bottomR = 0.185;
  const h = 0.3;

  addWickerBasket(g, topR, bottomR, h, 0.013);
  addBasketHandles(g, topR, h, 0.075, 0.095, 0.05);

  const specs = [
    { x: -0.065, z: 0.045, tilt: -0.24, yaw: 0.12, len: 0.7, lean: -0.03, roll: 1.18 },
    { x: 0.0, z: -0.025, tilt: 0.04, yaw: -0.06, len: 0.72, lean: 0.03, roll: 1.05 },
    { x: 0.065, z: 0.045, tilt: 0.24, yaw: -0.12, len: 0.68, lean: -0.02, roll: 1.22 },
  ];
  for (let i = 0; i < specs.length; i++) {
    const s = specs[i];
    const holder = new THREE.Group();
    holder.name = 'baguetteHolder';
    const bag = createBaguette({ length: s.len, seed: seed + i * 5 });
    bag.position.x = s.len / 2;
    bag.rotation.x = s.roll; // разворот надрезами к зрителю (+z)
    holder.add(bag);
    holder.position.set(s.x, 0.045, s.z);
    holder.rotation.set(s.lean, s.yaw, Math.PI / 2 - s.tilt);
    g.add(holder);
  }

  return finalize(g, 'baguetteBasket');
}

/* ---------- 7.2. Корзина с булочками ---------- */

/**
 * createBunBasket(opts) — плетёная корзина d≈0.60 (0.65 с ручками), h≈0.36:
 * 3 булочки внизу, 2 сверху и круассан на макушке; льняная подкладка, ручки.
 * Origin — центр основания.
 *
 * @param {Object} [opts]
 * @param {number} [opts.seed=1] — раскладка.
 * @returns {THREE.Group}
 */
export function createBunBasket(opts) {
  const o = opts || {};
  const seed = o.seed === undefined ? 1 : Number(o.seed) || 1;
  const g = makeGroup('bunBasket');
  const topR = 0.29;
  const bottomR = 0.205;
  const h = 0.21;

  addWickerBasket(g, topR, bottomR, h, 0.0125);
  addBasketHandles(g, topR, h, 0.08, 0.085, 0.02);

  // нижний слой: 3 булочки
  const lower = [
    [0.0, 0.112, 0.35],
    [-0.097, -0.056, 1.7],
    [0.097, -0.056, 3.25],
  ];
  for (let i = 0; i < lower.length; i++) {
    const bun = createBun({ seed: seed * 5 + i * 3 + 1, sesame: true, seeds: 15 });
    bun.scale.setScalar(0.9);
    bun.position.set(lower[i][0], 0.062, lower[i][1]);
    bun.rotation.y = lower[i][2];
    g.add(bun);
  }
  // верхний слой: 2 булочки
  const upper = [[-0.056, 0.014, 0.9], [0.056, 0.014, 2.4]];
  for (let i = 0; i < upper.length; i++) {
    const bun = createBun({ seed: seed * 7 + i * 4 + 11, sesame: true, seeds: 15 });
    bun.scale.setScalar(0.86);
    bun.position.set(upper[i][0], 0.165, upper[i][1]);
    bun.rotation.y = upper[i][2];
    g.add(bun);
  }
  // круассан на макушке
  const cro = createCroissant({ seed: seed + 9 });
  cro.scale.setScalar(0.82);
  cro.position.set(0.005, 0.252, 0.012);
  cro.rotation.y = 0.55;
  g.add(cro);

  return finalize(g, 'bunBasket');
}

/* ================================================================== */
/*  8. Бонусные пропсы                                                 */
/* ================================================================== */

/* ---------- 8.1. Тарелка капкейков ---------- */

const CUPCAKE_FROST_PROFILE = [
  [0.054, 0], [0.061, 0.009], [0.055, 0.02], [0.058, 0.031], [0.048, 0.042],
  [0.049, 0.053], [0.038, 0.063], [0.038, 0.073], [0.027, 0.083], [0.023, 0.093],
  [0.012, 0.101], [0, 0.106],
];

function buildCupcake(paperKey, seed) {
  const c = makeGroup('cupcake');
  const cupGeom = cachedGeometry('cupcakePaper', () => {
    const prof = [[0, 0], [0.042, 0], [0.048, 0.005], [0.062, 0.08], [0.064, 0.084],
      [0.058, 0.083], [0.046, 0.008], [0, 0.006]];
    const geom = latheGeometry(prof, 48);
    const p = geom.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i);
      const r = Math.hypot(x, z);
      if (r < 1e-3) continue;
      const th = Math.atan2(z, x);
      const k = 1 + 0.07 * Math.sin(th * 16);
      p.setX(i, x * k);
      p.setZ(i, z * k);
    }
    geom.computeVertexNormals();
    return geom;
  });
  addMesh(c, cupGeom, M(paperKey), { name: 'cupcakePaper' });

  addMesh(c, cachedGeometry('cupcakeCakeTop', () => new THREE.SphereGeometry(1, 24, 14)), M('cake'), {
    position: [0, 0.094, 0], scale: [0.06, 0.027, 0.06], name: 'cupcakeCakeTop',
  });

  const frostGeom = cachedGeometry('cupcakeFrost', () => {
    const geom = latheGeometry(CUPCAKE_FROST_PROFILE, 48);
    const p = geom.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const r = Math.hypot(x, z);
      if (r < 1e-3) continue;
      const th = Math.atan2(z, x);
      const k = 1 + 0.075 * Math.sin(th * 4 + y * 85);
      p.setX(i, x * k);
      p.setZ(i, z * k);
    }
    geom.computeVertexNormals();
    return geom;
  });
  addMesh(c, frostGeom, M('frosting'), { position: [0, 0.112, 0], name: 'cupcakeFrosting' });

  // вишня с хвостиком
  addMesh(c, cachedGeometry('cupcakeCherry', () => new THREE.SphereGeometry(0.016, 18, 12)), M('cherry'), {
    position: [0.004, 0.218, 0.002], scale: [1, 0.92, 1], name: 'cupcakeCherry',
  });
  const stem = cachedGeometry('cupcakeStem', () => new THREE.CylinderGeometry(0.0022, 0.0028, 0.03, 6));
  addMesh(c, stem, M('leaf'), { position: [0.011, 0.241, 0.002], rotation: [0.2, 0, -0.35], name: 'cupcakeStem' });

  c.rotation.y = seed * 1.3;
  return c;
}

/**
 * createCupcakePlate(opts) — бонус: 4 капкейка на кремовой тарелке d≈0.44, h≈0.26.
 * Бумажные формочки с рёбрами (терракота/шалфей/крем), кремовый завиток, вишня.
 * Origin — центр основания.
 *
 * @param {Object} [opts]
 * @param {number} [opts.seed=1] — повороты капкейков.
 * @returns {THREE.Group}
 */
export function createCupcakePlate(opts) {
  const o = opts || {};
  const seed = o.seed === undefined ? 1 : Number(o.seed) || 1;
  const g = makeGroup('cupcakePlate');
  g.add(createPlate(0.22, 'ceramicCream', 'terracotta'));
  const spots = [
    [-0.094, 0.094, 'paperTerracotta'],
    [0.094, 0.094, 'paperSage'],
    [-0.094, -0.094, 'paperSage'],
    [0.094, -0.094, 'paperTerracotta'],
  ];
  for (let i = 0; i < spots.length; i++) {
    const cup = buildCupcake(spots[i][2], seed + i);
    cup.position.set(spots[i][0], 0.023, spots[i][1]);
    cup.rotation.y = i * 1.7 + seed;
    g.add(cup);
  }
  return finalize(g, 'cupcakePlate');
}

/* ---------- 8.2. Связка багетов с биркой ---------- */

function makeTagCanvas() {
  const W = 256;
  const H = 160;
  const c = createCanvas(W, H);
  if (!c) return null;
  const ctx = c.getContext('2d');
  const rnd = mulberry32(612);
  ctx.fillStyle = '#f3e8d2';
  ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 16; i++) {
    paintBlob(ctx, rnd() * W, rnd() * H, 24 + rnd() * 50, rnd() < 0.5 ? '#e2d2b2' : '#fbf4e4', 0.12 + rnd() * 0.12);
  }
  ctx.strokeStyle = 'rgba(185,101,67,0.85)';
  ctx.lineWidth = 5;
  roundRectPath(ctx, 9, 9, W - 18, H - 18, 16);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(126,138,99,0.7)';
  ctx.lineWidth = 1.5;
  roundRectPath(ctx, 16, 16, W - 32, H - 32, 11);
  ctx.stroke();
  ctx.fillStyle = '#7a5a36';
  ctx.beginPath();
  ctx.arc(30, 30, 7, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#e9dcc0';
  ctx.beginPath();
  ctx.arc(30, 30, 3.5, 0, TAU);
  ctx.fill();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#4a3020';
  ctx.font = '600 40px Georgia, "Times New Roman", serif';
  ctx.fillText('ТЁПЛЫЙ', W / 2 + 6, 82);
  ctx.fillText('УГОЛ', W / 2 + 6, 122);
  ctx.font = 'italic 600 19px Georgia, "Times New Roman", serif';
  ctx.fillStyle = '#8b5a2b';
  ctx.fillText('· пекарня ·', W / 2 + 6, 146);
  return c;
}

function tagMap() {
  return cachedTexture('tagMap', () => makeTexture(makeTagCanvas()));
}

MAT_DEFS.tag = () => new THREE.MeshStandardMaterial({ map: tagMap(), roughness: 0.9, side: THREE.DoubleSide });

/**
 * createBreadBundle(opts) — бонус: два багета рядом, перевязанные бечёвкой,
 * с бумажной биркой «ТЁПЛЫЙ УГОЛ»; ~0.92 x 0.14 x 0.30. Origin — центр основания.
 *
 * @param {Object} [opts]
 * @param {number} [opts.seed=1] — вариант.
 * @returns {THREE.Group}
 */
export function createBreadBundle(opts) {
  const o = opts || {};
  const seed = o.seed === undefined ? 1 : Number(o.seed) || 1;
  const g = makeGroup('breadBundle');

  const a = createBaguette({ length: 0.9, seed: seed + 2 });
  a.position.set(-0.018, 0, -0.06);
  a.rotation.y = 0.018;
  g.add(a);
  const b = createBaguette({ length: 0.86, seed: seed + 6 });
  b.position.set(0.022, 0.002, 0.06);
  b.rotation.y = -0.02;
  g.add(b);

  // бечёвка: два витка вокруг связки
  const loopDefs = [
    { x: -0.016, tilt: 0.012, aR: 0.066, bR: 0.132 },
    { x: 0.014, tilt: -0.011, aR: 0.067, bR: 0.133 },
  ];
  for (const d of loopDefs) {
    const pts = [];
    for (let i = 0; i < 36; i++) {
      const ang = (i / 36) * TAU;
      pts.push([
        d.x + 0.007 * Math.sin(ang * 2 + 0.5) + d.tilt * Math.cos(ang),
        0.068 + d.aR * Math.cos(ang),
        d.bR * Math.sin(ang),
      ]);
    }
    const tg = new THREE.TubeGeometry(curve3(pts, true), 90, 0.0072, 6, true);
    addMesh(g, tg, M('twine'), { name: 'bundleTwine' });
  }

  // бирка
  const tagW = 0.12;
  const tagH = 0.075;
  addMesh(g, cachedGeometry('bundleTag', () => new THREE.PlaneGeometry(tagW, tagH)), M('tag'), {
    position: [0.05, 0.086, 0.158], rotation: [-0.12, -0.14, 0.08], name: 'bundleTag',
  });
  const strCurve = curve3([
    [0.05 - tagW / 2 + 0.014, 0.086 + tagH / 2 - 0.013, 0.158],
    [0.02, 0.118, 0.15],
    [0.0, 0.133, 0.128],
  ], false);
  addMesh(g, new THREE.TubeGeometry(strCurve, 14, 0.0024, 5, false), M('twine'), { name: 'tagString' });

  return finalize(g, 'breadBundle');
}

/* ---------- 8.3. Стопка печенья с шоколадной крошкой ---------- */

const COOKIE_PROFILE = [
  [0, 0], [0.06, 0], [0.074, 0.002], [0.081, 0.005], [0.086, 0.01],
  [0.084, 0.015], [0.077, 0.018], [0.064, 0.02], [0, 0.02],
];

function cookieVariant(v) {
  return cachedGeometry('cookie:' + v, () => {
    const geom = latheGeometry(COOKIE_PROFILE, 44);
    const p = geom.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i);
      const r = Math.hypot(x, z);
      if (r < 1e-3) continue;
      const th = Math.atan2(z, x);
      const k = 1 + 0.045 * Math.sin(th * 5 + v * 1.7) + 0.02 * Math.sin(th * 9 + v);
      p.setX(i, x * k);
      p.setZ(i, z * k);
    }
    geom.computeVertexNormals();
    return geom;
  });
}

function cookieChipsGeom(v) {
  return cachedGeometry('cookieChips:' + v, () => {
    const rnd = mulberry32(700 + v * 37);
    const unit = cachedGeometry('cookieChipUnit', () => new THREE.SphereGeometry(1, 9, 6));
    const parts = [];
    for (let i = 0; i < 10; i++) {
      const rr = 0.014 + Math.sqrt(rnd()) * 0.062;
      const a = rnd() * TAU;
      const chip = unit.clone();
      chip.scale(0.0105 + rnd() * 0.004, 0.0065 + rnd() * 0.002, 0.0105 + rnd() * 0.004);
      chip.rotateY(rnd() * TAU);
      const topY = 0.02 - Math.pow(rr / 0.086, 2) * 0.0015;
      chip.translate(Math.cos(a) * rr, topY - 0.0002, Math.sin(a) * rr);
      parts.push(chip);
    }
    return mergeGeoms(parts);
  });
}

/**
 * createCookieStack(opts) — бонус: стопка из 7 печений с шоколадной крошкой
 * на шалфейной тарелке d≈0.31, h≈0.16. Origin — центр основания.
 *
 * @param {Object} [opts]
 * @param {number} [opts.count=7] — число печений (1…12).
 * @param {number} [opts.seed=1] — повороты/раскладка крошек.
 * @returns {THREE.Group}
 */
export function createCookieStack(opts) {
  const o = opts || {};
  const count = clamp(o.count === undefined ? 7 : o.count | 0, 1, 12);
  const seed = o.seed === undefined ? 1 : Number(o.seed) || 1;
  const g = makeGroup('cookieStack');
  g.add(createPlate(0.155, 'ceramicSage'));

  const rnd = mulberry32(seed * 313 + 77);
  let y = 0.02;
  for (let i = 0; i < count; i++) {
    const v = (i + seed) % 2;
    const cookie = new THREE.Group();
    addMesh(cookie, cookieVariant(v), M('cookie'), { name: 'cookie' });
    addMesh(cookie, cookieChipsGeom(v), M('chocolate'), { name: 'cookieChips' });
    const jx = (rnd() - 0.5) * 0.008;
    const jz = (rnd() - 0.5) * 0.008;
    cookie.position.set(jx, y, jz);
    cookie.rotation.y = i * 1.15 + seed * 0.7;
    g.add(cookie);
    y += 0.0172 + (rnd() - 0.5) * 0.0012;
  }

  // крошки на тарелке
  const crumbGeom = cachedGeometry('cookieCrumb', () => new THREE.SphereGeometry(1, 8, 6));
  for (let i = 0; i < 7; i++) {
    const a = rnd() * TAU;
    const rr = 0.1 + rnd() * 0.035;
    const s = 0.004 + rnd() * 0.005;
    addMesh(g, crumbGeom, M('cookie'), {
      position: [Math.cos(a) * rr, 0.026 + s * 0.4, Math.sin(a) * rr],
      scale: [s, s * 0.6, s * 0.9],
      name: 'cookieCrumb',
    });
  }

  return finalize(g, 'cookieStack');
}
