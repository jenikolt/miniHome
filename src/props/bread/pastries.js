/**
 * props/bread/pastries.js — багет, круассан, синнабоны, булочки и противень,
 * крендель с солью и открытый пирог с решёткой.
 * Публичные экспорты реэкспортирует корневой props-bread.js.
 */

import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { TAU, clamp, smoothstep, mulberry32 } from './textures.js';
import {
  M, makeGroup, addMesh, cachedGeometry, latheGeometry, createPlate,
  organicLathe, mergeGeoms, curve3, makeSurfaceLens, bentBoxGeometry, finalize, lerpProfileY,
} from './core.js';

/* ---------- 5.3. Багет ---------- */

const BAG_R = 0.061;
const BAG_RY = 0.0567;

/**
 * createBaguette(opts) — багет вдоль X, длина ≈1.05, d≈0.13, 5 диагональных
 * надрезов с «ушами»; слегка сужается к концам. Origin — центр основания.
 *
 * @param {Object} [opts]
 * @param {number} [opts.length=1.05] — длина вдоль X (0.5…1.4).
 * @param {boolean} [opts.flour=true] — мучная пудра.
 * @param {number} [opts.seed=1] — вариант формы.
 * @returns {THREE.Group} group.userData: { kind, prop, size, slashes }
 */
export function createBaguette(opts) {
  const o = opts || {};
  const L = clamp(o.length === undefined ? 1.05 : Number(o.length) || 1.05, 0.5, 1.4);
  const flour = o.flour !== false;
  const seed = o.seed === undefined ? 1 : Number(o.seed) || 1;
  const g = makeGroup('baguette');
  const half = L / 2;
  const taperAt = (x) => 1 - 0.11 * Math.pow(Math.min(1, Math.abs(x) / Math.max(0.05, half - BAG_R)), 2);

  const bodyGeom = cachedGeometry('baguetteBody:' + L.toFixed(3) + ':' + seed, () => {
    const cap = new THREE.CapsuleGeometry(BAG_R, Math.max(0.05, L - 2 * BAG_R), 10, 28);
    cap.rotateZ(Math.PI / 2);
    cap.scale(1, 0.93, 1);
    cap.translate(0, BAG_RY, 0);
    const p = cap.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i);
      const y = p.getY(i);
      const z = p.getZ(i);
      const f = taperAt(x);
      const wob = 1 + 0.018 * Math.sin(x * 11 + seed * 1.9) * Math.cos(z * 24 + seed);
      p.setY(i, BAG_RY + (y - BAG_RY) * f * wob);
      p.setZ(i, z * f * wob);
    }
    cap.computeVertexNormals();
    return cap;
  });
  const body = addMesh(g, bodyGeom, M(flour ? 'crustFlour' : 'crust'), { name: 'baguetteCrust' });

  const surfaceY = (x, z) => {
    const f = taperAt(x);
    const t = clamp(z / (BAG_R * f), -1, 1);
    return BAG_RY + BAG_RY * f * Math.sqrt(Math.max(0, 1 - t * t));
  };

  const slashGroup = makeGroup('baguetteSlashes');
  const k = L / 1.05;
  const xs = [-0.34, -0.17, 0, 0.17, 0.34];
  for (let i = 0; i < xs.length; i++) {
    const x0 = xs[i] * k;
    const theta = 0.82 + 0.05 * Math.sin(i * 1.7 + seed);
    addMesh(slashGroup, makeSurfaceLens({
      x0, z0: 0.002 * Math.sin(i * 2.1), a: 0.066 * Math.max(0.65, k), b: 0.027, theta,
      thickness: 0.006, lift: 0.0008, surfaceY,
    }), M('slashDark'));
    addMesh(slashGroup, makeSurfaceLens({
      x0, z0: 0.002 * Math.sin(i * 2.1), a: 0.06 * Math.max(0.65, k), b: 0.02, theta,
      thickness: 0.014, lift: 0.0024, surfaceY,
    }), M('crumbLight'));
  }
  g.add(slashGroup);

  g.userData.crust = body;
  g.userData.slashes = slashGroup;
  return finalize(g, 'baguette');
}

/* ---------- 5.4. Круассан ---------- */

/**
 * createCroissant(opts) — круассан ~0.34 x 0.12 x 0.19: 11 перекрывающихся
 * сегментов-«слоёв» по дуге, концы-рожки загнуты вперёд (+z). Origin — центр основания.
 *
 * @param {Object} [opts]
 * @param {number} [opts.seed=1] — вариант изгиба.
 * @returns {THREE.Group}
 */
