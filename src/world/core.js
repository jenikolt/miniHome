// ============================================================
//  world/core.js — ядро: помощники, материалы, свет и сборка
//  Общие для модулей мира константы/функции, makeMaterials(),
//  applyLighting(), кадрирование и createWorld().
// ============================================================
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { createTextures } from '../textures.js';
import { buildRoom, buildOven, setupLights, setupFx, spawnPuff, spawnSparks, spawnHearts, spawnNotes } from './room-atmosphere.js';
import { buildHutch, buildTable, buildDecor, updateFx, updateWorld } from './furnishings.js';
import { createCatPetting } from './cat-petting.js';

/* ---------- Общие константы и геометрические помощники ---------- */
const TAU = Math.PI * 2;
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const lerp = (a, b, t) => a + (b - a) * t;
const damp = (cur, target, lambda, dt) => cur + (target - cur) * (1 - Math.exp(-lambda * dt));
const smoothstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rnd = mulberry32(1987);
const rr = (a, b) => a + (b - a) * rnd();

/* ---------- Геометрические помощники ---------- */
function rbox(w, h, d, r, mat, segments = 2) {
  const rad = Math.max(0.002, Math.min(r, w * 0.48, h * 0.48, d * 0.48));
  const mesh = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, segments, rad), mat);
  mesh.castShadow = true; mesh.receiveShadow = true;
  return mesh;
}
function box(w, h, d, mat) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  mesh.castShadow = true; mesh.receiveShadow = true;
  return mesh;
}
function cyl(rt, rb, h, mat, seg = 20, open = false) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg, 1, open), mat);
  mesh.castShadow = true; mesh.receiveShadow = true;
  return mesh;
}
function ball(r, mat, wSeg = 20, hSeg = 14) {
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(r, wSeg, hSeg), mat);
  mesh.castShadow = true; mesh.receiveShadow = true;
  return mesh;
}
function torus(r, tube, mat, radSeg = 10, tubSeg = 28, arc = TAU) {
  const mesh = new THREE.Mesh(new THREE.TorusGeometry(r, tube, radSeg, tubSeg, arc), mat);
  mesh.castShadow = true; mesh.receiveShadow = true;
  return mesh;
}
function place(obj, x, y, z) { obj.position.set(x, y, z); return obj; }
function group(x = 0, y = 0, z = 0) { const g = new THREE.Group(); g.position.set(x, y, z); return g; }
function markInteractive(id, root) { root.traverse((o) => { o.userData.__interactive = id; }); return root; }
function setShadows(obj, cast = true, receive = true) {
  obj.traverse((o) => { if (o.isMesh) { o.castShadow = cast; o.receiveShadow = receive; } });
  return obj;
}
function prop(fn, opts = {}) {
  try { return fn(opts); } catch (err) { console.warn('Не удалось собрать пропс:', err); return new THREE.Group(); }
}

