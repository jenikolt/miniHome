/**
 * props/bread/core.js — карты текстур, материалы, геометрические helper-ы и
 * базовый хлеб: круглый подовый хлеб (буле) и кирпичик (формовой хлеб).
 *
 * Экспортирует:
 *   MAT_DEFS, M — реестр и ленивый кэш материалов (имя материала bread:<key>).
 *   cachedGeometry, latheGeometry, latheCached, makeGroup, addMesh, createPlate,
 *   organicLathe, mergeGeoms, curve3, makeSurfaceLens, bentBoxGeometry, finalize,
 *   lerpProfileY — строительные helper-ы для остальных модулей коллекции.
 *   createBoule, createLoaf — публичные пропсы (через фасад props-bread.js).
 *
 * Соглашения:
 * - Каждый публичный create* возвращает THREE.Group с origin в центре основания:
 *   y = 0 — плоскость, на которой предмет стоит; центр по x/z — середина габарита;
 *   «лицо» — +z. Все меши: castShadow = receiveShadow = true (кроме noShadow-опций).
 * - finalize(group, prop) запекает центрирование в детей (group.position остаётся
 *   (0,0,0)) и заполняет userData: { kind: bread, prop, size: {x,y,z} }.
 * - Материалы, геометрии и canvas-текстуры кэшируются на уровне модуля (лениво,
 *   при первом вызове); одинаковые opts дают одинаковый результат.
 * - Модуль не создаёт scene/камеру/свет и не подписывается на глобальные события.
 * - MAT_DEFS.tag добавляет showcase.js при загрузке (материал бумажной бирки).
 */

import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import {
  TAU, clamp01, lerp, smoothstep, cachedTexture, makeTexture,
  makeCrustCanvas, makeCrustBumpCanvas, makeWickerCanvases, makeLinenCanvas, makeLinenBumpCanvas,
  makeWoodCanvas, makeParchmentCanvas, makeFillingCanvas, makeSpeckleCanvas, makeGlassAlphaCanvas,
} from './textures.js';

/* ================================================================== */
/*  3. Ленивые текстуры и материалы                                    */
/* ================================================================== */

function crustMap() {
  return cachedTexture('crustMap', () => makeTexture(makeCrustCanvas({ seed: 11 })));
}
function crustFlourMap() {
  return cachedTexture('crustFlourMap', () => makeTexture(makeCrustCanvas({ seed: 17, flour: 1 })));
}
function ryeFlourMap() {
  return cachedTexture('ryeFlourMap', () => makeTexture(makeCrustCanvas({
    seed: 23, base: '#7a4a2b', dark: '#5d351d', deeper: '#432413', light: '#9a653d', flour: 1,
  })));
}
function pretzelMap() {
  return cachedTexture('pretzelMap', () => makeTexture(makeCrustCanvas({
    seed: 29, base: '#8c4720', dark: '#6c3113', deeper: '#4f210c', light: '#b26a30', flour: 0,
  })));
}
function cookieMap() {
  return cachedTexture('cookieMap', () => makeTexture(makeCrustCanvas({
    seed: 31, base: '#c88f4f', dark: '#a46a32', deeper: '#7c4a20', light: '#e0b373', flour: 0.25,
  })));
}
function crustBump() {
  return cachedTexture('crustBump', () => makeTexture(makeCrustBumpCanvas(11), { srgb: false }));
}

function wickerMaps() {
  return cachedTexture('wickerMaps', () => {
    const cv = makeWickerCanvases();
    return cv ? { map: makeTexture(cv.map), bump: makeTexture(cv.bump, { srgb: false }) } : { map: null, bump: null };
  });
}

function linenMaps() {
  return cachedTexture('linenMaps', () => ({
    map: makeTexture(makeLinenCanvas()),
    bump: makeTexture(makeLinenBumpCanvas(), { srgb: false }),
  }));
}

function woodMap() {
  return cachedTexture('woodMap', () => makeTexture(makeWoodCanvas('#5a3a22', '#382213', '#8a5c35', 11)));
}

