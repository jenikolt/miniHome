/**
 * audio/sfx.js — процедурные SFX и эмбиент пекарни (Web Audio, чистый синтез).
 * ============================================================================
 * Семь одноразовых эффектов: 'bell', 'ovenDoor', 'fireUp', 'flour', 'switch',
 * 'purr', 'chime' (карта SFX_PLAYERS) плюс эмбиент: случайные трески печи,
 * гул комнаты, «воздух» и дыхание печи. Каждый вызов создаёт голос в общем
 * runtime rt (sfxVoices / ambienceVoices) и подключает его к sfxBus /
 * ambienceBus; голоса сами отключаются по onended. Импорт модуля не создаёт
 * AudioContext и не обращается к DOM.
 *
 * Модуль не самостоятелен: его вызывают планировщик и публичный API из
 * engine.js. Общий runtime rt и все помощники синтеза — в core.js.
 */

import {
  AMB, AMBIENCE_LEVEL, AMBIENCE_TICK_MS, AMBIENCE_LOOKAHEAD,
  makeVoice, addNode, addFade, fadeOutVoice,
  makeNoiseSource, makeOsc, makeGain, makeFilter, makePanner, percEnvelope,
  getNoiseBuffer, noteFreq, fadeBus, later, runAmbienceCleanup,
} from './core.js';

// ─────────────────────────────────────────────────────────────────────────────
// SFX: процедурные эффекты. Каждый создаёт голос в rt.sfxVoices → rt.sfxBus.
// ─────────────────────────────────────────────────────────────────────────────

/** Латунный колокольчик: несколько негармонических партиалов с затуханием + щелчок язычка. */
function sfxBell(rt, t0) {
  const c = rt.ctx;
  const voice = makeVoice(rt.sfxVoices);
  // Выход подобран по теоретическому пику суммы партиалов (все стартуют с фазы 0):
  // без лимитера пик ≈ 0.29, чтобы колокольчик не перегружал мастер и не выбивался из ряда SFX.
  const out = addFade(voice, makeGain(rt, voice, 0.62));
  out.connect(rt.sfxBus);

  const base = 1174.66; // D6 — тёплый «ресторанный» колокольчик
  const partials = [
    { ratio: 0.5, amp: 0.10, decay: 1.45 },     // низкая «бочка» для тепла
    { ratio: 1.0, amp: 0.46, decay: 1.55 },     // основной тон
    { ratio: 1.0035, amp: 0.15, decay: 1.35 },  // биения
    { ratio: 2.31, amp: 0.19, decay: 1.0 },
    { ratio: 3.58, amp: 0.095, decay: 0.7 },
    { ratio: 4.93, amp: 0.055, decay: 0.48 },
    { ratio: 6.71, amp: 0.032, decay: 0.33 },
    { ratio: 8.24, amp: 0.018, decay: 0.22 },
  ];
  for (const p of partials) {
    const osc = makeOsc(rt, voice, 'sine', base * p.ratio);
    const g = addNode(voice, c.createGain());
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(p.amp, t0 + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + p.decay);
    osc.connect(g);
    g.connect(out);
    osc.start(t0);
    osc.stop(t0 + p.decay + 0.03);
  }
  // короткий металлический «дзинь» язычка
  const strike = makeNoiseSource(rt, voice, 'white', 0.25, false);
  const bp = makeFilter(rt, voice, 'bandpass', 5400, 1.1);
  const sg = addNode(voice, c.createGain());
  percEnvelope(sg.gain, t0, 0.16, 0.0015, t0 + 0.045);
  strike.connect(bp);
  bp.connect(sg);
  sg.connect(out);
  strike.start(t0);
  strike.stop(t0 + 0.06);
}

