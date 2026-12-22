/* QA функции «поглаживание кота» (Булочка).
   Запуск: node tools/qa-cat.cjs
   Пишет только: qa/preview-cat-*.png, qa/cat-qa.json. index.html и src не изменяет. */
'use strict';
const { chromium } = require('D:/repos/gullprice/node_modules/playwright');
const fs = require('fs');

const ROOT = 'D:/repos/tempchat/minihome/';
const EXE = 'C:/Users/admin/AppData/Local/ms-playwright/chromium-1254/chrome-win64/chrome.exe';
const URL = 'file:///' + ROOT + 'index.html';
const QA = ROOT + 'qa/';
const OUT = QA + 'cat-qa.json';
/* Аппаратный WebGL (ANGLE D3D11) вместо SwiftShader: быстрее и ближе к реальному браузеру. */
const LAUNCH_ARGS = ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu', '--no-sandbox'];

const ZONES = ['head', 'back', 'neck', 'chin'];
const ZONE_SPEC = {
  head: { name: 'Голова', aria: 'По голове — жмурится и мурчит' },
  back: { name: 'Спина', aria: 'По спине — ходит хвостом' },
  neck: { name: 'Шея', aria: 'По шее — прижимает уши' },
  chin: { name: 'Подбородок', aria: 'Под подбородком — поднимает голову' }
};
const CS_KEYS = ['zone', 'active', 'phase', 'progress', 'handVisible', 'handOpacity', 'squint', 'purr', 'tailWag', 'earsFlat', 'headLift', 'eyeOpenScale', 'petCount'];
const CS_NUM = ['progress', 'handOpacity', 'squint', 'purr', 'tailWag', 'earsFlat', 'headLift', 'eyeOpenScale', 'petCount'];

/* Пороги. Подобраны по фактическим замерам (см. observed в cat-qa.json):
   - handOpacity в кадре > 0.5; после завершения handOpacity <= 0.05;
   - сигнатурные метрики зоны на пике >= 0.6..0.7 (фактические значения выше);
   - доминирование зоны по своей метрике с запасом margin;
   - при переключении head→chin рука не исчезает (handVisible===true) и не мигает
     (минимальная opacity в окне и максимальное падение между соседними замерами). */
const LIMITS = {
  handOpacityAtShotMin: 0.5,
  handOpacityIdleMax: 0.05,
  activeDomGraceMs: 80,
  switchWindowGraceMs: 60,
  switchDomGraceMs: 150,
  switchMinHandOpacity: 0.5,
  switchHandDropMax: 0.35,
  closeHandTimeoutMs: 60000,
  peak: {
    head: { squintMin: 0.65, purrMin: 0.65 },
    back: { tailWagMin: 0.65 },
    neck: { earsFlatMin: 0.65 },
    chin: { headLiftMin: 0.65 }
  },
  dominance: {
    tailWag: { zone: 'back', margin: 0.10 },
    earsFlat: { zone: 'neck', margin: 0.05 },
    headLift: { zone: 'chin', margin: 0.10 },
    squint: { zone: 'head', margin: 0.05 },
    purr: { zone: 'head', margin: 0.05 }
  }
};

const results = [];
const errors = [];
let FAILS = 0;

const REPORT = {
  generatedAt: new Date().toISOString(),
  url: URL,
  node: process.version,
  launchArgs: LAUNCH_ARGS,
  limits: LIMITS,
  desktop: { ready: null, open: null, layout: null, contract: null, idle: null, zones: {}, dominance: null, switch: null, close: null, regression: null },
  mobile: { ready: null, open: null, layout: null, idle: null, chin: null, close: null },
  observed: { peaksByZone: null },
  results: [],
  failCount: 0,
  errors: []
};

function rnd(v, d = 3) { return (typeof v === 'number' && isFinite(v)) ? Number(v.toFixed(d)) : v; }
function note(msg) { console.log('NOTE ' + msg); }
function mark(s) { console.log('STEP ' + s + ' @' + new Date().toISOString().slice(11, 19)); }
function check(name, cond, info) {
  const pass = !!cond;
  results.push({ name: name, pass: pass, info: info === undefined ? null : info });
  if (!pass) FAILS += 1;
  console.log((pass ? 'PASS ' : 'FAIL ') + name + (info !== undefined ? ' — ' + JSON.stringify(info) : ''));
  return pass;
}
function fileBytes(name) {
  try { return fs.statSync(QA + name).size; } catch (e) { return -1; }
}

/* ---------- ожидание ---------- */
async function waitFor(page, fn, arg, timeout, label) {
  try {
    await page.waitForFunction(fn, arg, { timeout: timeout || 30000, polling: 50 });
    return true;
  } catch (e) {
    const msg = String((e && e.message) || e);
    if (msg.indexOf('Timeout') !== -1) { note('[timeout ' + (timeout || 30000) + 'ms] ' + (label || 'waitFor')); return false; }
    throw e;
  }
}

async function waitCameraSettle(page, stableMs, timeout) {
  stableMs = stableMs || 350; timeout = timeout || 15000;
  const t0 = Date.now();
  let last = null, since = Date.now();
  while (Date.now() - t0 < timeout) {
    const p = await page.evaluate(() => { const c = window.__teplyUgol.world.camera.position; return [c.x, c.y, c.z]; });
    if (last && Math.hypot(p[0] - last[0], p[1] - last[1], p[2] - last[2]) < 0.0015) {
      if (Date.now() - since >= stableMs) return p;
    } else { last = p; since = Date.now(); }
    await page.waitForTimeout(70);
  }
  return last;
}

async function waitPanelOpen(page, timeout) {
  return waitFor(page, () => {
    const p = document.querySelector('#infoPanel');
    if (!p) return false;
    const s = getComputedStyle(p);
    return p.classList.contains('is-open') && p.getAttribute('aria-hidden') === 'false' && s.visibility === 'visible' && parseFloat(s.opacity) > 0.96;
  }, null, timeout || 30000, 'panel open');
}
async function waitPanelClosed(page, timeout) {
  return waitFor(page, () => {
    const p = document.querySelector('#infoPanel');
    if (!p) return false;
    const s = getComputedStyle(p);
    return !p.classList.contains('is-open') && p.getAttribute('aria-hidden') === 'true' && (s.visibility === 'hidden' || parseFloat(s.opacity) < 0.05) && !document.body.classList.contains('panel-open');
  }, null, timeout || 10000, 'panel closed');
}

/* ---------- зонд состояния в странице ---------- */
async function installProbe(page) {
  await page.evaluate(() => {
    if (window.__qaCat) return;
    const rec = { label: '', samples: [], events: [], t0: 0, timer: 0, sampleErrors: 0 };
    window.__qaCat = rec;
    const snap = () => {
      const api = window.__teplyUgol.world.api;
      const cs = api.getCatState();
      const noteEl = document.querySelector('#panelNote');
      return {
        cs: cs,
        activeBtns: Array.from(document.querySelectorAll('.pet-zone.is-active')).map((b) => b.dataset.zone),
        mood: noteEl ? noteEl.getAttribute('data-mood') : null,
        noteText: noteEl ? noteEl.textContent : null,
        panelOpen: !!document.querySelector('#infoPanel') && document.querySelector('#infoPanel').classList.contains('is-open')
      };
    };
    rec.snap = snap;
    rec.stop = () => { if (rec.timer) { clearInterval(rec.timer); rec.timer = 0; } };
    rec.start = (label) => {
      rec.stop();
      rec.label = label; rec.samples = []; rec.events = []; rec.t0 = performance.now(); rec.sampleErrors = 0;
      rec.timer = setInterval(() => {
        try {
          const s = snap();
          s.t = +(performance.now() - rec.t0).toFixed(1);
          rec.samples.push(s);
        } catch (err) { rec.sampleErrors += 1; }
      }, 20);
    };
    rec.collect = () => ({ label: rec.label, samples: rec.samples, events: rec.events, sampleErrors: rec.sampleErrors });
    document.addEventListener('click', (e) => {
      const target = e.target && e.target.closest ? e.target.closest('.pet-zone') : null;
      if (!target || !rec.label) return;
      let s = null;
      try { s = snap(); } catch (err) {}
      rec.events.push({
        type: 'click', zone: target.dataset.zone, t: +(performance.now() - rec.t0).toFixed(1),
        state: s ? s.cs : null, mood: s ? s.mood : null, activeBtns: s ? s.activeBtns : null
      });
    }, true);
  });
}
async function startRec(page, label) { await page.evaluate((l) => window.__qaCat.start(l), label); }
async function collectRec(page) { return page.evaluate(() => { window.__qaCat.stop(); return window.__qaCat.collect(); }); }

