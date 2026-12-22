/**
 * props/kitchen/props-ingredients.js — горка муки, миска с яйцами, молоко,
 * масло, доска, лопата для печи и льняной фартук (7 публичных пропсов).
 * Часть разбиения props-kitchen.js.
 */

import * as THREE from 'three';
import {
  TAU, mulberry32, clamp, lerp, smoothstep, texture, material, geometry, addMesh, propGroup, rboxGeo,
  cylinderGeo, sphereGeo, torusGeo, latheGeo, capsuleGeo, extrudeGeo, tubeGeo, drawWheatSprig,
} from './core.js';
import { flourHaloTex } from './textures-surface.js';
import { M, addArcLabel, addDecalPlane, addFlourDecal, addTwineRing } from './materials.js';

/* ============================================================================
 * 8. ЭКСПОРТЫ: МУКА, ЯЙЦА, МОЛОКО, МАСЛО, ДОСКИ
 * ========================================================================== */

/**
 * Горка муки с пыльным ореолом и комочками. Origin — центр основания (y = 0).
 * @param {{size?: number}} [options] size — радиус основания горки (по умолчанию 0.22; d ~0.45)
 * @returns {THREE.Group} d ~0.64 (с ореолом; сама горка ~0.45), h ~0.15
 */
export function createFlourPile(options = {}) {
  const size = clamp(Number.isFinite(options.size) ? options.size : 0.22, 0.08, 0.6);
  const m = M();
  const g = propGroup('FlourPile', 'kitchen-prop');
  g.userData.size = size;

  const h = size * 0.62;
  const key = 'flour-pile-geo:' + size.toFixed(3);
  const moundGeo = geometry(key, () => {
    const geo = new THREE.SphereGeometry(1, 44, 22, 0, TAU, 0, Math.PI / 2);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x0 = pos.getX(i);
      const y0 = pos.getY(i);
      const z0 = pos.getZ(i);
      const ang = Math.atan2(z0, x0);
      const r = Math.sqrt(x0 * x0 + z0 * z0);
      const rn = 1 + 0.055 * Math.sin(3 * ang + 0.5) + 0.035 * Math.sin(5 * ang + 1.7) + 0.02 * Math.sin(8 * ang + 0.2);
      const rr = r * rn;
      const bump = 1 + 0.07 * Math.sin(x0 * 7.3 + 1.2) * Math.sin(z0 * 6.1 + 0.4) + 0.045 * Math.sin((x0 + z0) * 9.0);
      const yy = Math.pow(Math.max(0, y0), 1.12) * h * bump;
      pos.setXYZ(i, Math.cos(ang) * rr * size + 0.018 * size * Math.pow(y0, 2), yy, Math.sin(ang) * rr * size - 0.012 * size * Math.pow(y0, 2));
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
    return geo;
  });
  addMesh(g, moundGeo, m.flourPile, { name: 'flour-mound' });

  // комочки на склоне
  const rng = mulberry32(853);
  for (let i = 0; i < 7; i++) {
    const a = rng() * TAU;
    const r = (0.25 + rng() * 0.55) * size;
    const y = h * Math.pow(1 - Math.pow(r / size, 2), 0.9);
    addMesh(g, sphereGeo(1, 12, 8), m.flourPile, {
      pos: [Math.cos(a) * r, Math.max(0.004, y * 0.86), Math.sin(a) * r],
      scale: [size * (0.07 + rng() * 0.06), size * (0.045 + rng() * 0.035), size * (0.07 + rng() * 0.05)],
      rot: [0, rng() * TAU, 0],
    });
  }
  // мелкие крупинки вокруг
  for (let i = 0; i < 16; i++) {
    const a = rng() * TAU;
    const r = size * (0.9 + rng() * 0.8);
    addMesh(g, sphereGeo(1, 8, 6), m.flourPile, {
      pos: [Math.cos(a) * r, 0.0065, Math.sin(a) * r],
      scale: [0.007 + rng() * 0.012, 0.003 + rng() * 0.003, 0.007 + rng() * 0.012],
      castShadow: false,
    });
  }

  // пыльный ореол
  const haloMat = material('mat-decal-halo-soft', () => new THREE.MeshStandardMaterial({
    map: flourHaloTex(),
    transparent: true,
    opacity: 0.7,
    depthWrite: false,
    roughness: 1,
    metalness: 0,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
    side: THREE.DoubleSide,
  }));
  addFlourDecal(g, 'halo', size * 2.9, [0, 0.003, 0.01], [-Math.PI / 2, 0, 0], haloMat);
  addFlourDecal(g, 'smear', size * 1.15, [size * 0.85, 0.004, size * 0.35], [-Math.PI / 2, 0, 0.25], m.decalSmearSoft);

  return g;
}

