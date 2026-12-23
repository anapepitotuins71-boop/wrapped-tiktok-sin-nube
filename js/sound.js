// A small synthesised soundtrack, made on the spot with Web Audio: no audio
// files, nothing to download, nobody's songs. Each story picks a mood.
const BPM = 104;
const STEP = 60 / BPM / 4; // one sixteenth

const MOODS = {
  bright: { chords: [[60, 64, 67], [55, 59, 62], [57, 60, 64], [53, 57, 60]], kick: [0, 8], clap: [4, 12], hat: 2, lead: 0.5 },
  night:  { chords: [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]], kick: [0, 10], clap: [8], hat: 4, lead: 0.3 },
  hype:   { chords: [[53, 57, 60], [55, 59, 62], [52, 55, 59], [57, 60, 64]], kick: [0, 4, 8, 12], clap: [4, 12], hat: 1, lead: 0.7 },
  tender: { chords: [[53, 57, 60], [57, 60, 64], [50, 53, 57], [46, 50, 53]], kick: [0], clap: [], hat: 8, lead: 0.4 },
};

const hz = (note) => 440 * 2 ** ((note - 69) / 12);

let ctx, master, noise, timer;
let mood = MOODS.bright;
let step = 0;
let next = 0;
let origin = 0;
let muted = false;

function setup() {
  ctx = new AudioContext();
  const squash = ctx.createDynamicsCompressor();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.5;
  master.connect(squash).connect(ctx.destination);
  noise = ctx.createBuffer(1, ctx.sampleRate * 0.3, ctx.sampleRate);
  const samples = noise.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
}

function envelope(at, peak, attack, length) {
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.exponentialRampToValueAtTime(peak, at + attack);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
  gain.connect(master);
  return gain;
}

function tone(at, frequency, { type = 'sine', peak = 0.2, attack = 0.01, length = 0.3, bend, cutoff } = {}) {
  const osc = ctx.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(frequency, at);
  if (bend) osc.frequency.exponentialRampToValueAtTime(bend, at + length);
  let out = osc;
  if (cutoff) {
    const filter = ctx.createBiquadFilter();
    filter.frequency.value = cutoff;
    out = osc.connect(filter);
  }
  out.connect(envelope(at, peak, attack, length));
  osc.start(at);
  osc.stop(at + length + 0.05);
}

function hiss(at, frequency, peak, length) {
  const source = ctx.createBufferSource();
  source.buffer = noise;
  const filter = ctx.createBiquadFilter();
  filter.type = 'highpass';
  filter.frequency.value = frequency;
  source.connect(filter).connect(envelope(at, peak, 0.002, length));
  source.start(at);
  source.stop(at + length + 0.05);
}

function schedule() {
  while (next < ctx.currentTime + 0.12) {
    const s = step % 16;
    const chord = mood.chords[Math.floor(step / 16) % mood.chords.length];
    if (mood.kick.includes(s)) tone(next, 120, { peak: 0.55, length: 0.22, bend: 42 });
    if (mood.clap.includes(s)) hiss(next, 1400, 0.14, 0.14);
    if (s % mood.hat === 0) hiss(next, 7500, 0.05, 0.05);
    if (s === 0) {
      for (const n of chord) tone(next, hz(n), { type: 'sawtooth', peak: 0.045, attack: 0.25, length: STEP * 16, cutoff: 1100 });
    }
    if (s % 8 === 0 || s === 11) tone(next, hz(chord[0] - 24), { type: 'triangle', peak: 0.28, length: 0.34 });
    if (s % 2 === 0 && Math.random() < mood.lead) {
      tone(next, hz(chord[Math.floor(Math.random() * 3)] + 12), { type: 'triangle', peak: 0.07, length: 0.28 });
    }
    next += STEP;
    step++;
  }
}

export const sound = {
  /** Must be called from a click or a file choice, or browsers keep it silent. */
  start() {
    if (!window.AudioContext) return;
    if (!ctx) setup();
    ctx.resume();
    if (timer) return;
    step = 0;
    next = origin = ctx.currentTime + 0.05;
    timer = setInterval(schedule, 30);
  },
  stop() {
    clearInterval(timer);
    timer = null;
    ctx?.close();
    ctx = null;
  },
  pause(value) {
    if (ctx) value ? ctx.suspend() : ctx.resume();
  },
  mood(name) {
    mood = MOODS[name] ?? MOODS.bright;
  },
  /** A whoosh between stories, a rising drumroll and a crash for the reveal. */
  swoosh() {
    if (ctx) hiss(ctx.currentTime, 2600, 0.1, 0.25);
  },
  drumroll(seconds) {
    if (!ctx) return;
    const now = ctx.currentTime;
    for (let t = 0; t < seconds; t += 0.07) hiss(now + t, 900, 0.03 + 0.14 * (t / seconds), 0.07);
    hiss(now + seconds, 3000, 0.4, 0.9);
    for (const n of [60, 64, 67, 72]) tone(now + seconds, hz(n), { type: 'sawtooth', peak: 0.09, length: 1.4, cutoff: 3000 });
  },
  mute(value) {
    muted = value;
    if (master) master.gain.value = value ? 0 : 0.5;
  },
  /** 1 on the beat, falling to 0 before the next one. Runs even without audio. */
  pulse() {
    const now = ctx && timer ? ctx.currentTime - origin : performance.now() / 1000;
    const phase = (((now * BPM) / 60) % 1 + 1) % 1;
    return (1 - phase) ** 3;
  },
};
