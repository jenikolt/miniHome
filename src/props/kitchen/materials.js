/**
 * props/kitchen/materials.js — ленивая фабрика материалов M() и общие
 * строительные хелперы (этикетки, декали, бечёвка, ложка, emblem и пр.).
 * Часть разбиения props-kitchen.js.
 */

import * as THREE from 'three';
import {
  TAU, mulberry32, texture, textureRepeat, material, geometry, addMesh, sphereGeo, torusGeo, drawWheatSprig,
  WOOD_PRESETS, drawWood, woodTex, drawBurlap, drawLinen,
} from './core.js';
import {
  terracottaTex, ceramicSpeckleTex, eggTex, doughTex, copperTex, drawRadioCloth, drawQuilt, drawCushion,
  furBumpTex, catBodyTex, catHeadTex, catTailTex, flourHaloTex, flourSmearTex,
} from './textures-surface.js';
import {
  paperLabelTex, milkLabelTex, clockDialTex, radioDialTex, scaleDialTex, plaqueTex, cookieMapTex,
  apronClothTex, tagTex,
} from './textures-paper.js';

/* ============================================================================
 * 4. МАТЕРИАЛЫ
 * ========================================================================== */

export function texWoodRepeat(kind, mode, rx, ry) {
  const preset = WOOD_PRESETS[kind];
  return textureRepeat('wood-' + kind + '-' + mode, 512, 512, (ctx, w, h) => drawWood(ctx, w, h, preset, mode), rx, ry);
}

export function woodTextures(kind, repeat) {
  if (!repeat) return { map: woodTex(kind, 'map'), bumpMap: woodTex(kind, 'bump') };
  return {
    map: texWoodRepeat(kind, 'map', repeat[0], repeat[1]),
    bumpMap: texWoodRepeat(kind, 'bump', repeat[0], repeat[1]),
  };
}

export let _M = null;

