// Physics is 2D: x right, y down, ground at y = G. Scene height = G - physics y.
export const G = 600;
export const STEP_MS = 1000 / 60;
export const STEP = STEP_MS / 1000;
export const GRAV = 0.001 * STEP_MS * STEP_MS;
export const AIR = 0.004;

export const RS = 1.15;
export const CS = 1.25;
export const CAN_X = 165;
export const RAC_X = 305;
export const ZONE = { x0: 830, x1: 1212, top: 150 };
export const DUMP_X = 1060;
export const DUMP_TOP = G - 160;
export const DOOR_X = 1385, DOCK_Y = 50, DOCK_Z = -205, STAND_X = 1312;

export const MAX_PULL = 95, MIN_PULL = 16, POWER = 0.25;

export const SPEC = {
  box:   { w: 60, h: 60, d: 56, hp: 40,  density: 0.001,  color: 0xd49d5e, hurt: 0xa87947 },
  small: { w: 46, h: 46, d: 44, hp: 28,  density: 0.001,  color: 0xe2b273, hurt: 0xb3874f },
  crate: { w: 60, h: 60, d: 56, hp: 130, density: 0.0018, color: 0xa86f3a, hurt: 0x7f5229 },
};

// Trash the raccoon digs out of cans. `pierce` keeps most of a shot's speed after it breaks a box.
export const AMMO = {
  can:    { name: 'Tin can',      r: 15, density: 0.005,  hint: 'A solid all-rounder.' },
  bag:    { name: 'Trash bag',    r: 24, density: 0.006,  hint: 'Heavy. Smashes wooden crates.' },
  fish:   { name: 'Fish bones',   r: 12, density: 0.005,  hint: 'Tap while it flies to split it in three.' },
  bottle: { name: 'Glass bottle', r: 11, density: 0.012,  hint: 'Punches straight through a box.', pierce: 0.92 },
  melon:  { name: 'Melon rind',   r: 27, density: 0.0075, hint: 'Very heavy. Topples a whole stack.' },
  banana: { name: 'Banana peel',  r: 13, density: 0.003,  hint: 'Weak on boxes. Land it on the dock and the stocker slips.' },
};

// ---------- the alley maze (Lode Runner half) ----------
// Heights are feet-level above the ground. Ropes are listed by the feet level of the floors they join;
// the line itself hangs ROPE_UP above that.
export const PERCH_X = 282;      // walk right past this to take the slingshot position
export const ROPE_UP = 150;
export const ROAM = {
  run: 300, climb: 215, rope: 185, grav: 2300, xMin: -1560,
  rummage: 0.75,   // seconds per piece of trash
  refill: 26,      // seconds until an emptied can has trash again
  trapLife: 9, trapCool: 2.2, stun: 3.6, noise: 380,
  guardMaxX: 70,   // guards never come up to the perch
  safeX: 135,      // and cannot see the raccoon this close to it
  giveUp: 1.4, blind: 3,   // a guard who cannot reach him gives up, then looks around for a while
};
export const STREET_SPAN = 3500;
export const STREET_ENTRY = ROAM.xMin + 40;
export const STREET_EXIT = 1290;
// Midnight keeps its original fire escape. Every complex shares the ground and slingshot
// coordinates, while its balconies, crossings and ladder routes form a different board.
const FLOORS = [
  { id: 'g', h: 0,   x0: -1600, x1: 340 },
  { id: 'A', h: 260, x0: -1500, x1: -1020 },
  { id: 'B', h: 260, x0: -760,  x1: -300 },
  { id: 'C', h: 520, x0: -1320, x1: -860 },
  { id: 'D', h: 520, x0: -560,  x1: -180 },
];
// Midnight crossings join the original balcony gaps.
const ROPES = [
  { h: 260, x0: -1020, x1: -760 },
  { h: 520, x0: -860,  x1: -560 },
];

