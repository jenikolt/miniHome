/**
 * audio.js — автономный звуковой движок диорамы «Пекарня · Тёплый угол».
 * ============================================================================
 * Чистый синтез на Web Audio API: без внешних файлов, сэмплов, MIDI и сети.
 * Браузер: современный Chromium, ES module. Модуль ничего не делает при импорте
 * и не обращается к DOM: AudioContext создаётся только внутри unlock().
 *
 * ВАЖНО: звук включается ТОЛЬКО по жесту пользователя.
 * Браузеры не разрешают автозапуск звука. Вызывайте audio.unlock() из
 * обработчика клика/тапа/нажатия клавиши (например, по кнопке «Включить звук»).
 * До unlock() все методы безопасны: они ничего не создают и не бросают ошибок.
 *
 * Использование:
 *   import { createAudioEngine } from './audio.js';
 *   const audio = createAudioEngine();
 *   button.addEventListener('click', async () => {
 *     const ok = await audio.unlock();      // true — контекст запущен
 *     if (ok) { audio.startAmbience(); audio.setMusic(true); }
 *   });
 *   audio.playSfx('bell');                  // звонок колокольчика
 *   audio.setMuted(true);                   // плавно замьютить (состояние музыки сохраняется)
 *   audio.dispose();                        // полная остановка и освобождение ресурсов
 *
 * ── Публичный API (объект, который возвращает createAudioEngine) ────────────
 *   async unlock(): Promise<boolean>
 *       Создаёт AudioContext и master gain (один раз) и возобновляет контекст.
 *       Возвращает true, если контекст в состоянии 'running'; false — если Web Audio
 *       недоступен или запуск не удался (исключений не бросает).
 *   isUnlocked(): boolean
 *       true, когда контекст создан и реально работает (state === 'running').
 *   setMuted(muted: boolean): boolean
 *       Плавно (≈0.16 с) уводит master gain в 0 или возвращает к 0.5. Состояние
 *       музыки/эмбиента при этом не сбрасывается — после unmute звук вернётся.
 *   isMuted(): boolean
 *   async setMusic(on: boolean): Promise<boolean>
 *       Запускает/останавливает тихий вальс (3/4, 84 BPM, 16 тактов, бесшовный
 *       цикл). Плавное появление/затухание, очистка всех голосов и таймера.
 *       Можно звать до unlock(): намерение запомнится и музыка стартует после unlock().
 *       Возвращает фактическое желаемое состояние (true — включена/будет включена).
 *   isMusicOn(): boolean
 *   playSfx(name): boolean
 *       Одноразовый звуковой эффект. Имена: 'bell', 'ovenDoor', 'fireUp', 'flour',
 *       'switch', 'purr', 'chime'. Возвращает true, если звук поставлен в очередь;
 *       false — до unlock, в mute, при неизвестном имени или после dispose().
 *       Повторные/одновременные вызовы допустимы; голоса подчищаются сами.
 *   startAmbience(): boolean
 *       Включает тихий фон: гул комнаты, дыхание печи и редкое потрескивание.
 *       Если контекст ещё не запущен — намерение запомнится до unlock().
 *   stopAmbience(): boolean
 *       Плавно (≈0.16 с) останавливает эмбиент и освобождает его узлы. Возвращает false.
 *   isAmbienceOn(): boolean        (дополнительно) желаемое состояние эмбиента.
 *   getStats(): object             (дополнительно) диагностика для QA: состояние,
 *                                  число живых голосов, позиция планировщика.
 *   dispose(): void
 *       Идемпотентно: останавливает таймеры, глушит и отключает все голоса, закрывает
 *       AudioContext. После dispose() все методы безопасны и возвращают false/0.
 *
 * ── Необязательные параметры createAudioEngine(options?) ────────────────────
 *   options.context     — готовый AudioContext (для embed/тестов; тогда движок
 *                         использует его; dispose() всё равно закроет его);
 *   options.destination — AudioNode, куда подключить выход (по умолчанию
 *                         context.destination; удобно для анализа в QA).
 *   Без аргументов движок полностью самостоятелен.
 *
 * ── Звуковая картина (все уровни — линейные амплитуды, master = 0.5) ────────
 *   master 0.5 → мягкий лимитер (DynamicsCompressor: thr −6 дБ, ratio 12) → выход.
 *   musicBus 0.26: мелодия — музыкальная шкатулка/глокеншпиль (синусные партиалы
 *     с негармоническими обертонами 2.76/5.4, лёгкое биение), тёплый pad
 *     (треугольник+синус с расстройкой, LP 1050 Гц), пиццикато-бас (сэмпл-подобный
 *     синтез: основной тон + 2-я/3-я гармоники + треугольник, LP 680 Гц) и очень
 *     тихие «пах-пах» аккорды на 2-й и 3-й долях. Тональность D major с лидийскими
 *     акцентами (E/D, G#), 16 тактов: A (1–8) + B (9–16), ~34.29 с на цикл.
 *   sfxBus 1.0: короткие процедурные эффекты (см. playSfx).
 *   ambienceBus 0.9–1.0: шумовые полосы (коричневый/розовый/белый шум) + редкие
 *     трески; всё тихо и не навязчиво.
 *   Все огибающие начинаются/заканчиваются около нуля; каждый голос отслеживается
 *     и отключается по onended (нет накопления узлов). Никаких клиппингов.
 *
 * ── Проверка ─────────────────────────────────────────────────────────────────
 *   qa/audio-test.html — ручная панель (кнопки) и авто-смоук (?auto=1):
 *   измеряет пики/RMS на выходе, клиппинг, утечку голосов, mute, цикл музыки.
 * ============================================================================
 */

