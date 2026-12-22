// ============================================================
//  main.js — интерфейс, горячие точки, карточки и звук
// ============================================================
import { createWorld } from './world.js';
import { createAudioEngine } from './audio.js';

const $ = (sel, root = document) => root.querySelector(sel);
const canvas = $('#stage');
const loader = $('#loader');
const fallback = $('#fallback');
const hotspotsEl = $('#hotspots');
const panel = $('#infoPanel');
const panelScroll = $('#panelScroll');
const panelClose = $('#panelClose');
const toastEl = $('#toast');
const hoverTip = $('#hoverTip');
const timeBtn = $('#timeBtn');
const timeLabel = $('#timeLabel');
const timeIcon = $('#timeIcon');
const lightBtn = $('#lightBtn');
const soundBtn = $('#soundBtn');
const resetBtn = $('#resetBtn');
const progressNum = $('#progressNum');
const progressDots = $('#progressDots');

/* ---------- Иконки (inline SVG, 24×24) ---------- */
const ICONS = {
  flame: '<path d="M12 21c4 0 6.2-2.7 6.2-6 0-2.9-2.1-4.7-3.3-7.3-.5 1.9-2 2.3-3 1.1C10.6 11.3 5.8 12.8 5.8 15.7 5.8 18.6 8.2 21 12 21Z" fill="currentColor" stroke="none"/><path d="M12 18.1c1.5 0 2.5-1.1 2.5-2.5 0-1.1-.7-1.8-1.3-2.8-.4.8-1 1-1.6.5-.8 1-2 1.5-2 2.7 0 1.2 1 2.1 2.4 2.1Z" fill="rgba(255,246,223,.55)" stroke="none"/>',
  roller: '<g transform="rotate(-42 12 12)"><rect x="5" y="8.6" width="14" height="6.8" rx="3.4"/><path d="M2.2 12h2.8M19 12h2.8"/></g><path d="M4.8 19.2h.01M8.1 20.3h.01M18.4 3.8h.01"/>',
  loaf: '<path d="M4.3 17.2c0-4.3 3.3-7.2 7.7-7.2s7.7 2.9 7.7 7.2c0 .8-.6 1.4-1.4 1.4H5.7c-.8 0-1.4-.6-1.4-1.4Z"/><path d="M8.1 11.5 9.7 14M12 10.8l1.5 2.5M15.8 11.4l1.4 2.3"/>',
  window: '<rect x="4.2" y="3.3" width="15.6" height="17.4" rx="1.6"/><path d="M12 3.3v17.4M4.2 12h15.6M8.1 6.5h.01M15.9 17.5h.01"/>',
 cat: '<path d="M5 9.2 6.1 4l3.8 2.8h4.2L17.9 4 19 9.2c1.2 1.4 1.9 3.1 1.9 5 0 3.6-4 5.8-8.9 5.8S3.1 17.8 3.1 14.2c0-1.9.7-3.6 1.9-5Z"/><path d="M9 13.4h.01M15 13.4h.01M9.6 16.1c1.4 1.1 3.2 1.1 4.7 0"/>',
  petHead: '<path d="M6.6 12 7.5 7.3l3 2.1h3l3-2.1.9 4.7c.7 2.7-1.5 5.3-5.4 5.3S5.9 14.7 6.6 12Z"/><path d="M9.5 13.1h.01M14.5 13.1h.01M10.4 15.3c1 .7 2.2.7 3.2 0"/><path d="M8.7 5.1c2-.9 4.6-.9 6.6 0M10 2.9c1.4-.6 2.6-.6 4 0"/>',
  petBack: '<path d="M3.8 17.2c.2-4.4 3.4-8 8-8.7 3-.4 5.6.6 7.4 2.7"/><path d="M5.1 19.2h.01M18.9 19.2h.01"/><path d="M7.4 11.1c1.8-1.4 4-2 6.3-1.8M8.5 13.1c1.3-1 2.9-1.5 4.5-1.4"/><path d="M15 4.4c1.3.9 2 2.1 2.1 3.6"/>',
  petNeck: '<path d="M7 10.5 8 5.8l3 2.1h2.9l3-2.1.9 4.7c.7 2.7-1.5 5.4-5.4 5.4S6.3 13.2 7 10.5Z"/><path d="M9.5 11.4h.01M14.5 11.4h.01"/><path d="M9.4 16.6c-1.2 1-1.8 2.4-1.7 4M14.6 16.6c1.2 1 1.8 2.4 1.7 4"/>',
  petChin: '<path d="M6.6 12.2 7.5 7.1l3 2.1h3l3-2.1.9 5.1c.7 2.8-1.5 5.5-5.4 5.5S5.9 15 6.6 12.2Z"/><path d="M9.5 13.2h.01M14.5 13.2h.01M10.4 16c1 .8 2.2.8 3.2 0"/><path d="M12 22v-2.1M10.7 20.9 12 22l1.3-1.1"/>',
 radio: '<rect x="3" y="8.7" width="18" height="11.8" rx="2.2"/><circle cx="8" cy="14.8" r="2.6"/><path d="M14.3 12.2h4.4M14.3 16.8h4.4M7.4 8.7l2.2-4.5 5.8 1.2"/>',
  door: '<path d="M5 20h14M6.5 20V5.4c0-.8.6-1.4 1.4-1.4h8.2c.8 0 1.4.6 1.4 1.4V20"/><path d="M14.8 12.2h.01M9 8h5"/>',
  flour: '<path d="M12 3.2v3M12 17.8v3M3.2 12h3M17.8 12h3M5.8 5.8l2.1 2.1M16.1 16.1l2.1 2.1M18.2 5.8l-2.1 2.1M7.9 16.1l-2.1 2.1"/><circle cx="12" cy="12" r="1.4" fill="currentColor" stroke="none"/>',
  bell: '<path d="M6.3 16.8h11.4l-1.4-2V10a4.3 4.3 0 0 0-8.6 0v4.8l-1.4 2Z"/><path d="M9.9 19.2a2.3 2.3 0 0 0 4.2 0M12 5.5V4"/>',
  moon: '<path d="M20.2 15.2A8.6 8.6 0 0 1 8.8 3.8 8.6 8.6 0 1 0 20.2 15.2Z"/><path d="M17.5 4.2v3M16 5.7h3M20 9.4v2M19 10.4h2" opacity=".75"/>',
  sunset: '<path d="M4 17h16M6.6 20.4h10.8M7.1 13.6a4.9 4.9 0 0 1 9.8 0M12 3.2v2.6M4.8 6.3l1.7 1.7M19.2 6.3l-1.7 1.7"/>',
  curtains: '<path d="M3.5 3.5h17M5.2 3.5v16.8c2.8-.7 4.6-2.3 5.2-5.6.5 3.3.7 4.9 2.7 5.6 2.1-.7 2.3-2.3 2.8-5.6.6 3.3 2.4 4.9 5.2 5.6V3.5"/><path d="M8.8 4v8.4M15.2 4v8.4"/>',
  heart: '<path d="M12 20.3c-.4 0-7.8-4.5-7.8-10.2A4.5 4.5 0 0 1 12 7.2a4.5 4.5 0 0 1 7.8 2.9c0 5.7-7.4 10.2-7.8 10.2Z" fill="currentColor" stroke="none"/>',
  music: '<path d="M9 18.2V6.1l9-2.2v11.7"/><ellipse cx="6.5" cy="18.2" rx="2.6" ry="2"/><ellipse cx="15.5" cy="15.6" rx="2.6" ry="2"/>',
  pause: '<path d="M8.2 5v14M15.8 5v14"/>',
  spark: '<path d="M12 2.8 13.6 9l5.6 2.7-5.6 2.7L12 21l-1.6-6.6L4.8 11.7 10.4 9 12 2.8Z"/>',
  wheat: '<path d="M12 21.2V6.2"/><path d="M12 9.6c-2.6 0-4.1-1.5-4.3-4.2C10.4 5.5 11.9 6.8 12 9.6Zm0 0c2.6 0 4.1-1.5 4.3-4.2C13.6 5.5 12.1 6.8 12 9.6Zm0 4.9c-2.8 0-4.4-1.6-4.6-4.5C10.1 10 11.8 11.5 12 14.5Zm0 0c2.8 0 4.4-1.6 4.6-4.5C13.9 10 12.2 11.5 12 14.5Z"/>',
};

