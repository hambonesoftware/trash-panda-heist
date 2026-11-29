import assert from 'node:assert/strict';

const key = 'trash-panda-heist.progress.v1';
const trophy = 'golden-croissant';
let stored = '{invalid JSON';
let writes = 0;
let denied = false;
Object.defineProperty(globalThis, 'localStorage', {
  configurable: true,
  get() {
    if (denied) throw new Error('Storage access denied');
    return {
      getItem(name) { assert.equal(name, key); return stored; },
      setItem(name, value) { assert.equal(name, key); writes++; stored = value; },
    };
  },
});

const first = await import('../src/progress.js?first');
assert.deepEqual(first.loadProgress().treasures, []);
assert.equal(first.unlockTreasure('unknown').changed, false);
assert.equal(writes, 0, 'loading and unknown IDs do not write');
assert.equal(first.unlockTreasure(trophy).persisted, true);
assert.equal(first.unlockTreasure(trophy).changed, false);
assert.equal(writes, 1, 'unlock is idempotent');
first.recordBakeryRun({ bounced: true, cart: true, escaped: false });
first.recordBakeryRun({ escaped: true });
first.getProgress().treasures.length = 0;
assert.equal(first.isTreasureUnlocked(trophy), true, 'snapshots are detached');

const reloaded = await import('../src/progress.js?reloaded');
assert.equal(reloaded.isTreasureUnlocked(trophy), true);
assert.equal(reloaded.getProgress().bakery.runs, 2);
assert.deepEqual(reloaded.getProgress().bakery.best, { bounced: true, cart: true, escaped: true });
assert.deepEqual(reloaded.getProgress().bakery.lastRun, { bounced: false, cart: false, escaped: true });

denied = true;
const offline = await import('../src/progress.js?denied');
const result = offline.unlockTreasure(trophy);
assert.equal(result.changed, true);
assert.equal(result.persisted, false);
assert.equal(result.progress.storageAvailable, false);
assert.equal(offline.isTreasureUnlocked(trophy), true);
denied = false;
assert.equal(offline.unlockTreasure(trophy).persisted, true, 'unsaved unlock can be retried');

stored = JSON.stringify({ version: 1, treasures: [trophy, 'unknown', trophy], bakery: { runs: -5, best: { cart: 'true' } } });
const malformed = await import('../src/progress.js?malformed');
assert.deepEqual(malformed.getProgress().treasures, [trophy]);
assert.equal(malformed.getProgress().bakery.runs, 0);
assert.equal(malformed.getProgress().bakery.best.cart, false);
console.log('Bakery progress passed');
