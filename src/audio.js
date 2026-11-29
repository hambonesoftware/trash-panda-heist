const FLOOR = 0.0001;
const VOLUME = 0.72;
const MAX_ACTIVE_SOURCES = 96;
const THROTTLE = new Map();
const activeSources = new Set();
let context, master, soundtrack, noiseBuffer;
let muted = false;
let resumePending = false;
let audioSeed = 194815;
let musicActive = false;
let lastActivity = '';
let lastDistrict = -1;
let nextNote = 0;
let nextAccent = 0;
let nextStep = 0;
let beat = 0;
let chaseLevel = 0;

const themes = [
  { notes: [57, 60, 64, null, 67, 64, 62, null], bed: 590 },
  { notes: [53, 57, 60, null, 64, 60, 57, null], bed: 880 },
  { notes: [55, 59, 62, null, 65, 62, 59, null], bed: 380 },
];

function random() {
  audioSeed = (Math.imul(1664525, audioSeed) + 1013904223) >>> 0;
  return audioSeed / 4294967296;
}

function ready() {
  return context?.state === 'running' && !muted;
}

function resetScore() {
  musicActive = false;
  lastActivity = '';
  chaseLevel = 0;
}

export function initAudio() {
  if (!context) {
    try {
      const AudioContext = globalThis.AudioContext || globalThis.webkitAudioContext;
      if (!AudioContext) return;
      context = new AudioContext();
      master = context.createGain();
      master.gain.value = muted ? 0 : VOLUME;
      master.connect(context.destination);
      soundtrack = context.createGain();
      soundtrack.gain.value = 0;
      soundtrack.connect(master);
      noiseBuffer = context.createBuffer(1, context.sampleRate * 2, context.sampleRate);
      const samples = noiseBuffer.getChannelData(0);
      for (let i = 0; i < samples.length; i++) samples[i] = random() * 2 - 1;
    } catch {
      context = null;
      return;
    }
  }
  if ((context.state === 'suspended' || context.state === 'interrupted') && !resumePending) {
    resumePending = true;
    try {
      Promise.resolve(context.resume()).catch(() => {}).finally(() => { resumePending = false; });
    } catch {
      resumePending = false;
    }
  }
}

export const isMuted = () => muted;

export function toggleMute() {
  muted = !muted;
  if (context) {
    const now = context.currentTime;
    master.gain.cancelScheduledValues(now);
    master.gain.setValueAtTime(muted ? 0 : VOLUME, now);
    soundtrack.gain.cancelScheduledValues(now);
    soundtrack.gain.setValueAtTime(0, now);
    if (muted) {
      for (const source of activeSources) source.stop(now);
    }
  }
  resetScore();
  return muted;
}

function play(source, output, bus, start, end, filter, offset = 0) {
  source.connect(filter || output);
  if (filter) filter.connect(output);
  output.connect(bus);
  activeSources.add(source);
  source.onended = () => {
    activeSources.delete(source);
    source.disconnect();
    filter?.disconnect();
    output.disconnect();
  };
  if (filter) source.start(start, offset);
  else source.start(start);
  source.stop(end);
}

function envelope(gain, start, duration, volume, attack) {
  gain.setValueAtTime(FLOOR, start);
  gain.exponentialRampToValueAtTime(volume, start + Math.min(attack, duration / 2));
  gain.exponentialRampToValueAtTime(FLOOR, start + duration);
}

function tone(freq, duration, type = 'sine', volume = 0.1, finish = 0, delay = 0, bus = master, attack = 0.006) {
  if (!ready() || activeSources.size >= MAX_ACTIVE_SOURCES) return;
  const start = context.currentTime + delay;
  const source = context.createOscillator();
  const output = context.createGain();
  source.type = type;
  source.frequency.setValueAtTime(freq, start);
  if (finish) source.frequency.exponentialRampToValueAtTime(finish, start + duration);
  envelope(output.gain, start, duration, volume, attack);
  play(source, output, bus, start, start + duration + 0.012);
}

function noise(duration, volume, frequency, type = 'lowpass', delay = 0, bus = master, attack = 0.006) {
  if (!ready() || activeSources.size >= MAX_ACTIVE_SOURCES) return;
  const start = context.currentTime + delay;
  const source = context.createBufferSource();
  const filter = context.createBiquadFilter();
  const output = context.createGain();
  source.buffer = noiseBuffer;
  source.loop = true;
  filter.type = type;
  filter.frequency.value = frequency;
  filter.Q.value = type === 'bandpass' ? 1.45 : 0.3;
  envelope(output.gain, start, duration, volume, attack);
  play(source, output, bus, start, start + duration + 0.012, filter, random() * 1.9);
}

