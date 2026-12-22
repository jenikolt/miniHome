/**
 * props/kitchen/props-drygoods.js — мешки, банки, весы, скалка, тесто,
 * миска и стакан с утварью. 7 публичных пропсов; origin — центр основания.
 * Часть разбиения props-kitchen.js.
 */

import * as THREE from 'three';
import {
  TAU, DEG, mulberry32, clamp, material, geometry, addMesh, propGroup, rboxGeo, cylinderGeo, sphereGeo,
  torusGeo, latheGeo, capsuleGeo, tubeGeo,
} from './core.js';
import { LABEL_META } from './textures-paper.js';
import {
  M, addArcLabel, addDecalPlane, addFlourDecal, addTwineRing, addHangingTag, circleGeo, jarFillMat,
  emblemMat,
} from './materials.js';

/* ============================================================================
 * 6. ЭКСПОРТЫ: МУКА, КРУПЫ, БАКАЛЕЯ
 * ========================================================================== */



/**
 * Мешок муки/сахара из мешковины с подвернутым верхом, бечёвкой и бумажной этикеткой.
 * Origin — центр основания (y = 0), «лицо» +Z.
 * @param {{label?: 'flour'|'rye'|'sugar'}} [options]
 * @returns {THREE.Group} ~0.67 x 0.98 x 0.56
 */
export function createFlourSack(options = {}) {
  const label = LABEL_META[options.label] ? options.label : 'flour';
  const m = M();
  const g = propGroup('FlourSack', 'kitchen-prop');
  g.userData.label = label;

  const sack = new THREE.Group();
  sack.name = 'sack-body';
  sack.scale.z = 0.84;
  g.add(sack);

  const profile = [
    [0.0, 0.006], [0.12, 0.0], [0.2, 0.004], [0.262, 0.024], [0.298, 0.072], [0.322, 0.16],
    [0.332, 0.27], [0.334, 0.38], [0.325, 0.49], [0.306, 0.60], [0.286, 0.70], [0.272, 0.78],
    [0.28, 0.84], [0.292, 0.895], [0.292, 0.935], [0.282, 0.953], [0.264, 0.95], [0.25, 0.92],
    [0.24, 0.865], [0.228, 0.83],
  ];
  const bodyGeo = latheGeo('sack-body', profile, 48);
  const burlapMat = label === 'rye' ? m.burlapRye : label === 'sugar' ? m.burlapLight : m.burlap;
  addMesh(sack, bodyGeo, burlapMat, { name: 'sack-cloth' });

  // мука/сахар внутри — светлая горка в горловине
  addMesh(sack, sphereGeo(1, 28, 18), m.flourPile, {
    pos: [0, 0.835, 0],
    scale: [0.238, 0.075, 0.238],
    name: 'sack-fill',
  });
  // комочки на поверхности муки
  const rng = mulberry32(701);
  for (let i = 0; i < 5; i++) {
    const a = rng() * TAU;
    const r = 0.05 + rng() * 0.11;
    addMesh(sack, sphereGeo(1, 10, 8), m.flourPile, {
      pos: [Math.cos(a) * r, 0.842 + 0.035 * (1 - r / 0.2), Math.sin(a) * r],
      scale: [0.018 + rng() * 0.014, 0.012 + rng() * 0.008, 0.018 + rng() * 0.014],
    });
  }

  // подвернутый валик по краю
  addMesh(sack, torusGeo(0.272, 0.026, 12, 48), burlapMat, {
    pos: [0, 0.94, 0],
    rot: [Math.PI / 2, 0, 0],
    name: 'sack-cuff',
  });
  addMesh(sack, torusGeo(0.264, 0.012, 8, 48), label === 'rye' ? m.burlap : m.burlapRye, {
    pos: [0, 0.912, 0],
    rot: [Math.PI / 2, 0, 0],
    castShadow: false,
  });

  // боковые швы
  for (const sx of [-1, 1]) {
    const seamPts = [
      [sx * 0.26, 0.06, 0], [sx * 0.33, 0.2, 0], [sx * 0.332, 0.4, 0], [sx * 0.30, 0.6, 0], [sx * 0.275, 0.77, 0],
    ];
    addMesh(sack, tubeGeo(seamPts, 0.0055, 26, 6), m.twine, { castShadow: false });
  }

  // бечёвка на горловине
  addTwineRing(sack, 0.276, 0.775, m.twine, 2, 0.011, 1);
  // узел и концы бечёвки спереди справа
  const kx = 0.185;
  const kz = 0.185;
  addMesh(sack, sphereGeo(0.024, 14, 10), m.twine, { pos: [kx, 0.778, kz], scale: [1.15, 0.85, 1] });
  const endA = tubeGeo([[kx, 0.772, kz], [kx + 0.02, 0.73, kz + 0.025], [kx + 0.012, 0.675, kz + 0.018]], 0.0085, 12, 6);
  const endB = tubeGeo([[kx, 0.772, kz], [kx - 0.015, 0.725, kz + 0.035], [kx - 0.03, 0.685, kz + 0.028]], 0.0085, 12, 6);
  addMesh(sack, endA, m.twine, { castShadow: false });
  addMesh(sack, endB, m.twine, { castShadow: false });
  addMesh(sack, sphereGeo(0.013, 10, 8), m.twine, { pos: [kx + 0.012, 0.672, kz + 0.018], scale: [1, 1.4, 1] });
  addMesh(sack, sphereGeo(0.013, 10, 8), m.twine, { pos: [kx - 0.03, 0.682, kz + 0.028], scale: [1, 1.4, 1] });

  // этикетка (изогнутая по бочку мешка)
  addArcLabel(sack, m.paper[label], 0.337, 0.205, 1.02, 0.455);

  // мучная пыль у основания
  addFlourDecal(g, 'halo', 0.66, [0.015, 0.003, 0.03], [-Math.PI / 2, 0, 0], m.decalSmearSoft);
  addFlourDecal(g, 'smear', 0.24, [-0.25, 0.004, 0.15], [-Math.PI / 2, 0, 0.3], m.decalSmearSoft);

  return g;
}

