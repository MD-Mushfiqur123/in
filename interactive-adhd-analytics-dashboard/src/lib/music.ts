// flow. relax — a small generative music engine built on the Web Audio API.
// Everything is synthesised live: no audio files, nothing downloaded.
//
// Each "mood" is a chord progression plus a palette of sounds. Music is chosen at random
// inside the rules of the mood, so it never loops exactly the same way twice.

export type MoodId = 'off' | 'forest' | 'ocean' | 'lofi' | 'piano' | 'drone' | 'rain' | 'night' | 'meadow' | 'cafe' | 'dawn' | 'sleep';
export type MoodCategory = 'focus' | 'calm' | 'sleep';
export type AmbientMode = MoodId;

interface Mood {
  id: MoodId;
  name: string;
  sub: string;
  category: MoodCategory;
  /** chord roots as semitone offsets from C, one per bar */
  progression: number[][];
  bpm: number;
  melodyScale: number[];
  melodyDensity: number; // 0..1 chance a beat carries a note
  padWave: OscillatorType;
  padLevel: number;
  melodyLevel: number;
  bassLevel: number;
  texture: 'rain' | 'waves' | 'none' | 'vinyl' | 'wind' | 'crackle' | 'stream' | 'night';
  /** sustained low harmony note (Hz) under everything, or null */
  droneHz: number | null;
  /** sparse bell/pluck motif in a pentatonic set */
  motif: number[];
  textureLevel: number;
  brightness: number; // low-pass cutoff in Hz
  hasBeat: boolean;
}