// ─────────────────────────────────────────────────────────────────────────────
// Константы движка
// ─────────────────────────────────────────────────────────────────────────────
const MASTER_LEVEL = 0.5;        // общая громкость (как требует ТЗ: ~0.5)
const MUSIC_LEVEL = 0.26;        // шина музыки (ТЗ: 0.22–0.3)
const AMBIENCE_LEVEL = 1.0;      // шина эмбиента (тихие источники заданы ниже)
const SFX_BUS_LEVEL = 1.0;       // шина эффектов

const BPM = 84;                  // темп вальса
const BEAT_SEC = 60 / BPM;       // 0.7142857 с — четверть
const BAR_SEC = BEAT_SEC * 3;    // 2.142857 с — такт 3/4
const STEP_SEC = BEAT_SEC / 2;   // шаг сетки — восьмая (0.357 с)
const BARS = 16;
const STEPS_PER_BAR = 6;
const STEPS_PER_LOOP = BARS * STEPS_PER_BAR;   // 96 шагов
const LOOP_SEC = STEPS_PER_LOOP * STEP_SEC;    // 34.2857 с
const MUSIC_TICK_MS = 30;        // период lookahead-таймера (ТЗ: 25–50 мс)
const MUSIC_LOOKAHEAD = 0.22;    // горизонт планирования, с
const AMBIENCE_TICK_MS = 90;
const AMBIENCE_LOOKAHEAD = 0.34;

// Баланс голосов музыки до шины musicBus (0.26) и master (0.5).
const MIX = {
  melody: 2.17,   // пик одной ноты шкатулки (сумма партиалов ≈ 0.87 × 2.17)
  pad: 0.246,     // общий пик аккорда pad (4 ноты × 2 осциллятора)
  bass: 1.09,     // пик пиццикато-баса
  pah: 0.64,      // пик тихого аккорда «пах» (2 ноты)
};

// Уровни источников эмбиента (до ambienceBus ≈ 1.0 и master 0.5).
const AMB = {
  hum: 0.09,      // гул комнаты (коричневый шум, HP 30 / LP 220 Гц)
  air: 0.0075,    // едва слышный «воздух» комнаты (полоса ~650 Гц)
  fire: 0.032,    // дыхание печи (розовый шум, LP 330 / HP 55 Гц)
};