function iconSvg(name, cls) {
  return '<svg' + (cls ? ' class="' + cls + '"' : '') + ' viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICONS[name] || ICONS.spark) + '</svg>';
}

/* ---------- Горячие точки ---------- */
const SPOTS = [
  { id: 'oven', label: 'Печь', icon: 'flame', cls: '' },
  { id: 'dough', label: 'Тесто', icon: 'roller', cls: '' },
  { id: 'display', label: 'Витрина', icon: 'loaf', cls: '' },
  { id: 'window', label: 'Окно', icon: 'window', cls: '' },
  { id: 'cat', label: 'Булочка', icon: 'cat', cls: '' },
  { id: 'radio', label: 'Радиола', icon: 'radio', cls: '' },
];
const SPOT_BY_ID = {};
for (const s of SPOTS) SPOT_BY_ID[s.id] = s;

/* ---------- Поглаживание Булочки: четыре места и реплики ---------- */
const CAT_PET_ZONES = [
  { id: 'head', short: 'Голова', label: 'По голове', where: 'по голове', hint: 'жмурится и мурчит', icon: 'petHead', toast: 'Булочка жмурится и мурчит: по голове — приятно.' },
  { id: 'back', short: 'Спина', label: 'По спине', where: 'по спине', hint: 'ходит хвостом', icon: 'petBack', toast: 'Булочка довольно водит хвостом — спинка в восторге.' },
  { id: 'neck', short: 'Шея', label: 'По шее', where: 'по шее', hint: 'прижимает уши', icon: 'petNeck', toast: 'Булочка прижала уши и подняла голову: шейка — любимое место.' },
  { id: 'chin', short: 'Подбородок', label: 'Под подбородком', where: 'под подбородком', hint: 'поднимает голову', icon: 'petChin', toast: 'Булочка подняла голову и прищурилась — под подбородком щекотно.' },
];
const CAT_PET_BY_ID = {};
for (const z of CAT_PET_ZONES) CAT_PET_BY_ID[z.id] = z;
const CAT_PET_MOOD = {
  head: 'Ладонь гладит по голове — Булочка жмурится, прижимает ушки и тихо мурчит.',
  back: 'Ладонь идёт по спине — хвост Булочки ходит из стороны в сторону, а спинка выгибается навстречу.',
  neck: 'Пальцы перебирают за ушками — Булочка прижимает уши и тянет голову вверх.',
  chin: 'Щекотно под подбородком — Булочка поднимает голову и закрывает глаза от удовольствия.',
};

