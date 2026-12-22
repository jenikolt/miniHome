// ============================================================
//  world/furnishings.js — стеллаж, стол, декор и анимации мира
//  buildHutch(), buildTable(), buildDecor(), updateFx(), updateWorld().
// ============================================================
import * as THREE from 'three';
import { TAU, clamp, lerp, damp, smoothstep, rnd, rr, rbox, box, ball, torus, group, makeCanvasTexture, registerInteractive, addProp, applyLighting } from './core.js';
import { spawnPuff, spawnNotes } from './room-atmosphere.js';
import * as BreadProps from '../props-bread.js';
import * as KitchenProps from '../props-kitchen.js';

/* ============================================================
/*  Стеллаж-витрина: буфет, полки, свежая выпечка, банки       */
/* ============================================================ */
function buildHutch(ctx) {
  const { root, materials: M } = ctx;
  const hutch = group(); root.add(hutch); ctx.hutch = hutch;
  const CX = 2.52;
  const W = 5.66;
  const TOPS = [2.42, 3.14, 3.86];
  ctx.hutchTops = TOPS;

  /* ---- Задняя панель цвета шалфея и деревянный каркас ---- */
  const sageMat = M.surf('plaster', 1.75, 0.98, { tint: 0xa0ae8a, roughness: 0.95, bumpScale: 0.028 });
  const backPanel = box(W, 3.14, 0.06, sageMat); backPanel.position.set(CX, 3.02, -4.94); hutch.add(backPanel);
  for (const sx of [-1, 1]) {
    const up = rbox(0.12, 3.14, 0.56, 0.025, M.woodDark, 2);
    up.position.set(CX + sx * (W / 2 - 0.035), 3.02, -4.62); hutch.add(up);
  }
  const crown = rbox(W + 0.24, 0.15, 0.66, 0.035, M.woodDark, 2); crown.position.set(CX, 4.58, -4.6); hutch.add(crown);
  const crownLip = rbox(W + 0.3, 0.065, 0.11, 0.022, M.woodHoney, 2); crownLip.position.set(CX, 4.49, -4.295); hutch.add(crownLip);

  /* ---- Буфет под столешницей ---- */
  const carcass = rbox(5.62, 1.2, 0.67, 0.045, M.woodDark, 2); carcass.position.set(CX, 0.82, -4.665); hutch.add(carcass);
  // Дно под створками не доходит до плинтуса (z = -4.93).
  const baseZ = -4.6, footH = 0.16, baseH = 0.07;
  const bottom = rbox(5.68, baseH, 0.62, 0.018, M.woodDark, 2);
  bottom.position.set(CX, footH + baseH / 2, baseZ); hutch.add(bottom);
  // Парные опоры под боковинами и перегородками трёх секций.
  for (const dx of [-2.64, -0.93, 0.93, 2.64]) for (const dz of [-0.15, 0.15]) {
    const foot = rbox(0.19, footH, 0.19, 0.027, M.woodDark, 2);
    foot.position.set(CX + dx, footH / 2, baseZ + dz); hutch.add(foot);
  }
  for (let i = 0; i < 3; i++) {
    const dx = CX + (i - 1) * 1.86;
    // створка
    const door = rbox(1.78, 0.78, 0.052, 0.032, M.woodWarm, 2); door.position.set(dx, 0.63, -4.315); hutch.add(door);
    const inset = rbox(1.5, 0.52, 0.03, 0.03, M.woodHoney, 2); inset.position.set(dx, 0.63, -4.285); hutch.add(inset);
    const inset2 = rbox(1.32, 0.35, 0.024, 0.028, M.woodWarm, 2); inset2.position.set(dx, 0.63, -4.265); hutch.add(inset2);
    const knob = ball(0.04, M.brass, 14, 10); knob.position.set(dx + (i === 1 ? 0.62 : 0.62), 0.63, -4.245); hutch.add(knob);
    const knobStem = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.04, 10), M.brassDark); knobStem.rotation.x = Math.PI / 2; knobStem.position.set(dx + 0.62, 0.63, -4.27); hutch.add(knobStem);
    // ящик
    const drawer = rbox(1.78, 0.2, 0.052, 0.026, M.woodWarm, 2); drawer.position.set(dx, 1.18, -4.315); hutch.add(drawer);
    const pull = rbox(0.3, 0.036, 0.045, 0.018, M.brass, 2); pull.position.set(dx, 1.18, -4.245); hutch.add(pull);
    for (const s of [-1, 1]) {
      const rose = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.036, 0.025, 12), M.brass); rose.rotation.x = Math.PI / 2; rose.position.set(dx + s * 0.12, 1.18, -4.268); hutch.add(rose);
    }
  }
  const counter = rbox(W + 0.26, 0.12, 0.88, 0.035, M.woodDark, 2); counter.position.set(CX, 1.42, -4.54); hutch.add(counter);
  const counterLip = rbox(W + 0.28, 0.055, 0.08, 0.022, M.woodHoney, 2); counterLip.position.set(CX, 1.405, -4.09); hutch.add(counterLip);

  /* ---- Полки ---- */
  TOPS.forEach((top, idx) => {
    const shelf = rbox(W + 0.08, 0.075, 0.6, 0.022, M.woodHoney, 2);
    shelf.position.set(CX, top - 0.0375, -4.61); hutch.add(shelf);
    const lip = rbox(W + 0.1, 0.048, 0.052, 0.018, M.woodDark, 2); lip.position.set(CX, top - 0.044, -4.31); hutch.add(lip);
    for (const bx of [0.18, 1.66, 3.36, 4.86]) {
      const br = rbox(0.09, 0.19, 0.14, 0.025, M.woodDark, 2); br.position.set(bx, top - 0.16, -4.405); hutch.add(br);
      const br2 = rbox(0.075, 0.08, 0.22, 0.022, M.woodDark, 2); br2.position.set(bx, top - 0.08, -4.45); hutch.add(br2);
    }
  });

  /* ---- Льняная дорожка на столешнице ---- */
  const runner = rbox(5.22, 0.012, 0.52, 0.006, M.linen, 1); runner.position.set(CX, 1.485, -4.58); hutch.add(runner);
  const runnerEdge = rbox(5.22, 0.06, 0.02, 0.008, M.ginghamSoft, 1); runnerEdge.position.set(CX, 1.465, -4.312); hutch.add(runnerEdge);

  /* ---- Товары на столешнице (y = 1.492) ---- */
  const y0 = 1.492;
  addProp(hutch, BreadProps.createBaguetteBasket, { seed: 3 }, 0.3, y0, -4.58, 0.06, 1);
  addProp(hutch, KitchenProps.createJar, { label: 'flour', height: 0.42 }, 0.93, y0, -4.6, -0.08);
  addProp(hutch, KitchenProps.createJar, { label: 'sugar', height: 0.34 }, 1.31, y0, -4.58, 0.1);
  const scaleProp = addProp(hutch, KitchenProps.createScale, {}, 1.93, y0, -4.57, 0.12);
  if (scaleProp && scaleProp.userData && scaleProp.userData.needle) ctx.scaleNeedle = scaleProp.userData.needle;
  addProp(hutch, BreadProps.createCupcakePlate, { seed: 2 }, 2.64, y0, -4.58, 0.1);
  addProp(hutch, KitchenProps.createCookieJar, {}, 3.23, y0, -4.6, 0);
  addProp(hutch, BreadProps.createCinnamonRolls, { seed: 4 }, 3.84, y0, -4.58, -0.08);
  addProp(hutch, BreadProps.createCakeDome, { contents: 'croissants' }, 4.54, y0, -4.56, 0);
  addProp(hutch, KitchenProps.createPlantPot, { kind: 'basil' }, 5.12, y0, -4.64, 0.2, 0.85);

  /* ---- Первая полка: банки и хлеб ---- */
  const top1 = TOPS[0];
  addProp(hutch, KitchenProps.createJar, { label: 'cookies', height: 0.36 }, 0.05, top1, -4.6, 0.1);
  addProp(hutch, KitchenProps.createJar, { label: 'oats', height: 0.4 }, 0.4, top1, -4.58, -0.1);
  addProp(hutch, BreadProps.createBoule, { flour: true, seed: 3 }, 0.95, top1, -4.6, 0.25, 0.86);
  addProp(hutch, BreadProps.createLoaf, { flour: true, seed: 4 }, 1.58, top1, -4.59, -0.08);
  addProp(hutch, BreadProps.createBoule, { rye: true, seed: 5 }, 2.21, top1, -4.6, -0.2, 0.86);
  addProp(hutch, KitchenProps.createJar, { label: 'cinnamon', height: 0.38 }, 2.78, top1, -4.6, 0.05);
  addProp(hutch, KitchenProps.createJar, { label: 'honey', height: 0.3 }, 3.13, top1, -4.58, -0.12);
  addProp(hutch, BreadProps.createCupcakePlate, { seed: 9 }, 3.68, top1, -4.58, -0.12);
  addProp(hutch, BreadProps.createBunBasket, { seed: 6 }, 4.38, top1, -4.59, 0.05);
  addProp(hutch, KitchenProps.createPlantPot, { kind: 'lavender' }, 5.06, top1, -4.64, 0.1, 0.92);

  /* ---- Вторая полка: пироги, противень, крендели ---- */
  const top2 = TOPS[1];
  addProp(hutch, KitchenProps.createJar, { label: 'flour', height: 0.42 }, 0.02, top2, -4.6, 0.08);
  addProp(hutch, KitchenProps.createJar, { label: 'sugar', height: 0.38 }, 0.37, top2, -4.58, -0.06);
  addProp(hutch, BreadProps.createCookieStack, { count: 7, seed: 3 }, 0.82, top2, -4.56, 0.15);
  addProp(hutch, BreadProps.createCinnamonRolls, { seed: 7 }, 1.43, top2, -4.58, 0.06);
  addProp(hutch, BreadProps.createPie, { filling: 'apple' }, 2.07, top2, -4.57, 0.12);
  addProp(hutch, BreadProps.createBunTray, { seed: 5 }, 2.83, top2, -4.6, 0.03);
  addProp(hutch, KitchenProps.createJar, { label: 'cinnamon', height: 0.36 }, 3.57, top2, -4.6, 0.07);
  addProp(hutch, KitchenProps.createJar, { label: 'oats', height: 0.39 }, 3.93, top2, -4.6, -0.06);
  addProp(hutch, BreadProps.createPretzel, { salt: true, seed: 2 }, 4.35, top2, -4.56, 0.16);
  addProp(hutch, KitchenProps.createPlantPot, { kind: 'ivy' }, 5.08, top2, -4.65, 0.25, 0.95);

  /* ---- Третья полка: запас, посуда, травы ---- */
  const top3 = TOPS[2];
  addProp(hutch, KitchenProps.createJar, { label: 'flour', height: 0.5 }, 0.05, top3, -4.6, 0.08);
  addProp(hutch, KitchenProps.createJar, { label: 'oats', height: 0.45 }, 0.4, top3, -4.59, -0.06);
  addProp(hutch, KitchenProps.createJar, { label: 'sugar', height: 0.42 }, 0.74, top3, -4.58, 0.1);
  addProp(hutch, BreadProps.createBoule, { flour: true, seed: 8 }, 1.34, top3, -4.6, 0.12, 0.92);
  addProp(hutch, KitchenProps.createJar, { label: 'cookies', height: 0.35 }, 1.98, top3, -4.6, 0.04);
  addProp(hutch, KitchenProps.createJar, { label: 'cinnamon', height: 0.36 }, 2.36, top3, -4.58, -0.08);
  addProp(hutch, KitchenProps.createJar, { label: 'honey', height: 0.28 }, 2.71, top3, -4.56, 0.1);
  addProp(hutch, BreadProps.createCookieStack, { count: 6, seed: 8 }, 3.16, top3, -4.56, -0.1);
  const plateStack = group(3.63, top3, -4.6);
  for (let i = 0; i < 5; i++) {
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.205, 0.17, 0.026, 28), i % 2 ? M.ceramicCream : M.ceramicSage);
    plate.position.y = 0.017 + i * 0.028; plate.castShadow = true; plate.receiveShadow = true; plateStack.add(plate);
  }
  const topBowl = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.085, 0.08, 24), M.ceramicRust); topBowl.position.y = 0.185; topBowl.castShadow = true; plateStack.add(topBowl);
  hutch.add(plateStack);
  addProp(hutch, BreadProps.createBunBasket, { seed: 9 }, 4.34, top3, -4.59, -0.04);
  addProp(hutch, KitchenProps.createPlantPot, { kind: 'wheat' }, 5.05, top3, -4.65, 0.1);

  /* ---- Маленькие ценники на кромках полок ---- */
  function makeTag(text, price) {
    const tex = makeCanvasTexture(512, 128, (g, w, h) => {
      g.fillStyle = '#f5e8ce'; g.fillRect(0, 0, w, h);
      g.strokeStyle = 'rgba(100,65,38,.55)'; g.lineWidth = 5; g.strokeRect(7, 7, w - 14, h - 14);
      g.fillStyle = '#4d3422'; g.font = 'italic 600 43px Georgia, serif'; g.textAlign = 'left'; g.textBaseline = 'middle';
      g.fillText(text, 28, h * 0.5);
      g.fillStyle = '#a35e32'; g.font = '700 42px Candara, Segoe UI, sans-serif'; g.textAlign = 'right';
      g.fillText(price, w - 26, h * 0.5 + 2);
      g.beginPath(); g.arc(19, 19, 4, 0, TAU); g.fillStyle = 'rgba(80,50,30,.65)'; g.fill();
    });
    return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.94, metalness: 0, side: THREE.DoubleSide });
  }
  const tags = [
    { text: 'БУЛОЧКИ', price: '45 ₽', x: 4.38, y: 2.33, rot: -0.02 },
    { text: 'КОРИЦА', price: '95 ₽', x: 1.44, y: 3.055, rot: 0.025 },
    { text: 'ПИРОГ', price: '140 ₽', x: 2.07, y: 3.055, rot: -0.02 },
    { text: 'КРЕНДЕЛЬ', price: '70 ₽', x: 4.34, y: 3.055, rot: 0.02 },
  ];
  tags.forEach((t) => {
    const card = new THREE.Mesh(new THREE.PlaneGeometry(0.43, 0.108), makeTag(t.text, t.price));
    card.position.set(t.x, t.y, -4.276); card.rotation.z = t.rot; card.castShadow = true; hutch.add(card);
    const pin = ball(0.012, M.brassDark, 8, 6); pin.position.set(t.x - 0.17, t.y + 0.035, -4.26); hutch.add(pin);
  });

  /* ---- Якорь и регистрация ---- */
  ctx.anchors.display = new THREE.Vector3(2.64, 3.58, -4.12);
  registerInteractive(ctx, 'display', hutch);
}

