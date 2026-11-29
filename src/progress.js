const KEY = 'trash-panda-heist.progress.v1';
const TROPHIES = ['golden-croissant'];

function runFlags(run) {
  return { bounced: run?.bounced === true, cart: run?.cart === true, escaped: run?.escaped === true };
}

function normalize(value) {
  const saved = value?.version === 1 ? value : null;
  const bakery = saved?.bakery;
  return {
    version: 1,
    treasures: TROPHIES.filter(id => Array.isArray(saved?.treasures) && saved.treasures.includes(id)),
    bakery: {
      runs: Number.isSafeInteger(bakery?.runs) && bakery.runs >= 0 ? bakery.runs : 0,
      best: runFlags(bakery?.best),
      lastRun: bakery?.lastRun && typeof bakery.lastRun === 'object' && !Array.isArray(bakery.lastRun)
        ? runFlags(bakery.lastRun) : null,
    },
  };
}

let current;
let storageAvailable = false;
let dirty = false;

export function loadProgress() {
  if (!current) {
    current = normalize(null);
    let serialized;
    try {
      serialized = globalThis.localStorage.getItem(KEY);
      storageAvailable = true;
    } catch {
      storageAvailable = false;
    }
    if (serialized) {
      try {
        current = normalize(JSON.parse(serialized));
      } catch {
        // A malformed save starts with an empty trophy shelf.
      }
    }
  }
  return { ...normalize(current), storageAvailable };
}

export function getProgress() {
  return loadProgress();
}

export function isTreasureUnlocked(id) {
  loadProgress();
  return current.treasures.includes(id);
}

function save(changed) {
  dirty ||= changed;
  if (dirty) {
    try {
      globalThis.localStorage.setItem(KEY, JSON.stringify(current));
      storageAvailable = true;
      dirty = false;
    } catch {
      storageAvailable = false;
    }
  }
  return { changed, persisted: storageAvailable && !dirty, progress: getProgress() };
}

export function unlockTreasure(id) {
  loadProgress();
  if (!TROPHIES.includes(id)) return { changed: false, persisted: false, progress: getProgress() };
  const changed = !current.treasures.includes(id);
  if (changed) current.treasures.push(id);
  return save(changed);
}

export function recordBakeryRun(run) {
  loadProgress();
  const flags = runFlags(run);
  const { bakery } = current;
  bakery.runs = Math.min(bakery.runs + 1, Number.MAX_SAFE_INTEGER);
  bakery.lastRun = flags;
  bakery.best.bounced ||= flags.bounced;
  bakery.best.cart ||= flags.cart;
  bakery.best.escaped ||= flags.escaped;
  return save(true);
}