/** Ленивая инициализация всех материалов (первый вызов создаёт canvas-текстуры). */
export function M() {
  if (_M) return _M;

  const std = (params) => new THREE.MeshStandardMaterial(params);
  const phys = (params) => new THREE.MeshPhysicalMaterial(params);

  const wood = (kind, repeat) => material('mat-wood-' + kind + (repeat ? '-r' + repeat.join('x') : ''), () => {
    const tx = woodTextures(kind, repeat);
    return std({ map: tx.map, bumpMap: tx.bumpMap, bumpScale: 0.014, roughness: 0.62, metalness: 0 });
  });

  const ceramic = (name, base, speck) => material('mat-ceramic-' + name, () => phys({
    map: ceramicSpeckleTex('map', base, speck, name),
    bumpMap: ceramicSpeckleTex('bump', base, speck, name),
    bumpScale: 0.006,
    roughness: 0.3,
    metalness: 0,
    clearcoat: 0.6,
    clearcoatRoughness: 0.24,
  }));

  const paper = (label) => material('mat-paper-' + label, () => std({
    map: paperLabelTex(label),
    roughness: 0.86,
    metalness: 0,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  }));

  const decal = (kind, opacity) => material('mat-decal-' + kind + '-' + opacity, () => std({
    map: kind === 'halo' ? flourHaloTex() : flourSmearTex(),
    transparent: true,
    opacity,
    depthWrite: false,
    roughness: 1,
    metalness: 0,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
    side: THREE.DoubleSide,
  }));

  const leaf = (name, color, extra) => material('mat-leaf-' + name, () => std(Object.assign({
    color,
    roughness: 0.58,
    metalness: 0,
    side: THREE.DoubleSide,
  }, extra || {})));

  const furBump = () => {
    const b = furBumpTex();
    return b;
  };

  const furRepeat = (rx, ry) => textureRepeat('cat-fur-bump', 256, 256, (ctx, w, h) => {
    const rng = mulberry32(283);
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 5200; i++) {
      const x = rng() * w;
      const y = rng() * h;
      const len = 4 + rng() * 12;
      const ang = rng() * TAU;
      ctx.strokeStyle = rng() < 0.5 ? 'rgba(255,255,255,0.30)' : 'rgba(0,0,0,0.28)';
      ctx.lineWidth = 0.7 + rng() * 1.1;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
      ctx.stroke();
    }
  }, rx, ry);

  _M = {
    /* --- дерево --- */
    walnut: wood('walnut'),
    walnutFine: wood('walnut', [2, 1]),
    oak: wood('oak'),
    oakFine: wood('oak', [1.5, 1.5]),
    beech: wood('beech'),
    handle: wood('handle'),
    handleFine: wood('handle', [2, 1]),

    /* --- мешковина и ткани --- */
    burlap: material('mat-burlap', () => {
      const map = textureRepeat('burlap-map', 512, 512, (ctx, w, h) => drawBurlap(ctx, w, h, 'map'), 2, 2);
      const bumpMap = textureRepeat('burlap-bump', 512, 512, (ctx, w, h) => drawBurlap(ctx, w, h, 'bump'), 2, 2);
      return std({ map, bumpMap, bumpScale: 0.03, roughness: 0.96, metalness: 0, side: THREE.DoubleSide });
    }),
    burlapRye: material('mat-burlap-rye', () => {
      const map = textureRepeat('burlap-map', 512, 512, (ctx, w, h) => drawBurlap(ctx, w, h, 'map'), 2, 2);
      const bumpMap = textureRepeat('burlap-bump', 512, 512, (ctx, w, h) => drawBurlap(ctx, w, h, 'bump'), 2, 2);
      return std({ map, bumpMap, bumpScale: 0.03, roughness: 0.96, metalness: 0, color: 0xd8c3a2, side: THREE.DoubleSide });
    }),
    burlapLight: material('mat-burlap-light', () => {
      const map = textureRepeat('burlap-map', 512, 512, (ctx, w, h) => drawBurlap(ctx, w, h, 'map'), 2, 2);
      const bumpMap = textureRepeat('burlap-bump', 512, 512, (ctx, w, h) => drawBurlap(ctx, w, h, 'bump'), 2, 2);
      return std({ map, bumpMap, bumpScale: 0.03, roughness: 0.96, metalness: 0, color: 0xfff3dd, side: THREE.DoubleSide });
    }),
    linen: material('mat-linen', () => {
      const map = textureRepeat('linen-map', 256, 256, (ctx, w, h) => drawLinen(ctx, w, h, 'map'), 3, 3);
      const bumpMap = textureRepeat('linen-bump', 256, 256, (ctx, w, h) => drawLinen(ctx, w, h, 'bump'), 3, 3);
      return std({ map, bumpMap, bumpScale: 0.02, roughness: 0.95, metalness: 0, side: THREE.DoubleSide });
    }),
    linenFine: material('mat-linen-fine', () => {
      const map = textureRepeat('linen-map', 256, 256, (ctx, w, h) => drawLinen(ctx, w, h, 'map'), 2, 2);
      const bumpMap = textureRepeat('linen-bump', 256, 256, (ctx, w, h) => drawLinen(ctx, w, h, 'bump'), 2, 2);
      return std({ map, bumpMap, bumpScale: 0.018, roughness: 0.95, metalness: 0, side: THREE.DoubleSide });
    }),
    apronCloth: material('mat-apron-cloth', () => std({
      map: apronClothTex(),
      bumpMap: textureRepeat('linen-bump', 256, 256, (ctx, w, h) => drawLinen(ctx, w, h, 'bump'), 3, 6),
      bumpScale: 0.02,
      roughness: 0.95,
      metalness: 0,
      side: THREE.DoubleSide,
    })),
    linenTerracotta: material('mat-linen-terracotta', () => {
      const map = textureRepeat('linen-map', 256, 256, (ctx, w, h) => drawLinen(ctx, w, h, 'map'), 3, 3);
      const bumpMap = textureRepeat('linen-bump', 256, 256, (ctx, w, h) => drawLinen(ctx, w, h, 'bump'), 3, 3);
      return std({ map, bumpMap, bumpScale: 0.02, roughness: 0.95, metalness: 0, color: 0xb96543, side: THREE.DoubleSide });
    }),
    linenSage: material('mat-linen-sage', () => {
      const map = textureRepeat('linen-map', 256, 256, (ctx, w, h) => drawLinen(ctx, w, h, 'map'), 3, 3);
      const bumpMap = textureRepeat('linen-bump', 256, 256, (ctx, w, h) => drawLinen(ctx, w, h, 'bump'), 3, 3);
      return std({ map, bumpMap, bumpScale: 0.02, roughness: 0.95, metalness: 0, color: 0x8c9872, side: THREE.DoubleSide });
    }),
    quilt: material('mat-quilt', () => {
      const map = textureRepeat('quilt-map', 512, 512, (ctx, w, h) => drawQuilt(ctx, w, h, 'map'), 3, 3);
      const bumpMap = textureRepeat('quilt-bump', 512, 512, (ctx, w, h) => drawQuilt(ctx, w, h, 'bump'), 3, 3);
      return std({ map, bumpMap, bumpScale: 0.035, roughness: 0.92, metalness: 0 });
    }),
    quiltBumpOnly: textureRepeat('quilt-bump', 512, 512, (ctx, w, h) => drawQuilt(ctx, w, h, 'bump'), 3, 3),
    cushion: material('mat-cushion', () => {
      const map = textureRepeat('cushion-map', 256, 256, (ctx, w, h) => drawCushion(ctx, w, h, 'map'), 2, 2);
      const bumpMap = textureRepeat('cushion-bump', 256, 256, (ctx, w, h) => drawCushion(ctx, w, h, 'bump'), 2, 2);
      return std({ map, bumpMap, bumpScale: 0.02, roughness: 0.96, metalness: 0 });
    }),
    cushionPiping: material('mat-cushion-piping', () => std({ color: 0xba8279, roughness: 0.9, metalness: 0 })),
    cushionButton: material('mat-cushion-button', () => std({ color: 0xc48f86, roughness: 0.85, metalness: 0 })),
    radioCloth: material('mat-radio-cloth', () => {
      const map = textureRepeat('radiocloth-map', 256, 256, (ctx, w, h) => drawRadioCloth(ctx, w, h, 'map'), 2.5, 2.5);
      const bumpMap = textureRepeat('radiocloth-bump', 256, 256, (ctx, w, h) => drawRadioCloth(ctx, w, h, 'bump'), 2.5, 2.5);
      return std({ map, bumpMap, bumpScale: 0.03, roughness: 0.9, metalness: 0 });
    }),

    /* --- керамика --- */
    ceramicCream: ceramic('cream', '#f1e6cf', '#8a7455'),
    ceramicWhite: ceramic('white', '#f7f1e4', '#9a8a6a'),
    ceramicSage: ceramic('sage', '#8c9872', '#4d5a3c'),
    ceramicTerracotta: ceramic('terracotta', '#c07856', '#7a442c'),
    ceramicPink: ceramic('pink', '#e6b9b0', '#a0665c'),
    ceramicHoney: ceramic('honey', '#e2c07a', '#8a5a2a'),
    terracotta: material('mat-terracotta', () => std({
      map: terracottaTex('map'),
      bumpMap: terracottaTex('bump'),
      bumpScale: 0.012,
      roughness: 0.86,
      metalness: 0,
    })),
    terracottaLight: material('mat-terracotta-light', () => std({
      map: terracottaTex('map'),
      bumpMap: terracottaTex('bump'),
      bumpScale: 0.012,
      roughness: 0.86,
      metalness: 0,
      color: 0xf2d6c2,
    })),
    terracottaDark: material('mat-terracotta-dark', () => std({
      map: terracottaTex('map'),
      bumpMap: terracottaTex('bump'),
      bumpScale: 0.012,
      roughness: 0.88,
      metalness: 0,
      color: 0xc9a48b,
    })),

    /* --- металлы --- */
    brass: material('mat-brass', () => std({ color: 0xc99a55, metalness: 0.9, roughness: 0.28, metalnessMap: null })),
    brassAged: material('mat-brass-aged', () => std({ color: 0xb08a4e, metalness: 0.86, roughness: 0.42 })),
    brassDark: material('mat-brass-dark', () => std({ color: 0x7d5c32, metalness: 0.82, roughness: 0.5 })),
    copper: material('mat-copper', () => std({
      map: copperTex('map'),
      bumpMap: copperTex('bump'),
      bumpScale: 0.02,
      metalness: 0.9,
      roughness: 0.32,
    })),
    copperInner: material('mat-copper-inner', () => std({
      map: copperTex('map'),
      bumpMap: copperTex('bump'),
      bumpScale: 0.012,
      metalness: 0.92,
      roughness: 0.22,
      color: 0xffe6d6,
    })),
    iron: material('mat-iron', () => std({ color: 0x2d2a27, metalness: 0.65, roughness: 0.55 })),
    steel: material('mat-steel', () => std({ color: 0xcfcbc2, metalness: 0.92, roughness: 0.28 })),
    steelWire: material('mat-steel-wire', () => std({ color: 0xd8d4ca, metalness: 0.92, roughness: 0.24 })),

    /* --- стекло --- */
    glass: material('mat-glass', () => phys({
      color: 0xeaf3ef,
      roughness: 0.06,
      metalness: 0,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
      side: THREE.DoubleSide,
      clearcoat: 1,
      clearcoatRoughness: 0.04,
      ior: 1.5,
      specularIntensity: 1,
    })),
    glassMilk: material('mat-glass-milk', () => phys({
      color: 0xf2f6f2,
      roughness: 0.08,
      metalness: 0,
      transparent: true,
      opacity: 0.26,
      depthWrite: false,
      side: THREE.DoubleSide,
      clearcoat: 1,
      clearcoatRoughness: 0.05,
      ior: 1.5,
      specularIntensity: 1,
    })),
    glassHighlight: material('mat-glass-highlight', () => new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.32,
      depthWrite: false,
      toneMapped: false,
    })),

    /* --- продукты --- */
    flour: material('mat-flour', () => std({ color: 0xf9f3e6, roughness: 0.97, metalness: 0, bumpMap: doughTex('bump'), bumpScale: 0.004 })),
    flourPile: material('mat-flour-pile', () => std({ color: 0xfaf5ea, roughness: 0.98, metalness: 0, bumpMap: doughTex('bump'), bumpScale: 0.006 })),
    dough: material('mat-dough', () => std({
      map: doughTex('map'),
      bumpMap: doughTex('bump'),
      bumpScale: 0.016,
      roughness: 0.58,
      metalness: 0,
    })),
    egg: material('mat-egg', () => std({
      map: eggTex('map'),
      bumpMap: eggTex('bump'),
      bumpScale: 0.006,
      roughness: 0.46,
      metalness: 0,
    })),
    butter: material('mat-butter', () => phys({ color: 0xf4e09a, roughness: 0.36, metalness: 0, clearcoat: 0.3, clearcoatRoughness: 0.4 })),
    butterCut: material('mat-butter-cut', () => std({ color: 0xe3c877, roughness: 0.5, metalness: 0 })),
    honey: material('mat-honey', () => phys({ color: 0xd99a3c, roughness: 0.16, metalness: 0, clearcoat: 0.85, clearcoatRoughness: 0.12, transparent: true, opacity: 0.93 })),
    honeyDark: material('mat-honey-dark', () => std({ color: 0xb87a28, roughness: 0.25, metalness: 0 })),
    cookieSide: material('mat-cookie-side', () => std({ color: 0xc08447, roughness: 0.82, metalness: 0, map: cookieMapTex(), bumpMap: doughTex('bump'), bumpScale: 0.018 })),
    cookieTop: material('mat-cookie-top', () => std({ map: cookieMapTex(), roughness: 0.8, metalness: 0, bumpMap: doughTex('bump'), bumpScale: 0.02 })),
    cookiePlain: material('mat-cookie-plain', () => std({ color: 0xd29a58, roughness: 0.82, metalness: 0, bumpMap: doughTex('bump'), bumpScale: 0.02 })),
    chocolate: material('mat-chocolate', () => std({ color: 0x4a2c1c, roughness: 0.42, metalness: 0 })),
    cinnamonStick: material('mat-cinnamon-stick', () => std({ color: 0x8a5230, roughness: 0.85, metalness: 0, bumpMap: woodTex('walnut', 'bump'), bumpScale: 0.02 })),
    oatFlake: material('mat-oat-flake', () => std({ color: 0xe4cf9f, roughness: 0.9, metalness: 0 })),

    /* --- бумага и таблички --- */
    paper: {
      flour: paper('flour'),
      rye: paper('rye'),
      sugar: paper('sugar'),
      cinnamon: paper('cinnamon'),
      oats: paper('oats'),
      cookies: paper('cookies'),
      honey: paper('honey'),
    },
    milkLabel: material('mat-milk-label', () => std({
      map: milkLabelTex(),
      roughness: 0.82,
      metalness: 0,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })),
    tag: material('mat-tag', () => std({
      map: tagTex(),
      roughness: 0.9,
      metalness: 0,
      side: THREE.DoubleSide,
    })),
    plaque: material('mat-plaque', () => std({
      map: plaqueTex(),
      roughness: 0.4,
      metalness: 0.65,
    })),
    cork: material('mat-cork', () => std({
      map: ceramicSpeckleTex('map', '#b98f5e', '#7a5632', 'cream'),
      bumpMap: ceramicSpeckleTex('bump', '#b98f5e', '#7a5632', 'cream'),
      bumpScale: 0.03,
      roughness: 0.95,
      metalness: 0,
      color: 0xd9b98e,
    })),

    /* --- свеча, огонь, фитиль --- */
    wax: material('mat-wax', () => std({ color: 0xf2e4c9, roughness: 0.42, metalness: 0 })),
    wick: material('mat-wick', () => std({ color: 0x2b211a, roughness: 0.9, metalness: 0 })),
    flame: material('mat-flame', () => new THREE.MeshBasicMaterial({ color: 0xffb347, transparent: true, opacity: 0.92, depthWrite: false, toneMapped: false })),
    flameCore: material('mat-flame-core', () => new THREE.MeshBasicMaterial({ color: 0xfff0b0, toneMapped: false })),

    /* --- растения --- */
    leafGreen: leaf('green', 0x5f8a4a, { roughness: 0.5 }),
    leafLight: leaf('light', 0x7da25a, { roughness: 0.52 }),
    leafDark: leaf('dark', 0x477540, { roughness: 0.5 }),
    leafBasil: leaf('basil', 0x5c8a48, { roughness: 0.42 }),
    leafLavender: leaf('lavender-leaf', 0x8a9a7c, { roughness: 0.72 }),
    leafIvy: leaf('ivy', 0x4f7a4a, { roughness: 0.44 }),
    leafDried: leaf('dried', 0x8b9068, { roughness: 0.86 }),
    leafDriedBrown: leaf('dried-brown', 0x9c8a60, { roughness: 0.88 }),
    stemGreen: material('mat-stem-green', () => std({ color: 0x6f8a4f, roughness: 0.8, metalness: 0 })),
    stemLavender: material('mat-stem-lavender', () => std({ color: 0x7d8c6a, roughness: 0.82, metalness: 0 })),
    stemIvy: material('mat-stem-ivy', () => std({ color: 0x5a7040, roughness: 0.8, metalness: 0 })),
    stemDried: material('mat-stem-dried', () => std({ color: 0x8b6f4a, roughness: 0.9, metalness: 0 })),
    stemWheat: material('mat-stem-wheat', () => std({ color: 0xc2a060, roughness: 0.85, metalness: 0 })),
    lavenderFlower: material('mat-lavender-flower', () => std({ color: 0x8e7bb5, roughness: 0.78, metalness: 0 })),
    lavenderFlowerLight: material('mat-lavender-flower-light', () => std({ color: 0xa896cc, roughness: 0.78, metalness: 0 })),
    lavenderFlowerDark: material('mat-lavender-flower-dark', () => std({ color: 0x7563a0, roughness: 0.78, metalness: 0 })),
    driedFlower: material('mat-dried-flower', () => std({ color: 0x9a86a8, roughness: 0.86, metalness: 0 })),
    wheatGrain: material('mat-wheat-grain', () => std({ color: 0xd9b46b, roughness: 0.7, metalness: 0 })),
    wheatGrainDark: material('mat-wheat-grain-dark', () => std({ color: 0xbd9250, roughness: 0.72, metalness: 0 })),
    wheatAwn: material('mat-wheat-awn', () => std({ color: 0xc9a45a, roughness: 0.8, metalness: 0 })),
    soil: material('mat-soil', () => std({ color: 0x5a4030, roughness: 1, metalness: 0, map: terracottaTex('map'), bumpMap: terracottaTex('bump'), bumpScale: 0.03 })),
    leafSage: leaf('sage-leaf', 0x7e8a63, { roughness: 0.8 }),
    leafSageLight: leaf('sage-leaf-light', 0x99a37f, { roughness: 0.82 }),

    /* --- кошка --- */
    catBody: material('mat-cat-body', () => std({
      map: catBodyTex(),
      bumpMap: furRepeat(3, 2),
      bumpScale: 0.035,
      roughness: 0.93,
      metalness: 0,
    })),
    catHead: material('mat-cat-head', () => std({
      map: catHeadTex(),
      bumpMap: furRepeat(3, 2),
      bumpScale: 0.035,
      roughness: 0.93,
      metalness: 0,
    })),
    catTail: material('mat-cat-tail', () => std({
      map: catTailTex(),
      bumpMap: furRepeat(4, 1),
      bumpScale: 0.035,
      roughness: 0.93,
      metalness: 0,
    })),
    catGinger: material('mat-cat-ginger', () => std({
      color: 0xdd9555,
      bumpMap: furRepeat(2, 2),
      bumpScale: 0.03,
      roughness: 0.93,
      metalness: 0,
    })),
    catCream: material('mat-cat-cream', () => std({
      color: 0xf4e4ca,
      bumpMap: furRepeat(2, 2),
      bumpScale: 0.028,
      roughness: 0.94,
      metalness: 0,
    })),
    catStripe: material('mat-cat-stripe', () => std({
      color: 0x9a4f25,
      bumpMap: furRepeat(2, 2),
      bumpScale: 0.03,
      roughness: 0.93,
      metalness: 0,
    })),
    catPink: material('mat-cat-pink', () => std({ color: 0xe0a199, roughness: 0.66, metalness: 0 })),
    catNose: material('mat-cat-nose', () => std({ color: 0xd98780, roughness: 0.5, metalness: 0 })),
    catEye: material('mat-cat-eye', () => std({ color: 0x3a2518, roughness: 0.58, metalness: 0 })),
    whisker: material('mat-whisker', () => std({ color: 0xfff6e8, roughness: 0.55, metalness: 0 })),
    catCollar: material('mat-cat-collar', () => std({ color: 0x7e8a63, roughness: 0.8, metalness: 0 })),
    catBell: material('mat-cat-bell', () => std({ color: 0xc99a55, metalness: 0.9, roughness: 0.25 })),

    /* --- разное --- */
    twine: material('mat-twine', () => std({
      color: 0xb48f5c,
      map: textureRepeat('linen-map', 256, 256, (ctx, w, h) => drawLinen(ctx, w, h, 'map'), 4, 1),
      roughness: 0.93,
      metalness: 0,
    })),
    rope: material('mat-rope', () => std({ color: 0xbf9d6b, roughness: 0.94, metalness: 0 })),
    paperBag: material('mat-paper-bag', () => std({ color: 0xd9c39a, roughness: 0.92, metalness: 0, map: textureRepeat('linen-map', 256, 256, (ctx, w, h) => drawLinen(ctx, w, h, 'map'), 2, 2) })),
    darkCloth: material('mat-dark-cloth', () => std({ color: 0x4a3a2c, roughness: 0.95, metalness: 0 })),
    goldTrim: material('mat-gold-trim', () => std({ color: 0xc99a55, metalness: 0.85, roughness: 0.34 })),

    /* --- декали --- */
    decalHalo: decal('halo', 0.9),
    decalSmear: decal('smear', 0.85),
    decalSmearSoft: decal('smear', 0.55),
  };

  _M.dialRadio = material('mat-dial-radio', () => std({
    map: radioDialTex(),
    emissiveMap: radioDialTex(),
    emissive: 0xffc978,
    emissiveIntensity: 0.55,
    roughness: 0.42,
    metalness: 0,
  }));
  _M.dialScale = material('mat-dial-scale', () => std({ map: scaleDialTex(), roughness: 0.74, metalness: 0 }));
  _M.clockDial = material('mat-clock-dial', () => std({
    map: clockDialTex(),
    roughness: 0.82,
    metalness: 0,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  }));

  return _M;
}