function parchmentMap() {
  return cachedTexture('parchmentMap', () => makeTexture(makeParchmentCanvas()));
}

function fillingMap(kind) {
  return cachedTexture('filling:' + kind, () => makeTexture(makeFillingCanvas(kind)));
}

function speckleMap(kind) {
  return cachedTexture('speckle:' + kind, () => {
    if (kind === 'sage') return makeTexture(makeSpeckleCanvas('#7e8a63', '#4f5a3b', 9));
    if (kind === 'terracotta') return makeTexture(makeSpeckleCanvas('#b96543', '#7d3d25', 13));
    return makeTexture(makeSpeckleCanvas('#efe0c4', '#a88b63', 5));
  });
}

function glassAlphaMap() {
  return cachedTexture('glassAlpha', () => makeTexture(makeGlassAlphaCanvas(), { srgb: false }));
}

/* ---------- 3.2. Материалы (кэш по имени) ---------- */

export const MAT_DEFS = {
  crust: () => new THREE.MeshStandardMaterial({
    map: crustMap(), bumpMap: crustBump(), bumpScale: 0.014, roughness: 0.74,
  }),
  crustFlour: () => new THREE.MeshStandardMaterial({
    map: crustFlourMap(), bumpMap: crustBump(), bumpScale: 0.016, roughness: 0.82,
  }),
  rye: () => new THREE.MeshStandardMaterial({
    map: ryeFlourMap(), bumpMap: crustBump(), bumpScale: 0.016, roughness: 0.85,
  }),
  croissant: () => new THREE.MeshPhysicalMaterial({
    map: crustMap(), bumpMap: crustBump(), bumpScale: 0.012, roughness: 0.46,
    clearcoat: 0.35, clearcoatRoughness: 0.5,
  }),
  pretzel: () => new THREE.MeshPhysicalMaterial({
    map: pretzelMap(), bumpMap: crustBump(), bumpScale: 0.012, roughness: 0.3,
    clearcoat: 0.45, clearcoatRoughness: 0.3,
  }),
  cookie: () => new THREE.MeshStandardMaterial({
    map: cookieMap(), bumpMap: crustBump(), bumpScale: 0.012, roughness: 0.82,
  }),
  crumb: () => new THREE.MeshStandardMaterial({ color: 0xe9c281, roughness: 0.82 }),
  crumbLight: () => new THREE.MeshStandardMaterial({ color: 0xf1d6a1, roughness: 0.8 }),
  slashDark: () => new THREE.MeshStandardMaterial({ color: 0x8c5226, roughness: 0.86 }),
  ryeSlice: () => new THREE.MeshStandardMaterial({ color: 0x5c351d, roughness: 0.85 }),
  sesame: () => new THREE.MeshStandardMaterial({ color: 0xe7cf9d, roughness: 0.62 }),
  salt: () => new THREE.MeshStandardMaterial({ color: 0xf5efe0, roughness: 0.55 }),
  glaze: () => new THREE.MeshPhysicalMaterial({
    color: 0xf9efdc, roughness: 0.22, clearcoat: 0.75, clearcoatRoughness: 0.2,
  }),
  frosting: () => new THREE.MeshPhysicalMaterial({
    color: 0xf8eed8, roughness: 0.4, clearcoat: 0.25, clearcoatRoughness: 0.4,
  }),
  chocolate: () => new THREE.MeshStandardMaterial({ color: 0x452718, roughness: 0.42 }),
  cinnamon: () => new THREE.MeshStandardMaterial({ color: 0x6b3a1b, roughness: 0.85 }),
  cake: () => new THREE.MeshStandardMaterial({ color: 0xd7a05a, roughness: 0.78 }),
  ceramicCream: () => new THREE.MeshPhysicalMaterial({
    map: speckleMap('cream'), roughness: 0.32, clearcoat: 0.55, clearcoatRoughness: 0.25,
  }),
  ceramicSage: () => new THREE.MeshPhysicalMaterial({
    map: speckleMap('sage'), roughness: 0.34, clearcoat: 0.5, clearcoatRoughness: 0.3,
  }),
  terracotta: () => new THREE.MeshStandardMaterial({
    map: speckleMap('terracotta'), roughness: 0.42,
  }),
  brass: () => new THREE.MeshStandardMaterial({ color: 0xc99a55, metalness: 0.86, roughness: 0.28 }),
  wood: () => new THREE.MeshStandardMaterial({ map: woodMap(), roughness: 0.52 }),
  steel: () => new THREE.MeshStandardMaterial({ color: 0x46423d, metalness: 0.78, roughness: 0.42 }),
  parchment: () => new THREE.MeshStandardMaterial({
    map: parchmentMap(), roughness: 0.93, side: THREE.DoubleSide,
  }),
  linen: () => new THREE.MeshStandardMaterial({
    map: linenMaps().map, bumpMap: linenMaps().bump, bumpScale: 0.012,
    roughness: 0.95, side: THREE.DoubleSide,
  }),
  wicker: () => new THREE.MeshStandardMaterial({
    map: wickerMaps().map, bumpMap: wickerMaps().bump, bumpScale: 0.035, roughness: 0.86,
  }),
  rope: () => new THREE.MeshStandardMaterial({ color: 0xa4713b, roughness: 0.86 }),
  twine: () => new THREE.MeshStandardMaterial({ color: 0x8b6a44, roughness: 0.9 }),
  tagPaper: () => new THREE.MeshStandardMaterial({ color: 0xf2e7d0, roughness: 0.9, side: THREE.DoubleSide }),
  fillingApple: () => new THREE.MeshStandardMaterial({ map: fillingMap('apple'), roughness: 0.46 }),
  fillingBerry: () => new THREE.MeshStandardMaterial({ map: fillingMap('berry'), roughness: 0.46 }),
  paperTerracotta: () => new THREE.MeshStandardMaterial({ color: 0xb96543, roughness: 0.8 }),
  paperSage: () => new THREE.MeshStandardMaterial({ color: 0x7e8a63, roughness: 0.8 }),
  paperCream: () => new THREE.MeshStandardMaterial({ color: 0xefe0c4, roughness: 0.8 }),
  leaf: () => new THREE.MeshStandardMaterial({ color: 0x6f7d4b, roughness: 0.65 }),
  cherry: () => new THREE.MeshPhysicalMaterial({ color: 0x9d2f2b, roughness: 0.3, clearcoat: 0.5 }),
  glass: () => {
    const alpha = glassAlphaMap();
    return new THREE.MeshPhysicalMaterial({
      color: 0xdcebe6,
      metalness: 0,
      roughness: 0.06,
      transparent: true,
      opacity: alpha ? 0.62 : 0.2,
      alphaMap: alpha,
      depthWrite: false,
      side: THREE.DoubleSide,
      clearcoat: 1,
      clearcoatRoughness: 0.06,
      ior: 1.45,
      reflectivity: 0.5,
    });
  },
  glassEdge: () => new THREE.MeshPhysicalMaterial({
    color: 0xe6f2ee, transparent: true, opacity: 0.5, roughness: 0.05, metalness: 0,
    clearcoat: 1, clearcoatRoughness: 0.05, depthWrite: false, side: THREE.DoubleSide,
  }),
};

