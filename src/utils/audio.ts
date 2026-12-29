export function playWinningFanfare(enabled: boolean) {
  if (!enabled) return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }

    const now = ctx.currentTime;

    const master = ctx.createGain();
    master.gain.setValueAtTime(0.28, now);
    master.connect(ctx.destination);

    const playBrass = (freq: number, startOffset: number, duration: number, volume = 0.26) => {
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc1.type = 'sawtooth';
      osc1.frequency.setValueAtTime(freq, now + startOffset);
      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(freq * 1.002, now + startOffset);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(900, now + startOffset);
      filter.frequency.exponentialRampToValueAtTime(2800, now + startOffset + 0.06);
      filter.frequency.exponentialRampToValueAtTime(1400, now + startOffset + duration);

      gain.gain.setValueAtTime(0.001, now + startOffset);
      gain.gain.linearRampToValueAtTime(volume, now + startOffset + 0.03);
      gain.gain.exponentialRampToValueAtTime(volume * 0.72, now + startOffset + duration * 0.45);
      gain.gain.exponentialRampToValueAtTime(0.001, now + startOffset + duration);

      osc1.connect(filter);
      osc2.connect(filter);
      filter.connect(gain);
      gain.connect(master);

      osc1.start(now + startOffset);
      osc2.start(now + startOffset);
      osc1.stop(now + startOffset + duration + 0.04);
      osc2.stop(now + startOffset + duration + 0.04);
    };

    const playChime = (freq: number, startOffset: number, duration: number, volume = 0.16) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + startOffset);
      gain.gain.setValueAtTime(0.001, now + startOffset);
      gain.gain.exponentialRampToValueAtTime(volume, now + startOffset + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, now + startOffset + duration);
      osc.connect(gain);
      gain.connect(master);
      osc.start(now + startOffset);
      osc.stop(now + startOffset + duration + 0.05);
    };

    // Joyful classic triumph fanfare: TA-DA-DA-DAAAA!!
    playBrass(523.25, 0.0, 0.14, 0.22); // C5
    playBrass(659.25, 0.13, 0.14, 0.24); // E5
    playBrass(783.99, 0.26, 0.16, 0.26); // G5
    playBrass(783.99, 0.44, 0.13, 0.22); // G5 pickup

    playBrass(1046.5, 0.6, 1.35, 0.30); // C6 lead
    playBrass(783.99, 0.6, 1.35, 0.20); // G5 harmony
    playBrass(659.25, 0.6, 1.35, 0.20); // E5 harmony
    playBrass(261.63, 0.6, 1.35, 0.22); // C4 warm bass
    playBrass(130.81, 0.6, 1.25, 0.16); // C3 subtle depth

    // Sparkling celebratory bell flourish while tile hovers in the air
    playChime(1046.5, 0.85, 0.65, 0.13);
    playChime(1318.5, 1.0, 0.65, 0.13);
    playChime(1567.98, 1.15, 0.75, 0.14);
    playChime(2093.0, 1.32, 0.95, 0.15);

    // Final cheerful punctuation sparkle on slam!
    playBrass(1046.5, 2.48, 0.55, 0.24);
    playChime(1567.98, 2.48, 0.7, 0.16);
    playChime(2093.0, 2.52, 0.85, 0.18);

    window.setTimeout(() => {
      void ctx.close();
    }, 3800);
  } catch {
    // Ignore audio restrictions silently
  }
}

export function playCoinChime(enabled: boolean, pitchMultiplier = 1) {
  if (!enabled) return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }
    const now = ctx.currentTime;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
    gain.connect(ctx.destination);

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(987.77 * pitchMultiplier, now);
    osc.frequency.setValueAtTime(1318.5 * pitchMultiplier, now + 0.08);
    osc.connect(gain);
    osc.start(now);
    osc.stop(now + 0.36);

    window.setTimeout(() => {
      void ctx.close();
    }, 500);
  } catch {
    // Ignore audio restrictions silently
  }
}

interface AudioBus {
  ctx: AudioContext;
  dry: GainNode;
  reverb: GainNode;
  whiteNoise: AudioBuffer;
  pinkNoise: AudioBuffer;
  brownNoise: AudioBuffer;
  glottalWave: PeriodicWave;
  brassWave: PeriodicWave;
}

let sharedBus: AudioBus | null = null;

function createNoiseBuffers(ctx: AudioContext) {
  const length = Math.floor(ctx.sampleRate * 2.0);
  const white = ctx.createBuffer(1, length, ctx.sampleRate);
  const pink = ctx.createBuffer(1, length, ctx.sampleRate);
  const brown = ctx.createBuffer(1, length, ctx.sampleRate);

  const wData = white.getChannelData(0);
  const pData = pink.getChannelData(0);
  const bData = brown.getChannelData(0);

  // Paul Kellet pink noise state & brown integrator
  let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
  let lastOut = 0;

  for (let i = 0; i < length; i++) {
    const wn = Math.random() * 2 - 1;
    wData[i] = wn;

    b0 = 0.99886 * b0 + wn * 0.0555179;
    b1 = 0.99332 * b1 + wn * 0.0750759;
    b2 = 0.96900 * b2 + wn * 0.1538520;
    b3 = 0.86650 * b3 + wn * 0.3104856;
    b4 = 0.55000 * b4 + wn * 0.5329522;
    b5 = -0.7616 * b5 - wn * 0.0168980;
    pData[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + wn * 0.5362) * 0.11;
    b6 = wn * 0.115926;

    lastOut = (lastOut + 0.02 * wn) / 1.02;
    bData[i] = Math.max(-1, Math.min(1, lastOut * 3.5));
  }

  return { white, pink, brown };
}