/* ---------- Canvas-текстуры для частиц и мелких деталей ---------- */
function makeCanvasTexture(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); draw(g, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true;
  return t;
}
function makeParticleTextures() {
  const glow = makeCanvasTexture(128, 128, (g, w) => {
    const gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,247,228,.82)');
    gr.addColorStop(0.6, 'rgba(255,226,180,.25)'); gr.addColorStop(1, 'rgba(255,220,170,0)');
    g.fillStyle = gr; g.fillRect(0, 0, w, w);
  });
  const flame = makeCanvasTexture(128, 256, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    const drawFlame = (sx, sy, scale, a) => {
      g.save(); g.translate(w / 2, h * 0.92); g.scale(scale, scale);
      const grad = g.createLinearGradient(0, 0, 0, -h * 0.84);
      grad.addColorStop(0, 'rgba(255,248,208,' + a + ')');
      grad.addColorStop(0.22, 'rgba(255,214,112,' + a + ')');
      grad.addColorStop(0.55, 'rgba(255,132,38,' + (a * 0.92) + ')');
      grad.addColorStop(0.86, 'rgba(205,52,12,' + (a * 0.42) + ')');
      grad.addColorStop(1, 'rgba(130,24,5,0)');
      g.fillStyle = grad;
      g.beginPath(); g.moveTo(0, 0);
      g.bezierCurveTo(-50, -12, -62, -72, -30, -114);
      g.bezierCurveTo(-26, -150, -4, -184, 6, -218);
      g.bezierCurveTo(26, -172, 48, -140, 45, -96);
      g.bezierCurveTo(62, -118, 70, -150, 68, -174);
      g.bezierCurveTo(96, -110, 74, -28, 24, -4);
      g.bezierCurveTo(14, 0, 6, 0, 0, 0); g.closePath(); g.fill();
      g.restore();
    };
    drawFlame(0, 0, 1, 0.95);
    g.globalCompositeOperation = 'lighter';
    drawFlame(0, 0, 0.52, 0.9);
  });
  const steam = makeCanvasTexture(128, 128, (g, w) => {
    g.clearRect(0, 0, w, w);
    for (let i = 0; i < 5; i++) {
      const x = w * (0.35 + 0.3 * Math.sin(i * 2.1 + 0.4)), y = w * (0.4 + 0.2 * Math.cos(i * 1.7));
      const r = w * (0.25 + 0.08 * Math.cos(i * 2.4));
      const gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, 'rgba(255,250,240,.48)'); gr.addColorStop(0.6, 'rgba(255,248,236,.16)'); gr.addColorStop(1, 'rgba(255,248,236,0)');
      g.fillStyle = gr; g.fillRect(0, 0, w, w);
    }
  });
  const heart = makeCanvasTexture(128, 128, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.translate(w / 2, h / 2 - 2); g.scale(1.25, 1.25);
    g.fillStyle = '#f1b39a'; g.strokeStyle = 'rgba(255,244,226,.95)'; g.lineWidth = 4;
    g.beginPath(); g.moveTo(0, 34);
    g.bezierCurveTo(-50, -2, -42, -44, -14, -35); g.bezierCurveTo(-5, -32, 0, -24, 0, -17);
    g.bezierCurveTo(0, -24, 5, -32, 14, -35); g.bezierCurveTo(42, -44, 50, -2, 0, 34);
    g.closePath(); g.fill(); g.stroke();
  });
  const note = makeCanvasTexture(128, 160, (g, w, h) => {
    g.clearRect(0, 0, w, h); g.fillStyle = '#ffe2b4'; g.strokeStyle = '#ffe2b4';
    g.lineWidth = 10; g.lineCap = 'round'; g.lineJoin = 'round';
    g.beginPath(); g.ellipse(44, 116, 24, 16, -0.35, 0, TAU); g.fill();
    g.beginPath(); g.moveTo(66, 109); g.lineTo(66, 28); g.lineTo(106, 16); g.lineTo(106, 90); g.stroke();
    g.beginPath(); g.ellipse(86, 94, 21, 14, -0.35, 0, TAU); g.fill();
  });
  const spark = makeCanvasTexture(64, 64, (g, w) => {
    const gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.2, 'rgba(255,242,200,.95)'); gr.addColorStop(0.5, 'rgba(255,176,74,.5)'); gr.addColorStop(1, 'rgba(255,130,30,0)');
    g.fillStyle = gr; g.fillRect(0, 0, w, w);
  });
  const shaft = makeCanvasTexture(128, 512, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    const vertical = g.createLinearGradient(0, 0, 0, h);
    vertical.addColorStop(0, 'rgba(255,226,176,0)'); vertical.addColorStop(0.16, 'rgba(255,226,176,.5)'); vertical.addColorStop(0.6, 'rgba(255,214,156,.25)'); vertical.addColorStop(1, 'rgba(255,206,144,0)');
    g.fillStyle = vertical; g.fillRect(0, 0, w, h);
    const horizontal = g.createLinearGradient(0, 0, w, 0);
    horizontal.addColorStop(0, 'rgba(0,0,0,1)'); horizontal.addColorStop(0.24, 'rgba(0,0,0,0.08)'); horizontal.addColorStop(0.5, 'rgba(0,0,0,0)'); horizontal.addColorStop(0.76, 'rgba(0,0,0,0.08)'); horizontal.addColorStop(1, 'rgba(0,0,0,1)');
    g.globalCompositeOperation = 'destination-out'; g.fillStyle = horizontal; g.fillRect(0, 0, w, h);
    g.globalCompositeOperation = 'source-over';
    for (let i = 0; i < 42; i++) {
      g.fillStyle = 'rgba(255,244,216,' + (0.015 + rnd() * 0.025) + ')';
      g.fillRect(rnd() * w, rnd() * h, 0.6 + rnd() * 1.3, 18 + rnd() * 50);
    }
  });
  const fireGlow = makeCanvasTexture(256, 256, (g, w) => {
    const gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
    gr.addColorStop(0, 'rgba(255,150,62,.85)'); gr.addColorStop(0.35, 'rgba(255,104,34,.46)'); gr.addColorStop(0.7, 'rgba(180,50,12,.14)'); gr.addColorStop(1, 'rgba(90,20,4,0)');
    g.fillStyle = gr; g.fillRect(0, 0, w, w);
  });
  return { glow, flame, steam, heart, note, spark, shaft, fireGlow };
}