export function createCroissant(opts) {
  const o = opts || {};
  const seed = o.seed === undefined ? 1 : Number(o.seed) || 1;
  const g = makeGroup('croissant');
  const sphereGeom = cachedGeometry('croissantLobe', () => new THREE.SphereGeometry(1, 22, 16));
  const R = 0.165;
  const cz = 0.125;
  const thetaMax = 1.15;
  const N = 11;
  const mat = M('croissant');

  for (let i = 0; i < N; i++) {
    const t = -1 + (2 * i) / (N - 1);
    const phi = Math.PI + t * thetaMax;
    const s0 = 0.33 + 0.67 * Math.pow(Math.max(0, Math.cos((t * Math.PI) / 2)), 0.8);
    const alt = 1 + (i % 2 ? 0.055 : -0.018);
    const s = s0 * alt;
    const ry = 0.06 * s;
    const rx = 0.05 * s;
    const rz = 0.055 * s;
    const x = R * Math.sin(phi);
    const z = cz + R * Math.cos(phi);
    const wob = 1 + 0.03 * Math.sin(i * 2.3 + seed * 1.1);
    addMesh(g, sphereGeom, mat, {
      position: [x, ry * 0.97, z],
      rotation: [0, phi, 0],
      scale: [rx * wob, ry, rz * wob],
      name: 'croissantLobe' + i,
    });
  }

  return finalize(g, 'croissant');
}

/* ---------- 5.5. Синнабон с глазурью ---------- */

const CINN_TURNS = 2.4;
const cinnR = (t) => 0.012 + 0.072 * t;
const cinnA = (t) => 0.6 + t * CINN_TURNS * TAU;
const cinnY = (t) => 0.036 + 0.014 * t;

function cinnSpiralCurve(t0, t1, n, yOff, aOff) {
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const t = t0 + (t1 - t0) * (i / n);
    const r = cinnR(t);
    const a = cinnA(t) + (aOff || 0);
    pts.push([Math.cos(a) * r, cinnY(t) + (yOff || 0), Math.sin(a) * r]);
  }
  return curve3(pts, false);
}

const cinnDoughCurve = () => {
  if (!cinnDoughCurve._c) cinnDoughCurve._c = cinnSpiralCurve(0, 1, 110, 0, 0);
  return cinnDoughCurve._c;
};
const cinnCinnamonCurve = () => {
  if (!cinnCinnamonCurve._c) cinnCinnamonCurve._c = cinnSpiralCurve(0.05, 0.97, 100, 0.021, 0.03);
  return cinnCinnamonCurve._c;
};
const cinnGlazeCurve = () => {
  if (!cinnGlazeCurve._c) {
    const pts = [];
    for (let i = 0; i <= 104; i++) {
      const t = 0.02 + 0.94 * (i / 104);
      const r = cinnR(t) - 0.001;
      const a = cinnA(t) + 0.42;
      const y = cinnY(t) + 0.026 + 0.0022 * Math.sin(t * TAU * 4);
      pts.push([Math.cos(a) * r, y, Math.sin(a) * r]);
    }
    cinnGlazeCurve._c = curve3(pts, false);
  }
  return cinnGlazeCurve._c;
};

/**
 * createCinnamonRoll(opts) — синнабон d≈0.21, h≈0.09: спираль теста, тёмная
 * коричная линия и спираль из белой глазури. Origin — центр основания.
 *
 * @param {Object} [opts]
 * @param {boolean} [opts.glaze=true] — поливать ли глазурью.
 * @param {number} [opts.seed=1] — поворот спирали.
 * @returns {THREE.Group} group.userData: { kind, prop, size, glazeSpiral }
 */