const _materialCache = new Map();

/** Достаёт (и при первом обращении создаёт) материал по имени из MAT_DEFS. */
export function M(key) {
  let m = _materialCache.get(key);
  if (m) return m;
  const def = MAT_DEFS[key];
  if (!def) throw new Error('[props-bread] unknown material: ' + key);
  m = def();
  m.name = 'bread:' + key;
  _materialCache.set(key, m);
  return m;
}

/* ================================================================== */
/*  4. Геометрические помощники                                        */
/* ================================================================== */

const _geometryCache = new Map();

export function cachedGeometry(key, make) {
  let g = _geometryCache.get(key);
  if (g) return g;
  g = make();
  _geometryCache.set(key, g);
  return g;
}

export function makeGroup(name) {
  const g = new THREE.Group();
  g.name = name || '';
  return g;
}

/** Добавляет меш с тенями (по умолчанию castShadow = receiveShadow = true). */
export function addMesh(parent, geometry, material, options) {
  const o = options || {};
  const mesh = new THREE.Mesh(geometry, material);
  mesh.castShadow = o.noShadow ? false : o.castShadow !== false;
  mesh.receiveShadow = o.noShadow ? false : o.receiveShadow !== false;
  if (o.noShadow) mesh.userData.noShadow = true;
  if (o.position) mesh.position.set(o.position[0], o.position[1], o.position[2]);
  if (o.rotation) mesh.rotation.set(o.rotation[0], o.rotation[1], o.rotation[2]);
  if (o.scale !== undefined) {
    if (Array.isArray(o.scale)) mesh.scale.set(o.scale[0], o.scale[1], o.scale[2]);
    else mesh.scale.setScalar(o.scale);
  }
  if (o.name) mesh.name = o.name;
  if (o.renderOrder !== undefined) mesh.renderOrder = o.renderOrder;
  parent.add(mesh);
  return mesh;
}