/**
 * Стеклянная банка с деревянной/пробковой крышкой, видимым содержимым и бумажной этикеткой.
 * Origin — центр основания (y = 0), «лицо» +Z. Высота стекла = height; крышка добавляет ~0.06–0.09.
 * @param {{label?: 'flour'|'sugar'|'cinnamon'|'oats'|'cookies'|'honey', height?: number}} [options]
 * @returns {THREE.Group} d ~0.31, h = height + ~0.09 (по умолчанию ~0.51)
 */
export function createJar(options = {}) {
  const label = LABEL_META[options.label] ? options.label : 'flour';
  const H = clamp(Number.isFinite(options.height) ? options.height : 0.42, 0.26, 0.7);
  const m = M();
  const g = propGroup('Jar', 'kitchen-prop');
  g.userData.label = label;
  g.userData.height = H;

  const R = 0.155;
  // профиль стекла: внешняя стенка вверх, горлышко, внутренняя стенка вниз
  const glassPts = [
    [0.0, 0.0], [0.116, 0.0], [0.138, 0.006], [0.15, 0.022], [R, 0.055],
    [R, H * 0.58], [R * 0.985, H * 0.68], [R * 0.90, H * 0.77], [R * 0.72, H * 0.85], [R * 0.63, H * 0.90],
    [R * 0.615, H * 0.965], [R * 0.66, H * 0.99], [R * 0.68, H + 0.006], [R * 0.65, H + 0.014], [R * 0.585, H + 0.012],
    [R * 0.56, H * 0.97], [R * 0.56, H * 0.90], [R * 0.66, H * 0.83], [R * 0.82, H * 0.755], [R * 0.90, H * 0.66],
    [R * 0.905, H * 0.56], [R * 0.92, 0.05], [0.115, 0.03], [0.0, 0.028],
  ];
  const glassMesh = addMesh(g, latheGeo('jar-glass:' + H.toFixed(3), glassPts, 40), m.glass, {
    name: 'jar-glass',
    castShadow: false,
    receiveShadow: false,
  });
  glassMesh.renderOrder = 3;

  const innerR = 0.136;
  const contentGroup = new THREE.Group();
  contentGroup.name = 'jar-contents';
  g.add(contentGroup);

  if (label === 'cookies') {
    // стопка печений внутри
    const n = 5;
    for (let i = 0; i < n; i++) {
      const y = 0.045 + i * 0.031;
      const c = addMesh(contentGroup, cylinderGeo(0.108, 0.11, 0.027, 28), m.cookiePlain, {
        pos: [0, y, 0],
        rot: [0, i * 0.7, 0],
      });
      // верх печенья с шоколадными каплями (виден у верхнего и сквозь стекло)
      addMesh(contentGroup, circleGeo(0.106, 28), m.cookieTop, {
        pos: [0, y + 0.0142, 0],
        rot: [-Math.PI / 2, 0, i * 0.7],
        castShadow: false,
      });
      // крошки по краю
      if (i < 2) {
        const rngC = mulberry32(720 + i);
        for (let k = 0; k < 4; k++) {
          const a = rngC() * TAU;
          addMesh(contentGroup, sphereGeo(0.008 + rngC() * 0.006, 8, 6), m.cookiePlain, {
            pos: [Math.cos(a) * 0.085, y - 0.01, Math.sin(a) * 0.085],
            scale: [1, 0.6, 1],
            castShadow: false,
          });
        }
      }
    }
  } else if (label === 'honey') {
    // янтарный мёд с деревянной палочкой внутри
    const fillH = H * 0.60;
    const pts = [
      [0.0, fillH + 0.014], [innerR * 0.45, fillH + 0.012], [innerR * 0.8, fillH + 0.006], [innerR, fillH - 0.01],
      [innerR, 0.05], [innerR * 0.7, 0.036], [0.0, 0.034],
    ];
    addMesh(contentGroup, latheGeo('jar-fill-honey:' + H.toFixed(3), pts, 32), m.honey, { castShadow: false });
    // блик-поверхность мёда
    addMesh(contentGroup, circleGeo(innerR * 0.94, 32), m.honey, { pos: [0, fillH - 0.004, 0], rot: [-Math.PI / 2, 0, 0], castShadow: false });
    // палочка для мёда
    addMesh(contentGroup, cylinderGeo(0.007, 0.009, H * 0.62, 10), m.oak, { pos: [0.022, H * 0.40, 0.012], rot: [0.05, 0, -0.05] });
    const dip = new THREE.Group();
    dip.position.set(0.022, H * 0.62, 0.012);
    contentGroup.add(dip);
    for (let i = 0; i < 4; i++) {
      addMesh(dip, torusGeo(0.018, 0.009, 8, 18), m.oak, { pos: [0, i * 0.017, 0], rot: [Math.PI / 2, 0, 0] });
    }
    const rngB = mulberry32(733);
    for (let i = 0; i < 6; i++) {
      const a = rngB() * TAU;
      const r = 0.03 + rngB() * 0.08;
      addMesh(contentGroup, sphereGeo(0.006 + rngB() * 0.005, 8, 6), m.honey, {
        pos: [Math.cos(a) * r, fillH + 0.004, Math.sin(a) * r],
        castShadow: false,
      });
    }
  } else if (label === 'cinnamon') {
    const fillH = H * 0.62;
    const pts = [
      [0.0, fillH + 0.016], [innerR * 0.42, fillH + 0.014], [innerR * 0.8, fillH + 0.006], [innerR, fillH - 0.012],
      [innerR, 0.05], [innerR * 0.7, 0.036], [0.0, 0.034],
    ];
    addMesh(contentGroup, latheGeo('jar-fill-cinnamon:' + H.toFixed(3), pts, 32), jarFillMat('cinnamon'));
    // палочки корицы, выглядывающие из порошка
    const sticks = [
      { x: -0.045, z: 0.03, rot: [0.12, 0, -0.16], len: H * 0.56, y: fillH + 0.03 },
      { x: 0.012, z: 0.04, rot: [-0.08, 0.2, 0.06], len: H * 0.62, y: fillH + 0.035 },
      { x: 0.062, z: -0.01, rot: [0.1, -0.2, 0.2], len: H * 0.5, y: fillH + 0.02 },
    ];
    for (const s of sticks) {
      const stick = new THREE.Group();
      stick.position.set(s.x, s.y, s.z);
      stick.rotation.set(s.rot[0], s.rot[1], s.rot[2]);
      contentGroup.add(stick);
      addMesh(stick, cylinderGeo(0.011, 0.012, s.len, 12), m.cinnamonStick, { pos: [0, 0, 0] });
      addMesh(stick, torusGeo(0.0115, 0.0022, 6, 16), m.chocolate, { pos: [0, s.len * 0.1, 0], rot: [Math.PI / 2, 0, 0], castShadow: false });
      addMesh(stick, torusGeo(0.0115, 0.0022, 6, 16), m.chocolate, { pos: [0, -s.len * 0.15, 0], rot: [Math.PI / 2, 0, 0], castShadow: false });
    }
  } else if (label === 'oats') {
    const fillH = H * 0.70;
    const pts = [
      [0.0, fillH + 0.014], [innerR * 0.45, fillH + 0.012], [innerR * 0.8, fillH + 0.005], [innerR, fillH - 0.01],
      [innerR, 0.05], [innerR * 0.7, 0.036], [0.0, 0.034],
    ];
    addMesh(contentGroup, latheGeo('jar-fill-oats:' + H.toFixed(3), pts, 32), jarFillMat('oats'));
    const rngO = mulberry32(741);
    for (let i = 0; i < 46; i++) {
      const a = rngO() * TAU;
      const r = Math.pow(rngO(), 0.6) * innerR * 0.86;
      const y = fillH + 0.012 - 0.03 * (r / innerR) * (r / innerR);
      addMesh(contentGroup, sphereGeo(1, 10, 6), rngO() < 0.3 ? m.oatFlake : m.cookiePlain, {
        pos: [Math.cos(a) * r, y + 0.006, Math.sin(a) * r],
        scale: [0.02 + rngO() * 0.01, 0.004, 0.011 + rngO() * 0.006],
        rot: [rngO() * 0.8 - 0.4, rngO() * TAU, rngO() * 0.8 - 0.4],
        castShadow: false,
      });
    }
  } else if (label === 'sugar') {
    const fillH = H * 0.72;
    const pts = [
      [0.0, fillH + 0.02], [innerR * 0.42, fillH + 0.017], [innerR * 0.8, fillH + 0.007], [innerR, fillH - 0.01],
      [innerR, 0.05], [innerR * 0.7, 0.036], [0.0, 0.034],
    ];
    addMesh(contentGroup, latheGeo('jar-fill-sugar:' + H.toFixed(3), pts, 32), jarFillMat('sugar'));
    // блестящие кристаллики на поверхности
    const crystalMat = material('mat-sugar-crystal', () => new THREE.MeshStandardMaterial({ color: 0xfffdf8, roughness: 0.18, metalness: 0.05 }));
    const rngS = mulberry32(751);
    for (let i = 0; i < 30; i++) {
      const a = rngS() * TAU;
      const r = Math.pow(rngS(), 0.7) * innerR * 0.84;
      const y = fillH + 0.022 - 0.045 * Math.pow(r / innerR, 1.5);
      addMesh(contentGroup, geometry('sugar-crystal', () => new THREE.OctahedronGeometry(0.006, 0)), crystalMat, {
        pos: [Math.cos(a) * r, y + 0.004, Math.sin(a) * r],
        scale: [0.7 + rngS() * 0.8, 0.5 + rngS() * 0.6, 0.7 + rngS() * 0.8],
        rot: [rngS() * 2, rngS() * 2, rngS() * 2],
        castShadow: false,
      });
    }
  } else {
    // мука (и запасной вариант)
    const fillH = H * 0.72;
    const pts = [
      [0.0, fillH + 0.02], [innerR * 0.42, fillH + 0.017], [innerR * 0.8, fillH + 0.007], [innerR, fillH - 0.01],
      [innerR, 0.05], [innerR * 0.7, 0.036], [0.0, 0.034],
    ];
    addMesh(contentGroup, latheGeo('jar-fill-flour:' + H.toFixed(3), pts, 32), jarFillMat('flour'));
    const rngF = mulberry32(761);
    for (let i = 0; i < 4; i++) {
      const a = rngF() * TAU;
      const r = 0.02 + rngF() * 0.09;
      addMesh(contentGroup, sphereGeo(1, 10, 8), jarFillMat('flour'), {
        pos: [Math.cos(a) * r, fillH + 0.018, Math.sin(a) * r],
        scale: [0.018 + rngF() * 0.012, 0.012, 0.018 + rngF() * 0.012],
        castShadow: false,
      });
    }
  }

  // крышка: пробковая для корицы/печенья, точёная деревянная для остальных
  const corkLid = label === 'cinnamon' || label === 'cookies';
  const lid = new THREE.Group();
  lid.name = 'jar-lid';
  lid.position.y = H + 0.002;
  g.add(lid);
  if (corkLid) {
    const pts = [
      [0.0, 0.0], [0.1, 0.0], [0.106, 0.006], [0.107, 0.03], [0.098, 0.048], [0.07, 0.058], [0.03, 0.062], [0.0, 0.062],
    ];
    addMesh(lid, latheGeo('jar-lid-cork', pts, 32), m.cork, { castShadow: true });
    addMesh(lid, torusGeo(0.104, 0.006, 8, 36), m.oak, { pos: [0, 0.012, 0], rot: [Math.PI / 2, 0, 0], castShadow: false });
  } else {
    const pts = [
      [0.0, 0.0], [0.108, 0.0], [0.116, 0.007], [0.116, 0.026], [0.105, 0.04], [0.072, 0.048], [0.04, 0.05],
      [0.031, 0.056], [0.031, 0.072], [0.038, 0.082], [0.03, 0.093], [0.0, 0.095],
    ];
    addMesh(lid, latheGeo('jar-lid-wood', pts, 32), m.oak, { castShadow: true });
    addMesh(lid, torusGeo(0.112, 0.005, 8, 36), m.walnut, { pos: [0, 0.012, 0], rot: [Math.PI / 2, 0, 0], castShadow: false });
  }

  // бечёвка на горлышке и бирка
  addTwineRing(g, 0.104, H * 0.93, m.twine, 2, 0.006);
  addHangingTag(g, 0.168, H * 0.8, 0.086);

  // бумажная этикетка спереди
  addArcLabel(g, m.paper[label], 0.1585, 0.118, 1.18, H * 0.4);

  // блики на стекле слева
  const gl1 = addMesh(g, capsuleGeo(0.006, H * 0.38, 4, 8), m.glassHighlight, {
    pos: [-0.105, H * 0.44, 0.108],
    rot: [0.08, -0.72, 0.04],
    castShadow: false,
    receiveShadow: false,
  });
  gl1.renderOrder = 4;
  const gl2 = addMesh(g, capsuleGeo(0.0035, H * 0.16, 4, 8), m.glassHighlight, {
    pos: [-0.128, H * 0.67, 0.075],
    rot: [0.06, -0.95, 0.06],
    castShadow: false,
    receiveShadow: false,
  });
  gl2.renderOrder = 4;

  // тень-пыль у основания
  addFlourDecal(g, 'halo', 0.34, [0, 0.003, 0.01], [-Math.PI / 2, 0, 0], m.decalSmearSoft);

  return g;
}