let world = null;
let audio = null;
let activeId = null;
let lastTrigger = null;
let toastTimer = 0;
let toastVisible = false;
let allVisitedAnnounced = false;
const visited = new Set();
const hotspotEls = new Map();
const hotspotSize = new Map();

const app = {
  soundOn: false, musicOn: false, time: 'evening', doorOpen: true, rolling: false, rolledOnce: false,
  flourUsed: false, ovenStoked: false, curtainsClosed: false, patCount: 0, lastPetZone: null, bellRings: 0,
};

function plural(n, forms) {
  const n10 = n % 10, n100 = n % 100;
  if (n10 === 1 && n100 !== 11) return forms[0];
  if (n10 >= 2 && n10 <= 4 && (n100 < 12 || n100 > 14)) return forms[1];
  return forms[2];
}

function showToast(text, icon = 'spark') {
  if (!toastEl) return;
  toastEl.innerHTML = iconSvg(icon) + '<span>' + text + '</span>';
  toastEl.classList.add('is-on');
  toastVisible = true;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toastEl.classList.remove('is-on'); toastVisible = false; }, 3600);
}

function actionBtn(action, label, icon, variant = 'primary') {
  return '<button class="btn btn--' + variant + '" type="button" data-action="' + action + '">' + iconSvg(icon) + '<span>' + label + '</span></button>';
}

/* ---------- Тексты и содержимое карточек ---------- */
function ovenNote() {
  const fire = !app.doorOpen ? 'Топка закрыта.' : app.ovenStoked ? 'Дрова потрескивают.' : 'Топка открыта.';
  const phase = world.api.getBakePhase();
  if (phase === 'baking') return fire + ' Тесто поднимается, корочка румянится.';
  if (phase === 'ready') return fire + ' Хлеб готов! Противень уже на краю печи.';
  return fire + ' На противне три заготовки для хлеба.';
}

const bakeLabels = { dough: 'Испечь хлеб', baking: 'Хлеб печётся…', ready: 'Испечь ещё' };

