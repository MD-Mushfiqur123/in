// Synthesised chimes & ADHD focus soundscapes via Web Audio API (zero external audio files).

let ctx: AudioContext | null = null;

function audio(): AudioContext | null {
  try {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    ctx = ctx ?? new AC();
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch { return null; }
}

function tone(freq: number, start: number, dur: number, vol: number, type: OscillatorType): void {
  const c = audio();
  if (!c) return;
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  const t = c.currentTime + start;
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(vol, t + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(gain);
  gain.connect(c.destination);
  osc.start(t);
  osc.stop(t + dur + 0.05);
}

export function playWin(): void {
  tone(659.25, 0, 0.18, 0.14, 'triangle');
  tone(880, 0.09, 0.22, 0.14, 'triangle');
  tone(1318.5, 0.18, 0.36, 0.09, 'sine');
}

export function playPop(): void {
  tone(520, 0, 0.06, 0.08, 'sine');
  tone(780, 0.03, 0.08, 0.06, 'triangle');
}

export function playBell(): void {
  tone(880, 0, 0.7, 0.16, 'sine');
  tone(1318.5, 0.02, 0.9, 0.08, 'sine');
  tone(1760, 0.04, 0.6, 0.05, 'sine');
}

export function playBreathe(phase: 'in' | 'out'): void {
  if (phase === 'in') {
    tone(392, 0, 0.7, 0.06, 'sine');
    tone(523.25, 0.15, 0.8, 0.05, 'sine');
  } else {
    tone(523.25, 0, 0.6, 0.05, 'sine');
    tone(392, 0.16, 0.9, 0.06, 'sine');
  }
}

export { relax, MOOD_LIST } from './music';
export type { MoodId as AmbientMode, MoodId } from './music';
