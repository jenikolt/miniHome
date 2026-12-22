const { chromium } = require('D:/repos/gullprice/node_modules/playwright');
const EXE = 'C:/Users/admin/AppData/Local/ms-playwright/chromium-1254/chrome-win64/chrome.exe';
const URL = 'file:///D:/repos/tempchat/minihome/index.html';
const QA = 'D:/repos/tempchat/minihome/qa/';
(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: EXE, args: ['--ignore-gpu-blocklist', '--enable-gpu', '--no-sandbox'] });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  const errs = []; page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); }); page.on('pageerror', (e) => errs.push(e.message));
  console.log('STEP load @' + new Date().toISOString().slice(11, 19));
  await page.goto(URL, { waitUntil: 'domcontentloaded', timeout: 240000 });
  await page.waitForFunction(() => document.body.classList.contains('is-ready') && window.__teplyUgol, null, { timeout: 120000 });
  await page.waitForTimeout(2400);
  const stats = await page.evaluate(() => { let meshes = 0, sprites = 0, tris = 0; const w = window.__teplyUgol.world; w.scene.traverse((o) => { if (o.isMesh) { meshes++; const g = o.geometry; if (g && g.index) tris += g.index.count / 3; else if (g && g.attributes && g.attributes.position) tris += g.attributes.position.count / 3; } if (o.isSprite) sprites++; }); return { meshes, sprites, tris: Math.round(tris), textures: w.renderer.info.memory.textures, geometries: w.renderer.info.memory.geometries, htmlKB: Math.round(document.documentElement.outerHTML.length / 1024) }; });
  console.log('STATS ' + JSON.stringify(stats));
  const panelReady = async () => page.waitForFunction(() => { const p = document.querySelector('#infoPanel'); const s = getComputedStyle(p); return p.classList.contains('is-open') && s.visibility === 'visible' && parseFloat(s.opacity) > 0.96; }, null, { timeout: 25000 });
  // oven stub + stoke
  await page.click('.hotspot[data-id="oven"]'); await panelReady();
  await page.click('[data-action="oven-door"]'); await page.waitForTimeout(900);
  console.log('DOOR CLOSED ' + JSON.stringify(await page.evaluate(() => window.__teplyUgol.world.api.getState())));
  await page.click('[data-action="oven-stoke"]');
  await page.waitForFunction(() => window.__teplyUgol.world.api.getState().temp > 225, null, { timeout: 20000 });
  console.log('STOKED ' + JSON.stringify(await page.evaluate(() => window.__teplyUgol.world.api.getState())));
  await page.click('#panelClose'); await page.waitForTimeout(1900);
  // display
  await page.click('.hotspot[data-id="display"]'); await panelReady(); await page.waitForTimeout(800);
  const fit = await page.evaluate(() => { const sc = document.querySelector('#panelScroll'); const li = document.querySelectorAll('.menu-list li'); const last = li[li.length - 1].getBoundingClientRect(); const r = sc.getBoundingClientRect(); return { rows: li.length, lastBottom: Math.round(last.bottom), scrollBottom: Math.round(r.bottom), scrollHeight: sc.scrollHeight, clientHeight: sc.clientHeight, allVisible: last.bottom <= r.bottom + 1 }; });
  console.log('DISPLAY FIT ' + JSON.stringify(fit));
  await page.screenshot({ path: QA + 'preview-display-panel.png' });
  await page.click('#panelClose'); await page.waitForTimeout(1900);
  // radio + sound
  await page.click('.hotspot[data-id="radio"]'); await panelReady(); await page.waitForTimeout(500);
  await page.click('[data-action="radio"]'); await page.waitForTimeout(2200);
  console.log('RADIO ' + JSON.stringify(await page.evaluate(() => ({ soundOn: window.__teplyUgol.app.soundOn, musicOn: window.__teplyUgol.app.musicOn, state: window.__teplyUgol.world.api.getState() }))));
  await page.screenshot({ path: QA + 'preview-radio-panel.png' });
  await page.click('[data-action="radio"]'); await page.waitForTimeout(500);
  await page.click('#soundBtn'); await page.waitForTimeout(500);
  console.log('SOUND OFF ' + JSON.stringify(await page.evaluate(() => ({ soundOn: window.__teplyUgol.app.soundOn, musicOn: window.__teplyUgol.app.musicOn }))));
  console.log('ERRORS ' + JSON.stringify(errs));
  await browser.close();
})().catch((e) => { console.error('FATAL', e); process.exit(1); });