function buildPanel(id) {
  if (!world) return '';
  let num = '', kicker = '', title = '', subtitle = '', lead = '', facts = [], note = '', actions = '', extra = '', tiny = '';

  if (id === 'oven') {
    num = '01'; kicker = 'Сердце пекарни'; title = 'Пекарская печь'; subtitle = 'Сверху пекут хлеб, снизу разводят огонь';
    lead = 'Внизу горят дубовые поленья. Они нагревают каменный под верхней камеры, где печётся хлеб. Дым и искры к тесту не попадают.';
    facts = [['<span id="ovenTempValue">' + world.api.getOvenTemp() + '°</span>', 'сейчас в печи'], ['дуб', 'дрова'], ['3', 'буханки']];
    note = ovenNote();
    actions = actionBtn('oven-bake', bakeLabels[world.api.getBakePhase()], 'loaf') +
      actionBtn('oven-door', app.doorOpen ? 'Закрыть топку' : 'Открыть топку', 'door', 'secondary') +
      actionBtn('oven-stoke', 'Подбросить дров', 'flame', 'secondary');
  } else if (id === 'dough') {
    num = '02'; kicker = 'Рабочий стол'; title = 'Мука и тесто'; subtitle = 'Здесь начинается каждый багет';
    lead = 'Стол щедро присыпан мукой: сегодня в очереди подовый хлеб, булочки с корицей и пара багетов. Скалка так и просится в руки, а рядом уже ждут яйца, молоко и масло.';
    facts = [['12', 'булочек в плане'], ['3', 'вида теста'], ['1', 'щепотка соли']];
    if (app.rolling) note = 'Скалка мерно катается по тесту — оно становится всё ровнее, а по доске разбегаются мучные дорожки.';
    else if (app.rolledOnce && app.flourUsed) note = 'Мука осела на тонкое тесто и доску. Можно раскатать ещё раз или добавить щепоть соли.';
    else if (app.rolledOnce) note = 'Тесто уже стало тонким и податливым. Можно посыпать мукой или раскатать ещё раз.';
    else if (app.flourUsed) note = 'Облако муки медленно осело на доску. Тесто ждёт скалки.';
    else note = 'Тесто подошло и ждёт скалки. Начните раскатывать — и комната наполнится тихим шорохом муки.';
    actions = actionBtn('roll', app.rolling ? 'Остановить скалку' : (app.rolledOnce ? 'Раскатать ещё раз' : 'Раскатать тесто'), app.rolling ? 'pause' : 'roller') + actionBtn('flour', 'Посыпать мукой', 'flour', 'secondary');
    tiny = 'Скалка катается по доске сама — можно наблюдать или остановить в любой момент.';
  } else if (id === 'display') {
    num = '03'; kicker = 'Витрина'; title = 'Свежая выпечка'; subtitle = 'Всё, что только что из печи';
    lead = 'Полки ломятся от румяных корок и баночек со сладостями. А если захочется позвать пекаря — на столе стоит латунный колокольчик.';
    facts = [['7:00', 'первая партия'], ['3', 'этажа полок'], ['100%', 'ручная работа']];
    const menu = [
      ['Багет «Тёплый угол»', '120 ₽', 'хит'], ['Круассан с маслом', '110 ₽', ''], ['Булочка с корицей', '95 ₽', ''],
      ['Пирог с яблоками', '140 ₽', ''], ['Крендель с солью', '70 ₽', ''], ['Печенье с шоколадом', '40 ₽', 'шт'],
    ];
    extra = '<ul class="menu-list">' + menu.map((r) => '<li><span class="menu__name">' + r[0] + '</span>' + (r[2] ? '<span class="menu__tag">' + r[2] + '</span>' : '') + '<span class="menu__dots"></span><span class="menu__price">' + r[1] + '</span></li>').join('') + '</ul>';
    note = app.bellRings > 0 ? 'Динь! Тонкий звон разлетелся по комнате — будто кто-то заказал целую корзину булочек.' : 'Колокольчик на краю стола так и просит, чтобы его тронули.';
    actions = actionBtn('bell', app.bellRings > 0 ? 'Позвонить ещё раз' : 'Позвонить в колокольчик', 'bell');
    tiny = '';
  } else if (id === 'window') {
    const night = app.time === 'night';
    num = '04'; kicker = 'Взгляд наружу'; title = 'Окно на тихую улочку'; subtitle = night ? 'Синие сумерки и тёплые окна' : 'Золотой час над черепичными крышами';
    lead = 'За окном — маленькая улочка, где уже зажглись фонари. Свет из окна ложится на стол, на муку и на рыжую кошку, которая выбрала лучшее место в доме.';
    facts = night ? [['22:10', 'ночь за окном'], ['2', 'окна напротив'], ['1', 'кошка на подоконнике']] : [['19:40', 'золотой час'], ['2', 'окна напротив'], ['1', 'кошка на подоконнике']];
    if (app.curtainsClosed) note = 'Шторы задёрнуты. Сквозь лён едва пробивается свет с улицы.';
    else if (night) note = 'За окном синяя ночь, в домах напротив горят окна. В пекарне стало ещё уютнее.';
    else note = 'Золотой вечер красит черепицу и рассыпает по столу длинные тёплые лучи.';
    actions = actionBtn('toggle-time', night ? 'Впустить вечер' : 'Надвинуть ночь', night ? 'sunset' : 'moon') + actionBtn('curtains', app.curtainsClosed ? 'Открыть шторы' : 'Задёрнуть шторы', 'curtains', 'secondary');
    tiny = 'Время суток меняет свет, вид из окна и настроение всей комнаты.';
  } else if (id === 'cat') {
    return buildCatPanel();
  } else if (id === 'radio') {
    num = '06'; kicker = 'Тихий вальс'; title = 'Старая радиола'; subtitle = 'Волна 102.4 · «Тёплый вальс»';
    lead = 'Деревянная радиола ловит только одну волну — ту, на которой играют неспешный вальс для теста и людей. Поверните латунную ручку — и в комнате станет чуть больше музыки.';
    facts = [['3/4', 'размер'], ['84', 'удара в минуту'], ['102.4', 'тёплая волна']];
    note = app.musicOn ? 'Вальс играет: лёгкие ноты кружатся над полками, а шкала радиолы теплится янтарным светом.' : 'Радиола молчит, и слышно, как потрескивают дрова в печи.';
    actions = actionBtn('radio', app.musicOn ? 'Остановить вальс' : 'Завести вальс', app.musicOn ? 'pause' : 'music');
    tiny = 'Вальс написан специально для этой пекарни: музыкальная шкатулка, тёплый аккорд и мягкий бас. Звук включается по вашему желанию.';
  } else {
    return '';
  }

  const factHtml = facts.map((f) => '<div class="fact"><span class="fact__value">' + f[0] + '</span><span class="fact__label">' + f[1] + '</span></div>').join('');
  return '<div class="panel__kicker"><span>' + num + ' · ' + kicker + '</span></div>' +
    '<h2 class="panel__title" id="panelTitle">' + title + '</h2>' +
    '<p class="panel__subtitle">' + subtitle + '</p>' +
    '<p class="panel__lead">' + lead + '</p>' +
    '<div class="panel__rule">' + iconSvg('wheat') + '</div>' +
    '<div class="panel__facts">' + factHtml + '</div>' +
    '<div class="panel__note" id="panelNote">' + note + '</div>' +
    '<div class="panel__actions">' + actions + '</div>' +
    (extra ? '<div class="panel__extra">' + extra + '</div>' : '') +
    (tiny ? '<p class="panel__tiny">' + tiny + '</p>' : '');
}

function catRestNote() {
  const times = app.patCount;
  if (!times) return 'Булочка дремлет на подоконнике. Выберите, где её погладить, — и она ответит мурчанием и довольным взглядом.';
  const z = app.lastPetZone && CAT_PET_BY_ID[app.lastPetZone] ? CAT_PET_BY_ID[app.lastPetZone] : CAT_PET_BY_ID.head;
  return 'Булочка замурчала — вы погладили её ' + times + ' ' + plural(times, ['раз', 'раза', 'раз']) + ' ' + z.where + '. Кажется, она очень довольна.';
}

