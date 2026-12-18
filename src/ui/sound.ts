// Musik und Soundeffekte, komplett per Web Audio erzeugt (keine Dateien, keine Lizenzfragen). Feedback 66.
// Handy-Browser erlauben Ton erst nach einer Berührung: Der AudioContext entsteht beim ersten Antippen.

export interface SoundSettings {
  music: boolean;
  sound: boolean;
  musicVol: number; // 0..1
  soundVol: number; // 0..1
}

let ctx: AudioContext | null = null;
let musicBus: GainNode | null = null;
let sfxBus: GainNode | null = null;
let reverb: ConvolverNode | null = null;
let settings: SoundSettings = { music: true, sound: true, musicVol: 0.5, soundVol: 0.6 };
let musicTimer: ReturnType<typeof setTimeout> | undefined;
let bubbleTimer: ReturnType<typeof setTimeout> | undefined;
let musicOn = false;

const MUSIC_MAX = 0.22; // Musik bleibt leise im Hintergrund
const SFX_MAX = 0.5;

function makeImpulse(c: AudioContext, seconds: number, decay: number): AudioBuffer {
  const len = Math.floor(c.sampleRate * seconds);
  const buf = c.createBuffer(2, len, c.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
  }
  return buf;
}

function ensure(): AudioContext | null {
  if (ctx) return ctx;
  const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  reverb = ctx.createConvolver();
  reverb.buffer = makeImpulse(ctx, 3.5, 2.5);
  const wet = ctx.createGain();
  wet.gain.value = 0.45;
  reverb.connect(wet).connect(ctx.destination);

  musicBus = ctx.createGain();
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = 1800;
  musicBus.connect(lp);
  lp.connect(ctx.destination);
  lp.connect(reverb);

  sfxBus = ctx.createGain();
  sfxBus.connect(ctx.destination);
  sfxBus.connect(reverb);
  apply();
  return ctx;
}

function apply() {
  if (!ctx || !musicBus || !sfxBus) return;
  const t = ctx.currentTime;
  musicBus.gain.setTargetAtTime(settings.music ? settings.musicVol * MUSIC_MAX : 0, t, 0.4);
  sfxBus.gain.setTargetAtTime(settings.sound ? settings.soundVol * SFX_MAX : 0, t, 0.05);
  if (settings.music && !musicOn) startMusic();
  if (!settings.music && musicOn) stopMusic();
}

export function setSoundSettings(s: SoundSettings) {
  settings = { ...s };
  apply();
}

/** Beim ersten Antippen aufrufen (startet den Ton, wenn erlaubt) */
export function unlockAudio() {
  const c = ensure();
  if (c && c.state === 'suspended') c.resume().catch(() => {});
  apply();
}

/** Im Hintergrund pausieren, damit das Handy nicht weiterspielt */
export function pauseAudio(hidden: boolean) {
  if (!ctx) return;
  if (hidden) ctx.suspend().catch(() => {});
  else ctx.resume().catch(() => {});
}

// ---------- Musik: langsame, weiche Akkordflächen + gelegentliche Bläschen ----------

const NOTE = (midi: number) => 440 * Math.pow(2, (midi - 69) / 12);
// Ruhige Akkorde (D-Dur-Umfeld mit Sexten und Nonen): „unter dem Mikroskop“
const CHORDS = [
  [50, 57, 62, 66, 69], // D
  [47, 54, 59, 62, 66], // Hm
  [43, 50, 55, 59, 64], // G add9
  [45, 52, 57, 61, 64], // A
  [52, 59, 62, 66, 71], // Em7
];
let chordIdx = 0;

function pad(freq: number, start: number, dur: number, vol: number) {
  if (!ctx || !musicBus) return;
  for (const det of [-6, 6]) {
    const o = ctx.createOscillator();
    o.type = 'triangle';
    o.frequency.value = freq;
    o.detune.value = det;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, start);
    g.gain.linearRampToValueAtTime(vol, start + dur * 0.4);
    g.gain.linearRampToValueAtTime(0, start + dur);
    o.connect(g).connect(musicBus);
    o.start(start);
    o.stop(start + dur + 0.1);
  }
}