/** LatheGeometry из массива пар [radius, y]. */
export function latheGeometry(points, segments) {
  const v = points.map((p) => new THREE.Vector2(Math.max(0, p[0]), p[1]));
  return new THREE.LatheGeometry(v, segments || 48);
}

/** Параметрическая крышка/подставка: профиль [r, y] -> Lathe (кэшируется по key). */
function latheCached(key, points, segments) {
  return cachedGeometry('lathe:' + key, () => latheGeometry(points, segments || 48));
}

/** Круглая тарелка-блюдце; возвращает Group с origin в центре основания. */
export function createPlate(radius, materialKey, rimKey) {
  const g = makeGroup('plate');
  const profile = [
    [0, 0], [radius * 0.52, 0], [radius * 0.68, 0.004], [radius * 0.84, 0.016],
    [radius * 0.955, 0.036], [radius, 0.048], [radius, 0.058], [radius * 0.958, 0.062],
    [radius * 0.9, 0.052], [radius * 0.81, 0.034], [radius * 0.66, 0.023],
    [radius * 0.48, 0.02], [0, 0.02],
  ];
  addMesh(g, latheCached('plate:' + radius, profile, 56), M(materialKey));
  if (rimKey) {
    const torus = new THREE.TorusGeometry(radius * 0.965, 0.0065, 8, 64);
    torus.rotateX(Math.PI / 2);
    addMesh(g, torus, M(rimKey), { position: [0, 0.056, 0] });
  }
  g.userData.plateRadius = radius;
  g.userData.plateTop = 0.02;
  return g;
}

/** Радиальное «ручное» дрожание для Lathe-болванок (без разрыва шва). */
export function organicLathe(geom, seed, amp) {
  const p = geom.attributes.position;
  const s = seed || 0;
  const a = amp === undefined ? 0.03 : amp;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const z = p.getZ(i);
    const y = p.getY(i);
    const r = Math.hypot(x, z);
    if (r < 1e-4) continue;
    const th = Math.atan2(z, x);
    const f = 1 + a * (
      Math.sin(th * 3 + s * 1.3) * 0.55 +
      Math.sin(th * 5 - s * 0.7 + y * 5.5) * 0.28 +
      Math.sin(th * 2 + y * 8 + s) * 0.17
    );
    p.setX(i, x * f);
    p.setZ(i, z * f);
  }
  geom.computeVertexNormals();
  return geom;
}

