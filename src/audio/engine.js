/**
 * audio/engine.js — ядро звукового движка диорамы «Пекарня · Тёплый угол».
 * ============================================================================
 * Публичный API и жизненный цикл: createAudioEngine(options?) → объект с методами
 * unlock, isUnlocked, setMuted, isMuted, setMusic, isMusicOn, playSfx, startAmbience,
 * stopAmbience, isAmbienceOn, getStats, dispose. Здесь же: разделяемый runtime rt,
 * состояние движка, построение графа Web Audio, lookahead-планировщик вальса
 * и оркестрация эмбиента. Синтез, партитура и голоса — в core.js; SFX и эмбиент —
 * в sfx.js. Модуль ничего не делает при импорте: AudioContext создаётся только
 * внутри unlock() (вызывать из жеста пользователя). До unlock() все методы
 * безопасны; после dispose() — тоже (возвращают false/0, не бросают).
 *
 * ВАЖНО: звук включается ТОЛЬКО по жесту пользователя. Пример:
 *   import { createAudioEngine } from './audio.js';
 *   const audio = createAudioEngine();
 *   button.addEventListener('click', async () => {
 *     if (await audio.unlock()) { audio.startAmbience(); audio.setMusic(true); }
 *   });
 *   audio.playSfx('bell');
 *
 * Параметры createAudioEngine(options?):
 *   options.context     — готовый AudioContext (для embed/тестов; dispose() закроет его);
 *   options.destination — AudioNode для выхода (по умолчанию context.destination).
 *
 * Порядок: createAudioEngine() → unlock() (жест) → setMusic/startAmbience/playSfx → dispose().
 * ============================================================================
 */

import {
  MASTER_LEVEL, MUSIC_LEVEL, SFX_BUS_LEVEL, BPM, STEP_SEC, BARS,
  STEPS_PER_BAR, STEPS_PER_LOOP, LOOP_SEC, MUSIC_TICK_MS, MUSIC_LOOKAHEAD,
  rampParam, hardStopVoice, fadeOutVoice, fadeBus, later, cancelLater,
  runAmbienceCleanup, SCORE, musicBoxNote, padChord, pizzBass, pahChord,
} from './core.js';
import { SFX_PLAYERS, startAmbienceInternal, stopAmbienceInternal } from './sfx.js';

// ─────────────────────────────────────────────────────────────────────────────
// Граф и состояние: общие помощники
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Применяет текущее состояние mute к master gain (плавно, за fade секунд).
 * Вызывается из unlock() (fade 0.12) и setMuted() (fade 0.16).
 */
function applyMaster(rt, fade) {
  if (!rt.ctx || !rt.masterGain) return;
  try {
    rampParam(rt.masterGain.gain, rt.muted ? 0 : MASTER_LEVEL, fade, rt.ctx.currentTime);
  } catch (_) { /* ignore */ }
}

// ── Построение графа (только из unlock) ──────────────────────────────────────

/**
 * Создаёт граф Web Audio один раз: master (0.5) → мягкий лимитер → destination;
 * musicBus (0.26) через LP-фильтр pad, sfxBus (1.0), ambienceBus (0).
 * Повторный вызов при готовом rt.ctx возвращает true. При ошибке граф не остаётся
 * полупостроенным: узлы отключаются, поля rt сбрасываются, возвращается false.
 */
