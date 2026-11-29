// WebKit engine compatibility on the host, alongside physical-device testing.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { webkit } from 'playwright-core';
import { serve } from './serve.mjs';

const server = await serve();
const browser = await webkit.launch({ headless: true,
  ...(process.env.WEBKIT_PATH ? { executablePath: process.env.WEBKIT_PATH } : {}) });
fs.mkdirSync('test-results/release', { recursive: true });
try {
  for (const [name, viewport] of [['phone', { width: 844, height: 390 }], ['tablet', { width: 1024, height: 768 }]]) {
    const page = await browser.newPage({ viewport, hasTouch: true, isMobile: true });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
    await page.goto(`http://127.0.0.1:${server.address().port}/?test&q=0`, {
      waitUntil: 'domcontentloaded', timeout: 90000,
    });
    await page.waitForFunction(() => window.TPH?.ready, null, { timeout: 90000 });
    assert.equal(await page.evaluate(() => TPH.artReady() && TPH.hasRaccoonSkin()), true);
    await page.touchscreen.tap(...await page.locator('[data-act=play]').evaluate(element => {
      const rect = element.getBoundingClientRect();
      return [rect.x + rect.width / 2, rect.y + rect.height / 2];
    }));
    await page.evaluate(() => { TPH.run(false); TPH.guardsOff(); TPH.move(1, 0); TPH.step(.5); TPH.move(0, 0); });
    assert.ok((await page.evaluate(() => TPH.info())).x > -1520);
    await page.evaluate(() => {
      TPH.toPerch(); TPH.setAmmo('fish'); TPH.step(1); TPH.fireDrag(-80, -50);
    });
    await page.touchscreen.tap(viewport.width * .7, viewport.height * .3);
    assert.ok((await page.evaluate(() => TPH.info())).projs >= 3, 'touch did not split fish');
    await page.evaluate(() => { TPH.setAmmo(null); TPH.forceWin(); TPH.step(9); TPH.next(); TPH.step(2.5); });
    const arrival = await page.evaluate(() => TPH.info());
    assert.equal(arrival.level, 1);
    assert.equal(arrival.street.offset, 3500);
    assert.equal(arrival.state, 'play');
    await page.evaluate(() => TPH.run(true));
    await page.waitForFunction(() => TPH.frames > 3, null, { timeout: 90000 });
    await page.screenshot({ path: `test-results/release/webkit-${name}.png`, timeout: 90000 });
    assert.deepEqual(errors, [], errors.join('\n'));
    console.log('WebKit passed', name, JSON.stringify(viewport));
    await page.close();
  }
} finally {
  await browser.close();
  server.closeAllConnections();
  server.close();
}