// ─────────────────────────────────────────────────────────────────────────────
// Мелкие утилиты
// ─────────────────────────────────────────────────────────────────────────────
function clamp(value, lo, hi) {
  return value < lo ? lo : value > hi ? hi : value;
}

/** Детерминированный PRNG (mulberry32) — для воспроизводимых шумовых буферов. */
function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const NOISE_SEEDS = { white: 0x51f15e, pink: 0x9e3779b9, brown: 0x0b7e21 };

/**
 * Генерирует моно-шум: 'white' | 'pink' (фильтр Пола Келлета) | 'brown'
 * (интегрированный белый с утечкой). Пик нормализуется к 0.92.
 */
function makeNoiseData(length, kind, seed) {
  const data = new Float32Array(length);
  const rand = mulberry32(seed);
  if (kind === 'pink') {
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < length; i++) {
      const w = rand() * 2 - 1;
      b0 = 0.99886 * b0 + w * 0.0555179;
      b1 = 0.99332 * b1 + w * 0.0750759;
      b2 = 0.969 * b2 + w * 0.153852;
      b3 = 0.8665 * b3 + w * 0.3104856;
      b4 = 0.55 * b4 + w * 0.5329522;
      b5 = -0.7616 * b5 - w * 0.016898;
      data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11;
      b6 = w * 0.115926;
    }
  } else if (kind === 'brown') {
    let last = 0;
    for (let i = 0; i < length; i++) {
      const w = rand() * 2 - 1;
      last = (last + 0.02 * w) / 1.02;
      data[i] = last * 3.5;
    }
  } else {
    for (let i = 0; i < length; i++) data[i] = rand() * 2 - 1;
  }
  let peak = 0;
  for (let i = 0; i < length; i++) {
    const a = data[i] < 0 ? -data[i] : data[i];
    if (a > peak) peak = a;
  }
  const scale = peak > 1e-6 ? 0.92 / peak : 1;
  for (let i = 0; i < length; i++) data[i] *= scale;
  return data;
}

// ─────────────────────────────────────────────────────────────────────────────
// Голоса: учёт источников/узлов и гарантированная очистка
// ─────────────────────────────────────────────────────────────────────────────
function makeVoice(set) {
  const voice = {
    set,
    sources: new Set(),
    nodes: new Set(),
    fades: new Set(),   // GainNode-огибающие, которые плавно глушим при остановке
    alive: 0,
    done: false,
  };
  set.add(voice);
  return voice;
}

function addNode(voice, node) {
  voice.nodes.add(node);
  return node;
}

function addFade(voice, gainNode) {
  voice.fades.add(gainNode);
  return gainNode;
}

function addSrc(voice, src) {
  voice.sources.add(src);
  voice.nodes.add(src);
  voice.alive++;
  src.onended = () => {
    if (!voice.sources.delete(src)) return;
    voice.alive--;
    if (voice.alive <= 0) finalizeVoice(voice);
  };
  return src;
}

/** Отключает все узлы голоса и убирает его из активного набора. */
function finalizeVoice(voice) {
  if (voice.done) return;
  voice.done = true;
  if (voice.set) voice.set.delete(voice);
  for (const node of voice.nodes) {
    try { node.disconnect(); } catch (_) { /* уже отключён */ }
  }
  voice.nodes.clear();
  voice.sources.clear();
  voice.fades.clear();
}

/** Немедленная остановка без щелчка (dispose): глушим всё и отключаем. */
function hardStopVoice(voice) {
  if (!voice || voice.done) return;
  for (const src of voice.sources) {
    try { src.onended = null; } catch (_) { /* ignore */ }
    try { src.stop(); } catch (_) { /* уже остановлен */ }
  }
  finalizeVoice(voice);
}