function buildGraph(rt) {
  if (rt.ctx) return true;
  const opts = rt.opts;
  let c = null;
  try {
    if (opts.context) {
      c = opts.context;
    } else {
      const Ctor = typeof globalThis !== 'undefined'
        ? (globalThis.AudioContext || globalThis.webkitAudioContext)
        : null;
      if (!Ctor) return false;
      try { c = new Ctor({ latencyHint: 'interactive' }); } catch (_) { c = new Ctor(); }
    }
    if (!c) return false;

    const masterGain = c.createGain();
    masterGain.gain.value = 0;
    const limiter = c.createDynamicsCompressor();
    limiter.threshold.value = -6;
    limiter.knee.value = 8;
    limiter.ratio.value = 12;
    limiter.attack.value = 0.003;
    limiter.release.value = 0.22;

    const musicBus = c.createGain();
    musicBus.gain.value = 0;
    const sfxBus = c.createGain();
    sfxBus.gain.value = SFX_BUS_LEVEL;
    const ambienceBus = c.createGain();
    ambienceBus.gain.value = 0;
    const padFilter = c.createBiquadFilter();
    padFilter.type = 'lowpass';
    padFilter.frequency.value = 1050;
    padFilter.Q.value = 0.5;
    padFilter.connect(musicBus);

    musicBus.connect(masterGain);
    sfxBus.connect(masterGain);
    ambienceBus.connect(masterGain);
    masterGain.connect(limiter);
    limiter.connect(opts.destination || c.destination);

    const previousHandler = c.onstatechange;
    c.onstatechange = (event) => {
      try { if (typeof previousHandler === 'function') previousHandler.call(c, event); } catch (_) { /* ignore */ }
      handleContextState(rt);
    };

    rt.ctx = c;
    rt.destination = opts.destination || c.destination;
    rt.masterGain = masterGain;
    rt.limiter = limiter;
    rt.musicBus = musicBus;
    rt.padFilter = padFilter;
    rt.sfxBus = sfxBus;
    rt.ambienceBus = ambienceBus;
    rt.noiseCache.clear();
    return true;
  } catch (_) {
    // Если что-то не удалось — не оставляем полупостроенный граф.
    try {
      for (const node of [rt.padFilter, rt.musicBus, rt.sfxBus, rt.ambienceBus, rt.masterGain, rt.limiter]) {
        if (node) node.disconnect();
      }
    } catch (_e) { /* ignore */ }
    rt.ctx = null;
    rt.masterGain = null;
    rt.limiter = null;
    rt.musicBus = null;
    rt.padFilter = null;
    rt.sfxBus = null;
    rt.ambienceBus = null;
    return false;
  }
}

/** Возобновляет контекст (если он не running/closed) и сообщает, работает ли он. */
async function ensureRunning(rt) {
  const c = rt.ctx;
  if (!c || rt.disposed) return false;
  if (c.state === 'running') return true;
  if (c.state === 'closed') return false;
  try {
    await c.resume();
  } catch (_) { /* ignore */ }
  return c.state === 'running';
}

/** Реакция на смену состояния контекста (например, браузер сам возобновил звук). */
function handleContextState(rt) {
  if (rt.disposed || !rt.ctx) return;
  try {
    if (rt.ctx.state === 'running') {
      if (rt.wantMusic && rt.musicTimer === null) startMusicInternal(rt);
      if (rt.wantAmbience && !rt.ambience) startAmbienceInternal(rt);
    }
  } catch (_) { /* ignore */ }
}

// ─────────────────────────────────────────────────────────────────────────────
// Музыка: lookahead-планировщик вальса (партитура и инструменты — в core.js)
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Ставит в очередь все события шага партитуры (melody / pad / bass / pah).
 * Ошибка одного голоса глушится, чтобы не ломать планировщик и остальные события.
 */
function scheduleStep(rt, step, at) {
  const events = SCORE[step];
  if (!events) return;
  for (let i = 0; i < events.length; i++) {
    const ev = events[i];
    try {
      if (ev.kind === 'melody') {
        musicBoxNote(rt, at, ev.freq, ev.vel, -0.12);
      } else if (ev.kind === 'pad') {
        padChord(rt, at, ev.freqs, ev.dur);
      } else if (ev.kind === 'bass') {
        pizzBass(rt, at, ev.freq, ev.vel);
      } else if (ev.kind === 'pah') {
        pahChord(rt, at, ev.freqs, ev.vel);
      }
    } catch (_) { /* один голос не должен ломать планировщик */ }
  }
}

/**
 * Lookahead-тик: планирует все шаги партитуры, попадающие в окно [now, horizon).
 * При троттлинге таймера (фоновая вкладка) горизонт адаптивно расширяется,
 * чтобы не было провалов; при подвисании/возобновлении контекста курсор
 * перескакивает на ближайшую границу такта, не проигрывая пропущенное «залпом».
 */