/* ---------- чтение состояния ---------- */
async function catState(page) { return page.evaluate(() => window.__teplyUgol.world.api.getCatState()); }
async function readDom(page) {
  return page.evaluate(() => {
    const noteEl = document.querySelector('#panelNote');
    const p = document.querySelector('#infoPanel');
    const ae = document.activeElement;
    return {
      panelOpen: !!p && p.classList.contains('is-open'),
      panelAriaHidden: p ? p.getAttribute('aria-hidden') : null,
      activeBtns: Array.from(document.querySelectorAll('.pet-zone.is-active')).map((b) => b.dataset.zone),
      mood: noteEl ? noteEl.getAttribute('data-mood') : null,
      noteText: noteEl ? noteEl.textContent : null,
      focusedZone: ae && ae.dataset ? (ae.dataset.zone || null) : null,
      focusedIsPetZone: !!(ae && ae.classList && ae.classList.contains('pet-zone'))
    };
  });
}
async function readAll(page) {
  return page.evaluate(() => {
    const T = window.__teplyUgol;
    const cs = T.world.api.getCatState();
    const st = T.world.api.getState();
    const noteEl = document.querySelector('#panelNote');
    const p = document.querySelector('#infoPanel');
    return {
      cs: cs,
      state: st,
      app: { patCount: T.app.patCount, lastPetZone: T.app.lastPetZone, hasPatCount: Object.prototype.hasOwnProperty.call(T.app, 'patCount'), hasLastPetZone: Object.prototype.hasOwnProperty.call(T.app, 'lastPetZone') },
      dom: {
        mood: noteEl ? noteEl.getAttribute('data-mood') : null,
        noteText: noteEl ? noteEl.textContent : null,
        activeBtns: Array.from(document.querySelectorAll('.pet-zone.is-active')).map((b) => b.dataset.zone),
        panelOpen: !!p && p.classList.contains('is-open'),
        panelAriaHidden: p ? p.getAttribute('aria-hidden') : null,
        bodyPanelOpen: document.body.classList.contains('panel-open')
      }
    };
  });
}
async function shotWithState(page, name) {
  const before = { cs: await catState(page), dom: await readDom(page) };
  const t0 = Date.now();
  await page.screenshot({ path: QA + name + '.png' });
  const ms = Date.now() - t0;
  const after = { cs: await catState(page), dom: await readDom(page) };
  return { file: name + '.png', ms: ms, before: before, after: after };
}
function summarizeShot(shot) {
  if (!shot) return null;
  return {
    file: shot.file, bytes: fileBytes(shot.file), ms: shot.ms,
    before: { cs: shot.before.cs, dom: shot.before.dom },
    after: { active: shot.after.cs.active, progress: rnd(shot.after.cs.progress), handVisible: shot.after.cs.handVisible, handOpacity: rnd(shot.after.cs.handOpacity), mood: shot.after.dom.mood, activeBtns: shot.after.dom.activeBtns }
  };
}

/* ---------- контракт API ---------- */
async function readContract(page) {
  return page.evaluate((spec) => {
    const csKeys = spec.keys, csNum = spec.num;
    const T = window.__teplyUgol;
    const out = { hasTeplyUgol: !!T, hasWorldApi: !!(T && T.world && T.world.api), hasApp: !!(T && T.app) };
    if (out.hasWorldApi) {
      out.getCatStateIsFn = typeof T.world.api.getCatState === 'function';
      out.getStateIsFn = typeof T.world.api.getState === 'function';
      if (out.getCatStateIsFn) { try { out.cat = T.world.api.getCatState(); } catch (e) { out.catErr = String(e); } }
      if (out.getStateIsFn) { try { out.state = T.world.api.getState(); } catch (e) { out.stateErr = String(e); } }
    }
    if (out.hasApp) out.app = { patCount: T.app.patCount, lastPetZone: T.app.lastPetZone, hasPatCount: Object.prototype.hasOwnProperty.call(T.app, 'patCount'), hasLastPetZone: Object.prototype.hasOwnProperty.call(T.app, 'lastPetZone') };
    out.missingCatKeys = out.cat ? csKeys.filter((k) => !(k in out.cat)) : csKeys;
    out.badCatNumbers = out.cat ? csNum.filter((k) => typeof out.cat[k] !== 'number' || !isFinite(out.cat[k])) : csNum;
    out.hasActiveKey = out.cat ? ('active' in out.cat) : false;
    out.hasStateCatZone = !!(out.state && ('catZone' in out.state));
    out.hasStateCatPetCount = !!(out.state && ('catPetCount' in out.state));
    return out;
  }, { keys: CS_KEYS, num: CS_NUM });
}

/* ---------- геометрия карточки ---------- */
async function measureCatLayout(page) {
  return page.evaluate(() => {
    const vw = window.innerWidth, vh = window.innerHeight;
    const card = document.querySelector('.panel-card');
    const scroll = document.querySelector('.panel__scroll');
    const deck = document.querySelector('.pet-deck');
    const lead = document.querySelector('#panelScroll .panel__lead');
    const noteEl = document.querySelector('#panelNote');
    if (!card || !scroll || !deck || !noteEl) return { missing: true, card: !!card, scroll: !!scroll, deck: !!deck, note: !!noteEl };
    const px = (el) => { const b = el.getBoundingClientRect(); return { x: +b.x.toFixed(1), y: +b.y.toFixed(1), w: +b.width.toFixed(1), h: +b.height.toFixed(1), left: +b.left.toFixed(1), top: +b.top.toFixed(1), right: +b.right.toFixed(1), bottom: +b.bottom.toFixed(1) }; };
    const cr = card.getBoundingClientRect(), sr = scroll.getBoundingClientRect();
    const vis = { left: Math.max(0, cr.left, sr.left), top: Math.max(0, cr.top, sr.top), right: Math.min(vw, cr.right, sr.right), bottom: Math.min(vh, cr.bottom, sr.bottom) };
    const inside = (b, pad) => { pad = pad === undefined ? 1 : pad; return b.left >= vis.left - pad && b.right <= vis.right + pad && b.top >= vis.top - pad && b.bottom <= vis.bottom + pad; };
    const zones = {};
    for (const btn of document.querySelectorAll('.pet-zone')) {
      const b = btn.getBoundingClientRect();
      const cs = getComputedStyle(btn);
      const cx = b.left + b.width / 2, cy = b.top + b.height / 2;
      const hit = document.elementFromPoint(cx, cy);
      const nameEl = btn.querySelector('.pet-zone__name');
      const hintEl = btn.querySelector('.pet-zone__hint');
      const nr = nameEl ? nameEl.getBoundingClientRect() : null;
      const hr = hintEl ? hintEl.getBoundingClientRect() : null;
      zones[btn.dataset.zone] = {
        rect: { left: +b.left.toFixed(1), top: +b.top.toFixed(1), right: +b.right.toFixed(1), bottom: +b.bottom.toFixed(1), width: +b.width.toFixed(1), height: +b.height.toFixed(1) },
        inViewport: b.left >= -0.5 && b.top >= -0.5 && b.right <= vw + 0.5 && b.bottom <= vh + 0.5,
        inCard: b.left >= cr.left - 1 && b.right <= cr.right + 1 && b.top >= cr.top - 1 && b.bottom <= cr.bottom + 1,
        inVisibleArea: inside(b),
        styleVisible: cs.visibility === 'visible' && cs.display !== 'none' && parseFloat(cs.opacity) > 0.9,
        hitSelf: !!(hit && (hit === btn || btn.contains(hit))),
        name: nameEl ? nameEl.textContent : null,
        hint: hintEl ? hintEl.textContent : null,
        nameInButton: nr ? (nr.left >= b.left - 0.5 && nr.right <= b.right + 0.5 && nr.top >= b.top - 0.5 && nr.bottom <= b.bottom + 0.5) : false,
        hintInButton: hr ? (hr.left >= b.left - 0.5 && hr.right <= b.right + 0.5 && hr.top >= b.top - 0.5 && hr.bottom <= b.bottom + 0.5) : false,
        nameVisible: !!(nameEl && getComputedStyle(nameEl).visibility === 'visible' && nr && nr.width > 10 && nr.height > 8),
        hintVisible: !!(hintEl && getComputedStyle(hintEl).visibility === 'visible' && hr && hr.width > 10 && hr.height > 6)
      };
    }
    const dr = deck.getBoundingClientRect();
    return {
      viewport: { w: vw, h: vh },
      card: px(card), scroll: px(scroll), deck: px(deck), note: px(noteEl), lead: lead ? px(lead) : null,
      visibleArea: { left: +vis.left.toFixed(1), top: +vis.top.toFixed(1), right: +vis.right.toFixed(1), bottom: +vis.bottom.toFixed(1) },
      deckInCard: dr.left >= cr.left - 1 && dr.right <= cr.right + 1 && dr.top >= cr.top - 1 && dr.bottom <= cr.bottom + 1,
      deckInViewport: dr.left >= -0.5 && dr.right <= vw + 0.5 && dr.top >= -0.5 && dr.bottom <= vh + 0.5,
      deckInVisibleArea: inside(dr),
      deckAfterLead: !!(lead && lead.nextElementSibling === deck),
      leadNextClass: lead && lead.nextElementSibling ? String(lead.nextElementSibling.className) : null,
      deckInsidePanelScroll: !!(document.querySelector('#panelScroll') && document.querySelector('#panelScroll').contains(deck)),
      noteAfterDeck: !!(noteEl && deck.nextElementSibling === noteEl),
      docScrollWidth: document.documentElement.scrollWidth, bodyScrollWidth: document.body.scrollWidth, innerWidth: vw, innerHeight: vh,
      scrollTop: scroll.scrollTop, scrollHeight: scroll.scrollHeight, clientHeight: scroll.clientHeight,
      needsScrollForAll: scroll.scrollHeight > scroll.clientHeight + 1,
      zones: zones,
      buttonsCount: Object.keys(zones).length,
      buttonData: Array.from(document.querySelectorAll('.pet-zone')).map((b) => ({ zone: b.dataset.zone, action: b.dataset.action, aria: b.getAttribute('aria-label'), type: b.getAttribute('type'), text: b.innerText.replace(/\s+/g, ' ').trim() })),
      panelTitle: (document.querySelector('#panelTitle') || {}).textContent || null,
      noteMood: noteEl.getAttribute('data-mood'), noteText: noteEl.textContent,
      activeZones: Array.from(document.querySelectorAll('.pet-zone.is-active')).map((b) => b.dataset.zone),
      panelOpen: !!document.querySelector('#infoPanel') && document.querySelector('#infoPanel').classList.contains('is-open')
    };
  });
}