/* ============================================================================
 * 5. ОБЩИЕ ХЕЛПЕРЫ ПОСТРОЕНИЯ
 * ========================================================================== */

/** Изогнутая бумажная этикетка на цилиндрической поверхности (лицом в +Z). */
export function labelArcGeo(radius, height, theta) {
  const key = 'labelArc:' + [radius, height, theta].map((n) => Number(n).toFixed(4)).join(',');
  return geometry(key, () => new THREE.CylinderGeometry(radius, radius, height, 24, 1, true, -theta / 2, theta));
}

export function addArcLabel(parent, mat, radius, height, theta, y) {
  const mesh = addMesh(parent, labelArcGeo(radius, height, theta), mat, {
    pos: [0, y, 0],
    castShadow: false,
    receiveShadow: false,
  });
  mesh.renderOrder = 1;
  return mesh;
}

/** Плоская этикетка на плоскости (для мешка и т.п.) — с лёгкой кривизной. */
export function addDecalPlane(parent, mat, w, h, pos, rot, opacity) {
  const mesh = addMesh(parent, geometry('plane:1x1', () => new THREE.PlaneGeometry(1, 1)), mat, {
    pos,
    rot: rot || [0, 0, 0],
    scale: [w, h, 1],
    castShadow: false,
    receiveShadow: false,
  });
  return mesh;
}