const MOODS: Record<MoodId, Mood> = {
  off: {
    id: 'off', name: 'Quiet', category: 'focus', sub: 'No music', progression: [[0]], bpm: 60, melodyScale: [], melodyDensity: 0,
    padWave: 'sine', padLevel: 0, melodyLevel: 0, bassLevel: 0, texture: 'none', textureLevel: 0, brightness: 800, hasBeat: false, droneHz: null, motif: [],
  },
  forest: {
    id: 'forest', name: 'Forest', category: 'calm', sub: 'Soft rain, warm pads, slow piano',
    progression: [[0, 4, 7, 11], [-3, 0, 4, 7], [-7, -3, 0, 4], [-5, -1, 2, 7]],
    bpm: 56, melodyScale: [0, 2, 4, 7, 9, 11, 12, 14], melodyDensity: 0.32,
    padWave: 'triangle', padLevel: 0.2, melodyLevel: 0.16, bassLevel: 0.14, texture: 'rain', textureLevel: 0.22, brightness: 1500, hasBeat: false, droneHz: null, motif: [12, 7, 4],
  },
  ocean: {
    id: 'ocean', name: 'Ocean', category: 'calm', sub: 'Rolling waves, airy sustained chords',
    progression: [[0, 7, 12, 16], [-2, 5, 10, 14], [-4, 3, 8, 12], [-5, 2, 7, 11]],
    bpm: 48, melodyScale: [0, 2, 4, 5, 7, 9, 11], melodyDensity: 0.18,
    padWave: 'sine', padLevel: 0.26, melodyLevel: 0.09, bassLevel: 0.12, texture: 'waves', textureLevel: 0.3, brightness: 1100, hasBeat: false, droneHz: 65.41, motif: [16, 12, 7],
  },
  lofi: {
    id: 'lofi', name: 'Lo-fi', category: 'focus', sub: 'Mellow chords, dusty beat, lazy melody',
    progression: [[0, 4, 7, 11], [5, 9, 12, 16], [-3, 0, 4, 7], [-5, -1, 2, 5]],
    bpm: 72, melodyScale: [0, 2, 3, 5, 7, 10, 12], melodyDensity: 0.42,
    padWave: 'triangle', padLevel: 0.17, melodyLevel: 0.15, bassLevel: 0.2, texture: 'vinyl', textureLevel: 0.05, brightness: 1900, hasBeat: true, droneHz: null, motif: [],
  },
  piano: {
    id: 'piano', name: 'Piano', category: 'focus', sub: 'Gentle arpeggios, felt keys, space between notes',
    progression: [[0, 4, 7], [-3, 0, 4], [-7, -3, 0], [-5, -1, 2]],
    bpm: 60, melodyScale: [0, 2, 4, 7, 9, 12, 14, 16], melodyDensity: 0.5,
    padWave: 'sine', padLevel: 0.05, melodyLevel: 0.22, bassLevel: 0.1, texture: 'none', textureLevel: 0, brightness: 2600, hasBeat: false, droneHz: null, motif: [],
  },
  drone: {
    id: 'drone', name: 'Drift', category: 'focus', sub: 'Deep sustained hum for hyperfocus',
    progression: [[0, 7, 12, 16, 19]],
    bpm: 40, melodyScale: [0, 7, 12], melodyDensity: 0.06,
    padWave: 'sine', padLevel: 0.3, melodyLevel: 0.06, bassLevel: 0.18, texture: 'wind', textureLevel: 0.12, brightness: 700, hasBeat: false, droneHz: 65.41, motif: [19],
  },
  rain: {
    id: 'rain', name: 'Rain', sub: 'Steady rain over slow minor chords', category: 'sleep',
    progression: [[0, 3, 7, 10], [-4, 0, 3, 7], [-7, -4, 0, 3], [-5, -1, 2, 5]],
    bpm: 50, melodyScale: [0, 3, 5, 7, 10, 12], melodyDensity: 0.12,
    padWave: 'sine', padLevel: 0.22, melodyLevel: 0.07, bassLevel: 0.14, texture: 'rain', textureLevel: 0.42, brightness: 1200, hasBeat: false, droneHz: null, motif: [12, 10, 7],
  },
  night: {
    id: 'night', name: 'Night', sub: 'Deep drone, distant bells, crickets', category: 'sleep',
    progression: [[0, 7, 12, 15]],
    bpm: 40, melodyScale: [0, 7, 12, 15, 19], melodyDensity: 0.05,
    padWave: 'sine', padLevel: 0.3, melodyLevel: 0.08, bassLevel: 0.2, texture: 'night', textureLevel: 0.1, brightness: 600, hasBeat: false, droneHz: 32.7, motif: [19, 15, 12],
  },
  meadow: {
    id: 'meadow', name: 'Meadow', sub: 'Major pentatonic plucks, light breeze', category: 'calm',
    progression: [[0, 4, 7, 11], [5, 9, 12, 16], [-3, 0, 4, 7], [-5, -1, 2, 7]],
    bpm: 64, melodyScale: [0, 2, 4, 7, 9, 12, 14], melodyDensity: 0.4,
    padWave: 'triangle', padLevel: 0.12, melodyLevel: 0.18, bassLevel: 0.1, texture: 'wind', textureLevel: 0.08, brightness: 2400, hasBeat: false, droneHz: null, motif: [7, 9, 12, 14],
  },
  cafe: {
    id: 'cafe', name: 'Café', sub: 'Jazz chords, brushed rhythm, room murmur', category: 'focus',
    progression: [[0, 4, 7, 11], [-3, 0, 4, 9], [-5, -1, 2, 7], [-7, -3, 0, 4]],
    bpm: 80, melodyScale: [0, 2, 4, 5, 7, 9, 11], melodyDensity: 0.36,
    padWave: 'triangle', padLevel: 0.16, melodyLevel: 0.12, bassLevel: 0.18, texture: 'crackle', textureLevel: 0.07, brightness: 1700, hasBeat: true, droneHz: null, motif: [9, 7, 4],
  },
  dawn: {
    id: 'dawn', name: 'Dawn', sub: 'Rising major chords, soft stream, first light', category: 'calm',
    progression: [[0, 4, 7], [2, 5, 9], [4, 7, 11], [5, 9, 12]],
    bpm: 58, melodyScale: [0, 2, 4, 7, 9, 12, 16], melodyDensity: 0.3,
    padWave: 'sine', padLevel: 0.22, melodyLevel: 0.12, bassLevel: 0.1, texture: 'stream', textureLevel: 0.16, brightness: 1800, hasBeat: false, droneHz: null, motif: [12, 16, 19],
  },
  sleep: {
    id: 'sleep', name: 'Sleep', sub: 'Very slow, low, fading. For winding down', category: 'sleep',
    progression: [[0, 7, 12], [-2, 5, 10], [-4, 3, 8], [-5, 2, 7]],
    bpm: 36, melodyScale: [0, 7, 12], melodyDensity: 0.04,
    padWave: 'sine', padLevel: 0.28, melodyLevel: 0.05, bassLevel: 0.16, texture: 'none', textureLevel: 0, brightness: 500, hasBeat: false, droneHz: 65.41, motif: [12],
  },
};

