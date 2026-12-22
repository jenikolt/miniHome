/**
 * props/kitchen/props-plants-cat.js — растения, пучок трав, медная сковорода
 * и спящая кошка (4 публичных пропса + helper-ы листьев/геометрии кошки).
 * Часть разбиения props-kitchen.js.
 */

import * as THREE from 'three';
import {
  TAU, mulberry32, smoothstep, geometry, addMesh, propGroup, rboxGeo, cylinderGeo, sphereGeo,
  torusGeo, latheGeo, capsuleGeo, extrudeGeo, tubeGeo, material,
} from './core.js';
import { M, addHangingTag } from './materials.js';

/* ---------- растения ---------- */

export function leafMeshAt(parent, x, y, z, yaw, droop, length, width, thickness, mat, twist = 0) {
  const holder = new THREE.Group();
  holder.position.set(x, y, z);
  holder.rotation.y = yaw;
  parent.add(holder);
  const leaf = addMesh(holder, geometry('leaf-oval', () => new THREE.SphereGeometry(1, 14, 8)), mat, {
    pos: [0, 0, length * 0.46],
    rot: [droop, twist, 0],
    scale: [width * 0.5, thickness * 0.5, length * 0.5],
  });
  return holder;
}

export function potSaucer(radius, mat) {
  const r = radius;
  const pts = [
    [0.0, 0.002], [r * 0.6, 0.002], [r * 0.82, 0.003], [r * 0.93, 0.007], [r * 0.99, 0.014], [r, 0.02],
    [r * 0.985, 0.025], [r * 0.94, 0.022], [r * 0.86, 0.014], [r * 0.72, 0.009], [r * 0.45, 0.006], [0.0, 0.006],
  ];
  return latheGeo('saucer:' + radius.toFixed(3), pts, 36);
}

/**
 * Растение в терракотовом или керамическом горшке на блюдце.
 * Origin — центр основания (y = 0), «лицо» +Z.
 * @param {{kind?: 'basil'|'lavender'|'ivy'|'wheat'}} [options]
 * @returns {THREE.Group} d ~0.32; h: basil ~0.48, lavender ~0.59, ivy ~0.39, wheat ~0.61
 */