/**
 * Керамическая миска с 6 яйцами на льняной салфетке.
 * Origin — центр основания (y = 0), «лицо» +Z.
 * @returns {THREE.Group} d ~0.42, h ~0.23 (с горкой яиц)
 */
export function createEggBowl() {
  const m = M();
  const g = propGroup('EggBowl', 'kitchen-prop');
  g.userData.eggs = 6;

  // миска
  const bowlPts = [
    [0.0, 0.01], [0.066, 0.008], [0.085, 0.003], [0.097, 0.0], [0.108, 0.004], [0.14, 0.024],
    [0.174, 0.058], [0.195, 0.093], [0.206, 0.116], [0.21, 0.13], [0.209, 0.137], [0.201, 0.14],
    [0.193, 0.132], [0.183, 0.112], [0.164, 0.085], [0.136, 0.06], [0.1, 0.044], [0.055, 0.037], [0.0, 0.036],
  ];
  addMesh(g, latheGeo('egg-bowl', bowlPts, 48), m.ceramicCream, { name: 'egg-bowl-ceramic' });
  // ободок и пояски
  addMesh(g, torusGeo(0.203, 0.008, 10, 48), m.ceramicTerracotta, { pos: [0, 0.134, 0], rot: [Math.PI / 2, 0, 0] });
  addMesh(g, torusGeo(0.202, 0.003, 8, 48), m.ceramicTerracotta, { pos: [0, 0.112, 0], rot: [Math.PI / 2, 0, 0], castShadow: false });
  addMesh(g, torusGeo(0.088, 0.006, 8, 36), m.ceramicTerracotta, { pos: [0, 0.006, 0], rot: [Math.PI / 2, 0, 0], castShadow: false });

  // льняная салфетка внутри
  const clothPts = [
    [0.0, 0.052], [0.04, 0.05], [0.082, 0.047], [0.125, 0.052], [0.158, 0.066], [0.18, 0.088],
    [0.193, 0.103], [0.196, 0.11], [0.188, 0.112], [0.178, 0.098], [0.16, 0.078], [0.125, 0.062],
    [0.08, 0.056], [0.04, 0.056], [0.0, 0.057],
  ];
  addMesh(g, latheGeo('egg-bowl-cloth', clothPts, 40), m.linenFine, { name: 'egg-bowl-cloth' });
  // небольшие складки салфетки у края
  for (const a of [0.5, 2.5, 4.4]) {
    addMesh(g, sphereGeo(1, 14, 8), m.linenFine, {
      pos: [Math.cos(a) * 0.175, 0.092, Math.sin(a) * 0.175],
      scale: [0.05, 0.012, 0.026],
      rot: [0.2, -a, 0.3],
      castShadow: false,
    });
  }

  // яйца
  const eggGeo = geometry('egg-geo', () => {
    const geo = new THREE.SphereGeometry(1, 26, 18);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const taper = 1 - 0.16 * y;
      pos.setXYZ(i, x * taper * 0.034, y * 0.054, z * taper * 0.034);
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
    return geo;
  });
  const eggs = [
    { p: [-0.062, 0.102, 0.012], r: [0.25, 0.3, 0.5], s: 1.0 },
    { p: [0.0, 0.105, -0.045], r: [-0.3, 0.9, 0.25], s: 1.02 },
    { p: [0.062, 0.103, 0.018], r: [0.2, -0.3, -0.55], s: 0.98 },
    { p: [-0.022, 0.152, 0.008], r: [-0.55, 0.25, -0.32], s: 1.0 },
    { p: [0.042, 0.158, -0.002], r: [0.48, -0.2, 0.34], s: 0.97 },
    { p: [-0.058, 0.148, -0.022], r: [0.62, 0.7, 0.82], s: 0.95 },
  ];
  eggs.forEach((e, i) => {
    const egg = addMesh(g, eggGeo, m.egg, {
      pos: e.p,
      rot: e.r,
      scale: e.s,
      name: 'egg-' + (i + 1),
    });
    egg.receiveShadow = true;
  });

  return g;
}

/**
 * Стеклянная бутылка молока с бумажной этикеткой, пробкой и бечёвкой.
 * Origin — центр основания (y = 0), «лицо» +Z.
 * @returns {THREE.Group} d ~0.15, h ~0.37
 */