/** Щелчок выключателя: две микрo-атаки (нажатие/отпускание) + мягкий деревянный «ток». */
function sfxSwitch(rt, t0) {
  const c = rt.ctx;
  const voice = makeVoice(rt.sfxVoices);
  const out = addFade(voice, makeGain(rt, voice, 1.71));
  out.connect(rt.sfxBus);

  const click = (at, freq, q, peak, dur) => {
    const noise = makeNoiseSource(rt, voice, 'white', 0.25, false);
    const bp = makeFilter(rt, voice, 'bandpass', freq, q);
    const g = addNode(voice, c.createGain());
    percEnvelope(g.gain, at, peak, 0.0012, at + dur);
    noise.connect(bp);
    bp.connect(g);
    g.connect(out);
    noise.start(at);
    noise.stop(at + dur + 0.03);
  };
  click(t0, 3300, 1.6, 0.55, 0.018);
  click(t0 + 0.058, 3900, 2.0, 0.32, 0.014);

  // Короткий тональный «тик» для чёткости на маленьких динамиках.
  const tick = makeOsc(rt, voice, 'triangle', 2400);
  const tickG = addNode(voice, c.createGain());
  percEnvelope(tickG.gain, t0, 0.075, 0.001, t0 + 0.012);
  tick.connect(tickG);
  tickG.connect(out);
  tick.start(t0);
  tick.stop(t0 + 0.03);
  const tick2 = makeOsc(rt, voice, 'triangle', 2900);
  const tick2G = addNode(voice, c.createGain());
  percEnvelope(tick2G.gain, t0 + 0.058, 0.045, 0.001, t0 + 0.07);
  tick2.connect(tick2G);
  tick2G.connect(out);
  tick2.start(t0 + 0.058);
  tick2.stop(t0 + 0.09);

  // Деревянный корпус: треугольник с падением высоты.
  const body = makeOsc(rt, voice, 'triangle', 190);
  body.frequency.setValueAtTime(190, t0);
  body.frequency.exponentialRampToValueAtTime(128, t0 + 0.035);
  const lp = makeFilter(rt, voice, 'lowpass', 720, 0.7);
  const bg = addNode(voice, c.createGain());
  percEnvelope(bg.gain, t0, 0.24, 0.002, t0 + 0.05);
  body.connect(lp);
  lp.connect(bg);
  bg.connect(out);
  body.start(t0);
  body.stop(t0 + 0.08);
}

/** Мягкий пуф муки: низкочастотный шумовой выдох + второй, более тихий «оседающий» пуф. */
function sfxFlour(rt, t0) {
  const c = rt.ctx;
  const voice = makeVoice(rt.sfxVoices);
  const out = addFade(voice, makeGain(rt, voice, 1.59));
  out.connect(rt.sfxBus);

  // основной пуф: белый шум → LP со спадом 1600→420 Гц → HP 140
  {
    const noise = makeNoiseSource(rt, voice, 'white', 0.9, false);
    const lp = makeFilter(rt, voice, 'lowpass', 1600, 0.7);
    lp.frequency.setValueAtTime(1600, t0);
    lp.frequency.exponentialRampToValueAtTime(420, t0 + 0.32);
    const hp = makeFilter(rt, voice, 'highpass', 140, 0.6);
    const g = addNode(voice, c.createGain());
    percEnvelope(g.gain, t0, 0.5, 0.024, t0 + 0.38);
    noise.connect(lp);
    lp.connect(hp);
    hp.connect(g);
    g.connect(out);
    noise.start(t0);
    noise.stop(t0 + 0.42);
  }
  // мягкий низкий «подушечный» толчок
  {
    const thud = makeOsc(rt, voice, 'sine', 86);
    const g = addNode(voice, c.createGain());
    percEnvelope(g.gain, t0 + 0.004, 0.13, 0.016, t0 + 0.15);
    thud.connect(g);
    g.connect(out);
    thud.start(t0 + 0.004);
    thud.stop(t0 + 0.17);
  }
  // второй, чуть более поздний и тихий пуф (мука оседает)
  {
    const at = t0 + 0.085;
    const noise = makeNoiseSource(rt, voice, 'white', 0.45, false);
    const bp = makeFilter(rt, voice, 'bandpass', 850, 0.65);
    const g = addNode(voice, c.createGain());
    percEnvelope(g.gain, at, 0.16, 0.026, at + 0.26);
    noise.connect(bp);
    bp.connect(g);
    g.connect(out);
    noise.start(at, 0.11);
    noise.stop(at + 0.3);
  }
}

