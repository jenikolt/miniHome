// ============================================================
//  world/room-atmosphere.js — комната, печь, свет и частицы
//  buildRoom(), buildOven(), setupLights(), setupFx() и спавнеры
//  частиц (пар/мука/искры/сердечки/ноты).
// ============================================================
import * as THREE from 'three';
import { createBoule } from '../props-bread.js';
import { TAU, rnd, rr, rbox, box, ball, torus, group, smoothstep, makeCanvasTexture, makeDialTexture, registerInteractive } from './core.js';

/* ============================================================
/*  Комната: пол, стены, панели, окно, шторы, солнечные лучи    */
/* ============================================================ */
function buildRoom(ctx) {
  const { root, materials: M, particles: P, scene } = ctx;
  const room = group(); root.add(room); ctx.room = room;

  /* ---- Пол и цоколь диорамы ---- */
  const floor = box(11.5, 0.22, 9.8, M.woodFloor);
  floor.position.set(0, -0.11, -0.1); room.add(floor);
  const base = rbox(11.9, 0.24, 10.2, 0.055, M.woodDark, 3);
  base.position.set(0, -0.32, -0.1); room.add(base);
  const plinth = rbox(12.08, 0.1, 10.38, 0.04, M.woodDark, 2);
  plinth.position.set(0, -0.46, -0.1); room.add(plinth);
  const trimFront = rbox(11.56, 0.15, 0.065, 0.025, M.woodDark, 2);
  trimFront.position.set(0, -0.085, 4.815); room.add(trimFront);
  const trimRight = rbox(0.07, 0.15, 9.82, 0.025, M.woodDark, 2);
  trimRight.position.set(5.765, -0.085, -0.09); room.add(trimRight);
  // тонкая латунная жилка на цоколе
  const inlay = rbox(11.4, 0.018, 0.02, 0.006, M.brassDark, 1);
  inlay.position.set(0, -0.205, 4.88); room.add(inlay);

  /* ---- Стены ---- */
  const backWall = box(11.5, 5.4, 0.28, M.plaster);
  backWall.position.set(0, 2.7, -5.14); room.add(backWall);

  const WIN = { z0: -2.15, z1: -0.25, y0: 1.48, y1: 3.84, zc: -1.2, yc: 2.66, w: 1.9, h: 2.36 };
  ctx.win = WIN;
  const wX = -5.75 - 0.14;
  const plasterPiece = (w, h, zc, yc, tint) => {
    const mat = M.surf('plaster', w / 5.35, h / 3.9, { tint: tint || 0xffffff, roughness: 0.96, bumpScale: 0.028 });
    const m = box(0.28, h, w, mat); m.position.set(wX, yc, zc); room.add(m); return m;
  };
  plasterPiece(WIN.z0 + 5.0, 5.4, (-5.0 + WIN.z0) / 2, 2.7);
  plasterPiece(4.8 - WIN.z1, 5.4, (WIN.z1 + 4.8) / 2, 2.7);
  plasterPiece(WIN.z1 - WIN.z0, WIN.y0, WIN.zc, WIN.y0 / 2);
  plasterPiece(WIN.z1 - WIN.z0, 5.4 - WIN.y1, WIN.zc, (5.4 + WIN.y1) / 2);

  // Торцевые деревянные рёбра диорамы
  const capBack = rbox(11.68, 0.15, 0.24, 0.03, M.woodDark, 2);
  capBack.position.set(0, 5.38, -5.02); room.add(capBack);
  const capLeft = rbox(0.25, 0.15, 9.96, 0.03, M.woodDark, 2);
  capLeft.position.set(-5.77, 5.38, -0.1); room.add(capLeft);
  const edgeRight = rbox(0.11, 5.46, 0.36, 0.028, M.woodDark, 2);
  edgeRight.position.set(5.78, 2.69, -5.14); room.add(edgeRight);
  const edgeFrontLeft = rbox(0.36, 5.46, 0.11, 0.028, M.woodDark, 2);
  edgeFrontLeft.position.set(-5.89, 2.69, 4.84); room.add(edgeFrontLeft);

  /* ---- Плинтусы и панель-вагонка на левой стене ---- */
  const skBack = rbox(11.42, 0.2, 0.07, 0.02, M.woodDark, 2); skBack.position.set(0, 0.1, -4.965); room.add(skBack);
  const skLeft = rbox(0.07, 0.2, 9.72, 0.02, M.woodDark, 2); skLeft.position.set(-5.705, 0.1, -0.1); room.add(skLeft);

  const wainscot = rbox(0.045, 1.04, 9.6, 0.01, M.sageWood, 2);
  wainscot.position.set(-5.724, 0.59, -0.1); room.add(wainscot);
  for (let z = -4.72; z <= 4.55; z += 0.5) {
    const batten = rbox(0.055, 1.03, 0.045, 0.015, M.sageWoodDark, 2);
    batten.position.set(-5.692, 0.59, z); room.add(batten);
  }
  const rail = rbox(0.095, 0.105, 9.66, 0.028, M.sageWoodDark, 2);
  rail.position.set(-5.69, 1.135, -0.1); room.add(rail);
  const railLip = rbox(0.13, 0.035, 9.68, 0.012, M.woodHoney, 2);
  railLip.position.set(-5.685, 1.2, -0.1); room.add(railLip);

  /* ---- Оконный проём: рама, переплёт, стекло ---- */
  const frameX = -5.655;
  const frameMat = M.woodDark;
  const makeFrameBox = (x, y, z, h, w, d) => {
    const m = rbox(w, h, d, 0.022, frameMat, 2); m.position.set(x, y, z); room.add(m); return m;
  };
  makeFrameBox(frameX, WIN.yc + 0.05, WIN.z0 - 0.035, WIN.h + 0.3, 0.2, 0.13);
  makeFrameBox(frameX, WIN.yc + 0.05, WIN.z1 + 0.035, WIN.h + 0.3, 0.2, 0.13);
  makeFrameBox(frameX, WIN.y1 + 0.055, WIN.zc, 0.13, 0.2, WIN.w + 0.24);
  makeFrameBox(frameX, WIN.y0 - 0.015, WIN.zc, 0.11, 0.2, WIN.w + 0.24);
  // внутренняя светлая фаска рамы
  makeFrameBox(-5.564, WIN.yc, WIN.z0 + 0.022, WIN.h, 0.06, 0.055).material = M.woodHoney;
  makeFrameBox(-5.564, WIN.yc, WIN.z1 - 0.022, WIN.h, 0.06, 0.055).material = M.woodHoney;
  makeFrameBox(-5.564, WIN.y1 - 0.022, WIN.zc, 0.055, 0.06, WIN.w);
  makeFrameBox(-5.564, WIN.y0 + 0.022, WIN.zc, 0.055, 0.06, WIN.w);
  // вертикальный и горизонтальные переплёты
  const sashMat = M.woodDark;
  const mullV = rbox(0.085, WIN.h, 0.052, 0.012, sashMat, 2); mullV.position.set(-5.628, WIN.yc, WIN.zc); room.add(mullV);
  for (const yy of [2.22, 3.02]) {
    const mullH = rbox(0.085, 0.052, WIN.w, 0.012, sashMat, 2); mullH.position.set(-5.628, yy, WIN.zc); room.add(mullH);
  }
  // стекло
  const glassGeo = new THREE.PlaneGeometry(WIN.w, WIN.h);
  const glassPane = new THREE.Mesh(glassGeo, M.glassWarm);
  glassPane.rotation.y = Math.PI / 2; glassPane.position.set(-5.665, WIN.yc, WIN.zc); glassPane.renderOrder = 3;
  glassPane.castShadow = false; glassPane.receiveShadow = false; room.add(glassPane);

  // вид снаружи: два слоя для плавной смены вечера и ночи
  const backdropGeo = new THREE.PlaneGeometry(2.06, 2.74);
  const duskMat = M.singleMat('windowDusk', { basic: true, transparent: true, opacity: 1, toneMapped: false, depthWrite: false });
  const nightMat = M.singleMat('windowNight', { basic: true, transparent: true, opacity: 0, toneMapped: false, depthWrite: false });
  const duskPlane = new THREE.Mesh(backdropGeo, duskMat); duskPlane.rotation.y = Math.PI / 2; duskPlane.position.set(-5.995, WIN.yc, WIN.zc); duskPlane.renderOrder = 1; room.add(duskPlane);
  const nightPlane = new THREE.Mesh(backdropGeo, nightMat); nightPlane.rotation.y = Math.PI / 2; nightPlane.position.set(-5.985, WIN.yc, WIN.zc); nightPlane.renderOrder = 2; room.add(nightPlane);
  ctx.windowMats = { dusk: duskMat, night: nightMat };
  ctx.windowPlanes = { dusk: duskPlane, night: nightPlane };
  // лёгкое тёплое свечение стекла
  const glassGlowMat = new THREE.MeshBasicMaterial({ map: P.glow, color: 0xffc988, transparent: true, opacity: 0.14, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const glassGlow = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 3.0), glassGlowMat);
  glassGlow.rotation.y = Math.PI / 2; glassGlow.position.set(-5.54, WIN.yc, WIN.zc); glassGlow.renderOrder = 4; room.add(glassGlow);
  ctx.windowGlowMat = glassGlowMat;

  /* ---- Подоконник и кронштейны ---- */
  const sill = rbox(0.54, 0.085, 2.38, 0.03, M.woodHoney, 2);
  sill.position.set(-5.51, 1.435, WIN.zc); room.add(sill);
  const sillNose = rbox(0.045, 0.11, 2.4, 0.022, M.woodDark, 2);
  sillNose.position.set(-5.255, 1.43, WIN.zc); room.add(sillNose);
  for (const z of [-2.11, -0.29]) {
    const corbelA = rbox(0.3, 0.12, 0.075, 0.03, M.woodDark, 2); corbelA.position.set(-5.6, 1.33, z); room.add(corbelA);
    const corbelB = rbox(0.19, 0.11, 0.06, 0.028, M.woodDark, 2); corbelB.position.set(-5.655, 1.245, z); room.add(corbelB);
  }

  /* ---- Карниз и льняные шторы ---- */
  const rodMat = M.brass;
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 2.78, 14), rodMat);
  rod.rotation.x = Math.PI / 2; rod.position.set(-5.39, 4.04, WIN.zc); rod.castShadow = true; room.add(rod);
  for (const z of [WIN.zc - 1.43, WIN.zc + 1.43]) {
    const fin = ball(0.065, rodMat, 16, 12); fin.position.set(-5.39, 4.04, z); room.add(fin);
    const fin2 = ball(0.036, rodMat, 12, 10); fin2.position.set(-5.39, 4.04, z + Math.sign(z - WIN.zc) * 0.065); room.add(fin2);
  }
  for (const z of [-2.34, -0.06]) {
    const br = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.38, 10), rodMat);
    br.rotation.z = Math.PI / 2; br.position.set(-5.565, 4.04, z); br.castShadow = true; room.add(br);
    const plate = rbox(0.035, 0.14, 0.085, 0.012, rodMat, 2); plate.position.set(-5.735, 4.04, z); room.add(plate);
  }

  function curtainGeometry(w, h, phase) {
    const columns = 26, rows = 10;
    const g = new THREE.PlaneGeometry(w, h, columns, rows);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      if (Math.floor(i / (columns + 1)) === rows - 1) p.setY(i, -h / 2 + 0.06);
      const x = p.getX(i), y = p.getY(i);
      const u = (x + w / 2) / w, v = (y + h / 2) / h;
      const gather = 0.45 + 0.55 * (1 - v * 0.7);
      const fold = Math.sin(u * Math.PI * 7 + phase) * 0.05 * gather + Math.sin(u * Math.PI * 13 + phase * 1.7) * 0.014;
      const billow = Math.sin(u * Math.PI) * 0.055 * (0.35 + 0.65 * (1 - v));
      p.setZ(i, fold + billow);
    }
    // Нижний ряд повторяет складки полотна, в том числе при закрытии штор.
    const hemStart = g.index.count - columns * 6;
    g.addGroup(0, hemStart, 0);
    g.addGroup(hemStart, g.index.count - hemStart, 1);
    g.computeVertexNormals(); g.rotateY(Math.PI / 2);
    return g;
  }
  // Оставляем над подоконником место для ушей и жеста руки.
  const curtainW = 0.82, curtainH = 1.94, curtainTop = 4.01;
  const curtainMat = [M.linen, M.ginghamSoft];
  const panels = [];
  const tiebacks = [];
  const curtainDefs = [
    { openZ: -2.19, closedZ: -1.86, phase: 0.6, side: -1 },
    { openZ: -0.21, closedZ: -0.54, phase: 2.1, side: 1 },
  ];
  for (const d of curtainDefs) {
    const geo = curtainGeometry(curtainW, curtainH, d.phase);
    const mesh = new THREE.Mesh(geo, curtainMat);
    mesh.position.set(-5.365, curtainTop - curtainH / 2, d.openZ);
    mesh.castShadow = false; mesh.receiveShadow = true; mesh.renderOrder = 2;
    mesh.userData = { openZ: d.openZ, closedZ: d.closedZ, side: d.side };
    room.add(mesh); panels.push(mesh);
    // подхват: атласная лента с бантом
    const tie = group(-5.325, 2.48, d.openZ);
    const band = torus(0.068, 0.02, M.gingham, 8, 20);
    band.rotation.x = Math.PI / 2; band.scale.set(0.82, 1, 1.32); tie.add(band);
    const knot = ball(0.032, M.gingham, 12, 10); knot.position.set(0.075, 0.0, 0.02); tie.add(knot);
    for (const s of [-1, 1]) {
      const loop = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 8), M.gingham);
      loop.scale.set(0.42, 0.9, 0.55); loop.position.set(0.082, 0.025 * s, 0.085 * s); loop.rotation.x = s * 0.55; loop.castShadow = true; tie.add(loop);
      const tail = rbox(0.02, 0.16, 0.05, 0.008, M.gingham, 1); tail.position.set(0.075, -0.075, 0.055 * s); tail.rotation.x = s * 0.22; tie.add(tail);
    }
    tie.userData = { openZ: d.openZ, closedZ: d.closedZ };
    room.add(tie); tiebacks.push(tie);
  }
  ctx.curtain = { value: 0, target: 0, panels, tiebacks, W: curtainW };

  // колечки на карнизе
  for (const d of curtainDefs) {
    for (let i = 0; i < 5; i++) {
      const ring = torus(0.036, 0.008, M.brassDark, 6, 14);
      ring.position.set(-5.39, 4.018, d.openZ + (i - 2) * 0.16); ring.castShadow = false; room.add(ring);
    }
  }

  /* ---- Солнечные лучи из окна ---- */
  ctx.beams = [];
  const beamStart = new THREE.Vector3(-5.56, 2.78, -1.2);
  const beamEnd = new THREE.Vector3(-0.15, 0.18, -2.15);
  const dir = beamEnd.clone().sub(beamStart);
  const beamLen = dir.length(); dir.normalize();
  const beamRight = new THREE.Vector3().crossVectors(dir, new THREE.Vector3(0, 1, 0)).normalize();
  const up = new THREE.Vector3(0, 1, 0);
  for (const cfg of [
    { w: 1.45, off: 0.0, op: 0.075 },
    { w: 0.48, off: -0.36, op: 0.075 },
    { w: 0.42, off: 0.39, op: 0.065 },
  ]) {
    const geo = new THREE.PlaneGeometry(cfg.w, beamLen, 1, 1);
    const mat = new THREE.MeshBasicMaterial({ map: P.shaft, color: 0xffd59a, transparent: true, opacity: cfg.op, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.copy(beamStart).addScaledVector(dir, beamLen * 0.5);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    mesh.quaternion.copy(q);
    mesh.translateX(cfg.off);
    mesh.renderOrder = 6; mesh.frustumCulled = false; room.add(mesh);
    ctx.beams.push({ mesh, mat, baseOpacity: cfg.op });
  }

  /* ---- Пылинки в лучах ---- */
  const dustCount = ctx.reducedMotion ? 36 : 86;
  const dustGeo = new THREE.BufferGeometry();
  const dp = new Float32Array(dustCount * 3);
  const dmeta = [];
  for (let i = 0; i < dustCount; i++) {
    // сеем в объёме комнаты, ближе к окну и столу
    const x = rr(-5.1, 2.9), y = rr(0.6, 4.7), z = rr(-3.6, 1.4);
    dp[i * 3] = x; dp[i * 3 + 1] = y; dp[i * 3 + 2] = z;
    dmeta.push({ x, y, z, ph: rr(0, TAU), sp: rr(0.12, 0.42), amp: rr(0.08, 0.34), rise: rr(0.012, 0.05) });
  }
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dp, 3));
  const dustMat = new THREE.PointsMaterial({ map: P.spark, color: 0xffe1af, size: 0.06, transparent: true, opacity: 0.58, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true, toneMapped: false });
  const dust = new THREE.Points(dustGeo, dustMat); dust.frustumCulled = false; dust.renderOrder = 7; room.add(dust);
  ctx.dust = { points: dust, geo: dustGeo, mat: dustMat, meta: dmeta };

  /* ---- Якоря для меток ---- */
  ctx.anchors.window = new THREE.Vector3(-5.28, 3.48, WIN.zc);
  ctx.anchors.cat = new THREE.Vector3(-5.22, 2.29, -1.45);
  ctx.windowLightPos = new THREE.Vector3(-4.7, 2.65, WIN.zc);
}

