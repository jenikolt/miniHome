/**
 * props/kitchen/props-accents.js — радио, колокольчик, часы, свеча, рукавица,
 * горшочек мёда, совок и банка печенья (8 публичных пропсов).
 * Часть разбиения props-kitchen.js.
 */

import * as THREE from 'three';
import {
  TAU, mulberry32, material, geometry, addMesh, propGroup, rboxGeo, cylinderGeo, sphereGeo, torusGeo,
  latheGeo, capsuleGeo, extrudeGeo, tubeGeo,
} from './core.js';
import { M, addArcLabel, addDecalPlane, addFlourDecal, addTwineRing, addHangingTag, circleGeo } from './materials.js';
import { embroideryMat } from './props-ingredients.js';

/* ============================================================================
 * 11. ЭКСПОРТЫ: РАДИО, КОЛОКОЛЬЧИК, НАСТЕННЫЕ ЧАСЫ
 * ========================================================================== */

/**
 * Винтажное деревянное радио: ореховый корпус, дубовая передняя панель, тканевая
 * решётка с деревянными ламелями, подсвеченная шкала настройки, латунные ручки,
 * кожаная ручка для переноски сверху и латунная табличка.
 * Origin — центр основания (y = 0), «лицо» +Z.
 * userData:
 *   dialLight — меш шкалы (MeshStandardMaterial: map + emissiveMap; меняйте emissiveIntensity 0..1.2);
 *   knobs     — [knobA, knobB] — группы ручек (вращение вокруг оси Z).
 * @returns {THREE.Group} ~0.51 x 0.36 x 0.23
 */
export function createRadio() {
  const m = M();
  const g = propGroup('Radio', 'kitchen-prop');

  // цоколь и корпус
  addMesh(g, rboxGeo(0.51, 0.026, 0.175, 0.01, 3), m.walnut, { pos: [0, 0.013, 0], name: 'radio-plinth' });
  addMesh(g, rboxGeo(0.5, 0.288, 0.16, 0.034, 6), m.walnut, { pos: [0, 0.17, 0], name: 'radio-cabinet' });
  // передняя панель из светлого дуба
  addMesh(g, rboxGeo(0.46, 0.252, 0.018, 0.03, 5), m.oakFine, { pos: [0, 0.17, 0.081], name: 'radio-front' });

  // --- решётка динамика ---
  const gx = -0.105;
  const gy = 0.18;
  addMesh(g, rboxGeo(0.228, 0.186, 0.006, 0.018, 3), m.walnut, { pos: [gx, gy, 0.0905], name: 'grille-backing' });
  const cloth = addMesh(g, geometry('radio-cloth-plane', () => new THREE.PlaneGeometry(0.21, 0.17)), m.radioCloth, {
    pos: [gx, gy, 0.095],
    castShadow: false,
    name: 'grille-cloth',
  });
  // рамка
  for (const sy of [-1, 1]) {
    addMesh(g, rboxGeo(0.244, 0.014, 0.015, 0.005, 2), m.walnut, { pos: [gx, gy + sy * 0.098, 0.097] });
  }
  for (const sx of [-1, 1]) {
    addMesh(g, rboxGeo(0.014, 0.182, 0.015, 0.005, 2), m.walnut, { pos: [gx + sx * 0.115, gy, 0.097] });
  }
  // латунные уголки рамки
  for (const sx of [-1, 1]) {
    for (const sy of [-1, 1]) {
      addMesh(g, sphereGeo(0.006, 10, 8), m.brassAged, { pos: [gx + sx * 0.115, gy + sy * 0.098, 0.1035], scale: [1, 1, 0.55], castShadow: false });
    }
  }
  // деревянные ламели
  for (const dy of [-0.066, -0.022, 0.022, 0.066]) {
    addMesh(g, rboxGeo(0.204, 0.0068, 0.013, 0.003, 2), m.walnut, { pos: [gx, gy + dy, 0.1015] });
  }

  // --- шкала настройки ---
  const dx = 0.125;
  const dy = 0.232;
  addMesh(g, rboxGeo(0.208, 0.088, 0.014, 0.015, 3), m.brassAged, { pos: [dx, dy, 0.0925], name: 'dial-bezel' });
  addMesh(g, rboxGeo(0.19, 0.073, 0.008, 0.01, 2), m.walnut, { pos: [dx, dy, 0.0975], name: 'dial-recess' });
  const dialMesh = addMesh(g, geometry('radio-dial-plane', () => new THREE.PlaneGeometry(0.18, 0.0675)), m.dialRadio, {
    pos: [dx, dy, 0.1028],
    castShadow: false,
    name: 'radio-dial-light',
  });
  g.userData.dialLight = dialMesh;
  // маленькие латунные винтики по углам шкалы
  for (const sx of [-1, 1]) {
    for (const sy of [-1, 1]) {
      addMesh(g, sphereGeo(0.0042, 8, 6), m.brass, { pos: [dx + sx * 0.096, dy + sy * 0.036, 0.1005], scale: [1, 1, 0.6], castShadow: false });
    }
  }

  // --- ручки ---
  g.userData.knobs = [];
  const knobDefs = [{ x: 0.078, ang: 0.55 }, { x: 0.172, ang: -0.7 }];
  knobDefs.forEach((kd, i) => {
    const knob = new THREE.Group();
    knob.name = 'radio-knob-' + (i + 1);
    knob.position.set(kd.x, 0.112, 0.105);
    knob.rotation.z = kd.ang;
    g.add(knob);
    addMesh(knob, cylinderGeo(0.026, 0.028, 0.032, 28), m.brass, { rot: [Math.PI / 2, 0, 0], pos: [0, 0, 0.014] });
    addMesh(knob, torusGeo(0.0265, 0.0048, 8, 28), m.brassAged, { pos: [0, 0, 0.0295] });
    addMesh(knob, torusGeo(0.016, 0.003, 6, 24), m.brassDark, { pos: [0, 0, 0.0305], castShadow: false });
    addMesh(knob, rboxGeo(0.0045, 0.017, 0.004, 0.0018, 1), m.walnut, { pos: [0, 0.011, 0.0325], castShadow: false });
    g.userData.knobs.push(knob);
  });

  // табличка
  addDecalPlane(g, m.plaque, 0.122, 0.03, [0.125, 0.064, 0.0908], [0, 0, 0]);

  // кожаная ручка сверху
  const strapPts = [
    [-0.055, 0.313, -0.004], [-0.046, 0.335, -0.004], [-0.02, 0.348, -0.002],
    [0.0, 0.351, 0.0], [0.02, 0.348, 0.002], [0.046, 0.335, 0.004], [0.055, 0.313, 0.004],
  ];
  addMesh(g, tubeGeo(strapPts, 0.0078, 28, 8), m.handle, { name: 'radio-strap' });
  for (const sx of [-1, 1]) {
    addMesh(g, sphereGeo(0.011, 14, 8), m.brassAged, { pos: [sx * 0.058, 0.314, 0.0], scale: [1, 0.7, 1] });
  }

  return g;
}