function createSalonImpulse(ctx: AudioContext, duration = 1.35): AudioBuffer {
  const sr = ctx.sampleRate;
  const length = Math.floor(sr * duration);
  const impulse = ctx.createBuffer(2, length, sr);

  // Early reflection taps mimicking a warm wooden domino parlor
  const earlyTaps = [
    { ms: 9, gain: 0.42, pan: -0.4 },
    { ms: 16, gain: 0.36, pan: 0.5 },
    { ms: 24, gain: 0.28, pan: -0.2 },
    { ms: 35, gain: 0.22, pan: 0.65 },
    { ms: 49, gain: 0.17, pan: -0.6 },
    { ms: 66, gain: 0.13, pan: 0.25 },
  ];

  for (let ch = 0; ch < 2; ch++) {
    const data = impulse.getChannelData(ch);
    let lp = 0;
    for (let i = 0; i < length; i++) {
      const t = i / sr;
      // Smooth velvet decay with progressive high-frequency damping
      const env = Math.pow(1 - i / length, 2.75) * (1 - Math.exp(-t * 140));
      const raw = (Math.random() * 2 - 1) * env;
      // Simple one-pole lowpass so the room tail sounds warm like wood & felt
      const damp = 0.22 + 0.42 * (i / length);
      lp = lp * damp + raw * (1 - damp);
      data[i] = lp * 0.36;
    }

    earlyTaps.forEach(({ ms, gain, pan }) => {
      const idx = Math.floor((ms / 1000) * sr);
      if (idx < length) {
        const chWeight = ch === 0 ? Math.max(0.25, 1 - Math.max(0, pan)) : Math.max(0.25, 1 + Math.min(0, pan));
        data[idx] += gain * chWeight * 0.65;
        if (idx + 1 < length) data[idx + 1] += gain * chWeight * 0.35;
      }
    });
  }

  return impulse;
}

function createGlottalWave(ctx: AudioContext): PeriodicWave {
  // Natural human vocal fold spectrum (rich lower harmonics rolling off gently)
  const harmonics = 18;
  const real = new Float32Array(harmonics + 1);
  const imag = new Float32Array(harmonics + 1);
  for (let k = 1; k <= harmonics; k++) {
    imag[k] = Math.pow(k, -1.08) * (k === 1 ? 1 : 0.92);
  }
  return ctx.createPeriodicWave(real, imag, { disableNormalization: false });
}

function createBrassWave(ctx: AudioContext): PeriodicWave {
  // Warm realistic trumpet harmonic balance
  const real = new Float32Array(17);
  const imag = new Float32Array(17);
  const weights = [0, 0.95, 1.0, 0.88, 0.62, 0.48, 0.38, 0.28, 0.22, 0.16, 0.12, 0.09, 0.06, 0.04, 0.03, 0.02, 0.015];
  for (let k = 1; k < weights.length; k++) {
    imag[k] = weights[k];
  }
  return ctx.createPeriodicWave(real, imag, { disableNormalization: false });
}

function getSharedBus(): AudioBus | null {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    if (!sharedBus || sharedBus.ctx.state === 'closed') {
      const ctx = new AudioCtx();

      const dry = ctx.createGain();
      dry.gain.setValueAtTime(0.9, ctx.currentTime);

      const reverbSend = ctx.createGain();
      reverbSend.gain.setValueAtTime(0.42, ctx.currentTime);

      const convolver = ctx.createConvolver();
      convolver.buffer = createSalonImpulse(ctx, 1.35);

      const reverbTone = ctx.createBiquadFilter();
      reverbTone.type = 'lowpass';
      reverbTone.frequency.setValueAtTime(4600, ctx.currentTime);

      const warmth = ctx.createBiquadFilter();
      warmth.type = 'lowshelf';
      warmth.frequency.setValueAtTime(175, ctx.currentTime);
      warmth.gain.setValueAtTime(2.6, ctx.currentTime);

      const air = ctx.createBiquadFilter();
      air.type = 'highshelf';
      air.frequency.setValueAtTime(5800, ctx.currentTime);
      air.gain.setValueAtTime(1.6, ctx.currentTime);

      const comp = ctx.createDynamicsCompressor();
      comp.threshold.setValueAtTime(-14, ctx.currentTime);
      comp.knee.setValueAtTime(14, ctx.currentTime);
      comp.ratio.setValueAtTime(3.2, ctx.currentTime);
      comp.attack.setValueAtTime(0.004, ctx.currentTime);
      comp.release.setValueAtTime(0.14, ctx.currentTime);

      const master = ctx.createGain();
      master.gain.setValueAtTime(0.86, ctx.currentTime);

      dry.connect(warmth);
      reverbSend.connect(convolver);
      convolver.connect(reverbTone);
      reverbTone.connect(warmth);

      warmth.connect(air);
      air.connect(comp);
      comp.connect(master);
      master.connect(ctx.destination);

      const { white, pink, brown } = createNoiseBuffers(ctx);
      sharedBus = {
        ctx,
        dry,
        reverb: reverbSend,
        whiteNoise: white,
        pinkNoise: pink,
        brownNoise: brown,
        glottalWave: createGlottalWave(ctx),
        brassWave: createBrassWave(ctx),
      };
    }

    if (sharedBus.ctx.state === 'suspended') {
      void sharedBus.ctx.resume();
    }
    return sharedBus;
  } catch {
    return null;
  }
}

function connectPanned(bus: AudioBus, node: AudioNode, pan = 0, reverbAmt = 0.28) {
  const { ctx } = bus;
  let out: AudioNode = node;
  if (typeof ctx.createStereoPanner === 'function') {
    const panner = ctx.createStereoPanner();
    panner.pan.setValueAtTime(Math.max(-1, Math.min(1, pan)), ctx.currentTime);
    node.connect(panner);
    out = panner;
  }
  out.connect(bus.dry);
  if (reverbAmt > 0) {
    const send = ctx.createGain();
    send.gain.setValueAtTime(reverbAmt, ctx.currentTime);
    out.connect(send);
    send.connect(bus.reverb);
  }
}