function makeDialTexture() {
  return makeCanvasTexture(256, 256, (g, w) => {
    g.clearRect(0, 0, w, w);
    g.beginPath(); g.arc(w / 2, w / 2, w * 0.48, 0, TAU); g.fillStyle = '#f1e2c4'; g.fill();
    g.lineWidth = 4; g.strokeStyle = '#3a2a1d'; g.stroke();
    g.beginPath(); g.arc(w / 2, w / 2, w * 0.42, 0, TAU); g.strokeStyle = 'rgba(70,45,28,.45)'; g.lineWidth = 2; g.stroke();
    const a0 = Math.PI * 0.75, a1 = Math.PI * 2.25;
    g.beginPath(); g.arc(w / 2, w / 2, w * 0.34, a0 + (a1 - a0) * 0.68, a1); g.strokeStyle = '#b55332'; g.lineWidth = 9; g.stroke();
    for (let i = 0; i <= 24; i++) {
      const a = a0 + (a1 - a0) * i / 24; const maj = i % 4 === 0;
      const r1 = w * (maj ? 0.30 : 0.34), r2 = w * 0.40;
      g.beginPath(); g.moveTo(w / 2 + Math.cos(a) * r1, w / 2 + Math.sin(a) * r1); g.lineTo(w / 2 + Math.cos(a) * r2, w / 2 + Math.sin(a) * r2);
      g.strokeStyle = '#3b2a1e'; g.lineWidth = maj ? 4.5 : 2.5; g.stroke();
    }
    g.fillStyle = '#3b2a1e'; g.font = '700 25px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('°C', w / 2, w * 0.6);
    g.font = '600 15px Georgia, serif'; g.fillStyle = 'rgba(59,42,30,.78)';
    g.fillText('ТЕМП.', w / 2, w * 0.37);
  });
}

