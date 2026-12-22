const { chromium } = require('D:/repos/gullprice/node_modules/playwright');
(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: 'C:/Users/admin/AppData/Local/ms-playwright/chromium-1254/chrome-win64/chrome.exe', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'] });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  page.on('console', (m) => console.log('[' + m.type() + '] ' + m.text()));
  page.on('pageerror', (e) => console.log('[PAGEERROR] ' + e.stack));
  await page.goto('file:///D:/repos/tempchat/minihome/index.html', { waitUntil: 'load', timeout: 120000 });
  await page.waitForTimeout(7000);
  console.log('TITLE', await page.title());
  console.log('READY', await page.evaluate(() => document.body.classList.contains('is-ready')));
  console.log('STATE', await page.evaluate(() => window.__teplyUgol ? { state: window.__teplyUgol.world.api.getState(), hot: Array.from(document.querySelectorAll('.hotspot')).map(e => [e.dataset.id, e.classList.contains('is-visible'), e.style.transform]) } : null));
  await page.screenshot({ path: 'D:/repos/tempchat/minihome/qa/desktop-1.png' });
  await browser.close();
})().catch((e) => { console.error('FATAL', e); process.exit(1); });
