/**
 * props-bread.js — тонкий фасад (barrel) публичного API хлебной коллекции.
 * Реализация разбита на модули в ./props/bread/: textures, core, pastries, showcase.
 * Экспортируются те же 16 функций и BREAD_PALETTE, что и до рефакторинга.
 */
export { BREAD_PALETTE } from './props/bread/textures.js';
export { createBoule, createLoaf } from './props/bread/core.js';
export {
  createBaguette, createCroissant, createCinnamonRoll, createCinnamonRolls,
  createBun, createBunTray, createPretzel, createPie,
} from './props/bread/pastries.js';
export {
  createCakeDome, createBaguetteBasket, createBunBasket, createCupcakePlate,
  createBreadBundle, createCookieStack,
} from './props/bread/showcase.js';