/** Круглая декаль муки/пятна на горизонтальной поверхности. */
export function addFlourDecal(parent, kind, size, pos, rot, mat) {
  const mm = mat || (kind === 'halo' ? M().decalHalo : M().decalSmear);
  const mesh = addMesh(parent, geometry('plane:1x1', () => new THREE.PlaneGeometry(1, 1)), mm, {
    pos,
    rot: rot || [-Math.PI / 2, 0, 0],
    scale: [size, size, 1],
    castShadow: false,
    receiveShadow: false,
  });
  mesh.renderOrder = 1;
  return mesh;
}

/** Обёртка бечёвки вокруг горлышка/шейки (горизонтальные кольца). */
export function addTwineRing(parent, radius, y, material, count = 2, tube = 0.007, scaleZ = 1) {
  for (let i = 0; i < count; i++) {
    const m = addMesh(parent, torusGeo(radius, tube, 8, 40), material, {
      pos: [0, y + (i - (count - 1) / 2) * tube * 1.7, 0],
      rot: [Math.PI / 2 + (i % 2 ? 0.05 : -0.04), 0, 0],
      scale: [1, 1, scaleZ],
      castShadow: true,
    });
    m.name = 'twine';
  }
}

/** Маленькая бирка на бечёвке справа от горлышка. */
export function addHangingTag(parent, x, y, z) {
  const m = M();
  // ниточка
  const stringGeo = geometry('tag-string', () => new THREE.CylinderGeometry(0.0022, 0.0022, 0.06, 6));
  addMesh(parent, stringGeo, m.twine, { pos: [x - 0.022, y + 0.035, z], rot: [0, 0, -0.5], castShadow: false });
  // бирка (плоскость, чуть повёрнута)
  const tagGeo = geometry('tag-plane', () => new THREE.PlaneGeometry(0.062, 0.078));
  const tag = addMesh(parent, tagGeo, m.tag, {
    pos: [x, y - 0.028, z + 0.004],
    rot: [0.02, -0.32, -0.12],
    castShadow: false,
  });
  return tag;
}