export function createPlantPot(options = {}) {
  const kind = ['basil', 'lavender', 'ivy', 'wheat'].includes(options.kind) ? options.kind : 'basil';
  const m = M();
  const g = propGroup('PlantPot', 'kitchen-prop');
  g.userData.kind = kind;

  // блюдце
  addMesh(g, potSaucer(0.165, m.terracotta), m.terracotta, { name: 'pot-saucer' });

  const potGroup = new THREE.Group();
  potGroup.name = 'plant-pot';
  g.add(potGroup);
  g.userData.pot = potGroup;

  const potMat = kind === 'lavender' ? m.ceramicSage : kind === 'ivy' ? m.ceramicCream : m.terracotta;
  const rimMat = kind === 'ivy' ? m.ceramicTerracotta : potMat;
  const POT_Y = 0.012;
  const potPts = [
    [0.0, 0.0], [0.076, 0.0], [0.094, 0.004], [0.108, 0.022], [0.122, 0.07], [0.135, 0.13],
    [0.145, 0.19], [0.15, 0.225], [0.155, 0.237], [0.155, 0.247], [0.148, 0.253], [0.138, 0.25],
    [0.132, 0.238], [0.128, 0.22], [0.118, 0.17], [0.105, 0.11], [0.09, 0.07], [0.06, 0.055], [0.0, 0.052],
  ];
  addMesh(potGroup, latheGeo('pot-body-' + kind, potPts, 44), potMat, { pos: [0, POT_Y, 0] });
  addMesh(potGroup, torusGeo(0.15, 0.009, 10, 44), rimMat, { pos: [0, POT_Y + 0.242, 0], rot: [Math.PI / 2, 0, 0] });
  if (kind === 'terracotta' || kind === 'basil' || kind === 'wheat') {
    addMesh(potGroup, torusGeo(0.143, 0.005, 8, 44), m.terracottaDark, { pos: [0, POT_Y + 0.214, 0], rot: [Math.PI / 2, 0, 0], castShadow: false });
    addMesh(potGroup, torusGeo(0.128, 0.004, 8, 44), m.terracottaLight, { pos: [0, POT_Y + 0.15, 0], rot: [Math.PI / 2, 0, 0], castShadow: false });
  } else if (kind === 'lavender') {
    addMesh(potGroup, torusGeo(0.141, 0.004, 8, 44), m.ceramicCream, { pos: [0, POT_Y + 0.175, 0], rot: [Math.PI / 2, 0, 0], castShadow: false });
    addMesh(potGroup, torusGeo(0.137, 0.0026, 8, 44), m.ceramicTerracotta, { pos: [0, POT_Y + 0.16, 0], rot: [Math.PI / 2, 0, 0], castShadow: false });
  } else {
    addMesh(potGroup, torusGeo(0.14, 0.005, 8, 44), m.ceramicTerracotta, { pos: [0, POT_Y + 0.175, 0], rot: [Math.PI / 2, 0, 0], castShadow: false });
  }
  // земля
  addMesh(potGroup, sphereGeo(1, 24, 12), m.soil, { pos: [0, POT_Y + 0.195, 0], scale: [0.126, 0.03, 0.126], name: 'pot-soil' });
  const rng = mulberry32(1010 + kind.length * 17);
  for (let i = 0; i < 5; i++) {
    const a = rng() * TAU;
    const r = rng() * 0.085;
    addMesh(potGroup, sphereGeo(0.006 + rng() * 0.005, 8, 6), m.terracottaLight, {
      pos: [Math.cos(a) * r, POT_Y + 0.215 + rng() * 0.004, Math.sin(a) * r],
      castShadow: false,
    });
  }

  const plant = new THREE.Group();
  plant.name = 'plant-' + kind;
  g.add(plant);
  g.userData.plant = plant;

  const baseY = 0.222;

  if (kind === 'basil') {
    const stems = [
      [[0.022, baseY, 0.01], [0.055, 0.325, 0.032], [0.088, 0.44, 0.05]],
      [[-0.028, baseY, 0.012], [-0.07, 0.33, 0.025], [-0.118, 0.445, 0.035]],
      [[0.004, baseY, -0.028], [0.008, 0.33, -0.068], [0.018, 0.46, -0.105]],
      [[-0.02, baseY, -0.014], [-0.048, 0.31, -0.052], [-0.072, 0.405, -0.086]],
      [[0.046, baseY, -0.02], [0.085, 0.305, -0.034], [0.126, 0.38, -0.05]],
    ];
    const mats = [m.leafBasil, m.leafGreen, m.leafLight];
    stems.forEach((pts, si) => {
      const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p[0], p[1], p[2])));
      addMesh(plant, new THREE.TubeGeometry(curve, 18, 0.0055, 6, false), m.stemGreen, { name: 'basil-stem' });
      const nodes = [0.34, 0.54, 0.72, 0.88];
      nodes.forEach((t, ni) => {
        const p = curve.getPointAt(t);
        const tan = curve.getTangentAt(t);
        const stemYaw = Math.atan2(tan.x, tan.z);
        for (const side of [-1, 1]) {
          const yaw = stemYaw + side * (1.25 + 0.18 * Math.sin(si * 2.1 + ni)) + (ni % 2 ? 0.25 : -0.15);
          const len = 0.062 + 0.016 * Math.sin(si * 1.7 + ni * 0.9 + (side > 0 ? 0.8 : 0));
          const droop = 0.34 + 0.14 * Math.sin(si + ni * 1.3 + side);
          leafMeshAt(plant, p.x, p.y, p.z, yaw, droop, len, len * 0.64, 0.009, mats[(si + ni + (side > 0 ? 1 : 0)) % 3], side * 0.18);
        }
      });
      // верхушечная пара листьев
      const top = curve.getPointAt(0.995);
      const tanTop = curve.getTangentAt(0.995);
      const yawTop = Math.atan2(tanTop.x, tanTop.z);
      for (const side of [-1, 1]) {
        leafMeshAt(plant, top.x, top.y, top.z, yawTop + side * 0.62, 0.3, 0.046, 0.03, 0.008, mats[(si + 1) % 3], side * 0.15);
      }
      addMesh(plant, sphereGeo(0.009, 8, 6), m.leafLight, { pos: [top.x, top.y + 0.01, top.z], scale: [1, 1.3, 1] });
    });
  } else if (kind === 'lavender') {
    const stems = [
      [[0.0, baseY, 0.0], [0.04, 0.34, 0.02], [0.085, 0.535, 0.035]],
      [[-0.012, baseY, 0.012], [-0.055, 0.35, 0.03], [-0.11, 0.555, 0.02]],
      [[0.01, baseY, -0.012], [0.01, 0.36, -0.055], [0.015, 0.57, -0.075]],
      [[-0.015, baseY, -0.01], [-0.04, 0.33, -0.05], [-0.075, 0.505, -0.08]],
      [[0.03, baseY, 0.02], [0.09, 0.33, 0.05], [0.135, 0.495, 0.06]],
      [[-0.03, baseY, 0.015], [-0.095, 0.32, 0.055], [-0.145, 0.47, 0.065]],
      [[0.0, baseY, -0.02], [0.035, 0.34, -0.085], [0.06, 0.52, -0.12]],
    ];
    const budMats = [m.lavenderFlower, m.lavenderFlowerLight, m.lavenderFlowerDark];
    stems.forEach((pts, si) => {
      const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p[0], p[1], p[2])));
      addMesh(plant, new THREE.TubeGeometry(curve, 20, 0.0042, 6, false), m.stemLavender, { name: 'lavender-stem' });
      // узкие листья в нижней части
      for (const t of [0.2, 0.33, 0.46]) {
        const p = curve.getPointAt(t);
        const tan = curve.getTangentAt(t);
        const yaw = Math.atan2(tan.x, tan.z);
        for (const side of [-1, 1]) {
          leafMeshAt(plant, p.x, p.y, p.z, yaw + side * 1.3, 0.55, 0.062, 0.012, 0.004, m.leafLavender, side * 0.2);
        }
      }
      // колосок из бутонов
      const spikeStart = 0.63;
      const nodes = 9;
      for (let i = 0; i < nodes; i++) {
        const t = spikeStart + (i / (nodes - 1)) * 0.34;
        const p = curve.getPointAt(t);
        const tan = curve.getTangentAt(t);
        const yaw = Math.atan2(tan.x, tan.z);
        for (let k = 0; k < 3; k++) {
          const a = yaw + k * (TAU / 3) + i * 0.9 + si * 0.6;
          const rr = 0.0105 * (1 - 0.25 * (i / nodes));
          addMesh(plant, sphereGeo(1, 10, 8), budMats[(i + k + si) % 3], {
            pos: [p.x + Math.sin(a) * rr, p.y, p.z + Math.cos(a) * rr],
            scale: [0.0105, 0.0155, 0.0105],
            rot: [0.3, a, 0.15],
          });
        }
      }
      const tip = curve.getPointAt(1);
      addMesh(plant, sphereGeo(1, 10, 8), m.lavenderFlowerLight, { pos: [tip.x, tip.y + 0.008, tip.z], scale: [0.009, 0.016, 0.009] });
    });
  } else if (kind === 'ivy') {
    const leafMats = [m.leafIvy, m.leafGreen, m.leafDark];
    const upright = [
      [[0.0, baseY, 0.0], [0.03, 0.31, 0.025], [0.065, 0.375, 0.05]],
      [[-0.01, baseY, 0.01], [-0.06, 0.3, 0.02], [-0.105, 0.36, 0.03]],
      [[0.01, baseY, -0.015], [0.015, 0.3, -0.055], [0.02, 0.385, -0.08]],
      [[-0.02, baseY, -0.01], [-0.055, 0.29, -0.05], [-0.075, 0.345, -0.08]],
    ];
    upright.forEach((pts, si) => {
      const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p[0], p[1], p[2])));
      addMesh(plant, new THREE.TubeGeometry(curve, 14, 0.0048, 6, false), m.stemIvy, { name: 'ivy-stem' });
      for (const t of [0.42, 0.68, 0.92]) {
        const p = curve.getPointAt(t);
        const tan = curve.getTangentAt(t);
        const yaw = Math.atan2(tan.x, tan.z);
        for (const side of [-1, 1]) {
          leafMeshAt(plant, p.x, p.y, p.z, yaw + side * 1.15, 0.42, 0.06, 0.052, 0.008, leafMats[(si + Math.round(t * 10) + (side > 0 ? 1 : 0)) % 3], side * 0.22);
        }
      }
    });
    // свисающие плети через край
    const trails = [
      [[0.02, baseY, 0.025], [0.085, 0.275, 0.115], [0.12, 0.245, 0.16], [0.115, 0.18, 0.185], [0.085, 0.115, 0.195], [0.04, 0.085, 0.18]],
      [[-0.02, baseY, 0.02], [-0.085, 0.27, 0.11], [-0.12, 0.24, 0.155], [-0.13, 0.17, 0.175], [-0.115, 0.11, 0.17], [-0.07, 0.078, 0.15]],
      [[0.055, baseY, -0.005], [0.13, 0.26, 0.015], [0.165, 0.225, 0.035], [0.175, 0.16, 0.04], [0.16, 0.1, 0.03]],
    ];
    trails.forEach((pts, si) => {
      const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p[0], p[1], p[2])));
      addMesh(plant, new THREE.TubeGeometry(curve, 26, 0.0046, 6, false), m.stemIvy, { name: 'ivy-trail' });
      for (let i = 0; i < 6; i++) {
        const t = 0.28 + i * 0.135;
        const p = curve.getPointAt(Math.min(1, t));
        const tan = curve.getTangentAt(Math.min(1, t));
        const yaw = Math.atan2(tan.x, tan.z);
        for (const side of [-1, 1]) {
          leafMeshAt(plant, p.x, p.y + 0.004, p.z, yaw + side * 1.25, 0.5, 0.056, 0.05, 0.008, leafMats[(si + i + (side > 0 ? 1 : 0)) % 3], side * 0.25);
        }
      }
      const tip = curve.getPointAt(1);
      leafMeshAt(plant, tip.x, tip.y, tip.z, 0.4 + si, 0.5, 0.05, 0.046, 0.008, m.leafLight);
    });
  } else {
    // пшеница (декоративная, сухая)
    const stems = [
      [[0.0, baseY, 0.0], [0.02, 0.35, -0.01], [0.04, 0.51, -0.02]],
      [[-0.015, baseY, 0.01], [-0.05, 0.36, 0.025], [-0.085, 0.535, 0.04]],
      [[0.012, baseY, 0.012], [0.045, 0.37, 0.03], [0.08, 0.525, 0.055]],
      [[-0.02, baseY, -0.012], [-0.04, 0.35, -0.045], [-0.065, 0.5, -0.075]],
      [[0.02, baseY, -0.018], [0.035, 0.36, -0.06], [0.05, 0.52, -0.09]],
      [[-0.008, baseY, 0.02], [-0.02, 0.37, 0.065], [-0.03, 0.49, 0.105]],
    ];
    const grainMats = [m.wheatGrain, m.wheatGrainDark];
    stems.forEach((pts, si) => {
      const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p[0], p[1], p[2])));
      addMesh(plant, new THREE.TubeGeometry(curve, 20, 0.0045, 6, false), m.stemWheat, { name: 'wheat-stem' });
      // длинные узкие листья
      for (const t of [0.24, 0.42]) {
        const p = curve.getPointAt(t);
        const tan = curve.getTangentAt(t);
        const yaw = Math.atan2(tan.x, tan.z);
        for (const side of [-1, 1]) {
          leafMeshAt(plant, p.x, p.y, p.z, yaw + side * 1.35, 0.46, 0.115, 0.013, 0.004, si % 2 ? m.leafSage : m.leafDried, side * 0.28);
        }
      }
      // колос
      const grains = 8;
      for (let i = 0; i < grains; i++) {
        const t = 0.68 + (i / (grains - 1)) * 0.3;
        const p = curve.getPointAt(t);
        const tan = curve.getTangentAt(t);
        const perp = new THREE.Vector3(tan.z, 0, -tan.x).normalize();
        for (const side of [-1, 1]) {
          const gx = p.x + perp.x * side * 0.011;
          const gz = p.z + perp.z * side * 0.011;
          const gy = p.y + 0.004;
          addMesh(plant, sphereGeo(1, 10, 8), grainMats[(i + si + (side > 0 ? 1 : 0)) % 2], {
            pos: [gx, gy, gz],
            scale: [0.0105, 0.021, 0.0115],
            rot: [0.1, Math.atan2(tan.x, tan.z), -side * 0.32],
          });
          addMesh(plant, cylinderGeo(0.0014, 0.002, 0.07, 5), m.wheatAwn, {
            pos: [gx + perp.x * side * 0.012, gy + 0.036, gz + perp.z * side * 0.012],
            rot: [side * 0.06, 0, -side * 0.42],
            castShadow: false,
          });
        }
      }
      const tip = curve.getPointAt(1);
      addMesh(plant, sphereGeo(1, 10, 8), m.wheatGrain, { pos: [tip.x, tip.y + 0.012, tip.z], scale: [0.009, 0.018, 0.009] });
      addMesh(plant, cylinderGeo(0.0014, 0.0018, 0.065, 5), m.wheatAwn, { pos: [tip.x, tip.y + 0.045, tip.z], rot: [0.05, 0, 0.05], castShadow: false });
    });
  }

  return g;
}