/** Плавно глушит голос и останавливает его источники (для stopMusic/stopAmbience/dispose-фейдов). */
function fadeOutVoice(voice, when, fade) {
  if (!voice || voice.done) return;
  for (const gainNode of voice.fades) {
    try {
      holdParam(gainNode.gain, when);
      gainNode.gain.linearRampToValueAtTime(0, when + fade);
    } catch (_) { /* ignore */ }
  }
  const stopAt = when + fade + 0.025;
  for (const src of voice.sources) {
    try { src.stop(stopAt); } catch (_) { /* уже остановлен */ }
  }
}

/**
 * «Заморозить» параметр в момент when (обычно now) и далее управлять им вручную:
 * запоминаем текущее вычисленное значение, отменяем будущие события и ставим
 * якорь setValueAtTime. Это стандартный переносимый приём (polyfill для
 * cancelAndHoldAtTime): он работает одинаково в Chromium/Firefox/Safari и не
 * зависит от поддержки cancelAndHoldAtTime.
 */
function holdParam(param, when) {
  let current = 0;
  try { current = param.value; } catch (_) { current = 0; }
  try {
    param.cancelScheduledValues(when);
    param.setValueAtTime(current, when);
  } catch (_) {
    try { param.value = current; } catch (_e) { /* ignore */ }
  }
}

/** Плавный линейный переход параметра к target (шины, master). */
function rampParam(param, target, seconds, when) {
  try {
    const t = typeof when === 'number' ? when : 0;
    holdParam(param, t);
    param.linearRampToValueAtTime(target, t + seconds);
  } catch (_) {
    try { param.value = target; } catch (_e) { /* ignore */ }
  }
}

/** Короткая перкуссионная огибающая: 0 → peak за attack → exponential к 0 к decayEnd. */
function percEnvelope(param, t, peak, attack, decayEnd) {
  const end = Math.max(decayEnd, t + attack + 0.01);
  param.setValueAtTime(0.0001, t);
  param.linearRampToValueAtTime(Math.max(0.0002, peak), t + attack);
  param.exponentialRampToValueAtTime(0.0001, end);
}

// ─────────────────────────────────────────────────────────────────────────────
// Партитура вальса (оригинальная, D major + лидийские краски E/D и G#)
// ─────────────────────────────────────────────────────────────────────────────
const SEMITONE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