/** Печная дверца: скрип (пила через узкие полосы + вибрато + трение) и глухой стук. */
function sfxOvenDoor(rt, t0) {
  const c = rt.ctx;
  const voice = makeVoice(rt.sfxVoices);
  const out = addFade(voice, makeGain(rt, voice, 1.09));
  out.connect(rt.sfxBus);

  const creakEnd = t0 + 0.5;

  // Скрип: пилообразный осциллятор с «гуляющей» высотой и вибрато.
  {
    const saw = makeOsc(rt, voice, 'sawtooth', 188);
    saw.frequency.setValueAtTime(188, t0);
    saw.frequency.linearRampToValueAtTime(148, t0 + 0.16);
    saw.frequency.linearRampToValueAtTime(164, t0 + 0.3);
    saw.frequency.linearRampToValueAtTime(126, creakEnd);

    const vib = makeOsc(rt, voice, 'sine', 11.5);
    const vibDepth = makeGain(rt, voice, 7);
    vib.connect(vibDepth);
    vibDepth.connect(saw.frequency);
    vib.start(t0);
    vib.stop(creakEnd + 0.03);
    const wob = makeOsc(rt, voice, 'sine', 3.6);
    const wobDepth = makeGain(rt, voice, 4);
    wob.connect(wobDepth);
    wobDepth.connect(saw.frequency);
    wob.start(t0);
    wob.stop(creakEnd + 0.03);

    const env = addNode(voice, c.createGain());
    env.gain.setValueAtTime(0.0001, t0);
    env.gain.linearRampToValueAtTime(0.18, t0 + 0.05);
    env.gain.linearRampToValueAtTime(0.23, t0 + 0.16);
    env.gain.linearRampToValueAtTime(0.1, t0 + 0.28);
    env.gain.linearRampToValueAtTime(0.2, t0 + 0.4);
    env.gain.linearRampToValueAtTime(0.0001, creakEnd + 0.02);
    env.connect(out);

    const bp1 = makeFilter(rt, voice, 'bandpass', 640, 7);
    const g1 = makeGain(rt, voice, 0.9);
    saw.connect(bp1);
    bp1.connect(g1);
    g1.connect(env);
    const bp2 = makeFilter(rt, voice, 'bandpass', 1450, 9);
    const g2 = makeGain(rt, voice, 0.45);
    saw.connect(bp2);
    bp2.connect(g2);
    g2.connect(env);

    // трение: узкополосный шум, промодулированный той же огибающей
    const fr = makeNoiseSource(rt, voice, 'white', 0.65, false);
    const fbp = makeFilter(rt, voice, 'bandpass', 760, 2.6);
    const fg = addNode(voice, c.createGain());
    fg.gain.setValueAtTime(0.0001, t0);
    fg.gain.linearRampToValueAtTime(0.38, t0 + 0.08);
    fg.gain.linearRampToValueAtTime(0.25, t0 + 0.22);
    fg.gain.linearRampToValueAtTime(0.42, t0 + 0.38);
    fg.gain.linearRampToValueAtTime(0.0001, creakEnd + 0.02);
    fr.connect(fbp);
    fbp.connect(fg);
    fg.connect(env);
    fr.start(t0);
    fr.stop(creakEnd + 0.05);

    saw.start(t0);
    saw.stop(creakEnd + 0.05);
  }

  // Глухой стук закрытой дверцы.
  const tt = t0 + 0.5;
  {
    const thud = makeOsc(rt, voice, 'sine', 112);
    thud.frequency.setValueAtTime(112, tt);
    thud.frequency.exponentialRampToValueAtTime(48, tt + 0.11);
    const g = addNode(voice, c.createGain());
    percEnvelope(g.gain, tt, 0.62, 0.007, tt + 0.24);
    thud.connect(g);
    g.connect(out);
    thud.start(tt);
    thud.stop(tt + 0.27);

    const knock = makeNoiseSource(rt, voice, 'white', 0.3, false);
    const lp = makeFilter(rt, voice, 'lowpass', 380, 0.8);
    const kg = addNode(voice, c.createGain());
    percEnvelope(kg.gain, tt, 0.34, 0.004, tt + 0.11);
    knock.connect(lp);
    lp.connect(kg);
    kg.connect(out);
    knock.start(tt);
    knock.stop(tt + 0.14);

    const latch = makeOsc(rt, voice, 'triangle', 235);
    const lg = addNode(voice, c.createGain());
    percEnvelope(lg.gain, tt + 0.002, 0.11, 0.003, tt + 0.058);
    latch.connect(lg);
    lg.connect(out);
    latch.start(tt + 0.002);
    latch.stop(tt + 0.08);
  }
}