function musicTick(rt) {
  if (rt.disposed || !rt.wantMusic || !rt.ctx || rt.ctx.state !== 'running') {
    rt.musicLastTick = 0;
    return;
  }
  const now = rt.ctx.currentTime;
  const gap = rt.musicLastTick > 0 ? Math.max(0, now - rt.musicLastTick) : 0;
  rt.musicLastTick = now;
  const horizon = now + Math.min(1.25, Math.max(MUSIC_LOOKAHEAD, gap + 0.3));
  let guard = 0;
  while (guard++ < 96) {
    const scheduledAt = rt.musicStartTime + rt.stepCursor * STEP_SEC;
    if (scheduledAt > horizon) break;
    if (scheduledAt < now - 0.22) {
      // Отстали (контекст был приостановлен/таймер троттлился): прыгаем на следующий такт.
      const elapsedSteps = Math.ceil(((now + 0.03) - rt.musicStartTime) / STEP_SEC);
      const nextBarStep = Math.ceil(elapsedSteps / STEPS_PER_BAR) * STEPS_PER_BAR;
      rt.stepCursor = Math.max(rt.stepCursor + 1, nextBarStep);
      continue;
    }
    const step = rt.stepCursor % STEPS_PER_LOOP;
    const at = Math.max(scheduledAt, now + 0.012);
    scheduleStep(rt, step, at);
    rt.stepCursor++;
  }
}

/**
 * Запускает планировщик вальса: быстро добивает затухающие голоса прошлого
 * запуска, плавно поднимает musicBus до MUSIC_LEVEL (0.26), ставит старт
 * musicStartTime = now + 0.14 и взводит setInterval(musicTick, 30 мс).
 */
function startMusicInternal(rt) {
  if (rt.disposed || !rt.ctx || rt.ctx.state !== 'running' || rt.musicTimer !== null) return;
  const now = rt.ctx.currentTime;
  // Если от прошлой остановки остались затухающие голоса — быстро добиваем их.
  for (const v of Array.from(rt.musicVoices)) {
    try { fadeOutVoice(v, now, 0.04); } catch (_) { /* ignore */ }
  }
  fadeBus(rt, rt.musicBus.gain, MUSIC_LEVEL, 0.85);
  rt.musicStartTime = now + 0.14;
  rt.stepCursor = 0;
  rt.musicLastTick = 0;
  musicTick(rt);
  rt.musicTimer = setInterval(() => musicTick(rt), MUSIC_TICK_MS);
}

/**
 * Останавливает планировщик: clearInterval, musicTimer = null, musicLastTick = 0,
 * плавно (0.22 с) гасит musicBus и запускает fadeOutVoice для всех musicVoices.
 */