/** Дубер: небольшая деревянная ручка-навершие. */
export function addKnob(parent, mat, pos, radius, height) {
  const knobGeo = geometry('knob:' + radius + ':' + height, () => new THREE.SphereGeometry(radius, 18, 12));
  return addMesh(parent, knobGeo, mat, { pos, scale: [1, height / (radius * 2) * 2, 1] });
}

/** Деревянная ложка (вертикальная, для стакана утвари). */
export function buildSpoon(len, bowlR) {
  const g = new THREE.Group();
  const m = M();
  // ручка
  addMesh(g, geometry('spoon-handle:' + len, () => new THREE.CylinderGeometry(0.012, 0.016, len, 12)), m.oak, {
    pos: [0, len / 2, 0],
  });
  // шарик на конце ручки
  addMesh(g, geometry('spoon-finial', () => new THREE.SphereGeometry(0.017, 14, 10)), m.oak, { pos: [0, len - 0.004, 0] });
  // чаша ложки (вытянутый эллипсоид)
  addMesh(g, sphereGeo(1, 24, 16), m.oak, {
    pos: [0, len + bowlR * 0.85, 0],
    scale: [bowlR * 0.82, bowlR * 1.05, bowlR * 0.42],
    rot: [0.3, 0, 0],
  });
  // выемка чаши
  addMesh(g, sphereGeo(1, 20, 12), m.walnut, {
    pos: [0, len + bowlR * 0.95, bowlR * 0.14],
    scale: [bowlR * 0.62, bowlR * 0.82, bowlR * 0.25],
    rot: [0.3, 0, 0],
    castShadow: false,
  });
  return g;
}