function limit(key, gap) {
  if (!ready()) return false;
  const now = context.currentTime;
  if (now - (THROTTLE.get(key) ?? -Infinity) < gap) return false;
  THROTTLE.set(key, now);
  return true;
}

function notes(sequence, interval, duration, volume) {
  sequence.forEach((freq, i) => {
    tone(freq, duration, 'triangle', volume, 0, interval * i);
    tone(freq * 2, duration * 0.65, 'sine', volume * 0.24, 0, interval * i);
  });
}

function ring(freq, duration, volume, delay = 0) {
  tone(freq, duration, 'sine', volume, 0, delay);
  tone(freq * 1.57, duration * 0.7, 'sine', volume * 0.45, 0, delay);
  tone(freq * 2.13, duration * 0.31, 'triangle', volume * 0.2, 0, delay);
}

export const sfx = {
  stretch(k) {
    if (limit('stretch', 0.04)) tone(160 + k * 340, 0.07, 'triangle', 0.035);
  },
  snap() {
    noise(0.12, 0.23, 2600, 'bandpass');
    tone(520, 0.12, 'triangle', 0.09, 130);
  },
  thud(power) {
    if (!limit('thud', 0.06)) return;
    const volume = Math.min(0.24, Math.max(0.05, power * 0.02));
    tone(112, 0.13, 'sine', volume, 47);
    noise(0.049, volume * 0.78, 440, 'bandpass');
  },
  smash() {
    if (!limit('smash', 0.09)) return;
    noise(0.17, 0.3, 1400, 'bandpass');
    noise(0.09, 0.1, 3100, 'highpass', 0.033);
    tone(187, 0.11, 'triangle', 0.12, 70);
    tone(490, 0.08, 'sine', 0.052, 330, 0.046);
  },
  door() {
    tone(160, 0.29, 'triangle', 0.065, 101, 0, master, 0.035);
    noise(0.27, 0.13, 680, 'bandpass', 0, master, 0.03);
    tone(240, 0.075, 'triangle', 0.1, 110, 0.19);
  },
  spotted() {
    if (!limit('spotted', 0.22)) return;
    notes([659, 932], 0.085, 0.13, 0.11);
    tone(180, 0.16, 'triangle', 0.08, 380, 0.035);
  },
  hurt() {
    tone(320, 0.32, 'triangle', 0.15, 70);
    noise(0.15, 0.21, 700);
    tone(104, 0.2, 'sine', 0.13, 43);
  },
  clang() {
    if (!limit('clang', 0.08)) return;
    noise(0.025, 0.13, 2200, 'bandpass');
    ring(617, 0.31, 0.14);
    ring(889, 0.16, 0.07, 0.038);
  },
  duck() {
    tone(420, 0.1, 'triangle', 0.065, 200);
    noise(0.08, 0.11, 1000, 'bandpass');
  },
  split() { tone(700, 0.095, 'triangle', 0.08, 1300); },
  grab() {
    tone(540, 0.07, 'triangle', 0.078, 880);
    noise(0.06, 0.14, 1800, 'bandpass');
  },
  rip() {
    noise(0.18, 0.28, 1000, 'bandpass');
    noise(0.09, 0.15, 2300, 'bandpass', 0.055);
    tone(210, 0.14, 'triangle', 0.062, 90);
  },
  slip() {
    tone(720, 0.28, 'sine', 0.11, 170);
    noise(0.22, 0.22, 780, 'bandpass');
  },
  bank() { notes([659, 880], 0.085, 0.16, 0.1); },
  tick() { tone(1240, 0.03, 'triangle', 0.03); },
  munch() { noise(0.075, 0.16, 1300, 'bandpass'); },
  win() { notes([523, 659, 784, 1047], 0.105, 0.28, 0.115); },
  lose() { notes([392, 330, 262, 196], 0.12, 0.26, 0.078); },
  bounce() {
    if (!limit('bounce', 0.09)) return;
    tone(105, 0.15, 'sine', 0.19, 57);
    noise(0.09, 0.22, 980, 'bandpass');
    tone(164, 0.19, 'triangle', 0.09, 410, 0.043, master, 0.02);
  },
  cart() {
    if (!limit('cart', 0.14)) return;
    noise(0.27, 0.19, 510, 'bandpass');
    for (let i = 0; i < 3; i++) {
      tone(240 + 60 * random(), 0.063, 'triangle', 0.075 / (1 + i * 0.45), 110, i * 0.062);
    }
    ring(730, 0.15, 0.055, 0.096);
  },
  flour() {
    if (!limit('flour', 0.15)) return;
    tone(120, 0.15, 'sine', 0.14, 46);
    noise(0.21, 0.24, 540, 'bandpass');
    noise(0.32, 0.17, 1550, 'bandpass', 0.035, master, 0.038);
  },
  treasure() {
    if (!limit('treasure', 0.22)) return;
    ring(784, 0.22, 0.11);
    ring(1175, 0.28, 0.085, 0.075);
    notes([523, 659, 1047], 0.066, 0.22, 0.08);
  },
  escape() {
    if (!limit('escape', 0.22)) return;
    noise(0.14, 0.15, 690, 'bandpass');
    notes([392, 523, 659, 784], 0.087, 0.24, 0.085);
    tone(196, 0.36, 'sine', 0.12, 0, 0.21);
  },
  sniff() {
    if (!limit('sniff', 0.28)) return;
    noise(0.075, 0.23, 1200, 'bandpass', 0, master, 0.022);
    noise(0.095, 0.22, 1500, 'bandpass', 0.095, master, 0.033);
  },
  step(surface = 'stone') {
    if (!limit('step', 0.1)) return;
    const pitch = 0.9 + random() * 0.2;
    if (surface === 'wood') {
      tone(184 * pitch, 0.071, 'triangle', 0.084, 93);
      noise(0.045, 0.086, 650, 'bandpass');
    } else if (surface === 'flour' || surface === 'soft' || surface === 'carpet') {
      noise(0.089, 0.14, 950, 'bandpass');
      tone(96 * pitch, 0.047, 'sine', 0.044, 57);
    } else if (surface === 'metal' || surface === 'tin') {
      ring(550 * pitch, 0.087, 0.048);
      noise(0.038, 0.076, 2600, 'bandpass');
    } else {
      tone(138 * pitch, 0.047, 'sine', 0.057, 72);
      noise(0.046, 0.13, 1900 * pitch, 'bandpass');
    }
  },
  chatter() {
    if (!limit('chatter', 0.4)) return;
    tone(345, 0.086, 'triangle', 0.06, 285);
    noise(0.072, 0.05, 760, 'bandpass');
    tone(310, 0.1, 'triangle', 0.067, 214, 0.095);
  },
};