/**
 * Латунный ресторанный колокольчик на точёном ореховом основании.
 * Origin — центр основания (y = 0), «лицо» +Z (кнопка направлена вверх, +Y).
 * userData.button — группа кнопки-ударника (origin в основании кнопки, y ~ 0.096); для «звона» её можно утапливать
 * (например, button.position.y = baseY - 0.012) и отпускать.
 * @returns {THREE.Group} d ~0.16, h ~0.15
 */
export function createBell() {
  const m = M();
  const g = propGroup('Bell', 'kitchen-prop');

  // основание
  const basePts = [
    [0.0, 0.0], [0.07, 0.0], [0.079, 0.004], [0.082, 0.011], [0.08, 0.018],
    [0.072, 0.022], [0.04, 0.024], [0.0, 0.024],
  ];
  addMesh(g, latheGeo('bell-base', basePts, 40), m.walnut, { name: 'bell-base' });
  addMesh(g, torusGeo(0.066, 0.003, 8, 40), m.brass, { pos: [0, 0.0235, 0], rot: [Math.PI / 2, 0, 0], castShadow: false });

  // купол
  const domeGeo = geometry('bell-dome', () => new THREE.SphereGeometry(0.071, 40, 22, 0, TAU, 0, Math.PI / 2));
  addMesh(g, domeGeo, m.brass, { pos: [0, 0.024, 0], scale: [1, 0.96, 1], name: 'bell-dome' });
  addMesh(g, torusGeo(0.071, 0.0045, 8, 44), m.brass, { pos: [0, 0.024, 0], rot: [Math.PI / 2, 0, 0], name: 'bell-rim' });
  // гравированное кольцо на куполе
  addMesh(g, torusGeo(0.038, 0.0016, 6, 36), m.brassAged, { pos: [0, 0.082, 0], rot: [Math.PI / 2, 0, 0], castShadow: false });
  // воротничок
  addMesh(g, cylinderGeo(0.016, 0.02, 0.012, 20), m.brassAged, { pos: [0, 0.093, 0] });
  addMesh(g, torusGeo(0.018, 0.003, 6, 24), m.brass, { pos: [0, 0.088, 0], rot: [Math.PI / 2, 0, 0] });

  // кнопка-ударник
  const button = new THREE.Group();
  button.name = 'bell-button';
  button.position.set(0, 0.096, 0);
  g.add(button);
  addMesh(button, cylinderGeo(0.0075, 0.009, 0.032, 16), m.brassAged, { pos: [0, 0.016, 0] });
  addMesh(button, cylinderGeo(0.027, 0.025, 0.011, 28), m.brass, { pos: [0, 0.034, 0], name: 'button-cap' });
  addMesh(button, sphereGeo(1, 24, 12), m.brass, { pos: [0, 0.04, 0], scale: [0.027, 0.012, 0.027], name: 'button-top' });
  addMesh(button, torusGeo(0.024, 0.0022, 6, 28), m.brassAged, { pos: [0, 0.0485, 0], rot: [Math.PI / 2, 0, 0], castShadow: false });
  g.userData.button = button;

  return g;
}

/* ---------- часы ---------- */