function layoutButtonChecks(prefix, L, requireNoScroll) {
  check(prefix + ': .pet-deck расположен сразу после lead', !!(L && L.deckAfterLead && L.deckInsidePanelScroll), L ? { deckAfterLead: L.deckAfterLead, leadNextClass: L.leadNextClass, deckInsidePanelScroll: L.deckInsidePanelScroll } : null);
  check(prefix + ': 4 кнопки .pet-zone[data-action="pet"] с data-zone head/back/neck/chin', !!(L && L.buttonsCount === 4 && ZONES.every((z) => !!L.zones[z]) && L.buttonData.length === 4 && L.buttonData.every((b) => b.action === 'pet' && b.type === 'button')), L ? { buttonsCount: L.buttonsCount, buttonData: L.buttonData } : null);
  if (!L || !L.zones) return;
  for (const z of ZONES) {
    const zz = L.zones[z];
    check(prefix + '/' + z + ': видимое имя «' + ZONE_SPEC[z].name + '» и aria-label по контракту', zz.name === ZONE_SPEC[z].name && zz.nameVisible && zz.nameInButton && zz.hintVisible && zz.hintInButton && L.buttonData.some((b) => b.zone === z && b.aria === ZONE_SPEC[z].aria), { name: zz.name, aria: (L.buttonData.find((b) => b.zone === z) || {}).aria, expectedAria: ZONE_SPEC[z].aria, hint: zz.hint, nameInButton: zz.nameInButton, hintInButton: zz.hintInButton });
  }
  const allVis = ZONES.every((z) => { const q = L.zones[z]; return q.inViewport && q.inCard && q.inVisibleArea && q.styleVisible && q.hitSelf && q.rect.width >= 40 && q.rect.height >= 40; });
  check(prefix + ': все 4 кнопки .pet-zone видны в пределах вьюпорта и panel-card (не перекрыты)', allVis, { viewport: L.viewport, visibleArea: L.visibleArea, zones: Object.fromEntries(ZONES.map((z) => [z, { rect: L.zones[z].rect, inViewport: L.zones[z].inViewport, inCard: L.zones[z].inCard, inVisibleArea: L.zones[z].inVisibleArea, hitSelf: L.zones[z].hitSelf, styleVisible: L.zones[z].styleVisible }])) });
  check(prefix + ': .pet-deck виден целиком в пределах panel-card и вьюпорта', !!(L.deckInCard && L.deckInViewport && L.deckInVisibleArea), { deck: L.deck, card: L.card, visibleArea: L.visibleArea, deckInCard: L.deckInCard, deckInViewport: L.deckInViewport, deckInVisibleArea: L.deckInVisibleArea });
  if (requireNoScroll) {
    check(prefix + ': .pet-deck и кнопки видны без прокрутки карточки', !L.needsScrollForAll, { scrollHeight: L.scrollHeight, clientHeight: L.clientHeight, needsScrollForAll: L.needsScrollForAll });
  }
  check(prefix + ': нет горизонтального overflow', !!(L.docScrollWidth <= L.innerWidth + 1 && L.bodyScrollWidth <= L.innerWidth + 1), { docScrollWidth: L.docScrollWidth, bodyScrollWidth: L.bodyScrollWidth, innerWidth: L.innerWidth });
}

/* ---------- анализ серии замеров одной зоны ---------- */
function analyzeStroke(rec, zone, label) {
  const samples = ((rec && rec.samples) || []).filter((s) => s && s.cs);
  const active = samples.filter((s) => s.cs.active === zone);
  const peaks = { progress: 0, handOpacity: 0, squint: 0, purr: 0, tailWag: 0, earsFlat: 0, headLift: 0, minEyeOpenScale: null, maxEyeOpenScale: null };
  for (const s of active) {
    const cs = s.cs;
    peaks.progress = Math.max(peaks.progress, Number(cs.progress) || 0);
    for (const k of ['handOpacity', 'squint', 'purr', 'tailWag', 'earsFlat', 'headLift']) peaks[k] = Math.max(peaks[k], Number(cs[k]) || 0);
    if (typeof cs.eyeOpenScale === 'number') {
      peaks.minEyeOpenScale = peaks.minEyeOpenScale === null ? cs.eyeOpenScale : Math.min(peaks.minEyeOpenScale, cs.eyeOpenScale);
      peaks.maxEyeOpenScale = peaks.maxEyeOpenScale === null ? cs.eyeOpenScale : Math.max(peaks.maxEyeOpenScale, cs.eyeOpenScale);
    }
  }
  const handVis = active.filter((s) => s.cs.handVisible === true);
  const firstActive = active.length ? active[0] : null;
  const firstHand = handVis.length ? handVis[0] : null;
  const lastHand = handVis.length ? handVis[handVis.length - 1] : null;
  let handDropWhileActive = 0, handSeen = false;
  if (firstHand) { for (const s of active) { if (s.t < firstHand.t) continue; if (s.cs.handVisible === true) handSeen = true; else if (handSeen) handDropWhileActive += 1; } }
  let maxGapMs = 0, maxActiveGapMs = 0;
  for (let i = 1; i < samples.length; i++) maxGapMs = Math.max(maxGapMs, samples[i].t - samples[i - 1].t);
  for (let i = 1; i < active.length; i++) maxActiveGapMs = Math.max(maxActiveGapMs, active[i].t - active[i - 1].t);
  const domSamples = active.filter((s) => firstActive && s.t - firstActive.t >= LIMITS.activeDomGraceMs);
  const domMismatch = domSamples.filter((s) => !(Array.isArray(s.activeBtns) && s.activeBtns.length === 1 && s.activeBtns[0] === zone && s.mood === zone));
  const noteTexts = Array.from(new Set(active.filter((s) => firstActive && s.t - firstActive.t >= LIMITS.activeDomGraceMs).map((s) => s.noteText)));
  const phasesAll = Array.from(new Set(samples.map((s) => s.cs.phase)));
  const phasesActive = Array.from(new Set(active.map((s) => s.cs.phase)));
  const transitions = [];
  let prevActive = '__init__';
  for (const s of samples) {
    if (s.cs.active !== prevActive) { transitions.push({ t: s.t, active: s.cs.active, progress: rnd(s.cs.progress), handVisible: s.cs.handVisible, handOpacity: rnd(s.cs.handOpacity), mood: s.mood, activeBtns: s.activeBtns }); prevActive = s.cs.active; }
  }
  return {
    label: label || (rec && rec.label) || null, sampleCount: samples.length, activeSamples: active.length, sampleErrors: rec ? rec.sampleErrors : null,
    peaks: peaks, firstActiveT: firstActive ? firstActive.t : null, lastActiveT: active.length ? active[active.length - 1].t : null,
    firstHandT: firstHand ? firstHand.t : null, lastHandT: lastHand ? lastHand.t : null, handDropWhileActive: handDropWhileActive,
    maxGapMs: rnd(maxGapMs, 1), maxActiveGapMs: rnd(maxActiveGapMs, 1),
    domSamples: domSamples.length, domMismatchCount: domMismatch.length, domMismatch: domMismatch.slice(0, 4).map((s) => ({ t: s.t, active: s.cs.active, activeBtns: s.activeBtns, mood: s.mood })),
    noteTexts: noteTexts, phasesAll: phasesAll, phasesActive: phasesActive, transitions: transitions.slice(0, 30)
  };
}

/* ---------- открытие карточки кота ---------- */
async function openCatPanel(page) {
  await page.locator('.hotspot.is-visible[data-id="cat"]').first().click({ timeout: 20000 });
  const opened = await waitPanelOpen(page, 30000);
  const hasDeck = await waitFor(page, () => !!document.querySelector('#panelScroll .pet-deck') && document.querySelectorAll('.pet-zone').length === 4, null, 20000, 'pet-deck');
  await waitCameraSettle(page, 350, 15000);
  await page.waitForTimeout(450);
  return { opened: opened, hasDeck: hasDeck };
}

/* ---------- один цикл поглаживания ---------- */
async function zoneStroke(page, zone, shotName, opts) {
  opts = opts || {};
  const before = await readAll(page);
  await startRec(page, 'zone-' + zone);
  const clickStart = Date.now();
  await page.locator('.pet-zone[data-zone="' + zone + '"]').click({ timeout: 15000 });
  const clickMs = Date.now() - clickStart;
  const focusInfo = await page.evaluate(() => { const ae = document.activeElement; return { isPetZone: !!(ae && ae.classList && ae.classList.contains('pet-zone')), zone: ae && ae.dataset ? (ae.dataset.zone || null) : null, tag: ae ? ae.tagName : null }; });
  const entered = await waitFor(page, (z) => { const cs = window.__teplyUgol.world.api.getCatState(); return cs.active === z && cs.progress > 0.35 && cs.handVisible === true; }, zone, 60000, 'zone ' + zone + ' active+progress>0.35+handVisible');
  let shot = null;
  if (shotName) shot = await shotWithState(page, shotName);
  const snap = shot ? shot.before : { cs: await catState(page), dom: await readDom(page) };
  const completed = await waitFor(page, (z) => {
    try {
      const cs = window.__teplyUgol.world.api.getCatState();
      const n = document.querySelector('#panelNote');
      const act = document.querySelectorAll('.pet-zone.is-active').length;
      return cs.active === null && cs.handVisible === false && !!n && n.textContent.indexOf('погладили') !== -1 && act === 0;
    } catch (err) { return false; }
  }, zone, 180000, 'zone ' + zone + ' complete');
  await page.waitForTimeout(350);
  const after = await readAll(page);
  const rec = await collectRec(page);
  return { before: before, clickMs: clickMs, focusInfo: focusInfo, entered: entered, shot: shot, snap: snap, completed: completed, after: after, rec: rec };
}