/** Вспышка/розжиг печи: низкий «вумп», шумовой whoosh со свипом полосы, шипение и потрескивания. */
function sfxFireUp(rt, t0) {
  const c = rt.ctx;
  const voice = makeVoice(rt.sfxVoices);
  const out = addFade(voice, makeGain(rt, voice, 1.27));
  out.connect(rt.sfxBus);

  // низкий «вумп»
  {
    const whump = makeOsc(rt, voice, 'sine', 82);
    whump.frequency.setValueAtTime(82, t0);
    whump.frequency.exponentialRampToValueAtTime(44, t0 + 0.3);
    const g = addNode(voice, c.createGain());
    percEnvelope(g.gain, t0, 0.5, 0.03, t0 + 0.42);
    whump.connect(g);
    g.connect(out);
    whump.start(t0);
    whump.stop(t0 + 0.45);
  }

  // whoosh: полоса шума, уходящая вверх и затем мягко вниз
  {
    const noise = makeNoiseSource(rt, voice, 'white', 1.2, false);
    const bp = makeFilter(rt, voice, 'bandpass', 260, 0.85);
    bp.frequency.setValueAtTime(260, t0);
    bp.frequency.exponentialRampToValueAtTime(1500, t0 + 0.16);
    bp.frequency.exponentialRampToValueAtTime(520, t0 + 0.85);
    const g = addNode(voice, c.createGain());
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(0.46, t0 + 0.09);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.82);
    noise.connect(bp);
    bp.connect(g);
    g.connect(out);
    noise.start(t0);
    noise.stop(t0 + 0.86);
  }

  // шипение искр
  {
    const hiss = makeNoiseSource(rt, voice, 'white', 1.0, false);
    const hp = makeFilter(rt, voice, 'highpass', 1700, 0.6);
    const g = addNode(voice, c.createGain());
    percEnvelope(g.gain, t0, 0.085, 0.07, t0 + 0.55);
    hiss.connect(hp);
    hp.connect(g);
    g.connect(out);
    hiss.start(t0, 0.18);
    hiss.stop(t0 + 0.6);
  }

  // отдельные потрескивания/попы, разбросанные по времени
  const pops = [
    [0.06, 0.16, 1500], [0.13, 0.10, 2400], [0.21, 0.15, 1100],
    [0.29, 0.09, 2900], [0.38, 0.12, 1700], [0.47, 0.07, 3400],
    [0.58, 0.10, 1300], [0.68, 0.065, 2600], [0.8, 0.08, 1900],
  ];
  for (let i = 0; i < pops.length; i++) {
    const at = t0 + pops[i][0];
    const dur = pops[i][1];
    const noise = makeNoiseSource(rt, voice, 'white', 0.9, false);
    const bp = makeFilter(rt, voice, 'bandpass', pops[i][2], 2.2);
    const g = addNode(voice, c.createGain());
    percEnvelope(g.gain, at, pops[i][2] > 2500 ? 0.07 : 0.12, 0.002, at + dur);
    noise.connect(bp);
    bp.connect(g);
    g.connect(out);
    noise.start(at, 0.25 + i * 0.03);
    noise.stop(at + dur + 0.04);
  }
}