/* Карточка кота — отдельная композиция с акцентом на поглаживание. */
function buildCatPanel() {
  const facts = [['4,2 кг', 'уютной важности'], ['18 ч', 'сна в сутки'], ['∞', 'мурчания']];
  const factHtml = facts.map((f) => '<div class="fact"><span class="fact__value">' + f[0] + '</span><span class="fact__label">' + f[1] + '</span></div>').join('');
  const zones = CAT_PET_ZONES.map((z) =>
    '<button class="pet-zone" type="button" data-action="pet" data-zone="' + z.id + '" aria-label="' + z.label + ' — ' + z.hint + '">' +
    '<span class="pet-zone__icon" aria-hidden="true">' + iconSvg(z.icon) + '</span>' +
    '<span class="pet-zone__text"><span class="pet-zone__name">' + z.short + '</span><span class="pet-zone__hint">' + z.hint + '</span></span>' +
    '</button>'
  ).join('');
  return '<div class="panel__kicker"><span>05 · Хранительница</span></div>' +
    '<h2 class="panel__title" id="panelTitle">Кошка Булочка</h2>' +
    '<p class="panel__subtitle">Главный эксперт по тёплым местам</p>' +
    '<p class="panel__lead panel__lead--cat">Рыжая Булочка устроилась на лучшем подоконнике. Она обожает ласку: выберите, куда положить ладонь, — и она ответит мурчанием, довольным взглядом и хвостом.</p>' +
    '<section class="pet-deck" aria-labelledby="petDeckTitle">' +
      '<div class="pet-deck__head"><h3 class="pet-deck__title" id="petDeckTitle">Погладить Булочку</h3><span class="pet-deck__hint">выберите место</span></div>' +
      '<div class="pet-deck__grid">' + zones + '</div>' +
    '</section>' +
    '<p class="panel__note pet-note" id="panelNote" data-mood="idle">' + catRestNote() + '</p>' +
    '<div class="panel__facts panel__facts--cat">' + factHtml + '</div>' +
    '<p class="panel__tiny">Можно погладить ещё раз или выбрать другое место — Булочка любит неспешную ласку.</p>';
}

let catMoodKey = '';
/* Живой статус поглаживания: меняет реплику и подсветку зоны без перерисовки карточки. */
function updateCatLive(force = false) {
  if (activeId !== 'cat' || !world) return;
  const cs = world.api && typeof world.api.getCatState === 'function' ? world.api.getCatState() : null;
  const active = cs && cs.active ? cs.active : null;
  const key = (active || '') + '|' + app.patCount + '|' + (app.lastPetZone || '');
  if (!force && key === catMoodKey) return;
  catMoodKey = key;
  const note = $('#panelNote');
  if (note) {
    note.textContent = active ? CAT_PET_MOOD[active] : catRestNote();
    note.classList.toggle('is-mood', !!active);
    note.dataset.mood = active || (app.patCount ? (app.lastPetZone || 'rest') : 'idle');
  }
  for (const btn of panelScroll.querySelectorAll('.pet-zone')) btn.classList.toggle('is-active', !!active && btn.dataset.zone === active);
}

function renderPanel(id, focusAction) {
  if (!id || !world) return;
  panel.dataset.spot = id;
  panelScroll.innerHTML = buildPanel(id);
  panelScroll.scrollTop = 0;
  if (id === 'cat') updateCatLive(true);
  if (id === 'oven') {
    $('[data-action="oven-bake"]', panelScroll).disabled = world.api.getBakePhase() === 'baking';
    $('#panelNote').setAttribute('aria-live', 'polite');
  }
  if (focusAction) {
    const el = panelScroll.querySelector('[data-action="' + focusAction + '"]');
    if (el) el.focus({ preventScroll: true });
  }
}
/* ---------- Вспомогательные UI-функции ---------- */
function sfx(name) {
  if (!app.soundOn || !audio) return;
  try { audio.playSfx(name); } catch (err) { console.warn('SFX:', err); }
}

function updateSoundUI() {
  const on = app.soundOn;
  soundBtn.classList.toggle('is-on', on);
  soundBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
  soundBtn.setAttribute('aria-label', on ? 'Выключить звук' : 'Включить звук');
  soundBtn.title = on ? 'Выключить звук' : 'Включить звук';
  const waves = $('#soundWaves'), mute = $('#soundMute');
  if (waves) waves.setAttribute('opacity', on ? '1' : '0');
  if (mute) mute.setAttribute('opacity', on ? '0' : '1');
}

function updateTimeUI() {
  const night = app.time === 'night';
  timeLabel.textContent = night ? 'Ночь' : 'Вечер';
  timeIcon.innerHTML = night ? ICONS.moon : ICONS.sunset;
  timeBtn.classList.toggle('is-on', night);
  timeBtn.setAttribute('aria-pressed', night ? 'true' : 'false');
  timeBtn.setAttribute('aria-label', night ? 'Сейчас ночь. Переключить на вечер' : 'Сейчас вечер. Переключить на ночь');
  timeBtn.title = night ? 'Переключить на вечер' : 'Переключить на ночь';
}