function stopMusicInternal(rt) {
  if (rt.musicTimer !== null) {
    clearInterval(rt.musicTimer);
    rt.musicTimer = null;
  }
  rt.musicLastTick = 0;
  if (!rt.ctx) return;
  const now = rt.ctx.currentTime;
  fadeBus(rt, rt.musicBus.gain, 0, 0.22);
  for (const v of Array.from(rt.musicVoices)) {
    try { fadeOutVoice(v, now, 0.14); } catch (_) { /* ignore */ }
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Публичные методы (принимают rt; наружу отдаются как замыкания в createAudioEngine)
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Создаёт AudioContext (и граф) один раз и возобновляет его. Вызывать из
 * обработчика жеста пользователя (клик/тап/клавиша). Если до unlock() уже
 * вызывали setMusic(true)/startAmbience(), они стартуют прямо здесь.
 * @returns {Promise<boolean>} true — контекст в состоянии 'running'; false — Web Audio
 *   недоступен, запуск не удался или движок уже disposed. Исключений не бросает.
 */
async function unlock(rt) {
  if (rt.disposed) return false;
  try {
    if (!buildGraph(rt)) return false;
    const ok = await ensureRunning(rt);
    if (!ok || rt.disposed) return false;
    applyMaster(rt, 0.12);
    if (rt.wantMusic && rt.musicTimer === null) startMusicInternal(rt);
    if (rt.wantAmbience && !rt.ambience) startAmbienceInternal(rt);
    return true;
  } catch (_) {
    return false;
  }
}

/**
 * @returns {boolean} true, когда контекст создан и реально работает
 *   (state === 'running'); после dispose() — false.
 */
function isUnlocked(rt) {
  if (rt.disposed) return false;
  try { return !!(rt.ctx && rt.ctx.state === 'running'); } catch (_) { return false; }
}

/**
 * Плавно (≈0.16 с) уводит master gain в 0 (muted=true) или возвращает к 0.5.
 * Желаемые состояния музыки и эмбиента сохраняются: после unmute звук вернётся.
 * @param {boolean} value
 * @returns {boolean} итоговое состояние mute.
 */
function setMuted(rt, value) {
  try {
    const next = !!value;
    if (rt.muted === next) return rt.muted;
    rt.muted = next;
    if (!rt.disposed) applyMaster(rt, 0.16);
    return rt.muted;
  } catch (_) {
    return rt.muted;
  }
}

/** @returns {boolean} текущее состояние mute (желаемое; master gain уже движется к нему). */
function isMuted(rt) {
  return rt.muted;
}

/**
 * Запускает/останавливает тихий вальс (3/4, 84 BPM, 16 тактов, бесшовный цикл).
 * До unlock() запоминает намерение: музыка стартует после unlock(). Повторные
 * вызовы идемпотентны; остановка плавно гасит шину и голоса, чистит таймер.
 * @param {boolean} on
 * @returns {Promise<boolean>} фактическое желаемое состояние (true — включена/будет).
 */
async function setMusic(rt, on) {
  if (rt.disposed) return false;
  try {
    const want = !!on;
    rt.wantMusic = want;
    if (!want) {
      stopMusicInternal(rt);
      return false;
    }
    if (!rt.ctx) return true; // намерение: стартует после unlock()
    if (rt.ctx.state !== 'running') {
      await ensureRunning(rt);
    }
    if (rt.disposed) return false;
    if (rt.wantMusic && rt.ctx && rt.ctx.state === 'running') {
      if (rt.musicTimer === null) startMusicInternal(rt);
    }
    return rt.wantMusic;
  } catch (_) {
    return rt.wantMusic && !rt.disposed;
  }
}

/** @returns {boolean} желаемое состояние музыки (учитывает будущий unlock). */
function isMusicOn(rt) {
  return !rt.disposed && rt.wantMusic;
}

/**
 * Одноразовый звуковой эффект. Имена: 'bell', 'ovenDoor', 'fireUp', 'flour',
 * 'switch', 'purr', 'chime'. Повторные/одновременные вызовы допустимы; голоса
 * подчищаются сами по onended.
 * @param {string} name
 * @returns {boolean} true — звук поставлен в очередь; false — до unlock, в mute,
 *   при неизвестном имени или после dispose().
 */
function playSfx(rt, name) {
  if (rt.disposed || rt.muted) return false;
  if (!rt.ctx || rt.ctx.state !== 'running') return false;
  if (typeof name !== 'string' || !Object.prototype.hasOwnProperty.call(SFX_PLAYERS, name)) return false;
  try {
    const player = SFX_PLAYERS[name];
    const at = rt.ctx.currentTime + 0.008;
    player(rt, at);
    return true;
  } catch (_) {
    return false;
  }
}

/**
 * Включает тихий фон: гул комнаты, «воздух», дыхание печи и редкие трески.
 * До unlock() (или при приостановленном контексте) запоминает намерение и
 * мягко пробует resume; фактический запуск — в unlock()/handleContextState().
 * @returns {boolean} true — намерение принято; false — после dispose().
 */
function startAmbience(rt) {
  if (rt.disposed) return false;
  try {
    rt.wantAmbience = true;
    if (rt.ctx && rt.ctx.state === 'running') {
      startAmbienceInternal(rt);
    } else if (rt.ctx) {
      // Контекст уже создан, но приостановлен: попробуем мягко возобновить.
      try {
        const p = rt.ctx.resume();
        if (p && typeof p.catch === 'function') p.catch(() => {});
      } catch (_) { /* ignore */ }
    }
    return true;
  } catch (_) {
    return false;
  }
}

/**
 * Плавно (≈0.16 с) останавливает эмбиент, останавливает источники и
 * освобождает его узлы (отключение отложено на 320 мс).
 * @returns {boolean} всегда false (как в исходном API).
 */
function stopAmbience(rt) {
  if (rt.disposed) return false;
  try {
    rt.wantAmbience = false;
    stopAmbienceInternal(rt);
  } catch (_) { /* ignore */ }
  return false;
}

/** @returns {boolean} желаемое состояние эмбиента (учитывает будущий unlock). */
function isAmbienceOn(rt) {
  return !rt.disposed && rt.wantAmbience;
}

/**
 * Диагностика для QA: состояние контекста, mute, желаемые флаги музыки/эмбиента,
 * число живых голосов по наборам, позиция планировщика (stepCursor, nextStepTime),
 * уровни и число отложенных cleanup-таймеров. Никогда не бросает: при сбое —
 * { disposed, error: true }.
 * @returns {object}
 */
function getStats(rt) {
  try {
    return {
      disposed: rt.disposed,
      unlocked: isUnlocked(rt),
      muted: rt.muted,
      musicOn: rt.wantMusic && !rt.disposed,
      ambienceOn: rt.wantAmbience && !rt.disposed,
      contextState: rt.ctx ? rt.ctx.state : 'none',
      musicTimerRunning: rt.musicTimer !== null,
      ambienceTimerRunning: !!(rt.ambience && rt.ambience.timer !== null),
      sfxVoices: rt.sfxVoices.size,
      musicVoices: rt.musicVoices.size,
      ambienceVoices: rt.ambienceVoices.size,
      totalVoices: rt.sfxVoices.size + rt.musicVoices.size + rt.ambienceVoices.size,
      stepCursor: rt.stepCursor,
      currentTime: rt.ctx ? rt.ctx.currentTime : 0,
      musicStartTime: rt.musicStartTime,
      nextStepTime: (rt.musicTimer !== null && rt.ctx) ? rt.musicStartTime + rt.stepCursor * STEP_SEC : null,
      loopDuration: LOOP_SEC,
      bpm: BPM,
      bars: BARS,
      masterLevel: MASTER_LEVEL,
      musicLevel: MUSIC_LEVEL,
      pendingCleanupTimers: rt.cleanupTimers.size,
    };
  } catch (_) {
    return { disposed: rt.disposed, error: true };
  }
}

/**
 * Полная идемпотентная остановка: чистит таймеры (музыка/эмбиент/cleanup),
 * жёстко глушит все голоса, отключает узлы, снимает onstatechange и закрывает
 * AudioContext (включая переданный через options.context). Повторный вызов и
 * вызовы после dispose() безопасны: методы возвращают false/0.
 * @returns {void}
 */
function dispose(rt) {
  if (rt.disposed) return;
  rt.disposed = true;
  rt.wantMusic = false;
  rt.wantAmbience = false;
  try {
    if (rt.musicTimer !== null) { clearInterval(rt.musicTimer); rt.musicTimer = null; }
    if (rt.ambience) {
      const a = rt.ambience;
      rt.ambience = null;
      if (a.timer !== null) clearInterval(a.timer);
      for (const s of a.sources) { try { s.stop(); } catch (_) { /* ignore */ } }
      for (const n of a.nodes) { try { n.disconnect(); } catch (_) { /* ignore */ } }
      for (const s of a.sources) { try { s.disconnect(); } catch (_) { /* ignore */ } }
    }
    if (rt.ambienceCleanup) {
      const pending = rt.ambienceCleanup;
      rt.ambienceCleanup = null;
      cancelLater(rt, pending.id);
      try { pending.fn(); } catch (_) { /* ignore */ }
    }
    for (const id of Array.from(rt.cleanupTimers)) {
      try { clearTimeout(id); } catch (_) { /* ignore */ }
    }
    rt.cleanupTimers.clear();
    for (const set of [rt.sfxVoices, rt.musicVoices, rt.ambienceVoices]) {
      for (const voice of Array.from(set)) hardStopVoice(voice);
      set.clear();
    }
    // Если движок так и не был разбужен, но ему передали готовый AudioContext
    // через options.context — закрываем и его (движок считается владельцем).
    const c = rt.ctx || (rt.opts && rt.opts.context) || null;
    if (c) {
      try { c.onstatechange = null; } catch (_) { /* ignore */ }
      rt.ctx = null;
      for (const node of [rt.padFilter, rt.musicBus, rt.sfxBus, rt.ambienceBus, rt.masterGain, rt.limiter]) {
        try { if (node) node.disconnect(); } catch (_) { /* ignore */ }
      }
      try {
        const p = c.close();
        if (p && typeof p.catch === 'function') p.catch(() => {});
      } catch (_) { /* ignore */ }
    }
    rt.masterGain = null;
    rt.limiter = null;
    rt.musicBus = null;
    rt.padFilter = null;
    rt.sfxBus = null;
    rt.ambienceBus = null;
    rt.noiseCache.clear();
    rt.musicStartTime = 0;
    rt.stepCursor = 0;
    rt.musicLastTick = 0;
    rt.ambienceCleanup = null;
  } catch (_) { /* dispose никогда не бросает */ }
}

// ─────────────────────────────────────────────────────────────────────────────
// createAudioEngine
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Создаёт независимый звуковой движок пекарни.
 * @param {{ context?: AudioContext, destination?: AudioNode }} [options]
 * @returns {{
 *   unlock: () => Promise<boolean>,
 *   isUnlocked: () => boolean,
 *   setMuted: (muted: boolean) => boolean,
 *   isMuted: () => boolean,
 *   setMusic: (on: boolean) => Promise<boolean>,
 *   isMusicOn: () => boolean,
 *   playSfx: (name: string) => boolean,
 *   startAmbience: () => boolean,
 *   stopAmbience: () => boolean,
 *   isAmbienceOn: () => boolean,
 *   getStats: () => object,
 *   dispose: () => void
 * }}
 */
export function createAudioEngine(options = {}) {
  const opts = options && typeof options === 'object' ? options : {};

  // Разделяемый runtime: граф Web Audio, наборы голосов и состояние движка.
  const rt = {
    opts,
    ctx: null,
    destination: null,
    masterGain: null,
    limiter: null,
    musicBus: null,
    padFilter: null,
    sfxBus: null,
    ambienceBus: null,
    sfxVoices: new Set(),
    musicVoices: new Set(),
    ambienceVoices: new Set(),
    noiseCache: new Map(),
    // Состояние движка (всё изменяемое живёт в rt, чтобы модульные функции
    // планировщика/эмбиента работали с одним runtime):
    //   disposed        — движок остановлен; публичные методы возвращают false/0;
    //   muted           — желаемый mute (master плавно едет к 0/0.5);
    //   wantMusic       — желаемая музыка (переживает unlock и mute);
    //   wantAmbience    — желаемый эмбиент;
    //   musicTimer      — id setInterval планировщика или null;
    //   musicStartTime  — время старта музыкального цикла в часах контекста;
    //   stepCursor      — номер следующего шага сетки (0..95);
    //   musicLastTick   — прошлый currentTime на тике (адаптивный горизонт);
    //   ambience        — { timer, nextCrackle, lastTick, sources, nodes } | null;
    //   ambienceCleanup — { id, fn } отложенное отключение узлов эмбиента;
    //   cleanupTimers   — Set id таймеров, которые надо снять в dispose().
    disposed: false,
    muted: false,
    wantMusic: false,
    wantAmbience: false,
    musicTimer: null,
    musicStartTime: 0,
    stepCursor: 0,
    musicLastTick: 0,
    ambience: null,            // { timer, nextCrackle, lastTick, sources, nodes }
    ambienceCleanup: null,     // { id, fn } — отложенное отключение узлов эмбиента
    cleanupTimers: new Set(),
  };

  return {
    unlock: () => unlock(rt),
    isUnlocked: () => isUnlocked(rt),
    setMuted: (value) => setMuted(rt, value),
    isMuted: () => isMuted(rt),
    setMusic: (on) => setMusic(rt, on),
    isMusicOn: () => isMusicOn(rt),
    playSfx: (name) => playSfx(rt, name),
    startAmbience: () => startAmbience(rt),
    stopAmbience: () => stopAmbience(rt),
    isAmbienceOn: () => isAmbienceOn(rt),
    getStats: () => getStats(rt),
    dispose: () => dispose(rt),
  };
}