export function clockHandGeo(kind) {
  return geometry('clock-hand-' + kind, () => {
    const s = new THREE.Shape();
    let depth;
    let bevel;
    if (kind === 'hour') {
      depth = 0.004; bevel = 0.0015;
      s.moveTo(0, -0.02);
      s.lineTo(0.009, -0.012);
      s.lineTo(0.006, 0.0);
      s.lineTo(0.011, 0.062);
      s.lineTo(0, 0.098);
      s.lineTo(-0.011, 0.062);
      s.lineTo(-0.006, 0.0);
      s.lineTo(-0.009, -0.012);
      s.closePath();
    } else if (kind === 'minute') {
      depth = 0.0035; bevel = 0.0013;
      s.moveTo(0, -0.024);
      s.lineTo(0.007, -0.014);
      s.lineTo(0.0045, 0.0);
      s.lineTo(0.008, 0.092);
      s.lineTo(0, 0.146);
      s.lineTo(-0.008, 0.092);
      s.lineTo(-0.0045, 0.0);
      s.lineTo(-0.007, -0.014);
      s.closePath();
    } else {
      depth = 0.002; bevel = 0.0;
      s.moveTo(0, -0.03);
      s.lineTo(0.0028, -0.02);
      s.lineTo(0.002, 0.0);
      s.lineTo(0.0024, 0.122);
      s.lineTo(0, 0.158);
      s.lineTo(-0.0024, 0.122);
      s.lineTo(-0.002, 0.0);
      s.lineTo(-0.0028, -0.02);
      s.closePath();
    }
    const g = new THREE.ExtrudeGeometry(s, {
      depth,
      bevelEnabled: bevel > 0,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelSegments: 2,
      curveSegments: 8,
      steps: 1,
    });
    g.translate(0, 0, -depth / 2);
    return g;
  });
}

/**
 * Деревянные настенные часы с кремовым циферблатом (canvas-разметка, арабские цифры,
 * надпись «ТЁПЛЫЙ УГОЛ»), резным навершием, латунными гвоздиками и стрелками.
 * ПОДВЕСНЫЕ/НАСТЕННЫЕ: origin — центр циферблата на плоскости стены (z = 0, +Z — наружу).
 * Корпус d ~0.46; с навершием и петлёй общая высота ~0.58 (от y ~ -0.28 до y ~ +0.30).
 *
 * userData:
 *   hour, minute, second — группы стрелок (пивот в центре циферблата).
 *   rotation.z = 0 — стрелка на 12 часах; по часовой стрелке — отрицательный угол:
 *     hour.rotation.z   = -((h % 12) + m / 60) * Math.PI / 6;
 *     minute.rotation.z = -(m + s / 60) * Math.PI / 30;
 *     second.rotation.z = -s * Math.PI / 30;
 * @returns {THREE.Group}
 */
export function createWallClock() {
  const m = M();
  const g = propGroup('WallClock', 'kitchen-prop');

  // задняя деревянная тарелка
  addMesh(g, cylinderGeo(0.222, 0.222, 0.018, 48), m.walnut, { pos: [0, 0, 0.009], rot: [Math.PI / 2, 0, 0], name: 'clock-back' });
  // декоративная тыльная окантовка
  addMesh(g, torusGeo(0.218, 0.012, 10, 56), m.walnut, { pos: [0, 0, 0.016], name: 'clock-back-rim' });

  // циферблат
  addMesh(g, circleGeo(0.177, 64), m.clockDial, { pos: [0, 0, 0.043], castShadow: false, name: 'clock-face' });
  // деревянный обод
  const bezel = addMesh(g, torusGeo(0.203, 0.027, 18, 64), m.walnut, { pos: [0, 0, 0.046], name: 'clock-bezel' });
  // латунная окантовка циферблата
  addMesh(g, torusGeo(0.176, 0.005, 10, 56), m.brass, { pos: [0, 0, 0.0505], name: 'clock-brass-ring' });
  // латунные гвоздики на ободе по часам
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU - Math.PI / 2;
    addMesh(g, sphereGeo(0.0058, 10, 8), m.brass, {
      pos: [Math.cos(a) * 0.208, Math.sin(a) * 0.208, 0.07],
      scale: [1, 1, 0.55],
      castShadow: false,
    });
  }

  // стрелки
  const handMat = material('mat-clock-hand', () => new THREE.MeshStandardMaterial({ color: 0x33231a, roughness: 0.42, metalness: 0.35 }));
  const secondMat = material('mat-clock-second', () => new THREE.MeshStandardMaterial({ color: 0xb23a2a, roughness: 0.48, metalness: 0.25 }));

  const hour = new THREE.Group();
  hour.name = 'clock-hand-hour';
  hour.position.set(0, 0, 0.046);
  g.add(hour);
  addMesh(hour, clockHandGeo('hour'), handMat, { castShadow: false, name: 'clock-hand-hour-mesh' });

  const minute = new THREE.Group();
  minute.name = 'clock-hand-minute';
  minute.position.set(0, 0, 0.05);
  g.add(minute);
  addMesh(minute, clockHandGeo('minute'), handMat, { castShadow: false, name: 'clock-hand-minute-mesh' });

  const second = new THREE.Group();
  second.name = 'clock-hand-second';
  second.position.set(0, 0, 0.054);
  g.add(second);
  addMesh(second, clockHandGeo('second'), secondMat, { castShadow: false, name: 'clock-hand-second-mesh' });

  // центральная латунная ось
  addMesh(g, cylinderGeo(0.017, 0.019, 0.01, 28), m.brass, { pos: [0, 0, 0.055], rot: [Math.PI / 2, 0, 0], name: 'clock-hub' });
  addMesh(g, sphereGeo(0.0075, 14, 10), m.brassDark, { pos: [0, 0, 0.0615], scale: [1, 1, 0.6] });

  // стекло
  const glass = addMesh(g, circleGeo(0.176, 56), m.glass, { pos: [0, 0, 0.068], castShadow: false, receiveShadow: false, name: 'clock-glass' });
  glass.renderOrder = 3;
  // латунное кольцо-держатель стекла
  addMesh(g, torusGeo(0.181, 0.005, 8, 56), m.brassAged, { pos: [0, 0, 0.068], castShadow: false });

  // резное навершие
  addMesh(g, torusGeo(0.03, 0.011, 10, 28, 4.4), m.walnut, { pos: [-0.05, 0.232, 0.032], rot: [0, 0, -0.5], name: 'clock-scroll-left' });
  addMesh(g, torusGeo(0.03, 0.011, 10, 28, 4.4), m.walnut, { pos: [0.05, 0.232, 0.032], rot: [Math.PI, 0, 0.5], name: 'clock-scroll-right' });
  addMesh(g, sphereGeo(1, 22, 14), m.walnut, { pos: [0, 0.243, 0.034], scale: [0.024, 0.028, 0.018], name: 'clock-finial' });
  addMesh(g, torusGeo(0.015, 0.0042, 8, 26), m.brass, { pos: [0, 0.279, 0.013], name: 'clock-hanging-loop' });
  // нижняя подвеска-капля
  addMesh(g, sphereGeo(1, 18, 12), m.walnut, { pos: [0, -0.236, 0.03], scale: [0.017, 0.02, 0.015], name: 'clock-drop' });
  addMesh(g, cylinderGeo(0.013, 0.007, 0.03, 16), m.walnut, { pos: [0, -0.262, 0.028], name: 'clock-drop-tip' });
  addMesh(g, torusGeo(0.012, 0.0035, 6, 20), m.brassAged, { pos: [0, -0.237, 0.03], rot: [0, 0, 0], castShadow: false });

  // время 10:10:35 — классическая «витринная» поза
  hour.rotation.z = -((10 + 10 / 60) * Math.PI) / 6;
  minute.rotation.z = -(10 * Math.PI) / 30;
  second.rotation.z = -(35 * Math.PI) / 30;

  g.userData.hour = hour;
  g.userData.minute = minute;
  g.userData.second = second;

  return g;
}