/** Слияние нескольких геометрий в одну non-indexed (position/normal/uv). */
export function mergeGeoms(geoms) {
  const parts = geoms.map((g) => (g.index ? g.toNonIndexed() : g));
  let total = 0;
  for (const g of parts) total += g.attributes.position.count;
  const pos = new Float32Array(total * 3);
  const nor = new Float32Array(total * 3);
  const uv = new Float32Array(total * 2);
  let off = 0;
  for (const g of parts) {
    pos.set(g.attributes.position.array, off * 3);
    if (g.attributes.normal) nor.set(g.attributes.normal.array, off * 3);
    if (g.attributes.uv) uv.set(g.attributes.uv.array, off * 2);
    off += g.attributes.position.count;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return out;
}

/** Кривая Catmull-Rom по массиву [x,y,z]. */
export function curve3(points, closed) {
  return new THREE.CatmullRomCurve3(
    points.map((p) => new THREE.Vector3(p[0], p[1], p[2])),
    !!closed,
    'catmullrom',
    0.5
  );
}

/**
 * «Линза»-надрез на изогнутой поверхности: эллиптическая нашлёпка, повторяющая
 * рельеф через surfaceY(x, z); край лежит точно на поверхности, середина приподнята
 * на thickness. Используется для надрезов багета, буханки, кирпичика и кренделя.
 */
export function makeSurfaceLens(opts) {
  const o = opts || {};
  const x0 = o.x0 || 0;
  const z0 = o.z0 || 0;
  const a = o.a || 0.1;
  const b = o.b || 0.02;
  const theta = o.theta || 0;
  const thickness = o.thickness === undefined ? 0.012 : o.thickness;
  const lift = o.lift || 0;
  const surfaceY = o.surfaceY;
  const radial = o.radial || 22;
  const rings = o.rings || 5;
  const warp = o.warp || null;
  const ct = Math.cos(theta);
  const st = Math.sin(theta);
  const pos = [];
  const uv = [];
  const idx = [];

  // центр
  let cx = x0;
  let cz = z0;
  if (warp) { const w0 = warp(cx, cz, 0); cx = w0[0]; cz = w0[1]; }
  pos.push(cx, surfaceY(cx, cz) + lift + thickness, cz);
  uv.push(0.5, 0.5);

  for (let r = 1; r <= rings; r++) {
    const rr = r / rings;
    const h = thickness * Math.sqrt(Math.max(0, 1 - rr * rr));
    for (let j = 0; j < radial; j++) {
      const phi = (j / radial) * TAU;
      const a1 = Math.cos(phi) * a * rr;
      const b1 = Math.sin(phi) * b * rr;
      let px = x0 + a1 * ct - b1 * st;
      let pz = z0 + a1 * st + b1 * ct;
      if (warp) { const w = warp(px, pz, rr); px = w[0]; pz = w[1]; }
      pos.push(px, surfaceY(px, pz) + lift + h, pz);
      uv.push(0.5 + 0.5 * Math.cos(phi) * rr, 0.5 + 0.5 * Math.sin(phi) * rr);
    }
  }

  const ringStart = (r) => 1 + (r - 1) * radial;
  for (let j = 0; j < radial; j++) {
    const j1 = (j + 1) % radial;
    idx.push(0, ringStart(1) + j, ringStart(1) + j1);
  }
  for (let r = 1; r < rings; r++) {
    for (let j = 0; j < radial; j++) {
      const j1 = (j + 1) % radial;
      const a0 = ringStart(r) + j;
      const a1 = ringStart(r) + j1;
      const b0 = ringStart(r + 1) + j;
      const b1 = ringStart(r + 1) + j1;
      idx.push(a0, b0, a1, a1, b0, b1);
    }
  }

  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  let ny = 0;
  const n = g.attributes.normal;
  for (let i = 0; i < n.count; i++) ny += n.getY(i);
  if (ny < 0) {
    const ia = g.index.array;
    ia.reverse();
    g.index.needsUpdate = true;
    g.computeVertexNormals();
  }
  return g;
}

/** Кривой «плоский» ремешок из RoundedBoxGeometry: изгиб по локальному X. */
export function bentBoxGeometry(width, height, depth, segments, radius, bendFn) {
  const g = new RoundedBoxGeometry(width, height, depth, segments, radius);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    p.setY(i, p.getY(i) + bendFn(x));
  }
  g.computeVertexNormals();
  return g;
}