export function circleGeo(radius, seg = 40) {
  return geometry('circle:' + radius.toFixed(4) + ':' + seg, () => new THREE.CircleGeometry(radius, seg));
}

/** Материалы наполнителей банок (лениво, кэшируются). */
export function jarFillMat(kind) {
  return material('mat-jar-fill-' + kind, () => {
    const std = (p) => new THREE.MeshStandardMaterial(p);
    switch (kind) {
      case 'sugar':
        return std({ map: eggTex('map'), bumpMap: eggTex('bump'), bumpScale: 0.012, roughness: 0.56, metalness: 0, color: 0xfffaf0 });
      case 'cinnamon':
        return std({ color: 0x8b5532, roughness: 0.95, metalness: 0, bumpMap: terracottaTex('bump'), bumpScale: 0.012 });
      case 'oats':
        return std({ color: 0xd8c08e, roughness: 0.94, metalness: 0, bumpMap: doughTex('bump'), bumpScale: 0.012 });
      case 'flour':
      default:
        return std({ color: 0xf8f1e2, roughness: 0.97, metalness: 0 });
    }
  });
}

export function emblemTex() {
  return texture('emblem', 128, 128, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#f1e6cf';
    ctx.beginPath();
    ctx.arc(64, 64, 58, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = '#a3542f';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(64, 64, 53, 0, TAU);
    ctx.stroke();
    drawWheatSprig(ctx, 64, 100, 58, 0, '#a3542f', 3);
  }, { srgb: true });
}

export function emblemMat() {
  return material('mat-emblem', () => new THREE.MeshStandardMaterial({
    map: emblemTex(),
    transparent: true,
    roughness: 0.5,
    metalness: 0,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  }));
}