/* ============================================================================
 * 12. ЭКСПОРТЫ (БОНУС): СВЕЧА, РУКАВИЦА, МЁД, СОВОК, БАНКА ПЕЧЕНЬЯ
 * ========================================================================== */

/**
 * Свеча в латунном подсвечнике с ручкой-кольцом, потёками воска и огоньком.
 * Origin — центр основания (y = 0), «лицо» +Z. Свет не создаёт (только меши).
 * userData: { flame, flameCore, wax } — пламя (группа), ядро пламени и восковой столбик
 * (для лёгкого мерцания: flame.scale / flame.rotation).
 * @returns {THREE.Group} d ~0.21 (с ручкой), h ~0.245
 */
export function createCandle() {
  const m = M();
  const g = propGroup('Candle', 'kitchen-prop');

  // латунный подсвечник-блюдце
  const saucerPts = [
    [0.0, 0.004], [0.048, 0.004], [0.062, 0.002], [0.071, 0.006], [0.078, 0.012],
    [0.08, 0.018], [0.076, 0.021], [0.068, 0.015], [0.056, 0.009], [0.03, 0.008], [0.0, 0.008],
  ];
  addMesh(g, latheGeo('candle-saucer', saucerPts, 40), m.brass, { name: 'candle-saucer' });
  addMesh(g, torusGeo(0.074, 0.003, 8, 36), m.brassAged, { pos: [0, 0.017, 0], rot: [Math.PI / 2, 0, 0], castShadow: false });
  // ручка-кольцо сбоку
  addMesh(g, torusGeo(0.018, 0.0045, 8, 26), m.brass, { pos: [0.093, 0.012, 0], rot: [Math.PI / 2, 0, 0], name: 'candle-handle' });
  addMesh(g, sphereGeo(0.009, 12, 8), m.brassAged, { pos: [0.076, 0.012, 0] });

  // чашечка подсвечника
  addMesh(g, cylinderGeo(0.038, 0.043, 0.03, 28), m.brass, { pos: [0, 0.028, 0] });
  addMesh(g, torusGeo(0.038, 0.0045, 8, 28), m.brassAged, { pos: [0, 0.044, 0], rot: [Math.PI / 2, 0, 0] });
  addMesh(g, cylinderGeo(0.034, 0.038, 0.012, 24), m.brassAged, { pos: [0, 0.046, 0] });

  // восковой столбик
  const wax = addMesh(g, cylinderGeo(0.029, 0.032, 0.132, 28), m.wax, { pos: [0, 0.108, 0], name: 'candle-wax' });
  addMesh(g, sphereGeo(1, 24, 12), m.wax, { pos: [0, 0.174, 0], scale: [0.03, 0.009, 0.03] });
  // потёки воска
  const rng = mulberry32(1311);
  for (let i = 0; i < 5; i++) {
    const a = rng() * TAU;
    const rr = 0.031;
    const yy = 0.128 + rng() * 0.048;
    const len = 0.022 + rng() * 0.028;
    addMesh(g, sphereGeo(1, 12, 8), m.wax, {
      pos: [Math.cos(a) * rr, yy - len * 0.3, Math.sin(a) * rr],
      scale: [0.0075, len, 0.008],
      rot: [Math.sin(a) * 0.08, 0, -Math.cos(a) * 0.08],
      castShadow: false,
    });
  }
  // лужица воска у основания столбика
  addMesh(g, torusGeo(0.028, 0.0075, 8, 24), m.wax, { pos: [0, 0.047, 0], rot: [Math.PI / 2, 0, 0], scale: [1, 1, 0.7], castShadow: false });

  // фитиль
  addMesh(g, cylinderGeo(0.0022, 0.003, 0.022, 8), m.wick, { pos: [0.001, 0.19, 0], rot: [0.1, 0, -0.08], castShadow: false });

  // пламя
  const flame = new THREE.Group();
  flame.name = 'candle-flame';
  flame.position.set(0.002, 0.198, 0);
  g.add(flame);
  const flamePts = [
    [0.0, 0.0], [0.006, 0.004], [0.0105, 0.012], [0.012, 0.022], [0.0105, 0.033],
    [0.007, 0.044], [0.0035, 0.052], [0.0, 0.058],
  ];
  const flameGeo = latheGeo('candle-flame-geo', flamePts, 18);
  const outer = addMesh(flame, flameGeo, m.flame, { castShadow: false, receiveShadow: false, name: 'flame-outer' });
  outer.renderOrder = 6;
  const core = addMesh(flame, flameGeo, m.flameCore, { pos: [0, 0.004, 0], scale: [0.58, 0.62, 0.58], castShadow: false, receiveShadow: false, name: 'flame-core' });
  core.renderOrder = 5;

  g.userData.flame = flame;
  g.userData.flameCore = core;
  g.userData.wax = wax;
  return g;
}