export function createMilkBottle() {
  const m = M();
  const g = propGroup('MilkBottle', 'kitchen-prop');

  // стекло
  const glassPts = [
    [0.0, 0.004], [0.052, 0.004], [0.064, 0.01], [0.072, 0.026], [0.074, 0.05], [0.074, 0.11],
    [0.074, 0.17], [0.072, 0.205], [0.066, 0.232], [0.052, 0.258], [0.043, 0.276], [0.041, 0.3],
    [0.044, 0.32], [0.046, 0.33], [0.046, 0.338], [0.041, 0.341], [0.036, 0.336], [0.034, 0.326],
    [0.032, 0.303], [0.034, 0.28], [0.043, 0.258], [0.057, 0.233], [0.064, 0.204], [0.064, 0.17],
    [0.064, 0.11], [0.063, 0.06], [0.06, 0.034], [0.05, 0.017], [0.0, 0.012],
  ];
  const glass = addMesh(g, latheGeo('milk-bottle-glass', glassPts, 44), m.glassMilk, {
    name: 'milk-bottle-glass',
    castShadow: false,
    receiveShadow: false,
  });
  glass.renderOrder = 3;

  // молоко внутри
  const milkMat = material('mat-milk-fill', () => new THREE.MeshStandardMaterial({ color: 0xf8f3e7, roughness: 0.4, metalness: 0 }));
  const milkPts = [
    [0.0, 0.016], [0.048, 0.018], [0.059, 0.03], [0.064, 0.06], [0.064, 0.16], [0.063, 0.2],
    [0.056, 0.226], [0.042, 0.25], [0.026, 0.262], [0.0, 0.266],
  ];
  addMesh(g, latheGeo('milk-fill', milkPts, 36), milkMat, { name: 'milk-fill' });
  // сливочная шапка-мениск
  addMesh(g, torusGeo(0.033, 0.005, 8, 28), material('mat-milk-cream', () => new THREE.MeshStandardMaterial({ color: 0xfff8e8, roughness: 0.36, metalness: 0 })), {
    pos: [0, 0.262, 0],
    rot: [Math.PI / 2, 0, 0],
    castShadow: false,
  });

  // этикетка
  addArcLabel(g, m.milkLabel, 0.0758, 0.14, 1.85, 0.13);

  // бечёвка на горлышке
  addTwineRing(g, 0.046, 0.307, m.twine, 2, 0.0036);

  // латунная крышка-пробка
  addMesh(g, cylinderGeo(0.048, 0.049, 0.02, 28), m.brass, { pos: [0, 0.342, 0], name: 'milk-cap' });
  addMesh(g, torusGeo(0.048, 0.0045, 8, 32), m.brassAged, { pos: [0, 0.333, 0], rot: [Math.PI / 2, 0, 0] });
  addMesh(g, torusGeo(0.026, 0.003, 8, 28), m.brassAged, { pos: [0, 0.3525, 0], rot: [Math.PI / 2, 0, 0], castShadow: false });
  addMesh(g, sphereGeo(0.012, 16, 10), m.brass, { pos: [0, 0.356, 0], scale: [1, 0.55, 1], castShadow: false });

  // блики на стекле
  for (const gl of [
    { pos: [-0.063, 0.115, 0.036], r: [-0.04, -1.0, 0.05], len: 0.16 },
    { pos: [-0.066, 0.195, 0.025], r: [-0.06, -1.15, 0.06], len: 0.06 },
  ]) {
    const hl = addMesh(g, capsuleGeo(0.0048, gl.len, 4, 8), m.glassHighlight, {
      pos: gl.pos,
      rot: gl.r,
      castShadow: false,
      receiveShadow: false,
    });
    hl.renderOrder = 4;
  }

  addFlourDecal(g, 'halo', 0.24, [0, 0.003, 0.01], [-Math.PI / 2, 0, 0], m.decalSmearSoft);

  return g;
}

/**
 * Керамическое блюдо с куском масла на пергаменте, щепоткой соли и веточкой шалфея.
 * Origin — центр основания (y = 0), «лицо» +Z.
 * @returns {THREE.Group} d ~0.29, h ~0.08
 */