function playFilteredNoise(
  bus: AudioBus,
  buffer: AudioBuffer,
  offset: number,
  duration: number,
  filterType: BiquadFilterType,
  freqStart: number,
  freqEnd: number | null,
  q: number,
  volume: number,
  attack = 0.004,
  pan = 0,
  reverbAmt = 0.24,
  bufOffset = 0
) {
  const { ctx } = bus;
  const t0 = ctx.currentTime + offset;
  const src = ctx.createBufferSource();
  src.buffer = buffer;

  const filter = ctx.createBiquadFilter();
  filter.type = filterType;
  filter.frequency.setValueAtTime(Math.max(40, freqStart), t0);
  if (freqEnd !== null) {
    filter.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), t0 + duration);
  }
  filter.Q.setValueAtTime(q, t0);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0008, t0);
  gain.gain.linearRampToValueAtTime(volume, t0 + Math.min(attack, duration * 0.45));
  gain.gain.exponentialRampToValueAtTime(0.0008, t0 + duration);

  src.connect(filter);
  filter.connect(gain);
  connectPanned(bus, gain, pan, reverbAmt);

  const safeOffset = Math.max(0, Math.min(buffer.duration - 0.1, bufOffset));
  src.start(t0, safeOffset);
  src.stop(t0 + duration + 0.03);
}

function playSingleHandClap(
  bus: AudioBus,
  offset: number,
  pan: number,
  brightness: number,
  volume: number
) {
  // Multi-slap cupped-hand acoustic model: fast micro-bursts + palm cavity resonance
  const rand = (n: number) => Math.random() * n;
  const base = 980 * brightness;

  playFilteredNoise(bus, bus.pinkNoise, offset, 0.032, 'bandpass', base * 0.44, base * 0.34, 2.1, volume * 0.52, 0.0018, pan, 0.38, rand(1.1));
  playFilteredNoise(bus, bus.whiteNoise, offset, 0.018, 'bandpass', base * 1.18, base * 0.92, 1.35, volume * 0.72, 0.0012, pan, 0.32, rand(1.1));
  playFilteredNoise(bus, bus.whiteNoise, offset + 0.006, 0.022, 'bandpass', base * 1.55, base * 1.15, 1.5, volume * 0.55, 0.0015, pan, 0.34, rand(1.1));
  playFilteredNoise(bus, bus.pinkNoise, offset + 0.013, 0.085, 'bandpass', base * 1.05, base * 0.78, 0.9, volume * 0.36, 0.0025, pan, 0.52, rand(1.1));
  playFilteredNoise(bus, bus.whiteNoise, offset, 0.045, 'highpass', 2400 * brightness, null, 0.7, volume * 0.20, 0.0015, pan, 0.28, rand(1.1));
}

function playFingerSnap(bus: AudioBus, offset: number, pan: number, volume: number) {
  // Thumb-middle finger transient click + crisp palm/cheek cavity pop
  const { ctx } = bus;
  const t0 = ctx.currentTime + offset;
  playFilteredNoise(bus, bus.whiteNoise, offset, 0.014, 'bandpass', 2950, 1450, 2.4, volume * 0.95, 0.0008, pan, 0.35, 0.2);
  playFilteredNoise(bus, bus.pinkNoise, offset + 0.002, 0.032, 'bandpass', 1850, 1080, 3.0, volume * 0.55, 0.001, pan, 0.42, 0.5);

  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(1650, t0);
  osc.frequency.exponentialRampToValueAtTime(680, t0 + 0.022);
  g.gain.setValueAtTime(0.001, t0);
  g.gain.linearRampToValueAtTime(volume * 0.28, t0 + 0.002);
  g.gain.exponentialRampToValueAtTime(0.0008, t0 + 0.026);
  osc.connect(g);
  connectPanned(bus, g, pan, 0.35);
  osc.start(t0);
  osc.stop(t0 + 0.035);
}

function playWoodKnock(bus: AudioBus, offset: number, freq: number, pan: number, volume: number) {
  // Tactile hollow mahogany domino knock on felt-topped table
  const { ctx } = bus;
  const t0 = ctx.currentTime + offset;

  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(freq * 1.32, t0);
  osc.frequency.exponentialRampToValueAtTime(freq, t0 + 0.018);
  g.gain.setValueAtTime(0.001, t0);
  g.gain.linearRampToValueAtTime(volume * 0.68, t0 + 0.002);
  g.gain.exponentialRampToValueAtTime(0.0008, t0 + 0.068);
  osc.connect(g);
  connectPanned(bus, g, pan, 0.3);
  osc.start(t0);
  osc.stop(t0 + 0.08);

  const body = ctx.createOscillator();
  const bg = ctx.createGain();
  body.type = 'sine';
  body.frequency.setValueAtTime(freq * 0.56, t0);
  bg.gain.setValueAtTime(0.001, t0);
  bg.gain.linearRampToValueAtTime(volume * 0.36, t0 + 0.003);
  bg.gain.exponentialRampToValueAtTime(0.0008, t0 + 0.055);
  body.connect(bg);
  connectPanned(bus, bg, pan, 0.25);
  body.start(t0);
  body.stop(t0 + 0.07);

  playFilteredNoise(bus, bus.whiteNoise, offset, 0.016, 'bandpass', freq * 3.1, freq * 1.8, 2.2, volume * 0.28, 0.001, pan, 0.22, Math.random());
}

interface FormantDef {
  f1: number;
  f2: number;
  f3: number;
  q1?: number;
  q2?: number;
  q3?: number;
}