export const MAZES = [
  { // Midnight Snack: the original fire escape, unchanged.
    floors: FLOORS, ropes: ROPES,
    ladders: [
      { x: -1440, h0: 0,   h1: 260 },
      { x: -1080, h0: 260, h1: 520 },
      { x: -700,  h0: 0,   h1: 260 },
      { x: -360,  h0: 260, h1: 520 },
    ],
    // The harder a can is to reach, the better its trash.
    cans: [
      { x: -250,  floor: 'g', loot: ['can', 'can'] },
      { x: -900,  floor: 'g', loot: ['bag', 'can'] },
      { x: -1300, floor: 'g', loot: ['can', 'banana'] },
      { x: -1250, floor: 'A', loot: ['fish', 'bag'] },
      { x: -520,  floor: 'B', loot: ['bag', 'bottle'] },
      { x: -1200, floor: 'C', loot: ['melon', 'bottle'] },
      { x: -260,  floor: 'D', loot: ['melon', 'fish'] },
    ],
    guards: [
      { floor: 'g', x: -820,  x0: -1480, x1: -120 },
      { floor: 'B', x: -480,  x0: -740,  x1: -320 },
      { floor: 'C', x: -1100, x0: -1300, x1: -880 },
    ],
    residents: [
      { floor: 'A', x: -1300, every: [14, 24] },
      { floor: 'B', x: -900, every: [18, 30] },
      { floor: 'D', x: -250, every: [16, 28] },
    ],
  },
  { // Breakfast: Sunrise Bakery. Low shop awnings and a direct roof ladder.
    floors: [
      { id: 'g', h: 0, x0: -1600, x1: 340 },
      { id: 'A', h: 220, x0: -1510, x1: -970 },
      { id: 'B', h: 220, x0: -720, x1: -260 },
      { id: 'C', h: 480, x0: -1370, x1: -820 },
      { id: 'D', h: 480, x0: -600, x1: -150 },
      { id: 'R', h: 940, x0: -1370, x1: -820, roof: true },
      { id: 'S', h: 940, x0: -600, x1: -150, roof: true },
    ],
    ropes: [
      { h: 220, x0: -970, x1: -720 },
      { h: 480, x0: -820, x1: -600 },
      { h: 940, x0: -820, x1: -600 },
    ],
    ladders: [
      { x: -1460, h0: 0, h1: 220 },
      { x: -900, h0: 0, h1: 480 },
      { x: -660, h0: 0, h1: 220 },
      { x: -320, h0: 220, h1: 480 },
    ],
    cans: [
      { x: -200, floor: 'g', loot: ['can', 'can'] },
      { x: -850, floor: 'g', loot: ['bag', 'can'] },
      { x: -1350, floor: 'g', loot: ['can', 'banana'] },
      { x: -1240, floor: 'A', loot: ['fish', 'bag'] },
      { x: -500, floor: 'B', loot: ['bag', 'bottle'] },
      { x: -1190, floor: 'C', loot: ['melon', 'bottle'] },
      { x: -240, floor: 'D', loot: ['melon', 'fish'] },
    ],
    guards: [
      { floor: 'g', x: -700, x0: -1480, x1: -120 },
      { floor: 'B', x: -490, x0: -690, x1: -280 },
    ],
    residents: [
      { floor: 'A', x: -1340, every: [14, 24] },
      { floor: 'B', x: -610, every: [18, 30] },
      { floor: 'D', x: -210, every: [16, 28] },
    ],
  },
  { // Lunch: Green Park Market. Broad high balconies with the tallest near-side roof access.
    floors: [
      { id: 'g', h: 0, x0: -1600, x1: 340 },
      { id: 'A', h: 300, x0: -1450, x1: -1060 },
      { id: 'B', h: 300, x0: -850, x1: -190 },
      { id: 'C', h: 560, x0: -1360, x1: -920 },
      { id: 'D', h: 560, x0: -680, x1: -120 },
    ],
    ropes: [
      { h: 300, x0: -1060, x1: -850 },
      { h: 560, x0: -920, x1: -680 },
    ],
    ladders: [
      { x: -1120, h0: 0, h1: 300 },
      { x: -1210, h0: 300, h1: 560 },
      { x: -770, h0: 0, h1: 300 },
      { x: -250, h0: 0, h1: 560 },
    ],
    cans: [
      { x: -150, floor: 'g', loot: ['can', 'can'] },
      { x: -800, floor: 'g', loot: ['bag', 'can'] },
      { x: -1300, floor: 'g', loot: ['can', 'banana'] },
      { x: -1380, floor: 'A', loot: ['fish', 'bag'] },
      { x: -490, floor: 'B', loot: ['bag', 'bottle'] },
      { x: -1130, floor: 'C', loot: ['melon', 'bottle'] },
      { x: -380, floor: 'D', loot: ['melon', 'fish'] },
    ],
    guards: [
      { floor: 'g', x: -900, x0: -1480, x1: -120 },
      { floor: 'D', x: -330, x0: -650, x1: -150 },
    ],
    residents: [
      { floor: 'A', x: -1300, every: [14, 24] },
      { floor: 'B', x: -720, every: [18, 30] },
      { floor: 'D', x: -170, every: [16, 28] },
    ],
  },
  { // Dinner: Bayou Bar & Grill. Long lower terraces, narrow roofs and two-stage climbs.
    floors: [
      { id: 'g', h: 0, x0: -1600, x1: 340 },
      { id: 'A', h: 240, x0: -1530, x1: -900 },
      { id: 'B', h: 240, x0: -610, x1: -150 },
      { id: 'C', h: 540, x0: -1300, x1: -1000 },
      { id: 'D', h: 540, x0: -520, x1: -210 },
    ],
    ropes: [
      { h: 240, x0: -900, x1: -610 },
      { h: 540, x0: -1000, x1: -520 },
    ],
    ladders: [
      { x: -1450, h0: 0, h1: 240 },
      { x: -1110, h0: 240, h1: 540 },
      { x: -570, h0: 0, h1: 240 },
      { x: -350, h0: 240, h1: 540 },
    ],
    cans: [
      { x: -230, floor: 'g', loot: ['can', 'can'] },
      { x: -870, floor: 'g', loot: ['bag', 'can'] },
      { x: -1330, floor: 'g', loot: ['can', 'banana'] },
      { x: -1230, floor: 'A', loot: ['fish', 'bag'] },
      { x: -460, floor: 'B', loot: ['bag', 'bottle'] },
      { x: -1170, floor: 'C', loot: ['melon', 'bottle'] },
      { x: -290, floor: 'D', loot: ['melon', 'fish'] },
    ],
    guards: [
      { floor: 'g', x: -900, x0: -1480, x1: -120 },
      { floor: 'B', x: -410, x0: -590, x1: -170 },
      { floor: 'C', x: -1160, x0: -1280, x1: -1020 },
    ],
    residents: [
      { floor: 'A', x: -1350, every: [14, 24] },
      { floor: 'B', x: -540, every: [18, 30] },
      { floor: 'C', x: -1260, every: [16, 28] },
      { floor: 'D', x: -250, every: [20, 32] },
    ],
  },
];