export function createCinnamonRoll(opts) {
  const o = opts || {};
  const glazeOn = o.glaze !== false;
  const seed = o.seed === undefined ? 1 : Number(o.seed) || 1;
  const g = makeGroup('cinnamonRoll');

  addMesh(g, cachedGeometry('cinnBase', () => new THREE.CylinderGeometry(0.094, 0.102, 0.032, 40)), M('crust'), {
    position: [0, 0.016, 0], name: 'cinnBase',
  });

  const doughTube = cachedGeometry('cinnDoughTube', () =>
    new THREE.TubeGeometry(cinnDoughCurve(), 140, 0.022, 12, false));
  addMesh(g, doughTube, M('crust'), { name: 'cinnDoughSpiral' });

  const cinnTube = cachedGeometry('cinnCinnamonTube', () =>
    new THREE.TubeGeometry(cinnCinnamonCurve(), 120, 0.0048, 6, false));
  addMesh(g, cinnTube, M('cinnamon'), { name: 'cinnCinnamonLine' });

  let glazeMesh = null;
  if (glazeOn) {
    const glazeTube = cachedGeometry('cinnGlazeTube', () =>
      new THREE.TubeGeometry(cinnGlazeCurve(), 130, 0.0085, 8, false));
    glazeMesh = addMesh(g, glazeTube, M('glaze'), { name: 'cinnGlazeSpiral' });
  }

  if (seed % 2 === 0) g.rotation.y = 0.35 * seed;
  g.userData.glazeSpiral = glazeMesh;
  return finalize(g, 'cinnamonRoll');
}

/* ---------- 5.6. Три синнабона на керамической тарелке ---------- */

/**
 * createCinnamonRolls(opts) — 3 синнабона на керамической тарелке d≈0.53, h≈0.12.
 * Origin — центр основания тарелки; «лицо» +z. Тарелка кремовая с терракотовым ободком,
 * на ней — капли глазури.
 *
 * @param {Object} [opts]
 * @param {number} [opts.seed=1] — раскладка/повороты.
 * @returns {THREE.Group}
 */
export function createCinnamonRolls(opts) {
  const o = opts || {};
  const seed = o.seed === undefined ? 1 : Number(o.seed) || 1;
  const g = makeGroup('cinnamonRolls');
  g.add(createPlate(0.263, 'ceramicCream', 'terracotta'));

  const spots = [
    { x: 0.0, z: 0.108, yaw: 0.35 },
    { x: -0.1, z: -0.054, yaw: 1.9 },
    { x: 0.1, z: -0.054, yaw: 3.5 },
  ];
  for (let i = 0; i < spots.length; i++) {
    const roll = createCinnamonRoll({ seed: seed + i * 3 });
    roll.position.set(spots[i].x + 0.004 * Math.sin(seed + i * 2), 0.023, spots[i].z);
    roll.rotation.y = spots[i].yaw;
    g.add(roll);
  }

  // капли глазури на тарелке
  const dropGeom = cachedGeometry('glazeDrop', () => new THREE.SphereGeometry(1, 12, 8));
  const drops = [
    [0.0, 0.015, 0.016],
    [-0.155, 0.02, 0.012],
    [0.155, 0.02, 0.012],
    [0.0, -0.06, 0.011],
  ];
  for (const d of drops) {
    addMesh(g, dropGeom, M('glaze'), {
      position: [d[0], 0.027, d[1]],
      scale: [d[2], 0.004, d[2] * 0.82],
      name: 'glazeDrop',
    });
  }

  return finalize(g, 'cinnamonRolls');
}

/* ---------- 5.7. Круглая булочка с кунжутом ---------- */

const BUN_PROFILE = [
  [0, 0], [0.07, 0], [0.098, 0.003], [0.113, 0.012], [0.121, 0.03], [0.122, 0.052],
  [0.117, 0.076], [0.105, 0.098], [0.085, 0.116], [0.058, 0.128], [0.028, 0.134], [0, 0.135],
];
const BUN_TOP = [
  [0, 0.135], [0.028, 0.134], [0.058, 0.128], [0.085, 0.116], [0.105, 0.098],
  [0.117, 0.076], [0.122, 0.052], [0.121, 0.03], [0.113, 0.012],
];

function bunSurfaceY(r) {
  return lerpProfileY(BUN_TOP, r);
}

/**
 * createBun(opts) — круглая булочка d≈0.24, h≈0.14; по умолчанию с кунжутом.
 * Origin — центр основания.
 *
 * @param {Object} [opts]
 * @param {boolean} [opts.sesame=true] — кунжутная посыпка (один merged-меш).
 * @param {number} [opts.seeds=16] — число семечек.
 * @param {number} [opts.seed=1] — раскладка кунжута и форма.
 * @param {boolean} [opts.flour=false] — мучная корочка.
 * @returns {THREE.Group}
 */