/* ============================================================================
 * 10. ЭКСПОРТЫ: ПУЧОК ТРАВ, МЕДНАЯ СКОВОРОДА, КОШКА
 * ========================================================================== */

/**
 * Подвесной пучок сушёных трав, перевязанный бечёвкой и льняной лентой, с биркой.
 * ПОДВЕСНОЙ: origin — точка подвеса (верх петли, y = 0); пучок уходит вниз до y ~ -0.44, лицо +Z.
 * @param {{kind?: 'sage'|'lavender'|'thyme'}} [options]
 * @returns {THREE.Group} h ~0.44, w ~0.24
 */
export function createHerbBundle(options = {}) {
  const kind = ['sage', 'lavender', 'thyme'].includes(options.kind) ? options.kind : 'sage';
  const m = M();
  const g = propGroup('HerbBundle', 'kitchen-prop');
  g.userData.kind = kind;
  g.userData.origin = 'suspension-top';

  const rng = mulberry32(kind === 'lavender' ? 1201 : kind === 'thyme' ? 1202 : 1203);

  // петля из бечёвки (верх в y = 0)
  addMesh(g, torusGeo(0.03, 0.0045, 8, 28), m.twine, { pos: [0, -0.031, 0], scale: [0.66, 1, 0.55], name: 'herb-loop' });
  // узел и обмотка
  addMesh(g, sphereGeo(0.015, 14, 10), m.twine, { pos: [0, -0.07, 0], scale: [1, 1.15, 0.85] });
  addMesh(g, torusGeo(0.024, 0.0065, 8, 28), m.twine, { pos: [0, -0.082, 0], rot: [Math.PI / 2, 0, 0], scale: [1, 1, 0.78] });
  addMesh(g, torusGeo(0.024, 0.0065, 8, 28), m.twine, { pos: [0, -0.094, 0], rot: [Math.PI / 2, 0, 0], scale: [1, 1, 0.74] });
  // терракотовая льняная ленточка
  addMesh(g, torusGeo(0.026, 0.0055, 8, 28), m.linenTerracotta, { pos: [0, -0.088, 0], rot: [Math.PI / 2, 0, 0], scale: [1, 1, 0.8], castShadow: false });
  // кончики ленты
  addMesh(g, tubeGeo([[0.02, -0.088, 0.022], [0.045, -0.115, 0.03], [0.05, -0.155, 0.03], [0.038, -0.185, 0.026]], 0.0055, 16, 6), m.linenTerracotta, { castShadow: false });
  addMesh(g, tubeGeo([[-0.018, -0.088, 0.022], [-0.04, -0.11, 0.03], [-0.05, -0.14, 0.028], [-0.045, -0.165, 0.022]], 0.0055, 16, 6), m.linenTerracotta, { castShadow: false });

  const stems = 11;
  for (let i = 0; i < stems; i++) {
    const az = (i / stems) * TAU + (rng() - 0.5) * 0.5;
    const spread = 0.075 + rng() * 0.05;
    const len = 0.27 + rng() * 0.085;
    const ex = Math.cos(az) * spread;
    const ez = Math.sin(az) * spread * 0.62;
    const ey = -0.09 - len;
    const mx = Math.cos(az) * spread * 0.42 + (rng() - 0.5) * 0.02;
    const mz = Math.sin(az) * spread * 0.3 * 0.62 + (rng() - 0.5) * 0.012;
    const my = -0.09 - len * 0.5;
    const bx = (rng() - 0.5) * 0.02;
    const bz = (rng() - 0.5) * 0.012;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(bx, -0.088, bz),
      new THREE.Vector3(mx, my, mz),
      new THREE.Vector3(ex, ey, ez),
    ]);
    addMesh(g, new THREE.TubeGeometry(curve, 16, 0.0036, 6, false), m.stemDried, { name: 'herb-stem' });

    if (kind === 'lavender') {
      // узкие листья внизу и сухие бутоны на верхушке
      for (const t of [0.3, 0.46, 0.6]) {
        const p = curve.getPointAt(t);
        const tan = curve.getTangentAt(t);
        const yaw = Math.atan2(tan.x, tan.z);
        for (const side of [-1, 1]) {
          leafMeshAt(g, p.x, p.y, p.z, yaw + side * 1.25, 0.55, 0.05, 0.011, 0.004, m.leafDried, side * 0.2);
        }
      }
      for (let k = 0; k < 7; k++) {
        const t = 0.68 + k * 0.05;
        const p = curve.getPointAt(Math.min(1, t));
        const a = k * 2.1 + i;
        const rr = 0.0085;
        const budMat = k % 3 === 0 ? m.driedFlower : k % 3 === 1 ? m.lavenderFlowerDark : m.leafDriedBrown;
        addMesh(g, sphereGeo(1, 8, 6), budMat, {
          pos: [p.x + Math.cos(a) * rr, p.y, p.z + Math.sin(a) * rr],
          scale: [0.009, 0.013, 0.009],
          rot: [0.3, a, 0.2],
        });
      }
      const tip = curve.getPointAt(1);
      addMesh(g, sphereGeo(1, 8, 6), m.driedFlower, { pos: [tip.x, tip.y - 0.004, tip.z], scale: [0.008, 0.014, 0.008] });
    } else if (kind === 'thyme') {
      // мелкие частые листочки и редкие сухие цветочки
      for (let k = 0; k < 9; k++) {
        const t = 0.28 + k * 0.08;
        const p = curve.getPointAt(Math.min(1, t));
        const tan = curve.getTangentAt(Math.min(1, t));
        const yaw = Math.atan2(tan.x, tan.z);
        for (const side of [-1, 1]) {
          const mat = (k + i + (side > 0 ? 1 : 0)) % 3 === 0 ? m.leafSage : (k + i) % 2 ? m.leafDried : m.leafSageLight;
          leafMeshAt(g, p.x, p.y, p.z, yaw + side * 1.35 + k * 0.2, 0.45, 0.027, 0.015, 0.0038, mat, side * 0.2);
        }
        if (k === 3 || k === 6) {
          addMesh(g, sphereGeo(0.0065, 8, 6), m.driedFlower, { pos: [p.x + 0.006, p.y + 0.006, p.z + 0.006], scale: [1, 0.8, 1] });
        }
      }
    } else {
      // шалфей: вытянутые сухие листья
      for (let k = 0; k < 6; k++) {
        const t = 0.3 + k * 0.115;
        const p = curve.getPointAt(Math.min(1, t));
        const tan = curve.getTangentAt(Math.min(1, t));
        const yaw = Math.atan2(tan.x, tan.z);
        for (const side of [-1, 1]) {
          const mat = (k + i + (side > 0 ? 1 : 0)) % 3 === 0 ? m.leafDriedBrown : (k + i) % 2 ? m.leafDried : m.leafSage;
          leafMeshAt(g, p.x, p.y, p.z, yaw + side * 1.28 + k * 0.12, 0.62 + 0.12 * Math.sin(k + i), 0.062 - k * 0.004, 0.028, 0.005, mat, side * 0.22);
        }
        if (k === 4 && i % 3 === 0) {
          addMesh(g, sphereGeo(0.007, 8, 6), m.driedFlower, { pos: [p.x, p.y + 0.004, p.z + 0.006], scale: [1, 1.2, 1] });
        }
      }
    }
  }

  // бирка на бечёвке
  addHangingTag(g, 0.06, -0.115, 0.018);

  return g;
}