/* ---------- анализ переключения head→chin ---------- */
function analyzeSwitch(res) {
  const rec = res.rec || {};
  const samples = (rec.samples || []).filter((s) => s && s.cs);
  const events = rec.events || [];
  const evHead = events.find((e) => e.type === 'click' && e.zone === 'head') || null;
  const evChin = events.find((e) => e.type === 'click' && e.zone === 'chin') || null;
  const out = { evHead: evHead ? { t: evHead.t, zone: evHead.zone, stateActive: evHead.state ? evHead.state.active : null, stateHandVisible: evHead.state ? evHead.state.handVisible : null } : null,
    evChin: evChin ? { t: evChin.t, zone: evChin.zone, stateActive: evChin.state ? evChin.state.active : null, stateProgress: evChin.state ? rnd(evChin.state.progress) : null, stateHandVisible: evChin.state ? evChin.state.handVisible : null, mood: evChin.mood } : null,
    sampleCount: samples.length, maxGapMs: 0 };
  for (let i = 1; i < samples.length; i++) out.maxGapMs = Math.max(out.maxGapMs, samples[i].t - samples[i - 1].t);
  out.maxGapMs = rnd(out.maxGapMs, 1);
  if (!evChin) return out;
  if (evHead) out.msBetweenClicks = rnd(evChin.t - evHead.t, 1);
  const tClick = evChin.t;
  const pre = samples.filter((s) => s.t < tClick);
  const lastPre = pre.length ? pre[pre.length - 1] : null;
  out.lastPre = lastPre ? { t: lastPre.t, active: lastPre.cs.active, progress: rnd(lastPre.cs.progress), handVisible: lastPre.cs.handVisible, handOpacity: rnd(lastPre.cs.handOpacity) } : null;
  let endT = null;
  for (const s of samples) { if (s.t > tClick && s.cs.active === null) { endT = s.t; break; } }
  out.endT = endT;
  const win = samples.filter((s) => s.t >= tClick + LIMITS.switchWindowGraceMs && (endT === null || s.t < endT));
  out.windowSamples = win.length;
  out.activeValuesInWindow = Array.from(new Set(win.map((s) => s.cs.active)));
  out.handHiddenSamplesInWindow = win.filter((s) => s.cs.handVisible !== true).length;
  const opac = win.map((s) => s.cs.handOpacity);
  out.minHandOpacity = opac.length ? rnd(Math.min.apply(null, opac)) : null;
  out.maxHandOpacity = opac.length ? rnd(Math.max.apply(null, opac)) : null;
  let maxDrop = 0, dropAt = null, maxJump = 0;
  for (let i = 1; i < win.length; i++) {
    const dt = win[i].t - win[i - 1].t; if (dt > 250) continue;
    const d = win[i - 1].cs.handOpacity - win[i].cs.handOpacity;
    if (d > maxDrop) { maxDrop = d; dropAt = { t0: win[i - 1].t, t1: win[i].t, from: rnd(win[i - 1].cs.handOpacity), to: rnd(win[i].cs.handOpacity) }; }
    maxJump = Math.max(maxJump, Math.abs(win[i].cs.handOpacity - win[i - 1].cs.handOpacity));
  }
  out.maxOpacityDrop = rnd(maxDrop); out.dropAt = dropAt; out.maxOpacityJump = rnd(maxJump);
  const firstChin = samples.find((s) => s.t >= tClick && s.cs.active === 'chin');
  out.firstChin = firstChin ? { t: firstChin.t, afterClickMs: rnd(firstChin.t - tClick, 1), progress: rnd(firstChin.cs.progress), handVisible: firstChin.cs.handVisible, handOpacity: rnd(firstChin.cs.handOpacity) } : null;
  const bad = samples.filter((s) => s.t >= tClick + LIMITS.switchWindowGraceMs && (endT === null || s.t < endT) && (s.cs.active !== 'chin' || s.cs.handVisible !== true));
  out.badAfterClickCount = bad.length;
  out.badAfterClick = bad.slice(0, 5).map((s) => ({ t: s.t, active: s.cs.active, progress: rnd(s.cs.progress), handVisible: s.cs.handVisible }));
  const chinSamples = samples.filter((s) => s.t >= tClick && s.cs.active === 'chin');
  out.chinSamples = chinSamples.length;
  const firstCT = chinSamples.length ? chinSamples[0].t : null;
  const domBad = chinSamples.filter((s) => firstCT !== null && s.t - firstCT >= LIMITS.switchDomGraceMs && !(Array.isArray(s.activeBtns) && s.activeBtns.length === 1 && s.activeBtns[0] === 'chin' && s.mood === 'chin'));
  out.domMismatchCount = domBad.length;
  out.domMismatch = domBad.slice(0, 5).map((s) => ({ t: s.t, activeBtns: s.activeBtns, mood: s.mood }));
  out.chinMaxProgress = chinSamples.length ? rnd(Math.max.apply(null, chinSamples.map((s) => s.cs.progress))) : 0;
  out.activeAfterEnd = Array.from(new Set(samples.filter((s) => endT !== null && s.t > endT).map((s) => s.cs.active)));
  out.phasesActive = Array.from(new Set(samples.filter((s) => s.cs.active !== null).map((s) => s.cs.phase)));
  out.noteTextsChin = Array.from(new Set(chinSamples.filter((s) => firstCT !== null && s.t - firstCT >= LIMITS.switchDomGraceMs).map((s) => s.noteText)));
  return out;
}