export function createBun(opts) {
  const o = opts || {};
  const seed = o.seed === undefined ? 1 : Number(o.seed) || 1;
  const sesame = o.sesame !== false;
  const seeds = o.seeds === undefined ? 16 : Math.max(0, o.seeds | 0);
  const flour = !!o.flour;
  const g = makeGroup('bun');

  const bodyGeom = cachedGeometry('bunBody:' + seed, () =>
    organicLathe(latheGeometry(BUN_PROFILE, 48), seed, 0.018));
  addMesh(g, bodyGeom, M(flour ? 'crustFlour' : 'crust'), { name: 'bunCrust' });

  if (sesame && seeds > 0) {
    const rnd = mulberry32(seed * 131 + 17);
    const unit = cachedGeometry('sesameUnit', () => new THREE.SphereGeometry(1, 8, 6));
    const parts = [];
    const up = new THREE.Vector3(0, 1, 0);
    const q = new THREE.Quaternion();
    const yawQ = new THREE.Quaternion();
    const mtx = new THREE.Matrix4();
    for (let i = 0; i < seeds; i++) {
      const rr = 0.012 + Math.sqrt(rnd()) * 0.086;
      const ang = rnd() * TAU;
      const x = Math.cos(ang) * rr;
      const z = Math.sin(ang) * rr;
      const r0 = Math.max(0.001, rr - 0.004);
      const r1 = Math.min(0.118, rr + 0.004);
      const slope = (bunSurfaceY(r1) - bunSurfaceY(r0)) / (r1 - r0);
      const n = new THREE.Vector3(-slope * Math.cos(ang), 1, -slope * Math.sin(ang)).normalize();
      const align = new THREE.Quaternion().setFromUnitVectors(up, n);
      yawQ.setFromAxisAngle(up, rnd() * TAU);
      q.copy(align).multiply(yawQ);
      const seedLen = 0.0085 + rnd() * 0.004;
      const seedW = 0.004 + rnd() * 0.0012;
      const seedT = 0.0026 + rnd() * 0.0008;
      const part = unit.clone();
      mtx.compose(
        new THREE.Vector3(x, bunSurfaceY(rr) - 0.0006, z),
        q,
        new THREE.Vector3(seedW, seedT, seedLen)
      );
      part.applyMatrix4(mtx);
      parts.push(part);
    }
    const merged = mergeGeoms(parts);
    addMesh(g, merged, M('sesame'), { name: 'bunSesame' });
  }

  return finalize(g, 'bun');
}

/* ---------- 5.8. Противень с 6 булочками ---------- */

/**
 * createBunTray(opts) — противень ~0.85 x 0.58 с пергаментом и 6 булочками (2 x 3),
 * h≈0.17. Origin — центр основания противня, «лицо» +z.
 *
 * @param {Object} [opts]
 * @param {boolean} [opts.sesame=true] — кунжут на булочках.
 * @param {number} [opts.seeds=14] — семечек на булочку.
 * @param {number} [opts.seed=1] — раскладка.
 * @returns {THREE.Group}
 */