export function createButterDish() {
  const m = M();
  const g = propGroup('ButterDish', 'kitchen-prop');

  // блюдо
  const dishPts = [
    [0.0, 0.006], [0.05, 0.006], [0.075, 0.003], [0.09, 0.002], [0.104, 0.006], [0.12, 0.016],
    [0.133, 0.027], [0.14, 0.036], [0.142, 0.043], [0.139, 0.048], [0.133, 0.048], [0.13, 0.042],
    [0.123, 0.033], [0.108, 0.022], [0.088, 0.015], [0.06, 0.012], [0.03, 0.011], [0.0, 0.011],
  ];
  addMesh(g, latheGeo('butter-dish', dishPts, 44), m.ceramicSage, { name: 'butter-dish-ceramic' });
  addMesh(g, torusGeo(0.139, 0.004, 8, 44), m.ceramicCream, { pos: [0, 0.045, 0], rot: [Math.PI / 2, 0, 0], castShadow: false });
  addMesh(g, torusGeo(0.098, 0.0022, 6, 40), m.ceramicCream, { pos: [0, 0.0185, 0], rot: [Math.PI / 2, 0, 0], castShadow: false });
  addMesh(g, torusGeo(0.072, 0.007, 8, 32), m.ceramicSage, { pos: [0, 0.0072, 0], rot: [Math.PI / 2, 0, 0], castShadow: false });

  // пергамент
  addMesh(g, rboxGeo(0.158, 0.003, 0.1, 0.001, 2), m.paperBag, { pos: [0.004, 0.0145, 0.002], rot: [0, 0.08, 0], castShadow: false });

  // кусок масла
  addMesh(g, rboxGeo(0.136, 0.056, 0.082, 0.012, 4), m.butter, { pos: [0, 0.043, 0], name: 'butter-block' });
  // надрезы/бороздки на масле
  for (const dx of [-0.018, 0.018]) {
    addMesh(g, rboxGeo(0.003, 0.0025, 0.068, 0.001, 1), m.butterCut, { pos: [dx, 0.0712, 0], castShadow: false });
  }
  // отрезанный ломтик сбоку
  addMesh(g, rboxGeo(0.036, 0.03, 0.06, 0.008, 3), m.butter, { pos: [0.087, 0.029, 0.018], rot: [0, 0.28, 0.1], name: 'butter-slice' });
  // кристаллики соли
  const saltMat = material('mat-salt-flake', () => new THREE.MeshStandardMaterial({ color: 0xfffaf0, roughness: 0.28, metalness: 0.02 }));
  const saltGeo = geometry('salt-crystal', () => new THREE.OctahedronGeometry(0.004, 0));
  const rng = mulberry32(877);
  for (let i = 0; i < 9; i++) {
    addMesh(g, saltGeo, saltMat, {
      pos: [(rng() - 0.5) * 0.09, 0.0722, (rng() - 0.5) * 0.055],
      scale: [0.7 + rng() * 0.7, 0.5 + rng() * 0.5, 0.7 + rng() * 0.7],
      rot: [rng() * 2, rng() * 2, rng() * 2],
      castShadow: false,
    });
  }

  // веточка шалфея слева на блюде
  const sprig = new THREE.Group();
  sprig.position.set(-0.092, 0.034, -0.035);
  sprig.rotation.set(0.1, 0.55, 0.35);
  g.add(sprig);
  addMesh(sprig, cylinderGeo(0.0025, 0.0035, 0.1, 6), m.stemGreen, { pos: [0, 0.02, 0], rot: [0.2, 0, -0.15], castShadow: false });
  const leafData = [
    { p: [-0.018, 0.03, 0.004], r: [0.2, 0.3, 0.55], s: [0.03, 0.005, 0.014] },
    { p: [0.016, 0.028, 0.0], r: [0.1, -0.3, -0.6], s: [0.028, 0.005, 0.013] },
    { p: [-0.022, 0.052, 0.0], r: [0.1, 0.2, 0.65], s: [0.03, 0.005, 0.013] },
    { p: [0.012, 0.051, 0.0], r: [0.1, -0.2, -0.55], s: [0.026, 0.005, 0.012] },
    { p: [-0.012, 0.072, 0.0], r: [0.2, 0.0, 0.2], s: [0.024, 0.005, 0.012] },
  ];
  for (const l of leafData) {
    addMesh(sprig, sphereGeo(1, 14, 8), m.leafSage, { pos: l.p, rot: l.r, scale: l.s });
    addMesh(sprig, sphereGeo(1, 10, 6), m.leafSageLight, { pos: [l.p[0], l.p[1] + 0.004, l.p[2]], rot: l.r, scale: [l.s[0] * 0.5, 0.0015, l.s[2] * 0.5], castShadow: false });
  }

  return g;
}

/**
 * Разделочная/кондитерская доска из светлого дуба с ручкой-отверстием, кромкой-пазом и мучным следом.
 * Origin — центр основания (y = 0); длинная ось X, ручка в +X.
 * @returns {THREE.Group} ~1.05 x 0.05 x 0.51
 */