// Set dressing for the dumpster-side backdrop: the sign, its glow, and the tenement's base tint
// change per complex so running off to the next meal reads as arriving somewhere new.
export const THEMES = [
  { sign: 'MEGA-MART',        neon: 0xff4f7a, wall: 0xffffff },
  { sign: 'SUNRISE BAKERY',   neon: 0xffd23f, wall: 0xffe0c2 },
  { sign: 'GREEN PARK MARKET',neon: 0x4df08f, wall: 0xdcf0d8 },
  { sign: 'BAYOU BAR & GRILL', neon: 0xff6a3a, wall: 0xffd2b0 },
];

// One meal every six hours. After dinner a new day starts with a faster crew.
export const MEALS = ['Midnight Snack', 'Breakfast', 'Lunch', 'Dinner'];
export const LEVELS = [
  { name: 'Midnight Snack', hour: 0, par: 11, first: 14, interval: 24, speed: 170, spot: 0.9, flight: 0.85, linger: 0.3, crates: 0,
    guards: 1, guardSpeed: 1,
    cols: [[880, 'box', 'box'], [950, 'box', 'small'], [1016, 'box', 'box', 'small'], [1082, 'box', 'box'], [1148, 'box']] },
  { name: 'Breakfast', hour: 6, par: 15, first: 12, interval: 20, speed: 200, spot: 0.75, flight: 0.75, linger: 0.6, crates: 0.15,
    guards: 2, guardSpeed: 1.06,
    cols: [[880, 'crate', 'box', 'small'], [950, 'box', 'box'], [1016, 'crate', 'box', 'small'], [1082, 'box', 'box', 'box'], [1148, 'box', 'small']] },
  { name: 'Lunch', hour: 12, par: 19, first: 11, interval: 17, speed: 215, spot: 0.68, flight: 0.7, linger: 0.8, crates: 0.22,
    guards: 2, guardSpeed: 1.12,
    cols: [[880, 'crate', 'box', 'box'], [950, 'box', 'crate', 'small'], [1016, 'box', 'box', 'small'], [1082, 'crate', 'box', 'box'], [1148, 'box', 'small']] },
  { name: 'Dinner', hour: 18, par: 22, first: 10, interval: 15, speed: 230, spot: 0.6, flight: 0.65, linger: 1.0, crates: 0.3,
    guards: 3, guardSpeed: 1.18,
    cols: [[880, 'crate', 'box', 'box'], [950, 'box', 'crate', 'small'], [1016, 'box', 'box', 'box', 'small'], [1082, 'crate', 'box', 'box'], [1148, 'box', 'box', 'small']] },
];