/* ============================================================
/*  Дровяная печь: кладка, свод, заслонка, огонь, дрова         */
/* ============================================================ */
function buildBakingChamber(ctx, oven, cx, archMats) {
  const M = ctx.materials;
  const chamber = group(cx, 2.53, -3.64);
  oven.add(chamber);

  // Сквозной свод от каменного пода до задней стенки.
  const vault = new THREE.Shape();
  vault.moveTo(-1.46, 0);
  vault.lineTo(-0.96, 0);
  vault.lineTo(-0.96, 0.42);
  vault.absellipse(0, 0.42, 0.96, 0.36, Math.PI, 0, true);
  vault.lineTo(0.96, 0);
  vault.lineTo(1.46, 0);
  vault.lineTo(1.46, 1.02);
  vault.lineTo(-1.46, 1.02);
  vault.closePath();
  const brick = M.surf('brick', 0.49, 0.46, { roughness: 0.92, bumpScale: 0.035 });
  const shell = new THREE.Mesh(new THREE.ExtrudeGeometry(vault, {
    depth: 1, bevelEnabled: false, curveSegments: 20,
  }), brick);
  shell.position.z = -1;
  shell.castShadow = shell.receiveShadow = true;
  chamber.add(shell);
  const back = box(2.92, 1.02, 0.35, M.soot);
  back.position.set(0, 0.51, -1.175);
  chamber.add(back);
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(1.92, 0.88),
    new THREE.MeshBasicMaterial({ map: ctx.particles.fireGlow, color: 0xff7629, transparent: true, depthWrite: false }));
  glow.position.set(0, 0.36, -0.99);
  chamber.add(glow);

  // Клинчатые кирпичи следуют эллипсу. Светлый замок в вершине свода.
  const count = 15;
  for (let i = 0; i < count; i++) {
    const a = i * Math.PI / count + 0.012, b = (i + 1) * Math.PI / count - 0.012;
    const key = i === (count - 1) / 2;
    const arch = new THREE.Shape();
    arch.moveTo(0.96 * Math.cos(a), 0.36 * Math.sin(a));
    arch.lineTo(1.14 * Math.cos(a), (key ? 0.57 : 0.52) * Math.sin(a));
    arch.lineTo(1.14 * Math.cos(b), (key ? 0.57 : 0.52) * Math.sin(b));
    arch.lineTo(0.96 * Math.cos(b), 0.36 * Math.sin(b));
    arch.closePath();
    const stone = new THREE.Mesh(new THREE.ExtrudeGeometry(arch, {
      depth: key ? 0.13 : 0.09, bevelThickness: 0.005, bevelSize: 0.004, bevelSegments: 1,
    }), key ? M.stoneLight : archMats[i % archMats.length]);
    stone.position.y = 0.42;
    chamber.add(stone);
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 2; i++) {
      const jamb = rbox(0.18, 0.202, 0.1, 0.012, archMats[i], 1);
      jamb.position.set(side * 1.05, 0.105 + i * 0.21, 0.045);
      chamber.add(jamb);
    }
  }

  const tray = group(0, 0, 0.22);
  chamber.add(tray);
  const pan = rbox(1.76, 0.045, 0.66, 0.018, M.iron);
  pan.position.y = 0.025;
  tray.add(pan);
  const rim = rbox(1.76, 0.065, 0.03, 0.012, M.ironRim);
  rim.position.set(0, 0.045, 0.32);
  tray.add(rim);
  const grip = rbox(0.44, 0.045, 0.09, 0.018, M.brassDark);
  grip.position.set(0, 0.052, 0.37);
  tray.add(grip);
  const batch = group(0, 0.048, 0);
  tray.add(batch);
  // Осветляем золотистую текстуру теста, не меняя материал хлеба на витрине.
  const dough = new THREE.Color(1.9, 3.2, 5.2), baked = new THREE.Color(0xf6be87);
  let crust;
  for (let i = -1; i <= 1; i++) {
    const loaf = createBoule({ seed: 3 });
    crust ??= loaf.userData.crust.material.clone();
    loaf.userData.crust.material = crust;
    loaf.position.x = i * 0.56;
    loaf.rotation.y = 0.45 + i * 0.25;
    loaf.scale.set(0.69, 0.91, 0.72);
    batch.add(loaf);
  }
  crust.color.copy(dough);
  crust.emissive.setHex(0x592303);
  batch.scale.y = 0.62;
  let started;
  return {
    phase: 'dough',
    start() {
      if (this.phase === 'baking') return;
      this.phase = 'baking';
      started = performance.now();
      this.update(started);
    },
    update(now) {
      const t = (now - started) / 1000;
      const inside = ctx.reducedMotion ? Number(t < 7) : smoothstep(0, 1, t) - smoothstep(6, 7, t);
      tray.position.z = 0.22 - 0.62 * inside;
      batch.scale.y = 0.62 + 0.38 * smoothstep(1, 4, t);
      crust.color.lerpColors(dough, baked, smoothstep(2, 6, t));
      if (t >= 7) this.phase = 'ready';
    },
  };
}