function nextChord() {
  if (!ctx || !musicOn) return;
  const t = ctx.currentTime + 0.05;
  const dur = 11;
  const ch = CHORDS[chordIdx % CHORDS.length];
  chordIdx += Math.random() < 0.7 ? 1 : 2;
  ch.forEach((m, i) => pad(NOTE(m), t + i * 0.25, dur, i === 0 ? 0.16 : 0.1));
  musicTimer = setTimeout(nextChord, (dur - 3) * 1000);
}

function bubbleLoop() {
  if (!ctx || !musicOn) return;
  const t = ctx.currentTime;
  const f = 500 + Math.random() * 700;
  blip(musicBus!, t, f, f * 1.8, 0.18, 0.05);
  bubbleTimer = setTimeout(bubbleLoop, 2500 + Math.random() * 5000);
}

function startMusic() {
  if (!ctx) return;
  musicOn = true;
  nextChord();
  bubbleTimer = setTimeout(bubbleLoop, 3000);
}

function stopMusic() {
  musicOn = false;
  clearTimeout(musicTimer);
  clearTimeout(bubbleTimer);
}

// ---------- Effekte ----------

function blip(bus: AudioNode, t: number, f0: number, f1: number, dur: number, vol: number, type: OscillatorType = 'sine') {
  if (!ctx) return;
  const o = ctx.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(f0, t);
  o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vol, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(bus);
  o.start(t);
  o.stop(t + dur + 0.05);
}

function bell(t: number, f: number, vol: number, dur = 1.2) {
  if (!ctx || !sfxBus) return;
  for (const [mult, v] of [[1, 1], [2.76, 0.4], [5.4, 0.15]] as const) {
    const o = ctx.createOscillator();
    o.frequency.value = f * mult;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol * v, t + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur / mult);
    o.connect(g).connect(sfxBus);
    o.start(t);
    o.stop(t + dur + 0.05);
  }
}

export type Sfx = 'buy' | 'milestone' | 'spec' | 'win' | 'loss' | 'prestige' | 'tap';
let lastBuy = 0;

export function sfx(kind: Sfx) {
  if (!settings.sound || !ctx || !sfxBus || ctx.state !== 'running') return;
  const t = ctx.currentTime;
  switch (kind) {
    case 'buy': {
      // Bei „Max“-Käufen und schnellen Folgen nur ein „Blubb“
      if (t - lastBuy < 0.09) return;
      lastBuy = t;
      blip(sfxBus, t, 220 + Math.random() * 40, 520, 0.12, 0.5);
      blip(sfxBus, t + 0.04, 400, 760, 0.08, 0.2);
      break;
    }
    case 'tap':
      blip(sfxBus, t, 300 + Math.random() * 80, 600, 0.07, 0.18);
      break;
    case 'milestone':
      bell(t, NOTE(81), 0.35);
      bell(t + 0.12, NOTE(88), 0.25);
      break;
    case 'spec':
      [69, 73, 76, 81, 85].forEach((m, i) => bell(t + i * 0.09, NOTE(m), 0.25, 1.6));
      blip(sfxBus, t, 80, 160, 0.8, 0.3, 'triangle');
      break;
    case 'win':
      [72, 76, 79].forEach((m, i) => blip(sfxBus!, t + i * 0.07, NOTE(m), NOTE(m) * 1.01, 0.25, 0.18, 'triangle'));
      break;
    case 'loss':
      blip(sfxBus, t, 220, 110, 0.5, 0.3, 'triangle');
      blip(sfxBus, t + 0.15, 185, 92, 0.5, 0.2, 'triangle');
      break;
    case 'prestige':
      [50, 57, 62, 66, 69, 74].forEach((m, i) => bell(t + i * 0.12, NOTE(m + 12), 0.25, 2.5));
      blip(sfxBus, t, 60, 240, 2, 0.35, 'sine');
      break;
  }
}