/**
 * Стёганая кухонная рукавица (прихватка) из терракотовой ткани с кремовой льняной
 * манжетой, петелькой и вышивкой-колосками.
 * ПОДВЕСНАЯ: origin — точка подвеса (верх петельки, y = 0); рукавица уходит вниз до y ~ -0.38, лицо +Z.
 * @returns {THREE.Group} h ~0.40, w ~0.30
 */
export function createOvenMitt() {
  const m = M();
  const g = propGroup('OvenMitt', 'kitchen-prop');
  g.userData.origin = 'suspension-top';

  // петелька (верх в y ~ 0)
  addMesh(g, torusGeo(0.024, 0.0065, 8, 28), m.linenTerracotta, { pos: [0, -0.026, 0.004], scale: [0.72, 1, 0.55], name: 'mitt-loop' });

  // силуэт рукавицы
  const s = new THREE.Shape();
  s.moveTo(-0.085, -0.045);
  s.lineTo(0.085, -0.045);
  s.quadraticCurveTo(0.1, -0.045, 0.1, -0.072);
  s.lineTo(0.102, -0.142);
  // большой палец справа
  s.bezierCurveTo(0.15, -0.152, 0.176, -0.19, 0.162, -0.232);
  s.bezierCurveTo(0.152, -0.266, 0.118, -0.278, 0.1, -0.258);
  s.lineTo(0.11, -0.325);
  // скруглённый низ
  s.bezierCurveTo(0.112, -0.362, 0.082, -0.378, 0.04, -0.378);
  s.lineTo(-0.04, -0.378);
  s.bezierCurveTo(-0.082, -0.378, -0.106, -0.36, -0.106, -0.322);
  s.lineTo(-0.102, -0.125);
  s.quadraticCurveTo(-0.1, -0.045, -0.085, -0.045);
  s.closePath();

  const mittGeo = extrudeGeo(s, 0.042, { bevelThickness: 0.014, bevelSize: 0.013, bevelSegments: 4, curveSegments: 22 });
  mittGeo.translate(0, 0, -0.021);
  addMesh(g, mittGeo, m.quilt, { name: 'mitt-body' });

  // кремовая манжета
  addMesh(g, rboxGeo(0.2, 0.076, 0.084, 0.028, 5), m.linen, { pos: [0, -0.078, 0], name: 'mitt-cuff' });
  addMesh(g, rboxGeo(0.204, 0.012, 0.086, 0.0055, 2), m.linenTerracotta, { pos: [0, -0.052, 0], castShadow: false });
  addMesh(g, rboxGeo(0.203, 0.008, 0.086, 0.004, 2), m.linenTerracotta, { pos: [0, -0.11, 0], castShadow: false });

  // вышивка-колоски на лицевой стороне
  const emb = addDecalPlane(g, embroideryMat(), 0.105, 0.105, [0.0, -0.215, 0.0385], [0.0, 0, 0]);
  emb.name = 'mitt-embroidery';
  emb.renderOrder = 2;

  // маленькая петелька-ярлычок сбоку
  addMesh(g, rboxGeo(0.022, 0.05, 0.008, 0.004, 2), m.linenTerracotta, { pos: [0.096, -0.075, 0.044], rot: [0, 0, -0.15], castShadow: false });

  return g;
}

/**
 * Керамический горшочек мёда на дубовом подносе-костере: крышка с ручкой-шариком,
 * этикетка «МЁД», деревянная палочка для мёда и янтарная капля.
 * Origin — центр основания (y = 0), «лицо» +Z.
 * userData: { dipper, lid } — группы палочки и крышки.
 * @returns {THREE.Group} d ~0.24 (костер), h ~0.30 (с палочкой)
 */