function buildOven(ctx) {
  const { root, materials: M, particles: P } = ctx;
  const oven = group(); root.add(oven); ctx.ovenGroup = oven;
  const CX = -3.28;
  const OW = 0.52, OY = 0.56, SY = 1.47, OT = SY + OW;
  const oval = { open: true, doorAngle: -1.92, temp: 220 };
  ctx.oven = Object.assign(ctx.oven || {}, oval, { flames: [], embers: [], emberMat: null });
  ctx.state.doorAngle = -1.92; ctx.state.doorTarget = -1.92; ctx.state.temp = 220; ctx.state.tempTarget = 220;

  const brickBox = (w, h, d, r, x, y, z) => {
    const mat = M.surf('brick', w / 3.0 * 1.45, h / 2.06 * 0.95, { roughness: 0.92, bumpScale: 0.045 });
    const m = rbox(w, h, d, r, mat, 2); m.position.set(x, y, z); oven.add(m); return m;
  };

  /* ---- Подиум и под печи ---- */
  const plinth = rbox(3.34, 0.34, 2.02, 0.045, M.stone, 2); plinth.position.set(CX, 0.17, -4.06); oven.add(plinth);
  const hearth = rbox(3.28, 0.1, 0.98, 0.04, M.stoneLight, 2); hearth.position.set(CX, 0.05, -2.66); oven.add(hearth);
  for (const s of [-1, 1]) {
    const cheek = rbox(0.14, 0.18, 0.98, 0.035, M.stone, 2); cheek.position.set(CX + s * 1.61, 0.09, -2.66); oven.add(cheek);
    const cheekEnd = rbox(0.18, 0.22, 0.14, 0.035, M.stone, 2); cheekEnd.position.set(CX + s * 1.61, 0.11, -2.22); oven.add(cheekEnd);
  }

  /* ---- Кирпичный корпус и мантия ---- */
  brickBox(3.0, 2.06, 1.72, 0.065, CX, 1.36, -4.12);
  const mantle = rbox(3.3, 0.14, 1.99, 0.035, M.stone, 2); mantle.position.set(CX, 2.46, -4.025); oven.add(mantle);
  const mantleLip = rbox(3.32, 0.055, 0.08, 0.018, M.stoneLight, 2); mantleLip.position.set(CX, 2.495, -3.03); oven.add(mantleLip);

  /* ---- Ступенчатый дымоход ---- */
  const cornice = rbox(3.04, 0.085, 1.5, 0.02, M.stone, 2);
  cornice.position.set(CX, 3.59, -4.26); oven.add(cornice);
  brickBox(2.56, 0.18, 1.13, 0.03, CX, 3.72, -4.41);
  brickBox(2.2, 0.18, 0.95, 0.03, CX, 3.9, -4.5);
  brickBox(1.26, 1.3, 0.83, 0.035, CX, 4.63, -4.56);
  const cap = rbox(1.5, 0.1, 1.02, 0.03, M.stone, 2); cap.position.set(CX, 5.32, -4.54); oven.add(cap);
  // декоративный поясок из светлого камня на дымоходе
  const band = rbox(1.39, 0.07, 0.94, 0.02, M.stoneLight, 2); band.position.set(CX, 4.02, -4.56); oven.add(band);

  /* ---- Фасад с арочным проёмом ---- */
  const shape = new THREE.Shape();
  shape.moveTo(-1.16, 0.38); shape.lineTo(1.16, 0.38); shape.lineTo(1.16, 2.28); shape.lineTo(-1.16, 2.28); shape.closePath();
  const hole = new THREE.Path();
  hole.moveTo(-OW, OY); hole.lineTo(-OW, SY);
  hole.absarc(0, SY, OW, Math.PI, 0, true);
  hole.lineTo(OW, OY); hole.closePath();
  shape.holes.push(hole);
  const facadeGeo = new THREE.ExtrudeGeometry(shape, { depth: 0.18, bevelEnabled: true, bevelThickness: 0.018, bevelSize: 0.018, bevelSegments: 2, curveSegments: 18 });
  const facadeMat = M.surf('brick', 0.52, 0.44, { roughness: 0.93, bumpScale: 0.035 });
  const facade = new THREE.Mesh(facadeGeo, facadeMat);
  facade.position.set(CX, 0, -3.30); facade.castShadow = true; facade.receiveShadow = true; oven.add(facade);
  ctx.oven.facade = facade;

  // тёмная ниша и тёплое свечение в глубине
  const cavityShape = new THREE.Shape();
  cavityShape.moveTo(-OW, OY); cavityShape.lineTo(OW, OY); cavityShape.lineTo(OW, SY);
  cavityShape.absarc(0, SY, OW, 0, Math.PI, false); cavityShape.lineTo(-OW, OY); cavityShape.closePath();
  const cavityGeo = new THREE.ShapeGeometry(cavityShape, 18);
  const cavity = new THREE.Mesh(cavityGeo, new THREE.MeshBasicMaterial({ color: 0x130c08, toneMapped: false }));
  cavity.position.set(CX, 0, -3.255); oven.add(cavity);
  const innerGlowMat = new THREE.MeshBasicMaterial({ map: P.fireGlow, color: 0xffffff, transparent: true, opacity: 0.52, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const innerGlow = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.35), innerGlowMat); innerGlow.position.set(CX, 1.08, -3.25); innerGlow.renderOrder = 5; oven.add(innerGlow);
  ctx.oven.innerGlowMat = innerGlowMat;

  // кирпичный обод арки
  const archMats = [
    new THREE.MeshStandardMaterial({ color: 0xa35b3e, roughness: 0.9 }),
    new THREE.MeshStandardMaterial({ color: 0x8f4c35, roughness: 0.92 }),
    new THREE.MeshStandardMaterial({ color: 0xb16b4a, roughness: 0.9 }),
    new THREE.MeshStandardMaterial({ color: 0x7f4632, roughness: 0.93 }),
  ];
  ctx.oven.baking = buildBakingChamber(ctx, oven, CX, archMats);
  const archCount = 10;
  for (let i = 0; i < archCount; i++) {
    const th = (i + 0.5) * Math.PI / archCount;
    const b = rbox(0.21, 0.168, 0.155, 0.022, archMats[i % archMats.length], 2);
    b.position.set(CX + Math.cos(th) * 0.628, SY + Math.sin(th) * 0.628, -3.055);
    b.rotation.z = th; oven.add(b);
  }
  for (const s of [-1, 1]) {
    for (let j = 0; j < 4; j++) {
      const b = rbox(0.195, 0.198, 0.155, 0.022, archMats[(j + (s > 0 ? 1 : 0)) % archMats.length], 2);
      b.position.set(CX + s * 0.615 + (j % 2 ? 0.008 : -0.008), 0.665 + j * 0.218, -3.052);
      oven.add(b);
    }
  }
  // замковый камень
  const key = rbox(0.25, 0.25, 0.19, 0.03, M.stoneLight, 2); key.position.set(CX, SY + 0.64, -3.04); key.rotation.z = 0; oven.add(key);
  const keyBrass = torus(0.058, 0.012, M.brass, 8, 18); keyBrass.position.set(CX, SY + 0.64, -2.932); oven.add(keyBrass);

  /* ---- Колосник, поленья и угли внутри ---- */
  const emberMat = new THREE.MeshStandardMaterial({ color: 0x3b1b0c, roughness: 0.8, emissive: 0xff5a16, emissiveIntensity: 1.3 });
  ctx.oven.emberMat = emberMat;
  const ashMat = new THREE.MeshStandardMaterial({ color: 0x30261f, roughness: 1, emissive: 0x8c2b08, emissiveIntensity: 0.55 });
  const ash = new THREE.Mesh(new THREE.SphereGeometry(0.5, 18, 8), ashMat); ash.scale.set(0.86, 0.11, 0.42); ash.position.set(CX, OY + 0.02, -3.2); ash.receiveShadow = true; oven.add(ash);
  for (const gx of [-0.36, -0.12, 0.12, 0.36]) {
    const bar = rbox(0.035, 0.035, 0.4, 0.01, M.iron, 1); bar.position.set(CX + gx, OY + 0.045, -3.2); oven.add(bar);
  }
  function makeLog(len, rad, matEnd) {
    const g = new THREE.Group();
    const geo = new THREE.CylinderGeometry(rad * 0.92, rad, len, 11, 1, false);
    const bark = new THREE.MeshStandardMaterial({ color: 0x463022, roughness: 0.96 });
    const m = new THREE.Mesh(geo, [bark, matEnd, matEnd]); m.castShadow = true; m.receiveShadow = true; g.add(m);
    return g;
  }
  const endMatA = new THREE.MeshStandardMaterial({ color: 0xb88859, roughness: 0.88 });
  const endMatB = new THREE.MeshStandardMaterial({ color: 0x8f623e, roughness: 0.9 });
  const logDefs = [
    { x: -0.27, y: 0.105, z: -3.22, ry: 0.16, rz: Math.PI / 2, len: 0.62, rad: 0.072 },
    { x: 0.23, y: 0.1, z: -3.18, ry: -0.28, rz: Math.PI / 2, len: 0.58, rad: 0.068 },
    { x: -0.02, y: 0.215, z: -3.24, ry: 0.36, rz: Math.PI / 2, len: 0.66, rad: 0.076 },
    { x: 0.05, y: 0.155, z: -3.28, ry: Math.PI / 2 - 0.1, rz: Math.PI / 2, len: 0.42, rad: 0.058 },
  ];
  logDefs.forEach((d, i) => {
    const g = makeLog(d.len, d.rad, i % 2 ? endMatB : endMatA);
    g.position.set(CX + d.x, OY + d.y, d.z); g.rotation.set(0, d.ry, d.rz); oven.add(g);
  });
  for (let i = 0; i < 16; i++) {
    const s = rr(0.024, 0.052);
    const e = new THREE.Mesh(new THREE.DodecahedronGeometry(s, 0), emberMat);
    e.position.set(CX + rr(-0.42, 0.42), OY + rr(0.055, 0.11), -3.19 + rr(-0.1, 0.08));
    e.rotation.set(rr(0, 3), rr(0, 3), rr(0, 3)); e.castShadow = false; oven.add(e); ctx.oven.embers.push(e);
  }

  // Плоскости вдоль стенки топки: при наклоне камеры огонь не уходит за кладку.
  const flameGeo = new THREE.PlaneGeometry(1, 1).translate(0, 0.4, 0);
  const flameMat = new THREE.MeshBasicMaterial({ map: P.flame, color: 0xffb469, transparent: true, opacity: 0.78, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  ctx.oven.flameMat = flameMat;
  const flameDefs = [
    { x: 0.0, y: 0.23, z: -3.16, sx: 0.52, sy: 0.94, ph: 0.0 },
    { x: -0.24, y: 0.18, z: -3.17, sx: 0.38, sy: 0.68, ph: 1.3 },
    { x: 0.25, y: 0.17, z: -3.17, sx: 0.4, sy: 0.72, ph: 2.4 },
    { x: -0.1, y: 0.14, z: -3.14, sx: 0.32, sy: 0.48, ph: 3.3 },
    { x: 0.12, y: 0.14, z: -3.14, sx: 0.3, sy: 0.46, ph: 4.2 },
    { x: 0.02, y: 0.23, z: -3.22, sx: 0.6, sy: 1.04, ph: 5.1 },
    { x: -0.32, y: 0.14, z: -3.2, sx: 0.26, sy: 0.42, ph: 0.8 },
  ];
  flameDefs.forEach((d) => {
    const sp = new THREE.Mesh(flameGeo, flameMat);
    sp.position.set(CX + d.x, OY + d.y, d.z); sp.scale.set(d.sx, d.sy, 1); sp.renderOrder = 8;
    oven.add(sp); ctx.oven.flames.push({ sprite: sp, d });
  });
  const glowSpriteMat = new THREE.SpriteMaterial({ map: P.glow, color: 0xff8f45, transparent: true, opacity: 0.18, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const glowSprite = new THREE.Sprite(glowSpriteMat); glowSprite.position.set(CX, 1.16, -2.98); glowSprite.scale.set(2.4, 2.15, 1); glowSprite.renderOrder = 7; oven.add(glowSprite);
  ctx.oven.glowSprite = glowSprite; ctx.oven.glowSpriteMat = glowSpriteMat;
  const hearthGlowMat = new THREE.MeshBasicMaterial({ map: P.fireGlow, color: 0xff9a4e, transparent: true, opacity: 0.26, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const hearthGlow = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 1.45), hearthGlowMat); hearthGlow.rotation.x = -Math.PI / 2; hearthGlow.position.set(CX, 0.108, -2.64); hearthGlow.renderOrder = 6; oven.add(hearthGlow);
  ctx.oven.hearthGlowMat = hearthGlowMat;

  /* ---- Прибор температуры на фасаде ---- */
  const gauge = group(CX + 0.92, 1.32, -3.092); oven.add(gauge);
  const gaugeBack = new THREE.Mesh(new THREE.CylinderGeometry(0.168, 0.176, 0.04, 24), M.brass);
  gaugeBack.rotation.x = Math.PI / 2; gaugeBack.position.z = -0.012; gaugeBack.castShadow = true; gauge.add(gaugeBack);
  const dialTex = makeDialTexture();
  const dialMat = new THREE.MeshBasicMaterial({ map: dialTex, transparent: true, toneMapped: false });
  const dial = new THREE.Mesh(new THREE.PlaneGeometry(0.296, 0.296), dialMat); dial.position.z = 0.014; gauge.add(dial);
  const gaugeRim = torus(0.158, 0.017, M.brass, 10, 30); gaugeRim.position.z = 0.018; gauge.add(gaugeRim);
  const needlePivot = group(0, 0, 0.022); gauge.add(needlePivot);
  const needle = rbox(0.016, 0.118, 0.012, 0.006, M.rustEnamel, 1); needle.position.y = 0.045; needle.castShadow = false; needlePivot.add(needle);
  const needleCap = ball(0.025, M.brass, 12, 8); needleCap.position.z = 0.012; needlePivot.add(needleCap);
  const pin = new THREE.Mesh(new THREE.PlaneGeometry(0.02, 0.02), M.brass); pin.position.z = 0.026; needlePivot.add(pin);
  ctx.oven.needlePivot = needlePivot;
  const gaugeHood = rbox(0.4, 0.055, 0.09, 0.02, M.brass, 2); gaugeHood.position.set(CX + 0.92, 1.52, -3.07); oven.add(gaugeHood);

  /* ---- Чугунная заслонка ---- */
  const door = group(CX - OW - 0.055, 1.285, -2.992); oven.add(door);
  door.rotation.y = -1.92; ctx.oven.door = door;
  const slab = rbox(1.12, 1.54, 0.07, 0.055, M.iron, 3); slab.position.x = 0.545; door.add(slab);
  // внутренняя сторона (видна при открытой дверце)
  const innerPlate = rbox(1.0, 1.4, 0.022, 0.035, M.ironSoft, 2); innerPlate.position.set(0.545, 0, -0.048); door.add(innerPlate);
  for (const ix of [0.12, 0.97]) {
    const strap = rbox(0.065, 1.44, 0.03, 0.02, M.iron, 2); strap.position.set(ix, 0, -0.064); door.add(strap);
  }
  for (const iy of [-0.62, 0, 0.62]) {
    const strapH = rbox(0.92, 0.055, 0.028, 0.018, M.iron, 2); strapH.position.set(0.545, iy, -0.064); door.add(strapH);
    for (const ix of [0.16, 0.38, 0.6, 0.82, 0.96]) {
      const rv = ball(0.017, M.ironRim, 8, 6); rv.position.set(ix, iy, -0.082); door.add(rv);
    }
  }
  const plaque = rbox(0.31, 0.16, 0.018, 0.022, M.brass, 2); plaque.position.set(0.545, 0.29, -0.078); door.add(plaque);
  const plaqueMark = makeCanvasTexture(256, 128, (g, w, h) => {
    g.clearRect(0, 0, w, h); g.fillStyle = 'rgba(54,32,16,.84)'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '600 32px Georgia, serif'; g.fillText('№ 1', w / 2, h * 0.4);
    g.font = 'italic 21px Georgia, serif'; g.fillText('с 1987 года', w / 2, h * 0.7);
  });
  const plaqueLabel = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.13), new THREE.MeshBasicMaterial({ map: plaqueMark, transparent: true, toneMapped: false, depthWrite: false }));
  plaqueLabel.rotation.y = Math.PI; plaqueLabel.position.set(0.545, 0.29, -0.089); door.add(plaqueLabel);
  // наружная сторона: полосы, заклёпки, светящиеся щели
  for (const iy of [-0.52, 0.5]) {
    const bandF = rbox(1.14, 0.085, 0.025, 0.018, M.ironRim, 2); bandF.position.set(0.545, iy, 0.045); door.add(bandF);
    for (const ix of [0.13, 0.4, 0.69, 0.97]) {
      const rv = ball(0.019, M.iron, 8, 6); rv.position.set(ix, iy, 0.061); door.add(rv);
    }
  }
  const glowSlitMat = new THREE.MeshBasicMaterial({ color: 0xff9c44, toneMapped: false });
  for (const ix of [0.33, 0.49, 0.65, 0.81]) {
    const slit = new THREE.Mesh(new THREE.PlaneGeometry(0.035, 0.11), glowSlitMat);
    slit.position.set(ix, -0.57, 0.05); door.add(slit);
  }
  const doorRing = torus(0.09, 0.018, M.brass, 10, 24); doorRing.position.set(0.93, -0.08, 0.085); doorRing.rotation.x = 0.12; door.add(doorRing);
  const doorGrip = rbox(0.07, 0.2, 0.075, 0.035, M.brass, 2); doorGrip.position.set(0.93, 0.07, 0.065); door.add(doorGrip);
  for (const hy of [-0.46, 0.46]) {
    const hinge = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.23, 12), M.ironRim);
    hinge.position.set(-0.025, hy, 0); hinge.castShadow = true; door.add(hinge);
    const hingeFix = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.08, 12), M.iron);
    hingeFix.position.set(CX - OW - 0.06, 1.285 + hy, -3.035); oven.add(hingeFix);
  }
  ctx.oven.doorGlowMat = glowSlitMat;
  ctx.oven.hingeX = CX - OW - 0.055; ctx.oven.hingeZ = -2.992;

  /* ---- Дрова у печи ---- */
  const woodpile = group(CX - 2.06, 0, -3.48); oven.add(woodpile);
  const makeStackLog = (x, y, len, rad, seed) => {
    const g = makeLog(len, rad, seed % 2 ? endMatA : endMatB);
    g.rotation.set(Math.PI / 2, 0, Math.PI / 2);
    g.position.set(x, y, (seed % 2 ? 0.02 : -0.02)); woodpile.add(g);
  };
  makeStackLog(-0.16, 0.075, 0.72, 0.073, 1); makeStackLog(0.0, 0.075, 0.72, 0.073, 2); makeStackLog(0.16, 0.075, 0.7, 0.073, 3);
  makeStackLog(-0.08, 0.2, 0.7, 0.07, 4); makeStackLog(0.08, 0.2, 0.69, 0.07, 5); makeStackLog(0.0, 0.32, 0.67, 0.068, 6);
  // пара полешек у топки
  const fallen = makeLog(0.36, 0.048, endMatB); fallen.rotation.set(0, 0.9, Math.PI / 2); fallen.position.set(CX - 1.72, 0.055, -2.82); oven.add(fallen);
  const fallen2 = makeLog(0.3, 0.041, endMatA); fallen2.rotation.set(0, 0.33, Math.PI / 2); fallen2.position.set(CX - 1.62, 0.05, -2.62); oven.add(fallen2);

  /* ---- Медный чайник на мантии ---- */
  (function addKettle() {
    const k = group(CX + 1.23, 2.53, -3.3); k.rotation.y = -0.36; oven.add(k);
    const pts = [new THREE.Vector2(0.0, 0.0), new THREE.Vector2(0.155, 0.0), new THREE.Vector2(0.205, 0.07), new THREE.Vector2(0.215, 0.14), new THREE.Vector2(0.195, 0.24), new THREE.Vector2(0.135, 0.31), new THREE.Vector2(0.095, 0.35), new THREE.Vector2(0.1, 0.39)];
    const body = new THREE.Mesh(new THREE.LatheGeometry(pts, 28), M.copper); body.castShadow = true; body.receiveShadow = true; k.add(body);
    const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.105, 0.035, 22), M.brassDark); lid.position.y = 0.4; lid.castShadow = true; k.add(lid);
    const knob = ball(0.034, M.brass, 14, 10); knob.position.y = 0.445; k.add(knob);
    const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(0.17, 0.17, 0), new THREE.Vector3(0.27, 0.2, 0), new THREE.Vector3(0.34, 0.31, 0), new THREE.Vector3(0.37, 0.37, 0)]);
    const spout = new THREE.Mesh(new THREE.TubeGeometry(curve, 14, 0.036, 10, false), M.copper); spout.castShadow = true; k.add(spout);
    const spoutTip = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.036, 0.045, 14), M.brass); spoutTip.position.set(0.38, 0.385, 0); spoutTip.rotation.z = -0.42; k.add(spoutTip);
    const handle = torus(0.175, 0.022, M.brassDark, 8, 24, Math.PI); handle.position.y = 0.405; handle.rotation.z = 0.02; k.add(handle);
    for (const s of [-1, 1]) { const lug = ball(0.035, M.brassDark, 10, 8); lug.position.set(s * 0.17, 0.36, 0); k.add(lug); }
    k.userData.kettle = true;
    ctx.kettle = k;
  })();

  // стопка мисок на краю мантии
  const bowlProfile = [new THREE.Vector2(0.0, 0.0), new THREE.Vector2(0.09, 0.0), new THREE.Vector2(0.145, 0.055), new THREE.Vector2(0.16, 0.095), new THREE.Vector2(0.15, 0.1)];
  const bowlMats = [M.ceramicCream, M.ceramicSage, M.ceramicRust];
  for (let i = 0; i < 3; i++) {
    const b = new THREE.Mesh(new THREE.LatheGeometry(bowlProfile, 24), bowlMats[i]);
    b.material = bowlMats[i].clone(); b.material.side = THREE.DoubleSide;
    b.position.set(CX - 1.21, 2.532 + i * 0.054, -3.34 + i * 0.01); b.rotation.y = i * 0.4; b.castShadow = true; b.receiveShadow = true; oven.add(b);
  }

  /* ---- Якорь и регистрация ---- */
  ctx.anchors.oven = new THREE.Vector3(CX - 0.8, 2.12, -2.9);
  registerInteractive(ctx, 'oven', oven);
  ctx.oven.clearFn = null;
}

