import assert from 'node:assert/strict';
import { webkit } from 'playwright-core';
import { launchBrowser } from './browser.mjs';
import { serve } from './serve.mjs';

const trophy = 'golden-croissant';
const server = await serve();
let browser;
const url = `http://127.0.0.1:${server.address().port}/?test&q=0`;

async function load(page) {
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 90000 });
  await page.waitForFunction(() => window.TPH?.ready, null, { timeout: 90000 });
  assert.ok(await page.evaluate(() => TPH.bakeryArtReady()), 'Bakery models are available');
  await page.evaluate(() => TPH.run(false));
}

function recordErrors(page) {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
  return errors;
}

const heist = page => page.evaluate(() => TPH.heist());
const info = page => page.evaluate(() => TPH.info());
const progress = page => page.evaluate(() => TPH.progress());
const step = (page, seconds) => page.evaluate(t => TPH.step(t), seconds);

async function approach(page, { x, floor, up = false, seconds = 10, viaRope = false }) {
  const result = await page.evaluate(({ x, floor, up, seconds }) => {
    const t = window.TPH;
    const reached = p => p.floor === floor && (x === undefined || p.x >= x);
    const initial = t.info();
    t.move(up ? 0 : 1, up ? 1 : 0);
    let final = initial;
    let crossedRope = false;
    for (let i = 0; i < seconds * 60 && !reached(final); i++) {
      t.step(1 / 60);
      final = t.info();
      crossedRope ||= final.move === 'rope';
    }
    t.move(0, 0);
    return { reached: reached(final), initial, final, crossedRope };
  }, { x, floor, up, seconds });
  assert.ok(result.reached, `Could not reach ${floor} at ${x ?? 'any x'} from ${result.initial.floor}/${result.initial.x}. Stopped at ${result.final.floor}/${result.final.x} (${result.final.move}).`);
  if (viaRope) assert.ok(result.crossedRope, 'The raccoon crosses the rooftop rope');
}

async function reachAwning(page) {
  await page.evaluate(() => TPH.guardsOff());
  assert.equal((await info(page)).x, -1520);
  await approach(page, { x: -1463, floor: 'g' });
  await approach(page, { floor: 'A', up: true });
  await approach(page, { x: -1370, floor: 'A' });
  assert.match(await page.locator('#interactBtn').innerText(), /BOUNCE/);
}

async function tap(page, selector) {
  const target = page.locator(selector);
  assert.equal(await target.isVisible(), true, `${selector} is visible`);
  const box = await target.boundingBox();
  assert.ok(box.width >= 44 && box.height >= 44, `${selector} has a 44px hit area`);
  await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
}