export function createHoneyPot() {
  const m = M();
  const g = propGroup('HoneyPot', 'kitchen-prop');

  // дубовый костер
  const coasterPts = [
    [0.0, 0.0], [0.09, 0.0], [0.102, 0.003], [0.108, 0.009], [0.106, 0.014],
    [0.098, 0.016], [0.06, 0.014], [0.0, 0.014],
  ];
  addMesh(g, latheGeo('honey-coaster', coasterPts, 40), m.oak, { name: 'honey-coaster' });
  addMesh(g, torusGeo(0.101, 0.0028, 6, 36), m.walnut, { pos: [0, 0.015, 0], rot: [Math.PI / 2, 0, 0], castShadow: false });

  const PY = 0.014;
  // горшочек
  const potPts = [
    [0.0, 0.0], [0.05, 0.0], [0.06, 0.006], [0.078, 0.03], [0.086, 0.06], [0.086, 0.09],
    [0.075, 0.12], [0.06, 0.14], [0.055, 0.15], [0.058, 0.158], [0.064, 0.162], [0.064, 0.17],
    [0.056, 0.17], [0.05, 0.155], [0.05, 0.14], [0.065, 0.11], [0.07, 0.08], [0.06, 0.045], [0.03, 0.03], [0.0, 0.03],
  ];
  addMesh(g, latheGeo('honey-pot-body', potPts, 40), m.ceramicCream, { pos: [0, PY, 0], name: 'honey-pot-body' });
  addMesh(g, torusGeo(0.061, 0.0075, 10, 36), m.ceramicHoney, { pos: [0, PY + 0.158, 0], rot: [Math.PI / 2, 0, 0] });
  addMesh(g, torusGeo(0.046, 0.005, 8, 32), m.ceramicTerracotta, { pos: [0, PY + 0.012, 0], rot: [Math.PI / 2, 0, 0], castShadow: false });
  // соты-точки на плечиках (декор)
  for (let i = 0; i < 9; i++) {
    const a = -0.75 + i * 0.1875;
    addMesh(g, sphereGeo(0.008, 10, 8), m.ceramicHoney, {
      pos: [Math.sin(a) * 0.078, PY + 0.132 - Math.abs(i - 4) * 0.003, Math.cos(a) * 0.078],
      scale: [1, 1, 0.45],
      castShadow: false,
    });
  }
  // этикетка «МЁД»
  addArcLabel(g, m.paper.honey, 0.088, 0.088, 1.42, PY + 0.088);

  // крышка
  const lid = new THREE.Group();
  lid.name = 'honey-lid';
  lid.position.set(0, PY + 0.168, 0);
  g.add(lid);
  const lidPts = [
    [0.0, 0.0], [0.06, 0.0], [0.067, 0.005], [0.068, 0.012], [0.062, 0.02],
    [0.05, 0.03], [0.034, 0.038], [0.022, 0.042], [0.018, 0.05], [0.024, 0.06],
    [0.026, 0.068], [0.02, 0.078], [0.0, 0.082],
  ];
  addMesh(lid, latheGeo('honey-lid', lidPts, 40), m.ceramicTerracotta, { name: 'honey-lid-body' });
  addMesh(lid, torusGeo(0.066, 0.004, 8, 36), m.ceramicCream, { pos: [0, 0.01, 0], rot: [Math.PI / 2, 0, 0], castShadow: false });
  g.userData.lid = lid;

  // палочка для мёда, прислонённая к горшочку
  const dipper = new THREE.Group();
  dipper.name = 'honey-dipper';
  const p0 = new THREE.Vector3(0.102, 0.03, 0.075);
  const dir = new THREE.Vector3(-0.07, 0.27, -0.055).normalize();
  dipper.position.copy(p0);
  dipper.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
  g.add(dipper);
  g.userData.dipper = dipper;
  // гранёная головка
  for (let i = 0; i < 5; i++) {
    const r = i % 2 === 0 ? 0.018 : 0.0135;
    addMesh(dipper, cylinderGeo(r, r, 0.011, 20), m.handle, { pos: [0, 0.008 + i * 0.012, 0] });
    addMesh(dipper, torusGeo(r, 0.0028, 6, 20), m.walnut, { pos: [0, 0.008 + i * 0.012, 0], rot: [Math.PI / 2, 0, 0], castShadow: false });
  }
  // ручка палочки
  addMesh(dipper, cylinderGeo(0.0065, 0.009, 0.2, 12), m.handle, { pos: [0, 0.165, 0] });
  addMesh(dipper, sphereGeo(0.011, 14, 10), m.walnut, { pos: [0, 0.266, 0], scale: [1, 1.15, 1] });
  addMesh(dipper, torusGeo(0.01, 0.0028, 6, 18), m.brass, { pos: [0, 0.246, 0], rot: [Math.PI / 2, 0, 0], castShadow: false });

  // янтарные капли мёда на костере
  addMesh(g, sphereGeo(1, 16, 10), m.honey, { pos: [0.1, 0.019, 0.06], scale: [0.026, 0.007, 0.019], rot: [0, 0.5, 0], castShadow: false });
  addMesh(g, sphereGeo(1, 14, 10), m.honey, { pos: [0.062, 0.018, 0.095], scale: [0.014, 0.006, 0.012], castShadow: false });

  return g;
}

/**
 * Деревянный совок для муки с горкой муки внутри; ручка с латунным кольцом.
 * Origin — центр основания (y = 0); чаша справа (+X), ручка влево (-X); «лицо» +Z.
 * @returns {THREE.Group} ~0.36 x 0.10 x 0.16 (с мучной пылью до ~0.42 x 0.33)
 */
