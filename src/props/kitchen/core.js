/**
 * props/kitchen/core.js — ядро процедурных кухонных пропсов для диорамы «Пекарня "Тёплый угол"».
 *
 * Среда: Three.js 0.185.1 (ES modules), только процедурные материалы и canvas-текстуры.
 * Никаких внешних файлов, сети, scene, света, камеры, DOM-узлов и requestAnimationFrame.
 * Модуль полностью детерминирован: все случайные последовательности засеяны (mulberry32).
 *
 * ОБЩИЕ СОГЛАШЕНИЯ
 * ----------------
 *
 * СТРУКТУРА (модуль разбит на 8 файлов в src/props/kitchen/; публичный API — barrel src/props-kitchen.js)
 * -----------------------------------------------------------------------------------------------
 *  core.js             — этот файл: палитра, PRNG, кэши, canvas-/geom-хелперы, дерево/мешковина/лён.
 *  textures-surface.js — терракота, керамика, яйцо, тесто, медь, ткань радио, стёжка, подушка, мех, декали муки.
 *  textures-paper.js   — этикетки, циферблаты, табличка, карта печенья, ткань фартука, бирка.
 *  materials.js        — M(), общие строительные хелперы (этикетки, декали, бечёвка, ложка, emblem и пр.).
 *  props-drygoods.js   — мешки, банки, весы, скалка, тесто, миска, стакан с утварью.
 *  props-ingredients.js — горка муки, яйца, молоко, масло, доска, лопата, фартук.
 *  props-plants-cat.js — растения, травы, медная сковорода, кошка.
 *  props-accents.js    — радио, колокольчик, часы, свеча, рукавица, мёд, совок, банка печенья.
 *  • Каждая экспортная функция возвращает THREE.Group.
 *  • Обычные (стоячие) пропсы: origin — центр основания, y = 0 — плоскость опоры,
 *    центр по X/Z, «лицо» направлено в +Z.
 *  • Подвесные пропсы:
 *      - createApron(), createHerbBundle(), createOvenMitt() — origin в точке подвеса
 *        (верх петли), тело уходит вниз по -Y; лицо в +Z.
 *      - createWallClock() — origin в центре циферблата на плоскости стены (z = 0),
 *        корпус выступает в +Z; верхняя петля — примерно до y = +0.30, низ — до y ~ -0.28.
 *      - createCopperPan() — origin в центре сковороды (плоскость диска в XY),
 *        ручка направлена вверх (+Y), лицо в +Z.
 *  • Основные непрозрачные меши: castShadow = true, receiveShadow = true.
 *    castShadow = false у стекла, огня, проволоки венчика, усов, полупрозрачных
 *    декалей муки и мелких декоративных накладок/бликов (не влияют на силуэт тени).
 *  • Материалы и геометрии кэшируются на уровне модуля (Map), текстуры — тоже.
 *  • Мировые единицы: комната ~11.4 x 9.6, стол 4.2 x 2.2 (h ~1.5), полка h ~0.6.
 *
 * ПАЛИТРА
 * -------
 *  тёмный орех #3b2417, светлый дуб #c59a65, крем #efe0c4, терракота #b96543,
 *  шалфей #7e8a63, латунь #c99a55, медь #b86a45, чугун #2d2a27, лён #e6d7b9.
 *
 * ЭКСПОРТЫ (габариты приблизительные, в мировых единицах)
 * -------------------------------------------------------
 *  createFlourSack({label='flour'|'rye'|'sugar'})  — мешок из мешковины с этикеткой; ~0.66 x 0.98 x 0.56 (Ш x В x Г).
 *  createJar({label='flour'|'sugar'|'cinnamon'|'oats'|'cookies'|'honey', height=0.42})
 *                                                  — стеклянная банка с содержимым, крышкой и этикеткой; d ~0.31 (с биркой до ~0.37), h = height (+крышка ~0.09).
 *  createScale()                                   — винтажные кухонные весы; ~0.46 x 0.52 x 0.40.
 *  createRollingPin()                              — скалка вдоль X; ~0.62 x 0.11 x 0.11.
 *  createDoughBall({flattened=0})                  — шар теста d~0.26 / лепёшка при flattened > 0.
 *  createMixingBowl({color='cream', withDough=true}) — миска d~0.48, h~0.21 (+тесто/мука).
 *  createUtensilCrock()                            — керамический стакан с ложкой, венчиком, лопаткой; d~0.27, h~0.49.
 *  createFlourPile({size=0.22})                    — горка муки с пыльным ореолом; d~0.45 (с ореолом до ~0.64), h~0.15.
 *  createEggBowl()                                 — миска с 6 яйцами; d~0.42, h~0.23 (с горкой яиц).
 *  createMilkBottle()                              — стеклянная бутылка молока с этикеткой и пробкой; d~0.15, h~0.37.
 *  createButterDish()                              — блюдо с куском масла и ножом; d~0.30, h~0.08.
 *  createBoard()                                   — разделочная доска с ручкой и отверстием; ~1.05 x 0.05 x 0.51 (X x Y x Z).
 *  createPizzaPeel()                               — деревянная лопата для печи вдоль X; ~1.72 x 0.05 x 0.53.
 *  createApron()                                   — льняной фартук с карманом и завязками; origin = точка подвеса; h~0.89, w~0.60 (с завязками до ~0.67).
 *  createPlantPot({kind='basil'|'lavender'|'ivy'|'wheat'}) — горшок с растением; d~0.30, h: basil ~0.48, lavender ~0.59, ivy ~0.39, wheat ~0.61.
 *  createHerbBundle({kind='sage'|'lavender'|'thyme'}) — подвесной пучок сушёных трав; origin = точка подвеса; h~0.44, w~0.24.
 *  createCopperPan()                               — медная сковорода (подвесная); origin = центр сковороды; d~0.40, полная высота ~0.66 вместе с ручкой.
 *  createCat()                                     — спящая рыжая кошка на пыльно-розовой подушке; ~0.69 x 0.38 x 0.68.
 *  createRadio()                                   — винтажное деревянное радио; ~0.52 x 0.33 x 0.20.
 *  createBell()                                    — латунный ресторанный колокольчик на ореховом основании; d~0.16, h~0.13.
 *  createWallClock()                               — деревянные настенные часы; корпус d~0.46, глубина ~0.07, с навершием/петлёй h~0.58 (y от -0.28 до +0.30).
 *  createCandle()                                  — свеча в латунном подсвечнике с огоньком; d~0.16, h~0.24.
 *  createOvenMitt()                                — стёганая рукавица (подвесная); origin = точка подвеса; h~0.40, w~0.30.
 *  createHoneyPot()                                — керамический горшочек мёда с крышкой и деревянной палочкой; d~0.22, h~0.30.
 *  createFlourScoop()                              — деревянный совок для муки; ~0.36 x 0.10 x 0.16 (с мучной пылью до ~0.42 x 0.33).
 *  createCookieJar()                               — стеклянная банка для печенья с деревянной крышкой; d~0.25, h~0.42.
 *
 * USERDATA (для анимации/интерактива)
 * -----------------------------------
 *  createCat()       : { body, head, tail, earL, earR } — группы-пивоты (см. JSDoc функции).
 *  createRadio()     : { dialLight, knobs: [knobA, knobB] } — dialLight: меш подсвеченной шкалы
 *                      (MeshStandardMaterial с emissiveMap; меняйте emissiveIntensity).
 *  createBell()      : { button } — группа кнопки-ударника (можно слегка утапливать по -Y).
 *  createWallClock() : { hour, minute, second? } — группы стрелок; rotation.z = 0 — на 12 часов,
 *                      по часовой стрелке — отрицательный rotation.z (формулы в JSDoc).
 *  createScale()     : { needle } — меш стрелки-указателя (вращение вокруг оси Z).
 *  createCandle()    : { flame, flameCore, wax } — огонёк и воск (для мерцания/лёгкого покачивания).
 *  createHoneyPot()  : { dipper, lid }.
 *  createCookieJar() : { lid }.
 *  createPlantPot()  : { plant, pot }.
 *  Остальные: userData.type = 'kitchen-prop', при необходимости — label/kind/size.
 *
 * ПРИМЕР
 * ------
 *   import { createFlourSack, createJar, createCat } from './props-kitchen.js';
 *   const sack = createFlourSack({ label: 'rye' });
 *   sack.position.set(-1.2, 0, 0.4);
 *   room.add(sack);
 */