function noteToMidi(name) {
  const match = /^([A-G])(#|b)?(-?\d+)$/.exec(name);
  if (!match) return 69;
  const step = SEMITONE[match[1]];
  const accidental = match[2] === '#' ? 1 : match[2] === 'b' ? -1 : 0;
  return 12 * (Number(match[3]) + 1) + step + accidental;
}

function midiToFreq(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

function noteFreq(name) {
  return midiToFreq(noteToMidi(name));
}

// Гармония по тактам (0-based). A: 1–8, B: 9–16. D major; E/D = E major над басом D
// (лидийская #11, G#), E/D и E6 в мелодии дают светлый «пряничный» оттенок.
const BAR_CHORDS = [
  'D', 'Bm7', 'Em7', 'A7', 'D', 'E/D', 'G', 'A7',
  'G', 'F#m7', 'Em7', 'A7', 'D/F#', 'E/D', 'Em7', 'A7',
];

// Тёплые voicing-и pad: 4 ноты в регистре D3–A4.
const PAD_VOICINGS = {
  D: ['D3', 'A3', 'E4', 'F#4'],       // Dadd9
  Bm7: ['B3', 'D4', 'F#4', 'A4'],
  Em7: ['E3', 'B3', 'D4', 'G4'],
  A7: ['A3', 'C#4', 'E4', 'G4'],
  G: ['G3', 'B3', 'D4', 'A4'],        // Gadd9
  'E/D': ['E3', 'G#3', 'B3', 'E4'],   // E major над D
  'F#m7': ['F#3', 'A3', 'C#4', 'E4'],
  'D/F#': ['D3', 'A3', 'F#4', 'A4'],
};

// Очень тихие «пах»-аккорды на 2-й и 3-й долях (2 ноты в среднем регистре).
const PAH_VOICINGS = {
  D: ['F#4', 'A4'],
  Bm7: ['D4', 'F#4'],
  Em7: ['G4', 'B4'],
  A7: ['E4', 'G4'],
  G: ['D4', 'G4'],
  'E/D': ['G#4', 'B4'],
  'F#m7': ['F#4', 'A4'],
  'D/F#': ['F#4', 'A4'],
};

// Бас-пиццикато: корень на 1-ю долю каждого такта.
const BAR_BASS = {
  D: 'D2', Bm7: 'B1', Em7: 'E2', A7: 'A1', G: 'G1',
  'E/D': 'D2', 'F#m7': 'F#2', 'D/F#': 'F#2',
};

// Мелодия: [доля внутри такта (0..2, шаг 0.5), нота, длительность в долях, velocity].
// Фразы: A1 (1–4): восходящие терции→нисходящий каданс; A2 (5–8): лидийский взлёт
// G#5–B5–E6; B (9–16): светлый подъём и возврат к доминанте A7 → D.
const MELODY = [
  // A, такты 1–8
  [[0, 'F#5', 1, 1.0], [1, 'A5', 1, 0.86], [2, 'D6', 1, 0.94]],
  [[0, 'B5', 1.5, 0.95], [1.5, 'A5', 0.5, 0.72], [2, 'F#5', 1, 0.85]],
  [[0, 'G5', 1, 0.9], [1, 'B5', 1, 0.85], [2, 'D6', 1, 0.95]],
  [[0, 'E6', 1.5, 1.0], [1.5, 'C#6', 0.5, 0.76], [2, 'A5', 1, 0.86]],
  [[0, 'A5', 1, 0.92], [1, 'F#5', 0.5, 0.75], [1.5, 'A5', 0.5, 0.72], [2, 'D6', 1, 0.96]],
  [[0, 'G#5', 1, 0.94], [1, 'B5', 1, 0.88], [2, 'E6', 1, 0.98]],
  [[0, 'D6', 1, 0.95], [1, 'B5', 1, 0.86], [2, 'G5', 1, 0.82]],
  [[0, 'C#6', 1.5, 0.95], [1.5, 'B5', 0.5, 0.75], [2, 'A5', 1, 0.86]],
  // B, такты 9–16
  [[0, 'D6', 1.5, 0.96], [1.5, 'B5', 0.5, 0.75], [2, 'G5', 1, 0.82]],
  [[0, 'A5', 1, 0.9], [1, 'C#6', 1, 0.9], [2, 'E6', 1, 0.96]],
  [[0, 'D6', 1, 0.93], [1, 'B5', 1, 0.86], [2, 'G5', 1, 0.82]],
  [[0, 'E6', 1.5, 0.99], [1.5, 'C#6', 0.5, 0.77], [2, 'A5', 1, 0.86]],
  [[0, 'D6', 1.5, 0.98], [1.5, 'A5', 0.5, 0.76], [2, 'F#5', 1, 0.85]],
  [[0, 'G#5', 1, 0.94], [1, 'B5', 0.5, 0.82], [1.5, 'E6', 1.5, 1.0]],
  [[0, 'E6', 1, 0.95], [1, 'D6', 1, 0.88], [2, 'B5', 1, 0.85]],
  [[0, 'C#6', 1.5, 0.95], [1.5, 'B5', 0.5, 0.76], [2, 'A5', 1, 0.88]],
];

/**
 * Раскладывает партитуру по шагам восьмой сетки (96 шагов = 16 тактов 3/4).
 * Возвращает массив buckets[step] = список событий, начинающихся на этом шаге.
 */
function buildScore() {
  const buckets = [];
  for (let i = 0; i < STEPS_PER_LOOP; i++) buckets.push([]);
  for (let bar = 0; bar < BARS; bar++) {
    const chord = BAR_CHORDS[bar];
    const barStep = bar * STEPS_PER_BAR;
    for (const note of MELODY[bar]) {
      const step = barStep + Math.round(note[0] * 2);
      buckets[step].push({
        kind: 'melody',
        freq: noteFreq(note[1]),
        vel: note[3],
        durBeats: note[2],
      });
    }
    buckets[barStep].push({
      kind: 'pad',
      freqs: PAD_VOICINGS[chord].map(noteFreq),
      dur: BAR_SEC,
    });
    buckets[barStep].push({
      kind: 'bass',
      freq: noteFreq(BAR_BASS[chord]),
      vel: 1.0,
    });
    buckets[barStep + 2].push({
      kind: 'pah',
      freqs: PAH_VOICINGS[chord].map(noteFreq),
      vel: 0.86,
    });
    buckets[barStep + 4].push({
      kind: 'pah',
      freqs: PAH_VOICINGS[chord].map(noteFreq),
      vel: 0.68,
    });
  }
  return buckets;
}

const SCORE = buildScore();

// ─────────────────────────────────────────────────────────────────────────────
// Шумовые буферы и фабрики узлов
// ─────────────────────────────────────────────────────────────────────────────
function getNoiseBuffer(rt, kind, seconds) {
  const key = kind + ':' + seconds;
  let buffer = rt.noiseCache.get(key);
  if (!buffer) {
    const c = rt.ctx;
    const length = Math.max(1, Math.floor(c.sampleRate * seconds));
    buffer = c.createBuffer(1, length, c.sampleRate);
    const data = makeNoiseData(length, kind, NOISE_SEEDS[kind] || 1);
    buffer.getChannelData(0).set(data);
    rt.noiseCache.set(key, buffer);
  }
  return buffer;
}

function makeNoiseSource(rt, voice, kind, seconds, loop) {
  const c = rt.ctx;
  const src = c.createBufferSource();
  src.buffer = getNoiseBuffer(rt, kind, seconds);
  src.loop = !!loop;
  addSrc(voice, src);
  return src;
}

function makeOsc(rt, voice, type, freq, detune) {
  const osc = rt.ctx.createOscillator();
  osc.type = type;
  osc.frequency.value = freq;
  if (detune) osc.detune.value = detune;
  addSrc(voice, osc);
  return osc;
}

function makeGain(rt, voice, value) {
  const g = rt.ctx.createGain();
  g.gain.value = typeof value === 'number' ? value : 1;
  addNode(voice, g);
  return g;
}

function makeFilter(rt, voice, type, freq, q, gainDb) {
  const f = rt.ctx.createBiquadFilter();
  f.type = type;
  f.frequency.value = freq;
  if (typeof q === 'number') f.Q.value = q;
  if (typeof gainDb === 'number') f.gain.value = gainDb;
  addNode(voice, f);
  return f;
}

function makePanner(rt, voice, pan) {
  let p;
  try {
    if (typeof rt.ctx.createStereoPanner === 'function') {
      p = rt.ctx.createStereoPanner();
      p.pan.value = clamp(pan, -1, 1);
    }
  } catch (_) { p = null; }
  if (!p) {
    p = rt.ctx.createGain();
    p.gain.value = 1;
  }
  addNode(voice, p);
  return p;
}

// ─────────────────────────────────────────────────────────────────────────────
// Музыка: голоса шкатулки, pad, пиццикато-баса и «пах»
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Нота музыкальной шкатулки/глокеншпиля.
 * Партиалы: основной тон + слегка расстроенная пара (биения ~4–6 Гц), октава,
 * негармонические 2.76 и 5.4 для стеклянного «дзинь». Все затухают к нулю.
 */
function musicBoxNote(rt, t, freq, vel, pan) {
  const c = rt.ctx;
  const voice = makeVoice(rt.musicVoices);
  const out = addFade(voice, makeGain(rt, voice, MIX.melody * vel));
  const panner = makePanner(rt, voice, typeof pan === 'number' ? pan : -0.12);
  out.connect(panner);
  panner.connect(rt.musicBus);

  const partials = [
    { ratio: 1.0, gain: 0.5, decay: 2.1, detune: 0 },
    { ratio: 1.0, gain: 0.12, decay: 1.8, detune: 6 },
    { ratio: 2.0, gain: 0.16, decay: 1.15, detune: 0 },
    { ratio: 2.76, gain: 0.062, decay: 0.55, detune: 0 },
    { ratio: 5.4, gain: 0.024, decay: 0.26, detune: 0 },
  ];
  let maxEnd = 0;
  for (const p of partials) {
    const osc = makeOsc(rt, voice, 'sine', freq * p.ratio, p.detune);
    const g = addNode(voice, c.createGain());
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(p.gain, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + p.decay);
    osc.connect(g);
    g.connect(out);
    osc.start(t);
    osc.stop(t + p.decay + 0.03);
    if (p.decay > maxEnd) maxEnd = p.decay;
  }
}

/**
 * Тёплый pad: аккорд из 4 нот, каждая — треугольник + синус с лёгкой расстройкой,
 * мягкая атака 0.65 с, удержание, плавное отпускание 0.6 с. Ноты слегка разведены по стерео.
 */
function padChord(rt, t, freqs, dur) {
  const c = rt.ctx;
  const voice = makeVoice(rt.musicVoices);
  const env = addFade(voice, makeGain(rt, voice, 0.0001));
  env.gain.setValueAtTime(0.0001, t);
  env.gain.linearRampToValueAtTime(MIX.pad, t + 0.65);
  env.gain.setValueAtTime(MIX.pad, t + Math.max(0.7, dur - 0.05));
  env.gain.linearRampToValueAtTime(0.0001, t + dur + 0.6);
  env.connect(rt.padFilter);

  const pans = [-0.32, 0.3, -0.18, 0.36];
  const stopAt = t + dur + 0.66;
  for (let i = 0; i < freqs.length; i++) {
    const f = freqs[i];
    const panner = makePanner(rt, voice, pans[i % pans.length]);
    panner.connect(env);
    const tri = makeOsc(rt, voice, 'triangle', f, -5);
    const triG = makeGain(rt, voice, 0.5);
    tri.connect(triG);
    triG.connect(panner);
    tri.start(t);
    tri.stop(stopAt);
    const sine = makeOsc(rt, voice, 'sine', f, 6);
    const sineG = makeGain(rt, voice, 0.45);
    sine.connect(sineG);
    sineG.connect(panner);
    sine.start(t);
    sine.stop(stopAt);
  }
}

/**
 * Пиццикато-контрабас: основной тон + 2-я и 3-я гармоники + треугольник для
 * «дерева», LP 680 Гц, атака 12 мс, экспоненциальное затухание ~0.7 с.
 */
function pizzBass(rt, t, freq, vel) {
  const c = rt.ctx;
  const voice = makeVoice(rt.musicVoices);
  const env = addFade(voice, makeGain(rt, voice, 0.0001));
  env.gain.setValueAtTime(0.0001, t);
  env.gain.linearRampToValueAtTime(MIX.bass * vel, t + 0.012);
  env.gain.exponentialRampToValueAtTime(0.0001, t + 0.7);
  const lp = makeFilter(rt, voice, 'lowpass', 680, 0.6);
  lp.connect(env);
  env.connect(rt.musicBus);

  const layers = [
    ['sine', 1, 0.62],
    ['sine', 2, 0.26],
    ['sine', 3, 0.08],
    ['triangle', 1, 0.26],
  ];
  for (const layer of layers) {
    const osc = makeOsc(rt, voice, layer[0], freq * layer[1]);
    const g = makeGain(rt, voice, layer[2]);
    osc.connect(g);
    g.connect(lp);
    osc.start(t);
    osc.stop(t + 0.74);
  }
}

/**
 * Тихий «пах» на 2-ю/3-ю долю: короткий мягкий щипок двух нот (треугольник+синус),
 * затухает за ~0.38 с, слегка справа от центра.
 */
function pahChord(rt, t, freqs, vel) {
  const c = rt.ctx;
  const voice = makeVoice(rt.musicVoices);
  const env = addFade(voice, makeGain(rt, voice, 0.0001));
  env.gain.setValueAtTime(0.0001, t);
  env.gain.linearRampToValueAtTime(MIX.pah * vel, t + 0.012);
  env.gain.exponentialRampToValueAtTime(0.0001, t + 0.38);
  const panner = makePanner(rt, voice, 0.18);
  env.connect(panner);
  panner.connect(rt.musicBus);

  for (const f of freqs) {
    const tri = makeOsc(rt, voice, 'triangle', f, -4);
    const triG = makeGain(rt, voice, 0.42);
    tri.connect(triG);
    triG.connect(env);
    tri.start(t);
    tri.stop(t + 0.42);
    const sine = makeOsc(rt, voice, 'sine', f, 5);
    const sineG = makeGain(rt, voice, 0.32);
    sine.connect(sineG);
    sineG.connect(env);
    sine.start(t);
    sine.stop(t + 0.42);
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Общие помощники движка: отложенные задачи, очистка эмбиента, шины
// ─────────────────────────────────────────────────────────────────────────────

/** Планирует отложенный вызов и запоминает таймер (для dispose). */
function later(rt, fn, ms) {
  const id = setTimeout(() => {
    rt.cleanupTimers.delete(id);
    try { fn(); } catch (_) { /* ignore */ }
  }, ms);
  rt.cleanupTimers.add(id);
  return id;
}

/** Отменяет отложенную задачу из rt.cleanupTimers. */
function cancelLater(rt, id) {
  if (id === null || id === undefined) return;
  try { clearTimeout(id); } catch (_) { /* ignore */ }
  rt.cleanupTimers.delete(id);
}

/** Немедленно выполняет отложенное отключение узлов эмбиента, если оно ждёт. */
function runAmbienceCleanup(rt) {
  if (rt.ambienceCleanup) {
    const pending = rt.ambienceCleanup;
    rt.ambienceCleanup = null;
    cancelLater(rt, pending.id);
    try { pending.fn(); } catch (_) { /* ignore */ }
  }
}

/** Плавно переводит gain-параметр шины к target за seconds (без щелчка). */
function fadeBus(rt, param, target, seconds) {
  if (!rt.ctx || !param) return;
  try { rampParam(param, target, seconds, rt.ctx.currentTime); } catch (_) { /* ignore */ }
}

// ─────────────────────────────────────────────────────────────────────────────
// Внутренний API модуля: экспортируется только для engine.js и sfx.js.
// Публичный экспорт всего пакета — один: createAudioEngine (см. audio.js).
// ─────────────────────────────────────────────────────────────────────────────
export {
  MASTER_LEVEL, MUSIC_LEVEL, AMBIENCE_LEVEL, SFX_BUS_LEVEL,
  BPM, STEP_SEC, BARS, STEPS_PER_BAR, STEPS_PER_LOOP, LOOP_SEC,
  MUSIC_TICK_MS, MUSIC_LOOKAHEAD, AMBIENCE_TICK_MS, AMBIENCE_LOOKAHEAD, AMB,
  makeVoice, addNode, addFade, fadeOutVoice, hardStopVoice,
  rampParam, percEnvelope,
  getNoiseBuffer, makeNoiseSource, makeOsc, makeGain, makeFilter, makePanner,
  later, cancelLater, runAmbienceCleanup, fadeBus,
  noteFreq, SCORE, musicBoxNote, padChord, pizzBass, pahChord,
};

