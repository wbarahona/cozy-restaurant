// All sound is synthesized live with WebAudio: a retro chiptune loop and
// little effects (click, success, error, coins). No audio files needed.
// Browsers only allow audio after a user gesture, so unlockAudio() runs on taps.

let ctx: AudioContext | null = null;
let musicGain: GainNode | null = null;
let sfxGain: GainNode | null = null;

const SETTINGS_KEY = 'cozy-restaurant/sound';
export const sound = { music: true, sfx: true };
try {
  Object.assign(sound, JSON.parse(localStorage.getItem(SETTINGS_KEY) ?? '{}'));
} catch {
  // defaults
}
const saveSettings = () => {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(sound));
  } catch {
    // not saved, still works
  }
};

export function unlockAudio() {
  if (!ctx) {
    // iPhones mute web audio when the ringer switch is on silent, unless the
    // page says its sound is media playback (Safari 16.4+).
    const session = (navigator as Navigator & { audioSession?: { type: string } }).audioSession;
    if (session) session.type = 'playback';
    ctx = new AudioContext();
    // If the tab was in the background, pick the music back up cleanly.
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && ctx?.state === 'suspended') void ctx.resume();
    });
    musicGain = ctx.createGain();
    musicGain.gain.value = 0.5;
    musicGain.connect(ctx.destination);
    sfxGain = ctx.createGain();
    sfxGain.gain.value = 0.8;
    sfxGain.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') void ctx.resume();
  if (sound.music) startMusic();
}

const running = () => !!ctx && ctx.state === 'running';