const VOWEL_FORMANTS: Record<'a' | 'e' | 'i' | 'o' | 'u' | 'm', FormantDef> = {
  a: { f1: 820, f2: 1360, f3: 2680, q1: 6.2, q2: 8.2, q3: 9.8 },
  e: { f1: 540, f2: 1940, f3: 2620, q1: 6.5, q2: 8.5, q3: 10 },
  i: { f1: 315, f2: 2380, f3: 3060, q1: 7.0, q2: 9.0, q3: 10 },
  o: { f1: 470, f2: 890, f3: 2480, q1: 6.8, q2: 8.5, q3: 10 },
  u: { f1: 335, f2: 860, f3: 2290, q1: 6.5, q2: 8.5, q3: 10 },
  m: { f1: 300, f2: 1090, f3: 2280, q1: 5.2, q2: 7.0, q3: 9.5 },
};

function playGlottalVowel(
  bus: AudioBus,
  opts: {
    offset: number;
    duration: number;
    f0Start: number;
    f0End: number;
    vowelStart: 'a' | 'e' | 'i' | 'o' | 'u' | 'm';
    vowelEnd?: 'a' | 'e' | 'i' | 'o' | 'u' | 'm';
    volume: number;
    breath?: number;
    vibratoRate?: number;
    vibratoDepth?: number;
    pan?: number;
    reverbAmt?: number;
  }
) {
  const { ctx } = bus;
  const {
    offset,
    duration,
    f0Start,
    f0End,
    vowelStart,
    vowelEnd = vowelStart,
    volume,
    breath = 0.22,
    vibratoRate = 6,
    vibratoDepth = 4,
    pan = 0,
    reverbAmt = 0.34,
  } = opts;

  const t0 = ctx.currentTime + offset;
  const osc = ctx.createOscillator();
  osc.setPeriodicWave(bus.glottalWave);
  osc.frequency.setValueAtTime(f0Start, t0);
  osc.frequency.exponentialRampToValueAtTime(Math.max(55, f0End), t0 + duration);

  // Subtle natural human pitch vibrato/jitter
  const lfo = ctx.createOscillator();
  const lfoGain = ctx.createGain();
  lfo.type = 'sine';
  lfo.frequency.setValueAtTime(vibratoRate, t0);
  lfoGain.gain.setValueAtTime(vibratoDepth, t0);
  lfo.connect(lfoGain);
  lfoGain.connect(osc.frequency);

  // Aspiration breath mixed into vocal source
  const noiseSrc = ctx.createBufferSource();
  noiseSrc.buffer = bus.pinkNoise;
  const breathGain = ctx.createGain();
  breathGain.gain.setValueAtTime(breath, t0);
  noiseSrc.connect(breathGain);

  const v1 = VOWEL_FORMANTS[vowelStart];
  const v2 = VOWEL_FORMANTS[vowelEnd];

  const sourceMix = ctx.createGain();
  sourceMix.gain.setValueAtTime(1, t0);
  osc.connect(sourceMix);
  breathGain.connect(sourceMix);

  const outEnv = ctx.createGain();
  outEnv.gain.setValueAtTime(0.0008, t0);
  outEnv.gain.linearRampToValueAtTime(volume, t0 + Math.min(0.022, duration * 0.22));
  outEnv.gain.setValueAtTime(volume * 0.88, t0 + duration * 0.55);
  outEnv.gain.exponentialRampToValueAtTime(0.0008, t0 + duration);

  const formants: Array<{ s: number; e: number; q: number; g: number }> = [
    { s: v1.f1, e: v2.f1, q: v1.q1 ?? 6.5, g: 1.0 },
    { s: v1.f2, e: v2.f2, q: v1.q2 ?? 8.5, g: 0.62 },
    { s: v1.f3, e: v2.f3, q: v1.q3 ?? 10, g: 0.28 },
  ];

  formants.forEach(({ s, e, q, g }) => {
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(s, t0);
    if (e !== s) {
      bp.frequency.exponentialRampToValueAtTime(e, t0 + duration);
    }
    bp.Q.setValueAtTime(q, t0);
    const fg = ctx.createGain();
    fg.gain.setValueAtTime(g, t0);
    sourceMix.connect(bp);
    bp.connect(fg);
    fg.connect(outEnv);
  });

  connectPanned(bus, outEnv, pan, reverbAmt);

  osc.start(t0);
  lfo.start(t0);
  noiseSrc.start(t0, Math.random() * 1.1);
  osc.stop(t0 + duration + 0.04);
  lfo.stop(t0 + duration + 0.04);
  noiseSrc.stop(t0 + duration + 0.04);
}

function playBrassNote(
  bus: AudioBus,
  freq: number,
  offset: number,
  duration: number,
  pan: number,
  volume: number
) {
  const { ctx } = bus;
  const t0 = ctx.currentTime + offset;

  // Lip-attack puff noise
  playFilteredNoise(bus, bus.pinkNoise, offset, 0.028, 'bandpass', freq * 2.2, freq * 1.4, 1.8, volume * 0.26, 0.002, pan, 0.42, Math.random());

  const osc = ctx.createOscillator();
  osc.setPeriodicWave(bus.brassWave);
  // Subtle authentic lip-scoop into pitch on onset
  osc.frequency.setValueAtTime(freq * 0.982, t0);
  osc.frequency.exponentialRampToValueAtTime(freq, t0 + 0.026);

  // Delayed warm trumpet vibrato
  const vib = ctx.createOscillator();
  const vibGain = ctx.createGain();
  vib.type = 'sine';
  vib.frequency.setValueAtTime(5.6, t0);
  vibGain.gain.setValueAtTime(0.0001, t0);
  vibGain.gain.linearRampToValueAtTime(freq * 0.0085, t0 + Math.min(0.14, duration * 0.6));
  vib.connect(vibGain);
  vibGain.connect(osc.frequency);

  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(Math.max(550, freq * 1.1), t0);
  filter.frequency.exponentialRampToValueAtTime(Math.min(5800, freq * 4.4), t0 + 0.045);
  filter.frequency.exponentialRampToValueAtTime(Math.max(700, freq * 2.1), t0 + duration);
  filter.Q.setValueAtTime(1.1, t0);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0008, t0);
  gain.gain.linearRampToValueAtTime(volume, t0 + 0.022);
  gain.gain.exponentialRampToValueAtTime(volume * 0.78, t0 + Math.min(0.1, duration * 0.4));
  gain.gain.exponentialRampToValueAtTime(0.0008, t0 + duration);

  osc.connect(filter);
  filter.connect(gain);
  connectPanned(bus, gain, pan, 0.48);

  osc.start(t0);
  vib.start(t0);
  osc.stop(t0 + duration + 0.05);
  vib.stop(t0 + duration + 0.05);
}