/* ---------- desktop ---------- */
async function runDesktop(browser) {
  mark('desktop: load');
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  const page = await context.newPage();
  page.on('console', (m) => { if (m.type() === 'error') errors.push({ tag: 'desktop', kind: 'console', text: m.text() }); });
  page.on('pageerror', (e) => errors.push({ tag: 'desktop', kind: 'pageerror', text: e.message }));
  await page.goto(URL, { waitUntil: 'load', timeout: 180000 });
  await page.waitForFunction(() => document.body.classList.contains('is-ready') && !!window.__teplyUgol && !!window.__teplyUgol.world && !!window.__teplyUgol.world.api, null, { timeout: 120000 });
  await page.waitForTimeout(5200);
  await installProbe(page);
  REPORT.desktop.ready = await page.evaluate(() => {
    const c = document.querySelector('#stage');
    const fb = document.querySelector('#fallback');
    return {
      isReady: document.body.classList.contains('is-ready'),
      hasScene: !!(window.__teplyUgol && window.__teplyUgol.world && window.__teplyUgol.world.api && window.__teplyUgol.world.camera),
      fallbackHidden: fb ? fb.hidden : null,
      loaderHidden: !!document.querySelector('#loader') && document.querySelector('#loader').classList.contains('is-hidden'),
      canvas: c ? { w: Math.round(c.getBoundingClientRect().width), h: Math.round(c.getBoundingClientRect().height) } : null,
      catHotspotVisible: !!document.querySelector('.hotspot.is-visible[data-id="cat"]'),
      visibleHotspots: document.querySelectorAll('.hotspot.is-visible').length,
      gpu: (() => { try { const c = document.querySelector('#stage'); const gl = c.getContext('webgl2') || c.getContext('webgl'); if (!gl) return null; const e = gl.getExtension('WEBGL_debug_renderer_info'); return e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER); } catch (err) { return null; } })()
    };
  });
  const rd = REPORT.desktop.ready;
  check('desktop: страница готова (is-ready, 3D-сцена и canvas активны)', rd.isReady && rd.hasScene && rd.fallbackHidden !== false && rd.canvas && rd.canvas.w > 300 && rd.canvas.h > 300, rd);
  check('desktop: метка кота .hotspot[data-id="cat"] видна', rd.catHotspotVisible, { visibleHotspots: rd.visibleHotspots });
  check('desktop: ошибок консоли нет после загрузки', errors.length === 0, errors.slice());

  mark('desktop: open cat card');
  const open = await openCatPanel(page);
  REPORT.desktop.open = open;
  const title = await page.locator('#panelTitle').textContent();
  check('desktop: карточка кота открылась по клику .hotspot[data-id="cat"]', open.opened && title.indexOf('Булочка') !== -1, { opened: open.opened, title: title });
  check('desktop: в карточке есть .pet-deck и 4 .pet-zone', open.hasDeck, { deckCount: await page.locator('#panelScroll .pet-deck').count(), zoneCount: await page.locator('.pet-zone').count() });
  await page.screenshot({ path: QA + 'preview-cat-idle.png' });
  const idleShotBytes = fileBytes('preview-cat-idle.png');
  check('desktop: скриншот preview-cat-idle.png сохранён', idleShotBytes > 20000, { bytes: idleShotBytes });
  const L = await measureCatLayout(page);
  REPORT.desktop.layout = L;
  layoutButtonChecks('desktop', L, false);

  const contract = await readContract(page);
  REPORT.desktop.contract = contract;
  check('desktop: API getCatState() содержит все ключи и числовые поля', !!(contract.getCatStateIsFn && contract.missingCatKeys.length === 0 && contract.badCatNumbers.length === 0 && contract.hasActiveKey), { missingCatKeys: contract.missingCatKeys, badCatNumbers: contract.badCatNumbers, cat: contract.cat });
  check('desktop: API getState() содержит catZone и catPetCount; app содержит patCount и lastPetZone', !!(contract.getStateIsFn && contract.hasStateCatZone && contract.hasStateCatPetCount && contract.app && contract.app.hasPatCount && contract.app.hasLastPetZone), { catZone: contract.state && contract.state.catZone, catPetCount: contract.state && contract.state.catPetCount, app: contract.app });
  const idleAll = await readAll(page);
  REPORT.desktop.idle = idleAll;
  const idleDom = idleAll.dom;
  const idleNote = idleDom.noteText || '';
  check('desktop: исходное состояние покоя (active=null, handVisible=false, handOpacity=0, счётчики 0)', idleAll.cs.active === null && idleAll.cs.handVisible === false && idleAll.cs.handOpacity <= LIMITS.handOpacityIdleMax && idleAll.cs.petCount === 0 && idleAll.app.patCount === 0 && idleAll.app.lastPetZone === null && idleAll.state.catPetCount === 0, { cs: idleAll.cs, app: idleAll.app, state: idleAll.state });
  check('desktop: #panelNote[data-mood="idle"], нет .pet-zone.is-active, текст покоя', idleDom.mood === 'idle' && idleDom.activeBtns.length === 0 && idleNote.length > 20, { mood: idleDom.mood, activeBtns: idleDom.activeBtns, noteText: idleNote });
  check('desktop: ошибок консоли нет после открытия карточки', errors.length === 0, errors.slice());

  const observed = {};
  for (const zone of ZONES) {
    mark('desktop: pet ' + zone);
    const errBefore = errors.length;
    const r = await zoneStroke(page, zone, 'preview-cat-' + zone);
    const a = analyzeStroke(r.rec, zone, 'zone-' + zone);
    const snap = r.snap;
    const peaks = a.peaks;
    const shotSum = summarizeShot(r.shot);
    REPORT.desktop.zones[zone] = {
      before: r.before, snapshot: snap, shot: shotSum, after: r.after, analysis: a,
      entered: r.entered, completed: r.completed, clickMs: r.clickMs, focusInfo: r.focusInfo
    };
    observed[zone] = { snapshot: peaksOf(snap.cs), peaks: peaks, dom: snap.dom };
    const errNew = errors.length - errBefore;
    check('desktop/' + zone + ': клик принят; active==="' + zone + '", progress>0.35 и handVisible на пике', !!(r.entered && snap.cs.active === zone && snap.cs.progress > 0.35 && snap.cs.handVisible === true), { entered: r.entered, active: snap.cs.active, progress: rnd(snap.cs.progress), handVisible: snap.cs.handVisible, clickMs: r.clickMs });
    check('desktop/' + zone + ': фокус на нажатой кнопке .pet-zone после клика', !!(r.focusInfo.isPetZone && r.focusInfo.zone === zone), r.focusInfo);
    check('desktop/' + zone + ': скриншот preview-cat-' + zone + '.png снят при активной руке', !!(r.shot && shotSum.bytes > 20000 && r.shot.before.cs.active === zone && r.shot.before.cs.handVisible === true), { file: shotSum && shotSum.file, bytes: shotSum && shotSum.bytes, shotMs: shotSum && shotSum.ms, beforeProgress: rnd(r.shot && r.shot.before.cs.progress), beforeHandOpacity: rnd(r.shot && r.shot.before.cs.handOpacity), afterActive: r.shot && r.shot.after.cs.active, afterHandVisible: r.shot && r.shot.after.cs.handVisible });
    check('desktop/' + zone + ': handOpacity > 0.5 на пике', !!(snap.cs.handOpacity > LIMITS.handOpacityAtShotMin && peaks.handOpacity > LIMITS.handOpacityAtShotMin), { atSnapshot: rnd(snap.cs.handOpacity), peak: rnd(peaks.handOpacity), threshold: LIMITS.handOpacityAtShotMin });
    const sig = Object.keys(LIMITS.peak[zone] || {}).map((k) => ({ metric: k.replace(/Min$/, ''), min: LIMITS.peak[zone][k] }));
    for (const s of sig) {
      check('desktop/' + zone + ': ' + s.metric + ' >= ' + s.min + ' (порог)', peaks[s.metric] >= s.min, { peak: rnd(peaks[s.metric]), atSnapshot: rnd(snap.cs[s.metric]), threshold: s.min });
    }
    check('desktop/' + zone + ': .pet-zone.is-active соответствует зоне на протяжении поглаживания', !!(snap.dom.activeBtns.length === 1 && snap.dom.activeBtns[0] === zone && a.domMismatchCount === 0 && a.activeSamples > 0), { atSnapshot: snap.dom.activeBtns, activeSamplesChecked: a.domSamples, mismatches: a.domMismatchCount, mismatchExamples: a.domMismatch });
    check('desktop/' + zone + ': #panelNote[data-mood="' + zone + '"] и текст реакции во время поглаживания', !!(snap.dom.mood === zone && snap.dom.noteText && snap.dom.noteText.trim().length > 20 && a.noteTexts.length >= 1), { mood: snap.dom.mood, noteText: snap.dom.noteText, distinctNoteTextsDuringActive: a.noteTexts.length });
    check('desktop/' + zone + ': поглаживание завершилось, active===null', !!(r.completed && r.after.cs.active === null), { completed: r.completed, afterActive: r.after.cs.active, phasesAll: a.phasesAll, phasesActive: a.phasesActive, maxActiveGapMs: a.maxActiveGapMs });
    check('desktop/' + zone + ': после завершения рука исчезла (handVisible=false, handOpacity<=0.05)', !!(r.after.cs.handVisible === false && r.after.cs.handOpacity <= LIMITS.handOpacityIdleMax), { handVisible: r.after.cs.handVisible, handOpacity: rnd(r.after.cs.handOpacity), phase: r.after.cs.phase, progress: rnd(r.after.cs.progress) });
    check('desktop/' + zone + ': patCount и petCount выросли на 1', !!(r.after.app.patCount === r.before.app.patCount + 1 && r.after.cs.petCount === r.before.cs.petCount + 1), { patCountBefore: r.before.app.patCount, patCountAfter: r.after.app.patCount, petCountBefore: r.before.cs.petCount, petCountAfter: r.after.cs.petCount });
    check('desktop/' + zone + ': app.lastPetZone, getState().catZone и catPetCount согласованы', !!(r.after.app.lastPetZone === zone && r.after.state.catZone === zone && r.after.state.catPetCount === r.after.cs.petCount), { lastPetZone: r.after.app.lastPetZone, stateCatZone: r.after.state.catZone, stateCatPetCount: r.after.state.catPetCount, csPetCount: r.after.cs.petCount });
    check('desktop/' + zone + ': после завершения #panelNote содержит «погладили», data-mood=lastzone, активных кнопок нет', !!(r.after.dom.noteText && r.after.dom.noteText.indexOf('погладили') !== -1 && r.after.dom.mood === zone && r.after.dom.activeBtns.length === 0), { mood: r.after.dom.mood, noteText: r.after.dom.noteText, activeBtns: r.after.dom.activeBtns });
    check('desktop/' + zone + ': ошибок консоли нет во время и после поглаживания', errNew === 0, errors.slice(errBefore));
  }
  REPORT.observed.peaksByZone = observed;

  /* доминирование сигнатурных метрик */
  const dom = {};
  const domRules = ['tailWag', 'earsFlat', 'headLift', 'squint', 'purr'];
  for (const metric of domRules) {
    const rule = LIMITS.dominance[metric];
    const vals = {};
    for (const z of ZONES) vals[z] = REPORT.desktop.zones[z].analysis.peaks[metric];
    let winner = ZONES[0];
    for (const z of ZONES) if (vals[z] > vals[winner]) winner = z;
    const best = vals[winner];
    const others = ZONES.filter((z) => z !== rule.zone).map((z) => vals[z]);
    const othersMax = Math.max.apply(null, others);
    const ok = winner === rule.zone && vals[rule.zone] >= othersMax + rule.margin;
    dom[metric] = { expectedZone: rule.zone, winner: winner, values: vals, margin: rule.margin, expectedValue: rnd(vals[rule.zone]), othersMax: rnd(othersMax), pass: ok };
    check('desktop/зоны: max ' + metric + ' у зоны «' + rule.zone + '» (различие зон, запас ' + rule.margin + ')', ok, { values: Object.fromEntries(ZONES.map((z) => [z, rnd(vals[z])])), winner: winner, expected: rule.zone, margin: rule.margin });
  }
  REPORT.desktop.dominance = dom;
  const noteSet = Array.from(new Set(ZONES.map((z) => (REPORT.desktop.zones[z].analysis.noteTexts || [])[0] || '')));
  check('desktop/зоны: у четырёх зон разные тексты реакции в #panelNote', noteSet.length === 4, { noteByZone: Object.fromEntries(ZONES.map((z) => [z, (REPORT.desktop.zones[z].analysis.noteTexts || [])[0] || null])) });

  /* переключение head → chin во время активного поглаживания */
  mark('desktop: switch head -> chin');
  const errBeforeSwitch = errors.length;
  const beforeSwitch = await readAll(page);
  await startRec(page, 'switch');
  await page.locator('.pet-zone[data-zone="head"]').click({ timeout: 15000 });
  const enteredHead = await waitFor(page, () => { const cs = window.__teplyUgol.world.api.getCatState(); return cs.active === 'head' && cs.handVisible === true && cs.progress >= 0.12; }, null, 90000, 'switch head active');
  const preSwitch = await readAll(page);
  const chinBox = await page.locator('.pet-zone[data-zone="chin"]').boundingBox();
  let chinClickError = null;
  try {
    if (!chinBox) throw new Error('chin boundingBox is null');
    await page.mouse.click(chinBox.x + chinBox.width / 2, chinBox.y + chinBox.height / 2);
  } catch (e) { chinClickError = String(e && e.message || e); }
  const enteredChin = await waitFor(page, () => { const cs = window.__teplyUgol.world.api.getCatState(); return cs.active === 'chin' && cs.handVisible === true && cs.progress > 0.2; }, null, 60000, 'switch chin active');
  const activeChinSnap = await readAll(page);
  const completedSwitch = await waitFor(page, () => {
    try {
      const cs = window.__teplyUgol.world.api.getCatState();
      const n = document.querySelector('#panelNote');
      const act = document.querySelectorAll('.pet-zone.is-active').length;
      return cs.active === null && cs.handVisible === false && !!n && n.textContent.indexOf('погладили') !== -1 && act === 0;
    } catch (err) { return false; }
  }, null, 180000, 'switch chin complete');
  await page.waitForTimeout(350);
  const afterSwitch = await readAll(page);
  const recSwitch = await collectRec(page);
  const swRaw = { before: beforeSwitch, enteredHead: enteredHead, preSwitch: preSwitch, enteredChin: enteredChin, activeChinSnap: activeChinSnap, completed: completedSwitch, after: afterSwitch, rec: recSwitch, chinClickError: chinClickError };
  const aSw = analyzeSwitch(swRaw);
  REPORT.desktop.switch = { before: beforeSwitch, enteredHead: enteredHead, preSwitch: preSwitch, enteredChin: enteredChin, activeChinSnap: activeChinSnap, completed: completedSwitch, after: afterSwitch, analysis: aSw, chinClickError: chinClickError };
  const errSwitch = errors.length - errBeforeSwitch;
  check('desktop/switch: head активен перед переключением (active="head", handVisible=true)', !!(enteredHead && preSwitch.cs.active === 'head' && preSwitch.cs.handVisible === true && aSw.evChin && aSw.evChin.stateActive === 'head'), { enteredHead: enteredHead, preSwitch: { active: preSwitch.cs.active, progress: rnd(preSwitch.cs.progress), handVisible: preSwitch.cs.handVisible }, evChin: aSw.evChin, evHead: aSw.evHead, msBetweenClicks: aSw.msBetweenClicks, chinClickError: chinClickError });
  check('desktop/switch: после клика по chin active становится "chin"', !!(enteredChin && aSw.firstChin && aSw.firstChin.afterClickMs !== undefined && aSw.firstChin.afterClickMs <= 400), { enteredChin: enteredChin, firstChin: aSw.firstChin, msBetweenClicks: aSw.msBetweenClicks, activeValuesInWindow: aSw.activeValuesInWindow });
  check('desktop/switch: рука не исчезает при переключении (handVisible=true во всех замерах окна)', !!(aSw.windowSamples > 0 && aSw.handHiddenSamplesInWindow === 0 && aSw.badAfterClickCount === 0), { windowSamples: aSw.windowSamples, handHiddenSamplesInWindow: aSw.handHiddenSamplesInWindow, badAfterClickCount: aSw.badAfterClickCount, badAfterClick: aSw.badAfterClick, activeValuesInWindow: aSw.activeValuesInWindow, maxGapMs: aSw.maxGapMs });
  check('desktop/switch: handOpacity не прыгает (min >= ' + LIMITS.switchMinHandOpacity + ', max падение <= ' + LIMITS.switchHandDropMax + ' за 20мс-замер)', !!(aSw.minHandOpacity !== null && aSw.minHandOpacity >= LIMITS.switchMinHandOpacity && aSw.maxOpacityDrop <= LIMITS.switchHandDropMax), { minHandOpacity: aSw.minHandOpacity, maxHandOpacity: aSw.maxHandOpacity, maxOpacityDrop: aSw.maxOpacityDrop, dropAt: aSw.dropAt, maxOpacityJump: aSw.maxOpacityJump, thresholdMin: LIMITS.switchMinHandOpacity, thresholdDrop: LIMITS.switchHandDropMax });
  check('desktop/switch: .pet-zone.is-active и #panelNote[data-mood] переключились на chin', !!(activeChinSnap.dom.activeBtns.length === 1 && activeChinSnap.dom.activeBtns[0] === 'chin' && activeChinSnap.dom.mood === 'chin' && aSw.domMismatchCount === 0), { atSnapshot: activeChinSnap.dom.activeBtns, mood: activeChinSnap.dom.mood, domMismatchCount: aSw.domMismatchCount, domMismatch: aSw.domMismatch });
  check('desktop/switch: patCount и petCount выросли на 2 (head + chin), lastPetZone="chin"', !!(afterSwitch.app.patCount === beforeSwitch.app.patCount + 2 && afterSwitch.cs.petCount === beforeSwitch.cs.petCount + 2 && afterSwitch.app.lastPetZone === 'chin' && afterSwitch.state.catZone === 'chin' && afterSwitch.state.catPetCount === afterSwitch.cs.petCount), { patCountBefore: beforeSwitch.app.patCount, patCountAfter: afterSwitch.app.patCount, petCountBefore: beforeSwitch.cs.petCount, petCountAfter: afterSwitch.cs.petCount, lastPetZone: afterSwitch.app.lastPetZone, stateCatZone: afterSwitch.state.catZone, stateCatPetCount: afterSwitch.state.catPetCount });
  check('desktop/switch: поглаживание chin завершилось, рука исчезла, «погладили», data-mood="chin"', !!(completedSwitch && afterSwitch.cs.active === null && afterSwitch.cs.handVisible === false && afterSwitch.cs.handOpacity <= LIMITS.handOpacityIdleMax && afterSwitch.dom.noteText.indexOf('погладили') !== -1 && afterSwitch.dom.mood === 'chin' && afterSwitch.dom.activeBtns.length === 0), { completed: completedSwitch, afterActive: afterSwitch.cs.active, afterHandVisible: afterSwitch.cs.handVisible, afterHandOpacity: rnd(afterSwitch.cs.handOpacity), mood: afterSwitch.dom.mood, noteText: afterSwitch.dom.noteText });
  check('desktop/switch: ошибок консоли нет при переключении', errSwitch === 0, errors.slice(errBeforeSwitch));

  /* закрытие панели во время поглаживания */
  mark('desktop: close during petting');
  const errBeforeClose = errors.length;
  const beforeClose = await readAll(page);
  await startRec(page, 'close');
  const closeZone = 'back';
  await page.locator('.pet-zone[data-zone="' + closeZone + '"]').click({ timeout: 15000 });
  const enteredClose = await waitFor(page, (z) => { const cs = window.__teplyUgol.world.api.getCatState(); return cs.active === z && cs.handVisible === true && cs.progress >= 0.15; }, closeZone, 90000, 'close-test active');
  const preClose = await readAll(page);
  const tClose0 = Date.now();
  await page.locator('#panelClose').click({ timeout: 10000 });
  const closedClass = await waitFor(page, () => { const p = document.querySelector('#infoPanel'); return !!p && !p.classList.contains('is-open') && p.getAttribute('aria-hidden') === 'true' && !document.body.classList.contains('panel-open'); }, null, 6000, 'panel closed class');
  const handHidden = await waitFor(page, () => { try { const cs = window.__teplyUgol.world.api.getCatState(); return cs.active === null && cs.handVisible === false; } catch (err) { return false; } }, null, LIMITS.closeHandTimeoutMs, 'hand hidden after close');
  const handHiddenMs = Date.now() - tClose0;
  await page.waitForTimeout(750);
  const afterClose = await readAll(page);
  const panelVis = await page.evaluate(() => { const p = document.querySelector('#infoPanel'); const s = getComputedStyle(p); return { open: p.classList.contains('is-open'), ariaHidden: p.getAttribute('aria-hidden'), visibility: s.visibility, opacity: parseFloat(s.opacity), bodyPanelOpen: document.body.classList.contains('panel-open') }; });
  const recClose = await collectRec(page);
  const closeTransitions = [];
  { let prev = '__init__'; for (const s of (recClose.samples || [])) { if (!s || !s.cs) continue; const key = String(s.cs.active) + '|' + String(s.cs.handVisible) + '|' + String(s.panelOpen); if (key !== prev) { closeTransitions.push({ t: s.t, active: s.cs.active, handVisible: s.cs.handVisible, handOpacity: rnd(s.cs.handOpacity), panelOpen: s.panelOpen, mood: s.mood }); prev = key; } } }
  REPORT.desktop.close = { before: beforeClose, zone: closeZone, entered: enteredClose, preClose: preClose, closedClass: closedClass, handHidden: handHidden, handHiddenMs: handHiddenMs, after: afterClose, panelVis: panelVis, transitions: closeTransitions.slice(0, 25) };
  const errClose = errors.length - errBeforeClose;
  check('desktop/close: поглаживание идёт до закрытия (active="' + closeZone + '", handVisible=true)', !!(enteredClose && preClose.cs.active === closeZone && preClose.cs.handVisible === true), { entered: enteredClose, active: preClose.cs.active, progress: rnd(preClose.cs.progress), handVisible: preClose.cs.handVisible });
  check('desktop/close: панель закрылась по #panelClose во время поглаживания', !!(closedClass && !panelVis.open && panelVis.ariaHidden === 'true' && panelVis.bodyPanelOpen === false), { closedClass: closedClass, panelVis: panelVis });
  check('desktop/close: рука исчезла после закрытия (active===null, handVisible=false, handOpacity<=0.05) за ' + handHiddenMs + 'мс', !!(handHidden && afterClose.cs.active === null && afterClose.cs.handVisible === false && afterClose.cs.handOpacity <= LIMITS.handOpacityIdleMax), { handHidden: handHidden, handHiddenMs: handHiddenMs, afterActive: afterClose.cs.active, afterHandVisible: afterClose.cs.handVisible, afterHandOpacity: rnd(afterClose.cs.handOpacity), timeoutMs: LIMITS.closeHandTimeoutMs, transitions: closeTransitions.slice(0, 12) });
  check('desktop/close: панель не видна после закрытия (visibility/opacity/aria), .pet-deck скрыт', !!(panelVis.visibility === 'hidden' || panelVis.opacity < 0.05) && panelVis.ariaHidden === 'true' && !afterClose.dom.panelOpen, panelVis);
  check('desktop/close: patCount и petCount выросли на 1, состояние согласовано', !!(afterClose.app.patCount === beforeClose.app.patCount + 1 && afterClose.cs.petCount === beforeClose.cs.petCount + 1 && afterClose.app.lastPetZone === closeZone && afterClose.state.catPetCount === afterClose.cs.petCount), { patCountBefore: beforeClose.app.patCount, patCountAfter: afterClose.app.patCount, petCountAfter: afterClose.cs.petCount, lastPetZone: afterClose.app.lastPetZone, stateCatPetCount: afterClose.state.catPetCount });
  check('desktop/close: ошибок консоли нет при закрытии во время поглаживания', errClose === 0, errors.slice(errBeforeClose));

  /* регрессия: печь и тесто */
  mark('desktop: regression oven/dough');
  const reg = { oven: {}, dough: {} };
  const errBeforeReg = errors.length;
  await waitCameraSettle(page, 350, 12000);
  await page.locator('.hotspot.is-visible[data-id="oven"]').first().click({ timeout: 20000 });
  reg.oven.opened = await waitPanelOpen(page, 30000);
  await waitCameraSettle(page, 300, 12000);
  reg.oven.title = await page.locator('#panelTitle').textContent();
  reg.oven.hasPetDeck = await page.locator('#panelScroll .pet-deck').count();
  await page.locator('#panelClose').click({ timeout: 10000 });
  reg.oven.closed = await waitPanelClosed(page, 12000);
  await waitCameraSettle(page, 350, 12000);
  await page.locator('.hotspot.is-visible[data-id="dough"]').first().click({ timeout: 20000 });
  reg.dough.opened = await waitPanelOpen(page, 30000);
  await waitCameraSettle(page, 300, 12000);
  reg.dough.title = await page.locator('#panelTitle').textContent();
  reg.dough.hasPetDeck = await page.locator('#panelScroll .pet-deck').count();
  await page.locator('#panelClose').click({ timeout: 10000 });
  reg.dough.closed = await waitPanelClosed(page, 12000);
  await waitCameraSettle(page, 350, 12000);
  reg.errorsAdded = errors.length - errBeforeReg;
  REPORT.desktop.regression = reg;
  check('desktop/regression: карточка печи открывается и закрывается, .pet-deck отсутствует', !!(reg.oven.opened && reg.oven.title && reg.oven.title.indexOf('печь') !== -1 && reg.oven.closed && reg.oven.hasPetDeck === 0), reg.oven);
  check('desktop/regression: карточка теста открывается и закрывается, .pet-deck отсутствует', !!(reg.dough.opened && reg.dough.title && reg.dough.title.indexOf('Мука') !== -1 && reg.dough.closed && reg.dough.hasPetDeck === 0), reg.dough);
  check('desktop/regression: ошибок консоли нет после печи и теста', reg.errorsAdded === 0, errors.slice(errBeforeReg));
  await context.close();
}