import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import * as THREE from 'three';


export const TAU = Math.PI * 2;
export const DEG = Math.PI / 180;

export const PALETTE = Object.freeze({
  walnut: 0x3b2417,
  oak: 0xc59a65,
  cream: 0xefe0c4,
  terracotta: 0xb96543,
  sage: 0x7e8a63,
  brass: 0xc99a55,
  copper: 0xb86a45,
  iron: 0x2d2a27,
  linen: 0xe6d7b9,
  flour: 0xf7f0e1,
  dough: 0xead9b8,
  crust: 0xc98543,
  pink: 0xd6a39b,
  ginger: 0xd98a4e,
  chocolate: 0x4a2c1c,
  butter: 0xf2dc94,
});

export const FONT_SERIF = '"Georgia", "Times New Roman", serif';
export const FONT_SANS = '"Trebuchet MS", "Segoe UI", Arial, sans-serif';
export const FONT_SCRIPT = '"Palatino Linotype", "Book Antiqua", Georgia, serif';

/* ============================================================================
 * 1. ДЕТЕРМИНИРОВАННЫЙ PRNG И МАТЕМАТИКА
 * ========================================================================== */

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
export function lerp(a, b, t) { return a + (b - a) * t; }
export function smoothstep(e0, e1, x) {
  const t = clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
}

