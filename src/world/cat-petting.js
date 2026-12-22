// ============================================================
//  world/cat-petting.js — женская кисть и поглаживание Булочки
// ============================================================
//
//  Модуль создаёт ТОЛЬКО кисть и запястье (ладонь, четыре пальца
//  с фалангами и суставами, большой палец, запястье с браслетом и
//  жемчужиной, деликатный маникюр и тонкое кольцо). Ни предплечья,
//  ни рукава здесь нет. Кисть живёт в локальных координатах кота и
//  добавляется в ctx.catData.group.
//
//  Контракт:
//    const cp = createCatPetting(ctx);
//    cp.pet('head' | 'back' | 'neck' | 'chin');   // запуск поглаживания
//    cp.stop();                                    // завершить и растворить
//    cp.update(dt, t);                             // каждый кадр
//    cp.getState();                                // снимок состояния
//    cp.root;                                      // группа кисти (hand-rig)
//
//  Таймлайн: 2.8 с поглаживания; появление ~0.3 с (прозрачность +
//  лёгкий въезд и масштаб), после окончания пауза 0.25 с и плавное
//  растворение. Повторный pet() во время поглаживания переводит кисть
//  из текущей позы в новую без скачка. stop() снимает паузу.
//
//  Маршруты (локально у кота: +Z — морда, +Y — верх, +X — к зрителю):
//    head  — ладонь над макушкой, ход вперёд-назад по голове;
//    back  — вдоль спины от шеи к крупу, лёгкое выгибание тела;
//    neck  — пальцы в загривке за ушами, перебирание, уши прижаты;
//    chin  — ладонь снизу-спереди, пальцы под подбородком, голова вверх.
//
//  Этот файл — единственный владелец анимации кота: дыхание, сонное
//  покачивание, медленный хвост, подрагивание ушей, прищур глаз,
//  прижатие ушей, подъём головы и выгибание тела считаются здесь.
//  Старый блок «кошка» в updateWorld() заменён вызовом update().
//
//  getState() -> {
//    zone, active, phase: 'stroking' | 'leaving' | 'idle', progress,
//    handVisible, handOpacity, squint, purr, tailWag, earsFlat,
//    headLift, eyeOpenScale, petCount
//  }
//  Реакции нормированы в 0..1 и гаснут вместе с рукой. reducedMotion
//  уменьшает амплитуды движения и вибрации, но поза, рука, прищур и
//  уши остаются видимыми.
// ============================================================

import * as THREE from 'three';

/* ============================================================
 * 1. Локальная математика (без импорта core.js — нет цикла)
 * ============================================================ */
const TAU = Math.PI * 2;
const ZONE_IDS = ['head', 'back', 'neck', 'chin'];
const DEFAULT_ZONE = 'head';
const STROKE_SECONDS = 2.8;
const HOLD_SECONDS = 0.25;
const HAND_SCALE = 0.00186; // модель кисти в миллиметрах
/** Куда кисть отъезжает в покое: вправо-вверх-на зрителя (локально у кота). */
const APPEAR_OFFSET = new THREE.Vector3(0.24, 0.13, 0.21);
const REACTION_KEYS = ['squint', 'purr', 'tailWag', 'earsFlat', 'headLift', 'arch'];

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const lerp = (a, b, t) => a + (b - a) * t;
const damp = (cur, target, lambda, dt) => cur + (target - cur) * (1 - Math.exp(-lambda * dt));
const smoothstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

/* ============================================================
 * 2. Профили реакций и маршруты поглаживания
 * ============================================================ */

/**
 * Профили зон. Все значения — целевые 0..1 (кроме arch — вклад
 * выгибания тела). squint — прищур, purr — мурчание, tailWag —
 * амплитуда и скорость хвоста, earsFlat — прижатие ушей,
 * headLift — подъём головы (подбородок вверх).
 */
const PROFILES = {
  head: { squint: 0.92, purr: 0.95, tailWag: 0.45, earsFlat: 0.22, headLift: 0.10, arch: 0.12 },
  back: { squint: 0.62, purr: 0.72, tailWag: 1.00, earsFlat: 0.10, headLift: 0.03, arch: 1.00 },
  neck: { squint: 0.78, purr: 0.88, tailWag: 0.40, earsFlat: 1.00, headLift: 0.26, arch: 0.18 },
  chin: { squint: 0.84, purr: 0.84, tailWag: 0.65, earsFlat: 0.28, headLift: 1.00, arch: 0.10 },
};

/** Скорость приближения реакции к цели (1/с) и скорость её затухания. */
const REACTION_RATE = { squint: 6.5, purr: 4.4, tailWag: 4.6, earsFlat: 7.5, headLift: 5.6, arch: 4.5 };
const REACTION_FALL = 0.8;