/**
 * Мурчание кошки ~2.35 с (на всю ласку): низкочастотное «ррр» — розовый шум
 * через LP 270 Гц, амплитудно-модулированный ~24.5 Гц, плюс низкий пилообразный тон и саб.
 */
function sfxPurr(rt, t0) {
  const c = rt.ctx;
  const DUR = 2.35;
  const end = t0 + DUR;
  const voice = makeVoice(rt.sfxVoices);
  const out = addFade(voice, makeGain(rt, voice, 1.04));
  out.connect(rt.sfxBus);

  // Амплитудная модуляция «ррр»: 24.5 Гц ± лёгкое покачивание частоты.
  const am = addNode(voice, c.createGain());
  am.gain.value = 0.55;
  const lfo = makeOsc(rt, voice, 'sine', 24.5);
  const rateLfo = makeOsc(rt, voice, 'sine', 0.85);
  const rateDepth = makeGain(rt, voice, 1.6);
  rateLfo.connect(rateDepth);
  rateDepth.connect(lfo.frequency);
  const amDepth = makeGain(rt, voice, 0.43);
  lfo.connect(amDepth);
  amDepth.connect(am.gain);
  lfo.start(t0);
  rateLfo.start(t0);
  lfo.stop(end + 0.08);
  rateLfo.stop(end + 0.08);

  // Тело: розовый шум → LP 270 Гц → амплитудный модулятор.
  {
    const noise = makeNoiseSource(rt, voice, 'pink', 3.0, true);
    const lp = makeFilter(rt, voice, 'lowpass', 270, 0.9);
    const g = makeGain(rt, voice, 1.7);
    noise.connect(lp);
    lp.connect(g);
    g.connect(am);
    noise.start(t0, 0.37);
    noise.stop(end + 0.07);
  }
  // Низкий «горловой» тон: пила 61 Гц → LP 330 Гц.
  {
    const saw = makeOsc(rt, voice, 'sawtooth', 61);
    const lp = makeFilter(rt, voice, 'lowpass', 330, 1.1);
    const g = makeGain(rt, voice, 0.34);
    saw.connect(lp);
    lp.connect(g);
    g.connect(am);
    saw.start(t0);
    saw.stop(end + 0.07);
  }
  // Саб для маленьких динамиков: 49 Гц (2 × 24.5).
  {
    const sub = makeOsc(rt, voice, 'sine', 49);
    const g = makeGain(rt, voice, 0.16);
    sub.connect(g);
    g.connect(am);
    sub.start(t0);
    sub.stop(end + 0.07);
  }

  // Общая огибающая: мягкий вдох → ровное урчание → выдох.
  const env = addFade(voice, makeGain(rt, voice, 0.0001));
  env.gain.setValueAtTime(0.0001, t0);
  env.gain.linearRampToValueAtTime(0.62, t0 + 0.2);
  env.gain.linearRampToValueAtTime(0.72, t0 + 0.68);
  env.gain.linearRampToValueAtTime(0.68, t0 + 1.42);
  env.gain.linearRampToValueAtTime(0.6, t0 + 1.9);
  env.gain.linearRampToValueAtTime(0.0001, end);
  am.connect(env);
  env.connect(out);
}