/* ============================================================================
 * 7. ЭКСПОРТЫ: ВЕСЫ, СКАЛКА, ТЕСТО, МИСКА, УТВАРЬ
 * ========================================================================== */


/**
 * Винтажные кухонные весы: ореховое основание, латунный корпус, круглая шкала
 * со стрелкой, латунная чаша сверху и гравированная табличка.
 * Origin — центр основания (y = 0), «лицо» +Z.
 * userData.needle — группа стрелки (вращение вокруг Z; 0 — вверх).
 * @returns {THREE.Group} ~0.46 x 0.52 x 0.40
 */
export function createScale() {
  const m = M();
  const g = propGroup('Scale', 'kitchen-prop');

  // основание
  addMesh(g, rboxGeo(0.46, 0.024, 0.32, 0.01, 3), m.walnut, { pos: [0, 0.012, 0] });
  addMesh(g, rboxGeo(0.43, 0.05, 0.29, 0.026, 5), m.walnut, { pos: [0, 0.048, 0] });
  addMesh(g, rboxGeo(0.40, 0.008, 0.006, 0.002, 2), m.brass, { pos: [0, 0.058, 0.147], castShadow: false });
  // табличка на передней грани основания
  addDecalPlane(g, m.plaque, 0.14, 0.028, [0, 0.028, 0.1508], [0, 0, 0]);

  // латунный корпус
  addMesh(g, rboxGeo(0.31, 0.30, 0.055, 0.03, 5), m.brass, { pos: [0, 0.22, -0.045] });
  // декоративная накладка-арка над циферблатом
  addMesh(g, rboxGeo(0.22, 0.05, 0.05, 0.024, 4), m.brass, { pos: [0, 0.383, -0.045] });
  // заклёпки
  for (const sx of [-1, 1]) {
    addMesh(g, sphereGeo(0.009, 12, 8), m.brassAged, { pos: [sx * 0.128, 0.118, -0.016] });
    addMesh(g, sphereGeo(0.008, 12, 8), m.brassAged, { pos: [sx * 0.128, 0.075, 0.108] });
  }

  // корпус циферблата
  const dialY = 0.268;
  addMesh(g, cylinderGeo(0.145, 0.145, 0.075, 48), m.brass, { pos: [0, dialY, 0.0125], rot: [Math.PI / 2, 0, 0] });
  addMesh(g, torusGeo(0.143, 0.01, 10, 48), m.brassAged, { pos: [0, dialY, 0.011], rot: [0, 0, 0] });
  // циферблат
  addMesh(g, circleGeo(0.1235, 48), m.dialScale, { pos: [0, dialY, 0.0512], castShadow: false });
  // латунный ободок и внутреннее кольцо
  addMesh(g, torusGeo(0.129, 0.011, 12, 48), m.brass, { pos: [0, dialY, 0.053] });
  addMesh(g, torusGeo(0.122, 0.003, 8, 48), m.brassDark, { pos: [0, dialY, 0.054], castShadow: false });
  // стекло
  const glass = addMesh(g, circleGeo(0.122, 48), m.glass, { pos: [0, dialY, 0.058], castShadow: false, receiveShadow: false });
  glass.renderOrder = 3;

  // стрелка (пивот в центре циферблата)
  const needle = new THREE.Group();
  needle.name = 'scale-needle';
  needle.position.set(0, dialY, 0.060);
  g.add(needle);
  addMesh(needle, rboxGeo(0.0075, 0.098, 0.003, 0.0025, 2), m.brassDark, { pos: [0, 0.036, 0] });
  addMesh(needle, cylinderGeo(0.014, 0.014, 0.005, 20), m.brassAged, { pos: [0, -0.018, 0], rot: [Math.PI / 2, 0, 0] });
  addMesh(needle, geometry('needle-tip', () => new THREE.ConeGeometry(0.007, 0.022, 12)), m.brassDark, { pos: [0, 0.094, 0] });
  needle.rotation.z = 38 * DEG; // ~350 г по шкале 0..1000
  g.userData.needle = needle;

  // центральная латунная гайка
  addMesh(g, cylinderGeo(0.017, 0.019, 0.014, 24), m.brass, { pos: [0, dialY, 0.066], rot: [Math.PI / 2, 0, 0] });
  addMesh(g, sphereGeo(0.0085, 12, 8), m.brassDark, { pos: [0, dialY, 0.074], scale: [1, 1, 0.6] });

  // стойка и чаша сверху
  addMesh(g, cylinderGeo(0.03, 0.038, 0.1, 20), m.brass, { pos: [0, 0.41, -0.03] });
  addMesh(g, torusGeo(0.042, 0.008, 8, 24), m.brassAged, { pos: [0, 0.378, -0.03], rot: [Math.PI / 2, 0, 0] });
  const panPts = [
    [0.0, 0.0], [0.05, 0.003], [0.1, 0.014], [0.14, 0.031], [0.166, 0.048], [0.174, 0.057],
    [0.168, 0.06], [0.16, 0.052], [0.132, 0.037], [0.09, 0.021], [0.04, 0.012], [0.0, 0.009],
  ];
  addMesh(g, latheGeo('scale-pan', panPts, 44), m.brass, { pos: [0, 0.452, -0.03] });
  addMesh(g, torusGeo(0.169, 0.0045, 8, 44), m.brassAged, { pos: [0, 0.509, -0.03], rot: [Math.PI / 2, 0, 0] });
  // лёгкая тень-пыль под основанием
  addFlourDecal(g, 'halo', 0.36, [0.005, 0.003, 0.02], [-Math.PI / 2, 0, 0], m.decalSmearSoft);

  return g;
}