export function createBunTray(opts) {
  const o = opts || {};
  const seed = o.seed === undefined ? 1 : Number(o.seed) || 1;
  const sesame = o.sesame !== false;
  const seeds = o.seeds === undefined ? 14 : o.seeds;
  const g = makeGroup('bunTray');
  const steel = M('steel');

  // поддон и бортики
  addMesh(g, cachedGeometry('trayFloor', () => new RoundedBoxGeometry(0.83, 0.02, 0.56, 3, 0.008)), steel, {
    position: [0, 0.011, 0], name: 'trayFloor',
  });
  const rimLong = cachedGeometry('trayRimLong', () => new RoundedBoxGeometry(0.85, 0.034, 0.022, 3, 0.008));
  const rimShort = cachedGeometry('trayRimShort', () => new RoundedBoxGeometry(0.022, 0.034, 0.536, 3, 0.008));
  addMesh(g, rimLong, steel, { position: [0, 0.024, 0.279] });
  addMesh(g, rimLong, steel, { position: [0, 0.024, -0.279] });
  addMesh(g, rimShort, steel, { position: [0.414, 0.024, 0] });
  addMesh(g, rimShort, steel, { position: [-0.414, 0.024, 0] });

  // пергаментный лист с волнистыми приподнятыми краями
  const parchmentGeom = cachedGeometry('trayParchment', () => {
    const pg = new THREE.PlaneGeometry(0.79, 0.5, 26, 18);
    pg.rotateX(-Math.PI / 2);
    const p = pg.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i);
      const z = p.getZ(i);
      let y = 0.0015 * Math.sin(x * 30 + 0.7) * Math.cos(z * 23) + 0.0008 * Math.sin(z * 37 + x * 9);
      const edge = Math.max(Math.abs(x) / 0.395, Math.abs(z) / 0.25);
      y += 0.012 * Math.pow(smoothstep(0.82, 1.0, edge), 1.4);
      p.setY(i, y);
    }
    pg.computeVertexNormals();
    return pg;
  });
  addMesh(g, parchmentGeom, M('parchment'), { position: [0, 0.0215, 0], rotation: [0, 0.028, 0], name: 'trayParchment' });

  const rnd = mulberry32(seed * 733 + 41);
  const xs = [-0.255, 0, 0.255];
  const zs = [-0.125, 0.125];
  for (let j = 0; j < zs.length; j++) {
    for (let i = 0; i < xs.length; i++) {
      const idx = j * 3 + i;
      const bun = createBun({ seed: seed * 10 + idx * 7 + 1, sesame, seeds, flour: false });
      bun.position.set(
        xs[i] + (rnd() - 0.5) * 0.012,
        0.023,
        zs[j] + (rnd() - 0.5) * 0.01
      );
      bun.rotation.y = rnd() * TAU;
      const sc = 0.94 + rnd() * 0.06;
      bun.scale.setScalar(sc);
      g.add(bun);
    }
  }

  return finalize(g, 'bunTray');
}

/* ---------- 5.9. Крендель с солью ---------- */

// Классический крендель: два верхних «ушка»-дужки, V-образное перекрестие,
// нижняя петля-«брюхо» и два подвернутых хвостика у плеч. Один непрерывный жгут.
const PRETZEL_PATH = [
  // левый хвостик → левое плечо
  [-0.16, 0.026, 0.101], [-0.146, 0.028, 0.087], [-0.128, 0.028, 0.072],
  // левая ветвь V-перекрестия → вершина → правая ветвь
  [-0.085, 0.028, 0.071], [-0.045, 0.03, 0.046], [0.0, 0.032, 0.002],
  [0.045, 0.03, 0.046], [0.085, 0.028, 0.071], [0.128, 0.028, 0.072],
  // правое плечо → правая дужка вверх → верхняя выемка
  [0.158, 0.028, 0.036], [0.172, 0.028, -0.015], [0.166, 0.028, -0.07],
  [0.13, 0.028, -0.112], [0.08, 0.028, -0.136], [0.03, 0.028, -0.125],
  [0.0, 0.028, -0.098],
  // левая дужка вниз → левое плечо
  [-0.03, 0.028, -0.125], [-0.08, 0.028, -0.136], [-0.13, 0.028, -0.112],
  [-0.166, 0.028, -0.07], [-0.172, 0.028, -0.015], [-0.158, 0.028, 0.036],
  [-0.128, 0.028, 0.072],
  // нижняя петля-«брюхо»
  [-0.112, 0.028, 0.1], [-0.075, 0.028, 0.124], [-0.035, 0.028, 0.134],
  [0.0, 0.028, 0.137], [0.035, 0.028, 0.134], [0.075, 0.028, 0.124],
  [0.112, 0.028, 0.1], [0.128, 0.028, 0.072],
  // правый хвостик
  [0.146, 0.028, 0.087], [0.16, 0.026, 0.101],
];

const PRETZEL_RADIUS = 0.0235;

function pretzelRadiusFactor(t) {
  const ends = 0.62 + 0.38 * smoothstep(0, 0.14, Math.min(t, 1 - t));
  // «брюхо» — нижняя петля (t≈0.86 по длине жгута)
  const belly = 1 + 0.2 * Math.exp(-Math.pow((t - 0.86) / 0.12, 2));
  return ends * belly;
}

const pretzelCurve = () => {
  if (!pretzelCurve._c) pretzelCurve._c = curve3(PRETZEL_PATH, false);
  return pretzelCurve._c;
};

