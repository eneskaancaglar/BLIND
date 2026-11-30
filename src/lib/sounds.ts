/**
 * BLIND sound design — fully synthesized with WebAudio (no asset files).
 * Everything routes through a master bus with a generated "stone room" reverb
 * so short sounds bleed into the dark instead of ending abruptly.
 */

export type SoundName =
  | "click"
  | "deal"
  | "card"
  | "open"
  | "win"
  | "lose"
  | "transition"
  | "heartbeat"
  | "doom"
  | "revive"
  | "flip";

const STORAGE_KEY = "blind_sound_enabled";

let audioContext: AudioContext | null = null;
let master: GainNode | null = null;
let reverbSend: GainNode | null = null;

function buildImpulse(ctx: AudioContext, seconds = 2.6, decay = 3.2): AudioBuffer {
  const length = Math.floor(ctx.sampleRate * seconds);
  const impulse = ctx.createBuffer(2, length, ctx.sampleRate);
  for (let channel = 0; channel < 2; channel += 1) {
    const data = impulse.getChannelData(channel);
    for (let i = 0; i < length; i += 1) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, decay);
    }
  }
  return impulse;
}

function getContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!audioContext) {
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return null;
    audioContext = new Ctx();

    master = audioContext.createGain();
    master.gain.value = 0.9;
    master.connect(audioContext.destination);

    const convolver = audioContext.createConvolver();
    convolver.buffer = buildImpulse(audioContext);
    reverbSend = audioContext.createGain();
    reverbSend.gain.value = 0.35;
    reverbSend.connect(convolver);
    convolver.connect(master);
  }
  if (audioContext.state === "suspended") {
    void audioContext.resume();
  }
  return audioContext;
}

/** Connects a node to the dry bus and (optionally) the reverb send. */
function out(node: AudioNode, wet = 0.5) {
  if (!master || !reverbSend || !audioContext) return;
  node.connect(master);
  if (wet > 0) {
    const send = audioContext.createGain();
    send.gain.value = wet;
    node.connect(send);
    send.connect(reverbSend);
  }
}

function tone(
  frequency: number,
  {
    type = "sine",
    volume = 0.06,
    attack = 0.01,
    decay = 0.2,
    at = 0,
    glideTo,
    wet = 0.4,
    detune = 0,
  }: {
    type?: OscillatorType;
    volume?: number;
    attack?: number;
    decay?: number;
    at?: number;
    glideTo?: number;
    wet?: number;
    detune?: number;
  } = {}
) {
  const ctx = getContext();
  if (!ctx) return;
  const t0 = ctx.currentTime + at;

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(frequency, t0);
  osc.detune.value = detune;
  if (glideTo) osc.frequency.exponentialRampToValueAtTime(glideTo, t0 + attack + decay);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.linearRampToValueAtTime(volume, t0 + attack);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + attack + decay);
  osc.connect(gain);
  out(gain, wet);
  osc.start(t0);
  osc.stop(t0 + attack + decay + 0.05);
}

function noise({
  volume = 0.03,
  duration = 0.08,
  at = 0,
  filter = "bandpass",
  freq = 1800,
  freqTo,
  q = 0.8,
  wet = 0.3,
}: {
  volume?: number;
  duration?: number;
  at?: number;
  filter?: BiquadFilterType;
  freq?: number;
  freqTo?: number;
  q?: number;
  wet?: number;
} = {}) {
  const ctx = getContext();
  if (!ctx) return;
  const t0 = ctx.currentTime + at;
  const size = Math.max(1, Math.floor(ctx.sampleRate * duration));
  const buffer = ctx.createBuffer(1, size, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < size; i += 1) data[i] = Math.random() * 2 - 1;

  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const biquad = ctx.createBiquadFilter();
  biquad.type = filter;
  biquad.frequency.setValueAtTime(freq, t0);
  if (freqTo) biquad.frequency.exponentialRampToValueAtTime(freqTo, t0 + duration);
  biquad.Q.value = q;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.linearRampToValueAtTime(volume, t0 + Math.min(0.02, duration / 4));
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
  source.connect(biquad);
  biquad.connect(gain);
  out(gain, wet);
  source.start(t0);
}