/**
 * Медная сковорода с кованой фактурой и латунными заклёпками, подвесная.
 * Origin — центр сковороды (центр диска в плоскости XY); ручка направлена вверх (+Y),
 * «лицо» (внутренняя поверхность) в +Z. Толщина/глубина ~0.07 по Z.
 * @returns {THREE.Group} d ~0.40, полная высота ~0.66 (от y ~ -0.21 до y ~ +0.46)
 */
export function createCopperPan() {
  const m = M();
  const g = propGroup('CopperPan', 'kitchen-prop');
  g.userData.origin = 'pan-center';

  // внешняя (задняя) поверхность
  const outerPts = [
    [0.0, -0.07], [0.04, -0.068], [0.08, -0.058], [0.12, -0.044], [0.158, -0.026],
    [0.185, -0.012], [0.198, -0.002], [0.2, 0.004],
  ];
  addMesh(g, latheGeo('copper-pan-outer', outerPts, 52), m.copper, { rot: [Math.PI / 2, 0, 0], name: 'pan-outer' });

  // внутренняя поверхность
  const innerPts = [
    [0.197, 0.006], [0.19, 0.0], [0.174, -0.012], [0.14, -0.028], [0.1, -0.042],
    [0.06, -0.05], [0.02, -0.054], [0.0, -0.056],
  ];
  addMesh(g, latheGeo('copper-pan-inner', innerPts, 52), m.copperInner, { rot: [Math.PI / 2, 0, 0], name: 'pan-inner' });

  // бортик
  addMesh(g, torusGeo(0.199, 0.0085, 12, 56), m.copper, { pos: [0, 0, 0.0045], name: 'pan-rim' });
  // декоративная латунная обводка по бортику
  addMesh(g, torusGeo(0.199, 0.003, 8, 56), m.brass, { pos: [0, 0, 0.0125], castShadow: false });

  // ручка
  const handle = new THREE.Group();
  handle.name = 'pan-handle';
  handle.position.set(0, 0.185, 0.003);
  g.add(handle);
  // медная накладка на бортик
  addMesh(handle, rboxGeo(0.074, 0.048, 0.022, 0.01, 3), m.copper, { pos: [0, 0.008, 0] });
  // стержень ручки
  addMesh(handle, rboxGeo(0.05, 0.2, 0.016, 0.012, 4), m.copper, { pos: [0, 0.105, 0] });
  // округлое завершение
  addMesh(handle, sphereGeo(1, 16, 10), m.copper, { pos: [0, 0.207, 0], scale: [0.026, 0.03, 0.010] });
  // латунные заклёпки
  for (const sx of [-0.02, 0.02]) {
    addMesh(handle, sphereGeo(0.0085, 12, 8), m.brass, { pos: [sx, 0.018, 0.013], scale: [1, 1, 0.6] });
  }
  // латунное кольцо для подвеса
  const ring = addMesh(handle, torusGeo(0.022, 0.0055, 8, 30), m.brass, { pos: [0, 0.245, 0], name: 'pan-ring' });

  return g;
}