function updateProgressUI() {
  progressNum.textContent = String(visited.size);
  progressDots.innerHTML = SPOTS.map((s) => '<span class="progress__dot' + (visited.has(s.id) ? ' is-on' : '') + '"></span>').join('');
  if (visited.size === SPOTS.length && !allVisitedAnnounced) {
    allVisitedAnnounced = true;
    setTimeout(() => { if (visited.size === SPOTS.length && !toastVisible && !activeId) showToast('Вы обошли всю пекарню. Заходите ещё — печь всегда тёплая.', 'heart'); }, 1100);
  }
}

function updateHotspotStates() {
  for (const s of SPOTS) {
    const el = hotspotEls.get(s.id); if (!el) continue;
    el.classList.toggle('is-visited', visited.has(s.id));
    el.classList.toggle('is-active', activeId === s.id);
    el.setAttribute('aria-expanded', activeId === s.id ? 'true' : 'false');
  }
}

function buildHotspots() {
  hotspotsEl.innerHTML = SPOTS.map((s) =>
    '<button class="hotspot ' + s.cls + '" type="button" data-id="' + s.id + '" aria-label="' + s.label + ' — открыть карточку" aria-controls="infoPanel" aria-expanded="false">' +
    '<span class="hotspot__halo" aria-hidden="true"></span>' +
    '<span class="hotspot__dot">' + iconSvg(s.icon) + '</span>' +
    '<span class="hotspot__label">' + s.label + '</span></button>'
  ).join('');
  for (const s of SPOTS) {
    const el = hotspotsEl.querySelector('[data-id="' + s.id + '"]');
    hotspotEls.set(s.id, el);
    el.addEventListener('click', () => openSpot(s.id, { trigger: el }));
  }
}

function openSpot(id, opts = {}) {
  if (!world || !SPOT_BY_ID[id]) return;
  if (opts.trigger) lastTrigger = opts.trigger;
  if (activeId && activeId !== id && world.api.stopPetting) { try { world.api.stopPetting(); } catch (err) {} }
  if (toastVisible) {
    clearTimeout(toastTimer);
    toastEl.classList.remove('is-on');
    toastVisible = false;
  }
  activeId = id;
  visited.add(id);
  updateProgressUI();
  updateHotspotStates();
  renderPanel(id);
  panel.inert = false;
  panel.classList.add('is-open'); panel.setAttribute('aria-hidden', 'false');
  document.body.classList.add('panel-open');
  panelScroll.scrollTop = 0;
  clearHover();
  if (app.soundOn) sfx('switch');
  if (opts.focusCamera !== false) {
    const bottomSheet = id === 'oven' && window.matchMedia('(max-width: 720px) and (orientation: portrait)').matches;
    world.api.focusOn(id, bottomSheet ? panel.offsetHeight : 0);
  }
  requestAnimationFrame(() => { try { panelClose.focus({ preventScroll: true }); } catch (err) {} });
}

function closePanel(opts = {}) {
  if (!panel.classList.contains('is-open')) return;
  if (world && world.api.stopPetting) { try { world.api.stopPetting(); } catch (err) {} }
  panel.classList.remove('is-open'); panel.setAttribute('aria-hidden', 'true');
  catMoodKey = '';
  panel.inert = true;
  document.body.classList.remove('panel-open');
  activeId = null;
  updateHotspotStates();
  if (opts.resetCamera !== false && world) world.api.resetView();
  if (opts.restoreFocus !== false) { try { resetBtn.focus({ preventScroll: true }); } catch (err) {} }
}

/* ---------- Звук ---------- */
async function enableSound() {
  if (app.soundOn) return true;
  if (!audio) { showToast('Звук недоступен в этом браузере.', 'music'); return false; }
  try {
    const ok = await audio.unlock();
    if (!ok) { showToast('Не удалось включить звук — проверьте настройки браузера.', 'music'); return false; }
    audio.setMuted(false);
    audio.startAmbience();
    app.soundOn = true; updateSoundUI(); return true;
  } catch (err) {
    console.warn('Звук не включён:', err);
    showToast('Звук пока недоступен в этом браузере.', 'music'); return false;
  }
}

function disableSound() {
  app.soundOn = false; app.musicOn = false;
  try { if (audio) { audio.setMuted(true); audio.setMusic(false); audio.stopAmbience(); } } catch (err) {}
  if (world) world.api.setRadio(false);
  updateSoundUI();
}

async function toggleRadio() {
  if (app.musicOn) {
    app.musicOn = false;
    if (world) world.api.setRadio(false);
    try { if (audio) await audio.setMusic(false); } catch (err) {}
    showToast('Вальс умолк — слышно только печь.', 'music');
    return;
  }
  if (!app.soundOn) {
    const ok = await enableSound();
    if (!ok) return;
  }
  app.musicOn = true;
  if (world) world.api.setRadio(true);
  try { if (audio) await audio.setMusic(true); } catch (err) {}
  showToast('Заиграл тихий вальс для теста и людей.', 'music');
}

function toggleLight() {
  const on = world.api.toggleCeilingLight();
  lightBtn.classList.toggle('is-on', on);
  lightBtn.setAttribute('aria-pressed', String(on));
  lightBtn.title = on ? 'Выключить верхний свет' : 'Включить верхний свет';
  sfx('switch');
}

