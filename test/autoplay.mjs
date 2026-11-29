import assert from 'node:assert/strict';
import { serve } from './serve.mjs';
import { launchBrowser } from './browser.mjs';

const server = await serve();
const browser = await launchBrowser();
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => {
    if (message.type() === 'error') errors.push(message.text());
  });
  await page.goto(`http://127.0.0.1:${server.address().port}/?test&q=0`, {
    waitUntil: 'domcontentloaded', timeout: 90000,
  });
  await page.waitForFunction(() => window.TPH?.ready, null, { timeout: 90000 });
  await page.evaluate(() => TPH.run(false));

  const play = index => page.evaluate(index => TPH.autoplay(index % 4, 1000 + index), index);
  const expected = [];
  for (let index = 0; index < 10; index++) {
    const result = await play(index);
    expected.push(result);
    console.log(result.seed, result.result, result.time, result.throws, result.hearts);
    assert.notEqual(result.result, 'timeout', `Seed ${result.seed} timed out`);
  }
  const wins = expected.filter(result => result.result === 'win').length;
  assert.ok(wins >= 8, `Autoplayer won ${wins}/10 games`);

  // Replay in reverse after unrelated input and simulation. A seeded run must
  // reproduce its entire result regardless of the game that preceded it.
  for (let index = 9; index >= 0; index--) {
    await page.evaluate(async index => {
      TPH.start((index + 1) % 4);
      TPH.seed(8675309 + index);
      TPH.guardsOff();
      TPH.toPerch();
      TPH.hide(true);
      TPH.step(3.25 + index / 7);
      TPH.closeUp(300, 120, 400);
      const { rand, cosmeticRand } = await import('/src/util.js');
      for (let draw = 0; draw < 123 + index; draw++) {
        rand(0, 1);
        cosmeticRand(0, 1);
      }
    }, index);
    const actual = await play(index);
    assert.deepEqual(actual, expected[index], `Seed ${1000 + index} changed after prior gameplay`);
    console.log('Replay matched', actual.seed);
  }
  assert.deepEqual(errors, [], 'Browser errors during autoplay');
  console.log(`Passed reproducibility and win gate with ${wins}/10 wins`);
} finally {
  await browser.close();
  server.closeAllConnections();
  await new Promise(resolve => server.close(resolve));
}
