// Original sound design, synthesized live with Web Audio: no sampled game audio.
// Off until the visitor opts in (browsers block audio before a gesture anyway).

let ctx: AudioContext | null = null;
let master: GainNode;
let on = false;

const KEY = "vice-sound";
export const soundOn = () => on;

function noiseBuffer(c: AudioContext, seconds: number) {
  const buf = c.createBuffer(1, c.sampleRate * seconds, c.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return buf;
}

// Ambient bed: a slow synth pad over a filtered "ocean" wash
function startAmbient(c: AudioContext) {
  const sea = c.createBufferSource();
  sea.buffer = noiseBuffer(c, 4);
  sea.loop = true;
  const seaFilter = c.createBiquadFilter();
  seaFilter.type = "lowpass";
  seaFilter.frequency.value = 500;
  const seaGain = c.createGain();
  seaGain.gain.value = 0.03;
  const swell = c.createOscillator(); // waves rolling in every ~8 s
  swell.frequency.value = 0.12;
  const swellDepth = c.createGain();
  swellDepth.gain.value = 0.02;
  swell.connect(swellDepth).connect(seaGain.gain);
  sea.connect(seaFilter).connect(seaGain).connect(master);
  sea.start();
  swell.start();

  const padFilter = c.createBiquadFilter();
  padFilter.type = "lowpass";
  padFilter.frequency.value = 900;
  padFilter.Q.value = 4;
  const padGain = c.createGain();
  padGain.gain.value = 0.009;
  padFilter.connect(padGain).connect(master);
  // Five notes, each doubled and detuned for width; the station sets the chord
  for (let n = 0; n < 5; n++) {
    for (const det of [-7, 7]) {
      const o = c.createOscillator();
      o.type = "sawtooth";
      o.detune.value = det;
      o.connect(padFilter);
      o.start();
      pad.push(o);
    }
  }
  const lfo = c.createOscillator(); // the filter breathes
  const lfoDepth = c.createGain();
  lfoDepth.gain.value = 500;
  lfo.connect(lfoDepth).connect(padFilter.frequency);
  lfo.start();
  padLfo = lfo;
  padCut = padFilter;
  tune(c);
}

// Radio: three original stations, each a chord, filter colour and breathing rate
export const STATIONS = [
  {
    name: "Sunset FM 101.2",
    chord: [110, 130.81, 164.81, 196, 246.94],
    cut: 900,
    rate: 0.07,
  },
  {
    name: "Neon Drive 98.4",
    chord: [87.31, 130.81, 174.61, 220, 261.63],
    cut: 1500,
    rate: 0.5,
  },
  {
    name: "Desert Night 89.7",
    chord: [73.42, 110, 146.83, 174.61, 220],
    cut: 600,
    rate: 0.03,
  },
];
let station = 0;
const pad: OscillatorNode[] = [];
let padLfo: OscillatorNode | undefined;
let padCut: BiquadFilterNode | undefined;

function tune(c: AudioContext) {
  const st = STATIONS[station];
  const t = c.currentTime;
  pad.forEach((o, i) => o.frequency.setTargetAtTime(st.chord[i >> 1], t, 0.4));
  padCut?.frequency.setTargetAtTime(st.cut, t, 0.4);
  padLfo?.frequency.setTargetAtTime(st.rate, t, 0.4);
}

// Next station; returns its name
export function nextStation() {
  station = (station + 1) % STATIONS.length;
  if (ctx) {
    sweep(0.35, 6000, 800, 0.08); // a burst of tuning static
    tune(ctx);
  }
  return STATIONS[station].name;
}

export async function setSound(next: boolean) {
  on = next;
  localStorage.setItem(KEY, next ? "on" : "off");
  if (next && !ctx) {
    ctx = new AudioContext();
    master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);
    startAmbient(ctx);
  }
  if (!ctx) return;
  if (next) await ctx.resume();
  master.gain.setTargetAtTime(next ? 0.9 : 0, ctx.currentTime, 0.25);
}

function tone(
  freq: number,
  start: number,
  dur: number,
  type: OscillatorType = "triangle",
  vol = 0.15,
  glideTo?: number,
) {
  if (!on || !ctx) return;
  const t = ctx.currentTime + start;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (glideTo) o.frequency.exponentialRampToValueAtTime(glideTo, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(master);
  o.start(t);
  o.stop(t + dur + 0.05);
}

function sweep(dur: number, from: number, to: number, vol: number) {
  if (!on || !ctx) return;
  const t = ctx.currentTime;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer(ctx, dur);
  const f = ctx.createBiquadFilter();
  f.type = "bandpass";
  f.Q.value = 1.5;
  f.frequency.setValueAtTime(from, t);
  f.frequency.exponentialRampToValueAtTime(to, t + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + dur * 0.6);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f).connect(g).connect(master);
  src.start(t);
}

export const sfx = {
  hover: () => tone(1320, 0, 0.05, "sine", 0.03),
  click: () => {
    tone(523, 0, 0.08, "square", 0.04);
    tone(784, 0.06, 0.12, "square", 0.04);
  },
  whoosh: () => sweep(0.9, 300, 4000, 0.22),
  boom: () => {
    tone(90, 0, 1.2, "sine", 0.45, 32);
    sweep(0.6, 2000, 200, 0.1);
  },
  // Falling minor phrase for getting busted
  busted: () =>
    [392, 349.23, 311.13, 233.08].forEach((f, i) =>
      tone(f, i * 0.16, i === 3 ? 1.2 : 0.3, "square", 0.06),
    ),
  // Short two-tone chime for a cheat code
  cheat: () => {
    tone(880, 0, 0.1, "square", 0.05);
    tone(1760, 0.08, 0.25, "square", 0.05);
  },
  // Rising four-note fanfare for a completed mission
  passed: () =>
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) =>
      tone(f, i * 0.11, i === 3 ? 0.9 : 0.25, "triangle", 0.1),
    ),
};