/* ============================================================================
 * 2. КЭШИ, CANVAS-ТЕКСТУРЫ, ВСПОМОГАТЕЛЬНЫЕ ФУНКЦИИ
 * ========================================================================== */

export const _tex = new Map();
export const _mat = new Map();
export const _geo = new Map();

export function makeCanvas(w, h) {
  if (typeof document === 'undefined') {
    throw new Error('props-kitchen: для процедурных canvas-текстур нужен браузер (document.createElement)');
  }
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/**
 * Создаёт и кэширует CanvasTexture.
 * @param {string} key уникальный ключ кэша
 * @param {number} w
 * @param {number} h
 * @param {(ctx: CanvasRenderingContext2D, w: number, h: number) => void} draw
 * @param {{srgb?: boolean, repeat?: boolean}} [opts]
 */
export function texture(key, w, h, draw, opts = {}) {
  if (_tex.has(key)) return _tex.get(key);
  const canvas = makeCanvas(w, h);
  const ctx = canvas.getContext('2d');
  draw(ctx, w, h);
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = opts.srgb === false ? THREE.NoColorSpace : THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (opts.repeat) {
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
  }
  t.needsUpdate = true;
  _tex.set(key, t);
  return t;
}

/** Клон кэшированной текстуры с заданным repeat (для тайлинга). */
export function textureRepeat(key, w, h, draw, rx, ry) {
  const rk = key + '@' + rx + 'x' + ry;
  if (_tex.has(rk)) return _tex.get(rk);
  const base = texture(key, w, h, draw, { repeat: true });
  const t = base.clone();
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  t.needsUpdate = true;
  _tex.set(rk, t);
  return t;
}

/** Кэшируемый материал. */
export function material(key, make) {
  if (_mat.has(key)) return _mat.get(key);
  const m = make();
  m.name = key;
  _mat.set(key, m);
  return m;
}

/** Кэшируемая геометрия. */
export function geometry(key, make) {
  if (_geo.has(key)) return _geo.get(key);
  const g = make();
  g.name = key;
  _geo.set(key, g);
  return g;
}

/** Добавляет меш в группу с тенями по умолчанию. */
export function addMesh(parent, geo, mat, opts = {}) {
  const mesh = new THREE.Mesh(geo, mat);
  if (opts.pos) mesh.position.set(opts.pos[0], opts.pos[1], opts.pos[2]);
  if (opts.rot) mesh.rotation.set(opts.rot[0], opts.rot[1], opts.rot[2]);
  if (opts.scale !== undefined) {
    if (typeof opts.scale === 'number') mesh.scale.setScalar(opts.scale);
    else mesh.scale.set(opts.scale[0], opts.scale[1], opts.scale[2]);
  }
  if (opts.name) mesh.name = opts.name;
  mesh.castShadow = opts.castShadow !== undefined ? opts.castShadow : true;
  mesh.receiveShadow = opts.receiveShadow !== undefined ? opts.receiveShadow : true;
  if (opts.renderOrder !== undefined) mesh.renderOrder = opts.renderOrder;
  if (opts.userData) Object.assign(mesh.userData, opts.userData);
  parent.add(mesh);
  return mesh;
}

/** Новая группа с именем и базовым userData. */
export function propGroup(name, type) {
  const g = new THREE.Group();
  g.name = name;
  g.userData.type = type || 'kitchen-prop';
  return g;
}

/* ---------- 2.1. Геометрические хелперы ---------- */

export function rboxGeo(w, h, d, r = 0.02, seg = 4) {
  const rr = Math.min(r, Math.min(w, h, d) * 0.48);
  const key = 'rbox:' + [w, h, d, rr, seg].map((n) => n.toFixed(4)).join(',');
  return geometry(key, () => new RoundedBoxGeometry(w, h, d, seg, rr));
}

export function cylinderGeo(rt, rb, h, seg = 28, open = false) {
  const key = 'cyl:' + [rt, rb, h, seg, open ? 1 : 0].map((n) => Number(n).toFixed(4)).join(',');
  return geometry(key, () => new THREE.CylinderGeometry(rt, rb, h, seg, 1, open));
}

export function sphereGeo(r, ws = 24, hs = 16) {
  return geometry('sph:' + r.toFixed(4) + ':' + ws + ':' + hs, () => new THREE.SphereGeometry(r, ws, hs));
}

export function torusGeo(r, tube, radial = 10, tubular = 32, arc = TAU) {
  const key = 'tor:' + [r, tube, radial, tubular, arc].map((n) => Number(n).toFixed(4)).join(',');
  return geometry(key, () => new THREE.TorusGeometry(r, tube, radial, tubular, arc));
}

export function latheGeo(key, points, seg = 40) {
  return geometry('lathe:' + key, () => new THREE.LatheGeometry(points.map((p) => new THREE.Vector2(p[0], p[1])), seg));
}

export function capsuleGeo(radius, length, capSeg = 6, radialSeg = 14) {
  return geometry('cap:' + [radius, length, capSeg, radialSeg].map((n) => Number(n).toFixed(4)).join(','), () => new THREE.CapsuleGeometry(radius, length, capSeg, radialSeg));
}

/** ExtrudeGeometry из THREE.Shape в плоскости XY с выдавливанием по +Z. */
export function extrudeGeo(shape, depth, opts = {}) {
  return new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: opts.bevel !== false,
    bevelThickness: opts.bevelThickness !== undefined ? opts.bevelThickness : 0.006,
    bevelSize: opts.bevelSize !== undefined ? opts.bevelSize : 0.006,
    bevelSegments: opts.bevelSegments !== undefined ? opts.bevelSegments : 2,
    curveSegments: opts.curveSegments !== undefined ? opts.curveSegments : 12,
    steps: 1,
  });
}