/**
 * Деревянная скалка вдоль оси X: точёная ручка, бочонок, ручки-грибки.
 * Origin — центр основания (y = 0), лежит на плоскости; длина ~0.62.
 * @returns {THREE.Group} ~0.62 x 0.12 x 0.12 (с мучным следом до ~0.63 x 0.27)
 */
export function createRollingPin() {
  const m = M();
  const g = propGroup('RollingPin', 'kitchen-prop');
  const cy = 0.06;

  // бочонок (lathe вдоль локального Y, затем поворот на X)
  const barrelPts = [
    [0.0, 0.0], [0.026, 0.0], [0.034, 0.008], [0.045, 0.02], [0.054, 0.045], [0.058, 0.075],
    [0.06, 0.11], [0.06, 0.29], [0.058, 0.325], [0.054, 0.355], [0.045, 0.38], [0.034, 0.392], [0.026, 0.4], [0.0, 0.4],
  ];
  addMesh(g, latheGeo('rollingpin-barrel', barrelPts, 36), m.oakFine, {
    pos: [-0.2, cy, 0],
    rot: [0, 0, -Math.PI / 2],
    name: 'rollingpin-barrel',
  });

  // ручки-грибки
  const handlePts = [
    [0.0, 0.0], [0.036, 0.0], [0.04, 0.006], [0.04, 0.016], [0.034, 0.026], [0.026, 0.036],
    [0.024, 0.055], [0.028, 0.075], [0.03, 0.092], [0.027, 0.106], [0.018, 0.114], [0.0, 0.116],
  ];
  for (const side of [-1, 1]) {
    const h = addMesh(g, latheGeo('rollingpin-handle', handlePts, 28), m.handle,
      {
        pos: [side * 0.2, cy, 0],
        rot: [0, 0, side > 0 ? -Math.PI / 2 : Math.PI / 2],
        name: side > 0 ? 'handle-right' : 'handle-left',
      });
    // декоративные кольца-проточки
    addMesh(g, torusGeo(0.026, 0.0028, 6, 24), m.walnut, { pos: [side * 0.252, cy, 0], rot: [0, Math.PI / 2, 0] });
    addMesh(g, torusGeo(0.03, 0.0025, 6, 24), m.walnut, { pos: [side * 0.292, cy, 0], rot: [0, Math.PI / 2, 0] });
  }

  // мучной след на столе
  addFlourDecal(g, 'smear', 0.24, [0.09, 0.003, 0.02], [-Math.PI / 2, 0, 0.15], m.decalSmearSoft);

  return g;
}