export function createBoard() {
  const m = M();
  const g = propGroup('Board', 'kitchen-prop');

  const shape = new THREE.Shape();
  const x0 = -0.5;
  const x1 = 0.36;
  const y0 = -0.25;
  const y1 = 0.25;
  const r = 0.055;
  shape.moveTo(x0 + r, y0);
  shape.lineTo(x1 - r, y0);
  shape.quadraticCurveTo(x1, y0, x1, y0 + r);
  shape.lineTo(x1, -0.085);
  shape.lineTo(0.375, -0.085);
  shape.absarc(0.46, 0, 0.085, -Math.PI / 2, Math.PI / 2, false);
  shape.lineTo(x1, 0.085);
  shape.lineTo(x1, y1 - r);
  shape.quadraticCurveTo(x1, y1, x1 - r, y1);
  shape.lineTo(x0 + r, y1);
  shape.quadraticCurveTo(x0, y1, x0, y1 - r);
  shape.lineTo(x0, y0 + r);
  shape.quadraticCurveTo(x0, y0, x0 + r, y0);
  const hole = new THREE.Path();
  hole.absarc(0.462, 0, 0.032, 0, TAU, true);
  shape.holes.push(hole);

  const boardGeo = extrudeGeo(shape, 0.04, { bevelThickness: 0.005, bevelSize: 0.006, bevelSegments: 3, curveSegments: 24 });
  const board = addMesh(g, boardGeo, m.oakFine, {
    pos: [0, 0.005, 0],
    rot: [-Math.PI / 2, 0, 0],
    name: 'board-slab',
  });

  // паз-канавка на лицевой стороне
  const grooveShape = new THREE.Shape();
  const gw = 0.82;
  const gh = 0.4;
  const gr = 0.05;
  const gx = -0.07;
  grooveShape.moveTo(gx - gw / 2 + gr, -gh / 2);
  grooveShape.lineTo(gx + gw / 2 - gr, -gh / 2);
  grooveShape.quadraticCurveTo(gx + gw / 2, -gh / 2, gx + gw / 2, -gh / 2 + gr);
  grooveShape.lineTo(gx + gw / 2, gh / 2 - gr);
  grooveShape.quadraticCurveTo(gx + gw / 2, gh / 2, gx + gw / 2 - gr, gh / 2);
  grooveShape.lineTo(gx - gw / 2 + gr, gh / 2);
  grooveShape.quadraticCurveTo(gx - gw / 2, gh / 2, gx - gw / 2, gh / 2 - gr);
  grooveShape.lineTo(gx - gw / 2, -gh / 2 + gr);
  grooveShape.quadraticCurveTo(gx - gw / 2, -gh / 2, gx - gw / 2 + gr, -gh / 2);
  const inW = gw - 0.02;
  const inH = gh - 0.02;
  const inR = gr - 0.008;
  const grooveHole = new THREE.Path();
  grooveHole.moveTo(gx - inW / 2 + inR, -inH / 2);
  grooveHole.lineTo(gx + inW / 2 - inR, -inH / 2);
  grooveHole.quadraticCurveTo(gx + inW / 2, -inH / 2, gx + inW / 2, -inH / 2 + inR);
  grooveHole.lineTo(gx + inW / 2, inH / 2 - inR);
  grooveHole.quadraticCurveTo(gx + inW / 2, inH / 2, gx + inW / 2 - inR, inH / 2);
  grooveHole.lineTo(gx - inW / 2 + inR, inH / 2);
  grooveHole.quadraticCurveTo(gx - inW / 2, inH / 2, gx - inW / 2, inH / 2 - inR);
  grooveHole.lineTo(gx - inW / 2, -inH / 2 + inR);
  grooveHole.quadraticCurveTo(gx - inW / 2, -inH / 2, gx - inW / 2 + inR, -inH / 2);
  grooveShape.holes.push(grooveHole);
  const grooveGeo = extrudeGeo(grooveShape, 0.0012, { bevel: false, curveSegments: 16 });
  addMesh(g, grooveGeo, m.walnut, {
    pos: [0, 0.0503, 0],
    rot: [-Math.PI / 2, 0, 0],
    castShadow: false,
    receiveShadow: false,
  });

  // мучные следы на доске
  addFlourDecal(g, 'smear', 0.5, [-0.12, 0.0512, 0.0], [-Math.PI / 2, 0, 0.06], m.decalSmearSoft);
  addFlourDecal(g, 'smear', 0.3, [0.16, 0.0512, -0.06], [-Math.PI / 2, 0, -0.25], m.decalSmearSoft);
  addFlourDecal(g, 'halo', 0.3, [-0.31, 0.0512, 0.1], [-Math.PI / 2, 0, 0], m.decalSmear);

  return g;
}

/**
 * Деревянная лопата для печи (планер): длинная ось X, лежит плашмя, ручка в +X,
 * круглый под с отверстием и кожаной петлёй.
 * Origin — центр основания (y = 0).
 * @returns {THREE.Group} ~1.72 x 0.05 x 0.53
 */