/* ---------- Материалы сцены ---------- */
function makeMaterials(T) {
  const fallback = {
    woodFloor: 0x6d4730, woodTable: 0xc7a070, woodDark: 0x3a2417, plaster: 0xe9d6b7,
    brick: 0x98513a, stone: 0x9d8870, gingham: 0xb76243, linen: 0xe8d8bc,
    burlap: 0xb49870, wicker: 0xa57a45,
  };

  function cloneTex(src, rx, ry, rot, clampEdge) {
    if (!src) return null;
    const t = src.clone();
    t.wrapS = clampEdge ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
    t.wrapT = clampEdge ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
    t.repeat.set(rx, ry); t.rotation = rot || 0;
    t.anisotropy = 8; t.needsUpdate = true;
    return t;
  }

  function surf(name, rx = 1, ry = 1, opts = {}) {
    const e = T[name];
    const isTile = e && e.map;
    const isSingle = e && e.isTexture;
    const mat = new THREE.MeshStandardMaterial({
      color: opts.tint !== undefined ? opts.tint : (e ? 0xffffff : (fallback[name] || 0xffffff)),
      roughness: opts.roughness !== undefined ? opts.roughness : 0.84,
      metalness: opts.metalness !== undefined ? opts.metalness : 0,
      side: opts.side !== undefined ? opts.side : THREE.FrontSide,
    });
    if (opts.envMapIntensity !== undefined) mat.envMapIntensity = opts.envMapIntensity;
    if (opts.transparent) { mat.transparent = true; mat.opacity = opts.opacity !== undefined ? opts.opacity : 1; }
    if (isTile) {
      mat.map = cloneTex(e.map, rx, ry, opts.rotation || 0, false);
      if (e.bumpMap) { mat.bumpMap = cloneTex(e.bumpMap, rx, ry, opts.rotation || 0, false); mat.bumpScale = opts.bumpScale !== undefined ? opts.bumpScale : 0.03; }
    } else if (isSingle) {
      mat.map = cloneTex(e, rx, ry, opts.rotation || 0, opts.clamp !== false);
    }
    return mat;
  }

  function singleMat(name, opts = {}) {
    const e = T[name];
    const map = e && e.isTexture ? e : (e && e.map) || null;
    const p = {
      color: opts.color !== undefined ? opts.color : 0xffffff,
      transparent: opts.transparent !== undefined ? opts.transparent : false,
      opacity: opts.opacity !== undefined ? opts.opacity : 1,
      side: opts.side !== undefined ? opts.side : THREE.FrontSide,
      alphaTest: opts.alphaTest || 0,
      toneMapped: opts.toneMapped !== undefined ? opts.toneMapped : false,
      depthWrite: opts.depthWrite !== undefined ? opts.depthWrite : true,
      blending: opts.blending !== undefined ? opts.blending : THREE.NormalBlending,
    };
    if (map) p.map = map;
    if (opts.basic) return new THREE.MeshBasicMaterial(p);
    return new THREE.MeshStandardMaterial(Object.assign({}, p, { roughness: opts.roughness !== undefined ? opts.roughness : 0.9, metalness: 0 }));
  }

  function std(color, roughness = 0.7, metalness = 0, extra = {}) {
    return new THREE.MeshStandardMaterial(Object.assign({ color, roughness, metalness }, extra));
  }

  const M = {
    woodFloor: surf('woodFloor', 2.3, 2.0, { roughness: 0.72, bumpScale: 0.035 }),
    woodTable: surf('woodTable', 1.7, 1.05, { roughness: 0.64, bumpScale: 0.028 }),
    woodDark: surf('woodDark', 1.9, 1.9, { roughness: 0.74, bumpScale: 0.032 }),
    woodHoney: surf('woodTable', 2.1, 2.1, { tint: 0xd9b281, roughness: 0.72, bumpScale: 0.028 }),
    woodWarm: surf('woodDark', 1.4, 1.4, { tint: 0xe2b98b, roughness: 0.7, bumpScale: 0.028 }),
    plaster: surf('plaster', 2.0, 1.35, { roughness: 0.96, bumpScale: 0.028 }),
    plasterSage: surf('plaster', 1.5, 1.15, { tint: 0x9fae89, roughness: 0.96, bumpScale: 0.032 }),
    brick: surf('brick', 1.45, 0.95, { roughness: 0.92, bumpScale: 0.05 }),
    stone: surf('stone', 1.35, 0.95, { roughness: 0.9, bumpScale: 0.045 }),
    stoneLight: surf('stone', 1.0, 0.7, { tint: 0xf1e2ca, roughness: 0.86, bumpScale: 0.035 }),
    sageWood: surf('woodTable', 4.2, 0.75, { tint: 0x91a084, roughness: 0.82, bumpScale: 0.02 }),
    sageWoodDark: surf('woodTable', 4.2, 0.75, { tint: 0x7c8c72, roughness: 0.84, bumpScale: 0.02 }),
    linen: surf('linen', 2.3, 2.3, { tint: 0xfff5e2, roughness: 0.96, bumpScale: 0.022, side: THREE.DoubleSide }),
    gingham: surf('gingham', 2.5, 2.5, { roughness: 0.94, bumpScale: 0.02, side: THREE.DoubleSide }),
    ginghamSoft: surf('gingham', 1.5, 1.5, { tint: 0xfff0dc, roughness: 0.95, bumpScale: 0.016, side: THREE.DoubleSide }),
    burlap: surf('burlap', 2.4, 2.4, { tint: 0xe4cba7, roughness: 1, bumpScale: 0.03 }),
    wicker: surf('wicker', 1.4, 1.4, { roughness: 0.88, bumpScale: 0.04 }),

    iron: std(0x282521, 0.56, 0.68, { envMapIntensity: 0.75 }),
    ironSoft: std(0x39322c, 0.64, 0.52, { envMapIntensity: 0.7 }),
    ironRim: std(0x4d443b, 0.48, 0.72, { envMapIntensity: 0.85 }),
    brass: std(0xc69a58, 0.28, 0.9, { envMapIntensity: 1.15 }),
    brassDark: std(0x8d6936, 0.36, 0.85, { envMapIntensity: 1.0 }),
    copper: std(0xb96b45, 0.28, 0.93, { envMapIntensity: 1.2 }),
    steel: std(0xa9a79f, 0.38, 0.82, { envMapIntensity: 0.95 }),
    steelDark: std(0x5e5b56, 0.45, 0.8, { envMapIntensity: 0.85 }),
    ceramicCream: std(0xeee0c6, 0.3, 0.0, { envMapIntensity: 0.75 }),
    ceramicSage: std(0x869676, 0.32, 0.0, { envMapIntensity: 0.7 }),
    ceramicRust: std(0xb66646, 0.34, 0.0, { envMapIntensity: 0.7 }),
    ceramicBlue: std(0x6c8589, 0.32, 0.0, { envMapIntensity: 0.75 }),
    terracotta: std(0xb16343, 0.82, 0.0),
    paper: std(0xf1e4cb, 0.93, 0.0),
    paperDark: std(0xd8c19b, 0.94, 0.0),
    wax: std(0xf1e0c3, 0.52, 0.0),
    leaf: std(0x5f7b53, 0.8, 0.0),
    leafLight: std(0x8aa066, 0.82, 0.0),
    stem: std(0x74603f, 0.85, 0.0),
    soil: std(0x38271c, 1.0, 0.0),
    soot: std(0x161210, 0.98, 0.0),
    black: std(0x0d0b09, 0.9, 0.0),
    white: std(0xf4eee2, 0.55, 0.0),
    creamEnamel: std(0xeadcc3, 0.42, 0.08, { envMapIntensity: 0.8 }),
    sageEnamel: std(0x77866a, 0.44, 0.08, { envMapIntensity: 0.8 }),
    rustEnamel: std(0xaf5d3f, 0.42, 0.08, { envMapIntensity: 0.8 }),
    doormat: std(0x5a4030, 0.98, 0.0),
    rope: std(0xbf9f70, 0.96, 0.0),
    candleFlame: new THREE.MeshBasicMaterial({ color: 0xffc46b, toneMapped: false }),
    bulbWarm: new THREE.MeshBasicMaterial({ color: 0xffdfaa, toneMapped: false }),
    fairy: new THREE.MeshBasicMaterial({ color: 0xffd08a, toneMapped: false, transparent: true, opacity: 0.9 }),
    glass: new THREE.MeshPhysicalMaterial({
      color: 0xc9d9d7, roughness: 0.07, metalness: 0.0, transparent: true, opacity: 0.22,
      envMapIntensity: 1.5, side: THREE.DoubleSide, depthWrite: false, clearcoat: 0.6, clearcoatRoughness: 0.08,
    }),
    glassWarm: new THREE.MeshPhysicalMaterial({
      color: 0xe8d3ae, roughness: 0.06, metalness: 0.0, transparent: true, opacity: 0.18,
      envMapIntensity: 1.4, side: THREE.DoubleSide, depthWrite: false,
    }),
  };

  M.singleMat = singleMat;
  M.surf = surf;
  M.cloneTex = cloneTex;
  M.label = (key, opts = {}) => {
    const map = T.labels && T.labels[key] ? T.labels[key] : null;
    return new THREE.MeshStandardMaterial({ map, color: 0xffffff, roughness: 0.9, metalness: 0, transparent: !!opts.transparent });
  };
  return M;
}