/* ============================================================
/*  Стол пекаря: мука, тесто, скалка, посуда, колокольчик       */
/* ============================================================ */
function buildTable(ctx) {
  const { root, materials: M, textures: T } = ctx;
  const table = group(); root.add(table); ctx.table = table;
  const TX = 1.35, TZ = 0.55, TOP = 1.48;
  ctx.tableInfo = { x: TX, z: TZ, top: TOP };

  /* ---- Столешница и каркас ---- */
  const top = rbox(4.4, 0.12, 2.2, 0.08, M.woodTable, 3); top.position.set(TX, TOP - 0.06, TZ); table.add(top);
  const topEdge = rbox(4.38, 0.045, 2.18, 0.03, M.woodHoney, 2); topEdge.position.set(TX, TOP - 0.112, TZ); table.add(topEdge);
  // точёные ножки
  const legProfile = [
    new THREE.Vector2(0.0, 0.0), new THREE.Vector2(0.075, 0.0), new THREE.Vector2(0.088, 0.045), new THREE.Vector2(0.092, 0.09),
    new THREE.Vector2(0.067, 0.16), new THREE.Vector2(0.056, 0.25), new THREE.Vector2(0.076, 0.36), new THREE.Vector2(0.088, 0.47),
    new THREE.Vector2(0.072, 0.62), new THREE.Vector2(0.058, 0.8), new THREE.Vector2(0.072, 0.96), new THREE.Vector2(0.09, 1.06),
    new THREE.Vector2(0.102, 1.12), new THREE.Vector2(0.102, 1.2), new THREE.Vector2(0.085, 1.24), new THREE.Vector2(0.078, 1.3),
  ];
  const legGeo = new THREE.LatheGeometry(legProfile, 20);
  const legMat = M.surf('woodTable', 1.2, 2.0, { tint: 0xc9a276, roughness: 0.72, bumpScale: 0.024 });
  ctx.turnedLegGeo = legGeo;
  const legX = [-0.55, 3.25], legZ = [-0.33, 1.43];
  for (const lx of legX) for (const lz of legZ) {
    const leg = new THREE.Mesh(legGeo, legMat); leg.position.set(lx, 0, lz); leg.castShadow = true; leg.receiveShadow = true; table.add(leg);
    const collar = rbox(0.19, 0.075, 0.19, 0.028, M.woodDark, 2); collar.position.set(lx, 0.055, lz); table.add(collar);
    const corner = rbox(0.25, 0.1, 0.25, 0.03, legMat, 2); corner.position.set(lx, 1.27, lz); table.add(corner);
  }
  const apronY = 1.29;
  const apronFB = rbox(3.8, 0.17, 0.07, 0.02, legMat, 2);
  for (const az of legZ) { const a = apronFB.clone(); a.position.set(TX, apronY, az); table.add(a); }
  const apronSide = rbox(0.07, 0.17, 1.76, 0.02, legMat, 2);
  for (const ax of legX) { const a = apronSide.clone(); a.position.set(ax, apronY, TZ); table.add(a); }
  // передний ящик с латунной ручкой
  const drawerFront = rbox(1.02, 0.13, 0.045, 0.022, M.woodHoney, 2); drawerFront.position.set(TX + 0.1, apronY - 0.005, 1.47); table.add(drawerFront);
  const drawerPull = rbox(0.3, 0.035, 0.04, 0.016, M.brass, 2); drawerPull.position.set(TX + 0.1, apronY - 0.005, 1.51); table.add(drawerPull);
  for (const s of [-1, 1]) { const rose = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.035, 0.022, 12), M.brass); rose.rotation.x = Math.PI / 2; rose.position.set(TX + 0.1 + s * 0.12, apronY - 0.005, 1.492); table.add(rose); }

  // нижняя решётчатая полка
  const shelfY = 0.48;
  for (let i = 0; i < 4; i++) {
    const plank = rbox(3.74, 0.055, 0.37, 0.022, M.woodHoney, 2); plank.position.set(TX, shelfY, -0.03 + i * 0.41); table.add(plank);
  }
  for (const lx of legX) {
    const cleat = rbox(0.065, 0.1, 1.74, 0.02, M.woodDark, 2); cleat.position.set(lx, shelfY - 0.075, TZ); table.add(cleat);
  }

  /* ---- Доска, тесто и скалка ---- */
  const board = addProp(table, KitchenProps.createBoard, {}, 0.7, TOP, 0.66, 0.05, 1);
  const boardTop = TOP + 0.05;
  addProp(table, KitchenProps.createFlourPile, { size: 0.22 }, 0.38, boardTop, 0.61, 0.35, 0.82);
  const doughBall = addProp(table, KitchenProps.createDoughBall, { flattened: 0 }, 0.82, boardTop, 0.68, 0.2, 1);
  addProp(table, KitchenProps.createDoughBall, { flattened: 0 }, 1.08, boardTop, 0.52, -0.4, 0.64);
  const pin = addProp(table, KitchenProps.createRollingPin, {}, 0.82, boardTop, 0.42, 0.025, 1);
  if (pin) { pin.rotation.y = 0.03; }
  ctx.dough = {
    pin, ball: doughBall, pinBaseY: boardTop, pinStartZ: 0.42, pinCenterZ: 0.68, pinAmp: 0.2,
    rollT: 0, flat: 0, phase: 0, flourAnchor: new THREE.Vector3(0.62, boardTop + 0.14, 0.67),
  };

  /* ---- Противень с маленькими заготовками теста ---- */
  const prep = group(0.42, TOP, 1.18); table.add(prep);
  const prepTray = rbox(0.7, 0.028, 0.43, 0.02, M.woodHoney, 2); prepTray.position.y = 0.014; prep.add(prepTray);
  const prepPaper = rbox(0.61, 0.01, 0.34, 0.006, M.paper, 1); prepPaper.position.y = 0.034; prep.add(prepPaper);
  const prepPos = [[-0.21, -0.085], [0, -0.085], [0.21, -0.085], [-0.105, 0.09], [0.105, 0.09]];
  prepPos.forEach((p, i) => addProp(prep, KitchenProps.createDoughBall, { flattened: 0.2 }, p[0], 0.038, p[1], i * 0.7, 0.42));
  if (T.flourDust) {
    const prepFlour = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.24), new THREE.MeshBasicMaterial({ map: T.flourDust, color: 0xfff3df, transparent: true, opacity: 0.35, depthWrite: false, toneMapped: true }));
    prepFlour.rotation.x = -Math.PI / 2; prepFlour.position.set(0, 0.041, 0); prep.add(prepFlour);
  }

  /* ---- Посуда и ингредиенты на столе ---- */
  addProp(table, KitchenProps.createMixingBowl, { color: 'cream', withDough: true }, 2.22, TOP, 0.3, 0.2, 0.98);
  addProp(table, KitchenProps.createEggBowl, {}, 2.88, TOP, 1.08, -0.12, 0.95);
  addProp(table, KitchenProps.createMilkBottle, {}, 3.22, TOP, 0.57, -0.3, 1);
  addProp(table, KitchenProps.createButterDish, {}, 2.73, TOP, 1.29, 0.24, 1);
  addProp(table, KitchenProps.createHoneyPot, {}, 2.58, TOP, 0.75, -0.12, 0.94);
  addProp(table, KitchenProps.createUtensilCrock, {}, 0.02, TOP, 0.2, 0.22, 1);
  addProp(table, KitchenProps.createFlourScoop, {}, 2.58, TOP, 0.47, -0.5, 0.9);
  // маленькая мисочка с солью
  const saltBowl = new THREE.Mesh(new THREE.LatheGeometry([new THREE.Vector2(0, 0), new THREE.Vector2(0.09, 0), new THREE.Vector2(0.125, 0.04), new THREE.Vector2(0.132, 0.065), new THREE.Vector2(0.122, 0.07)], 22), M.ceramicSage);
  saltBowl.position.set(2.02, TOP, 1.13); saltBowl.castShadow = true; saltBowl.receiveShadow = true; table.add(saltBowl);
  const salt = ball(0.078, M.white, 16, 8); salt.scale.y = 0.35; salt.position.set(2.02, TOP + 0.06, 1.13); salt.castShadow = false; table.add(salt);

  /* ---- Тканевое полотенце, рецепт и колокольчик ---- */
  const towel1 = rbox(0.5, 0.03, 0.33, 0.025, M.ginghamSoft, 2); towel1.position.set(1.69, TOP + 0.018, 1.38); towel1.rotation.y = 0.08; table.add(towel1);
  const towel2 = rbox(0.46, 0.022, 0.3, 0.022, M.linen, 2); towel2.position.set(1.69, TOP + 0.045, 1.375); towel2.rotation.y = 0.11; table.add(towel2);
  const towelBand = rbox(0.465, 0.018, 0.05, 0.008, M.gingham, 1); towelBand.position.set(1.69, TOP + 0.058, 1.4); towelBand.rotation.y = 0.11; table.add(towelBand);

  const recipeTex = makeCanvasTexture(512, 360, (g, w, h) => {
    g.fillStyle = '#f8eed9'; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(96,62,36,.35)'; g.lineWidth = 4; g.strokeRect(12, 12, w - 24, h - 24);
    g.fillStyle = '#9b5c32'; g.font = '600 19px Candara, Segoe UI, sans-serif'; g.textAlign = 'center'; g.fillText('ЗАПИСКА ПЕКАРЯ', w / 2, 52);
    g.fillStyle = '#3c281a'; g.font = 'italic 700 38px Georgia, serif'; g.fillText('Багет «Тёплый угол»', w / 2, 102);
    g.strokeStyle = 'rgba(100,65,36,.35)'; g.beginPath(); g.moveTo(70, 120); g.lineTo(w - 70, 120); g.stroke();
    g.fillStyle = '#4e3927'; g.font = '27px Georgia, serif'; g.textAlign = 'left';
    const rows = ['мука — 500 г', 'вода — 330 мл', 'соль — 9 г  ·  дрожжи — 4 г', '12 часов в холоде, 230 °C'];
    rows.forEach((s, i) => { g.fillStyle = '#b06132'; g.fillText('•', 58, 166 + i * 42); g.fillStyle = '#4e3927'; g.fillText(s, 80, 166 + i * 42); });
    g.fillStyle = 'rgba(160,96,52,.8)'; g.font = 'italic 24px Georgia, serif'; g.textAlign = 'right'; g.fillText('— с любовью, Булочка', w - 54, h - 32);
  });
  const recipeCard = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.295), new THREE.MeshStandardMaterial({ map: recipeTex, roughness: 0.94, metalness: 0, side: THREE.DoubleSide }));
  recipeCard.rotation.x = -Math.PI / 2; recipeCard.rotation.z = 0.16; recipeCard.position.set(1.37, TOP + 0.006, 1.43); recipeCard.receiveShadow = true; table.add(recipeCard);

  const bell = addProp(table, KitchenProps.createBell, {}, 2.28, TOP + 0.002, 1.39, 0.15, 1);
  if (bell) { ctx.bell = bell; ctx.bellButton = bell.userData.button || null; }

  /* ---- Мучные следы на столе ---- */
  if (T.flourDust) {
    const dustMat = new THREE.MeshBasicMaterial({ map: T.flourDust, transparent: true, opacity: 0.5, depthWrite: false, toneMapped: true, color: 0xfff6e7 });
    const spots = [
      [0.42, 0.98, 0.75, 0.42, 0.5],
      [0.98, 0.51, 0.6, 0.4, -0.4],
      [1.36, 0.94, 0.48, 0.3, 0.9],
      [2.47, 1.14, 0.5, 0.38, 0.2],
    ];
    for (const s of spots) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(s[2], s[3]), dustMat);
      m.rotation.x = -Math.PI / 2; m.rotation.z = s[4]; m.position.set(s[0], TOP + 0.0035, s[1]); m.renderOrder = 2; table.add(m);
    }
  }

  /* ---- Что спрятано на нижней полке ---- */
  addProp(table, KitchenProps.createMixingBowl, { color: 'sage', withDough: false }, 0.24, shelfY + 0.027, 0.95, 0.3, 0.95);
  addProp(table, BreadProps.createBunBasket, { seed: 12 }, 1.42, shelfY + 0.027, 0.72, -0.12, 0.92);
  for (let i = 0; i < 3; i++) {
    const tray = rbox(0.82, 0.022, 0.58, 0.012, i === 2 ? M.steel : M.steelDark, 1);
    tray.position.set(2.55 + i * 0.025, shelfY + 0.04 + i * 0.026, 0.62 - i * 0.03); tray.rotation.y = 0.08 + i * 0.1; table.add(tray);
    const rim = rbox(0.84, 0.035, 0.025, 0.01, M.steel, 1); rim.position.set(0, 0.02, 0.29); tray.add(rim);
    const rim2 = rim.clone(); rim2.position.z = -0.29; tray.add(rim2);
  }
  const parchment = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 0.45), new THREE.MeshStandardMaterial({ color: 0xeadcc0, roughness: 0.96, side: THREE.DoubleSide }));
  parchment.rotation.x = -Math.PI / 2; parchment.rotation.z = 0.34; parchment.position.set(2.61, shelfY + 0.123, 0.57); table.add(parchment);

  /* ---- Регистрация и якорь ---- */
  ctx.anchors.dough = new THREE.Vector3(0.86, 2.16, 0.48);
  registerInteractive(ctx, 'dough', table);
  if (bell) registerInteractive(ctx, 'bell', bell);
}