function playMarimbaBar(
  bus: AudioBus,
  freq: number,
  offset: number,
  duration: number,
  pan: number,
  volume: number
) {
  const { ctx } = bus;
  const t0 = ctx.currentTime + offset;

  // Fundamental rosewood bar resonance
  const fOsc = ctx.createOscillator();
  const fGain = ctx.createGain();
  fOsc.type = 'sine';
  fOsc.frequency.setValueAtTime(freq, t0);
  fGain.gain.setValueAtTime(0.0008, t0);
  fGain.gain.linearRampToValueAtTime(volume, t0 + 0.003);
  fGain.gain.exponentialRampToValueAtTime(0.0008, t0 + duration);
  fOsc.connect(fGain);
  connectPanned(bus, fGain, pan, 0.44);

  // Characteristic 4th harmonic wooden overtone (decays rapidly)
  const h4 = ctx.createOscillator();
  const h4Gain = ctx.createGain();
  h4.type = 'sine';
  h4.frequency.setValueAtTime(freq * 3.98, t0);
  h4Gain.gain.setValueAtTime(0.0008, t0);
  h4Gain.gain.linearRampToValueAtTime(volume * 0.34, t0 + 0.002);
  h4Gain.gain.exponentialRampToValueAtTime(0.0008, t0 + duration * 0.24);
  h4.connect(h4Gain);
  connectPanned(bus, h4Gain, pan, 0.38);

  // Soft mallet strike transient
  playFilteredNoise(bus, bus.pinkNoise, offset, 0.015, 'bandpass', freq * 2.6, freq * 1.4, 2.0, volume * 0.22, 0.001, pan, 0.28, Math.random());

  fOsc.start(t0);
  h4.start(t0);
  fOsc.stop(t0 + duration + 0.04);
  h4.stop(t0 + duration * 0.3 + 0.02);
}

function playRhodesNote(
  bus: AudioBus,
  freq: number,
  offset: number,
  duration: number,
  pan: number,
  volume: number
) {
  const { ctx } = bus;
  const t0 = ctx.currentTime + offset;

  const carrier = ctx.createOscillator();
  const mod = ctx.createOscillator();
  const modGain = ctx.createGain();
  const out = ctx.createGain();

  carrier.type = 'sine';
  carrier.frequency.setValueAtTime(freq, t0);

  // Classic warm bell tine FM transient that melts into pure sine
  mod.type = 'sine';
  mod.frequency.setValueAtTime(freq * 7.0, t0);
  modGain.gain.setValueAtTime(freq * 0.42, t0);
  modGain.gain.exponentialRampToValueAtTime(0.5, t0 + Math.min(0.24, duration * 0.6));

  out.gain.setValueAtTime(0.0008, t0);
  out.gain.linearRampToValueAtTime(volume, t0 + 0.008);
  out.gain.exponentialRampToValueAtTime(volume * 0.55, t0 + 0.14);
  out.gain.exponentialRampToValueAtTime(0.0008, t0 + duration);

  mod.connect(modGain);
  modGain.connect(carrier.frequency);
  carrier.connect(out);
  connectPanned(bus, out, pan, 0.48);

  carrier.start(t0);
  mod.start(t0);
  carrier.stop(t0 + duration + 0.05);
  mod.stop(t0 + duration + 0.05);
}

function playArcadeTone(
  bus: AudioBus,
  opts: {
    type: OscillatorType;
    freqStart: number;
    freqEnd?: number;
    offset: number;
    duration: number;
    cutoff?: number;
    pan?: number;
    volume: number;
    reverbAmt?: number;
  }
) {
  const { ctx } = bus;
  const {
    type,
    freqStart,
    freqEnd = freqStart,
    offset,
    duration,
    cutoff = 3600,
    pan = 0,
    volume,
    reverbAmt = 0.28,
  } = opts;

  const t0 = ctx.currentTime + offset;
  const osc = ctx.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(Math.max(40, freqStart), t0);
  if (freqEnd !== freqStart) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), t0 + duration);
  }

  // Gentle lowpass filter gives retro square/pulse waves a polished modern sheen
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(cutoff, t0);
  filter.Q.setValueAtTime(0.9, t0);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0008, t0);
  gain.gain.linearRampToValueAtTime(volume, t0 + Math.min(0.008, duration * 0.25));
  gain.gain.exponentialRampToValueAtTime(volume * 0.72, t0 + duration * 0.55);
  gain.gain.exponentialRampToValueAtTime(0.0008, t0 + duration);

  osc.connect(filter);
  filter.connect(gain);
  connectPanned(bus, gain, pan, reverbAmt);

  osc.start(t0);
  osc.stop(t0 + duration + 0.03);
}

