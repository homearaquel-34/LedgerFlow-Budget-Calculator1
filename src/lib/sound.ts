export const SOUND_STORAGE_KEY = 'ledgerflow_sound_v1';

let audioCtx: AudioContext | null = null;
let soundEnabled = loadSoundPref();
let lastPlayedAt = 0;

function loadSoundPref(): boolean {
  try {
    const saved = localStorage.getItem(SOUND_STORAGE_KEY);
    if (saved === 'off') return false;
    return true;
  } catch {
    return true;
  }
}

export function isSoundEnabled(): boolean {
  return soundEnabled;
}

export function setSoundEnabled(next: boolean): void {
  soundEnabled = next;
  try {
    localStorage.setItem(SOUND_STORAGE_KEY, next ? 'on' : 'off');
  } catch {
    // Ignore storage errors
  }
}

function getContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(
  ctx: AudioContext,
  freqStart: number,
  freqEnd: number,
  durationSec: number,
  volume: number,
  type: OscillatorType = 'sine',
  delaySec = 0
) {
  const now = ctx.currentTime + delaySec;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freqStart, now);
  if (freqEnd !== freqStart) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + durationSec);
  }

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(volume, now + Math.min(0.008, durationSec * 0.25));
  gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + durationSec + 0.01);
}

/** Crisp Apple-style soft glass tap for general button/control clicks */
export function playTap(): void {
  if (!soundEnabled) return;
  const nowMs = performance.now();
  if (nowMs - lastPlayedAt < 55) return;
  lastPlayedAt = nowMs;

  const ctx = getContext();
  if (!ctx) return;
  playTone(ctx, 760, 420, 0.038, 0.045, 'sine');
}

/** Airy liquid-glass shift sound when switching sidebar/workspace tabs */
export function playTabSwitch(): void {
  if (!soundEnabled) return;
  lastPlayedAt = performance.now();

  const ctx = getContext();
  if (!ctx) return;
  playTone(ctx, 520, 680, 0.055, 0.045, 'sine', 0);
  playTone(ctx, 780, 920, 0.065, 0.032, 'triangle', 0.032);
}

/** Warm, pleasant coin sparkle chime (Start CTA, adding entries or goals) */
export function playCoinChime(): void {
  if (!soundEnabled) return;
  lastPlayedAt = performance.now();

  const ctx = getContext();
  if (!ctx) return;
  playTone(ctx, 987.77, 1046.5, 0.09, 0.055, 'sine', 0); // B5 -> C6
  playTone(ctx, 1318.51, 1318.51, 0.16, 0.05, 'sine', 0.065); // E6
  playTone(ctx, 1975.53, 1975.53, 0.18, 0.025, 'triangle', 0.095); // B6 shimmer
}

/** Gentle ascending confirm chime (Save edit, Export CSV/JSON, Undo) */
export function playSuccess(): void {
  if (!soundEnabled) return;
  lastPlayedAt = performance.now();

  const ctx = getContext();
  if (!ctx) return;
  playTone(ctx, 659.25, 659.25, 0.07, 0.045, 'sine', 0); // E5
  playTone(ctx, 880, 880, 0.12, 0.045, 'sine', 0.055); // A5
}

/** Soft muted downward pop for delete / clear actions */
export function playDelete(): void {
  if (!soundEnabled) return;
  lastPlayedAt = performance.now();

  const ctx = getContext();
  if (!ctx) return;
  playTone(ctx, 360, 170, 0.075, 0.05, 'sine', 0);
}