/* ============================================================
/*  Декор, кошка, радиола, часы, ковёр, лампы и мелочи          */
/* ============================================================ */
function buildDecor(ctx) {
  const { root, materials: M, textures: T, particles: P } = ctx;
  const decor = group(); root.add(decor); ctx.decor = decor;
  const CX = -3.28;
  const strut = (a, b, r, mat) => {
    const d = b.clone().sub(a); const len = d.length();
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 8), mat);
    m.position.copy(a).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); m.castShadow = true; decor.add(m); return m;
  };

  /* ---- Кошка Булочка, растения и свеча на подоконнике ---- */
  const cat = addProp(decor, KitchenProps.createCat, {}, -5.45, 1.48, -1.56, Math.PI / 2 + 0.12, 0.93);
  if (cat) {
    ctx.cat = cat;
    registerInteractive(ctx, 'cat', cat);
    const ud = cat.userData;
    ctx.catData = {
      group: cat, body: ud.body || null, head: ud.head || null, tail: ud.tail || null, earL: ud.earL || null, earR: ud.earR || null,
      eyes: ud.eyes || [],
      base: {
        bodyY: ud.body ? ud.body.position.y : 0, bodyScaleY: ud.body ? ud.body.scale.y : 1, bodyRotZ: ud.body ? ud.body.rotation.z : 0,
        headRotZ: ud.head ? ud.head.rotation.z : 0, headRotX: ud.head ? ud.head.rotation.x : 0, headRotY: ud.head ? ud.head.rotation.y : 0,
        tailRotY: ud.tail ? ud.tail.rotation.y : 0, tailRotZ: ud.tail ? ud.tail.rotation.z : 0, tailRotX: ud.tail ? ud.tail.rotation.x : 0,
        earLZ: ud.earL ? ud.earL.rotation.z : 0, earRZ: ud.earR ? ud.earR.rotation.z : 0, earLX: ud.earL ? ud.earL.rotation.x : 0, earRX: ud.earR ? ud.earR.rotation.x : 0,
        headY: ud.head ? ud.head.position.y : 0,
      },
    };
  }
  addProp(decor, KitchenProps.createPlantPot, { kind: 'basil' }, -5.5, 1.48, -0.61, 0.65, 0.78);
  addProp(decor, KitchenProps.createCandle, {}, -5.55, 1.48, -2.06, 0.15, 0.82);

  // невидимая зона клика по окну и шторам (верхняя часть проёма)
  const winProxyMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, colorWrite: false });
  const winProxy = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.68, 1.9), winProxyMat);
  winProxy.position.set(-5.58, 2.98, -1.2); decor.add(winProxy);
  registerInteractive(ctx, 'window', winProxy);

  /* ---- Грифельная доска и полочка под ней ---- */
  const boardBack = rbox(0.06, 1.56, 1.29, 0.025, M.woodDark, 2); boardBack.position.set(-5.71, 3.08, 1.05); decor.add(boardBack);
  const chalkMat = M.singleMat('chalkboard', { basic: false, roughness: 0.94 });
  if (chalkMat.map) { chalkMat.emissive = new THREE.Color(0xffffff); chalkMat.emissiveMap = chalkMat.map; chalkMat.emissiveIntensity = 0.12; }
  const chalk = new THREE.Mesh(new THREE.PlaneGeometry(1.18, 1.475), chalkMat);
  chalk.rotation.y = Math.PI / 2; chalk.position.set(-5.674, 3.08, 1.05); decor.add(chalk);
  for (const zz of [0.41, 1.69]) {
    const slat = rbox(0.085, 1.6, 0.075, 0.022, M.woodHoney, 2); slat.position.set(-5.655, 3.08, zz); decor.add(slat);
  }
  for (const yy of [2.3, 3.86]) {
    const slat = rbox(0.085, 0.075, 1.27, 0.022, M.woodHoney, 2); slat.position.set(-5.655, yy, 1.05); decor.add(slat);
  }
  const nail = ball(0.035, M.brassDark, 12, 8); nail.position.set(-5.66, 3.95, 1.05); decor.add(nail);
  strut(new THREE.Vector3(-5.68, 3.88, 0.5), new THREE.Vector3(-5.68, 3.95, 1.05), 0.007, M.brassDark);
  strut(new THREE.Vector3(-5.68, 3.88, 1.6), new THREE.Vector3(-5.68, 3.95, 1.05), 0.007, M.brassDark);

  const lowShelf = rbox(0.33, 0.06, 1.58, 0.026, M.woodDark, 2); lowShelf.position.set(-5.565, 1.77, 1.05); decor.add(lowShelf);
  const lowShelfLip = rbox(0.055, 0.055, 1.6, 0.018, M.woodHoney, 2); lowShelfLip.position.set(-5.405, 1.775, 1.05); decor.add(lowShelfLip);
  for (const zz of [0.42, 1.68]) {
    const br = rbox(0.22, 0.11, 0.07, 0.026, M.woodDark, 2); br.position.set(-5.64, 1.68, zz); decor.add(br);
    const br2 = rbox(0.14, 0.1, 0.06, 0.024, M.woodDark, 2); br2.position.set(-5.675, 1.595, zz); decor.add(br2);
  }
  addProp(decor, KitchenProps.createJar, { label: 'cookies', height: 0.31 }, -5.58, 1.8, 0.54, Math.PI / 2, 0.95);
  addProp(decor, KitchenProps.createCandle, {}, -5.57, 1.8, 0.9, 0.2, 0.82);

  const radio = addProp(decor, KitchenProps.createRadio, {}, -5.56, 1.8, 1.43, Math.PI / 2 + 0.08, 0.95);
  if (radio) {
    ctx.radioGroup = radio;
    const dial = radio.userData && radio.userData.dialLight ? radio.userData.dialLight : null;
    if (dial && dial.material) { dial.material = dial.material.clone(); dial.material.emissiveIntensity = 0.06; }
    const knobs = (radio.userData && radio.userData.knobs) || [];
    ctx.radio = { group: radio, dial, knobs, knobBase: knobs.map((k) => k.rotation.z), glow: 0 };
    registerInteractive(ctx, 'radio', radio);
  }
  ctx.anchors.radio = new THREE.Vector3(-5.25, 2.08, 1.43);

  /* ---- Рейка с крючками: фартук, травы, рукавица ---- */
  const pegBoard = rbox(0.07, 0.16, 1.82, 0.03, M.woodDark, 2); pegBoard.position.set(-5.695, 3.44, 2.9); decor.add(pegBoard);
  for (const pz of [2.12, 2.52, 2.9, 3.28, 3.68]) {
    const peg = new THREE.Mesh(new THREE.CylinderGeometry(0.027, 0.032, 0.15, 12), M.woodHoney); peg.rotation.z = Math.PI / 2; peg.position.set(-5.61, 3.46, pz); peg.castShadow = true; decor.add(peg);
    const cap = ball(0.039, M.woodHoney, 12, 8); cap.position.set(-5.532, 3.46, pz); decor.add(cap);
  }
  addProp(decor, KitchenProps.createApron, {}, -5.575, 3.46, 2.46, Math.PI / 2, 0.95);
  addProp(decor, KitchenProps.createHerbBundle, { kind: 'lavender' }, -5.58, 3.46, 3.16, Math.PI / 2, 0.95);
  addProp(decor, KitchenProps.createOvenMitt, {}, -5.58, 3.46, 3.67, Math.PI / 2, 0.95);

  /* ---- Медные сковороды под полочкой ---- */
  const panScale = 0.94, pinY = 1.62, pinR = 0.009;
  // Внутренний верх кольца ручки (центр 0.43, просвет радиусом 0.0165) лежит на штифте.
  const panY = pinY + pinR - (0.43 + 0.0165) * panScale;
  for (const pz of [0.59, 1.05, 1.51]) {
    // После поворота дно выступает на 0.07 к стене; край вагонки — x = -5.62.
    addProp(decor, KitchenProps.createCopperPan, {}, -5.49, panY, pz, Math.PI / 2, panScale);
    const bend = new THREE.Vector3(-5.54, pinY, pz);
    const tip = new THREE.Vector3(-5.455, pinY, pz);
    strut(new THREE.Vector3(bend.x, 1.74, pz), bend, pinR, M.brass);
    strut(bend, tip, pinR, M.brass);
    const stop = ball(0.018, M.brass, 10, 8); stop.position.copy(tip); decor.add(stop);
  }

  /* ---- Часы на дымоходе: 19:42, а ночью — 22:10 ---- */
  const clock = addProp(decor, KitchenProps.createWallClock, {}, CX, 4.68, -4.14, 0, 1);
  if (clock) {
    const hour = clock.userData.hour, minute = clock.userData.minute;
    ctx.clock = { group: clock, hour, minute };
    if (hour) hour.rotation.z = -((19 + 42 / 60) / 12) * TAU;
    if (minute) minute.rotation.z = -(42 / 60) * TAU;
    const peg = ball(0.032, M.brassDark, 10, 8); peg.position.set(CX, 5.02, -4.115); decor.add(peg);
  }

  /* ---- Вывеска над стеллажом ---- */
  const signBoard = rbox(3.34, 0.79, 0.09, 0.035, M.woodDark, 2); signBoard.position.set(2.52, 4.94, -4.945); decor.add(signBoard);
  const signMat = M.singleMat('sign', { basic: true, transparent: true, toneMapped: false, depthWrite: false });
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(3.12, 0.668), signMat);
  sign.position.set(2.52, 4.94, -4.892); sign.renderOrder = 2; decor.add(sign);
  for (const sx of [-1.5, 1.5]) for (const sy of [-0.32, 0.32]) {
    const stud = ball(0.026, M.brass, 10, 8); stud.position.set(2.52 + sx, 4.94 + sy, -4.88); decor.add(stud);
  }

  /* ---- Коврик перед печью и бахрома ---- */
  const rugMap = T.rug || null;
  const rugMat = new THREE.MeshStandardMaterial({ map: rugMap, color: rugMap ? 0xffffff : 0x995b3e, roughness: 1, metalness: 0 });
  const rug = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 1.5), rugMat);
  rug.rotation.x = -Math.PI / 2; rug.position.set(-2.86, 0.012, -1.36); rug.receiveShadow = true; decor.add(rug);
  const fringeMat = M.creamThread || (M.creamThread = new THREE.MeshStandardMaterial({ color: 0xe7d4b0, roughness: 1 }));
  for (const ex of [-4.4, -1.32]) for (let i = 0; i < 13; i++) {
    const f = rbox(0.11, 0.012, 0.04, 0.01, fringeMat, 1); f.position.set(ex + (ex < -3 ? -0.04 : 0.04), 0.012, -2.05 + i * 0.115); f.rotation.y = (rnd() - 0.5) * 0.35; f.castShadow = false; decor.add(f);
  }

  // мучные следы на полу вокруг стола
  if (T.flourDust) {
    const fdMat = new THREE.MeshBasicMaterial({ map: T.flourDust, transparent: true, opacity: 0.3, depthWrite: false, toneMapped: true, color: 0xfff3df });
    const marks = [[0.52, 1.98, 0.24, 0.4, 0.35], [0.95, 2.38, 0.28, 0.44, -0.3], [1.78, 2.14, 0.26, 0.38, 0.7], [2.55, 1.92, 0.2, 0.3, -0.6], [3.44, 2.55, 0.26, 0.36, 0.15]];
    for (const m of marks) {
      const p = new THREE.Mesh(new THREE.PlaneGeometry(m[2], m[3]), fdMat); p.rotation.x = -Math.PI / 2; p.rotation.z = m[4]; p.position.set(m[0], 0.008, m[1]); p.renderOrder = 2; decor.add(p);
    }
  }

  /* ---- Мешки с мукой, ящик с багетами и лавка справа ---- */
  addProp(decor, KitchenProps.createFlourSack, { label: 'flour' }, -4.95, 0, 1.95, 0.18, 1.02);
  addProp(decor, KitchenProps.createFlourSack, { label: 'rye' }, -4.9, 0, 2.72, -0.28, 0.98);
  addProp(decor, KitchenProps.createFlourSack, { label: 'flour' }, 4.98, 0, 0.68, 0.32, 1.03);

  function makeCrate(x, z, w, h, d, ry) {
    const c = group(x, 0, z); c.rotation.y = ry; decor.add(c);
    const slatMat = M.woodHoney, darkMat = M.woodDark;
    const bottom = rbox(w, 0.055, d, 0.018, darkMat, 2); bottom.position.y = 0.12; c.add(bottom);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const post = rbox(0.075, h, 0.075, 0.02, darkMat, 2); post.position.set(sx * (w / 2 - 0.05), h / 2 + 0.035, sz * (d / 2 - 0.05)); c.add(post);
    }
    for (const yy of [0.14, 0.28, 0.42]) {
      const front = rbox(w - 0.02, 0.085, 0.035, 0.018, slatMat, 2); front.position.set(0, yy, d / 2 - 0.015); c.add(front);
      const back = front.clone(); back.position.z = -d / 2 + 0.015; c.add(back);
      const left = rbox(0.035, 0.085, d - 0.02, 0.018, slatMat, 2); left.position.set(-w / 2 + 0.015, yy, 0); c.add(left);
      const right = left.clone(); right.position.x = w / 2 - 0.015; c.add(right);
    }
    return c;
  }
  const crate = makeCrate(-4.68, 3.38, 0.95, 0.46, 0.66, 0.12);
  crate.position.y = 0.02;
  const crateCloth = rbox(0.86, 0.025, 0.58, 0.018, M.linen, 2); crateCloth.position.set(0, 0.49, 0); crateCloth.rotation.y = 0.04; crate.add(crateCloth);
  addProp(crate, BreadProps.createBreadBundle, { seed: 4 }, 0.0, 0.51, 0.02, 0.14, 0.96);
  addProp(decor, BreadProps.createBaguetteBasket, { seed: 11 }, -3.82, 0, 3.34, 0.36, 0.94);

  // деревянная лавка справа
  const bench = group(4.46, 0, 1.68); bench.rotation.y = -0.16; decor.add(bench);
  const benchTop = rbox(0.86, 0.085, 0.62, 0.035, M.woodHoney, 2); benchTop.position.y = 0.6; bench.add(benchTop);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const leg = rbox(0.095, 0.57, 0.095, 0.025, M.woodDark, 2); leg.position.set(sx * 0.33, 0.285, sz * 0.22); bench.add(leg);
  }
  const stretcher = rbox(0.7, 0.06, 0.07, 0.02, M.woodDark, 2); stretcher.position.set(0, 0.2, 0.22); bench.add(stretcher);
  const benchCloth = rbox(0.84, 0.026, 0.56, 0.02, M.ginghamSoft, 2); benchCloth.position.set(0, 0.635, 0); bench.add(benchCloth);
  addProp(bench, BreadProps.createBaguetteBasket, { seed: 8 }, 0.0, 0.655, 0.01, -0.1, 0.94);

  /* ---- Подвесные светильники ---- */
  ctx.lamps = [];
  function makePendant(x, y, z, drop, scale, cordTop = 5.92) {
    const g = group(x, y, z); decor.add(g);
    const shadePts = [
      new THREE.Vector2(0.035, 0.0), new THREE.Vector2(0.075, 0.005), new THREE.Vector2(0.068, -0.025),
      new THREE.Vector2(0.115, -0.055), new THREE.Vector2(0.185, -0.115), new THREE.Vector2(0.265, -0.205),
      new THREE.Vector2(0.315, -0.27), new THREE.Vector2(0.326, -0.29), new THREE.Vector2(0.3, -0.29),
    ];
    const shadeMat = M.sageEnamel.clone(); shadeMat.side = THREE.DoubleSide;
    const shade = new THREE.Mesh(new THREE.LatheGeometry(shadePts.map((p) => new THREE.Vector2(p.x * scale, p.y * scale)), 36), shadeMat);
    shade.castShadow = true; shade.receiveShadow = true; g.add(shade);
    registerInteractive(ctx, 'light', shade);
    const rim = torus(0.314 * scale, 0.02 * scale, M.brass, 10, 34); rim.rotation.x = Math.PI / 2; rim.position.y = -0.289 * scale; g.add(rim);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.055 * scale, 0.07 * scale, 0.075 * scale, 18), M.brassDark); cap.position.y = 0.025 * scale; cap.castShadow = true; g.add(cap);
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, cordTop - y, 8), M.ironSoft); cord.position.y = (cordTop - y) / 2; cord.castShadow = false; g.add(cord);
    const bulbMat = new THREE.MeshStandardMaterial({ color: 0xddd4c6, emissive: 0xfff0c8, toneMapped: false });
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.078 * scale, 20, 14), bulbMat); bulb.position.y = -0.18 * scale; g.add(bulb);
    const glowMat = new THREE.SpriteMaterial({ map: P.glow, color: 0xffd090, transparent: true, opacity: 0.36, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
    const glow = new THREE.Sprite(glowMat); glow.position.set(0, -0.19 * scale, 0.03); glow.scale.set(1.5 * scale, 1.5 * scale, 1); glow.renderOrder = 9; g.add(glow);
    ctx.lamps.push({ group: g, bulb, bulbMat, glowMat, position: new THREE.Vector3(x, y - 0.2 * scale, z), scale });
    return g;
  }
  makePendant(1.2, 4.2, 0.62, 0.36, 1.0);
  makePendant(4.85, 4.32, -2.72, 0.28, 0.78);

  /* ---- Гирлянда тёплых огоньков над стеллажом ---- */
  const fairyGroup = group(); decor.add(fairyGroup);
  const bulbGeo = new THREE.SphereGeometry(0.028, 10, 8);
  const fairyGlowMat = new THREE.SpriteMaterial({ map: P.glow, color: 0xffbf78, transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  ctx.fairy = { mat: M.fairy, glowMat: fairyGlowMat, bulbs: [] };
  for (const span of [[0.05, 1.72], [1.72, 3.36], [3.36, 5.0]]) {
    const pts = [];
    for (let i = 0; i <= 14; i++) {
      const u = i / 14; const x = lerp(span[0], span[1], u);
      const y = 4.39 - Math.sin(u * Math.PI) * 0.22;
      pts.push(new THREE.Vector3(x, y, -4.28 - Math.sin(u * Math.PI) * 0.04));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    const wire = new THREE.Mesh(new THREE.TubeGeometry(curve, 40, 0.007, 4, false), M.ironSoft); wire.castShadow = false; fairyGroup.add(wire);
    for (let i = 1; i < 10; i++) {
      const pos = curve.getPoint(i / 10);
      const b = new THREE.Mesh(bulbGeo, M.fairy); b.position.copy(pos); b.position.y -= 0.04; fairyGroup.add(b); ctx.fairy.bulbs.push(b);
      if (i % 2 === 0) {
        const gl = new THREE.Sprite(fairyGlowMat); gl.position.copy(pos); gl.position.y -= 0.04; gl.scale.set(0.3, 0.3, 1); gl.renderOrder = 8; fairyGroup.add(gl);
      }
    }
  }

  /* ---- Мелкие следы и детали у печи ---- */
  addProp(decor, KitchenProps.createHerbBundle, { kind: 'sage' }, -4.38, 2.39, -3.035, 0.05, 0.85);
  const potHook = ball(0.028, M.brassDark, 10, 8); potHook.position.set(-4.38, 2.39, -3.11); decor.add(potHook);
}


function updateFx(ctx, dt, t) {
  const fx = ctx.fx; if (!fx) return;
  const pools = [fx.puffs, fx.sparks, fx.hearts, fx.notes];
  for (const pool of pools) for (const p of pool) {
    if (p.life <= 0) continue;
    p.life -= dt; p.age += dt;
    const sp = p.sprite;
    if (p.life <= 0) { sp.visible = false; continue; }
    const u = clamp(p.age / p.maxLife, 0, 1);
    if (p.kind === 'spark') {
      p.vel.y -= 1.35 * dt; p.vel.x *= 1 - 0.5 * dt;
      sp.position.x += (p.vel.x + Math.sin(t * 9 + p.phase) * 0.1) * dt; sp.position.y += p.vel.y * dt; sp.position.z += p.vel.z * dt;
      sp.material.opacity = (1 - u) * p.opacity; sp.scale.setScalar(p.size0 * (0.6 + 0.7 * (1 - u)));
    } else if (p.kind === 'heart') {
      sp.position.x += (p.vel.x + Math.sin(t * 2.7 + p.phase) * p.sway) * dt; sp.position.y += p.vel.y * dt;
      sp.position.z += p.vel.z * dt; sp.material.opacity = Math.sin(Math.min(1, u * 4) * Math.PI / 2) * (1 - smoothstep(0.62, 1, u)) * p.opacity;
      sp.scale.setScalar(p.size0 * (0.8 + 0.35 * u));
    } else if (p.kind === 'note') {
      sp.position.x += (p.vel.x + Math.sin(t * 2.2 + p.phase) * p.sway) * dt; sp.position.y += p.vel.y * dt; sp.position.z += p.vel.z * dt;
      sp.material.opacity = Math.sin(Math.min(1, u * 5) * Math.PI / 2) * (1 - smoothstep(0.68, 1, u)) * p.opacity;
      sp.material.rotation = Math.sin(t * 2 + p.phase) * 0.2;
    } else {
      sp.position.x += (p.vel.x + Math.sin(t * 1.7 + p.phase) * p.sway) * dt; sp.position.y += p.vel.y * (1 - 0.55 * u) * dt; sp.position.z += (p.vel.z + Math.cos(t * 1.5 + p.phase) * p.sway * 0.6) * dt;
      const inA = smoothstep(0, 0.16, u), outA = 1 - smoothstep(0.48, 1, u);
      sp.material.opacity = inA * outA * p.opacity;
      sp.scale.setScalar(p.size0 * (1 + p.grow * u));
      sp.material.rotation += dt * 0.14 * (p.phase % 2 ? 1 : -1);
    }
  }
  // пар из чайника и от свежей выпечки
  for (const em of ctx.steamEmitters) {
    em.acc += dt;
    if (em.acc >= em.interval) { em.acc = 0; spawnPuff(ctx, em.pos, { kind: 'steam', size: rr(em.size[0], em.size[1]), opacity: em.opacity }); }
  }
}


function updateWorld(ctx, dt, t) {
  const st = ctx.state;
  const { materials: M } = ctx;
  const nightTarget = st.time === 'night' ? 1 : 0;
  st.night = damp(st.night, nightTarget, 2.2, dt);
  const night = st.night;
  st.ceilingLevel = ctx.reducedMotion ? Number(st.ceilingOn)
    : clamp(st.ceilingLevel + (st.ceilingOn ? 4 : -4) * dt, 0, 1);
  st.curtain = damp(st.curtain, st.curtainTarget, 3.2, dt);
  const ck = st.curtain;

  /* ---- шторы ---- */
  for (const p of ctx.curtain.panels) {
    const u = p.userData;
    p.position.z = lerp(u.openZ, u.closedZ, ck);
    p.position.x = -5.365 + Math.sin(t * 1.1 + u.side * 1.5) * 0.007;
    p.scale.z = lerp(1, 1.74, ck);
  }
  for (const tie of ctx.curtain.tiebacks) {
    const u = tie.userData;
    tie.visible = ck < 0.52;
    tie.position.z = lerp(u.openZ, u.closedZ, ck);
  }

  /* ---- печь: дверца, жар, огонь ---- */
  st.stokePulse = damp(st.stokePulse, 0, 1.25, dt);
  st.doorAngle = damp(st.doorAngle, st.doorTarget, 3.6, dt);
  if (ctx.oven && ctx.oven.door) ctx.oven.door.rotation.y = st.doorAngle;
  const openK = clamp(-st.doorAngle / 1.92, 0, 1);
  st.temp = damp(st.temp, st.tempTarget, 2.2, dt);
  if (ctx.oven && ctx.oven.needlePivot) {
    const frac = clamp((st.temp - 20) / 280, 0, 1);
    ctx.oven.needlePivot.rotation.z = -(0.75 * Math.PI + 1.5 * Math.PI * frac) - Math.PI / 2;
  }
  const flick = 0.85 + 0.10 * Math.sin(t * 8.7) + 0.07 * Math.sin(t * 17.3 + 1.1) + 0.045 * Math.sin(t * 27.9 + 0.4);
  const pulse = st.stokePulse;
  const firePower = flick + pulse * 0.5;
  if (ctx.oven) {
    const warm = ctx.oven.flames;
    const flameAmp = ctx.reducedMotion ? 0.35 : 1;
    for (const f of warm) {
      const d = f.d, ph = d.ph;
      f.sprite.scale.x = d.sx * (0.86 + flameAmp * (0.15 * Math.sin(t * 7.7 + ph) + 0.07 * Math.sin(t * 15.2 + ph * 2.2)) + 0.22 * pulse);
      f.sprite.scale.y = d.sy * (0.86 + flameAmp * (0.2 * Math.sin(t * 6.1 + ph * 1.4) + 0.08 * Math.sin(t * 12.9 + ph)) + 0.32 * pulse);
      f.sprite.position.x = -3.28 + d.x + flameAmp * 0.028 * Math.sin(t * 4.3 + ph);
      f.sprite.position.y = 0.56 + d.y + flameAmp * 0.022 * Math.sin(t * 5.7 + ph * 1.7) + 0.055 * pulse;
    }
    if (ctx.oven.glowSprite) {
      const gs = 1 + 0.07 * Math.sin(t * 7.1) + 0.2 * pulse;
      ctx.oven.glowSprite.scale.set(2.4 * gs, 2.15 * gs, 1);
      ctx.oven.glowSpriteMat.opacity = (0.075 + 0.03 * Math.sin(t * 8.4) * flameAmp + 0.1 * pulse) * (0.72 + 0.28 * openK);
    }
    if (ctx.oven.innerGlowMat) ctx.oven.innerGlowMat.opacity = 0.34 + 0.08 * Math.sin(t * 9.2) * flameAmp + 0.1 * pulse;
    if (ctx.oven.hearthGlowMat) ctx.oven.hearthGlowMat.opacity = 0.15 + 0.04 * Math.sin(t * 8.1) * flameAmp + 0.1 * pulse;
    if (ctx.oven.emberMat) ctx.oven.emberMat.emissiveIntensity = 1.05 + 0.3 * Math.sin(t * 5.2) * flameAmp + 0.7 * pulse;
    const embers = ctx.oven.embers;
    for (let i = 0; i < embers.length; i++) embers[i].scale.setScalar(0.86 + 0.16 * Math.sin(t * 3.1 + i * 1.7) * flameAmp);
  }
  applyLighting(ctx, night, ck, firePower, openK, t);

  /* ---- тесто и скалка ---- */
  const d = ctx.dough;
  if (d) {
    d.rollT = damp(d.rollT, st.rolling ? 1 : 0, 3.0, dt);
    d.flat = damp(d.flat, st.flatTarget, 2.0, dt);
    if (st.rolling) d.phase += dt * 5.2;
    const targetZ = d.pinCenterZ + Math.cos(d.phase) * d.pinAmp;
    const z = lerp(d.pinStartZ, targetZ, d.rollT);
    const over = Math.exp(-Math.pow((z - d.pinCenterZ) / 0.15, 2));
    if (d.pin) {
      d.pin.position.z = z;
      d.pin.position.y = d.pinBaseY + 0.082 * over * d.rollT * d.flat;
    }
    if (d.ball) {
      const press = d.flat * (0.64 + 0.36 * over * d.rollT);
      d.ball.scale.set(1 + 0.2 * press, 1 - 0.34 * press, 1 + 0.16 * press);
    }
  }

  /* ---- кошка: дыхание, взгляд, прищуривание и поглаживание ---- */
  st.catPatPulse = damp(st.catPatPulse, 0, 1.05, dt);
  if (ctx.catPetting) ctx.catPetting.update(dt, t);

  /* ---- колокольчик ---- */
  st.bellAnim = Math.max(0, st.bellAnim - dt * 2.3);
  if (ctx.bellButton) {
    if (ctx.bellBaseY === undefined) ctx.bellBaseY = ctx.bellButton.position.y;
    ctx.bellButton.position.y = ctx.bellBaseY - 0.009 * Math.abs(Math.sin(st.bellAnim * Math.PI * 2.4)) * st.bellAnim;
  }
  if (ctx.bell) ctx.bell.rotation.z = 0.03 * Math.sin(st.bellAnim * 24) * st.bellAnim;

  /* ---- радиола ---- */
  if (ctx.radio) {
    ctx.radio.glow = damp(ctx.radio.glow, st.radioOn ? 1 : 0, 5.5, dt);
    if (ctx.radio.dial && ctx.radio.dial.material) ctx.radio.dial.material.emissiveIntensity = lerp(0.06, 1.45, ctx.radio.glow) * (0.9 + 0.1 * Math.sin(t * 4.1));
    for (let i = 0; i < ctx.radio.knobs.length; i++) {
      ctx.radio.knobs[i].rotation.z = ctx.radio.knobBase[i] + (i === 0 ? 1 : -1) * 0.16 * Math.sin(t * 0.8 + i) * ctx.radio.glow;
    }
    if (st.radioOn) {
      st.noteAcc = (st.noteAcc || 0) + dt;
      if (st.noteAcc > 0.72) { st.noteAcc = 0; spawnNotes(ctx, 1, new THREE.Vector3(-5.28, 2.2, 1.43)); }
    } else { st.noteAcc = 0; }
  }

  /* ---- часы ---- */
  if (ctx.clock) {
    const hours = lerp(19 + 42 / 60, 22 + 10 / 60, night);
    const h12 = hours % 12; const mins = (hours % 1) * 60;
    if (ctx.clock.hour) ctx.clock.hour.rotation.z = -(h12 + mins / 60) * Math.PI / 6;
    if (ctx.clock.minute) ctx.clock.minute.rotation.z = -mins * Math.PI / 30;
    if (ctx.clock.group.userData && ctx.clock.group.userData.second) ctx.clock.group.userData.second.rotation.z = -((t % 60)) * Math.PI / 30;
  }

  /* ---- пылинки ---- */
  if (ctx.dust) {
    const arr = ctx.dust.geo.attributes.position;
    const meta = ctx.dust.meta;
    for (let i = 0; i < meta.length; i++) {
      const m = meta[i];
      const px = m.x + Math.sin(t * m.sp * 1.7 + m.ph) * m.amp;
      const py = m.y + Math.sin(t * m.sp * 1.2 + m.ph * 1.7) * 0.24 + Math.sin(t * m.sp + m.ph) * 0.06;
      const pz = m.z + Math.cos(t * m.sp * 1.3 + m.ph) * m.amp * 0.8;
      arr.setXYZ(i, px, py, pz);
    }
    arr.needsUpdate = true;
  }
}

/* ---------- Экспорт мебели, декора и обновления мира ---------- */
export { buildHutch, buildTable, buildDecor, updateFx, updateWorld };