export function createFlourScoop() {
  const m = M();
  const g = propGroup('FlourScoop', 'kitchen-prop');

  // чаша совка
  const bowlPts = [
    [0.0, 0.012], [0.03, 0.008], [0.05, 0.012], [0.066, 0.028], [0.074, 0.05], [0.076, 0.07],
    [0.073, 0.078], [0.068, 0.076], [0.063, 0.06], [0.055, 0.042], [0.042, 0.026], [0.02, 0.018], [0.0, 0.016],
  ];
  addMesh(g, latheGeo('scoop-bowl', bowlPts, 36), m.oakFine, { pos: [0.088, 0, 0], name: 'scoop-bowl' });
  addMesh(g, torusGeo(0.074, 0.0045, 8, 36), m.oak, { pos: [0.088, 0.077, 0], rot: [Math.PI / 2, 0, 0], castShadow: false });

  // горка муки в чаше
  addMesh(g, sphereGeo(1, 24, 12), m.flourPile, { pos: [0.09, 0.062, 0], scale: [0.066, 0.032, 0.064], name: 'scoop-flour' });
  const rng = mulberry32(1409);
  for (let i = 0; i < 5; i++) {
    const a = rng() * TAU;
    const r = rng() * 0.04;
    addMesh(g, sphereGeo(1, 10, 6), m.flourPile, {
      pos: [0.09 + Math.cos(a) * r, 0.088 - r * 0.35, Math.sin(a) * r],
      scale: [0.012 + rng() * 0.01, 0.006, 0.012 + rng() * 0.008],
      castShadow: false,
    });
  }

  // переходник и ручка
  addMesh(g, sphereGeo(1, 18, 12), m.oakFine, { pos: [0.036, 0.066, 0], scale: [0.036, 0.026, 0.032] });
  addMesh(g, torusGeo(0.017, 0.0035, 8, 24), m.brass, { pos: [0.028, 0.068, 0], rot: [0, Math.PI / 2, 0], castShadow: false });
  // ручка вдоль -X (лёгкий подъём к концу)
  const handlePts = [
    [0.0, 0.0], [0.02, 0.003], [0.05, 0.008], [0.11, 0.018], [0.16, 0.026], [0.19, 0.03], [0.2, 0.032],
  ];
  const handle = new THREE.Group();
  handle.position.set(0.04, 0.064, 0);
  handle.rotation.set(0, 0, 0);
  g.add(handle);
  const hPts = [
    [0.0, 0.012, 0.0], [-0.05, 0.011, 0.0], [-0.11, 0.012, 0.0], [-0.16, 0.015, 0.0], [-0.2, 0.018, 0.0],
  ];
  addMesh(handle, tubeGeo(hPts, 0.0125, 24, 10), m.oakFine, { name: 'scoop-handle' });
  // утолщение и шарик на конце ручки
  addMesh(handle, sphereGeo(0.016, 16, 10), m.oakFine, { pos: [-0.2, 0.018, 0], scale: [1, 1, 1] });
  // отверстие-кольцо для подвеса на конце
  addMesh(handle, torusGeo(0.011, 0.0035, 8, 22), m.walnut, { pos: [-0.221, 0.019, 0], rot: [0, 0, 0], castShadow: false });

  // мучной след на столе
  addFlourDecal(g, 'smear', 0.24, [0.09, 0.003, 0.02], [-Math.PI / 2, 0, 0.15], m.decalSmearSoft);
  const rng2 = mulberry32(1411);
  for (let i = 0; i < 10; i++) {
    const a = rng2() * TAU;
    const r = 0.08 + rng2() * 0.09;
    addMesh(g, sphereGeo(1, 8, 6), m.flourPile, {
      pos: [Math.cos(a) * r, 0.004, Math.sin(a) * r],
      scale: [0.006 + rng2() * 0.008, 0.003, 0.006 + rng2() * 0.006],
      castShadow: false,
    });
  }

  return g;
}

/**
 * Стеклянная банка для печенья с деревянной крышкой-бочонком, стопкой шоколадного
 * печенья, бечёвкой с бантом, биркой и бумажной этикеткой «ПЕЧЕНЬЕ».
 * Origin — центр основания (y = 0), «лицо» +Z.
 * userData: { lid } — группа крышки (можно приподнимать).
 * @returns {THREE.Group} d ~0.25 (с биркой до ~0.34), h ~0.42
 */