/**
 * Маршрут поглаживания. Крайние позы a и b, между которыми кисть
 * качается 0..cycles раз за 2.8 с.
 *   p     — центр ладони в локальных координатах кота;
 *   f     — направление пальцев (в основном к -X, к левому краю кадра);
 *   n     — нормаль ладони (вниз; у подбородка вверх и к мордочке);
 *   tilt  — доворот вокруг локальной Z: пальцы вниз, запястье вверх;
 *   roll  — крен вокруг оси пальцев (обтекание головы/спины);
 *   drift — микро-петля позиции, wobble — микро-качание кисти;
 *   grip  — сгибы пальцев, амплитуда и скорость перебирания, большой палец.
 */
const ROUTES = {
  head: {
    a: { p: [0.338, 0.393, 0.259], f: [-0.88, 0, -0.48], n: [0, -1, 0], tilt: 0.21, roll: 0.28 },
    b: { p: [0.299, 0.390, 0.216], f: [-0.87, 0, -0.50], n: [0, -1, 0], tilt: 0.16, roll: 0.22 },
    cycles: 1.5,
    drift: [0.004, 0.004, 0.0], wobble: [0.02, 0.055, 0.03],
    grip: { curls: [0.18, 0.24, 0.13], knead: 0.04, rate: 4.3, thumb: [0.28, 0.18], splay: 1.06 },
  },
  back: {
    a: { p: [0.163, 0.389, 0.051], f: [-0.91, 0, -0.41], n: [0, -1, 0], tilt: 0.05, roll: 0.20 },
    b: { p: [-0.052, 0.386, -0.044], f: [-0.95, 0, -0.31], n: [0, -1, 0], tilt: 0.23, roll: 0.14 },
    cycles: 1.5,
    drift: [0.0, 0.005, 0.007], wobble: [0.02, 0.045, 0.022],
    grip: { curls: [0.10, 0.14, 0.08], knead: 0.025, rate: 3.6, thumb: [0.22, 0.14], splay: 0.95 },
  },
  neck: {
    a: { p: [0.271, 0.408, 0.074], f: [-0.92, 0, -0.38], n: [0, -1, 0], tilt: 0.15, roll: 0.27 },
    b: { p: [0.240, 0.406, 0.044], f: [-0.94, 0, -0.34], n: [0, -1, 0], tilt: 0.13, roll: 0.24 },
    cycles: 2.5,
    drift: [0.006, 0.005, 0.004], wobble: [0.025, 0.03, 0.035],
    grip: { curls: [0.20, 0.35, 0.20], knead: 0.09, rate: 6.2, thumb: [0.38, 0.24], splay: 1.12 },
  },
  chin: {
    a: { p: [0.341, 0.155, 0.343], f: [-0.92, 0, -0.40], n: [0, 0.82, -0.57], tilt: 0.06, roll: 0 },
    b: { p: [0.322, 0.172, 0.315], f: [-0.94, 0, -0.34], n: [0, 0.79, -0.61], tilt: 0.04, roll: 0 },
    cycles: 1.5,
    drift: [0.004, 0.003, 0.005], wobble: [0.02, 0.035, 0.03],
    grip: { curls: [0.22, 0.29, 0.16], knead: 0.055, rate: 4.4, thumb: [0.30, 0.20], splay: 0.86 },
  },
};

/**
 * Собирает кватернион кисти из направления пальцев f и нормали ладони n.
 * В модели: +X — к запястью, +Y — тыльная сторона, +Z — сторона большого
 * пальца. Пальцы направлены в -X, поэтому ось X базиса = -f, Y = -n,
 * Z = f x n. Локальные roll (вокруг X) и tilt (вокруг Z) применяются
 * после базовой ориентации.
 */
function poseFromSpec(spec) {
  const f = new THREE.Vector3().fromArray(spec.f).normalize();
  const n = new THREE.Vector3().fromArray(spec.n);
  n.addScaledVector(f, -n.dot(f)).normalize(); // ортогонализуем нормаль к пальцам
  const xAxis = f.clone().negate();
  const yAxis = n.clone().negate();
  const zAxis = new THREE.Vector3().crossVectors(xAxis, yAxis);
  const basis = new THREE.Matrix4().makeBasis(xAxis, yAxis, zAxis);
  const q = new THREE.Quaternion().setFromRotationMatrix(basis);
  if (spec.roll) q.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), spec.roll));
  if (spec.tilt) q.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), spec.tilt));
  return { p: new THREE.Vector3().fromArray(spec.p), q };
}

/** Предрасчёт поз маршрутов один раз на модуль. */
const POSES = {};
for (const id of ZONE_IDS) {
  const r = ROUTES[id];
  POSES[id] = {
    a: poseFromSpec(r.a), b: poseFromSpec(r.b), cycles: r.cycles,
    drift: r.drift, wobble: r.wobble, grip: r.grip,
  };
}

/* ============================================================
 * 3. Геометрия кисти
 * ============================================================ */