export const MOOD_LIST: Array<{ id: MoodId; name: string; sub: string; category: MoodCategory }> = (Object.keys(MOODS) as MoodId[])
  .filter(id => id !== 'off')
  .map(id => ({ id, name: MOODS[id].name, sub: MOODS[id].sub, category: MOODS[id].category }));

export const MOOD_CATEGORIES: Array<{ id: MoodCategory; label: string }> = [
  { id: 'focus', label: 'Focus' },
  { id: 'calm', label: 'Calm' },
  { id: 'sleep', label: 'Sleep' },
];

const C4 = 261.63;
const hz = (semi: number, octave = 0): number => C4 * Math.pow(2, semi / 12 + octave);
const rand = <T,>(xs: T[]): T => xs[Math.floor(Math.random() * xs.length)];
const pick = (p: number): boolean => Math.random() < p;

class RelaxEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private musicBus: GainNode | null = null;
  private noise: AudioBufferSourceNode | null = null;
  private noiseGain: GainNode | null = null;
  private noiseLfo: OscillatorNode | null = null;
  private drone: OscillatorNode | null = null;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private bar = 0;
  private mood: Mood = MOODS.off;
  moodId: MoodId = 'off';
  playing = false;
  private volume = 0.5;
  private beatCount = 0;
  private alive = true;

  private ensure(): AudioContext | null {
    try {
      if (!this.ctx) {
        const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!AC) return null;
        this.ctx = new AC();
      }
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      return this.ctx;
    } catch { return null; }
  }

  get moodName(): string { return this.mood.name; }

  setVolume(v: number): void {
    this.volume = Math.min(1, Math.max(0, v));
    if (this.master && this.ctx) this.master.gain.setTargetAtTime(this.playing ? this.volume : 0, this.ctx.currentTime, 0.08);
  }

  private makeNoise(c: AudioContext, seconds: number, brown: boolean): AudioBuffer {
    const len = Math.floor(c.sampleRate * seconds);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      if (brown) { last = (last + 0.02 * w) / 1.02; data[i] = last * 3.5; }
      else { data[i] = w; }
    }
    return buf;
  }

  private startTexture(c: AudioContext, kind: Mood['texture'], level: number): void {
    if (kind === 'none' || !this.musicBus) return;
    const src = c.createBufferSource();
    src.buffer = this.makeNoise(c, 4, kind !== 'vinyl');
    src.loop = true;

    const g = c.createGain();
    g.gain.value = 0;
    g.gain.setTargetAtTime(level, c.currentTime, 1.2);

    let node: AudioNode = src;
    if (kind === 'rain') {
      const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 1400;
      const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 6500;
      src.connect(hp); hp.connect(lp); node = lp;
    } else if (kind === 'waves' || kind === 'wind') {
      const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = kind === 'waves' ? 420 : 260; bp.Q.value = 0.5;
      src.connect(bp); node = bp;
      // Slow swell so it breathes like surf or wind.
      const lfo = c.createOscillator(); lfo.frequency.value = kind === 'waves' ? 0.09 : 0.05;
      const lfoGain = c.createGain(); lfoGain.gain.value = level * 0.8;
      lfo.connect(lfoGain); lfoGain.connect(g.gain); lfo.start();
      this.noiseLfo = lfo;
    } else if (kind === 'stream') {
      const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1800; bp.Q.value = 0.3;
      const lfo = c.createOscillator(); lfo.frequency.value = 0.35;
      const lfoGain = c.createGain(); lfoGain.gain.value = level * 0.35;
      lfo.connect(lfoGain); lfoGain.connect(g.gain); lfo.start();
      src.connect(bp); node = bp; this.noiseLfo = lfo;
    } else if (kind === 'night') {
      // crickets: a faint high chirp riding on a very low bed
      const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 4200; bp.Q.value = 6;
      const lfo = c.createOscillator(); lfo.type = 'square'; lfo.frequency.value = 14;
      const lfoGain = c.createGain(); lfoGain.gain.value = level * 0.9;
      const offset = c.createConstantSource(); offset.offset.value = level;
      lfo.connect(lfoGain); lfoGain.connect(g.gain); offset.connect(g.gain); lfo.start(); offset.start();
      src.connect(bp); node = bp; this.noiseLfo = lfo;
    } else {
      const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = kind === 'crackle' ? 3000 : 2200;
      src.connect(hp); node = hp;
    }
    node.connect(g);
    g.connect(this.musicBus);
    src.start();
    this.noise = src;
    this.noiseGain = g;
  }

  /** Soft bowed pad note. */
  private pad(c: AudioContext, freq: number, dur: number, level: number, wave: OscillatorType): void {
    if (!this.musicBus) return;
    const t = c.currentTime;
    for (const detune of [-6, 6]) {
      const o = c.createOscillator(); o.type = wave; o.frequency.value = freq; o.detune.value = detune;
      const g = c.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(level, t + dur * 0.35);
      g.gain.linearRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(this.musicBus);
      o.start(t); o.stop(t + dur + 0.05);
    }
  }

  /** Round sine "piano" note with a quick attack and long release. */
  private pluck(c: AudioContext, freq: number, dur: number, level: number): void {
    if (!this.musicBus) return;
    const t = c.currentTime;
    const o = c.createOscillator(); o.type = 'sine'; o.frequency.value = freq;
    const o2 = c.createOscillator(); o2.type = 'triangle'; o2.frequency.value = freq * 2;
    const g = c.createGain();
    const g2 = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(level, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    g2.gain.setValueAtTime(0.0001, t);
    g2.gain.exponentialRampToValueAtTime(level * 0.18, t + 0.01);
    g2.gain.exponentialRampToValueAtTime(0.0001, t + dur * 0.5);
    o.connect(g); o2.connect(g2); g.connect(this.musicBus); g2.connect(this.musicBus);
    o.start(t); o2.start(t); o.stop(t + dur + 0.05); o2.stop(t + dur + 0.05);
  }

  private bass(c: AudioContext, freq: number, dur: number, level: number): void {
    if (!this.musicBus) return;
    const t = c.currentTime;
    const o = c.createOscillator(); o.type = 'sine'; o.frequency.value = freq;
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(level, t + 0.05);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(this.musicBus);
    o.start(t); o.stop(t + dur + 0.05);
  }

  /** Glassy bell: two detuned sines with a long, quiet decay. */
  private bell(c: AudioContext, freq: number, dur: number, level: number): void {
    if (!this.musicBus) return;
    const t = c.currentTime;
    for (const [ratio, mul] of [[1, 1], [2.01, 0.35], [3.02, 0.12]] as Array<[number, number]>) {
      const o = c.createOscillator(); o.type = 'sine'; o.frequency.value = freq * ratio;
      const g = c.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(level * mul, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(this.musicBus); o.start(t); o.stop(t + dur + 0.05);
    }
  }

  /** Soft filtered kick and a brushed hat. */
  private beat(c: AudioContext, step: number): void {
    if (!this.musicBus) return;
    const t = c.currentTime;
    if (step % 2 === 0) {
      const o = c.createOscillator(); o.type = 'sine';
      o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.16);
      const g = c.createGain();
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.3, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
      o.connect(g); g.connect(this.musicBus); o.start(t); o.stop(t + 0.25);
    } else if (pick(0.6)) {
      const src = c.createBufferSource(); src.buffer = this.makeNoise(c, 0.08, false);
      const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 6000;
      const g = c.createGain();
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.05, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.07);
      src.connect(hp); hp.connect(g); g.connect(this.musicBus); src.start(t);
    }
  }

  /** One beat of the current bar. Schedules itself so the music continues until stopped. */
  private tick(): void {
    if (!this.alive || !this.playing || !this.ctx) return;
    const c = this.ctx;
    const m = this.mood;
    const beatSec = 60 / m.bpm;
    const chord = m.progression[this.bar % m.progression.length];

    // Chord changes: pad + bass on the first beat of a bar.
    if (this.beatCount === 0 && m.droneHz) {
      // One continuous low note under the whole piece.
      const o = c.createOscillator(); o.type = 'sine'; o.frequency.value = m.droneHz;
      const g = c.createGain(); g.gain.setValueAtTime(0.0001, c.currentTime); g.gain.setTargetAtTime(0.16, c.currentTime, 2.5);
      o.connect(g); g.connect(this.musicBus!); o.start(); this.drone = o;
    }
    if (this.beatCount % 4 === 0) {
      for (const semi of chord) this.pad(c, hz(semi, -1), beatSec * 4.4, m.padLevel / Math.sqrt(chord.length), m.padWave);
      this.bass(c, hz(chord[0], -2), beatSec * 3.8, m.bassLevel);
      if (m.texture === 'vinyl') {
        // A barely-there arpeggio gives the lo-fi mood its "keys" feel.
        chord.forEach((semi, i) => { if (pick(0.7)) setTimeout(() => this.alive && this.pluck(c, hz(semi), beatSec * 1.6, m.melodyLevel * 0.7), i * beatSec * 250); });
      }
    }

    // Melody: sparse, pentatonic-ish, mostly stepwise.
    if (m.melodyDensity > 0 && pick(m.melodyDensity)) {
      const deg = rand(m.melodyScale);
      const octave = pick(0.25) ? 1 : 0;
      const dur = beatSec * rand([1, 1.5, 2, 3]);
      this.pluck(c, hz(chord[0] + deg, octave), dur, m.melodyLevel);
    } else if (m.id === 'piano' && this.beatCount % 4 !== 0 && pick(0.3)) {
      const semi = rand(chord);
      this.pluck(c, hz(semi, 0), beatSec * 1.4, m.melodyLevel * 0.6);
    }

    // A slow bell motif, spaced out so it never becomes a loop you can predict.
    if (m.motif.length && this.beatCount % 8 === 0 && pick(0.6)) {
      const deg = m.motif[(this.bar + Math.floor(pick(0.5) ? 1 : 0)) % m.motif.length];
      this.bell(c, hz(chord[0] + deg, 1), beatSec * 6, m.melodyLevel * 0.8);
    }
    if (m.hasBeat) this.beat(c, this.beatCount % 2);

    this.beatCount += 1;
    if (this.beatCount % 4 === 0) this.bar += 1;
    const jitter = 1 + (Math.random() - 0.5) * 0.04; // humanised timing
    this.timer = setTimeout(() => this.tick(), beatSec * 1000 * jitter);
  }

  play(id: MoodId, volume = this.volume): void {
    const c = this.ensure();
    if (!c || id === 'off') { this.stop(); return; }
    if (this.playing && this.moodId === id) { this.setVolume(volume); return; }
    this.stop();
    const next = this.ensure();
    if (!next) return;

    this.mood = MOODS[id];
    this.moodId = id;
    this.volume = volume;

    const master = next.createGain();
    master.gain.setValueAtTime(0.0001, next.currentTime);
    master.gain.setTargetAtTime(volume, next.currentTime, 0.6);
    master.connect(next.destination);

    const filter = next.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = this.mood.brightness;
    filter.Q.value = 0.4;

    const bus = next.createGain();
    bus.gain.value = 1;
    bus.connect(filter); filter.connect(master);

    this.master = master; this.musicBus = bus;
    this.bar = 0; this.beatCount = 0; this.alive = true; this.playing = true;
    this.startTexture(next, this.mood.texture, this.mood.textureLevel);
    this.tick();
  }

  stop(): void {
    this.playing = false;
    this.alive = false;
    if (this.timer) { clearTimeout(this.timer); this.timer = null; }
    const old = { m: this.master, n: this.noise, ng: this.noiseGain, l: this.noiseLfo, c: this.ctx, d: this.drone };
    this.master = null; this.musicBus = null; this.noise = null; this.noiseGain = null; this.noiseLfo = null; this.drone = null;
    this.moodId = 'off';
    this.mood = MOODS.off;
    if (old.m && old.c) {
      try { old.m.gain.setTargetAtTime(0.0001, old.c.currentTime, 0.15); } catch { /* ignore */ }
    }
    setTimeout(() => {
      try {
        if (old.l) old.l.stop();
        if (old.n) old.n.stop();
        if (old.d) old.d.stop();
        old.ng?.disconnect(); old.n?.disconnect(); old.l?.disconnect(); old.d?.disconnect(); old.m?.disconnect();
      } catch { /* ignore */ }
    }, 500);
  }
}

export const relax = new RelaxEngine();