/** Труба по точкам (CatmullRom) с округлыми концами-сферами не делаем — только TubeGeometry. */
export function tubeGeo(points, radius, tubular = 32, radial = 8, closed = false, tension = 0.5) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(p[0], p[1], p[2])), closed, 'catmullrom', tension);
  return new THREE.TubeGeometry(curve, tubular, radius, radial, closed);
}

/* ---------- 2.2. Графические хелперы для canvas ---------- */

export function roundRectPath(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.lineTo(x + w - rr, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
  ctx.lineTo(x + w, y + h - rr);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
  ctx.lineTo(x + rr, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
  ctx.lineTo(x, y + rr);
  ctx.quadraticCurveTo(x, y, x + rr, y);
  ctx.closePath();
}

export function diamond(ctx, cx, cy, r, color) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(cx, cy - r);
  ctx.lineTo(cx + r, cy);
  ctx.lineTo(cx, cy + r);
  ctx.lineTo(cx - r, cy);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** Текст с ручным трекингом (для кириллицы работает в любом браузере). */
export function drawSpacedText(ctx, text, cx, y, spacing, align = 'center') {
  const chars = Array.from(text);
  const widths = chars.map((ch) => ctx.measureText(ch).width);
  const total = widths.reduce((a, b) => a + b, 0) + spacing * Math.max(0, chars.length - 1);
  let x = align === 'center' ? cx - total / 2 : align === 'right' ? cx - total : cx;
  const prevAlign = ctx.textAlign;
  ctx.textAlign = 'left';
  for (let i = 0; i < chars.length; i++) {
    ctx.fillText(chars[i], x, y);
    x += widths[i] + spacing;
  }
  ctx.textAlign = prevAlign;
  return total;
}

export function fitFontSize(ctx, text, maxWidth, startSize, family, weight = 'bold') {
  let size = startSize;
  ctx.font = weight + ' ' + size + 'px ' + family;
  while (size > 10 && ctx.measureText(text).width > maxWidth) {
    size -= 2;
    ctx.font = weight + ' ' + size + 'px ' + family;
  }
  return size;
}

/** Декоративный колосок (для этикеток, циферблатов, фартука). */
export function drawWheatSprig(ctx, x, y, len, angle, color, lw = 2.5) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineCap = 'round';
  ctx.lineWidth = lw || 2.5;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(len * 0.10, -len * 0.5, 0, -len);
  ctx.stroke();
  const count = 7;
  for (let i = 0; i < count; i++) {
    const t = 0.22 + i * 0.115;
    const yy = -len * t;
    const xx = Math.sin(t * Math.PI * 0.5) * len * 0.07;
    const s = len * 0.055;
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(xx, yy);
      ctx.rotate(side * 0.72 - 0.12);
      ctx.beginPath();
      ctx.ellipse(side * s * 0.72, 0, s * 0.95, s * 0.42, 0, 0, TAU);
      ctx.fill();
      ctx.restore();
    }
  }
  ctx.lineWidth = Math.max(1, (lw || 2.5) * 0.55);
  for (let i = 0; i < 6; i++) {
    const t = 0.5 + i * 0.09;
    ctx.beginPath();
    ctx.moveTo(0, -len * t);
    ctx.lineTo((i - 2.5) * len * 0.012, -len * (t + 0.16));
    ctx.stroke();
  }
  ctx.restore();
}