/**
 * createPretzel(opts) — крендель ~0.38 x 0.09 x 0.29: два верхних «ушка»-дужки,
 * V-образное перекрестие, нижняя петля-«брюхо» и хвостики у плеч; один непрерывный
 * жгут с утолщением-«брюхом», глянцевая тёмная корочка и соль. Origin — центр основания.
 *
 * @param {Object} [opts]
 * @param {boolean} [opts.salt=true] — кристаллы соли (merged-меш).
 * @param {number} [opts.seed=1] — раскладка соли.
 * @returns {THREE.Group} group.userData: { kind, prop, size, salt }
 */
export function createPretzel(opts) {
  const o = opts || {};
  const seed = o.seed === undefined ? 1 : Number(o.seed) || 1;
  const withSalt = o.salt !== false;
  const g = makeGroup('pretzel');
  const curve = pretzelCurve();

  const tubeGeom = cachedGeometry('pretzelTube', () => {
    const tubular = 210;
    const radial = 12;
    const tg = new THREE.TubeGeometry(curve, tubular, PRETZEL_RADIUS, radial, false);
    const pos = tg.attributes.position;
    const c = new THREE.Vector3();
    for (let i = 0; i <= tubular; i++) {
      const t = i / tubular;
      curve.getPointAt(t, c);
      const f = pretzelRadiusFactor(t);
      for (let j = 0; j <= radial; j++) {
        const idx = i * (radial + 1) + j;
        pos.setXYZ(
          idx,
          c.x + (pos.getX(idx) - c.x) * f,
          c.y + (pos.getY(idx) - c.y) * f,
          c.z + (pos.getZ(idx) - c.z) * f
        );
      }
    }
    tg.computeVertexNormals();
    return tg;
  });
  const body = addMesh(g, tubeGeom, M('pretzel'), { name: 'pretzelDough' });

  let saltMesh = null;
  if (withSalt) {
    const rnd = mulberry32(seed * 71 + 5);
    const parts = [];
    const p = new THREE.Vector3();
    const tan = new THREE.Vector3();
    const up = new THREE.Vector3(0, 1, 0);
    const nrm = new THREE.Vector3();
    const bin = new THREE.Vector3();
    for (let i = 0; i < 46; i++) {
      const t = 0.035 + rnd() * 0.93;
      curve.getPointAt(t, p);
      curve.getTangentAt(t, tan);
      nrm.copy(up).addScaledVector(tan, -up.dot(tan)).normalize();
      bin.crossVectors(tan, nrm).normalize();
      const rad = PRETZEL_RADIUS * pretzelRadiusFactor(t);
      const ang = (rnd() - 0.5) * 1.5;
      const along = (rnd() - 0.5) * 0.09;
      const sx = p.x + nrm.x * rad * Math.cos(ang) * 1.02 + bin.x * rad * Math.sin(ang) * 1.02 + tan.x * along;
      const sy = p.y + nrm.y * rad * Math.cos(ang) * 1.02 + bin.y * rad * Math.sin(ang) * 1.02 + tan.y * along;
      const sz = p.z + nrm.z * rad * Math.cos(ang) * 1.02 + bin.z * rad * Math.sin(ang) * 1.02 + tan.z * along;
      const cw = 0.007 + rnd() * 0.005;
      const chh = 0.003 + rnd() * 0.002;
      const cd = 0.007 + rnd() * 0.005;
      const b = new THREE.BoxGeometry(cw, chh, cd);
      const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(
        (rnd() - 0.5) * 0.8, rnd() * TAU, (rnd() - 0.5) * 0.8
      ));
      m.setPosition(sx, sy, sz);
      b.applyMatrix4(m);
      parts.push(b);
    }
    const merged = mergeGeoms(parts);
    saltMesh = addMesh(g, merged, M('salt'), { name: 'pretzelSalt' });
  }

  g.userData.salt = saltMesh;
  return finalize(g, 'pretzel');
}

/* ================================================================== */
/*  6. Пирог с решёткой и клош                                          */
/* ================================================================== */

const PIE_DISH_PROFILE = [
  [0, 0], [0.135, 0], [0.16, 0.004], [0.196, 0.02], [0.232, 0.05], [0.255, 0.078],
  [0.263, 0.088], [0.263, 0.097], [0.252, 0.098], [0.24, 0.089], [0.228, 0.068],
  [0.208, 0.044], [0.17, 0.03], [0.13, 0.026], [0, 0.026],
];