function registerInteractive(ctx, id, rootObj) {
  let rec = ctx.interactives.get(id);
  if (!rec) { rec = { id, roots: [] }; ctx.interactives.set(id, rec); }
  rec.roots.push(rootObj);
  markInteractive(id, rootObj);
  return rec;
}

function addProp(parent, factory, opts, x, y, z, ry = 0, scale = 1, rx = 0, rz = 0) {
  try {
    const g = factory(opts || {});
    g.position.set(x, y, z); g.rotation.set(rx, ry, rz);
    if (scale !== 1) g.scale.setScalar(scale);
    parent.add(g); return g;
  } catch (err) { console.warn('Пропс не добавлен:', err); return null; }
}

/* ============================================================
/*  Анимации мира и применение света                            */
/* ============================================================ */
function applyLighting(ctx, night, ck, firePower, openK, t) {
  const Lg = ctx.lights; if (!Lg) return;
  const C = Lg.col;
  const st = ctx.state;
  const ceiling = smoothstep(0, 1, st.ceilingLevel);
  const bounce = lerp(0.35, 1, ceiling);
  const curtainSun = 1 - 0.58 * ck;
  Lg.sun.intensity = lerp(2.25, 0.4, night) * curtainSun;
  Lg.sun.color.copy(C.sunE).lerp(C.sunN, night);
  Lg.hemi.intensity = lerp(0.46, 0.2, night) * bounce;
  Lg.hemi.color.copy(C.hemiSkyE).lerp(C.hemiSkyN, night);
  Lg.hemi.groundColor.copy(C.hemiGroundE).lerp(C.hemiGroundN, night);
  Lg.ambient.intensity = lerp(0.11, 0.045, night) * bounce;
  Lg.fill.intensity = lerp(0.28, 0.1, night) * (1 - 0.15 * ck) * bounce;
  Lg.winFill.intensity = lerp(7.0, 1.8, night) * (1 - 0.52 * ck);
  Lg.winFill.color.copy(C.winE).lerp(C.winN, night);
  Lg.ovenLight.intensity = lerp(32, lerp(21, 30, night), ceiling) * lerp(0.13, 1, openK) * firePower;
  const shadow = Lg.ovenLight.shadow;
  shadow.intensity = 0.95 * (1 - ceiling);
  // Обновляем шесть граней карты только при движении предметов в свете печи.
  if (shadow.intensity > 0 && (Math.abs(st.doorAngle - st.doorTarget) > 0.001 ||
      st.rolling || ctx.dough.rollT > 0.001 || ctx.catPetting?.root.visible ||
      Math.abs(st.curtain - st.curtainTarget) > 0.001)) shadow.needsUpdate = true;
  Lg.mainLight.intensity = lerp(10, 28, night) * ceiling;
  Lg.secondLight.intensity = lerp(6.5, 18, night) * ceiling;
  Lg.shelfFill.intensity = lerp(3.8, 7.2, night) * lerp(0.08, 1, ceiling);
  Lg.leftFill.intensity = lerp(2.8, 4.8, night) * ceiling;
  ctx.scene.environmentIntensity = lerp(0.27, 0.12, night) * bounce;
  ctx.windowMats.dusk.opacity = 1 - night;
  ctx.windowMats.night.opacity = night;
  ctx.windowGlowMat.opacity = (0.07 + 0.09 * night) * (1 - 0.6 * ck);
  for (const b of ctx.beams) b.mat.opacity = b.baseOpacity * (1 - 0.8 * night) * (1 - 0.68 * ck) * (0.92 + 0.08 * Math.sin(t * 0.6));
  ctx.dust.mat.opacity = 0.5 * (1 - 0.42 * night) * (1 - 0.35 * ck);
  const glow = ceiling * lerp(0.26, 0.5, night) * (0.9 + 0.1 * Math.sin(t * 2.2));
  for (const lamp of ctx.lamps) {
    lamp.bulbMat.emissiveIntensity = ceiling;
    lamp.glowMat.opacity = glow;
  }
  if (ctx.fairy) {
    ctx.fairy.mat.opacity = lerp(0.36, 0.96, night);
    ctx.fairy.glowMat.opacity = lerp(0.055, 0.42, night) * (0.86 + 0.14 * Math.sin(t * 2.4));
    const tw = lerp(0.58, 1.0, night);
    ctx.fairy.mat.color.setRGB(1.0 * tw, 0.78 * tw, 0.5 * tw);
  }
}