/* ---------- кошка ---------- */

export function catBodyGeometry() {
  return geometry('cat-body-geo', () => {
    // Поперечные сечения от крестца до загривка: X, низ, верх, дальний и ближний бок.
    // Две кривые с общим параметром дают непрерывный изгиб спины и шеи.
    const rings = [
      [-0.246, -0.010, -0.010,  0.032, 0.032], [-0.234, -0.057, 0.042, -0.030, 0.103],
      [-0.199, -0.088,  0.090, -0.090, 0.144], [-0.145, -0.103, 0.122, -0.143, 0.159],
      [-0.084, -0.103,  0.133, -0.177, 0.150], [-0.024, -0.100, 0.129, -0.187, 0.130],
      [ 0.033, -0.098,  0.119, -0.177, 0.105], [ 0.088, -0.100, 0.116, -0.151, 0.110],
      [ 0.143, -0.103,  0.110, -0.117, 0.128], [ 0.181, -0.100, 0.100, -0.078, 0.123],
      [ 0.222, -0.088,  0.086, -0.043, 0.113], [ 0.253, -0.064, 0.068, -0.018, 0.105],
      [ 0.275, -0.028,  0.042,  0.005, 0.087], [ 0.281,  0.009, 0.009,  0.044, 0.044],
    ];
    const profile = (a, b) => new THREE.CatmullRomCurve3(
      rings.map((r) => new THREE.Vector3(r[0], r[a], r[b])), false, 'catmullrom',
    );
    const spine = profile(1, 2), sides = profile(3, 4);
    const vertical = new THREE.Vector3(), lateral = new THREE.Vector3();
    const rows = (rings.length - 1) * 4, cols = 48;
    const geo = new THREE.SphereGeometry(1, cols, rows);
    const { position: pos, uv } = geo.attributes;
    const bell = (d, width) => Math.exp(-((d / width) ** 2));
    for (let j = 0; j <= rows; j++) {
      const t = 1 - j / rows;
      const { x, y: low, z: high } = spine.getPoint(t, vertical);
      const { y: far, z: near } = sides.getPoint(t, lateral);
      for (let k = 0; k <= cols; k++) {
        const i = j * (cols + 1) + k;
        const v = k / cols, up = -Math.cos(TAU * v), front = -Math.sin(TAU * v);
        // Округлое бедро и косая складка над подогнутой задней лапой.
        const thigh = 0.050 * bell(x + 0.110 + 0.04 * up, 0.104)
          + 0.069 * bell(x + 0.042, 0.085) * bell(up + 0.54, 0.42)
          - 0.019 * bell(x + 0.010 + 0.072 * up, 0.025);
        const y = low + (high - low) * (1 + up) / 2;
        const z = far + (near - far) * ((1 + front) / 2 + Math.max(0, front) ** 2 * thigh / 0.30);
        pos.setXYZ(i, x, y, z);
        uv.setXY(i, t, v); // шов под животом
      }
    }
    geo.computeVertexNormals();
    return geo;
  });
}