/* ============================================================
/*  Свет: солнце из окна, печь, лампы, полки                   */
/* ============================================================ */
function setupLights(ctx) {
  const { scene } = ctx;
  const hemi = new THREE.HemisphereLight(0xb8c4dc, 0x3b281c, 0.44); scene.add(hemi);
  const ambient = new THREE.AmbientLight(0xffd8b7, 0.11); scene.add(ambient);

  const fill = new THREE.DirectionalLight(0xb2c5e6, 0.28);
  fill.position.set(8, 7, 9); fill.target.position.set(0, 2, 0); scene.add(fill); scene.add(fill.target);

  const sun = new THREE.DirectionalLight(0xffc58a, 2.25);
  sun.position.set(-12.8, 5.0, -4.4); sun.target.position.set(0.5, 1.2, 0.0);
  scene.add(sun); scene.add(sun.target);
  const shadowSize = ctx.mobile ? 1024 : 2048;
  sun.castShadow = true; sun.shadow.mapSize.setScalar(shadowSize);
  const sc = sun.shadow.camera; sc.left = -8.4; sc.right = 8.4; sc.top = 8.4; sc.bottom = -8.4; sc.near = 0.5; sc.far = 34;
  sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.045; sun.shadow.radius = 3.5;

  const winFill = new THREE.PointLight(0xffcc94, 7.0, 9, 1.8);
  winFill.position.set(-4.55, 2.62, -1.2); scene.add(winFill);

  const ovenLight = new THREE.PointLight(0xff7a34, 20, 11, 1.8);
  ovenLight.position.set(-3.28, 1.14, -2.72); scene.add(ovenLight);
  ovenLight.castShadow = true;
  const shadow = ovenLight.shadow;
  shadow.mapSize.setScalar(shadowSize / 4);
  shadow.camera.near = 0.12;
  shadow.camera.far = ovenLight.distance;
  shadow.camera.updateProjectionMatrix();
  shadow.bias = -0.00035;
  shadow.normalBias = 0.022;
  shadow.radius = 8;
  // Положение огня постоянно. При мерцании меняется яркость, а не геометрия тени.
  shadow.autoUpdate = false;
  shadow.needsUpdate = true;

  const mainPos = ctx.lamps[0].position;
  const mainLight = new THREE.PointLight(0xffd49f, 11, 8.5, 1.8);
  mainLight.position.set(mainPos.x, mainPos.y - 0.03, mainPos.z); scene.add(mainLight);
  const secondPos = ctx.lamps[1].position;
  const secondLight = new THREE.PointLight(0xffd19b, 7.0, 7.5, 1.8);
  secondLight.position.set(secondPos.x, secondPos.y - 0.03, secondPos.z); scene.add(secondLight);

  const shelfFill = new THREE.PointLight(0xffd3a3, 4.4, 5.5, 2.0);
  shelfFill.position.set(2.45, 3.05, -3.36); scene.add(shelfFill);
  const leftFill = new THREE.PointLight(0xffc993, 3.2, 4.8, 2.0);
  leftFill.position.set(-4.82, 2.9, 1.2); scene.add(leftFill);

  ctx.lights = {
    hemi, ambient, fill, sun, winFill, ovenLight, mainLight, secondLight, shelfFill, leftFill,
    col: {
      sunE: new THREE.Color(0xffc58a), sunN: new THREE.Color(0x91a8e2),
      winE: new THREE.Color(0xffcc94), winN: new THREE.Color(0x8aa6ed),
      hemiSkyE: new THREE.Color(0xb8c4dc), hemiSkyN: new THREE.Color(0x2d4168),
      hemiGroundE: new THREE.Color(0x3b281c), hemiGroundN: new THREE.Color(0x16110f),
    },
  };
}