function toggleTime() {
  if (!world) return;
  app.time = app.time === 'evening' ? 'night' : 'evening';
  world.api.setTimeOfDay(app.time);
  document.body.classList.toggle('is-night', app.time === 'night');
  updateTimeUI();
  sfx('switch');
  showToast(app.time === 'night' ? 'В городе зажглись фонари. В пекарне стало ещё уютнее.' : 'За окном снова золотой вечер.', app.time === 'night' ? 'moon' : 'sunset');
}

async function handleAction(action, trigger) {
  if (!world) return;
  if (action === 'oven-bake') {
    world.api.bakeBread();
  } else if (action === 'oven-door') {
    const next = !app.doorOpen;
    app.doorOpen = world.api.setOvenDoor(next);
    sfx('ovenDoor');
  } else if (action === 'oven-stoke') {
    if (!app.doorOpen) { app.doorOpen = world.api.setOvenDoor(true); sfx('ovenDoor'); }
    world.api.stokeOven(); app.ovenStoked = true;
    sfx('fireUp');
  } else if (action === 'roll') {
    if (app.rolling) {
      app.rolling = world.api.setRolling(false);
      sfx('switch');
      showToast('Скалка остановилась — тесто стало ровнее.', 'roller');
    } else {
      app.rolling = world.api.setRolling(true); app.rolledOnce = true;
      sfx('flour');
      showToast('Скалка пошла кататься по тесту.', 'roller');
    }
  } else if (action === 'flour') {
    app.flourUsed = true;
    world.api.flourPuff();
    sfx('flour');
    showToast('Облако муки медленно осело на стол.', 'flour');
  } else if (action === 'bell') {
    app.bellRings += 1;
    sfx('bell');
    world.api.focusOn('bell');
    setTimeout(() => { if (world) world.api.ringBell(); }, 700);
    showToast('Динь! Колокольчик звонко отвечает.', 'bell');
  } else if (action === 'pet') {
    const zone = trigger && trigger.dataset && CAT_PET_BY_ID[trigger.dataset.zone] ? trigger.dataset.zone : 'head';
    app.patCount += 1;
    app.lastPetZone = zone;
    world.api.petCat(zone);
    sfx('purr');
    showToast(CAT_PET_BY_ID[zone].toast, 'heart');
    updateCatLive();
  } else if (action === 'curtains') {
    app.curtainsClosed = !app.curtainsClosed;
    world.api.setCurtains(app.curtainsClosed);
    sfx(app.curtainsClosed ? 'flour' : 'switch');
    showToast(app.curtainsClosed ? 'Шторы задёрнуты — стало тише и уютнее.' : 'Шторы открыты — в комнату снова льётся свет.', 'curtains');
  } else if (action === 'toggle-time') {
    toggleTime();
  } else if (action === 'radio') {
    await toggleRadio();
  }
  if (activeId && action !== 'pet') renderPanel(activeId, action);
}

/* ---------- Наведение, клики и горячие точки ---------- */
let downInfo = null;

function clearHover() {
  canvas.classList.remove('is-hovering');
  if (hoverTip) hoverTip.classList.remove('is-on');
}

function updateHotspots() {
  if (!world) return;
  const W = canvas.clientWidth || window.innerWidth;
  const H = canvas.clientHeight || window.innerHeight;
  const rect = canvas.getBoundingClientRect();
  const half = window.innerWidth <= 720 ? 22 : 17;
  for (const s of SPOTS) {
    const anchor = world.anchors[s.id]; const el = hotspotEls.get(s.id);
    if (!anchor || !el) continue;
    const v = anchor.clone().project(world.camera);
    const x = (v.x * 0.5 + 0.5) * rect.width + rect.left;
    const y = (-v.y * 0.5 + 0.5) * rect.height + rect.top;
    const visible = v.z < 1 && x > 15 && x < W - 15 && y > 68 && y < H - 46;
    el.style.transform = 'translate3d(' + (x - half) + 'px,' + (y - half) + 'px,0)';
    el.classList.toggle('is-visible', visible);
    el.setAttribute('aria-hidden', visible ? 'false' : 'true');
    el.tabIndex = visible ? 0 : -1;
    el.classList.toggle('hotspot--left', x > W - 150);
  }
}

function onPointerDown(e) {
  if (e.pointerType === 'mouse' && e.button !== 0) return;
  downInfo = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now() };
  canvas.classList.add('is-dragging');
  clearHover();
}
function onPointerUp(e) {
  canvas.classList.remove('is-dragging');
  if (!downInfo || e.pointerId !== downInfo.id) return;
  const info = downInfo; downInfo = null;
  const dx = e.clientX - info.x, dy = e.clientY - info.y;
  if (dx * dx + dy * dy < 49 && performance.now() - info.t < 700 && world) {
    const id = world.pick(e.clientX, e.clientY);
    if (id === 'light') {
      toggleLight();
    } else if (id === 'bell') {
      app.bellRings += 1;
      world.api.ringBell();
      sfx('bell');
      openSpot('display', { focusCamera: false });
      showToast('Динь! Колокольчик звонко отвечает.', 'bell');
    } else if (id) {
      openSpot(id);
    }
  }
}
function onPointerMove(e) {
  if (!world) return;
  if (e.pointerType !== 'mouse' || e.buttons !== 0 || downInfo) { clearHover(); return; }
  const id = world.pick(e.clientX, e.clientY);
  const hoverLabel = id === 'light' ? 'Верхний свет' : id === 'bell' ? 'Колокольчик' : SPOT_BY_ID[id]?.label;
  if (hoverLabel) {
    canvas.classList.add('is-hovering');
    hoverTip.innerHTML = hoverLabel + ' <span>· нажмите</span>';
    hoverTip.style.left = e.clientX + 'px'; hoverTip.style.top = e.clientY + 'px';
    hoverTip.classList.add('is-on');
  } else {
    clearHover();
  }
}

