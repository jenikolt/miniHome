# Размеры JS-модулей

Сгенерировано: `node tools/check-module-size.cjs --write`.

- Содержательных блоков: **27** (все 601–765 строк).
- Тонких фасадов/точек входа: **8** (только реэкспорт/сборка, <800 строк).
- Максимум токенов в любом файле: **~11631** (<30 000). Оценка: `ceil(UTF-8 bytes / 4)`.
- Строки считаются как `text.split(/\r?\n/).length`, включая пустые строки и финальный перевод строки.

| Файл | Строк | Байт | ~Токенов | Роль | Статус |
|---|---:|---:|---:|---|---|
| `src/audio.js` | 11 | 774 | 194 | фасад/точка входа | OK |
| `src/audio/core.js` | 678 | 32756 | 8189 | содержательный блок | OK |
| `src/audio/engine.js` | 601 | 26780 | 6695 | содержательный блок | OK |
| `src/audio/sfx.js` | 665 | 28302 | 7076 | содержательный блок | OK |
| `src/main.js` | 657 | 39351 | 9838 | фасад/точка входа | OK |
| `src/props-bread.js` | 16 | 815 | 204 | фасад/точка входа | OK |
| `src/props-kitchen.js` | 14 | 1128 | 282 | фасад/точка входа | OK |
| `src/props/bread/core.js` | 602 | 24697 | 6175 | содержательный блок | OK |
| `src/props/bread/pastries.js` | 625 | 25130 | 6283 | содержательный блок | OK |
| `src/props/bread/showcase.js` | 610 | 22445 | 5612 | содержательный блок | OK |
| `src/props/bread/textures.js` | 601 | 22586 | 5647 | содержательный блок | OK |
| `src/props/kitchen/core.js` | 621 | 28340 | 7085 | содержательный блок | OK |
| `src/props/kitchen/materials.js` | 620 | 27016 | 6754 | содержательный блок | OK |
| `src/props/kitchen/props-accents.js` | 700 | 33507 | 8377 | содержательный блок | OK |
| `src/props/kitchen/props-drygoods.js` | 734 | 32982 | 8246 | содержательный блок | OK |
| `src/props/kitchen/props-ingredients.js` | 690 | 28884 | 7221 | содержательный блок | OK |
| `src/props/kitchen/props-plants-cat.js` | 765 | 38649 | 9663 | содержательный блок | OK |
| `src/props/kitchen/textures-paper.js` | 698 | 23906 | 5977 | содержательный блок | OK |
| `src/props/kitchen/textures-surface.js` | 695 | 25283 | 6321 | содержательный блок | OK |
| `src/pwa/install.js` | 98 | 4706 | 1177 | фасад/точка входа | OK |
| `src/pwa/sw.js` | 31 | 1316 | 329 | фасад/точка входа | OK |
| `src/textures.js` | 5 | 409 | 103 | фасад/точка входа | OK |
| `src/textures/core-wood.js` | 668 | 29083 | 7271 | содержательный блок | OK |
| `src/textures/fabrics-rug.js` | 764 | 31578 | 7895 | содержательный блок | OK |
| `src/textures/labels.js` | 612 | 19832 | 4958 | содержательный блок | OK |
| `src/textures/masonry-sprites.js` | 752 | 28946 | 7237 | содержательный блок | OK |
| `src/textures/signage.js` | 756 | 24572 | 6143 | содержательный блок | OK |
| `src/textures/window-foreground.js` | 617 | 22211 | 5553 | содержательный блок | OK |
| `src/textures/window-houses.js` | 654 | 23113 | 5779 | содержательный блок | OK |
| `src/textures/window-sky.js` | 621 | 24085 | 6022 | содержательный блок | OK |
| `src/world.js` | 7 | 411 | 103 | фасад/точка входа | OK |
| `src/world/cat-petting.js` | 726 | 35845 | 8962 | содержательный блок | OK |
| `src/world/core.js` | 657 | 33468 | 8367 | содержательный блок | OK |
| `src/world/furnishings.js` | 700 | 46521 | 11631 | содержательный блок | OK |
| `src/world/room-atmosphere.js` | 749 | 44620 | 11155 | содержательный блок | OK |

Все проверки пройдены: превышений и недоборов нет.