function activityVolume(activity) {
  switch (activity) {
    case 'menu': case 'paused': case 'won': case 'lost': return 0;
    case 'hideout': case 'idle': return 0.28;
    default: return 1;
  }
}

export function updateAudio({ district = 0, activity = 'idle', moving = false, surface = 'stone', tension = 0, dt = 0 } = {}) {
  if (!ready()) return;
  const now = context.currentTime;
  const volume = activityVolume(activity);
  const themeIndex = Number.isFinite(district) ? Math.abs(Math.trunc(district)) % themes.length : 0;
  const theme = themes[themeIndex];

  if (activity !== lastActivity) {
    soundtrack.gain.cancelScheduledValues(now);
    soundtrack.gain.setTargetAtTime(volume, now, volume ? 0.08 : 0.02);
    lastActivity = activity;
  }
  if (!volume) {
    musicActive = false;
    chaseLevel = 0;
    return;
  }
  if (!musicActive || themeIndex !== lastDistrict) {
    nextNote = now + 0.15;
    nextAccent = now + 0.9;
    nextStep = now + 0.045;
    beat = 0;
    lastDistrict = themeIndex;
    musicActive = true;
  }
  const target = Number.isFinite(tension) ? Math.max(0, Math.min(1, tension)) : 0;
  const elapsed = Number.isFinite(dt) && dt > 0 ? Math.min(0.1, dt) : 1 / 60;
  chaseLevel += (target - chaseLevel) * (1 - Math.exp(-4 * elapsed));
  if (moving && now >= nextStep && volume === 1) {
    sfx.step(surface);
    nextStep = now + 0.195 - chaseLevel * 0.047;
  }

  if (now >= nextNote) {
    const note = theme.notes[beat % theme.notes.length];
    if (note !== null) {
      const pitch = 440 * 2 ** ((note - 69) / 12);
      tone(pitch, 0.235, 'sine', 0.047 - chaseLevel * 0.015, 0, 0, soundtrack, 0.015);
      tone(pitch * 2, 0.095, 'triangle', 0.013, 0, 0, soundtrack);
    }
    if (beat % 4 === 0 || (chaseLevel > 0.4 && beat % 2 === 0)) {
      tone(79 + themeIndex * 6, 0.16, 'sine', 0.027 + chaseLevel * 0.065, 53, 0, soundtrack);
      if (chaseLevel > 0.4) noise(0.053, chaseLevel * 0.059, 1060, 'bandpass', 0, soundtrack);
    }
    beat++;
    nextNote = now + 0.37 - chaseLevel * 0.165;
  }

  if (now >= nextAccent) {
    noise(0.65, 0.092, theme.bed, 'bandpass', 0, soundtrack, 0.2);
    if (themeIndex === 1) tone(693, 0.28, 'sine', 0.022, 0, 0.25, soundtrack, 0.023);
    nextAccent = now + 2.1 + random() * 1.9;
  }
}
