const { chromium } = require('D:/repos/gullprice/node_modules/playwright');
const EXE = 'C:/Users/admin/AppData/Local/ms-playwright/chromium-1254/chrome-win64/chrome.exe';
const URL = 'file:///D:/repos/tempchat/minihome/index.html';
const QA = 'D:/repos/tempchat/minihome/qa/';
(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: EXE, args: ['--ignore-gpu-blocklist', '--enable-gpu', '--no-sandbox'] });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  const logs = [], errs = [];
  page.on('console', (m) => { if (m.type() === 'error') { errs.push(m.text()); logs.push('[err] ' + m.text()); } });
  page.on('pageerror', (e) => { errs.push(e.message); logs.push('[pageerror] ' + e.message); });
  const shot = async (name) => { await page.screenshot({ path: QA + name + '.png' }); };
  const state = () => page.evaluate(() => window.__teplyUgol.world.api.getState());
  const appState = () => page.evaluate(() => Object.assign({}, window.__teplyUgol.app));
  const res = [];
  const ok = (name, cond, info) => { res.push((cond ? 'PASS ' : 'FAIL ') + name + (info !== undefined ? ' — ' + JSON.stringify(info) : '')); };

  const mark = (s) => console.log('STEP ' + s + ' @' + new Date().toISOString().slice(11,19));
  mark('goto');
  await page.goto(URL, { waitUntil: 'load', timeout: 120000 });
  await page.waitForFunction(() => document.body.classList.contains('is-ready') && window.__teplyUgol, null, { timeout: 90000 });
  await page.waitForTimeout(5200);
  await shot('v3-home');
  ok('desktop ready', await page.evaluate(() => document.body.classList.contains('is-ready')));
  ok('six hotspots visible', await page.locator('.hotspot.is-visible').count() === 6, await page.locator('.hotspot.is-visible').count());

  mark('oven');
  // OVEN
  await page.click('.hotspot[data-id="oven"]');
  await page.waitForTimeout(1600);
  await shot('v3-oven-panel');
  ok('oven panel opens', await page.evaluate(() => document.querySelector('#infoPanel').classList.contains('is-open') && document.querySelector('#panelTitle').textContent.includes('печь')));
  ok('oven visited count 1', (await page.locator('#progressNum').textContent()) === '1');
  await page.click('[data-action="oven-door"]');
  await page.waitForTimeout(900);
  ok('door closes', (await state()).doorOpen === false);
  await shot('v3-oven-closed');
  await page.click('[data-action="oven-stoke"]');
  // Ждём фактического нагрева: на software-рендере симуляция идёт медленнее реального времени.
  await page.waitForFunction(() => { const s = window.__teplyUgol.world.api.getState(); return s.doorOpen === true && s.temp > 225; }, null, { timeout: 15000 });
  let st = await state();
  ok('stoke opens door and heats', st.doorOpen === true && st.temp > 225, st);
  await shot('v3-oven-stoked');
  const ovenNote = await page.locator('#panelNote').textContent();
  ok('oven note dynamic', /Дрова|потреск/.test(ovenNote), ovenNote);

  await page.click('#panelClose');
  await page.waitForTimeout(1550);

  mark('dough');
  // DOUGH
  await page.click('.hotspot[data-id="dough"]');
  await page.waitForTimeout(1500);
  await shot('v3-dough-panel');
  ok('dough panel opens', (await page.locator('#panelTitle').textContent()).includes('Мука'));
  await page.click('[data-action="roll"]');
  await page.waitForTimeout(1500);
  await shot('v3-dough-rolling');
  ok('rolling active', (await state()).rolling === true);
  await page.click('[data-action="flour"]');
  await page.waitForTimeout(700);
  await shot('v3-dough-flour');
  await page.click('[data-action="roll"]');
  await page.waitForTimeout(700);
  ok('rolling stops', (await state()).rolling === false);

  await page.click('#panelClose');
  await page.waitForTimeout(1550);

  mark('display');
  // DISPLAY
  await page.click('.hotspot[data-id="display"]');
  await page.waitForTimeout(1600);
  await shot('v3-display-panel');
  ok('display menu rows', await page.locator('.menu-list li').count() === 6, await page.locator('.menu-list li').count());
  await page.click('[data-action="bell"]');
  await page.waitForTimeout(700);
  await shot('v3-display-bell');
  let ap = await appState();
  ok('bell rings counted', ap.bellRings === 1, ap.bellRings);

  await page.click('#panelClose');
  await page.waitForTimeout(1550);

  mark('window');
  // WINDOW + NIGHT
  await page.click('.hotspot[data-id="window"]');
  await page.waitForTimeout(1600);
  await page.click('[data-action="toggle-time"]');
  await page.waitForTimeout(1700);
  await shot('v3-night-window');
  ok('night mode on', (await state()).time === 'night' && await page.evaluate(() => document.body.classList.contains('is-night')));
  await page.click('#panelClose');
  await page.waitForTimeout(1300);
  await shot('v3-night-home');
  ok('panel closes', !(await page.evaluate(() => document.querySelector('#infoPanel').classList.contains('is-open'))));

  mark('cat');
  // CAT: 4 зоны поглаживания, рука и живая реакция
  await page.click('.hotspot[data-id="cat"]');
  await page.waitForTimeout(1600);
  ok('cat pet zones (4)', await page.locator('.pet-zone').count() === 4, await page.locator('.pet-zone').count());
  await page.click('.pet-zone[data-zone="head"]');
  await page.waitForFunction(() => { const s = window.__teplyUgol.world.api.getCatState(); return s.active === 'head' && s.handVisible && s.progress > 0.3; }, null, { timeout: 30000 });
  await shot('v3-cat-panel');
  ap = await appState();
  ok('cat patted', ap.patCount === 1, ap.patCount);
  await page.waitForFunction(() => { const s = window.__teplyUgol.world.api.getCatState(); return s.active === null && !s.handVisible && document.querySelector('#panelNote').textContent.includes('погладили'); }, null, { timeout: 30000 });
  ok('cat note updated', (await page.locator('#panelNote').textContent()).includes('погладили'));

  await page.click('#panelClose');
  await page.waitForTimeout(1550);

  mark('radio');
  // RADIO + SOUND
  await page.click('.hotspot[data-id="radio"]');
  await page.waitForTimeout(1600);
  await page.click('[data-action="radio"]');
  await page.waitForTimeout(2400);
  await shot('v3-radio-panel');
  ap = await appState();
  ok('radio starts sound and music', ap.soundOn === true && ap.musicOn === true, { soundOn: ap.soundOn, musicOn: ap.musicOn });
  ok('radio state on', (await state()).radioOn === true);
  ok('sound pill active', await page.evaluate(() => document.querySelector('#soundBtn').classList.contains('is-on')));
  await page.click('[data-action="radio"]');
  await page.waitForTimeout(500);
  ap = await appState();
  ok('radio stops music', ap.musicOn === false && (await state()).radioOn === false);
  await page.click('#soundBtn');
  await page.waitForTimeout(500);
  ap = await appState();
  ok('sound pill toggles off', ap.soundOn === false);

  mark('reset');
  // RESET + DAY
  await page.click('#resetBtn');
  await page.waitForTimeout(1600);
  await shot('v3-night-reset');
  await page.click('#timeBtn');
  await page.waitForTimeout(1600);
  ok('time returns evening', (await state()).time === 'evening');
  await shot('v3-evening-reset');

  mark('canvas');
  // CANVAS RAYCAST + DRAG
  await page.waitForTimeout(400);
  const hotPts = await page.evaluate(() => { const out = {}; for (const el of document.querySelectorAll('.hotspot.is-visible')) { const r = el.getBoundingClientRect(); out[el.dataset.id] = [r.left + r.width / 2, r.top + r.height / 2]; } return out; });
  // click a table object below the hotspot: use pick via coords on empty region of board? test canvas click on crock area via project anchors is hard; click at hotspot coords minus offset
  const dp = hotPts.dough;
  await page.mouse.click(dp[0] + 8, dp[1] + 76);
  await page.waitForTimeout(1500);
  const openedByCanvas = await page.evaluate(() => document.querySelector('#infoPanel').classList.contains('is-open'));
  ok('canvas click on table opens card', openedByCanvas, dp);
  if (openedByCanvas) await page.click('#panelClose');
  await page.waitForTimeout(600);
  await page.click('#resetBtn');
  await page.waitForTimeout(1500);
  const camBefore = await page.evaluate(() => window.__teplyUgol.world.camera.position.toArray());
  await page.mouse.move(720, 420); await page.mouse.down(); await page.mouse.move(840, 440, { steps: 12 }); await page.mouse.up();
  await page.waitForTimeout(900);
  const camAfter = await page.evaluate(() => window.__teplyUgol.world.camera.position.toArray());
  ok('drag rotates camera', Math.hypot(camAfter[0] - camBefore[0], camAfter[2] - camBefore[2]) > 0.4, { camBefore, camAfter });
  ok('drag did not open panel', !(await page.evaluate(() => document.querySelector('#infoPanel').classList.contains('is-open'))));
  await shot('v3-after-drag');

  console.log(res.join('\n'));
  console.log('ERRORS ' + JSON.stringify(errs));
  console.log('FAILCOUNT ' + res.filter((r) => r.startsWith('FAIL')).length);
  await browser.close();
})().catch((e) => { console.error('FATAL', e); process.exit(1); });