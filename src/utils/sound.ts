let audioCtx: AudioContext | null = null;
let isMuted = false;
let ambienceEnabled = false;
let activeAmbienceMode: "camp" | "council" | null = null;
let ambienceStopFn: (() => void) | null = null;

export function setAudioMuted(muted: boolean) {
  isMuted = muted;
  if (muted) {
    stopAmbienceNodes();
  } else if (ambienceEnabled && activeAmbienceMode) {
    startIslandAmbience(activeAmbienceMode);
  }
}

export function getAudioMuted(): boolean {
  return isMuted;
}

export function getAmbienceEnabled(): boolean {
  return ambienceEnabled;
}

export function setAmbienceEnabled(
  enabled: boolean,
  mode: "camp" | "council" = "camp"
) {
  ambienceEnabled = enabled;
  if (!enabled) {
    stopAmbienceNodes();
    activeAmbienceMode = null;
  } else if (!isMuted) {
    startIslandAmbience(mode);
  } else {
    activeAmbienceMode = mode;
  }
}

function getContext(): AudioContext | null {
  if (isMuted || typeof window === "undefined") return null;
  if (!audioCtx) {
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (Ctx) {
      audioCtx = new Ctx();
    }
  }
  if (audioCtx && audioCtx.state === "suspended") {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function stopAmbienceNodes() {
  if (ambienceStopFn) {
    try {
      ambienceStopFn();
    } catch {
      // Ignore Web Audio teardown errors
    }
    ambienceStopFn = null;
  }
}

export function stopIslandAmbience() {
  activeAmbienceMode = null;
  stopAmbienceNodes();
}

export function startIslandAmbience(mode: "camp" | "council") {
  activeAmbienceMode = mode;
  if (!ambienceEnabled || isMuted) return;

  const ctx = getContext();
  if (!ctx) return;

  stopAmbienceNodes();

  // Procedural noise buffer (ocean surf / ember texture)
  const bufferSize = ctx.sampleRate * 3;
  const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const output = noiseBuffer.getChannelData(0);
  let lastOut = 0;
  for (let i = 0; i < bufferSize; i++) {
    const white = Math.random() * 2 - 1;
    output[i] = (lastOut + 0.035 * white) / 1.035;
    lastOut = output[i];
  }

  const noiseSource = ctx.createBufferSource();
  noiseSource.buffer = noiseBuffer;
  noiseSource.loop = true;

  const filter = ctx.createBiquadFilter();
  filter.type = mode === "camp" ? "lowpass" : "bandpass";
  filter.frequency.value = mode === "camp" ? 420 : 280;
  filter.Q.value = mode === "camp" ? 0.7 : 1.4;

  const masterGain = ctx.createGain();
  masterGain.gain.value = mode === "camp" ? 0.065 : 0.035;

  // Slow LFO wave swell for surf or fire flicker
  const lfo = ctx.createOscillator();
  const lfoGain = ctx.createGain();
  lfo.frequency.value = mode === "camp" ? 0.14 : 0.38;
  lfoGain.gain.value = mode === "camp" ? 0.03 : 0.015;
  lfo.connect(lfoGain);
  lfoGain.connect(masterGain.gain);

  noiseSource.connect(filter);
  filter.connect(masterGain);
  masterGain.connect(ctx.destination);

  noiseSource.start();
  lfo.start();

  let drumTimer: number | null = null;
  if (mode === "council" && typeof window !== "undefined") {
    drumTimer = window.setInterval(() => {
      if (!ambienceEnabled || isMuted) return;
      playTone(76, 0.28, "sine", 0.045, 0);
      playTone(62, 0.24, "triangle", 0.03, 0.28);
    }, 2800);
  }

  ambienceStopFn = () => {
    if (drumTimer !== null && typeof window !== "undefined") {
      window.clearInterval(drumTimer);
    }
    try {
      noiseSource.stop();
      lfo.stop();
      noiseSource.disconnect();
      lfo.disconnect();
      masterGain.disconnect();
    } catch {
      // Ignore already-stopped nodes
    }
  };
}

function playTone(
  freq: number,
  duration: number,
  type: OscillatorType = "sine",
  gainPeak = 0.08,
  delay = 0
) {
  const ctx = getContext();
  if (!ctx) return;

  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);

  gain.gain.setValueAtTime(0.001, now);
  gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export function playStepCue() {
  playTone(330, 0.09, "triangle", 0.06);
}

export function playSuccessChime() {
  playTone(392, 0.16, "triangle", 0.08, 0);
  playTone(523.25, 0.22, "triangle", 0.08, 0.09);
  playTone(659.25, 0.3, "sine", 0.07, 0.18);
}

export function playErrorCue() {
  playTone(185, 0.14, "sawtooth", 0.05, 0);
  playTone(145, 0.18, "sawtooth", 0.05, 0.1);
}

export function playDrumCue() {
  playTone(110, 0.24, "sine", 0.12, 0);
  playTone(82, 0.3, "triangle", 0.09, 0.04);
}

export function playTorchSnuffCue() {
  playTone(220, 0.25, "sine", 0.08, 0);
  playTone(146.8, 0.45, "sine", 0.06, 0.16);
}