/* ============================================================
/*  Кадрирование, API и сборка мира                             */
/* ============================================================ */
function homeStateFor(w, h) {
  const aspect = w / Math.max(1, h);
  if (aspect < 0.72) return { theta: 0.54, phi: 1.04, radius: 32.0, fov: 44, target: new THREE.Vector3(-0.08, 1.98, -0.45) };
  if (aspect < 1.15) return { theta: 0.58, phi: 1.08, radius: 22.2, fov: 36, target: new THREE.Vector3(0.15, 2.3, -0.28) };
  return { theta: 0.605, phi: 1.1, radius: 18.7, fov: 30, target: new THREE.Vector3(0.15, 2.42, -0.22) };
}
function sphPosition(s) {
  const r = s.radius, sp = Math.sin(s.phi);
  return new THREE.Vector3(s.target.x + r * sp * Math.sin(s.theta), s.target.y + r * Math.cos(s.phi), s.target.z + r * sp * Math.cos(s.theta));
}

export function createWorld({ canvas, reducedMotion = false }) {
  const mobile = window.matchMedia('(pointer: coarse)').matches;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !mobile, alpha: true, powerPreference: mobile ? 'default' : 'high-performance' });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.94;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.setClearColor(0x000000, 0);

  let T = {};
  try { T = createTextures(mobile ? 512 : 1024); } catch (err) { console.error('Не удалось создать процедурные текстуры:', err); }
  const M = makeMaterials(T);
  const P = makeParticleTextures();

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  try {
    const envScene = new RoomEnvironment();
    const envRT = pmrem.fromScene(envScene, 0.04);
    scene.environment = envRT.texture;
  } catch (err) { console.warn('Окружение не создано:', err); }
  pmrem.dispose();
  scene.environmentIntensity = 0.27;

  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 150);
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true; controls.dampingFactor = 0.07;
  controls.enablePan = false; controls.rotateSpeed = 0.52; controls.zoomSpeed = 0.7;
  controls.minDistance = 5.0; controls.maxDistance = 30;
  controls.minPolarAngle = 0.66; controls.maxPolarAngle = 1.42;
  controls.minAzimuthAngle = 0.04; controls.maxAzimuthAngle = 1.16;
  controls.target.set(0.15, 2.42, -0.22);
  controls.touches = { ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_PAN };

  const state = {
    time: 'evening', night: 0, curtain: 0, curtainTarget: 0, ceilingOn: true, ceilingLevel: 1,
    doorAngle: -1.92, doorTarget: -1.92, doorOpen: true,
    temp: 220, tempTarget: 220, stokePulse: 0,
    rolling: false, flatTarget: 0,
    catPatPulse: 0, catZone: 'head', catPetCount: 0, bellAnim: 0, radioOn: false, noteAcc: 0,
  };
  const ctx = {
    THREE, scene, camera, controls, canvas, renderer, root: group(),
    textures: T, materials: M, particles: P, reducedMotion, mobile, state,
    anchors: {}, interactives: new Map(), userMoved: false, fly: null,
  };
  ctx.root.name = 'Teply Ugol — world';
  scene.add(ctx.root);

  buildRoom(ctx);
  buildOven(ctx);
  buildHutch(ctx);
  buildTable(ctx);
  buildDecor(ctx);
  try { ctx.catPetting = createCatPetting(ctx); } catch (err) { console.warn('Не удалось собрать интерактив с кошкой:', err); }
  setupFx(ctx);
  setupLights(ctx);

  const pickRoots = [];
  for (const rec of ctx.interactives.values()) for (const r of rec.roots) pickRoots.push(r);
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();

  function pick(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(pickRoots, true);
    for (const hit of hits) {
      let o = hit.object;
      while (o) {
        if (o.userData && o.userData.__interactive) return o.userData.__interactive;
        o = o.parent;
      }
    }
    return null;
  }

  const getSize = () => ({ w: canvas.clientWidth || window.innerWidth || 1280, h: canvas.clientHeight || window.innerHeight || 800 });
  function applyHomeNow() {
    const { w, h } = getSize();
    const hs = homeStateFor(w, h);
    camera.aspect = w / h; camera.fov = hs.fov; camera.updateProjectionMatrix();
    camera.position.copy(sphPosition(hs)); controls.target.copy(hs.target);
    controls.maxDistance = hs.radius * 1.55; controls.enabled = true;
    controls.update();
    ctx.fly = null; ctx.userMoved = false;
  }

  function resize() {
    const { w, h } = getSize();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 2));
    renderer.setSize(w, h, false);
    const hs = homeStateFor(w, h);
    camera.aspect = w / h; controls.maxDistance = hs.radius * 1.55;
    if (!ctx.userMoved && !ctx.fly) {
      applyHomeNow();
    } else {
      camera.updateProjectionMatrix();
    }
    return { w, h };
  }

  const FOCUS = {
    oven: { target: [-3.24, 1.99, -3.24], theta: 0.23, phi: 1.26, radius: 9.1, fov: 31 },
    dough: { target: [0.86, 1.58, 0.68], theta: 0.32, phi: 0.9, radius: 8.3, fov: 31 },
    display: { target: [2.62, 2.64, -4.3], theta: 0.34, phi: 1.08, radius: 10.6, fov: 31 },
    window: { target: [-5.12, 2.45, -1.2], theta: 1.0, phi: 1.15, radius: 9.3, fov: 33 },
    cat: { target: [-5.36, 1.73, -1.62], theta: 1.03, phi: 1.02, radius: 5.6, fov: 15 },
    radio: { target: [-5.3, 1.93, 1.43], theta: 1.05, phi: 1.08, radius: 6.1, fov: 31 },
    bell: { target: [2.22, 1.56, 1.22], theta: 0.36, phi: 0.95, radius: 6.2, fov: 31 },
  };

  function flyTo(targetState, durMs = 1150) {
    const fromPos = camera.position.clone();
    const fromTarget = controls.target.clone();
    const toPos = sphPosition(targetState);
    ctx.fly = { t0: performance.now(), durMs, fromPos, toPos, fromTarget, toTarget: targetState.target.clone(), fromFov: camera.fov, toFov: targetState.fov };
    controls.enabled = false;
  }

  function focusOn(id, sheetHeight = 0) {
    const f = FOCUS[id]; if (!f) return false;
    const { w, h } = getSize(); const aspect = w / Math.max(1, h);
    const hs = homeStateFor(w, h);
    const scale = clamp(hs.radius / 19.35, 1, 1.68);
    let radius = f.radius * scale;
    const target = new THREE.Vector3(f.target[0], f.target[1], f.target[2]);
    const half = THREE.MathUtils.degToRad(f.fov / 2);
    // На телефоне обе камеры должны поместиться между шапкой и карточкой.
    if (sheetHeight) {
      const top = 60, bottom = h - sheetHeight - 10;
      const viewScale = 2 * Math.tan(half) / h;
      radius = Math.max(radius, 3.65 / ((bottom - top) * viewScale));
      target.y -= (h - top - bottom) * 0.5 * radius * viewScale;
    } else if (aspect > 1.08) {
      const visW = 2 * radius * Math.tan(half) * aspect;
      const shift = 0.11 * visW;
      target.x += Math.cos(f.theta) * shift; target.z -= Math.sin(f.theta) * shift;
    } else {
      const visH = 2 * radius * Math.tan(half);
      target.y -= (id === 'cat' ? 0.27 : 0.15) * visH;
    }
    ctx.userMoved = true;
    flyTo({ theta: f.theta, phi: f.phi, radius, fov: f.fov, target }, ctx.reducedMotion ? 1 : 1180);
    return true;
  }

  function resetView(immediate = false) {
    const { w, h } = getSize();
    const hs = homeStateFor(w, h);
    ctx.userMoved = false;
    if (immediate) { applyHomeNow(); return; }
    flyTo(hs, ctx.reducedMotion ? 1 : 1150);
  }

  controls.addEventListener('start', () => { ctx.userMoved = true; });

  /* ---- Действия, доступные интерфейсу ---- */
  // Точки, откуда взлетают сердечки для каждой зоны (локальные координаты кота).
  const CAT_HEART_SPOTS = {
    head: [0.50, 0.58, 0.30], back: [0.10, 0.56, 0.08], neck: [0.36, 0.58, 0.18], chin: [0.54, 0.56, 0.38],
  };
  function heartOrigin(zone) {
    const c = ctx.catData;
    if (!c || !c.group) return new THREE.Vector3(-5.3, 2.03, -1.48);
    const p = CAT_HEART_SPOTS[zone] || CAT_HEART_SPOTS.head;
    c.group.updateWorldMatrix(true, false);
    return c.group.localToWorld(new THREE.Vector3(p[0], p[1], p[2]));
  }

  const api = {
    focusOn, resetView,
    bakeBread() { ctx.oven.baking.start(); },
    getBakePhase() { return ctx.oven.baking.phase; },
    setOvenDoor(open) { state.doorOpen = !!open; state.doorTarget = open ? -1.92 : 0; return state.doorOpen; },
    stokeOven() {
      state.stokePulse = 1; state.tempTarget = 258;
      spawnSparks(ctx, 24, new THREE.Vector3(-3.28, 0.95, -2.95));
      for (let i = 0; i < 3; i++) spawnPuff(ctx, new THREE.Vector3(-3.28 + rr(-0.3, 0.3), 1.25, -2.95), { kind: 'steam', size: rr(0.22, 0.36), opacity: 0.2, life: 1.2 });
      return true;
    },
    setRolling(on) { state.rolling = !!on; if (on) state.flatTarget = 1; return state.rolling; },
    flourPuff() {
      const a = ctx.dough && ctx.dough.flourAnchor ? ctx.dough.flourAnchor : new THREE.Vector3(0.62, 1.66, 0.67);
      for (let i = 0; i < 8; i++) spawnPuff(ctx, new THREE.Vector3(a.x + rr(-0.12, 0.35), a.y + rr(-0.02, 0.08), a.z + rr(-0.14, 0.14)), { kind: 'flour', size: rr(0.16, 0.34), opacity: rr(0.42, 0.68), spread: 1.2 });
      return true;
    },
    setCurtains(closed) { state.curtainTarget = closed ? 1 : 0; return !!closed; },
    petCat(zone = 'head') {
      const z = CAT_HEART_SPOTS[zone] ? zone : 'head';
      state.catPatPulse = 1; state.catZone = z; state.catPetCount = (state.catPetCount || 0) + 1;
      if (ctx.catPetting) ctx.catPetting.pet(z);
      spawnHearts(ctx, 6, heartOrigin(z));
      return z;
    },
    patCat(zone = 'head') { return api.petCat(zone); },
    stopPetting() { if (ctx.catPetting) ctx.catPetting.stop(); state.catPatPulse = 0; return true; },
    getCatState() {
      if (ctx.catPetting) return ctx.catPetting.getState();
      return { zone: state.catZone || 'head', active: null, phase: 'idle', progress: 0, handVisible: false, handOpacity: 0, squint: 0, purr: 0, tailWag: 0, earsFlat: 0, headLift: 0, eyeOpenScale: 0.58, petCount: state.catPetCount || 0 };
    },
    ringBell() {
      state.bellAnim = 1;
      spawnNotes(ctx, 3, new THREE.Vector3(2.28, 1.68, 1.39));
      spawnPuff(ctx, new THREE.Vector3(2.28, 1.64, 1.39), { kind: 'steam', size: 0.09, opacity: 0.15, life: 0.6, rise: 0.2 });
      return true;
    },
    setRadio(on) { state.radioOn = !!on; if (on) state.noteAcc = 0.55; return state.radioOn; },
    toggleCeilingLight() {
      state.ceilingOn = !state.ceilingOn;
      if (!state.ceilingOn) ctx.lights.ovenLight.shadow.needsUpdate = true;
      return state.ceilingOn;
    },
    setTimeOfDay(mode) { state.time = mode === 'night' ? 'night' : 'evening'; return state.time; },
    getTimeOfDay() { return state.time; },
    getOvenTemp() { return Math.round(state.temp); },
    getState() { return { doorOpen: state.doorOpen, rolling: state.rolling, curtainsClosed: state.curtainTarget > 0.5, time: state.time, ceilingOn: state.ceilingOn, radioOn: state.radioOn, temp: Math.round(state.temp), catZone: state.catZone, catPetCount: state.catPetCount || 0 }; },
  };

  function frame(dt, timeSec) {
    const d = Math.min(Math.max(dt, 0.001), 0.05);
    if (ctx.oven.baking.phase === 'baking') ctx.oven.baking.update(performance.now());
    updateWorld(ctx, d, timeSec);
    updateFx(ctx, d, timeSec);
    if (ctx.fly) {
      const f = ctx.fly;
      const u = clamp((performance.now() - f.t0) / f.durMs, 0, 1);
      const e = easeInOut(u);
      camera.position.lerpVectors(f.fromPos, f.toPos, e);
      controls.target.lerpVectors(f.fromTarget, f.toTarget, e);
      camera.fov = lerp(f.fromFov, f.toFov, e); camera.updateProjectionMatrix();
      camera.lookAt(controls.target);
      if (u >= 1) { ctx.fly = null; controls.enabled = true; controls.update(); }
    } else {
      controls.update();
    }
    renderer.render(scene, camera);
  }

  window.addEventListener('resize', resize);
  resize();
  applyHomeNow();
  updateWorld(ctx, 0.016, 0);
  updateFx(ctx, 0.016, 0);
  controls.update();
  renderer.render(scene, camera);

  return {
    scene, camera, renderer, controls, anchors: ctx.anchors,
    pick, frame, resize, api,
    get ctx() { return ctx; },
  };
}


/* ---------- Экспорт общих помощников для модулей мира ---------- */
export { TAU, clamp, lerp, damp, smoothstep, easeInOut, mulberry32, rnd, rr, rbox, box, cyl, ball, torus, place, group, markInteractive, setShadows, prop, makeCanvasTexture, makeParticleTextures, makeDialTexture, makeMaterials, registerInteractive, addProp, applyLighting, homeStateFor, sphPosition };