function peaksOf(cs) {
  return { progress: cs.progress, handOpacity: cs.handOpacity, squint: cs.squint, purr: cs.purr, tailWag: cs.tailWag, earsFlat: cs.earsFlat, headLift: cs.headLift, eyeOpenScale: cs.eyeOpenScale };
}

/* ---------- mobile ---------- */
async function runMobile(browser) {
  mark('mobile: load');
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  const page = await context.newPage();
  page.on('console', (m) => { if (m.type() === 'error') errors.push({ tag: 'mobile', kind: 'console', text: m.text() }); });
  page.on('pageerror', (e) => errors.push({ tag: 'mobile', kind: 'pageerror', text: e.message }));
  await page.goto(URL, { waitUntil: 'load', timeout: 180000 });
  await page.waitForFunction(() => document.body.classList.contains('is-ready') && !!window.__teplyUgol && !!window.__teplyUgol.world && !!window.__teplyUgol.world.api, null, { timeout: 120000 });
  await page.waitForTimeout(5200);
  await installProbe(page);
  REPORT.mobile.ready = await page.evaluate(() => ({
    isReady: document.body.classList.contains('is-ready'),
    hasScene: !!(window.__teplyUgol && window.__teplyUgol.world && window.__teplyUgol.world.api),
    catHotspotVisible: !!document.querySelector('.hotspot.is-visible[data-id="cat"]'),
    innerWidth: window.innerWidth, innerHeight: window.innerHeight,
    docScrollWidth: document.documentElement.scrollWidth, bodyScrollWidth: document.body.scrollWidth,
    gpu: (() => { try { const c = document.querySelector('#stage'); const gl = c.getContext('webgl2') || c.getContext('webgl'); if (!gl) return null; const e = gl.getExtension('WEBGL_debug_renderer_info'); return e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER); } catch (err) { return null; } })()
  }));
  const mr = REPORT.mobile.ready;
  check('mobile: страница готова (is-ready, сцена, метка кота видна)', mr.isReady && mr.hasScene && mr.catHotspotVisible, mr);
  check('mobile: нет горизонтального overflow до открытия карточки', mr.docScrollWidth <= mr.innerWidth + 1 && mr.bodyScrollWidth <= mr.innerWidth + 1, { docScrollWidth: mr.docScrollWidth, bodyScrollWidth: mr.bodyScrollWidth, innerWidth: mr.innerWidth });
  check('mobile: ошибок консоли нет после загрузки', errors.filter((e) => e.tag === 'mobile').length === 0, errors.filter((e) => e.tag === 'mobile'));

  mark('mobile: open cat card');
  const errBeforeOpen = errors.length;
  const open = await openCatPanel(page);
  REPORT.mobile.open = open;
  const title = await page.locator('#panelTitle').textContent();
  check('mobile: карточка кота открылась по клику .hotspot[data-id="cat"]', !!(open.opened && title.indexOf('Булочка') !== -1), { opened: open.opened, title: title });
  check('mobile: в карточке есть .pet-deck и 4 .pet-zone', open.hasDeck, { deckCount: await page.locator('#panelScroll .pet-deck').count(), zoneCount: await page.locator('.pet-zone').count() });
  await page.screenshot({ path: QA + 'preview-cat-mobile-idle.png' });
  const idleBytes = fileBytes('preview-cat-mobile-idle.png');
  check('mobile: скриншот preview-cat-mobile-idle.png сохранён', idleBytes > 15000, { bytes: idleBytes });
  const L = await measureCatLayout(page);
  REPORT.mobile.layout = L;
  layoutButtonChecks('mobile', L, false);
  check('mobile: panel-card целиком в пределах экрана 390x844', !!(L && L.card && L.card.x >= -1 && L.card.right <= L.viewport.w + 1 && L.card.y >= -1 && L.card.bottom <= L.viewport.h + 1), L ? { card: L.card, viewport: L.viewport } : null);
  check('mobile: подписи кнопок не выходят за пределы кнопок', !!(L && ZONES.every((z) => L.zones[z] && L.zones[z].nameInButton && L.zones[z].hintInButton && L.zones[z].nameVisible)), L ? Object.fromEntries(ZONES.map((z) => [z, { nameInButton: L.zones[z].nameInButton, hintInButton: L.zones[z].hintInButton, nameVisible: L.zones[z].nameVisible }])) : null);
  const mIdle = await readAll(page);
  REPORT.mobile.idle = mIdle;
  check('mobile: исходное состояние покоя (active=null, handVisible=false, data-mood="idle")', mIdle.cs.active === null && mIdle.cs.handVisible === false && mIdle.dom.mood === 'idle' && mIdle.dom.activeBtns.length === 0 && mIdle.app.patCount === 0, { cs: mIdle.cs, mood: mIdle.dom.mood, activeBtns: mIdle.dom.activeBtns, app: mIdle.app });
  check('mobile: ошибок консоли нет после открытия карточки', errors.length - errBeforeOpen === 0, errors.slice(errBeforeOpen));

  mark('mobile: pet chin');
  const errBeforeChin = errors.length;
  const beforeChin = await readAll(page);
  await startRec(page, 'mobile-chin');
  await page.locator('.pet-zone[data-zone="chin"]').click({ timeout: 15000 });
  const focusInfo = await page.evaluate(() => { const ae = document.activeElement; return { isPetZone: !!(ae && ae.classList && ae.classList.contains('pet-zone')), zone: ae && ae.dataset ? (ae.dataset.zone || null) : null }; });
  const entered = await waitFor(page, (z) => { const cs = window.__teplyUgol.world.api.getCatState(); return cs.active === z && cs.progress > 0.35 && cs.handVisible === true; }, 'chin', 60000, 'mobile chin active');
  const shot = await shotWithState(page, 'preview-cat-mobile');
  const snap = shot.before;
  const completed = await waitFor(page, () => {
    try {
      const cs = window.__teplyUgol.world.api.getCatState();
      const n = document.querySelector('#panelNote');
      const act = document.querySelectorAll('.pet-zone.is-active').length;
      return cs.active === null && cs.handVisible === false && !!n && n.textContent.indexOf('погладили') !== -1 && act === 0;
    } catch (err) { return false; }
  }, null, 180000, 'mobile chin complete');
  await page.waitForTimeout(350);
  const afterChin = await readAll(page);
  const recChin = await collectRec(page);
  const aChin = analyzeStroke(recChin, 'chin', 'mobile-chin');
  const shotSum = summarizeShot(shot);
  REPORT.mobile.chin = { before: beforeChin, snapshot: snap, shot: shotSum, after: afterChin, analysis: aChin, entered: entered, completed: completed, focusInfo: focusInfo };
  const errChin = errors.length - errBeforeChin;
  check('mobile/chin: клик принят; active==="chin", progress>0.35, handVisible=true', !!(entered && snap.cs.active === 'chin' && snap.cs.progress > 0.35 && snap.cs.handVisible === true), { entered: entered, active: snap.cs.active, progress: rnd(snap.cs.progress), handVisible: snap.cs.handVisible });
  check('mobile/chin: скриншот preview-cat-mobile.png снят при активной руке', !!(shotSum.bytes > 15000 && shot.before.cs.active === 'chin' && shot.before.cs.handVisible === true), { file: shotSum.file, bytes: shotSum.bytes, shotMs: shotSum.ms, beforeProgress: rnd(shot.before.cs.progress), beforeHandOpacity: rnd(shot.before.cs.handOpacity), afterActive: shot.after.cs.active });
  check('mobile/chin: handOpacity > 0.5 и headLift >= ' + LIMITS.peak.chin.headLiftMin + ' на пике', !!(snap.cs.handOpacity > LIMITS.handOpacityAtShotMin && aChin.peaks.handOpacity > LIMITS.handOpacityAtShotMin && aChin.peaks.headLift >= LIMITS.peak.chin.headLiftMin), { handOpacityAtSnapshot: rnd(snap.cs.handOpacity), handOpacityPeak: rnd(aChin.peaks.handOpacity), headLiftPeak: rnd(aChin.peaks.headLift), squintPeak: rnd(aChin.peaks.squint), threshold: LIMITS.peak.chin.headLiftMin });
  check('mobile/chin: .pet-zone.is-active="chin", #panelNote[data-mood="chin"] и текст реакции', !!(snap.dom.activeBtns.length === 1 && snap.dom.activeBtns[0] === 'chin' && snap.dom.mood === 'chin' && snap.dom.noteText && snap.dom.noteText.trim().length > 20 && aChin.domMismatchCount === 0), { activeBtns: snap.dom.activeBtns, mood: snap.dom.mood, noteText: snap.dom.noteText, mismatches: aChin.domMismatchCount });
  check('mobile/chin: завершилось (active===null, рука исчезла, «погладили», mood="chin")', !!(completed && afterChin.cs.active === null && afterChin.cs.handVisible === false && afterChin.cs.handOpacity <= LIMITS.handOpacityIdleMax && afterChin.dom.noteText.indexOf('погладили') !== -1 && afterChin.dom.mood === 'chin' && afterChin.dom.activeBtns.length === 0), { completed: completed, afterActive: afterChin.cs.active, afterHandVisible: afterChin.cs.handVisible, afterHandOpacity: rnd(afterChin.cs.handOpacity), mood: afterChin.dom.mood, noteText: afterChin.dom.noteText });
  check('mobile/chin: patCount=1, lastPetZone="chin", petCount=1, getState согласован', !!(afterChin.app.patCount === 1 && afterChin.app.lastPetZone === 'chin' && afterChin.cs.petCount === 1 && afterChin.state.catPetCount === 1 && afterChin.state.catZone === 'chin'), { patCount: afterChin.app.patCount, lastPetZone: afterChin.app.lastPetZone, petCount: afterChin.cs.petCount, stateCatPetCount: afterChin.state.catPetCount, stateCatZone: afterChin.state.catZone });
  check('mobile/chin: ошибок консоли нет во время и после поглаживания', errChin === 0, errors.slice(errBeforeChin));

  mark('mobile: close');
  const errBeforeClose = errors.length;
  await page.locator('#panelClose').click({ timeout: 10000 });
  const closed = await waitPanelClosed(page, 10000);
  await waitCameraSettle(page, 350, 12000);
  const closeInfo = await page.evaluate(() => { const p = document.querySelector('#infoPanel'); const s = getComputedStyle(p); const c = window.__teplyUgol.world.api.getCatState(); return { panelOpen: p.classList.contains('is-open'), ariaHidden: p.getAttribute('aria-hidden'), visibility: s.visibility, opacity: parseFloat(s.opacity), bodyPanelOpen: document.body.classList.contains('panel-open'), csActive: c.active, handVisible: c.handVisible, docScrollWidth: document.documentElement.scrollWidth, bodyScrollWidth: document.body.scrollWidth, innerWidth: window.innerWidth }; });
  REPORT.mobile.close = { closed: closed, info: closeInfo };
  check('mobile: карточка закрылась по #panelClose, рука не осталась (active=null, handVisible=false)', !!(closed && !closeInfo.panelOpen && closeInfo.ariaHidden === 'true' && closeInfo.csActive === null && closeInfo.handVisible === false), closeInfo);
  check('mobile: нет горизонтального overflow после закрытия', closeInfo.docScrollWidth <= closeInfo.innerWidth + 1 && closeInfo.bodyScrollWidth <= closeInfo.innerWidth + 1, { docScrollWidth: closeInfo.docScrollWidth, bodyScrollWidth: closeInfo.bodyScrollWidth, innerWidth: closeInfo.innerWidth });
  check('mobile: ошибок консоли нет после закрытия', errors.length - errBeforeClose === 0, errors.slice(errBeforeClose));
  await context.close();
}

