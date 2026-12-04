let audioCtx: AudioContext | null = null;
let isMuted = false;

export function setAudioMuted(muted: boolean) {
  isMuted = muted;
}

export function getAudioMuted(): boolean {
  return isMuted;
}

function getContext(): AudioContext | null {
  if (isMuted || typeof window === "undefined") return null;
  if (!audioCtx) {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (Ctx) {
      audioCtx = new Ctx();
    }
  }
  if (audioCtx && audioCtx.state === "suspended") {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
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
