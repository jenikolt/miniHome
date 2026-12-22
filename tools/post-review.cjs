const { chromium } = require('D:/repos/gullprice/node_modules/playwright');
const EXE = 'C:/Users/admin/AppData/Local/ms-playwright/chromium-1254/chrome-win64/chrome.exe';
const URL = 'file:///D:/repos/tempchat/minihome/index.html';
const QA = 'D:/repos/tempchat/minihome/qa/';
(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: EXE, args: ['--ignore-gpu-blocklist', '--enable-gpu', '--no-sandbox'] });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  const errs = []; page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); }); page.on('pageerror', (e) => errs.push(e.message));
  const ok = (name, cond, info) => console.log((cond ? 'PASS ' : 'FAIL ') + name + (info !== undefined ? ' — ' + JSON.stringify(info) : ''));
  const mark = (s) => console.log('STEP ' + s + ' @' + new Date().toISOString().slice(11, 19));
  const panelReady = async () => page.waitForFunction(() => { const p = document.querySelector('#infoPanel'); const s = getComputedStyle(p); return p.classList.contains('is-open') && s.visibility === 'visible' && parseFloat(s.opacity) > 0.96; }, null, { timeout: 25000 });
  mark('load');
  await page.goto(URL, { waitUntil: 'domcontentloaded', timeout: 240000 });
  await page.waitForFunction(() => document.body.classList.contains('is-ready') && window.__teplyUgol, null, { timeout: 120000 });
  await page.waitForTimeout(6500);
  await page.screenshot({ path: QA + 'preview-evening.png' });
  const header = await page.evaluate(() => { const n = document.querySelector('.brand__note'); const s = getComputedStyle(n); const t = getComputedStyle(document.querySelector('.topbar'), '::before'); return { color: s.color, shadow: s.textShadow, scrim: t.backgroundImage.slice(0, 60) }; });
  console.log('HEADER ' + JSON.stringify(header));
  ok('topbar scrim', header.scrim.includes('linear-gradient'));
  await page.click('.hotspot[data-id="oven"]'); await panelReady(); await page.waitForTimeout(900);
  const hidden = await page.evaluate(() => Array.from(document.querySelectorAll('.hotspot:not(.is-visible)')).map((e) => ({ id: e.dataset.id, vis: getComputedStyle(e).visibility, aria: e.getAttribute('aria-hidden'), tab: e.tabIndex })));
  console.log('HIDDEN HOTSPOTS ' + JSON.stringify(hidden));
  ok('hidden hotspots removed from tab order', hidden.length > 0 && hidden.every((h) => h.vis === 'hidden' && h.aria === 'true' && h.tab === -1), hidden);
  await page.screenshot({ path: QA + 'preview-oven-panel.png' });
  await page.click('#panelClose'); await page.waitForTimeout(1900);
  // direct click on the bell at overview
  const camBefore = await page.evaluate(() => window.__teplyUgol.world.camera.position.toArray());
  const bp = await page.evaluate(() => { const w = window.__teplyUgol.world; const b = w.ctx.bell; const v = b.position.clone(); v.y += 0.08; v.project(w.camera); return [(v.x * 0.5 + 0.5) * innerWidth, (-v.y * 0.5 + 0.5) * innerHeight]; });
  mark('bell click ' + JSON.stringify(bp));
  await page.mouse.click(bp[0], bp[1]); await panelReady(); await page.waitForTimeout(900);
  const bellInfo = await page.evaluate(() => ({ title: document.querySelector('#panelTitle').textContent, rings: window.__teplyUgol.app.bellRings, cam: window.__teplyUgol.world.camera.position.toArray() }));
  console.log('BELL CLICK ' + JSON.stringify(bellInfo));
  ok('bell click opens display card and rings', bellInfo.title.includes('выпечка') && bellInfo.rings === 1, bellInfo);
  ok('bell click keeps camera in place', Math.hypot(bellInfo.cam[0] - camBefore[0], bellInfo.cam[1] - camBefore[1], bellInfo.cam[2] - camBefore[2]) < 0.2, { camBefore, cam: bellInfo.cam });
  await page.screenshot({ path: QA + 'preview-bell-click.png' });
  await page.click('#panelClose'); await page.waitForTimeout(1900);
  // display panel + bell action focuses table
  await page.click('.hotspot[data-id="display"]'); await panelReady(); await page.waitForTimeout(800);
  await page.screenshot({ path: QA + 'preview-display-panel.png' });
  await page.click('[data-action="bell"]'); await page.waitForTimeout(2100);
  const afterBell = await page.evaluate(() => ({ rings: window.__teplyUgol.app.bellRings, target: window.__teplyUgol.world.controls.target.toArray(), title: document.querySelector('#panelTitle').textContent }));
  console.log('BELL ACTION ' + JSON.stringify(afterBell));
  ok('bell action rings and refocuses table', afterBell.rings === 2 && Math.abs(afterBell.target[0] - 2.5) < 2.2 && afterBell.target[1] < 2.2, afterBell);
  await page.screenshot({ path: QA + 'preview-bell-focus.png' });
  await page.click('#panelClose'); await page.waitForTimeout(1900);
  // radio + sound
  await page.click('.hotspot[data-id="radio"]'); await panelReady(); await page.waitForTimeout(600);
  await page.click('[data-action="radio"]'); await page.waitForTimeout(2200);
  await page.screenshot({ path: QA + 'preview-radio-panel.png' });
  ok('radio plays', await page.evaluate(() => window.__teplyUgol.app.musicOn === true));
  await page.click('[data-action="radio"]'); await page.waitForTimeout(500);
  await page.click('#soundBtn'); await page.waitForTimeout(500);
  await page.click('#panelClose'); await page.waitForTimeout(1800);
  // window + night
  await page.click('.hotspot[data-id="window"]'); await panelReady(); await page.waitForTimeout(700);
  await page.click('[data-action="toggle-time"]'); await page.waitForTimeout(1800);
  await page.screenshot({ path: QA + 'preview-night-window.png' });
  await page.click('#panelClose'); await page.waitForTimeout(1900);
  await page.screenshot({ path: QA + 'preview-night.png' });
  await page.click('#timeBtn'); await page.waitForTimeout(1500);
  // cat: поглаживание под подбородком, в кадре рука и реакция
  await page.click('.hotspot[data-id="cat"]'); await panelReady();
  await page.waitForFunction(() => !!document.querySelector('.pet-zone[data-zone="chin"]'), null, { timeout: 15000 });
  await page.waitForTimeout(1700);
  await page.click('.pet-zone[data-zone="chin"]');
  await page.waitForFunction(() => { const s = window.__teplyUgol.world.api.getCatState(); return s.active === 'chin' && s.handVisible && s.progress > 0.3; }, null, { timeout: 30000 });
  await page.waitForTimeout(120);
  await page.screenshot({ path: QA + 'preview-cat.png' });
  ok('cat petting hand visible', await page.evaluate(() => { const s = window.__teplyUgol.world.api.getCatState(); return s.active === 'chin' && s.handVisible; }));
  await page.click('#panelClose'); await page.waitForTimeout(1900);
  // dough
  await page.click('.hotspot[data-id="dough"]'); await panelReady(); await page.waitForTimeout(900);
  await page.screenshot({ path: QA + 'preview-dough-panel.png' });
  console.log('ERRORS ' + JSON.stringify(errs));
  await browser.close();
})().catch((e) => { console.error('FATAL', e); process.exit(1); });