/**
 * Финализация: центр основания в (0,0,0), userData.size/kind/prop.
 * Смещение запекается в детей (group.position остаётся 0,0,0), чтобы
 * пользователь мог свободно ставить group.position.set(...) после вызова.
 */
export function finalize(group, prop) {
  group.name = prop;
  group.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(group);
  if (box.isEmpty()) return group;
  const center = box.getCenter(new THREE.Vector3());
  const size = box.getSize(new THREE.Vector3());
  const dx = -center.x;
  const dy = -box.min.y;
  const dz = -center.z;
  for (const child of group.children) {
    child.position.x += dx;
    child.position.y += dy;
    child.position.z += dz;
  }
  group.updateMatrixWorld(true);
  group.userData.kind = 'bread';
  group.userData.prop = prop;
  group.userData.size = {
    x: Math.round(size.x * 1000) / 1000,
    y: Math.round(size.y * 1000) / 1000,
    z: Math.round(size.z * 1000) / 1000,
  };
  return group;
}

/* ================================================================== */
/*  5. Хлеб: буханка, кирпичик, багет, круассан                        */
/* ================================================================== */

/* ---------- 5.1. Круглый подовый хлеб (буле) ---------- */

const BOULE_PROFILE = [
  [0, 0], [0.16, 0], [0.255, 0.004], [0.315, 0.016], [0.35, 0.042], [0.365, 0.08],
  [0.36, 0.122], [0.342, 0.164], [0.305, 0.202], [0.25, 0.236], [0.185, 0.26],
  [0.115, 0.276], [0.05, 0.283], [0, 0.286],
];

const BOULE_TOP = [
  [0, 0.286], [0.05, 0.283], [0.115, 0.276], [0.185, 0.26], [0.25, 0.236],
  [0.305, 0.202], [0.342, 0.164], [0.36, 0.122],
];

export function lerpProfileY(points, r) {
  if (r <= points[0][0]) return points[0][1];
  for (let i = 1; i < points.length; i++) {
    if (r <= points[i][0]) {
      const t = (r - points[i - 1][0]) / (points[i][0] - points[i - 1][0]);
      return lerp(points[i - 1][1], points[i][1], t);
    }
  }
  return points[points.length - 1][1];
}

function bouleDomeY(r) {
  return lerpProfileY(BOULE_TOP, Math.min(r, 0.36));
}

/**
 * createBoule(opts) — круглый подовый хлеб, d≈0.74, h≈0.30.
 * Origin — центр основания, «лицо» +z. Сверху — крестовидный надрез («уши»),
 * при flour=true — мучная пудра по корочке; rye=true — тёмный ржаной вариант.
 *
 * @param {Object} [opts]
 * @param {boolean} [opts.flour=true] — посыпка мукой (для rye игнорируется — там мука всегда).
 * @param {boolean} [opts.rye=false] — тёмная ржаная корочка.
 * @param {number} [opts.seed=1] — вариант формы / надрезов.
 * @returns {THREE.Group} group.userData: { kind, prop, size, crust }
 */