// Координаты пястных суставов, длины фаланг и радиус у основания (мм).
const FINGER_DEFS = [
  { id: 'index',  base: [-36, 0, 27],  len: [34, 21, 17], r: 8.8, splay: 0.092, curl: 0.88 },
  { id: 'middle', base: [-39, 1, 8.5], len: [37, 24, 18], r: 9.0, splay: 0.014, curl: 1 },
  { id: 'ring',   base: [-36, 0, -10], len: [35, 22, 17], r: 8.4, splay: -0.048, curl: 1.10 },
  { id: 'pinky',  base: [-29, -3, -27], len: [28, 16, 14], r: 7.2, splay: -0.14, curl: 1.24 },
];
const THUMB = { id: 'thumb', base: [12, -3, 26], len: [30, 25, 19], r: 10.7 };
const SIDES = 16;

// Сечения от конца запястья к костяшкам: x, полуширина, высота тыла и ладони.
const PALM = [
  [71, 22, 11, 12], [70, 25, 14, 15], [67, 27, 15.5, 16.5],
  [58, 26.5, 15, 16], [49, 26, 14.5, 16], [42, 27, 14, 16.5],
  [34, 29, 13.5, 17], [23, 32, 13, 17], [11, 34, 12.5, 16],
  [-2, 35, 12, 14], [-16, 36, 11.5, 12], [-26, 36, 11, 11],
];

// Замкнутая поверхность: у соседних пальцев общая перепонка, большой
// палец продолжает боковую стенку ладони. Кости деформируют одну сетку.
function handGeometry(digits) {
  const pos = [], colors = [], indices = [], bones = [], weights = [];
  const skin = new THREE.Color(0xbf846b), blush = new THREE.Color(0xc87568);
  const color = new THREE.Color(), v = new THREE.Vector3();
  function point(x, y, z, tint = 0, bone = 0, parent = 0, weight = 1) {
    const id = pos.length / 3;
    pos.push(x, y, z);
    color.copy(skin).lerp(blush, tint);
    colors.push(color.r, color.g, color.b);
    bones.push(bone, parent, 0, 0);
    weights.push(weight, 1 - weight, 0, 0);
    return id;
  }
  function bridge(a, b, slot = false) {
    for (let i = 0; i < a.length; i++) {
      if (slot && i >= 23 && i < 27) continue;
      const j = (i + 1) % a.length;
      indices.push(a[i], b[i], a[j], a[j], b[i], b[j]);
    }
  }
  function cap(loop, center, reverse) {
    for (let i = 0; i < loop.length; i++) {
      const a = loop[i], b = loop[(i + 1) % loop.length];
      indices.push(center, reverse ? b : a, reverse ? a : b);
    }
  }

  // По 6 рёбер на палец сверху и снизу, ещё по 2 на боковых сторонах.
  const rows = [], socketStart = 6, socketEnd = 10;
  for (const [x, width, top, bottom] of PALM) {
    const row = [], flat = smoothstep(44, -15, x);
    const palm = Math.exp(-((x - 14) ** 2) / 700);
    const inSocket = rows.length > socketStart && rows.length <= socketEnd;
    for (let i = 0; i < 52; i++) {
      if (inSocket && rows.length < socketEnd && i > 23 && i < 27) continue;
      const dorsal = i <= 24;
      const u = (dorsal ? i - 12 : 38 - i) / 13;
      const angle = u * Math.PI / 2;
      const z = width * lerp(Math.sin(angle), u * 1.04, flat);
      const side = i === 25 || i === 51;
      const arch = Math.sqrt(Math.max(0, 1 - u * u));
      const height = lerp(Math.cos(angle), 0.55 + 0.45 * arch, flat);
      let y = side ? 0 : height * (dorsal ? top : -bottom);
      // Свод пясти, подушечка большого пальца и ложбинка в центре ладони.
      if (!dorsal && !side) y += palm * (3 - 8 * Math.exp(-((z - 21) ** 2) / 140));
      const ridge = dorsal ? smoothstep(24, -26, x) * Math.sin(i * Math.PI / 6) ** 2 : 0;
      y += 0.95 * ridge - flat * (2 * u * u - u);
      row[i] = point(x, y, side ? Math.sign(u) * width : z, dorsal ? 0.12 * ridge : 0.16);
    }
    if (rows.length) bridge(rows.at(-1), row, inSocket);
    else cap(row, point(71, 0, 0), false);
    rows.push(row);
  }
  // Обход выреза 4×4 от середины тыльной стороны к запястью.
  const socket = [];
  for (let j = socketStart + 2; j >= socketStart; j--) socket.push(rows[j][23]);
  for (let i = 24; i <= 27; i++) socket.push(rows[socketStart][i]);
  for (let j = socketStart + 1; j <= socketEnd; j++) socket.push(rows[j][27]);
  for (let i = 26; i >= 23; i--) socket.push(rows[socketEnd][i]);
  socket.push(rows[socketEnd - 1][23]);

  const web = [], seams = [];
  for (let i = 0; i <= 24; i++) {
    const u = i / 6, z = (u - 2) * 18;
    const hump = Math.sin(Math.PI * u) ** 2;
    const x = -44 + 2.2 * (u - 2.55) ** 2 - 2 * hump;
    const y = 0.5 - 0.48 * (u - 2.4) ** 2;
    const finger = digits[3 - Math.min(3, Math.floor(u))];
    const weight = hump * smoothstep(0, 17, finger.def.base[0] - x);
    web[i] = point(x, y + 6.4 + 3.9 * hump, z, 0.38, finger.first, 0, weight);
    web[50 - i] = point(x, y - 6 - 2.5 * hump, z, 0.34, finger.first, 0, weight);
    if (i % 6 === 0) seams.push(point(x, y, z, 0.38));
  }
  web[25] = seams[4];
  web[51] = seams[0];
  bridge(rows.at(-1), web);

  for (const [index, { def, first, joints }] of digits.entries()) {
    const thumb = def === THUMB;
    const [a, b, c] = def.len, end = a + b + c;
    let loop = socket;
    if (!thumb) {
      const k = 4 - index, i = 6 * k;
      loop = [...web.slice(i - 3, i + 1), seams[k], ...web.slice(50 - i, 57 - i),
        seams[k - 1], ...web.slice(i - 6, i - 3)];
    }
    // Расстояние от пясти, относительные ширина и толщина, румянец.
    const sections = [
      [thumb ? 18 : 13, thumb ? 1.18 : 1, 1.02, 0.12],
      [a - 9, 0.91, 0.94, 0.06], [a - 4, 0.93, 0.94, 0.18],
      [a, 0.96, 0.97, 0.4], [a + 4, 0.91, 0.91, 0.21],
      [a + b * 0.55, 0.82, 0.84, 0.08], [a + b - 3, 0.81, 0.84, 0.18],
      [a + b, 0.83, 0.84, 0.32], [a + b + 3, 0.80, 0.81, 0.24],
      [end - c * 0.52, 0.77, 0.79, 0.32], [end - 5, 0.73, 0.73, 0.45],
      [end - 2.4, 0.63, 0.59, 0.55], [end - 0.8, 0.42, 0.38, 0.60],
    ];
    for (const [d, width, height, tint] of sections) {
      const next = [];
      const joint = d < a - 8 ? 0 : d < a + b - 7 ? 1 : 2;
      const bone = first + joint;
      const weight = joint === 0 ? smoothstep(0, thumb ? 26 : 17, d)
        : smoothstep(-7, 7, d - (joint === 1 ? a : a + b));
      const pad = smoothstep(end - c, end - 3, d);
      const twist = thumb ? 0.9 * smoothstep(a + 6, 16, d) : 0;
      for (let i = 0; i < SIDES; i++) {
        const angle = TAU * i / SIDES - twist;
        const y = def.r * (height * Math.cos(angle) - 0.11 * pad);
        v.set(-d, y, def.r * width * Math.sin(angle)).applyMatrix4(joints[0].matrixWorld);
        next.push(point(v.x, v.y, v.z, tint, bone, joint ? bone - 1 : 0, weight));
      }
      bridge(loop, next);
      loop = next;
    }
    v.set(-end, -def.r * 0.11, 0).applyMatrix4(joints[0].matrixWorld);
    cap(loop, point(v.x, v.y, v.z, 0.6, first + 2), true);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(bones, 4));
  geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(weights, 4));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

