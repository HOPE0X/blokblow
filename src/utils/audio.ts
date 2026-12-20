// Procedural Web Audio API sound engine for BlokBlow

const MUTE_KEY = 'karoblok_muted_v1';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted: boolean = false;

  constructor() {
    try {
      this.muted = localStorage.getItem(MUTE_KEY) === '1';
    } catch {
      this.muted = false;
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(value: boolean): void {
    this.muted = value;
    try {
      localStorage.setItem(MUTE_KEY, value ? '1' : '0');
    } catch {
      // ignore storage errors
    }
  }

  public toggleMute(): boolean {
    this.setMuted(!this.muted);
    return this.muted;
  }

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType,
    volume: number,
    delay: number = 0,
    freqEnd?: number
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (freqEnd !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + Math.min(0.015, duration * 0.25));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public unlock(): void {
    this.ensureContext();
  }

  public playPickup(): void {
    const jitter = 0.94 + Math.random() * 0.12;
    this.playTone(340 * jitter, 0.065, 'triangle', 0.08, 0, 480 * jitter);
  }

  public playPlace(): void {
    const jitter = 0.93 + Math.random() * 0.14;
    this.playTone(175 * jitter, 0.09, 'sine', 0.15, 0, 95 * jitter);
    this.playTone(520 * jitter, 0.045, 'triangle', 0.055, 0.01, 390 * jitter);
  }

  public playInvalid(): void {
    this.playTone(145, 0.11, 'sine', 0.09, 0, 105);
  }

  public playRotate(): void {
    this.playTone(460, 0.055, 'triangle', 0.065, 0, 620);
  }

  public playMorph(): void {
    const notes = [392, 493.88, 587.33, 783.99];
    notes.forEach((n, i) => {
      this.playTone(n, 0.14, 'triangle', 0.075, i * 0.045);
    });
  }

  public playLineClear(linesCleared: number, combo: number): void {
    // Pentatonic major ascending chimes scaled by combo
    const scale = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];
    const baseIdx = Math.min(scale.length - 3, Math.max(0, combo - 1));
    const count = Math.min(5, 2 + linesCleared);

    for (let i = 0; i < count; i++) {
      const freq = scale[Math.min(scale.length - 1, baseIdx + i)];
      this.playTone(freq, 0.24, 'triangle', 0.11, i * 0.055);
      this.playTone(freq * 2, 0.16, 'sine', 0.04, i * 0.055 + 0.01);
    }

    // Subtle deep impact thump for multi-line clear
    if (linesCleared >= 2) {
      this.playTone(120, 0.18, 'sine', 0.16, 0, 52);
    }
  }

  public playAllClear(): void {
    // Joyful celebratory golden arpeggio + warm chord swell
    const arpeggio = [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98];
    arpeggio.forEach((freq, i) => {
      this.playTone(freq, 0.48, 'triangle', 0.12, i * 0.065);
      this.playTone(freq * 1.5, 0.28, 'sine', 0.045, i * 0.065 + 0.02);
    });
    // Warm bass foundation
    this.playTone(130.81, 0.65, 'sine', 0.18, 0, 130.81);
    this.playTone(261.63, 0.55, 'triangle', 0.09, 0.12);
    this.playTone(392.0, 0.55, 'triangle', 0.08, 0.18);
  }

  public playGameOver(): void {
    const notes = [392.0, 349.23, 329.63, 261.63];
    notes.forEach((freq, i) => {
      this.playTone(freq, 0.28, 'triangle', 0.09, i * 0.12, freq * 0.96);
    });
  }

  public playClick(): void {
    this.playTone(620, 0.04, 'sine', 0.055, 0, 480);
  }
}

export const soundEngine = new SoundEngine();