/** One synth note: oscillator through a quick envelope. */
function note(out: AudioNode, freq: number, start: number, dur: number, type: OscillatorType, vol: number) {
  const osc = ctx!.createOscillator();
  const g = ctx!.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  g.gain.setValueAtTime(0.0001, start);
  g.gain.exponentialRampToValueAtTime(vol, start + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  osc.connect(g).connect(out);
  osc.start(start);
  osc.stop(start + dur + 0.02);
  return osc;
}

let noiseBuffer: AudioBuffer | null = null;
/** A burst of noise (snare / hi-hat). */
function noise(out: AudioNode, start: number, dur: number, vol: number, highpass: number) {
  if (!noiseBuffer) {
    noiseBuffer = ctx!.createBuffer(1, ctx!.sampleRate * 0.5, ctx!.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  const src = ctx!.createBufferSource();
  src.buffer = noiseBuffer;
  const f = ctx!.createBiquadFilter();
  f.type = 'highpass';
  f.frequency.value = highpass;
  const g = ctx!.createGain();
  g.gain.setValueAtTime(vol, start);
  g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  src.connect(f).connect(g).connect(out);
  src.start(start);
  src.stop(start + dur);
}

const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

// ---------- Sound effects ----------

export type Sfx = 'click' | 'ok' | 'error' | 'coin' | 'flip';

export function sfx(kind: Sfx) {
  if (!sound.sfx || !running() || !sfxGain) return;
  const t = ctx!.currentTime;
  switch (kind) {
    case 'click':
      note(sfxGain, 1400, t, 0.03, 'square', 0.05);
      break;
    case 'flip':
      note(sfxGain, 520, t, 0.05, 'triangle', 0.12).frequency.exponentialRampToValueAtTime(900, t + 0.05);
      break;
    case 'ok':
      note(sfxGain, hz(76), t, 0.08, 'square', 0.06);
      note(sfxGain, hz(83), t + 0.07, 0.12, 'square', 0.06);
      break;
    case 'coin':
      note(sfxGain, hz(83), t, 0.06, 'square', 0.06);
      note(sfxGain, hz(88), t + 0.06, 0.18, 'square', 0.06);
      break;
    case 'error': {
      const o = note(sfxGain, 220, t, 0.22, 'square', 0.06);
      o.frequency.exponentialRampToValueAtTime(110, t + 0.22);
      break;
    }
  }
}

/** The fire alarm's double beep. */
export function beep(freq = 1760, duration = 0.08, volume = 0.04) {
  if (!running() || !sfxGain) return;
  note(sfxGain, freq, ctx!.currentTime, duration, 'square', volume);
}

// ---------- Music: a sunny chiptune loop ----------
// 4 bars of 16 steps, chords C – Am – F – G, with a syncopated (punta-ish) bass.

const BPM = 112;
const STEP = 60 / BPM / 4; // a 16th note
const _ = 0;

// Lead melody (MIDI notes, 0 = rest), played twice with a variation.
const LEAD_A = [
  72, _, 76, _, 79, _, 76, 77, 79, _, _, 76, 74, _, 72, _,
  69, _, 72, _, 76, _, 74, 72, 74, _, _, 72, 69, _, _, _,
  65, _, 69, _, 72, _, 74, 72, 77, _, 76, 74, 72, _, 69, _,
  67, _, 71, _, 74, _, 76, 74, 79, _, 77, _, 74, _, 71, _,
];
const LEAD_B = [
  79, _, 76, _, 79, 81, 79, 76, 72, _, 74, 76, 74, _, 72, _,
  76, _, 72, _, 69, _, 72, 74, 76, _, 72, _, 69, _, 72, _,
  77, _, 76, _, 74, _, 72, 74, 72, _, 69, _, 65, _, 69, _,
  67, _, 69, 71, 72, _, 74, _, 76, _, 74, _, 72, _, _, _,
];
// Bass roots per bar, hit on the syncopated steps.
const BASS_ROOTS = [48, 45, 41, 43];
const BASS_STEPS = [0, 3, 6, 8, 11, 14];
// Arpeggio chord tones per bar (triangle, quiet).
const CHORDS = [
  [60, 64, 67],
  [57, 60, 64],
  [53, 57, 60],
  [55, 59, 62],
];

let musicTimer: number | null = null;
let nextStepTime = 0;
let step = 0;

function scheduleStep(i: number, t: number) {
  const out = musicGain!;
  const bar = Math.floor((i % 64) / 16);
  const s = i % 16;
  const lead = (Math.floor(i / 64) % 2 === 0 ? LEAD_A : LEAD_B)[i % 64];
  if (lead) note(out, hz(lead), t, STEP * 1.6, 'square', 0.035);
  if (BASS_STEPS.includes(s)) note(out, hz(BASS_ROOTS[bar] + (s === 6 || s === 14 ? 7 : 0)), t, STEP * 1.8, 'triangle', 0.12);
  if (s % 2 === 1) note(out, hz(CHORDS[bar][(s >> 1) % 3] + 12), t, STEP * 0.9, 'triangle', 0.025);
  // Drums: kick, rim/snare, hats.
  if (s === 0 || s === 8) note(out, 120, t, 0.12, 'sine', 0.2).frequency.exponentialRampToValueAtTime(45, t + 0.12);
  if (s === 4 || s === 12) noise(out, t, 0.08, 0.06, 1500);
  if (s % 2 === 0) noise(out, t, 0.025, 0.02, 7000);
}

export function startMusic() {
  if (!ctx || musicTimer !== null) return;
  nextStepTime = ctx.currentTime + 0.1;
  musicTimer = window.setInterval(() => {
    // Schedule a little ahead so timing stays tight.
    if (!ctx) return;
    // After a pause (background tab, suspended audio) skip ahead instead of
    // playing every missed note at once.
    if (nextStepTime < ctx.currentTime - 0.1) nextStepTime = ctx.currentTime + 0.05;
    while (nextStepTime < ctx.currentTime + 0.2) {
      scheduleStep(step++, nextStepTime);
      nextStepTime += STEP;
    }
  }, 40);
}

/** Is music actually playing right now (allowed by the browser and switched on)? */
export const musicPlaying = () => musicTimer !== null && running();

export function stopMusic() {
  if (musicTimer !== null) window.clearInterval(musicTimer);
  musicTimer = null;
}

export function setMusic(on: boolean) {
  sound.music = on;
  saveSettings();
  if (on) {
    unlockAudio();
    startMusic();
  } else stopMusic();
}

export function setSfx(on: boolean) {
  sound.sfx = on;
  saveSettings();
}