/* ---------- итог ---------- */
function finalize(fatal) {
  REPORT.generatedAt = new Date().toISOString();
  REPORT.fatal = fatal || null;
  if (fatal) {
    results.push({ name: 'fatal: выполнение скрипта прервано', pass: false, info: fatal });
    FAILS += 1;
  }
  check('общий итог: ошибок консоли и pageerror нет (desktop + mobile)', errors.length === 0, errors.slice());
  REPORT.results = results;
  REPORT.failCount = FAILS;
  REPORT.errors = errors;
  let out = REPORT.observed.peaksByZone || {};
  const stateByZones = {};
  for (const z of ZONES) {
    const zd = REPORT.desktop.zones[z];
    if (zd) {
      stateByZones[z] = {
        snapshot: peaksOf(zd.snapshot.cs),
        peaks: { progress: rnd(zd.analysis.peaks.progress), handOpacity: rnd(zd.analysis.peaks.handOpacity), squint: rnd(zd.analysis.peaks.squint), purr: rnd(zd.analysis.peaks.purr), tailWag: rnd(zd.analysis.peaks.tailWag), earsFlat: rnd(zd.analysis.peaks.earsFlat), headLift: rnd(zd.analysis.peaks.headLift), minEyeOpenScale: rnd(zd.analysis.peaks.minEyeOpenScale) },
        domAtPeak: { activeBtns: zd.snapshot.dom.activeBtns, mood: zd.snapshot.dom.mood, noteText: zd.snapshot.dom.noteText },
        after: { active: zd.after.cs.active, phase: zd.after.cs.phase, handVisible: zd.after.cs.handVisible, handOpacity: zd.after.cs.handOpacity, petCount: zd.after.cs.petCount, patCount: zd.after.app.patCount, lastPetZone: zd.after.app.lastPetZone, mood: zd.after.dom.mood, noteText: zd.after.dom.noteText },
        phasesActive: zd.analysis.phasesActive
      };
    }
  }
  const summary = {
    stateByZones: stateByZones,
    dominance: REPORT.desktop.dominance,
    switch: REPORT.desktop.switch ? REPORT.desktop.switch.analysis : null,
    close: REPORT.desktop.close ? { handHiddenMs: REPORT.desktop.close.handHiddenMs, afterActive: REPORT.desktop.close.after.cs.active, afterHandVisible: REPORT.desktop.close.after.cs.handVisible, afterHandOpacity: REPORT.desktop.close.after.cs.handOpacity, panelVis: REPORT.desktop.close.panelVis } : null,
    mobile: REPORT.mobile.chin ? { snapshot: peaksOf(REPORT.mobile.chin.snapshot.cs), domAtPeak: { activeBtns: REPORT.mobile.chin.snapshot.dom.activeBtns, mood: REPORT.mobile.chin.snapshot.dom.mood, noteText: REPORT.mobile.chin.snapshot.dom.noteText }, peaks: { handOpacity: rnd(REPORT.mobile.chin.analysis.peaks.handOpacity), headLift: rnd(REPORT.mobile.chin.analysis.peaks.headLift), squint: rnd(REPORT.mobile.chin.analysis.peaks.squint) } } : null
  };
  REPORT.stateByZones = stateByZones;
  try { fs.writeFileSync(OUT, JSON.stringify(REPORT, null, 2), 'utf8'); } catch (e) { console.error('WRITE_JSON_ERR ' + String(e)); }
  console.log('SUMMARY PASS ' + (results.length - FAILS) + ' / FAIL ' + FAILS + ' / TOTAL ' + results.length);
  console.log('STATE_BY_ZONES ' + JSON.stringify(summary.stateByZones));
  console.log('ERRORS ' + JSON.stringify(errors));
  console.log('FAILCOUNT ' + FAILS);
  console.log('JSON ' + OUT);
  if (fatal) console.log('FATAL ' + fatal);
}