/* ============================================================
/*  Частицы: пар, мука, искры, сердечки, ноты                   */
/* ============================================================ */
function setupFx(ctx) {
  const { root, particles: P } = ctx;
  const fx = { puffs: [], sparks: [], hearts: [], notes: [] };
  const mkSprite = (map, color, blending, renderOrder = 10) => {
    const mat = new THREE.SpriteMaterial({ map, color, transparent: true, opacity: 0, depthWrite: false, blending, toneMapped: false });
    const sp = new THREE.Sprite(mat); sp.visible = false; sp.renderOrder = renderOrder; root.add(sp); return sp;
  };
  for (let i = 0; i < 20; i++) fx.puffs.push({ sprite: mkSprite(P.steam, 0xfff7e8, THREE.NormalBlending), life: 0, maxLife: 1 });
  for (let i = 0; i < 28; i++) fx.sparks.push({ sprite: mkSprite(P.spark, 0xffc278, THREE.AdditiveBlending, 12), life: 0, maxLife: 1 });
  for (let i = 0; i < 8; i++) fx.hearts.push({ sprite: mkSprite(P.heart, 0xffffff, THREE.NormalBlending, 13), life: 0, maxLife: 1 });
  for (let i = 0; i < 8; i++) fx.notes.push({ sprite: mkSprite(P.note, 0xffe3ae, THREE.AdditiveBlending, 11), life: 0, maxLife: 1 });
  ctx.fx = fx;
  ctx.steamEmitters = [
    { pos: ctx.kettle.localToWorld(new THREE.Vector3(0.38, 0.4, 0)), interval: 0.95, acc: 0.25, size: [0.2, 0.34], kind: 'steam', opacity: 0.32 },
    { pos: new THREE.Vector3(2.86, 3.33, -4.5), interval: 2.4, acc: 1.1, size: [0.15, 0.25], kind: 'steam', opacity: 0.22 },
    { pos: new THREE.Vector3(0.32, 2.29, -4.52), interval: 2.8, acc: 0.4, size: [0.16, 0.27], kind: 'steam', opacity: 0.22 },
  ];
}