/* ---------- тесто ---------- */

export function doughGeometry(f) {
  const key = 'dough-geo:' + f.toFixed(2);
  return geometry(key, () => {
    const geo = new THREE.SphereGeometry(1, 36, 26);
    const pos = geo.attributes.position;
    const rx = 0.13 * (1.02 + 0.42 * f);
    const ry = 0.13 * (0.95 - 0.54 * f);
    const rz = 0.13 * (0.98 + 0.34 * f);
    const minY = -0.55 * ry - 0.45 * ry * 0.18;
    for (let i = 0; i < pos.count; i++) {
      let x = pos.getX(i);
      let y = pos.getY(i);
      let z = pos.getZ(i);
      const n = 1 + 0.045 * Math.sin(x * 4.3 + y * 2.1 + 1.1) + 0.032 * Math.sin(z * 5.1 + x * 2.6 + 2.3) + 0.028 * Math.sin((x + z) * 6.3 + y * 3.1 + 0.4);
      x *= n;
      y *= n;
      z *= n;
      let yy = y * ry;
      if (yy < -0.55 * ry) yy = -0.55 * ry + (yy + 0.55 * ry) * 0.18;
      pos.setXYZ(i, x * rx, yy - minY, z * rz);
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
    return geo;
  });
}

/**
 * Шар теста d~0.26; при flattened > 0 (0..1) превращается в лепёшку/основание для пиццы.
 * Origin — центр основания (y = 0).
 * @param {{flattened?: number}} [options]
 * @returns {THREE.Group} d ~0.26 (flattened=0) ... ~0.37, h ~0.20 ... ~0.09
 */
export function createDoughBall(options = {}) {
  const f = clamp(Number.isFinite(options.flattened) ? options.flattened : 0, 0, 1);
  const m = M();
  const g = propGroup('DoughBall', 'kitchen-prop');
  g.userData.flattened = f;

  const rx = 0.13 * (1.02 + 0.42 * f);
  const ry = 0.13 * (0.95 - 0.54 * f);
  const rz = 0.13 * (0.98 + 0.34 * f);
  const minY = -0.55 * ry - 0.45 * ry * 0.18;
  const topH = ry - minY;

  addMesh(g, doughGeometry(f), m.dough, { name: 'dough-body' });

  // мучные мазки и присыпка сверху
  const patches = [
    { x: 0.028, z: 0.02, s: 0.03 },
    { x: -0.042, z: -0.016, s: 0.022 },
    { x: 0.012, z: -0.05, s: 0.018 },
  ];
  for (const p of patches) {
    const q = (p.x / rx) * (p.x / rx) + (p.z / rz) * (p.z / rz);
    const sy = ry * Math.sqrt(Math.max(0.05, 1 - q)) - minY;
    addMesh(g, sphereGeo(1, 14, 8), m.flourPile, {
      pos: [p.x * (1 + f * 0.3), sy - 0.004 + 0.006, p.z * (1 + f * 0.3)],
      scale: [p.s * (1 + f * 0.4), 0.006, p.s * 0.78 * (1 + f * 0.4)],
      rot: [0, 0.4, 0],
      castShadow: false,
    });
  }
  const rng = mulberry32(811);
  for (let i = 0; i < 14; i++) {
    const a = rng() * TAU;
    const rr = Math.pow(rng(), 0.55) * 0.55;
    const px = Math.cos(a) * rx * rr;
    const pz = Math.sin(a) * rz * rr;
    const q = (px / rx) * (px / rx) + (pz / rz) * (pz / rz);
    const sy = ry * Math.sqrt(Math.max(0.08, 1 - q)) - minY;
    addMesh(g, sphereGeo(1, 8, 6), m.flourPile, {
      pos: [px, sy + 0.002, pz],
      scale: [0.007 + rng() * 0.007, 0.003, 0.007 + rng() * 0.007],
      castShadow: false,
    });
  }
  // слабая пыльная тень у основания
  addFlourDecal(g, 'halo', Math.max(0.3, rx * 2.4), [0, 0.002, 0], [-Math.PI / 2, 0, 0], m.decalSmearSoft);

  return g;
}

/* ---------- миска ---------- */

export const BOWL_COLORS = {
  cream: 'ceramicCream',
  terracotta: 'ceramicTerracotta',
  sage: 'ceramicSage',
  white: 'ceramicWhite',
  pink: 'ceramicPink',
};

/**
 * Керамическая миска для теста d~0.48 с тестом и мучными следами.
 * Origin — центр основания (y = 0), «лицо» +Z.
 * @param {{color?: 'cream'|'terracotta'|'sage'|'white'|'pink', withDough?: boolean}} [options]
 * @returns {THREE.Group} d ~0.49, h ~0.21 (+тесто до ~0.22)
 */
export function createMixingBowl(options = {}) {
  const colorKey = BOWL_COLORS[options.color] ? options.color : 'cream';
  const withDough = options.withDough !== false;
  const m = M();
  const g = propGroup('MixingBowl', 'kitchen-prop');
  g.userData.color = colorKey;
  g.userData.withDough = withDough;

  const ceramicMat = m[BOWL_COLORS[colorKey]];
  const accentMat = colorKey === 'terracotta' ? m.ceramicCream : colorKey === 'sage' ? m.ceramicCream : m.ceramicTerracotta;

  const bowlPts = [
    [0.0, 0.009], [0.075, 0.009], [0.096, 0.007], [0.108, 0.002], [0.13, 0.007], [0.168, 0.028],
    [0.2, 0.062], [0.226, 0.108], [0.24, 0.152], [0.246, 0.186], [0.248, 0.201], [0.246, 0.211],
    [0.239, 0.217], [0.232, 0.213], [0.231, 0.2], [0.226, 0.176], [0.213, 0.14], [0.192, 0.103],
    [0.163, 0.072], [0.128, 0.052], [0.086, 0.042], [0.04, 0.039], [0.0, 0.039],
  ];
  addMesh(g, latheGeo('mixing-bowl', bowlPts, 52), ceramicMat, { name: 'bowl-ceramic' });

  // ободок и декоративные пояски
  addMesh(g, torusGeo(0.2405, 0.0075, 10, 52), ceramicMat, { pos: [0, 0.211, 0], rot: [Math.PI / 2, 0, 0] });
  addMesh(g, torusGeo(0.2365, 0.0032, 8, 52), accentMat, { pos: [0, 0.168, 0], rot: [Math.PI / 2, 0, 0], castShadow: false });
  addMesh(g, torusGeo(0.227, 0.0022, 8, 52), accentMat, { pos: [0, 0.15, 0], rot: [Math.PI / 2, 0, 0], castShadow: false });
  // ножка-кольцо
  addMesh(g, torusGeo(0.1, 0.008, 8, 40), m.terracottaLight, { pos: [0, 0.0082, 0], rot: [Math.PI / 2, 0, 0], castShadow: false });

  // мучные следы на внутренней стенке и дне
  addFlourDecal(g, 'halo', 0.34, [0, 0.058, 0], [-Math.PI / 2, 0, 0], m.decalSmearSoft);
  addFlourDecal(g, 'smear', 0.2, [0.05, 0.061, -0.05], [-Math.PI / 2, 0.4, 0], m.decalSmear);
  // мучной мазок на внешней стенке спереди
  addFlourDecal(g, 'smear', 0.14, [0.155, 0.105, 0.16], [0.35, 0.75, 0.2], m.decalSmearSoft);

  if (withDough) {
    const dough = createDoughBall({});
    dough.scale.setScalar(0.8);
    dough.position.set(0.005, 0.048, 0.005);
    dough.rotation.y = 0.6;
    g.add(dough);
    // присыпка вокруг теста
    const rng = mulberry32(823);
    for (let i = 0; i < 8; i++) {
      const a = rng() * TAU;
      const r = 0.1 + rng() * 0.055;
      addMesh(g, sphereGeo(1, 8, 6), m.flourPile, {
        pos: [Math.cos(a) * r, 0.067 + rng() * 0.012, Math.sin(a) * r],
        scale: [0.012 + rng() * 0.014, 0.004, 0.012 + rng() * 0.012],
        castShadow: false,
      });
    }
  } else {
    // без теста: горка муки на дне
    addMesh(g, sphereGeo(1, 18, 10), m.flourPile, {
      pos: [0.005, 0.056, 0.01],
      scale: [0.085, 0.032, 0.075],
      name: 'flour-in-bowl',
    });
    const rng = mulberry32(829);
    for (let i = 0; i < 10; i++) {
      const a = rng() * TAU;
      const r = rng() * 0.11;
      addMesh(g, sphereGeo(1, 8, 6), m.flourPile, {
        pos: [Math.cos(a) * r, 0.07 + rng() * 0.012, Math.sin(a) * r],
        scale: [0.01 + rng() * 0.012, 0.003, 0.01 + rng() * 0.012],
        castShadow: false,
      });
    }
  }

  return g;
}

/* ---------- стакан с утварью ---------- */

/**
 * Керамический стакан-крошон с деревянной ложкой, венчиком и лопаткой.
 * Origin — центр основания (y = 0), «лицо» +Z.
 * @returns {THREE.Group} d ~0.27, h ~0.49
 */
export function createUtensilCrock() {
  const m = M();
  const g = propGroup('UtensilCrock', 'kitchen-prop');

  // стакан
  const crockPts = [
    [0.0, 0.006], [0.085, 0.006], [0.1, 0.002], [0.106, 0.008], [0.11, 0.03], [0.116, 0.075],
    [0.12, 0.13], [0.124, 0.185], [0.128, 0.224], [0.133, 0.24], [0.136, 0.247], [0.133, 0.254],
    [0.125, 0.253], [0.119, 0.243], [0.113, 0.215], [0.106, 0.16], [0.1, 0.095], [0.092, 0.055],
    [0.06, 0.046], [0.0, 0.044],
  ];
  addMesh(g, latheGeo('crock-body', crockPts, 40), m.ceramicCream, { name: 'crock-ceramic' });
  // терракотовый поясок
  addMesh(g, cylinderGeo(0.1245, 0.1195, 0.044, 40, true), m.ceramicTerracotta, { pos: [0, 0.132, 0], castShadow: false });
  addMesh(g, torusGeo(0.1202, 0.0028, 8, 40), m.ceramicTerracotta, { pos: [0, 0.108, 0], rot: [Math.PI / 2, 0, 0], castShadow: false });
  addMesh(g, torusGeo(0.1252, 0.0028, 8, 40), m.ceramicTerracotta, { pos: [0, 0.156, 0], rot: [Math.PI / 2, 0, 0], castShadow: false });
  // ободок
  addMesh(g, torusGeo(0.131, 0.0075, 10, 40), m.ceramicCream, { pos: [0, 0.249, 0], rot: [Math.PI / 2, 0, 0] });
  // эмблема-колосок спереди
  addMesh(g, circleGeo(0.03, 28), emblemMat(), { pos: [0, 0.192, 0.1235], castShadow: false, receiveShadow: false });
  // ножка
  addMesh(g, torusGeo(0.09, 0.006, 8, 36), m.ceramicTerracotta, { pos: [0, 0.006, 0], rot: [Math.PI / 2, 0, 0], castShadow: false });

  const insideY = 0.07;

  // 1. деревянная ложка
  const spoon = new THREE.Group();
  spoon.name = 'utensil-spoon';
  spoon.position.set(-0.032, insideY, -0.012);
  spoon.rotation.set(-0.12, 0.18, 0.2);
  g.add(spoon);
  {
    const L = 0.275;
    const bowlR = 0.046;
    addMesh(spoon, cylinderGeo(0.011, 0.0155, L, 14), m.oak, { pos: [0, L / 2, 0] });
    addMesh(spoon, sphereGeo(0.016, 14, 10), m.oak, { pos: [0, L + 0.002, 0], scale: [1, 0.9, 1] });
    // чаша ложки
    addMesh(spoon, sphereGeo(1, 24, 16), m.oak, {
      pos: [0, L + bowlR * 0.85, 0],
      scale: [bowlR * 0.8, bowlR * 1.02, bowlR * 0.42],
      rot: [0.28, 0, 0],
    });
    addMesh(spoon, sphereGeo(1, 20, 12), m.handle, {
      pos: [0, L + bowlR * 0.92, bowlR * 0.12],
      scale: [bowlR * 0.6, bowlR * 0.8, bowlR * 0.24],
      rot: [0.28, 0, 0],
      castShadow: false,
    });
  }

  // 2. венчик
  const whisk = new THREE.Group();
  whisk.name = 'utensil-whisk';
  whisk.position.set(0.042, insideY, 0.012);
  whisk.rotation.set(0.1, -0.2, -0.16);
  g.add(whisk);
  {
    const topHandle = 0.355;
    addMesh(whisk, cylinderGeo(0.013, 0.019, 0.16, 16), m.handle, { pos: [0, 0.275, 0] });
    addMesh(whisk, sphereGeo(0.019, 16, 10), m.walnut, { pos: [0, topHandle, 0], scale: [1, 0.85, 1] });
    addMesh(whisk, torusGeo(0.018, 0.004, 8, 20), m.brass, { pos: [0, 0.195, 0], rot: [Math.PI / 2, 0, 0], castShadow: false });
    // проволочные петли
    for (let i = 0; i < 5; i++) {
      const loop = addMesh(whisk, torusGeo(0.03, 0.0028, 6, 28), m.steelWire, {
        pos: [0, 0.125, 0],
        rot: [0, (i / 5) * Math.PI, 0],
        scale: [1, 2.25, 1],
        castShadow: false,
      });
      loop.name = 'whisk-wire';
    }
    for (let i = 0; i < 3; i++) {
      addMesh(whisk, torusGeo(0.02 - i * 0.004, 0.0024, 6, 24), m.steelWire, {
        pos: [0, 0.16 - i * 0.05, 0],
        rot: [Math.PI / 2, 0, 0],
        scale: [1, 1, 1],
        castShadow: false,
      });
    }
  }

  // 3. деревянная лопатка
  const spatula = new THREE.Group();
  spatula.name = 'utensil-spatula';
  spatula.position.set(-0.004, insideY, 0.045);
  spatula.rotation.set(-0.2, 0.08, 0.05);
  g.add(spatula);
  {
    addMesh(spatula, cylinderGeo(0.012, 0.017, 0.15, 14), m.handle, { pos: [0, 0.225, 0] });
    addMesh(spatula, sphereGeo(0.017, 14, 10), m.handle, { pos: [0, 0.302, 0] });
    const blade = addMesh(spatula, rboxGeo(0.082, 0.13, 0.014, 0.012, 4), m.beech, {
      pos: [0, 0.36, 0],
    });
    blade.name = 'spatula-blade';
    // прорези
    for (const sx of [-0.017, 0.017]) {
      addMesh(spatula, rboxGeo(0.008, 0.07, 0.0155, 0.003, 2), m.walnut, { pos: [sx, 0.365, 0], castShadow: false });
    }
  }

  return g;
}