function overlaps(a, b) {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

try {
  browser = process.env.BAKERY_WEBKIT
    ? await webkit.launch({ headless: true, ...(process.env.WEBKIT_PATH ? { executablePath: process.env.WEBKIT_PATH } : {}) })
    : await launchBrowser();
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const errors = recordErrors(page);
  await load(page);
  await page.evaluate(() => { TPH.closeUp(1900, 500, 2200); TPH.step(1 / 60); });
  assert.deepEqual(await page.evaluate(() => TPH.heistStreet()), { visible: true, offset: 3500 }, 'Bakery props preview along the continuous street');
  assert.equal((await heist(page)).active, false, 'Preview does not activate the next heist');
  await page.locator('[data-act=bakery]').click();
  assert.equal((await info(page)).level, 1);
  assert.deepEqual(await page.evaluate(() => TPH.heistStreet()), { visible: true, offset: 3500 }, 'Arrival retains the same prop placement');
  await reachAwning(page);
  await page.keyboard.press('q');
  assert.equal((await heist(page)).flight, 'spring');
  await page.keyboard.press('p');
  const airborne = await heist(page);
  await step(page, .5);
  assert.equal((await info(page)).state, 'paused');
  assert.deepEqual(await heist(page), airborne, 'pausing freezes the spring');
  await page.keyboard.press('p');
  await step(page, 1.7);
  const landing = await info(page);
  assert.equal(landing.floor, 'R');
  assert.equal(landing.h, 940);
  assert.equal((await heist(page)).carrying, true);
  assert.deepEqual((await progress(page)).treasures, [], 'pickup alone earns no trophy');

  await page.keyboard.press('h');
  const hideout = page.getByRole('dialog', { name: 'Rooftop Hideout' });
  await hideout.waitFor();
  assert.match(await hideout.innerText(), /Sunrise Bakery roof/);
  assert.equal((await info(page)).state, 'hideout');
  const hiddenRun = await heist(page);
  await step(page, .5);
  assert.deepEqual(await heist(page), hiddenRun);
  await page.keyboard.press('Escape');
  assert.equal(await hideout.isVisible(), false);
  assert.equal((await info(page)).state, 'play');
  assert.equal((await heist(page)).carrying, true);

  await approach(page, { x: -245, floor: 'S', viaRope: true });
  assert.match(await page.locator('#interactBtn').innerText(), /ZIPLINE/);
  const focusAfterHideout = await page.evaluate(() => document.activeElement?.outerHTML.slice(0, 160));
  await page.keyboard.press('q');
  assert.equal((await heist(page)).flight, 'zipline', `Zipline keyboard interaction (focus: ${focusAfterHideout})`);
  assert.deepEqual((await progress(page)).treasures, [], 'taking the zipline has yet to bank the trophy');
  await step(page, 1.8);
  assert.equal((await info(page)).where, 'perch');
  assert.equal((await heist(page)).escaped, true);
  assert.equal((await heist(page)).banked, true);
  assert.deepEqual((await progress(page)).treasures, [trophy]);
  assert.deepEqual((await progress(page)).bakery.best, { bounced: true, cart: false, escaped: true });
  assert.equal((await progress(page)).bakery.runs, 1);
  await step(page, .5);
  assert.equal((await progress(page)).bakery.runs, 1);

  await load(page);
  assert.deepEqual((await progress(page)).treasures, [trophy], 'device save survives reload');
  await page.locator('[data-act=hideout]').click();
  assert.match(await hideout.innerText(), /saved on this device/i);
  await hideout.getByRole('button', { name: 'Replay Bakery' }).click();
  assert.equal(await hideout.isVisible(), false);
  assert.equal((await info(page)).state, 'play');
  assert.equal((await heist(page)).banked, false);
  assert.deepEqual((await progress(page)).treasures, [trophy]);

  await page.evaluate(() => {
    TPH.guardsOff(); TPH.warp(-1110, 'g'); TPH.guard(0, -950, 'g', 1); TPH.step(1 / 60);
  });
  assert.match(await page.locator('#interactBtn').innerText(), /PUSH CART/);
  await page.locator('#interactBtn').click();
  await step(page, .75);
  assert.equal((await heist(page)).cart, true);
  assert.ok((await heist(page)).cartX > -1110);
  assert.ok((await info(page)).guards.some(guard => guard.state === 'stun'), 'cart stuns the guard');
  await page.keyboard.press('r');
  assert.equal((await heist(page)).cartX, -1110);
  assert.equal((await heist(page)).cart, false);
  assert.equal((await heist(page)).cartMoving, false);
  await reachAwning(page);
  await page.keyboard.press('q');
  assert.equal((await heist(page)).flight, 'spring');
  await page.keyboard.press('r');
  assert.equal((await heist(page)).flight, null);
  assert.equal((await heist(page)).bounced, false);

  await reachAwning(page);
  await page.keyboard.press('q');
  await step(page, 1.7);
  assert.equal((await heist(page)).carrying, true);
  await page.evaluate(() => {
    TPH.warp(-1090, 'R'); TPH.guard(0, -1090, 'R'); TPH.step(.2);
  });
  assert.equal((await info(page)).hearts, 2);
  assert.equal((await heist(page)).carrying, false, 'caught raccoon drops the croissant');
  assert.equal((await heist(page)).banked, false);
  assert.deepEqual(errors, [], errors.join('\n'));
  await page.close();

  for (const viewport of [{ width: 844, height: 390 }, { width: 390, height: 844 }]) {
    const phone = await browser.newPage({ viewport, hasTouch: true, isMobile: true });
    const phoneErrors = recordErrors(phone);
    await load(phone);
    await tap(phone, '[data-act=bakery]');
    await reachAwning(phone);
    const action = await phone.locator('#interactBtn').boundingBox();
    for (const selector of ['#hideBtn', '#trapBtn', '#topBtns', '#homeBtn', '#heistHud']) {
      const other = await phone.locator(selector).boundingBox();
      if (other) assert.ok(!overlaps(action, other), `Interaction overlaps ${selector} at ${viewport.width}×${viewport.height}`);
    }
    assert.ok(action.x >= 0 && action.y >= 0 && action.x + action.width <= viewport.width && action.y + action.height <= viewport.height);
    await tap(phone, '#interactBtn');
    assert.equal((await heist(phone)).flight, 'spring');
    await tap(phone, '#homeBtn');
    const dialog = phone.getByRole('dialog', { name: 'Rooftop Hideout' });
    const panel = await dialog.boundingBox();
    assert.ok(panel);
    if (viewport.width < viewport.height) assert.ok(panel.height <= viewport.height * .55);
    else assert.ok(panel.x >= viewport.width * .46);
    await tap(phone, '.bakery-hideout [data-action=back]');
    assert.equal((await heist(phone)).flight, 'spring');
    await step(phone, 1.7);
    assert.equal((await heist(phone)).carrying, true);
    assert.deepEqual(phoneErrors, [], phoneErrors.join('\n'));
    await phone.close();
  }
  console.log('Bakery traversal, trophy persistence, guard distraction, restart and touch checks passed');
} finally {
  await browser?.close();
  server.close();
}