function heartbeat(at = 0) {
  // lub-dub: two low thumps
  tone(58, { type: "sine", volume: 0.22, attack: 0.008, decay: 0.16, at, glideTo: 38, wet: 0.15 });
  tone(52, { type: "sine", volume: 0.16, attack: 0.008, decay: 0.2, at: at + 0.2, glideTo: 34, wet: 0.15 });
}

export function isSoundEnabled(): boolean {
  if (typeof window === "undefined") return true;
  try {
    return localStorage.getItem(STORAGE_KEY) !== "false";
  } catch {
    return true;
  }
}

export function setSoundEnabled(enabled: boolean): void {
  try {
    localStorage.setItem(STORAGE_KEY, enabled ? "true" : "false");
  } catch {
    // storage unavailable — keep in-memory state only
  }
  if (!enabled) stopAmbience();
}

export function playSound(name: SoundName): void {
  if (!isSoundEnabled()) return;
  if (!getContext()) return;

  switch (name) {
    case "click":
      // dull wooden tick
      tone(180, { type: "triangle", volume: 0.07, attack: 0.002, decay: 0.07, glideTo: 90, wet: 0.25 });
      noise({ volume: 0.02, duration: 0.03, freq: 2400, q: 2, wet: 0.2 });
      break;
    case "deal":
    case "card":
      // paper hiss sliding across felt
      noise({ volume: 0.05, duration: 0.14, filter: "bandpass", freq: 3200, freqTo: 900, q: 0.7, wet: 0.25 });
      tone(120, { type: "sine", volume: 0.03, attack: 0.004, decay: 0.06, at: 0.1, wet: 0.1 });
      break;
    case "flip":
      noise({ volume: 0.04, duration: 0.09, filter: "highpass", freq: 2200, wet: 0.35 });
      break;
    case "open":
      // impact + low boom + dissonant bell
      noise({ volume: 0.18, duration: 0.5, filter: "lowpass", freq: 900, freqTo: 80, q: 0.5, wet: 0.6 });
      tone(55, { type: "sine", volume: 0.3, attack: 0.005, decay: 1.4, glideTo: 30, wet: 0.5 });
      tone(311, { type: "sine", volume: 0.05, attack: 0.002, decay: 2.2, at: 0.05, wet: 0.9 });
      tone(440, { type: "sine", volume: 0.04, attack: 0.002, decay: 2.0, at: 0.05, wet: 0.9, detune: 18 });
      tone(622, { type: "triangle", volume: 0.02, attack: 0.002, decay: 1.6, at: 0.05, wet: 0.9 });
      break;
    case "win":
      // slow rising minor-to-major choir pad
      [220, 261.6, 329.6].forEach((f, i) =>
        tone(f, { type: "sawtooth", volume: 0.025, attack: 0.5, decay: 2.2, at: i * 0.15, wet: 0.9, detune: i * 6 })
      );
      [277.2, 329.6, 440].forEach((f, i) =>
        tone(f, { type: "triangle", volume: 0.04, attack: 0.4, decay: 2.6, at: 1 + i * 0.12, wet: 0.9 })
      );
      break;
    case "lose":
      tone(196, { type: "sawtooth", volume: 0.04, attack: 0.05, decay: 1.2, glideTo: 92, wet: 0.7 });
      tone(207.6, { type: "sawtooth", volume: 0.03, attack: 0.05, decay: 1.2, glideTo: 98, wet: 0.7 });
      heartbeat(0.9);
      break;
    case "transition":
      // distant bell toll
      tone(146.8, { type: "sine", volume: 0.09, attack: 0.003, decay: 2.6, wet: 0.9 });
      tone(293.7, { type: "sine", volume: 0.035, attack: 0.003, decay: 1.8, wet: 0.9, detune: 7 });
      tone(415.3, { type: "sine", volume: 0.02, attack: 0.003, decay: 1.4, wet: 0.9 });
      break;
    case "heartbeat":
      heartbeat(0);
      heartbeat(0.85);
      break;
    case "doom":
      // falling shriek into a sub drop — BLIND / elimination
      noise({ volume: 0.08, duration: 1.2, filter: "bandpass", freq: 5000, freqTo: 300, q: 6, wet: 0.8 });
      tone(880, { type: "sawtooth", volume: 0.025, attack: 0.05, decay: 1.1, glideTo: 110, wet: 0.8 });
      tone(932, { type: "sawtooth", volume: 0.02, attack: 0.05, decay: 1.1, glideTo: 104, wet: 0.8 });
      tone(41, { type: "sine", volume: 0.35, attack: 0.02, decay: 2.2, at: 0.9, glideTo: 25, wet: 0.4 });
      break;
    case "revive":
      tone(392, { type: "sine", volume: 0.05, attack: 0.3, decay: 1.6, wet: 0.9 });
      tone(587.3, { type: "sine", volume: 0.04, attack: 0.35, decay: 1.8, at: 0.2, wet: 0.9 });
      tone(784, { type: "triangle", volume: 0.025, attack: 0.4, decay: 2, at: 0.4, wet: 0.9 });
      break;
    default:
      break;
  }
}

