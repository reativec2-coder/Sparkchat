let ctx: AudioContext | null = null;
let out: GainNode;
let muted = false;

function audio() {
  if (muted || typeof window === "undefined") return null;
  if (!ctx) {
    ctx = new AudioContext();
    const comp = ctx.createDynamicsCompressor();
    out = ctx.createGain();
    out.gain.value = 0.7;
    out.connect(comp).connect(ctx.destination);
  }
  if (ctx.state !== "running") void ctx.resume();
  return ctx;
}

function envelope(c: AudioContext, at: number, dur: number, vol: number) {
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, at);
  g.gain.exponentialRampToValueAtTime(vol, at + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  g.connect(out);
  return g;
}

function tone(from: number, to: number, dur: number, vol = 0.4, delay = 0, type: OscillatorType = "sine") {
  const c = audio();
  if (!c) return;
  const at = c.currentTime + delay;
  const o = c.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(from, at);
  o.frequency.exponentialRampToValueAtTime(to, at + dur);
  o.connect(envelope(c, at, dur, vol));
  o.start(at);
  o.stop(at + dur);
}

function noise(from: number, to: number, dur: number, vol = 0.4, delay = 0) {
  const c = audio();
  if (!c) return;
  const at = c.currentTime + delay;
  const buffer = c.createBuffer(1, Math.ceil(c.sampleRate * dur), c.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const src = c.createBufferSource();
  src.buffer = buffer;
  const filter = c.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.setValueAtTime(from, at);
  filter.frequency.exponentialRampToValueAtTime(to, at + dur);
  src.connect(filter).connect(envelope(c, at, dur, vol));
  src.start(at);
}

export const setMuted = (value: boolean) => {
  muted = value;
  if (value) void ctx?.suspend();
};
export const playPop = () => tone(320, 940, 0.09, 0.35);
export const playSlam = () => {
  tone(160, 36, 0.45, 0.9);
  noise(3500, 900, 0.07, 0.6);
};
export const playShimmer = () =>
  [1319, 1661, 1976, 2637, 3322].forEach((f, i) => {
    tone(f, f * 1.01, 0.5, 0.12, i * 0.06, "triangle");
    tone(f * 2, f * 2, 0.25, 0.04, i * 0.06 + 0.02);
  });
export const playUnwrap = () => {
  for (let i = 0; i < 7; i++) noise(900 + i * 500, 1800 + i * 700, 0.05, 0.35, i * 0.035);
  [523, 659, 784, 1047].forEach((f, i) => tone(f, f, 0.8, 0.16, 0.3 + i * 0.05, "triangle"));
};
export const playSlap = () => {
  noise(1800, 400, 0.11, 0.8);
  tone(220, 70, 0.12, 0.5);
};
export const playPurr = () => {
  for (let i = 0; i < 12; i++) tone(95, 70, 0.07, 0.22, i * 0.055, "sawtooth");
  tone(660, 880, 0.18, 0.08, 0.1);
};
export const playDrumroll = () => {
  for (let t = 0, gap = 0.11; t < 1.15; t += gap, gap = Math.max(0.035, gap * 0.9)) noise(260, 180, 0.07, 0.25 + t * 0.35, t);
};
export const playZap = () => {
  tone(1400, 180, 0.14, 0.25, 0, "square");
  noise(4000, 1200, 0.08, 0.3);
};
export const playCombo = () => {
  [392, 523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, f * 1.5, 0.22, 0.2, i * 0.07, "square"));
  tone(120, 40, 0.6, 0.8, 0.45);
};
export const playFizzPoof = () => {
  noise(6000, 500, 0.7, 0.45);
  tone(240, 45, 0.35, 0.6, 0.1);
};