/**
 * Спящая рыжая полосатая кошка, свернувшаяся на круглой пыльно-розовой подушке.
 * Origin — центр основания подушки (y = 0), «лицо» +Z. Габариты ~0.69 x 0.38 x 0.68 (включая подушку).
 *
 * userData (для анимации):
 *   body  — группа туловища (пивот в центре тела; лёгкое покачивание/дыхание scale.y);
 *   head  — группа головы (пивот в центре головы; наклон/поворот);
 *   tail  — группа хвоста (пивот у основания хвоста, у задней части тела; покачивание rotation.y/z);
 *   earL  — группа левого уха (пивот у основания уха, x < 0; подрагивание rotation.z);
 *   earR  — группа правого уха (пивот у основания уха, x > 0; подрагивание rotation.z);
 *   eyes  — [{ open, closed }, { open, closed }] для sx = -1 и sx = +1: группы состояний глаза
 *           (open.scale.y: 0.58 в покое → 0.05 в прищуре; closed.visible в покое false, scale ≈ 0.72…1.0).
 * @returns {THREE.Group}
 */
export function createCat() {
  const m = M();
  const g = propGroup('Cat', 'kitchen-prop');

  /* --- подушка --- */
  const pillow = new THREE.Group();
  pillow.name = 'cat-pillow';
  g.add(pillow);
  const cushPts = [
    [0.0, 0.008], [0.14, 0.008], [0.24, 0.012], [0.295, 0.024], [0.322, 0.044], [0.331, 0.062],
    [0.32, 0.082], [0.288, 0.1], [0.232, 0.113], [0.15, 0.122], [0.07, 0.126], [0.0, 0.127],
  ];
  addMesh(pillow, latheGeo('cat-cushion', cushPts, 56), m.cushion, { name: 'cat-cushion' });
  addMesh(pillow, torusGeo(0.327, 0.013, 10, 56), m.cushionPiping, { pos: [0, 0.058, 0], rot: [Math.PI / 2, 0, 0], name: 'cushion-piping' });
  // декоративная стёжка-валик по верху + маленькая центральная пуговица (видна у края)
  addMesh(pillow, torusGeo(0.265, 0.006, 8, 56), m.cushionPiping, { pos: [0, 0.086, 0], rot: [Math.PI / 2, 0, 0], castShadow: false });
  addMesh(pillow, sphereGeo(0.02, 16, 10), m.cushionButton, { pos: [0.02, 0.128, 0.02], scale: [1, 0.55, 1] });
  // кисточки по четырём диагоналям
  for (const ang of [Math.PI / 4, (3 * Math.PI) / 4, (5 * Math.PI) / 4, (7 * Math.PI) / 4]) {
    const tx = Math.cos(ang) * 0.33;
    const tz = Math.sin(ang) * 0.33;
    addMesh(pillow, sphereGeo(0.014, 12, 8), m.cushionPiping, { pos: [tx, 0.058, tz] });
    addMesh(pillow, cylinderGeo(0.007, 0.018, 0.045, 10), m.linenTerracotta, { pos: [tx + Math.cos(ang) * 0.012, 0.03, tz + Math.sin(ang) * 0.012], rot: [Math.sin(ang) * 0.25, 0, -Math.cos(ang) * 0.25] });
  }

  /* --- туловище --- */
  const body = new THREE.Group();
  body.name = 'cat-body';
  body.position.set(-0.03, 0.205, -0.025);
  body.rotation.y = -0.28;
  g.add(body);
  g.userData.body = body;
  addMesh(body, catBodyGeometry(), m.catBody, { name: 'cat-torso' });
  // Манишка переходит в плечи и остаётся под шеей, когда кошка поднимает голову.
  addMesh(g, sphereGeo(1, 22, 16), m.catCream, { pos: [0.184, 0.182, 0.124], scale: [0.085, 0.077, 0.059], rot: [0.24, -0.2, 0.1], name: 'cat-chest' });

  /* --- лапки в кремовых носочках --- */
  const pawGeo = geometry('cat-paw-geo', () => {
    const geo = new THREE.SphereGeometry(1, 56, 22);
    const pos = geo.attributes.position;
    const colors = new THREE.BufferAttribute(new Float32Array(pos.count * 3), 3);
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      // Подушечки и бороздки вылеплены в одной поверхности; снизу лапка примята.
      const toes = smoothstep(0.35, 0.88, z);
      const crease = toes * Math.exp(-(((Math.abs(x) - 0.32) / 0.092) ** 2));
      pos.setXYZ(i, x * (1 + 0.22 * toes), y * (y < 0 ? 0.79 : 1 - 0.32 * crease), z - 0.14 * crease);
      colors.setXYZ(i, 1 - 0.51 * crease, 1 - 0.72 * crease, 1 - 0.81 * crease);
    }
    geo.setAttribute('color', colors);
    geo.computeVertexNormals();
    return geo;
  });
  const mitten = material('mat-cat-paw', () => {
    const mat = m.catCream.clone();
    mat.vertexColors = true;
    return mat;
  });
  addMesh(body, pawGeo, mitten, { pos: [0.026, -0.055, 0.156], rot: [0, 1.49, -0.04], scale: [0.045, 0.036, 0.071], name: 'cat-hind-paw' });
  for (const side of [-1, 1]) {
    const x = 0.18 + side * 0.052;
    addMesh(g, sphereGeo(1, 20, 14), m.catGinger, {
      pos: [x - 0.018, 0.167, 0.113], rot: [0.47, 0.22, 0], scale: [0.049, 0.046, 0.084], name: 'cat-foreleg',
    });
    // Правая лапка спускается по скруглению края подушки.
    addMesh(g, pawGeo, mitten, {
      pos: [x, side > 0 ? 0.128 : 0.139, 0.201 - side * 0.004],
      rot: [side > 0 ? 0.22 : 0.10, -side * 0.10, -side * 0.03],
      scale: [0.049, 0.038, 0.075], name: 'cat-paw',
    });
  }

  /* --- голова --- */
  const head = new THREE.Group();
  head.name = 'cat-head';
  head.position.set(0.205, 0.218, 0.108);
  head.rotation.set(0.16, -0.2, 0.07);
  g.add(head);
  g.userData.head = head;

  const headGeo = geometry('cat-head-geo', () => {
    const geo = new THREE.SphereGeometry(1, 44, 30);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      const cheek = Math.exp(-(((y + 0.30) / 0.32) ** 2));
      const jaw = smoothstep(-0.4, -0.9, y);
      pos.setXYZ(i, x * (0.101 + 0.012 * cheek - 0.017 * jaw), y * 0.096, z * 0.097 + jaw * 0.019);
    }
    geo.computeVertexNormals();
    return geo;
  });
  addMesh(head, headGeo, m.catHead, { name: 'cat-skull' });

  // Мягкие прядки с округлым основанием и вытянутым кончиком.
  const tuft = geometry('cat-tuft', () => {
    const geo = new THREE.SphereGeometry(1, 12, 10);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i), k = 0.72 - 0.58 * y;
      pos.setXYZ(i, pos.getX(i) * k, y, pos.getZ(i) * k + 0.31 * y * y);
    }
    geo.computeVertexNormals();
    return geo;
  });

  // мордочка: две подушечки + подбородок
  for (const sx of [-1, 1]) {
    for (let k = 0; k < 2; k++) {
      addMesh(head, tuft, m.catGinger, {
        pos: [sx * (0.092 - k * 0.006), -0.018 - k * 0.017, 0.014], rot: [-0.2, 0, -sx * (1.91 + k * 0.24)],
        scale: [0.019, 0.029, 0.022], castShadow: false,
      });
    }
    addMesh(head, sphereGeo(1, 20, 14), m.catCream, { pos: [sx * 0.026, -0.03, 0.081], scale: [0.034, 0.026, 0.028], name: 'cat-muzzle' });
  }
  addMesh(head, sphereGeo(1, 18, 12), m.catCream, { pos: [0, -0.056, 0.07], scale: [0.027, 0.018, 0.023], name: 'cat-chin' });
  addMesh(head, tuft, m.catNose, { pos: [0, -0.009, 0.101], scale: [0.017, 0.012, 0.012], rot: [0, 0, Math.PI], name: 'cat-nose' });
  // ротик «ω»
  for (const sx of [-1, 1]) {
    addMesh(head, tubeGeo([
      [0, -0.014, 0.106], [sx * 0.003, -0.026, 0.105], [sx * 0.015, -0.034, 0.108], [sx * 0.024, -0.030, 0.109],
    ], 0.0021, 10, 5), m.catEye, { castShadow: false, name: 'cat-mouth' });
  }
  // Янтарный глаз и дуга закрытого века масштабируются вокруг общего центра.
  const catIrisMat = material('mat-cat-iris-amber', () => new THREE.MeshStandardMaterial({
    color: 0xd9a64f,
    roughness: 0.35,
    metalness: 0,
    emissive: 0xb87a2c,
    emissiveIntensity: 0.24,
  }));
  const catGlintMat = material('mat-cat-eye-glint', () => new THREE.MeshBasicMaterial({
    color: 0xfff3d8,
    toneMapped: false,
  }));
  const eyeGeo = sphereGeo(1, 20, 14);
  const eyeRimGeo = sphereGeo(1, 18, 12);
  const glintGeo = sphereGeo(1, 10, 8);
  const eyeArc = 2.1;
  g.userData.eyes = [];
  for (const sx of [-1, 1]) {
    const holder = new THREE.Group();
    holder.name = sx < 0 ? 'cat-eye-holder-left' : 'cat-eye-holder-right';
    holder.position.set(sx * 0.042, 0.015, 0.0875);
    holder.rotation.set(-0.17, sx * 0.41, sx * 0.1);
    head.add(holder);

    // открытый сонный глаз; в покое полуприкрыт (scale.y = 0.58)
    const open = new THREE.Group();
    open.name = sx < 0 ? 'cat-eye-open-left' : 'cat-eye-open-right';
    open.position.set(0, 0, 0.0012);
    open.scale.set(1, 0.58, 1);
    open.visible = true;
    holder.add(open);
    addMesh(open, eyeRimGeo, m.catEye, {
      pos: [0, 0, 0.0002], scale: [0.0195, 0.020, 0.0022], castShadow: false, receiveShadow: false, name: 'cat-eye-rim',
    });
    addMesh(open, eyeGeo, catIrisMat, {
      pos: [0, -0.001, 0.0018], scale: [0.0168, 0.0162, 0.0029], castShadow: false, receiveShadow: false, name: 'cat-eye-iris',
    });
    addMesh(open, eyeGeo, m.catEye, {
      pos: [0, 0, 0.0040], scale: [0.0065, 0.0145, 0.0020], castShadow: false, receiveShadow: false, name: 'cat-eye-pupil',
    });
    addMesh(open, glintGeo, catGlintMat, {
      pos: [-0.004, 0.006, 0.0057], scale: [0.0033, 0.0055, 0.0012], castShadow: false, receiveShadow: false, name: 'cat-eye-glint',
    });

    // закрытый глаз: прежние дуга «⌣» и ресничка, сгруппированные с центром в holder
    // (дуга поднята на 0.01385 к центру группы, чтобы масштаб не сдвигал её вниз)
    const closed = new THREE.Group();
    closed.name = sx < 0 ? 'cat-eye-closed-left' : 'cat-eye-closed-right';
    closed.position.set(0, 0, 0.0008);
    closed.visible = false;
    holder.add(closed);
    addMesh(closed, torusGeo(0.0185, 0.0036, 6, 16, eyeArc), m.catEye, {
      pos: [0, 0.01385, 0],
      rot: [0, 0, -Math.PI / 2 - eyeArc / 2],
      castShadow: false,
      name: 'cat-eye',
    });
    // маленькая «ресничка» у внешнего уголка
    addMesh(closed, capsuleGeo(0.0017, 0.008, 4, 5), m.catEye, {
      pos: [sx * 0.018, 0.0065, 0],
      rot: [0, 0, -sx * 0.9],
      castShadow: false,
      name: 'cat-eye-lash',
    });
    g.userData.eyes.push({ open, closed });
  }
  // Усы выходят из точек на подушечках и расходятся веером.
  const roots = [[0.037, -0.032, 0.107], [0.045, -0.023, 0.103], [0.037, -0.014, 0.101]];
  for (const sx of [-1, 1]) {
    for (let k = 0; k < roots.length; k++) {
      const [dx, y, z] = roots[k], x = sx * dx, off = k - 1;
      addMesh(head, sphereGeo(1, 8, 6), m.catStripe, { pos: [x, y, z], scale: [0.0024, 0.002, 0.0016], castShadow: false });
      addMesh(head, tubeGeo([
        [x, y, z], [sx * 0.091, -0.016 + off * 0.016, 0.111],
        [sx * (0.148 - off * off * 0.009), -0.011 + off * 0.031, 0.086],
      ], 0.0012, 12, 5), m.whisker, { castShadow: false, name: 'cat-whisker' });
    }
  }

  // уши (пивоты у основания)
  function makeEar(side) {
    const ear = new THREE.Group();
    ear.name = side < 0 ? 'cat-ear-left' : 'cat-ear-right';
    ear.position.set(side * 0.061, 0.069, 0.008);
    ear.rotation.set(-0.1, side * 0.22, side * -0.34);
    head.add(ear);

    const outerShape = new THREE.Shape();
    outerShape.moveTo(-0.043, 0);
    outerShape.quadraticCurveTo(-0.042, 0.028, -0.012, 0.069);
    outerShape.quadraticCurveTo(0, 0.086, 0.009, 0.073);
    outerShape.quadraticCurveTo(0.039, 0.038, 0.043, 0);
    outerShape.quadraticCurveTo(0, -0.049, -0.043, 0);
    const outerGeo = extrudeGeo(outerShape, 0.015, { bevelThickness: 0.009, bevelSize: 0.007, bevelSegments: 3, curveSegments: 12 });
    outerGeo.translate(0, 0, -0.007);
    addMesh(ear, outerGeo, m.catGinger, { name: 'ear-outer' });

    const innerShape = new THREE.Shape();
    innerShape.moveTo(-0.025, 0.012);
    innerShape.quadraticCurveTo(-0.03, 0.036, -0.008, 0.058);
    innerShape.quadraticCurveTo(0, 0.066, 0.007, 0.056);
    innerShape.quadraticCurveTo(0.028, 0.034, 0.026, 0.012);
    innerShape.closePath();
    const innerGeo = extrudeGeo(innerShape, 0.006, { bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 2, curveSegments: 10 });
    addMesh(ear, innerGeo, m.catPink, { pos: [0, 0, 0.01], name: 'ear-inner' });

    for (const k of [-1, 0, 1]) {
      addMesh(ear, tuft, m.catCream, {
        pos: [k * 0.011, 0.012, 0.019], scale: [0.010, k ? 0.016 : 0.023, 0.007],
        rot: [-0.16, 0, -k * 0.41], castShadow: false,
      });
    }
    return ear;
  }
  const earL = makeEar(-1);
  const earR = makeEar(1);
  g.userData.earL = earL;
  g.userData.earR = earR;

  /* --- хвост --- */
  const tail = new THREE.Group();
  tail.name = 'cat-tail';
  tail.position.set(-0.22, 0.19, -0.1);
  g.add(tail);
  g.userData.tail = tail;
  {
    const rel = [
      [0.0, 0.0, 0.0], [-0.065, -0.035, 0.04], [-0.095, -0.062, 0.13], [-0.08, -0.07, 0.235],
      [-0.025, -0.065, 0.315], [0.06, -0.05, 0.355], [0.15, -0.032, 0.365], [0.23, -0.012, 0.345], [0.275, 0.008, 0.315],
    ];
    const curve = new THREE.CatmullRomCurve3(rel.map((p) => new THREE.Vector3(p[0], p[1], p[2])));
    const tailGeo = new THREE.TubeGeometry(curve, 64, 0.039, 14, false);
    const { position, normal, uv } = tailGeo.attributes;
    for (let i = 0; i < position.count; i++) {
      const u = uv.getX(i);
      const taper = 0.011 * smoothstep(0.12, 1, u);
      position.setXYZ(i, position.getX(i) - normal.getX(i) * taper,
        position.getY(i) - normal.getY(i) * taper, position.getZ(i) - normal.getZ(i) * taper);
    }
    addMesh(tail, tailGeo, m.catTail, { name: 'cat-tail-mesh' });
    // округлый тёмный кончик
    const tip = curve.getPointAt(1);
    addMesh(tail, sphereGeo(0.028, 16, 12), m.catStripe, { pos: [tip.x, tip.y, tip.z], name: 'cat-tail-tip' });
  }

  return g;
}