// Изогнутая ногтевая пластина с мягкими углами и коротким свободным краем.
function nailGeometry({ len, r }) {
  const pos = [], indices = [], c = len[2];
  for (let i = 0; i <= 8; i++) {
    const u = i / 8;
    for (let j = 0; j <= 10; j++) {
      const t = (j - 5) / 5;
      const edge = t ** 4;
      const d = lerp(0.26 + 0.13 * edge, 1.02 - 0.10 * edge, u);
      const y = 0.84 - 0.27 * u - 0.19 * t * t - 0.08 * (2 * u - 1) ** 4;
      pos.push(-c * d, r * y, r * t * (0.54 - 0.09 * u));
      if (i && j) {
        const k = i * 11 + j;
        indices.push(k - 12, k - 1, k, k - 12, k, k - 11);
      }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function buildHand() {
  const root = new THREE.Group();
  root.name = 'hand-rig';
  const skin = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.66 });
  const nail = new THREE.MeshPhysicalMaterial({ color: 0xb85259, roughness: 0.32, clearcoat: 0.48, side: THREE.DoubleSide });
  const gold = new THREE.MeshStandardMaterial({ color: 0xe6b464, roughness: 0.26, metalness: 0.78 });
  const pearl = new THREE.MeshPhysicalMaterial({ color: 0xfff2e4, roughness: 0.19, clearcoat: 0.8 });
  const mats = [skin, nail, gold, pearl];
  for (const mat of mats) mat.transparent = true;
  function add(parent, geo, mat, name, x, y = 0, z = 0) {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.name = 'hand-' + name;
    mesh.position.set(x, y, z);
    mesh.renderOrder = 4;
    parent.add(mesh);
    return mesh;
  }

  const palm = new THREE.Bone();
  const bones = [palm];
  function digit(def) {
    const first = bones.length;
    const joints = [];
    for (let i = 0; i < 3; i++) {
      const joint = new THREE.Bone();
      joint.name = 'hand-' + def.id + '-' + i;
      if (i === 0) joint.position.fromArray(def.base);
      else joint.position.x = -def.len[i - 1];
      (i ? joints[i - 1] : palm).add(joint);
      joints.push(joint);
      bones.push(joint);
    }
    add(joints[2], nailGeometry(def), nail, def.id + '-nail', 0);
    return { def, first, root: joints[0], joints };
  }
  const fingers = FINGER_DEFS.map(digit);
  const thumb = digit(THUMB);
  thumb.root.rotation.set(0.94, 1.02, 0.24, 'YZX');
  palm.updateMatrixWorld();
  const hand = new THREE.SkinnedMesh(handGeometry([...fingers, thumb]), skin);
  hand.name = 'hand-skin';
  hand.add(palm);
  hand.bind(new THREE.Skeleton(bones));
  hand.castShadow = hand.receiveShadow = true;
  hand.renderOrder = 3;
  root.add(hand);

  const bead = new THREE.SphereGeometry(1, 16, 10);
  function band(parent, name, x, radius, thickness, aspect) {
    const geo = new THREE.TorusGeometry(radius, thickness, 10, 48);
    geo.rotateY(Math.PI / 2);
    geo.scale(1, aspect, 1);
    add(parent, geo, gold, name, x);
  }
  band(root, 'bracelet', 59, 27.3, 2.1, 0.61);
  band(root, 'bracelet-thin', 65, 27.6, 1.1, 0.61);
  add(root, bead, gold, 'bracelet-cap', 59, 15.4, 13).scale.setScalar(3.9);
  add(root, bead, pearl, 'bracelet-pearl', 59, 18, 14).scale.setScalar(3.7);
  const ring = fingers[2].root;
  band(ring, 'ring', -18, 8.35, 0.95, 1.03);
  add(ring, bead, pearl, 'ring-pearl', -18, 9.2).scale.setScalar(2.15);
  return { root, mats, fingers, thumb };
}

/**
 * Поза пальцев для текущего маршрута: сгибы фаланг, перебирание
 * (у каждого пальца своя фаза), разведение пальцев и большой палец.
 * gripK = 0 — расслабленная кисть, 1 — рабочий хват маршрута;
 * kneadK — сила перебирания (гаснет вместе с рукой).
 */
function applyGrip(hand, route, t, gripK, kneadK, reducedMotion) {
  const g = route.grip;
  const motion = reducedMotion ? 0.55 : 1;
  const lift = clamp(gripK, 0, 1);
  for (let i = 0; i < hand.fingers.length; i++) {
    const f = hand.fingers[i];
    const phase = t * g.rate + i * 1.31;
    const k = g.knead * kneadK * motion;
    const wob0 = Math.sin(phase) * k;
    const wob1 = Math.sin(phase - 0.55) * k;
    const wob2 = Math.sin(phase - 1.05) * k;
    f.joints[0].rotation.z = lerp(0.16, g.curls[0] * f.def.curl, lift) + wob0;
    f.joints[1].rotation.z = lerp(0.14, g.curls[1] * f.def.curl, lift) + wob1;
    f.joints[2].rotation.z = lerp(0.11, g.curls[2] * f.def.curl, lift) + wob2;
    f.root.rotation.y = f.def.splay * g.splay * lerp(0.72, 1.0, lift);
    f.root.rotation.x = 0;
  }
  const th = hand.thumb;
  const thWob = Math.sin(t * g.rate * 0.8 + 0.7) * g.knead * 0.8 * kneadK * motion;
  th.joints[1].rotation.z = lerp(0.16, g.thumb[0], lift) + thWob;
  th.joints[2].rotation.z = lerp(0.20, g.thumb[1], lift) + thWob * 0.8;
  th.joints[1].rotation.y = -0.10 - 0.05 * lift;
  th.joints[2].rotation.y = -0.08;
  th.root.rotation.y = 1.02 - 0.10 * lift * g.splay;
}

/* ============================================================
 * 4. Контроллер: таймлайн, поза кисти и реакции кота
 * ============================================================ */

/**
 * Создаёт интерактив с котом: кисть в ctx.catData.group и единую
 * систему анимации (реакции + сонное дыхание).
 * @param {object} ctx — контекст мира из createWorld(); нужен ctx.catData, ctx.reducedMotion.
 * @returns {{ pet: Function, stop: Function, update: Function, getState: Function, root: THREE.Group }}
 */
export function createCatPetting(ctx) {
  const cat = (ctx && ctx.catData) || {};
  const catGroup = cat.group || null;
  const reducedMotion = !!(ctx && ctx.reducedMotion);

  const hand = buildHand();
  const root = hand.root;
  if (catGroup) catGroup.add(root);
  else if (ctx && ctx.root) ctx.root.add(root);

  /* ---- базовые значения кота (из catData.base, с запасными) ---- */
  const cb = cat.base || {};
  const pick = (v, fallback) => (Number.isFinite(v) ? v : fallback);
  const base = {
    bodyY: pick(cb.bodyY, cat.body ? cat.body.position.y : 0),
    bodyScaleX: pick(cb.bodyScaleX, cat.body ? cat.body.scale.x : 1),
    bodyScaleY: pick(cb.bodyScaleY, cat.body ? cat.body.scale.y : 1),
    bodyScaleZ: pick(cb.bodyScaleZ, cat.body ? cat.body.scale.z : 1),
    bodyRotX: pick(cb.bodyRotX, cat.body ? cat.body.rotation.x : 0),
    headRotX: pick(cb.headRotX, cat.head ? cat.head.rotation.x : 0),
    headRotY: pick(cb.headRotY, cat.head ? cat.head.rotation.y : 0),
    headRotZ: pick(cb.headRotZ, cat.head ? cat.head.rotation.z : 0),
    headY: pick(cb.headY, cat.head ? cat.head.position.y : 0),
    tailRotX: pick(cb.tailRotX, cat.tail ? cat.tail.rotation.x : 0),
    tailRotY: pick(cb.tailRotY, cat.tail ? cat.tail.rotation.y : 0),
    tailRotZ: pick(cb.tailRotZ, cat.tail ? cat.tail.rotation.z : 0),
    earLX: pick(cb.earLX, cat.earL ? cat.earL.rotation.x : 0),
    earRX: pick(cb.earRX, cat.earR ? cat.earR.rotation.x : 0),
    earLZ: pick(cb.earLZ, cat.earL ? cat.earL.rotation.z : 0),
    earRZ: pick(cb.earRZ, cat.earR ? cat.earR.rotation.z : 0),
  };

  /* ---- изменяемое состояние контроллера ---- */
  const state = {
    active: null,       // { zone, elapsed, duration }
    lastZone: DEFAULT_ZONE,
    petCount: 0,
    vis: 0,             // прозрачность/видимость кисти 0..1
    arrive: 0,          // 1 — кисть на месте; 0 — отъехала и уменьшена
    hold: 0,            // пауза после поглаживания перед растворением
    stopping: false,    // stop(): растворение без паузы
    knead: 0,           // сила перебирания пальцами
    transition: null,   // { p, q, t, dur, turn } — плавный вход из текущей позы
    clock: 0,
    tailPhase: 0.6,
    react: { squint: 0, purr: 0, tailWag: 0, earsFlat: 0, headLift: 0, arch: 0 },
  };

  const tmpPos = new THREE.Vector3();
  const tmpQuat = new THREE.Quaternion();
  const tmpQuat2 = new THREE.Quaternion();
  const tmpEuler = new THREE.Euler();
  const blendPos = new THREE.Vector3();

  /**
   * Сэмплирует маршрут: sw = 0..1 — доля пути от a к b; amp сжимает
   * амплитуду к середине (reducedMotion), drift/wobble добавляют жизнь.
   */
  function sampleRoute(route, u, amp, outPos, outQuat) {
    const ang = u * TAU * route.cycles;
    const sw = 0.5 - 0.5 * Math.cos(ang);
    const swA = 0.5 + (sw - 0.5) * amp;
    outPos.lerpVectors(route.a.p, route.b.p, swA);
    outQuat.slerpQuaternions(route.a.q, route.b.q, swA);
    const wob = route.wobble;
    if (wob[0] || wob[1] || wob[2]) {
      tmpEuler.set(
        wob[0] * amp * Math.sin(ang * 2 + 0.9),
        wob[1] * amp * Math.sin(ang + 0.4),
        wob[2] * amp * Math.sin(ang * 2 + 2.1),
      );
      tmpQuat2.setFromEuler(tmpEuler);
      outQuat.multiply(tmpQuat2);
    }
    const dr = route.drift;
    if (dr[0] || dr[1] || dr[2]) {
      const a = ang * 2 + 0.8;
      outPos.x += dr[0] * amp * Math.sin(a);
      outPos.y += dr[1] * amp * Math.sin(a * 0.5 + 0.4);
      outPos.z += dr[2] * amp * Math.sin(a + 1.1);
    }
  }

  /* ---- стартовая поза в покое (кисть скрыта и отъехала) ---- */
  sampleRoute(POSES[DEFAULT_ZONE], 1, 1, tmpPos, tmpQuat);
  tmpPos.add(APPEAR_OFFSET);
  root.position.copy(tmpPos);
  root.quaternion.copy(tmpQuat);
  root.scale.setScalar(HAND_SCALE * 0.86);
  root.visible = false;

  /* ---- анимация кота: реакции + сонное дыхание ---- */
  function animateCat(t, dt) {
    const r = state.react;
    const amp = reducedMotion ? 0.5 : 1;
    const breath = 0.5 + 0.5 * Math.sin(t * 1.65);
    const purrWave = Math.sin(t * 45.0) * 0.62 + Math.sin(t * 37.4 + 1.7) * 0.38;
    const purrVib = 0.0042 * r.purr * purrWave * (reducedMotion ? 0.5 : 1);

    /* тело: дыхание, лёгкое выгибание (back) и мурчащая вибрация */
    if (cat.body) {
      const b = cat.body;
      b.scale.x = base.bodyScaleX * (1 - 0.010 * r.arch);
      b.scale.z = base.bodyScaleZ * (1 + 0.008 * r.arch);
      b.scale.y = base.bodyScaleY * (1 + 0.014 * breath * amp + 0.02 * r.arch + purrVib);
      b.position.y = base.bodyY + 0.004 * r.arch + 0.0015 * Math.sin(t * 1.65 + 0.2) * amp;
      b.rotation.x = base.bodyRotX - 0.02 * r.arch;
    }

    /* голова: сонное покачивание, подбородок вверх, лёгкий наклон */
    if (cat.head) {
      const h = cat.head;
      h.rotation.x = base.headRotX + 0.014 * Math.sin(t * 1.15) * breath * amp - 0.35 * r.headLift;
      h.rotation.y = base.headRotY + 0.024 * Math.sin(t * 0.54 + 0.3) * amp + 0.05 * r.headLift * Math.sin(t * 0.82 + 0.5);
      h.rotation.z = base.headRotZ + 0.022 * Math.sin(t * 0.72) * amp + 0.055 * r.headLift + 0.016 * Math.sin(t * 1.9 + 0.4) * r.squint * amp;
      h.position.y = base.headY + 0.012 * Math.sin(t * 1.65 + 0.4) * amp + 0.032 * r.headLift + 0.0016 * purrWave * r.purr * amp;
    }

    /* уши: подрагивание в покое и прижатие (earL влево, earR вправо) */
    if (cat.earL) {
      const tw = 0.075 * Math.pow(Math.max(0, Math.sin(t * 1.31 + 0.4)), 22);
      cat.earL.rotation.z = base.earLZ - 0.42 * r.earsFlat + tw * (1 - 0.75 * r.earsFlat) * amp + 0.008 * r.purr * Math.sin(t * 38.0);
      cat.earL.rotation.x = base.earLX - 0.22 * r.earsFlat;
    }
    if (cat.earR) {
      const tw = 0.075 * Math.pow(Math.max(0, Math.sin(t * 1.31 + 2.1)), 22);
      cat.earR.rotation.z = base.earRZ + 0.42 * r.earsFlat - tw * (1 - 0.75 * r.earsFlat) * amp - 0.008 * r.purr * Math.sin(t * 38.0);
      cat.earR.rotation.x = base.earRX - 0.22 * r.earsFlat;
    }

    /* хвост: медленное покачивание в покое; амплитуда и темп растут с tailWag */
    state.tailPhase += dt * (0.84 + 3.3 * r.tailWag);
    const tp = state.tailPhase;
    if (cat.tail) {
      const tl = cat.tail;
      tl.rotation.z = base.tailRotZ + ((0.055 + 0.22 * r.tailWag) * Math.sin(tp) + 0.03 * r.tailWag * Math.sin(tp * 2.07 + 0.6)) * amp;
      tl.rotation.y = base.tailRotY + 0.03 * Math.sin(t * 0.63 + 0.4) * amp + 0.085 * r.tailWag * Math.sin(tp * 0.62 + 1.1) * amp;
      tl.rotation.x = base.tailRotX + 0.028 * r.tailWag * Math.sin(tp * 1.3 + 0.2) * amp;
    }

    /* глаза: sq 0.08..1; открытый глаз сужается, затем появляется дуга «⌣» */
    const sq = 0.08 + 0.92 * r.squint;
    const eyeY = 0.62 * (1 - 0.93 * sq);
    const eyes = Array.isArray(cat.eyes) ? cat.eyes : null;
    if (eyes) {
      for (let i = 0; i < eyes.length; i++) {
        const eye = eyes[i];
        if (!eye) continue;
        if (eye.open) {
          eye.open.scale.y = eyeY;
          eye.open.visible = sq < 0.64;
        }
        if (eye.closed) {
          eye.closed.visible = sq >= 0.64;
          eye.closed.scale.setScalar(0.72 + 0.3 * sq);
        }
      }
    }
  }

  /* ---- публичный API ---- */
  function pet(zone) {
    const z = ZONE_IDS.indexOf(zone) >= 0 ? zone : DEFAULT_ZONE;
    const fromHidden = !root.visible;
    const turn = !fromHidden && (z === 'chin') !== (state.lastZone === 'chin');
    if (fromHidden) {
      // Не летим из последней зоны через голову при новом появлении.
      root.position.copy(POSES[z].a.p).add(APPEAR_OFFSET);
      root.quaternion.copy(POSES[z].a.q);
    }
    state.transition = { p: root.position.clone(), q: root.quaternion.clone(), t: 0, dur: turn ? 0.52 : fromHidden ? 0.42 : 0.34, turn };
    state.active = { zone: z, elapsed: 0, duration: STROKE_SECONDS };
    state.lastZone = z;
    state.hold = 0;
    state.stopping = false;
    state.petCount += 1;
    return z;
  }

  function stop() {
    state.active = null;
    state.hold = 0;
    state.stopping = true;
    state.transition = null;
    return getState();
  }

  function update(dtRaw, tRaw) {
    const dt = clamp(Number.isFinite(dtRaw) ? dtRaw : 0.016, 0, 0.05);
    state.clock += dt;
    const t = Number.isFinite(tRaw) ? tRaw : state.clock;
    const amp = reducedMotion ? 0.55 : 1;

    /* 1. Таймлайн: поглаживание → пауза 0.25 с → растворение */
    if (state.active) {
      state.active.elapsed += dt;
      if (state.active.elapsed >= state.active.duration) {
        state.active = null;
        state.hold = HOLD_SECONDS;
      }
    }
    if (!state.active && state.hold > 0) state.hold = Math.max(0, state.hold - dt);
    const keeping = !!(state.active || state.hold > 0);
    state.vis = damp(state.vis, keeping ? 1 : 0, keeping ? 12 : (state.stopping ? 11 : 8.5), dt);
    state.arrive = damp(state.arrive, keeping ? 1 : 0, keeping ? 13 : 9, dt);
    state.knead = damp(state.knead, state.active ? 1 : 0, 6, dt);
    if (state.vis < 0.0035) state.vis = 0;
    if (!keeping && state.vis === 0) state.stopping = false;

    /* 2. Реакции: цели профиля активной зоны, иначе плавно к нулю */
    const profile = state.active ? PROFILES[state.active.zone] : null;
    const r = state.react;
    for (let i = 0; i < REACTION_KEYS.length; i++) {
      const key = REACTION_KEYS[i];
      const target = profile ? profile[key] : 0;
      const rate = profile ? REACTION_RATE[key] : REACTION_RATE[key] * REACTION_FALL;
      r[key] = damp(r[key], target, rate, dt);
      if (!profile && r[key] < 0.0004) r[key] = 0;
    }

    /* 3. Поза кисти по маршруту (u — доля поглаживания, после — 1) */
    const zoneId = state.lastZone || DEFAULT_ZONE;
    const route = POSES[zoneId];
    const u = state.active ? clamp(state.active.elapsed / state.active.duration, 0, 1) : 1;
    sampleRoute(route, u, amp, tmpPos, tmpQuat);
    if (state.active) {
      /* во время поглаживания позиция уже точная — без отъезда */
    } else {
      tmpPos.addScaledVector(APPEAR_OFFSET, 1 - state.arrive);
      tmpPos.y += 0.02 * (1 - state.arrive);
    }
    if (state.transition) {
      const tr = state.transition;
      tr.t += dt;
      const k = smoothstep(0, tr.dur, tr.t);
      blendPos.copy(tr.p).lerp(tmpPos, k);
      // При развороте ладонью вверх обходим мордочку спереди.
      if (tr.turn) blendPos.z += 0.21 * Math.sin(Math.PI * k);
      tmpQuat2.copy(tr.q).slerp(tmpQuat, k);
      tmpPos.copy(blendPos);
      tmpQuat.copy(tmpQuat2);
      if (tr.t >= tr.dur) state.transition = null;
    }
    const posRate = state.active ? 20 : 9;
    root.position.x = damp(root.position.x, tmpPos.x, posRate, dt);
    root.position.y = damp(root.position.y, tmpPos.y, posRate, dt);
    root.position.z = damp(root.position.z, tmpPos.z, posRate, dt);
    root.quaternion.slerp(tmpQuat, 1 - Math.exp(-(state.active ? 18 : 10) * dt));
    root.scale.setScalar(HAND_SCALE * (0.86 + 0.14 * state.arrive));

    /* 4. Пальцы, прозрачность и видимость */
    root.visible = state.vis > 0.0035;
    if (root.visible) {
      applyGrip(hand, route, t, state.arrive, state.knead, reducedMotion);
      for (const mat of hand.mats) mat.opacity = state.vis;
    }

    /* 5. Кот: одна система — реакции и сонное дыхание */
    animateCat(t, dt);
  }

  function getState() {
    const a = state.active;
    const r = state.react;
    const vis = state.vis;
    const sq = 0.08 + 0.92 * r.squint;
    return {
      zone: state.lastZone,
      active: a ? a.zone : null,
      phase: a ? 'stroking' : (vis > 0.0035 ? 'leaving' : 'idle'),
      progress: a ? clamp(a.elapsed / a.duration, 0, 1) : (vis > 0.0035 ? 1 : 0),
      handVisible: vis > 0.02,
      handOpacity: vis,
      squint: r.squint,
      purr: r.purr,
      tailWag: r.tailWag,
      earsFlat: r.earsFlat,
      headLift: r.headLift,
      eyeOpenScale: 0.62 * (1 - 0.93 * sq),
      petCount: state.petCount,
    };
  }

  /* первый кадр — чтобы кот сразу получил исходные позы, а кисть была скрыта */
  update(0.016, 0);

  return { pet, stop, update, getState, root };
}