export function playEmoteSound(emoteId: string, enabled = true) {
  if (!enabled) return;
  try {
    const bus = getSharedBus();
    if (!bus) return;

    switch (emoteId) {
      case 'bien': {
        // 👏 Cheerful arcade-hero "Ya-hoo!" upward leap + bright double glint ding
        playGlottalVowel(bus, {
          offset: 0.0,
          duration: 0.14,
          f0Start: 392,
          f0End: 523.25,
          vowelStart: 'i',
          vowelEnd: 'a',
          volume: 0.44,
          breath: 0.14,
          vibratoRate: 7.5,
          vibratoDepth: 6,
          reverbAmt: 0.28,
        });
        playGlottalVowel(bus, {
          offset: 0.125,
          duration: 0.28,
          f0Start: 587.33,
          f0End: 880,
          vowelStart: 'a',
          vowelEnd: 'u',
          volume: 0.50,
          breath: 0.12,
          vibratoRate: 8,
          vibratoDepth: 10,
          reverbAmt: 0.34,
        });
        // Original bright two-note arcade glint
        playArcadeTone(bus, { type: 'square', freqStart: 1046.5, offset: 0.14, duration: 0.075, cutoff: 3200, pan: -0.2, volume: 0.13 });
        playArcadeTone(bus, { type: 'square', freqStart: 1567.98, offset: 0.215, duration: 0.24, cutoff: 3600, pan: 0.2, volume: 0.14 });
        break;
      }

      case 'jaja': {
        // 😂 Energetic falsetto hero chuckle ("He-he-he-hoo!") + tiny spring boing
        const laugh = [
          { t: 0.0, d: 0.085, s: 520, e: 470, v1: 'e' as const, v2: 'e' as const, p: -0.08 },
          { t: 0.105, d: 0.085, s: 585, e: 520, v1: 'e' as const, v2: 'e' as const, p: 0.06 },
          { t: 0.21, d: 0.085, s: 655, e: 590, v1: 'e' as const, v2: 'e' as const, p: -0.06 },
          { t: 0.32, d: 0.16, s: 620, e: 860, v1: 'a' as const, v2: 'u' as const, p: 0.06 },
        ];
        laugh.forEach(({ t, d, s, e, v1, v2, p }) => {
          playGlottalVowel(bus, {
            offset: t,
            duration: d,
            f0Start: s,
            f0End: e,
            vowelStart: v1,
            vowelEnd: v2,
            volume: 0.44,
            breath: 0.16,
            vibratoRate: 9,
            vibratoDepth: 7,
            pan: p,
            reverbAmt: 0.3,
          });
        });
        playArcadeTone(bus, { type: 'triangle', freqStart: 360, freqEnd: 880, offset: 0.31, duration: 0.14, cutoff: 2600, pan: 0, volume: 0.16 });
        break;
      }

      case 'fuego': {
        // 🔥 Classic retro fireball toss zip + fiery pop + upbeat "Wa-ha!" spark
        playArcadeTone(bus, { type: 'square', freqStart: 196, freqEnd: 784, offset: 0.0, duration: 0.075, cutoff: 2400, pan: -0.25, volume: 0.16 });
        playArcadeTone(bus, { type: 'sawtooth', freqStart: 880, freqEnd: 240, offset: 0.07, duration: 0.14, cutoff: 2800, pan: 0.2, volume: 0.16 });
        playFilteredNoise(bus, bus.pinkNoise, 0.05, 0.16, 'bandpass', 1900, 600, 1.1, 0.32, 0.008, 0.1, 0.3, 0.4);
        // Energetic fiery jump voice
        playGlottalVowel(bus, {
          offset: 0.11,
          duration: 0.11,
          f0Start: 420,
          f0End: 560,
          vowelStart: 'u',
          vowelEnd: 'a',
          volume: 0.44,
          breath: 0.16,
          reverbAmt: 0.28,
        });
        playGlottalVowel(bus, {
          offset: 0.22,
          duration: 0.20,
          f0Start: 590,
          f0End: 780,
          vowelStart: 'a',
          volume: 0.48,
          breath: 0.14,
          vibratoRate: 8,
          vibratoDepth: 9,
          reverbAmt: 0.32,
        });
        // Crisp retro sizzle pop tail
        playFilteredNoise(bus, bus.whiteNoise, 0.22, 0.14, 'highpass', 3200, null, 1.6, 0.16, 0.004, 0.3, 0.25, 0.7);
        break;
      }

      case 'suerte': {
        // 😎 Playful "O-key do-key!" bouncy hero cadence + glossy double sparkle chime
        const syllables = [
          { t: 0.0, d: 0.09, s: 440, e: 493.88, v1: 'o' as const, v2: 'o' as const },
          { t: 0.095, d: 0.10, s: 587.33, e: 659.25, v1: 'e' as const, v2: 'i' as const },
          { t: 0.21, d: 0.09, s: 493.88, e: 554.37, v1: 'o' as const, v2: 'o' as const },
          { t: 0.305, d: 0.14, s: 659.25, e: 740, v1: 'e' as const, v2: 'i' as const },
        ];
        syllables.forEach(({ t, d, s, e, v1, v2 }) => {
          playGlottalVowel(bus, {
            offset: t,
            duration: d,
            f0Start: s,
            f0End: e,
            vowelStart: v1,
            vowelEnd: v2,
            volume: 0.44,
            breath: 0.12,
            vibratoRate: 7.5,
            vibratoDepth: 5,
            reverbAmt: 0.28,
          });
        });
        playArcadeTone(bus, { type: 'triangle', freqStart: 987.77, offset: 0.32, duration: 0.075, pan: -0.18, volume: 0.18 });
        playArcadeTone(bus, { type: 'triangle', freqStart: 1318.5, offset: 0.39, duration: 0.26, pan: 0.18, volume: 0.18 });
        break;
      }

      case 'ayno': {
        // 😱 Comical Italian-hero startled "Ma-mma mi-a!" dip + classic arcade slip-slide
        playArcadeTone(bus, { type: 'square', freqStart: 620, freqEnd: 940, offset: 0.0, duration: 0.065, cutoff: 2600, volume: 0.13 });
        playArcadeTone(bus, { type: 'triangle', freqStart: 820, freqEnd: 230, offset: 0.075, duration: 0.44, cutoff: 2200, pan: 0.1, volume: 0.18 });
        playGlottalVowel(bus, {
          offset: 0.05,
          duration: 0.13,
          f0Start: 560,
          f0End: 680,
          vowelStart: 'a',
          vowelEnd: 'a',
          volume: 0.44,
          breath: 0.18,
          vibratoRate: 8,
          vibratoDepth: 7,
          reverbAmt: 0.3,
        });
        playGlottalVowel(bus, {
          offset: 0.19,
          duration: 0.16,
          f0Start: 650,
          f0End: 510,
          vowelStart: 'i',
          vowelEnd: 'a',
          volume: 0.46,
          breath: 0.16,
          vibratoRate: 9,
          vibratoDepth: 11,
          reverbAmt: 0.34,
        });
        playGlottalVowel(bus, {
          offset: 0.35,
          duration: 0.22,
          f0Start: 470,
          f0End: 245,
          vowelStart: 'o',
          vowelEnd: 'u',
          volume: 0.46,
          breath: 0.2,
          vibratoRate: 7,
          vibratoDepth: 10,
          reverbAmt: 0.36,
        });
        break;
      }

      case 'paso': {
        // 😤 Classic retro warp-pipe descend ("bwoop-bwoop-bwoop!") + grumpy little "hmph!"
        playFilteredNoise(bus, bus.pinkNoise, 0.0, 0.12, 'bandpass', 1200, 480, 1.5, 0.26, 0.015, 0, 0.24, 0.5);
        playGlottalVowel(bus, {
          offset: 0.01,
          duration: 0.10,
          f0Start: 360,
          f0End: 270,
          vowelStart: 'm',
          volume: 0.34,
          breath: 0.2,
          reverbAmt: 0.24,
        });
        // Iconic-style playful bouncy pipe bonk (original intervals)
        [
          { t: 0.11, s: 520, e: 290 },
          { t: 0.23, s: 440, e: 240 },
          { t: 0.35, s: 360, e: 175 },
        ].forEach(({ t, s, e }) => {
          playArcadeTone(bus, { type: 'square', freqStart: s, freqEnd: e, offset: t, duration: 0.11, cutoff: 1400, volume: 0.16, reverbAmt: 0.3 });
        });
        break;
      }

      case 'rey': {
        // 👑 Bright retro-hero power-up crown arpeggio (original melody) + joyful "Wa-hoo!"
        const arp = [
          { f: 523.25, t: 0.0 },
          { f: 659.25, t: 0.065 },
          { f: 783.99, t: 0.13 },
          { f: 987.77, t: 0.195 },
          { f: 1046.5, t: 0.26 },
        ];
        arp.forEach(({ f, t }, i) => {
          playArcadeTone(bus, {
            type: 'square',
            freqStart: f,
            offset: t,
            duration: i === arp.length - 1 ? 0.34 : 0.075,
            cutoff: 3200,
            pan: (i - 2) * 0.14,
            volume: 0.13,
            reverbAmt: 0.38,
          });
        });
        playBrassNote(bus, 1046.5, 0.26, 0.42, 0.0, 0.20);
        playGlottalVowel(bus, {
          offset: 0.12,
          duration: 0.11,
          f0Start: 440,
          f0End: 587,
          vowelStart: 'u',
          vowelEnd: 'a',
          volume: 0.42,
          breath: 0.12,
          reverbAmt: 0.32,
        });
        playGlottalVowel(bus, {
          offset: 0.225,
          duration: 0.30,
          f0Start: 640,
          f0End: 880,
          vowelStart: 'a',
          vowelEnd: 'u',
          volume: 0.48,
          breath: 0.12,
          vibratoRate: 8,
          vibratoDepth: 11,
          reverbAmt: 0.36,
        });
        break;
      }

      case 'seguro': {
        // 🤔 Playful hero questioning "Eh? Hmm?" + bouncy question-block boink
        playArcadeTone(bus, { type: 'square', freqStart: 392, freqEnd: 587.33, offset: 0.0, duration: 0.07, cutoff: 2200, pan: -0.15, volume: 0.13 });
        playGlottalVowel(bus, {
          offset: 0.04,
          duration: 0.15,
          f0Start: 370,
          f0End: 520,
          vowelStart: 'e',
          volume: 0.42,
          breath: 0.16,
          reverbAmt: 0.28,
        });
        playGlottalVowel(bus, {
          offset: 0.22,
          duration: 0.24,
          f0Start: 390,
          f0End: 640,
          vowelStart: 'm',
          volume: 0.44,
          breath: 0.14,
          vibratoRate: 6,
          vibratoDepth: 6,
          reverbAmt: 0.32,
        });
        playArcadeTone(bus, { type: 'triangle', freqStart: 880, freqEnd: 1174.66, offset: 0.25, duration: 0.14, pan: 0.2, volume: 0.16 });
        break;
      }

      case 'toma': {
        // 🥳 Super-spring jump + joyful falsetto "Yi-ppee!" + burst of original arcade sparkles
        playArcadeTone(bus, { type: 'square', freqStart: 320, freqEnd: 980, offset: 0.0, duration: 0.16, cutoff: 3000, pan: 0, volume: 0.14 });
        playGlottalVowel(bus, {
          offset: 0.06,
          duration: 0.10,
          f0Start: 540,
          f0End: 690,
          vowelStart: 'i',
          volume: 0.44,
          breath: 0.14,
          reverbAmt: 0.3,
        });
        playGlottalVowel(bus, {
          offset: 0.16,
          duration: 0.30,
          f0Start: 700,
          f0End: 960,
          vowelStart: 'i',
          vowelEnd: 'e',
          volume: 0.50,
          breath: 0.12,
          vibratoRate: 9,
          vibratoDepth: 11,
          reverbAmt: 0.36,
        });
        // Original joyful coin-sparkle shower
        [
          { f: 1046.5, t: 0.20, p: -0.35 },
          { f: 1318.5, t: 0.26, p: 0.0 },
          { f: 1567.98, t: 0.32, p: 0.35 },
          { f: 2093.0, t: 0.38, p: 0.15 },
        ].forEach(({ f, t, p }) => {
          playArcadeTone(bus, { type: 'triangle', freqStart: f, offset: t, duration: 0.2, pan: p, volume: 0.17, reverbAmt: 0.42 });
        });
        break;
      }

      case 'buena': {
        // 🤝 Uplifting original retro bonus chime (bright warm 5-note climb) + cheerful "Ok!"
        const chime = [
          { f: 523.25, t: 0.0, p: -0.3 },
          { f: 783.99, t: 0.06, p: -0.15 },
          { f: 659.25, t: 0.12, p: 0.0 },
          { f: 987.77, t: 0.18, p: 0.18 },
          { f: 1174.66, t: 0.24, p: 0.32 },
        ];
        chime.forEach(({ f, t, p }, i) => {
          playArcadeTone(bus, {
            type: 'triangle',
            freqStart: f,
            offset: t,
            duration: i === chime.length - 1 ? 0.32 : 0.08,
            cutoff: 4200,
            pan: p,
            volume: 0.20,
            reverbAmt: 0.4,
          });
        });
        playGlottalVowel(bus, {
          offset: 0.04,
          duration: 0.10,
          f0Start: 460,
          f0End: 523.25,
          vowelStart: 'o',
          volume: 0.36,
          breath: 0.12,
          reverbAmt: 0.28,
        });
        playGlottalVowel(bus, {
          offset: 0.14,
          duration: 0.17,
          f0Start: 587.33,
          f0End: 659.25,
          vowelStart: 'e',
          vowelEnd: 'i',
          volume: 0.40,
          breath: 0.12,
          reverbAmt: 0.32,
        });
        break;
      }

      case 'gallina': {
        // Two short, raspy clucks with a quick falling pitch.
        playFilteredNoise(bus, bus.pinkNoise, 0, 0.12, 'bandpass', 2100, 750, 1.4, 0.2, 0.002, 0, 0.25, 0.3);
        playGlottalVowel(bus, {
          offset: 0.012,
          duration: 0.13,
          f0Start: 520,
          f0End: 270,
          vowelStart: 'e',
          vowelEnd: 'a',
          volume: 0.48,
          breath: 0.35,
          vibratoRate: 13,
          vibratoDepth: 18,
          reverbAmt: 0.2,
        });
        playFilteredNoise(bus, bus.pinkNoise, 0.18, 0.1, 'bandpass', 1900, 700, 1.3, 0.18, 0.002, 0, 0.24, 0.7);
        playGlottalVowel(bus, {
          offset: 0.19,
          duration: 0.17,
          f0Start: 470,
          f0End: 220,
          vowelStart: 'e',
          vowelEnd: 'a',
          volume: 0.5,
          breath: 0.38,
          vibratoRate: 12,
          vibratoDepth: 16,
          reverbAmt: 0.22,
        });
        break;
      }

      case 'pato': {
        // Nasal quack with an airy attack and a descending, vowel-shaped call.
        playFilteredNoise(bus, bus.pinkNoise, 0, 0.09, 'bandpass', 1700, 850, 1.1, 0.26, 0.003, 0, 0.28, 0.5);
        playGlottalVowel(bus, {
          offset: 0.018,
          duration: 0.28,
          f0Start: 390,
          f0End: 190,
          vowelStart: 'a',
          vowelEnd: 'o',
          volume: 0.56,
          breath: 0.42,
          vibratoRate: 10,
          vibratoDepth: 24,
          reverbAmt: 0.28,
        });
        playGlottalVowel(bus, {
          offset: 0.25,
          duration: 0.17,
          f0Start: 330,
          f0End: 165,
          vowelStart: 'a',
          vowelEnd: 'o',
          volume: 0.42,
          breath: 0.38,
          vibratoRate: 11,
          vibratoDepth: 20,
          reverbAmt: 0.28,
        });
        break;
      }

      case 'martillo': {
        // Heavy wooden hammer impact with a sharp click and a short low wooden ring.
        playFilteredNoise(bus, bus.whiteNoise, 0, 0.025, 'highpass', 2100, null, 0.8, 0.3, 0.001, 0, 0.16, 0.8);
        playWoodKnock(bus, 0.008, 145, 0, 0.62);
        playWoodKnock(bus, 0.075, 92, 0.02, 0.24);
        playFilteredNoise(bus, bus.brownNoise, 0.006, 0.12, 'lowpass', 360, 95, 0.7, 0.32, 0.002, 0, 0.22, 0.4);
        break;
      }

      case 'guante': {
        // Soft glove whoosh followed by a padded body-impact thump.
        playFilteredNoise(bus, bus.whiteNoise, 0, 0.13, 'bandpass', 1200, 180, 0.8, 0.24, 0.035, -0.15, 0.18, 0.9);
        playFilteredNoise(bus, bus.brownNoise, 0.11, 0.2, 'lowpass', 240, 65, 0.7, 0.46, 0.002, 0.1, 0.22, 0.35);
        const { ctx } = bus;
        const t0 = ctx.currentTime + 0.115;
        const thud = ctx.createOscillator();
        const thudGain = ctx.createGain();
        thud.type = 'sine';
        thud.frequency.setValueAtTime(115, t0);
        thud.frequency.exponentialRampToValueAtTime(48, t0 + 0.16);
        thudGain.gain.setValueAtTime(0.001, t0);
        thudGain.gain.linearRampToValueAtTime(0.4, t0 + 0.006);
        thudGain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.2);
        thud.connect(thudGain);
        connectPanned(bus, thudGain, 0.05, 0.2);
        thud.start(t0);
        thud.stop(t0 + 0.22);
        break;
      }

      default: {
        playArcadeTone(bus, { type: 'square', freqStart: 987.77, offset: 0.0, duration: 0.075, cutoff: 3200, volume: 0.13 });
        playArcadeTone(bus, { type: 'square', freqStart: 1318.5, offset: 0.075, duration: 0.22, cutoff: 3600, volume: 0.13 });
        break;
      }
    }
  } catch {
    // Ignore audio restrictions silently
  }
}