export function createCookieJar() {
  const m = M();
  const g = propGroup('CookieJar', 'kitchen-prop');

  const H = 0.3;
  const glassPts = [
    [0.0, 0.0], [0.092, 0.0], [0.112, 0.006], [0.122, 0.022], [0.125, 0.05],
    [0.125, H * 0.64], [0.12, H * 0.76], [0.108, H * 0.87], [0.098, H * 0.93],
    [0.096, H * 0.975], [0.102, H * 0.995], [0.106, H + 0.008], [0.102, H + 0.016],
    [0.092, H + 0.012], [0.088, H * 0.985], [0.086, H * 0.95], [0.088, H * 0.92],
    [0.098, H * 0.86], [0.111, H * 0.75], [0.116, H * 0.64], [0.117, 0.05],
    [0.112, 0.028], [0.094, 0.016], [0.0, 0.014],
  ];
  const glass = addMesh(g, latheGeo('cookie-jar-glass', glassPts, 44), m.glass, {
    name: 'cookie-jar-glass',
    castShadow: false,
    receiveShadow: false,
  });
  glass.renderOrder = 3;

  // стопка печений
  const cookies = new THREE.Group();
  cookies.name = 'cookie-stack';
  g.add(cookies);
  const n = 5;
  const cookieGeo = cylinderGeo(0.1, 0.1, 0.028, 32);
  const rng = mulberry32(1423);
  for (let i = 0; i < n; i++) {
    const y = 0.036 + i * 0.034;
    const scale = 0.96 + rng() * 0.06;
    const rotY = i * 0.85 + rng() * 0.3;
    addMesh(cookies, cookieGeo, m.cookiePlain, { pos: [0, y, 0], rot: [0, rotY, 0], scale: [scale, 1, scale] });
    addMesh(cookies, circleGeo(0.098, 32), m.cookieTop, {
      pos: [0, y + 0.0143, 0],
      rot: [-Math.PI / 2, 0, rotY],
      scale: [scale, scale, 1],
      castShadow: false,
    });
    // шоколадные капли по краю печенья
    if (i >= n - 2) {
      for (let k = 0; k < 6; k++) {
        const a = rng() * TAU;
        const rr = 0.02 + rng() * 0.065;
        addMesh(cookies, sphereGeo(1, 10, 8), m.chocolate, {
          pos: [Math.cos(a) * rr, y + 0.0165, Math.sin(a) * rr],
          scale: [0.011, 0.006, 0.011],
          castShadow: false,
        });
      }
    }
  }
  // крошки на дне
  for (let k = 0; k < 7; k++) {
    const a = rng() * TAU;
    const rr = 0.04 + rng() * 0.055;
    addMesh(cookies, sphereGeo(1, 8, 6), m.cookiePlain, {
      pos: [Math.cos(a) * rr, 0.024, Math.sin(a) * rr],
      scale: [0.012 + rng() * 0.008, 0.007, 0.01 + rng() * 0.007],
      castShadow: false,
    });
  }

  // деревянная крышка
  const lid = new THREE.Group();
  lid.name = 'cookie-jar-lid';
  lid.position.set(0, H + 0.004, 0);
  g.add(lid);
  const lidPts = [
    [0.0, 0.0], [0.1, 0.0], [0.108, 0.005], [0.112, 0.016], [0.112, 0.032], [0.104, 0.044],
    [0.084, 0.052], [0.055, 0.056], [0.036, 0.06], [0.03, 0.071], [0.034, 0.084],
    [0.04, 0.096], [0.034, 0.107], [0.018, 0.112], [0.0, 0.113],
  ];
  addMesh(lid, latheGeo('cookie-jar-lid', lidPts, 44), m.walnut, { name: 'cookie-jar-lid-body' });
  addMesh(lid, torusGeo(0.108, 0.006, 8, 44), m.oak, { pos: [0, 0.02, 0], rot: [Math.PI / 2, 0, 0], castShadow: false });
  addMesh(lid, torusGeo(0.036, 0.004, 8, 28), m.brass, { pos: [0, 0.085, 0], rot: [Math.PI / 2, 0, 0], castShadow: false });
  g.userData.lid = lid;

  // бечёвка и терракотовый бант
  addTwineRing(g, 0.102, H * 0.955, m.twine, 2, 0.0055);
  {
    const bx = -0.055;
    const bz = 0.095;
    addMesh(g, sphereGeo(0.015, 14, 10), m.linenTerracotta, { pos: [bx, H * 0.95, bz], scale: [1, 0.9, 0.8] });
    addMesh(g, torusGeo(0.03, 0.0065, 8, 26), m.linenTerracotta, { pos: [bx - 0.035, H * 0.955, bz + 0.004], rot: [0.1, 0.2, 0.4], scale: [1.15, 0.55, 0.5] });
    addMesh(g, torusGeo(0.03, 0.0065, 8, 26), m.linenTerracotta, { pos: [bx + 0.032, H * 0.955, bz + 0.008], rot: [-0.1, -0.2, -0.35], scale: [1.15, 0.55, 0.5] });
    addMesh(g, tubeGeo([[bx, H * 0.94, bz], [bx - 0.018, H * 0.9, bz + 0.012], [bx - 0.024, H * 0.85, bz + 0.016]], 0.0065, 14, 6), m.linenTerracotta, { castShadow: false });
    addMesh(g, tubeGeo([[bx, H * 0.94, bz], [bx + 0.012, H * 0.9, bz + 0.014], [bx + 0.022, H * 0.855, bz + 0.014]], 0.0065, 14, 6), m.linenTerracotta, { castShadow: false });
  }
  addHangingTag(g, 0.142, H * 0.85, 0.06);

  // этикетка
  addArcLabel(g, m.paper.cookies, 0.128, 0.118, 1.2, H * 0.46);

  // блики на стекле
  for (const gl of [
    { pos: [-0.084, 0.1, 0.092], r: [0.08, -0.74, 0.04], len: 0.12 },
    { pos: [-0.1, 0.225, 0.06], r: [0.06, -0.98, 0.06], len: 0.05 },
  ]) {
    const hl = addMesh(g, capsuleGeo(0.005, gl.len, 4, 8), m.glassHighlight, {
      pos: gl.pos,
      rot: gl.r,
      castShadow: false,
      receiveShadow: false,
    });
    hl.renderOrder = 4;
  }

  addFlourDecal(g, 'halo', 0.32, [0, 0.003, 0.01], [-Math.PI / 2, 0, 0], m.decalSmearSoft);

  return g;
}