/** Нежные искры: восходящая россыпь тихих колокольчиков-глокеншпилей с пэннингом. */
function sfxChime(rt, t0) {
  const c = rt.ctx;
  const voice = makeVoice(rt.sfxVoices);
  const out = addFade(voice, makeGain(rt, voice, 2.35));
  out.connect(rt.sfxBus);

  const events = [
    [0.0, 'D6', 0.2, -0.35],
    [0.075, 'A6', 0.15, 0.42],
    [0.15, 'F#6', 0.18, -0.12],
    [0.235, 'B6', 0.13, 0.28],
    [0.33, 'E6', 0.16, -0.3],
    [0.44, 'D7', 0.1, 0.16],
    [0.57, 'A6', 0.11, 0.36],
    [0.7, 'F#6', 0.075, -0.22],
  ];
  const partials = [
    { ratio: 1.0, amp: 1.0, decay: 0.72 },
    { ratio: 2.0, amp: 0.24, decay: 0.44 },
    { ratio: 2.76, amp: 0.14, decay: 0.3 },
    { ratio: 5.4, amp: 0.05, decay: 0.18 },
  ];
  for (const ev of events) {
    const start = t0 + ev[0];
    const freq = noteFreq(ev[1]);
    const amp = ev[2];
    const panner = makePanner(rt, voice, ev[3]);
    panner.connect(out);
    for (const p of partials) {
      const osc = makeOsc(rt, voice, 'sine', freq * p.ratio);
      const g = addNode(voice, c.createGain());
      g.gain.setValueAtTime(0.0001, start);
      g.gain.linearRampToValueAtTime(amp * p.amp, start + 0.003);
      g.gain.exponentialRampToValueAtTime(0.0001, start + p.decay);
      osc.connect(g);
      g.connect(panner);
      osc.start(start);
      osc.stop(start + p.decay + 0.03);
    }
  }
}

export const SFX_PLAYERS = {
  bell: sfxBell,
  ovenDoor: sfxOvenDoor,
  fireUp: sfxFireUp,
  flour: sfxFlour,
  switch: sfxSwitch,
  purr: sfxPurr,
  chime: sfxChime,
};

// ─────────────────────────────────────────────────────────────────────────────
// Трески печи: редкие случайные tick / pop / snap в rt.ambienceVoices
// ─────────────────────────────────────────────────────────────────────────────