function liveUpdate() {
  if (!world || activeId !== 'oven') return;
  const tv = $('#ovenTempValue'), temp = world.api.getOvenTemp() + '°';
  if (tv.textContent !== temp) tv.textContent = temp;
  const bake = $('[data-action="oven-bake"]');
  if (bake.disabled && world.api.getBakePhase() === 'ready') {
    bake.disabled = false;
    bake.querySelector('span').textContent = bakeLabels.ready;
    $('#panelNote').textContent = ovenNote();
    sfx('bell');
  }
}

function initUI() {
  panel.inert = true;
  buildHotspots();
  updateProgressUI();
  updateHotspotStates();
  updateSoundUI();
  updateTimeUI();
  panelClose.addEventListener('click', () => closePanel());
  panelScroll.addEventListener('click', async (e) => {
    const btn = e.target.closest('[data-action]');
    if (!btn) return;
    await handleAction(btn.dataset.action, btn);
  });
  timeBtn.addEventListener('click', () => { toggleTime(); if (activeId === 'window') renderPanel('window', 'toggle-time'); });
  lightBtn.addEventListener('click', toggleLight);
  soundBtn.addEventListener('click', async () => {
    if (app.soundOn) {
      disableSound();
      if (activeId === 'radio') renderPanel('radio', 'radio');
      showToast('Звук выключен — в комнате стало тихо.', 'music');
    } else {
      const ok = await enableSound();
      if (ok) {
        showToast('Звук включён: слышно, как дышит печь.', 'music');
        if (activeId === 'radio') renderPanel('radio', 'radio');
      }
    }
  });
  resetBtn.addEventListener('click', () => {
    closePanel({ restoreFocus: false, resetCamera: false });
    if (world) world.api.resetView();
    sfx('switch');
    showToast('Вид сброшен — вся пекарня как на ладони.', 'spark');
  });
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && activeId) closePanel(); });

  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerleave', clearHover);
  window.addEventListener('pointerup', onPointerUp);
  window.addEventListener('pointercancel', () => { downInfo = null; canvas.classList.remove('is-dragging'); });
  window.addEventListener('blur', () => { downInfo = null; canvas.classList.remove('is-dragging'); });
}

/* ---------- Запуск ---------- */
function showLaunchError(title, message) {
  $('h2', fallback).textContent = title;
  $('p', fallback).textContent = message;
  fallback.hidden = false;
  loader.classList.add('is-hidden');
  loader.setAttribute('aria-hidden', 'true');
}

function boot() {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  try {
    world = createWorld({ canvas, reducedMotion });
    initUI();
  } catch (err) {
    console.error('Не удалось собрать 3D-сцену:', err);
    if (!canvas.getContext('webgl2')) {
      showLaunchError('Недоступен WebGL 2', 'Откройте ссылку в актуальном Safari, Chrome, Edge или Firefox с поддержкой WebGL 2. На iPhone или iPad проверьте обновления iOS или iPadOS.');
    } else {
      showLaunchError('Не удалось открыть пекарню', 'Закройте лишние вкладки и обновите страницу. Если ошибка повторится, попробуйте другой браузер.');
    }
    return;
  }
  canvas.addEventListener('webglcontextlost', () => {
    showLaunchError('Отрисовка прервалась', 'Если картинка не вернётся, закройте лишние вкладки и обновите страницу.');
  });
  canvas.addEventListener('webglcontextrestored', () => { fallback.hidden = true; });
  try { audio = createAudioEngine(); } catch (err) { console.warn('Звуковой движок недоступен:', err); audio = null; }
  window.__teplyUgol = { world, app, openSpot, closePanel };

  let last = performance.now(); let elapsed = 0;
  function loop(now) {
    const dt = Math.min((now - last) / 1000, 0.05); last = now; elapsed += dt;
    world.frame(dt, elapsed);
    updateHotspots();
    if (activeId === 'cat') updateCatLive();
    requestAnimationFrame(loop);
  }
  requestAnimationFrame((now) => { last = now; requestAnimationFrame(loop); });

  setInterval(liveUpdate, 450);
  setTimeout(() => {
    loader.classList.add('is-hidden'); loader.setAttribute('aria-hidden', 'true');
    document.body.classList.add('is-ready');
  }, 650);
  setTimeout(() => {
    if (!activeId) showToast('В пекарне тепло и пахнет хлебом. Нажмите на золотые метки — предметы расскажут о себе.', 'spark');
  }, 1900);
}

// В предпросмотре без JS остаётся инструкция. Дать браузеру нарисовать
// загрузчик до синхронной генерации текстур и компиляции шейдеров.
fallback.hidden = true;
requestAnimationFrame(() => setTimeout(boot, 0));