export function createBoule(opts) {
  const o = opts || {};
  const flour = o.flour !== false;
  const rye = !!o.rye;
  const seed = o.seed === undefined ? 1 : Number(o.seed) || 1;
  const g = makeGroup('boule');

  const bodyGeom = cachedGeometry('bouleBody:' + seed, () => {
    const base = latheGeometry(BOULE_PROFILE, 64);
    return organicLathe(base, seed, 0.022);
  });
  const body = addMesh(g, bodyGeom, M(rye ? 'rye' : flour ? 'crustFlour' : 'crust'), { name: 'bouleCrust' });

  const surfaceY = (x, z) => bouleDomeY(Math.hypot(x, z));
  const warpX = (px, pz) => [px, pz + 0.03 * Math.sin((px / 0.24) * Math.PI)];
  const warpZ = (px, pz) => [px + 0.03 * Math.sin((pz / 0.24) * Math.PI), pz];
  const cuts = [
    { theta: 0, x0: 0, z0: 0.004, warp: warpX, lift: 0.0005 },
    { theta: Math.PI / 2, x0: -0.004, z0: 0, warp: warpZ, lift: 0.0028 },
  ];
  for (const cut of cuts) {
    addMesh(g, makeSurfaceLens({
      x0: cut.x0, z0: cut.z0, a: 0.25, b: 0.034, theta: cut.theta,
      thickness: 0.006, lift: cut.lift, surfaceY, warp: cut.warp,
    }), M('slashDark'));
    addMesh(g, makeSurfaceLens({
      x0: cut.x0, z0: cut.z0, a: 0.242, b: 0.027, theta: cut.theta,
      thickness: 0.016, lift: cut.lift + 0.002, surfaceY, warp: cut.warp,
    }), M('crumbLight'));
  }

  g.userData.crust = body;
  return finalize(g, 'boule');
}

/* ---------- 5.2. Кирпичик (формовой хлеб) ---------- */

const LOAF_W = 0.57;
const LOAF_H = 0.235;
const LOAF_D = 0.29;

function loafDomeY(x, z) {
  const x0 = x / 0.95;
  const z0 = z / 0.93;
  const fx = Math.max(0, 1 - Math.pow(x0 / 0.285, 2));
  const fz = Math.max(0, 1 - Math.pow(z0 / 0.145, 2));
  return LOAF_H + 0.018 * fx * fz;
}

/**
 * createLoaf(opts) — кирпичик формовой ~0.58 x 0.27 x 0.30, золотистая корочка,
 * 4 диагональных надреза сверху с поджаренными «губами», лёгкая мука.
 * Origin — центр основания, «лицо» +z.
 *
 * @param {Object} [opts]
 * @param {boolean} [opts.flour=true] — мучная пудра на корочке.
 * @param {number} [opts.seed=1] — вариант формы.
 * @returns {THREE.Group}
 */
export function createLoaf(opts) {
  const o = opts || {};
  const flour = o.flour !== false;
  const seed = o.seed === undefined ? 1 : Number(o.seed) || 1;
  const g = makeGroup('loaf');

  const bodyGeom = cachedGeometry('loafBody:' + seed, () => {
    const box = new RoundedBoxGeometry(LOAF_W, LOAF_H, LOAF_D, 5, 0.082);
    box.translate(0, LOAF_H / 2, 0);
    const p = box.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i);
      const z = p.getZ(i);
      const y = p.getY(i);
      const yn = clamp01(y / LOAF_H);
      const sx = 1 - 0.05 * yn * yn;
      const sz = 1 - 0.07 * yn * yn;
      const crown = 0.018 * Math.max(0, 1 - Math.pow(x / 0.285, 2)) *
        Math.max(0, 1 - Math.pow(z / 0.145, 2)) * smoothstep(0.25, 0.95, yn);
      p.setX(i, x * sx);
      p.setZ(i, z * sz);
      p.setY(i, y + crown);
    }
    box.computeVertexNormals();
    return box;
  });
  const body = addMesh(g, bodyGeom, M(flour ? 'crustFlour' : 'crust'), { name: 'loafCrust' });

  const surfaceY = (x, z) => loafDomeY(x, z);
  const xs = [-0.168, -0.056, 0.056, 0.168];
  for (let i = 0; i < xs.length; i++) {
    const x0 = xs[i];
    const theta = 1.02 + 0.06 * Math.sin(i * 1.9 + seed);
    addMesh(g, makeSurfaceLens({
      x0, z0: 0, a: 0.084, b: 0.03, theta,
      thickness: 0.006, lift: 0.0008, surfaceY,
    }), M('slashDark'));
    addMesh(g, makeSurfaceLens({
      x0, z0: 0, a: 0.077, b: 0.023, theta,
      thickness: 0.015, lift: 0.0024, surfaceY,
    }), M('crumbLight'));
  }

  g.userData.crust = body;
  return finalize(g, 'loaf');
}