/** Один случайный треск печи (tick / pop / snap) в общий набор rt.ambienceVoices. */
function scheduleCrackle(rt, t) {
  const c = rt.ctx;
  if (!rt.ambienceBus) return;
  const voice = makeVoice(rt.ambienceVoices);
  const sink = makePanner(rt, voice, -0.36 + Math.random() * 0.56);
  sink.connect(rt.ambienceBus);

  // Короткая шумовая вспышка в узкой полосе.
  const burst = (at, dur, freq, q, peak) => {
    const noise = makeNoiseSource(rt, voice, 'white', 0.5, false);
    const bp = makeFilter(rt, voice, 'bandpass', freq, q);
    const g = addNode(voice, c.createGain());
    percEnvelope(g.gain, at, peak, 0.0015, at + dur);
    noise.connect(bp);
    bp.connect(g);
    g.connect(sink);
    try { noise.start(at, Math.random() * 0.14); } catch (_) { noise.start(at); }
    noise.stop(at + dur + 0.03);
    addFade(voice, g);
  };

  const roll = Math.random();
  if (roll < 0.58) {
    // сухой высокий «тик»
    const dur = 0.016 + Math.random() * 0.045;
    const freq = 1400 + Math.random() * 2800;
    burst(t, dur, freq, 2.5 + Math.random() * 3.5, 0.036 + Math.random() * 0.088);
    if (Math.random() < 0.3) {
      burst(t + 0.011 + Math.random() * 0.012, dur * 0.6, freq * (1.2 + Math.random() * 0.5), 3.5, 0.032 + Math.random() * 0.048);
    }
  } else if (roll < 0.86) {
    // низкий «поп» с коротким щелчком
    const dur = 0.09 + Math.random() * 0.07;
    const f0 = 88 + Math.random() * 75;
    const osc = makeOsc(rt, voice, 'sine', f0);
    osc.frequency.setValueAtTime(f0, t);
    osc.frequency.exponentialRampToValueAtTime(f0 * 0.55, t + dur * 0.8);
    const g = addNode(voice, c.createGain());
    percEnvelope(g.gain, t, 0.072 + Math.random() * 0.08, 0.004, t + dur);
    osc.connect(g);
    g.connect(sink);
    addFade(voice, g);
    osc.start(t);
    osc.stop(t + dur + 0.03);
    burst(t, 0.022 + Math.random() * 0.012, 1500 + Math.random() * 2000, 2.0 + Math.random() * 2, 0.032 + Math.random() * 0.056);
  } else {
    // «снэп»: 2–3 микро-щелчка подряд
    const count = 2 + (Math.random() < 0.45 ? 1 : 0);
    let at = t;
    for (let k = 0; k < count; k++) {
      burst(at, 0.012 + Math.random() * 0.02, 1000 + Math.random() * 1900, 3 + Math.random() * 3, 0.04 + Math.random() * 0.064);
      at += 0.011 + Math.random() * 0.016;
    }
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Эмбиент: гул комнаты, «воздух», дыхание печи (состояние — в rt.ambience)
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Lookahead-тик эмбиента: планирует трески в окне [now, horizon).
 * Состояние живёт в rt.ambience = { timer, nextCrackle, lastTick, sources, nodes }.
 */
function ambienceTick(rt) {
  if (rt.disposed || !rt.ambience || !rt.ctx || rt.ctx.state !== 'running') {
    if (rt.ambience) rt.ambience.lastTick = 0;
    return;
  }
  const now = rt.ctx.currentTime;
  const gap = rt.ambience.lastTick > 0 ? Math.max(0, now - rt.ambience.lastTick) : 0;
  rt.ambience.lastTick = now;
  const horizon = now + Math.min(1.25, Math.max(AMBIENCE_LOOKAHEAD, gap + 0.3));
  if (rt.ambience.nextCrackle < now - 0.28) rt.ambience.nextCrackle = now + 0.08 + Math.random() * 0.18;
  let guard = 0;
  while (rt.ambience.nextCrackle < horizon && guard++ < 16) {
    const at = Math.max(rt.ambience.nextCrackle, now + 0.012);
    try { scheduleCrackle(rt, at); } catch (_) { /* ignore */ }
    // Неровный ритм: в среднем ~3.5 треска в секунду, с паузами до ~0.66 с.
    rt.ambience.nextCrackle += 0.06 + Math.pow(Math.random(), 1.7) * 0.6;
  }
}

/**
 * Запускает эмбиент (только при работающем контексте): гул комнаты, «воздух»
 * и дыхание печи — три зацикленных шумовых слоя с медленными LFO.
 * Повторный вызов идемпотентен; состояние — в rt.ambience.
 */
function startAmbienceInternal(rt) {
  if (rt.disposed || !rt.ctx || rt.ctx.state !== 'running' || rt.ambience) return;
  const c = rt.ctx;
  const now = c.currentTime;
  const start = now + 0.06;
  runAmbienceCleanup(rt);
  fadeBus(rt, rt.ambienceBus.gain, AMBIENCE_LEVEL, 0.9);

  const a = { timer: null, nextCrackle: start + 0.35, lastTick: 0, sources: [], nodes: [] };
  const bus = rt.ambienceBus;
  const keep = (src) => { a.sources.push(src); a.nodes.push(src); return src; };

  // 1) Гул комнаты: коричневый шум, LP 220 Гц / HP 30 Гц, медленное «дыхание» громкости.
  try {
    const src = c.createBufferSource();
    src.buffer = getNoiseBuffer(rt, 'brown', 5);
    src.loop = true;
    const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 30; hp.Q.value = 0.5;
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 220; lp.Q.value = 0.5;
    const g = c.createGain(); g.gain.value = AMB.hum;
    src.connect(hp); hp.connect(lp); lp.connect(g); g.connect(bus);
    const lfo = c.createOscillator(); lfo.type = 'sine'; lfo.frequency.value = 0.07;
    const lfoDepth = c.createGain(); lfoDepth.gain.value = AMB.hum * 0.16;
    lfo.connect(lfoDepth); lfoDepth.connect(g.gain);
    lfo.start(start);
    src.start(start, 0.4);
    keep(src); keep(lfo); a.nodes.push(hp, lp, g, lfoDepth);
  } catch (_) { /* ignore */ }

  // 2) «Воздух» комнаты: едва слышная полоса шума ~650 Гц с медленной волной.
  try {
    const src = c.createBufferSource();
    src.buffer = getNoiseBuffer(rt, 'white', 4);
    src.loop = true;
    const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 650; bp.Q.value = 0.45;
    const g = c.createGain(); g.gain.value = AMB.air;
    src.connect(bp); bp.connect(g); g.connect(bus);
    const lfo = c.createOscillator(); lfo.type = 'sine'; lfo.frequency.value = 0.11;
    const lfoDepth = c.createGain(); lfoDepth.gain.value = AMB.air * 0.4;
    lfo.connect(lfoDepth); lfoDepth.connect(g.gain);
    lfo.start(start);
    src.start(start, 1.3);
    keep(src); keep(lfo); a.nodes.push(bp, g, lfoDepth);
  } catch (_) { /* ignore */ }

  // 3) Дыхание печи: розовый шум LP 330 / HP 55 с двумя медленными LFO.
  try {
    const src = c.createBufferSource();
    src.buffer = getNoiseBuffer(rt, 'pink', 4);
    src.loop = true;
    const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 55; hp.Q.value = 0.6;
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 330; lp.Q.value = 0.7;
    const g = c.createGain(); g.gain.value = AMB.fire;
    src.connect(hp); hp.connect(lp); lp.connect(g); g.connect(bus);
    const lfo1 = c.createOscillator(); lfo1.type = 'sine'; lfo1.frequency.value = 0.23;
    const lfo1Depth = c.createGain(); lfo1Depth.gain.value = AMB.fire * 0.28;
    lfo1.connect(lfo1Depth); lfo1Depth.connect(g.gain);
    const lfo2 = c.createOscillator(); lfo2.type = 'sine'; lfo2.frequency.value = 0.41;
    const lfo2Depth = c.createGain(); lfo2Depth.gain.value = AMB.fire * 0.18;
    lfo2.connect(lfo2Depth); lfo2Depth.connect(g.gain);
    lfo1.start(start); lfo2.start(start);
    src.start(start, 1.1);
    keep(src); keep(lfo1); keep(lfo2); a.nodes.push(hp, lp, g, lfo1Depth, lfo2Depth);
  } catch (_) { /* ignore */ }

  rt.ambience = a;
  a.timer = setInterval(() => ambienceTick(rt), AMBIENCE_TICK_MS);
  ambienceTick(rt);
}

/**
 * Плавно (≈0.16 с) останавливает эмбиент: гасит шину, останавливает источники
 * и откладывает отключение узлов на 320 мс. Трески в окне упреждения дозатухают.
 */
function stopAmbienceInternal(rt) {
  if (!rt.ambience) return;
  const a = rt.ambience;
  rt.ambience = null;
  if (a.timer !== null) {
    clearInterval(a.timer);
    a.timer = null;
  }
  const now = rt.ctx ? rt.ctx.currentTime : 0;
  if (rt.ctx && rt.ambienceBus) fadeBus(rt, rt.ambienceBus.gain, 0, 0.16);
  for (const src of a.sources) {
    try { src.stop(now + 0.2); } catch (_) { /* ignore */ }
  }
  const disposeNodes = () => {
    for (const n of a.nodes) { try { n.disconnect(); } catch (_) { /* ignore */ } }
    for (const s of a.sources) { try { s.disconnect(); } catch (_) { /* ignore */ } }
    a.nodes.length = 0;
    a.sources.length = 0;
  };
  runAmbienceCleanup(rt);
  const id = later(rt, disposeNodes, 320);
  rt.ambienceCleanup = { id, fn: disposeNodes };
  // Трески, уже запланированные в окне упреждения, быстро дозатухают.
  for (const v of Array.from(rt.ambienceVoices)) {
    try { fadeOutVoice(v, now, 0.07); } catch (_) { /* ignore */ }
  }
}

// Экспорт для engine.js: запуск/остановка эмбиента и карта SFX-плееров.
export { startAmbienceInternal, stopAmbienceInternal };