/* ---------- Ambience: a low, slowly beating drone with wind ---------- */

let ambience: { stop: () => void } | null = null;

export function startAmbience(): void {
  if (ambience || !isSoundEnabled()) return;
  const ctx = getContext();
  if (!ctx || !master) return;

  const bus = ctx.createGain();
  bus.gain.setValueAtTime(0.0001, ctx.currentTime);
  bus.gain.linearRampToValueAtTime(0.05, ctx.currentTime + 4);
  bus.connect(master);

  const oscs: OscillatorNode[] = [];
  [55, 55.7, 82.4].forEach((f, i) => {
    const osc = ctx.createOscillator();
    osc.type = i === 2 ? "triangle" : "sawtooth";
    osc.frequency.value = f;
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 240;
    const g = ctx.createGain();
    g.gain.value = i === 2 ? 0.25 : 0.4;
    osc.connect(lp);
    lp.connect(g);
    g.connect(bus);
    osc.start();
    oscs.push(osc);
  });

  // wind: looping filtered noise with a slow LFO on the cutoff
  const size = ctx.sampleRate * 4;
  const buffer = ctx.createBuffer(1, size, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < size; i += 1) data[i] = Math.random() * 2 - 1;
  const wind = ctx.createBufferSource();
  wind.buffer = buffer;
  wind.loop = true;
  const windFilter = ctx.createBiquadFilter();
  windFilter.type = "bandpass";
  windFilter.frequency.value = 500;
  windFilter.Q.value = 1.4;
  const windGain = ctx.createGain();
  windGain.gain.value = 0.35;
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.07;
  const lfoDepth = ctx.createGain();
  lfoDepth.gain.value = 320;
  lfo.connect(lfoDepth);
  lfoDepth.connect(windFilter.frequency);
  wind.connect(windFilter);
  windFilter.connect(windGain);
  windGain.connect(bus);
  wind.start();
  lfo.start();

  ambience = {
    stop: () => {
      const now = ctx.currentTime;
      bus.gain.cancelScheduledValues(now);
      bus.gain.setValueAtTime(bus.gain.value, now);
      bus.gain.linearRampToValueAtTime(0.0001, now + 1.2);
      window.setTimeout(() => {
        oscs.forEach((o) => o.stop());
        wind.stop();
        lfo.stop();
        bus.disconnect();
      }, 1300);
    },
  };
}

export function stopAmbience(): void {
  ambience?.stop();
  ambience = null;
}

export function resumeAudio(): void {
  getContext();
}
