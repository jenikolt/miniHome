/**
 * props-kitchen.js — тонкий фасад разбитого модуля кухонных пропсов.
 *
 * Публичный API сохранён полностью: 26 named exports. Реализация находится
 * в ./props/kitchen/ (ядро, текстуры, материалы и четыре модуля пропсов).
 * Импортируйте пропсы как раньше:
 *   import { createFlourSack, createJar, createCat } from './props-kitchen.js';
 */

export { createFlourSack, createJar, createScale, createRollingPin, createDoughBall, createMixingBowl, createUtensilCrock } from './props/kitchen/props-drygoods.js';
export { createFlourPile, createEggBowl, createMilkBottle, createButterDish, createBoard, createPizzaPeel, createApron } from './props/kitchen/props-ingredients.js';
export { createPlantPot, createHerbBundle, createCopperPan, createCat } from './props/kitchen/props-plants-cat.js';
export { createRadio, createBell, createWallClock, createCandle, createOvenMitt, createHoneyPot, createFlourScoop, createCookieJar } from './props/kitchen/props-accents.js';