export function createPizzaPeel() {
  const m = M();
  const g = propGroup('PizzaPeel', 'kitchen-prop');

  const s = new THREE.Shape();
  s.moveTo(0.89, 0.036);
  s.absarc(0.89, 0, 0.036, Math.PI / 2, -Math.PI / 2, true);
  s.lineTo(0.6, -0.042);
  s.bezierCurveTo(0.36, -0.062, -0.18, -0.12, -0.326, -0.157);
  s.absarc(-0.52, 0, 0.25, -0.68, -5.603, true);
  s.bezierCurveTo(-0.18, 0.12, 0.36, 0.062, 0.6, 0.042);
  s.lineTo(0.89, 0.036);
  const hole = new THREE.Path();
  hole.absarc(0.79, 0, 0.022, 0, TAU, true);
  s.holes.push(hole);

  const geo = extrudeGeo(s, 0.03, { bevelThickness: 0.005, bevelSize: 0.005, bevelSegments: 3, curveSegments: 28 });
  addMesh(g, geo, m.beech, {
    pos: [0, 0.005, 0],
    rot: [-Math.PI / 2, 0, 0],
    name: 'peel-slab',
  });

  // кожаная петля у отверстия
  addMesh(g, torusGeo(0.042, 0.006, 8, 28), m.darkCloth, {
    pos: [0.79, 0.007, -0.012],
    rot: [Math.PI / 2, 0, 0.18],
    name: 'peel-strap',
  });

  // мучная посыпка на поде
  addFlourDecal(g, 'smear', 0.48, [-0.48, 0.0412, 0.02], [-Math.PI / 2, 0, 0.08], m.decalSmearSoft);
  addFlourDecal(g, 'halo', 0.34, [-0.62, 0.0412, -0.08], [-Math.PI / 2, 0, 0], m.decalSmear);
  addFlourDecal(g, 'smear', 0.2, [-0.18, 0.0412, -0.01], [-Math.PI / 2, 0, -0.15], m.decalSmearSoft);
  const rng = mulberry32(907);
  for (let i = 0; i < 22; i++) {
    const a = rng() * TAU;
    const rr = Math.pow(rng(), 0.6) * 0.2;
    addMesh(g, sphereGeo(1, 8, 6), m.flourPile, {
      pos: [-0.52 + Math.cos(a) * rr, 0.0412 + rng() * 0.002, Math.sin(a) * rr],
      scale: [0.006 + rng() * 0.01, 0.002 + rng() * 0.002, 0.006 + rng() * 0.008],
      castShadow: false,
    });
  }

  return g;
}

/* ============================================================================
 * 9. ЭКСПОРТЫ: ФАРТУК, РАСТЕНИЯ, ПУЧОК ТРАВ, МЕДНАЯ СКОВОРОДА
 * ========================================================================== */

export function embroideryTex() {
  return texture('apron-embroidery', 128, 128, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    // скрещённые колоски: терракота и золото
    drawWheatSprig(ctx, 52, 112, 88, 0.26, '#b96543', 5);
    drawWheatSprig(ctx, 78, 112, 88, -0.26, '#c99a55', 5);
    // мелкие листики шалфея
    ctx.fillStyle = '#7e8a63';
    for (const [px, py, ang] of [[26, 92, -0.6], [102, 92, 0.6], [36, 58, -0.5], [92, 58, 0.5]]) {
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(ang);
      ctx.beginPath();
      ctx.ellipse(0, 0, 11, 4.5, 0, 0, TAU);
      ctx.fill();
      ctx.restore();
    }
    // ягодки
    for (const [px, py] of [[64, 102], [48, 104], [80, 104]]) {
      ctx.fillStyle = '#b96543';
      ctx.beginPath();
      ctx.arc(px, py, 3, 0, TAU);
      ctx.fill();
    }
  }, { srgb: true });
}

export function embroideryMat() {
  return material('mat-embroidery', () => new THREE.MeshStandardMaterial({
    map: embroideryTex(),
    transparent: true,
    roughness: 0.9,
    metalness: 0,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
    side: THREE.DoubleSide,
  }));
}

/**
 * Льняной фартук с нагрудником, садовым карманом с вышивкой-колосками,
 * шейной петлёй на латунном кольце и завязками с бантом.
 * ПОДВЕСНОЙ: origin — точка подвеса (верх кольца, y = 0); тело уходит вниз до y ~ -0.90, лицо +Z.
 * @returns {THREE.Group} h ~0.89, ширина тела ~0.60 (с завязками до ~0.67)
 */