async function main() {
  if (!fs.existsSync(QA)) fs.mkdirSync(QA, { recursive: true });
  const htmlPath = ROOT + 'index.html';
  if (!fs.existsSync(htmlPath)) { console.error('PREFLIGHT index.html не найден: ' + htmlPath); process.exitCode = 2; return; }
  const html = fs.readFileSync(htmlPath, 'utf8');
  if (html.indexOf('pet-zone') === -1) { console.error('PREFLIGHT index.html не содержит .pet-zone — сборка ещё не готова'); process.exitCode = 2; return; }
  const targets = ['preview-cat-idle.png', 'preview-cat-head.png', 'preview-cat-back.png', 'preview-cat-neck.png', 'preview-cat-chin.png', 'preview-cat-mobile-idle.png', 'preview-cat-mobile.png'];
  for (const f of targets) { try { fs.unlinkSync(QA + f); } catch (e) {} }
  let fatal = null;
  let browser = null;
  try {
    browser = await chromium.launch({ headless: true, executablePath: EXE, args: LAUNCH_ARGS });
    await runDesktop(browser);
    await runMobile(browser);
  } catch (e) {
    fatal = String((e && e.stack) || e);
    console.error('FATAL ' + fatal);
  } finally {
    if (browser) { try { await browser.close(); } catch (e) {} }
  }
  finalize(fatal);
  if (fatal) process.exitCode = 1;
}
main();