function spawnPuff(ctx, pos, opts = {}) {
  const fx = ctx.fx; if (!fx) return;
  const pool = opts.kind === 'steam' ? fx.puffs : fx.puffs;
  const p = pool.find((x) => x.life <= 0); if (!p) return;
  const kind = opts.kind || 'flour';
  const sp = p.sprite;
  const size0 = opts.size !== undefined ? opts.size : (kind === 'steam' ? rr(0.18, 0.34) : rr(0.16, 0.34));
  sp.visible = true; sp.position.copy(pos);
  sp.position.x += rr(-0.05, 0.05); sp.position.y += rr(-0.02, 0.05); sp.position.z += rr(-0.05, 0.05);
  sp.material.color.set(kind === 'steam' ? 0xfff5e5 : 0xfff1da);
  sp.material.rotation = rr(-0.5, 0.5);
  sp.material.blending = kind === 'steam' ? THREE.NormalBlending : THREE.NormalBlending;
  sp.scale.setScalar(size0);
  p.life = p.maxLife = opts.life !== undefined ? opts.life : (kind === 'steam' ? rr(1.7, 2.7) : rr(0.9, 1.6));
  p.age = 0; p.kind = kind; p.size0 = size0;
  p.vel = new THREE.Vector3(rr(-0.18, 0.18) * (kind === 'steam' ? 0.5 : 1.25), opts.rise !== undefined ? opts.rise : (kind === 'steam' ? rr(0.26, 0.5) : rr(0.16, 0.45)), rr(-0.18, 0.18) * (kind === 'steam' ? 0.5 : 1.25));
  if (kind === 'flour' && opts.spread) { p.vel.x *= opts.spread; p.vel.z *= opts.spread; p.vel.y *= 0.7; }
  p.sway = rr(0.08, 0.25); p.phase = rr(0, TAU);
  p.opacity = opts.opacity !== undefined ? opts.opacity : (kind === 'steam' ? rr(0.2, 0.36) : rr(0.42, 0.65));
  p.grow = kind === 'steam' ? rr(0.8, 1.5) : rr(1.0, 1.8);
}