/* ============================================================================
 * 3. ПРОЦЕДУРНЫЕ ТЕКСТУРЫ
 * ========================================================================== */

/* ---------- 3.1. Дерево ---------- */

export const WOOD_PRESETS = {
  walnut: { base: '#4a2d1c', base2: '#3b2417', dark: '#24140b', light: '#6e4a2e', grain: '#1f120a', seed: 11 },
  oak: { base: '#c9a06b', base2: '#b98b54', dark: '#8f6336', light: '#e0bd8a', grain: '#7c532c', seed: 23 },
  beech: { base: '#d8b98a', base2: '#c6a06c', dark: '#a37a46', light: '#efd7ad', grain: '#946b3c', seed: 37 },
  handle: { base: '#8a5c36', base2: '#704a2a', dark: '#4a2d18', light: '#b28355', grain: '#3b2417', seed: 53 },
};

export function drawWood(ctx, w, h, preset, mode) {
  const rng = mulberry32(preset.seed + (mode === 'bump' ? 7 : 0));
  const isBump = mode === 'bump';
  const base = isBump ? '#808080' : preset.base;
  const base2 = isBump ? '#6e6e6e' : preset.base2;
  const dark = isBump ? '#3c3c3c' : preset.dark;
  const light = isBump ? '#b4b4b4' : preset.light;
  const grain = isBump ? '#2f2f2f' : preset.grain;

  ctx.fillStyle = base;
  ctx.fillRect(0, 0, w, h);
  // мягкие тональные полосы
  for (let i = 0; i < 14; i++) {
    const y = rng() * h;
    const bh = 18 + rng() * 70;
    const g = ctx.createLinearGradient(0, y - bh / 2, 0, y + bh / 2);
    const col = rng() < 0.5 ? light : dark;
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(0.5, hexToRgba(col, 0.10 + rng() * 0.10));
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, y - bh / 2, w, bh);
  }
  // продольные волокна
  const lines = isBump ? 90 : 150;
  for (let i = 0; i < lines; i++) {
    const y0 = rng() * h;
    const amp = 1.5 + rng() * 7;
    const freq = 0.6 + rng() * 1.6;
    const freq2 = 1.7 + rng() * 2.4;
    const phase = rng() * TAU;
    const phase2 = rng() * TAU;
    const lw = 0.5 + rng() * (isBump ? 2.4 : 2.0);
    const isDark = rng() < 0.72;
    ctx.strokeStyle = isDark ? grain : light;
    ctx.globalAlpha = isDark ? 0.10 + rng() * 0.22 : 0.07 + rng() * 0.14;
    ctx.lineWidth = lw;
    for (const dy of [-h, 0, h]) {
      ctx.beginPath();
      for (let x = -8; x <= w + 8; x += 8) {
        const y = y0 + dy + amp * Math.sin((TAU * x / w) * freq + phase) + amp * 0.45 * Math.sin((TAU * x / w) * freq2 + phase2);
        if (x === -8) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;
  // сучки
  const knots = isBump ? 0 : 2;
  for (let k = 0; k < knots; k++) {
    const kx = 90 + rng() * (w - 180);
    const ky = 80 + rng() * (h - 160);
    for (let ring = 0; ring < 5; ring++) {
      ctx.strokeStyle = ring % 2 ? grain : dark;
      ctx.globalAlpha = 0.12 + ring * 0.03;
      ctx.lineWidth = 1.5 + rng();
      ctx.beginPath();
      ctx.ellipse(kx, ky, 10 + ring * 9, 5 + ring * 5.5, rng() * 0.4 - 0.2, 0, TAU);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
  // мелкая фактура
  if (!isBump) {
    for (let i = 0; i < 700; i++) {
      ctx.fillStyle = rng() < 0.5 ? 'rgba(255,235,200,0.05)' : 'rgba(30,15,5,0.06)';
      ctx.fillRect(rng() * w, rng() * h, 1 + rng() * 4, 1);
    }
  }
}

export function hexToRgba(hex, alpha) {
  const n = parseInt(hex.replace('#', ''), 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  return 'rgba(' + r + ',' + g + ',' + b + ',' + alpha + ')';
}

export function woodTex(kind, mode) {
  const preset = WOOD_PRESETS[kind];
  const key = 'wood-' + kind + '-' + mode;
  return texture(key, 512, 512, (ctx, w, h) => drawWood(ctx, w, h, preset, mode), {
    srgb: mode !== 'bump',
    repeat: true,
  });
}

/* ---------- 3.2. Мешковина ---------- */

export function drawBurlap(ctx, w, h, mode) {
  const isBump = mode === 'bump';
  const rng = mulberry32(71);
  ctx.fillStyle = isBump ? '#3a3a3a' : '#8f7449';
  ctx.fillRect(0, 0, w, h);
  const step = 16;
  const n = 32;
  // горизонтальные нити
  for (let j = 0; j < n; j++) {
    const y = j * step + step / 2;
    ctx.strokeStyle = isBump ? '#a0a0a0' : (j % 2 ? '#bda172' : '#c6aa7c');
    ctx.lineWidth = 8;
    ctx.globalAlpha = 1;
    for (const dx of [-w, 0, w]) {
      ctx.beginPath();
      for (let x = -8; x <= w + 8; x += 8) {
        const yy = y + 1.4 * Math.sin((TAU * (x + dx) / w) * 2 + j * 1.9) + 0.9 * Math.sin((TAU * (x + dx) / w) * 5 + j);
        if (x === -8) ctx.moveTo(x + dx, yy);
        else ctx.lineTo(x + dx, yy);
      }
      ctx.stroke();
    }
  }
  // вертикальные нити с переплетением
  for (let i = 0; i < n; i++) {
    const x = i * step + step / 2;
    for (let j = 0; j < n; j++) {
      const y0 = j * step;
      const over = (i + j) % 2 === 0;
      ctx.strokeStyle = isBump
        ? (over ? '#d8d8d8' : '#7c7c7c')
        : (over ? '#cdb184' : '#a98b5b');
      ctx.lineWidth = over ? 8.5 : 7;
      ctx.globalAlpha = over ? 1 : 0.9;
      for (const dx of [-w, 0, w]) {
        ctx.beginPath();
        const xo = 1.2 * Math.sin((TAU * (y0 + 8) / h) * 2 + i * 1.6);
        ctx.moveTo(x + dx + xo, y0 - 1);
        ctx.quadraticCurveTo(x + dx + xo * 0.3, y0 + step / 2, x + dx + xo, y0 + step + 1);
        ctx.stroke();
      }
    }
  }
  ctx.globalAlpha = 1;
  // ворсинки и шум
  for (let i = 0; i < 1400; i++) {
    const x = rng() * w;
    const y = rng() * h;
    ctx.fillStyle = isBump
      ? (rng() < 0.5 ? 'rgba(255,255,255,0.25)' : 'rgba(0,0,0,0.25)')
      : (rng() < 0.5 ? 'rgba(255,240,210,0.14)' : 'rgba(60,40,20,0.16)');
    ctx.fillRect(x, y, 1 + rng() * 3, 1 + rng() * 2);
  }
  if (!isBump) {
    // лёгкие потёртости и пыль
    for (let i = 0; i < 24; i++) {
      const x = rng() * w;
      const y = rng() * h;
      const r = 10 + rng() * 36;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, 'rgba(245,235,215,0.12)');
      g.addColorStop(1, 'rgba(245,235,215,0)');
      ctx.fillStyle = g;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
  }
}

export function burlapTex(mode) {
  return texture('burlap-' + mode, 512, 512, (ctx, w, h) => drawBurlap(ctx, w, h, mode), {
    srgb: mode !== 'bump',
    repeat: true,
  });
}

/* ---------- 3.3. Лён ---------- */

export function drawLinen(ctx, w, h, mode) {
  const isBump = mode === 'bump';
  const rng = mulberry32(97);
  ctx.fillStyle = isBump ? '#707070' : '#e8dabe';
  ctx.fillRect(0, 0, w, h);
  // тонкая сетка плетения
  const step = 8;
  for (let i = 0; i <= w; i += step) {
    ctx.fillStyle = isBump ? 'rgba(255,255,255,0.25)' : 'rgba(255,250,235,0.20)';
    ctx.fillRect(i, 0, 2, h);
    ctx.fillStyle = isBump ? 'rgba(0,0,0,0.25)' : 'rgba(120,95,60,0.10)';
    ctx.fillRect(i + 2, 0, 2, h);
  }
  for (let j = 0; j <= h; j += step) {
    ctx.fillStyle = isBump ? 'rgba(255,255,255,0.22)' : 'rgba(255,250,235,0.16)';
    ctx.fillRect(0, j, w, 2);
    ctx.fillStyle = isBump ? 'rgba(0,0,0,0.22)' : 'rgba(120,95,60,0.09)';
    ctx.fillRect(0, j + 2, w, 2);
  }
  for (let i = 0; i < 1100; i++) {
    const x = rng() * w;
    const y = rng() * h;
    ctx.fillStyle = isBump
      ? (rng() < 0.5 ? 'rgba(255,255,255,0.20)' : 'rgba(0,0,0,0.20)')
      : (rng() < 0.5 ? 'rgba(255,248,230,0.12)' : 'rgba(130,100,65,0.10)');
    ctx.fillRect(x, y, 1 + rng() * 3, 1);
  }
  if (!isBump) {
    for (let i = 0; i < 9; i++) {
      const x = rng() * w;
      const y = rng() * h;
      const r = 16 + rng() * 40;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, 'rgba(170,135,85,0.08)');
      g.addColorStop(1, 'rgba(170,135,85,0)');
      ctx.fillStyle = g;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
  }
}

export function linenTex(mode) {
  return texture('linen-' + mode, 256, 256, (ctx, w, h) => drawLinen(ctx, w, h, mode), {
    srgb: mode !== 'bump',
    repeat: true,
  });
}

