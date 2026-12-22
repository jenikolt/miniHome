/**
 * audio.js — тонкий фасад звукового движка диорамы «Пекарня · Тёплый угол».
 * Публичный экспорт один: createAudioEngine. Реализация — в ./audio/:
 *   core.js   — константы, утилиты, голоса, партитура и синтез инструментов;
 *   engine.js — runtime, граф Web Audio, планировщик и публичный API;
 *   sfx.js    — процедурные SFX ('bell', 'ovenDoor', 'fireUp', 'flour', 'switch',
 *               'purr', 'chime'), трески и эмбиент.
 * Документация API — в шапке audio/core.js и audio/engine.js.
 */
export { createAudioEngine } from './audio/engine.js';
