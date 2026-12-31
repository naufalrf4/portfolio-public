// Optional evidence harness. Point to an existing Playwright installation outside the app.
const { chromium } = await import(process.env.PLAYWRIGHT_CORE || 'playwright-core');
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import assert from 'node:assert/strict';
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_EXECUTABLE_PATH,
  args: ['--enable-unsafe-swiftshader'],
});
const result = { browser: browser.version(), requests: [], errors: [], modes: [] };
try {
  const url = pathToFileURL(resolve('docs/p1/nauatdev.html')).href;
  for (const mode of ['offline', 'no-webgl', 'save-data']) {
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
      reducedMotion: 'reduce',
      offline: true,
      isMobile: true,
      hasTouch: true,
    });
    const p = await context.newPage();
    if (mode === 'no-webgl')
      await p.addInitScript(() => {
        const ctx = HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext = function (kind, ...args) {
          return kind === 'webgl2' ? null : ctx.call(this, kind, ...args);
        };
      });
    if (mode === 'save-data')
      await p.addInitScript(() =>
        Object.defineProperty(navigator, 'connection', { value: { saveData: true } })
      );
    p.on('pageerror', (err) => result.errors.push(err.message.slice(0, 200)));
    p.on('request', (req) => {
      if (!req.url().startsWith('data:') && req.url() !== url)
        result.requests.push(req.url().slice(0, 64));
    });
    p.on('console', (msg) => {
      if (msg.type() === 'error') result.errors.push(msg.text().slice(0, 240));
    });
    await p.goto(url);
    await p.waitForSelector('.roles button', { timeout: 8000 });
    if (mode === 'offline') await p.waitForSelector('.hero.live', { timeout: 12000 });
    else await p.waitForSelector('.fallback-profile', { timeout: 5000 });
    assert.equal(await p.locator('audio').evaluate((e) => e.paused), true);
    await p.locator('.roles button').nth(2).tap();
    assert.equal(await p.locator('h1').textContent(), 'Naufal');
    assert.equal(await p.locator('.identity p').textContent(),'Hardware Engineer');
    assert.equal(await p.locator('.callsign strong').textContent(),'Fuse');
    await p.locator('.role-work').tap();
    await p.waitForSelector('.reader:visible', { timeout: 8000 });
    assert.equal(await p.locator('.archive a:not([hidden])').count(), 3);
    await p.locator('.archive a:not([hidden])').first().tap();
    await p.waitForSelector('.cover img', { timeout: 8000 });
    await p.locator('.cover img').evaluate((img) => img.decode());
    await p.locator('.logo').tap();
    if (mode === 'offline') {
      await p.locator('.inspect').tap();
      await p.locator('.enter-computer').tap();
      await p.waitForSelector('#world.in-computer:not(.inspecting) canvas[data-area=Computer]');
      await p.waitForTimeout(980);
      const canvas = p.locator('#world canvas');
      assert.equal(await canvas.getAttribute('data-area'), 'Computer');
      const cdp = await context.newCDPSession(p);
      const touch = (type, points) =>
        cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points });
      const box = await p.locator('#stick').boundingBox();
      const center = { x: box.x + box.width * 0.5, y: box.y + box.height * 0.5, id: 1 };
      await touch('touchStart', [center]);
      await touch('touchMove', [{ ...center, x: center.x + 33 }]);
      await p.waitForFunction(
        () => Number(document.querySelector('#world canvas').dataset.position.split(',')[0]) > 0.12,
        null,
        { timeout: 6500 }
      );
      await touch('touchEnd', []);
      await p.waitForFunction(
        () => !document.querySelector('#stick').style.getPropertyValue('--dx'),
        null,
        { timeout: 4000 }
      );
      const yaw = await canvas.getAttribute('data-yaw');
      await touch('touchStart', [{ x: 127, y: 332, id: 2 }]);
      await touch('touchMove', [{ x: 214, y: 353, id: 2 }]);
      await touch('touchEnd', []);
      await p.waitForFunction(
        (previous) => document.querySelector('#world canvas').dataset.yaw !== previous,
        yaw,
        { timeout: 4000 }
      );
      await p.locator('.map-toggle').tap();
      await p.locator('.destinations button').nth(4).tap();
      await p.waitForFunction(
        () => document.querySelector('#world canvas').dataset.area === 'Contact' && !document.querySelector('#world.flying'),
        null,
        { timeout: 7500 }
      );
      assert.equal(await p.locator('nav [aria-current]').textContent(), 'Contact');
      await p.locator('.travel-actions [data-command="visit"]').tap();
      await p.waitForSelector('#contact');
      await p.locator('.logo').tap();
      await p.locator('.cv').tap();
      const file = p.waitForEvent('download');
      await p.locator('#download').tap();
      assert.equal((await file).suggestedFilename(), 'Naufal-Rizqullah-Firdaus.txt');
      result.interactions = [
        'touch joystick',
        'thumb release',
        'drag camera',
        'zone + map',
        'enter station',
        'CV download',
      ];
    } else if (mode === 'save-data') {
      await p.locator('.enable-3d').tap();
      await p.waitForSelector('.hero.live', { timeout: 10000 });
    }
    if (process.env.CAPTURE_DIR)
      await p.screenshot({ path: resolve(process.env.CAPTURE_DIR, mode + '.png') });
    result.modes.push({ mode, ok: true });
    await context.close();
  }
  assert.deepEqual(result.requests, []);
  assert.deepEqual(result.errors, []);
} finally {
  console.log(JSON.stringify(result));
  await browser.close();
}