function spawnSparks(ctx, count, origin) {
  const fx = ctx.fx; if (!fx) return;
  for (let i = 0; i < count; i++) {
    const p = fx.sparks.find((x) => x.life <= 0); if (!p) break;
    const sp = p.sprite;
    sp.visible = true;
    sp.position.set(origin.x + rr(-0.32, 0.32), origin.y + rr(-0.1, 0.24), origin.z + rr(0.02, 0.2));
    sp.material.color.set(rnd() > 0.35 ? 0xffc06a : 0xffe4ad);
    sp.scale.setScalar(rr(0.035, 0.095));
    p.life = p.maxLife = rr(0.7, 1.8); p.age = 0; p.kind = 'spark';
    p.vel = new THREE.Vector3(rr(-0.65, 0.65), rr(0.5, 1.9), rr(-0.1, 0.6));
    p.sway = rr(0.12, 0.45); p.phase = rr(0, TAU); p.opacity = rr(0.7, 1); p.size0 = sp.scale.x;
  }
}

function spawnHearts(ctx, count, origin) {
  const fx = ctx.fx; if (!fx) return;
  for (let i = 0; i < count; i++) {
    const p = fx.hearts.find((x) => x.life <= 0); if (!p) break;
    const sp = p.sprite;
    sp.visible = true; sp.position.set(origin.x + rr(-0.2, 0.16), origin.y + rr(-0.02, 0.15), origin.z + rr(-0.08, 0.14));
    sp.scale.setScalar(rr(0.12, 0.2)); sp.material.rotation = rr(-0.3, 0.3); sp.material.color.set(rnd() > 0.5 ? 0xffffff : 0xffd8c4);
    p.life = p.maxLife = rr(1.2, 2.0); p.age = 0; p.kind = 'heart';
    p.vel = new THREE.Vector3(rr(-0.1, 0.16), rr(0.34, 0.62), rr(-0.04, 0.14));
    p.sway = rr(0.12, 0.28); p.phase = rr(0, TAU); p.opacity = 0.95; p.size0 = sp.scale.x;
  }
}

function spawnNotes(ctx, count, origin) {
  const fx = ctx.fx; if (!fx) return;
  for (let i = 0; i < count; i++) {
    const p = fx.notes.find((x) => x.life <= 0); if (!p) break;
    const sp = p.sprite; sp.visible = true;
    sp.position.set(origin.x + rr(-0.08, 0.12), origin.y + rr(0, 0.14), origin.z + rr(-0.1, 0.1));
    sp.scale.setScalar(rr(0.15, 0.24)); sp.material.rotation = rr(-0.2, 0.25); sp.material.color.set(rnd() > 0.5 ? 0xffe3ae : 0xffc983);
    p.life = p.maxLife = rr(1.6, 2.8); p.age = 0; p.kind = 'note';
    p.vel = new THREE.Vector3(rr(0.06, 0.22), rr(0.3, 0.52), rr(-0.03, 0.1));
    p.sway = rr(0.16, 0.3); p.phase = rr(0, TAU); p.opacity = 0.9; p.size0 = sp.scale.x;
  }
}

/* ---------- Экспорт построителей и спавнеров ---------- */
export { buildRoom, buildOven, setupLights, setupFx, spawnPuff, spawnSparks, spawnHearts, spawnNotes };