/**
 * createPie(opts) — открытый пирог с решёткой в керамической форме d≈0.53, h≈0.12.
 * Терракотовая форма, начинка (яблоко/ягоды), 5+5 плетёных полосок теста с
 * чередованием «сверху/снизу», фигурный бортик-косичка. Origin — центр основания.
 *
 * @param {Object} [opts]
 * @param {'apple'|'berry'} [opts.filling='apple'] — начинка.
 * @returns {THREE.Group}
 */
export function createPie(opts) {
  const o = opts || {};
  const filling = o.filling === 'berry' ? 'berry' : 'apple';
  const g = makeGroup('pie');

  addMesh(g, cachedGeometry('pieDish', () => latheGeometry(PIE_DISH_PROFILE, 64)), M('terracotta'), {
    name: 'pieDish',
  });
  addMesh(g, cachedGeometry('pieCrustBase', () => new THREE.CylinderGeometry(0.222, 0.222, 0.012, 44)),
    M('crustFlour'), { position: [0, 0.032, 0], name: 'pieCrustBase' });

  const fillingMat = M(filling === 'berry' ? 'fillingBerry' : 'fillingApple');
  addMesh(g, cachedGeometry('pieFillingBase', () => new THREE.CylinderGeometry(0.215, 0.215, 0.024, 44)),
    fillingMat, { position: [0, 0.05, 0], name: 'pieFilling' });
  addMesh(g, cachedGeometry('pieFillingDome', () => new THREE.SphereGeometry(1, 40, 20)), fillingMat, {
    position: [0, 0.06, 0], scale: [0.208, 0.038, 0.208], name: 'pieFillingDome',
  });

  // фигурный бортик-косичка
  const ringGeom = cachedGeometry('pieRing', () => {
    const tg = new THREE.TorusGeometry(0.225, 0.022, 12, 96);
    tg.rotateX(Math.PI / 2);
    const p = tg.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i);
      const z = p.getZ(i);
      const rr = Math.hypot(x, z);
      if (rr < 1e-4) continue;
      const th = Math.atan2(z, x);
      const k = 1 + 0.03 * Math.sin(th * 26);
      p.setX(i, x * k);
      p.setZ(i, z * k);
    }
    tg.computeVertexNormals();
    return tg;
  });
  addMesh(g, ringGeom, M('crustFlour'), { position: [0, 0.097, 0], name: 'pieCrimpedEdge' });

  // решётка: 5 полос вдоль X и 5 вдоль Z, волнистые, с плетением over/under
  const A = 0.008;
  const STEP = 0.078;
  for (const dir of ['x', 'z']) {
    for (let i = 0; i < 5; i++) {
      const off = (i - 2) * STEP;
      const L = 2 * Math.sqrt(Math.max(0.004, 0.232 * 0.232 - off * off)) + 0.016;
      const waveSign = (dir === 'x' ? 1 : -1) * (i % 2 === 0 ? 1 : -1) * A;
      const geom = cachedGeometry('pieStrip:' + dir + ':' + i, () => bentBoxGeometry(
        L, 0.014, 0.034, 3, 0.006,
        (x) => 0.012 * (1 - Math.pow(x / (L / 2), 2)) + waveSign * Math.cos((x / STEP) * Math.PI)
      ));
      if (dir === 'x') {
        addMesh(g, geom, M('crustFlour'), { position: [0, 0.077, off], name: 'pieLatticeX' });
      } else {
        addMesh(g, geom, M('crustFlour'), {
          position: [off, 0.077, 0], rotation: [0, Math.PI / 2, 0], name: 'pieLatticeZ',
        });
      }
    }
  }

  // лёгкая карамельная крошка на решётке
  const crumbRnd = mulberry32(filling === 'berry' ? 411 : 217);
  const crumbGeom = cachedGeometry('pieCrumb', () => new THREE.SphereGeometry(1, 8, 6));
  for (let i = 0; i < 14; i++) {
    const a = crumbRnd() * TAU;
    const rr = 0.03 + crumbRnd() * 0.16;
    const xx = Math.cos(a) * rr;
    const zz = Math.sin(a) * rr;
    addMesh(g, crumbGeom, M(filling === 'berry' ? 'slashDark' : 'crumb'), {
      position: [xx, 0.098 + 0.012 * (1 - Math.pow(rr / 0.21, 2)) + crumbRnd() * 0.004, zz],
      scale: [0.006 + crumbRnd() * 0.006, 0.004, 0.006 + crumbRnd() * 0.005],
      name: 'pieCrumb',
    });
  }

  return finalize(g, 'pie');
}