export function createApron() {
  const m = M();
  const g = propGroup('Apron', 'kitchen-prop');
  g.userData.origin = 'suspension-top';

  const TOP_Y = -0.105;
  const BOT_Y = -0.885;
  const widthKeys = [
    [0, 0.112], [0.16, 0.118], [0.29, 0.13], [0.325, 0.165],
    [0.36, 0.235], [0.44, 0.25], [0.6, 0.274], [0.8, 0.292], [1, 0.3],
  ];
  function halfW(t) {
    for (let i = 0; i < widthKeys.length - 1; i++) {
      const a = widthKeys[i];
      const b = widthKeys[i + 1];
      if (t <= b[0]) {
        const k = smoothstep(a[0], b[0], t);
        return lerp(a[1], b[1], k);
      }
    }
    return widthKeys[widthKeys.length - 1][1];
  }
  function apronPoint(u, t) {
    const hw = halfW(t);
    let x = (u - 0.5) * 2 * hw;
    let y = lerp(TOP_Y, BOT_Y, t);
    const foldK = smoothstep(0.3, 0.44, t);
    const foldAmp = (0.014 + 0.022 * foldK) * (0.25 + 0.75 * foldK);
    const w1 = Math.sin(u * TAU * 3.0 + 0.6 + t * 1.4);
    const w2 = Math.sin(u * TAU * 5.0 + 1.9 - t * 1.1);
    let z = 0.018 * Math.sin(t * Math.PI * 0.95) + 0.022 * smoothstep(0.34, 1.0, t)
      + foldAmp * (0.62 * w1 + 0.38 * w2) * smoothstep(0.0, 0.08, t);
    // мягко закруглённый подол
    y += 0.03 * Math.pow(Math.abs(2 * u - 1), 5) * smoothstep(0.74, 1.0, t);
    y += 0.005 * Math.sin(u * TAU * 3.0 + 0.4) * smoothstep(0.8, 1.0, t) * Math.pow(Math.abs(2 * u - 1), 2);
    return [x, y, z];
  }

  // полотнище фартука
  {
    const cols = 30;
    const rows = 42;
    const positions = [];
    const uvs = [];
    const indices = [];
    for (let iy = 0; iy <= rows; iy++) {
      const t = iy / rows;
      for (let ix = 0; ix <= cols; ix++) {
        const u = ix / cols;
        const p = apronPoint(u, t);
        positions.push(p[0], p[1], p[2]);
        uvs.push(u, 1 - t);
      }
    }
    for (let iy = 0; iy < rows; iy++) {
      for (let ix = 0; ix < cols; ix++) {
        const a = iy * (cols + 1) + ix;
        const b = a + 1;
        const c = a + cols + 1;
        const d = c + 1;
        indices.push(a, c, b, b, c, d);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    addMesh(g, geo, m.apronCloth, { name: 'apron-cloth' });
  }

  // подшивка подола и верхнего края нагрудника
  {
    const hemPts = [];
    for (let i = 0; i <= 28; i++) {
      const u = i / 28;
      const p = apronPoint(u, 1);
      hemPts.push([p[0], p[1] + 0.003, p[2] + 0.004]);
    }
    addMesh(g, tubeGeo(hemPts, 0.006, 64, 6), m.linen, { name: 'apron-hem' });
    const topPts = [];
    for (let i = 0; i <= 12; i++) {
      const u = 0.03 + (i / 12) * 0.94;
      const p = apronPoint(u, 0.012);
      topPts.push([p[0], p[1] + 0.002, p[2] + 0.004]);
    }
    addMesh(g, tubeGeo(topPts, 0.006, 24, 6), m.linen, { name: 'apron-bib-hem' });
  }

  // шейная петля на латунном кольце (origin = верх кольца)
  {
    addMesh(g, torusGeo(0.022, 0.005, 8, 28), m.brass, { pos: [0, -0.024, 0.006], name: 'apron-ring' });
    const strapPts = [
      [-0.105, -0.103, 0.012], [-0.072, -0.076, 0.012], [-0.032, -0.054, 0.009],
      [-0.008, -0.047, 0.007], [0, -0.045, 0.007], [0.008, -0.047, 0.007],
      [0.032, -0.054, 0.009], [0.072, -0.076, 0.012], [0.105, -0.103, 0.012],
    ];
    addMesh(g, tubeGeo(strapPts, 0.0105, 40, 8), m.linen, { name: 'apron-neck-strap' });
  }

  // поясные завязки
  {
    const tW = (TOP_Y - -0.39) / (TOP_Y - BOT_Y);
    const hwW = halfW(tW);
    const zL = apronPoint(0.01, tW)[2] + 0.008;
    const zR = apronPoint(0.99, tW)[2] + 0.008;
    // левая завязка с бантом
    const leftPts = [
      [-hwW, -0.39, zL], [-hwW - 0.045, -0.392, zL + 0.008], [-hwW - 0.075, -0.425, zL + 0.012],
      [-hwW - 0.082, -0.48, zL + 0.012], [-hwW - 0.07, -0.535, zL + 0.008],
    ];
    addMesh(g, tubeGeo(leftPts, 0.0085, 28, 6), m.linen, { name: 'apron-tie-left' });
    // бант
    const knot = addMesh(g, sphereGeo(0.017, 14, 10), m.linen, { pos: [-hwW - 0.018, -0.392, zL + 0.016], scale: [1, 1.1, 0.75] });
    knot.name = 'apron-bow-knot';
    const loopA = addMesh(g, torusGeo(0.03, 0.0075, 8, 26), m.linen, {
      pos: [-hwW - 0.052, -0.374, zL + 0.014],
      rot: [0.15, 0.1, 0.38],
      scale: [1.15, 0.55, 0.5],
    });
    loopA.name = 'apron-bow-loop';
    const loopB = addMesh(g, torusGeo(0.028, 0.0075, 8, 26), m.linen, {
      pos: [-hwW - 0.042, -0.405, zL + 0.016],
      rot: [-0.12, -0.1, -0.3],
      scale: [1.1, 0.55, 0.5],
    });
    loopB.name = 'apron-bow-loop';
    const tailA = tubeGeo([
      [-hwW - 0.028, -0.4, zL + 0.016], [-hwW - 0.05, -0.44, zL + 0.02], [-hwW - 0.062, -0.49, zL + 0.02], [-hwW - 0.056, -0.525, zL + 0.016],
    ], 0.0075, 20, 6);
    const tailB = tubeGeo([
      [-hwW - 0.012, -0.4, zL + 0.018], [-hwW - 0.012, -0.44, zL + 0.02], [-hwW - 0.002, -0.48, zL + 0.016],
    ], 0.0075, 18, 6);
    addMesh(g, tailA, m.linen, { castShadow: false });
    addMesh(g, tailB, m.linen, { castShadow: false });

    // правая завязка
    const rightPts = [
      [hwW, -0.39, zR], [hwW + 0.045, -0.394, zR + 0.008], [hwW + 0.078, -0.435, zR + 0.012],
      [hwW + 0.088, -0.492, zR + 0.012], [hwW + 0.078, -0.55, zR + 0.008],
    ];
    addMesh(g, tubeGeo(rightPts, 0.0085, 28, 6), m.linen, { name: 'apron-tie-right' });
  }

  // карман из шалфейного льна с вышивкой
  {
    const pcols = 14;
    const prows = 9;
    const positions = [];
    const uvs = [];
    const indices = [];
    const topEdge = [];
    for (let iv = 0; iv <= prows; iv++) {
      const v = iv / prows;
      for (let iu = 0; iu <= pcols; iu++) {
        const u = iu / pcols;
        const x = (u - 0.5) * 0.22;
        const y = lerp(-0.618, -0.748, v) - 0.012 * Math.sin(Math.PI * u) * v * v;
        const t = clamp((TOP_Y - y) / (TOP_Y - BOT_Y), 0, 1);
        const hw = halfW(t);
        const ub = clamp(0.5 + x / (2 * hw), 0, 1);
        const baseP = apronPoint(ub, t);
        const z = baseP[2] + 0.014 + 0.014 * Math.sin(Math.PI * v) * Math.sin(Math.PI * u) + 0.003 * Math.sin(v * Math.PI * 3);
        positions.push(x, y, z);
        uvs.push(u, 1 - v);
        if (iv === 0) topEdge.push([x, y + 0.002, z + 0.004]);
      }
    }
    for (let iv = 0; iv < prows; iv++) {
      for (let iu = 0; iu < pcols; iu++) {
        const a = iv * (pcols + 1) + iu;
        const b = a + 1;
        const c = a + pcols + 1;
        const d = c + 1;
        indices.push(a, c, b, b, c, d);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    addMesh(g, geo, m.linenSage, { name: 'apron-pocket' });
    addMesh(g, tubeGeo(topEdge, 0.0055, 32, 6), m.linen, { name: 'apron-pocket-trim' });

    // вышивка-колоски на кармане
    const yE = -0.678;
    const tE = clamp((TOP_Y - yE) / (TOP_Y - BOT_Y), 0, 1);
    const baseE = apronPoint(0.5, tE);
    const zE = baseE[2] + 0.014 + 0.014 * Math.sin(Math.PI * 0.55) * Math.sin(Math.PI * 0.5) + 0.003 * Math.sin(0.55 * Math.PI * 3) + 0.006;
    const emb = addDecalPlane(g, embroideryMat(), 0.09, 0.09, [0, yE, zE], [0.04, 0, 0]);
    emb.name = 'apron-embroidery';
    emb.renderOrder = 2;
  }

  return g;
}
