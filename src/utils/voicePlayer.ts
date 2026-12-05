let sharedCtx: AudioContext | null = null;
let currentSource: AudioBufferSourceNode | null = null;
let currentGain: GainNode | null = null;
const decodedBufferCache = new Map<string, AudioBuffer>();

function getAudioCtx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!sharedCtx) {
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (Ctx) {
      sharedCtx = new Ctx();
    }
  }
  return sharedCtx;
}

/**
 * Call synchronously inside user click/tap handlers before async fetches
 * so browsers allow audio playback once TTS audio arrives.
 */
export function unlockVoiceAudio(): boolean {
  const ctx = getAudioCtx();
  if (!ctx) return false;
  if (ctx.state === "suspended") {
    ctx.resume().catch(() => {});
  }
  return ctx.state === "running";
}

export function isVoiceAudioUnlocked(): boolean {
  const ctx = getAudioCtx();
  return ctx ? ctx.state === "running" : false;
}

export function stopVoicePlayback(): void {
  if (currentSource) {
    try {
      currentSource.onended = null;
      currentSource.stop();
      currentSource.disconnect();
    } catch {
      // Ignore already-stopped source
    }
    currentSource = null;
  }
  if (currentGain) {
    try {
      currentGain.disconnect();
    } catch {
      // Ignore disconnect errors
    }
    currentGain = null;
  }
}

export async function decodeWavDataUrl(dataUrl: string): Promise<AudioBuffer> {
  const cached = decodedBufferCache.get(dataUrl);
  if (cached) return cached;

  const ctx = getAudioCtx();
  if (!ctx) {
    throw new Error("Web Audio API is unavailable in this browser.");
  }

  const commaIdx = dataUrl.indexOf(",");
  const base64 = commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : dataUrl;
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }

  const decoded = await ctx.decodeAudioData(bytes.buffer.slice(0));
  decodedBufferCache.set(dataUrl, decoded);
  return decoded;
}

export async function playDecodedVoiceBuffer(
  buffer: AudioBuffer,
  options?: {
    offsetSec?: number;
    muted?: boolean;
    onEnded?: () => void;
  }
): Promise<boolean> {
  const ctx = getAudioCtx();
  if (!ctx) return false;

  if (ctx.state === "suspended") {
    try {
      await ctx.resume();
    } catch {
      // Ignore resume failure
    }
  }

  if (ctx.state !== "running") {
    return false;
  }

  stopVoicePlayback();

  const source = ctx.createBufferSource();
  source.buffer = buffer;

  const gain = ctx.createGain();
  gain.gain.value = options?.muted ? 0 : 1;

  source.connect(gain);
  gain.connect(ctx.destination);

  const offset = Math.max(
    0,
    Math.min(options?.offsetSec ?? 0, Math.max(0, buffer.duration - 0.05))
  );

  source.onended = () => {
    if (currentSource === source) {
      currentSource = null;
      currentGain = null;
      options?.onEnded?.();
    }
  };

  currentSource = source;
  currentGain = gain;
  source.start(0, offset);
  return true;
}

export function setVoicePlaybackMuted(muted: boolean): void {
  if (currentGain && sharedCtx) {
    currentGain.gain.setValueAtTime(muted ? 0 : 1, sharedCtx.currentTime);
  }
}
