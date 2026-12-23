export type ClickVariant = 'default' | 'select' | 'primary' | 'subtle';

class QvizoraAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private muted = false;

  constructor() {
    try {
      this.muted = localStorage.getItem('qvizora_muted') === '1';
    } catch {
      this.muted = false;
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(mute: boolean): void {
    this.muted = mute;
    try {
      localStorage.setItem('qvizora_muted', mute ? '1' : '0');
    } catch {
      // ignore storage restrictions
    }
    if (this.masterGain && this.ctx) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(mute ? 0.0001 : 0.88, now, 0.015);
    }
  }

  public toggleMute(): boolean {
    const next = !this.muted;
    this.setMuted(next);
    if (!next) {
      this.playUnmuteChime();
    }
    return next;
  }

  public unlock(): void {
    if (this.muted) return;
    this.ensureContext();
  }

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (typeof window === 'undefined') return null;

    if (!this.ctx) {
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) return null;
      this.ctx = new Ctx();

      const compressor = this.ctx.createDynamicsCompressor();
      compressor.threshold.setValueAtTime(-16, this.ctx.currentTime);
      compressor.knee.setValueAtTime(18, this.ctx.currentTime);
      compressor.ratio.setValueAtTime(6, this.ctx.currentTime);
      compressor.attack.setValueAtTime(0.004, this.ctx.currentTime);
      compressor.release.setValueAtTime(0.14, this.ctx.currentTime);

      const master = this.ctx.createGain();
      master.gain.setValueAtTime(this.muted ? 0.0001 : 0.88, this.ctx.currentTime);

      master.connect(compressor);
      compressor.connect(this.ctx.destination);

      this.compressor = compressor;
      this.masterGain = master;
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {
        // autoplay policies may block until next gesture
      });
    }

    return this.ctx;
  }

  private getOutput(): AudioNode | null {
    const ctx = this.ensureContext();
    if (!ctx) return null;
    return this.masterGain || this.compressor || ctx.destination;
  }

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer && this.noiseBuffer.sampleRate === ctx.sampleRate) {
      return this.noiseBuffer;
    }
    const len = Math.floor(ctx.sampleRate * 0.25);
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buffer;
    return buffer;
  }

  private tone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    gainLevel = 0.08,
    delay = 0,
    endFreq?: number,
    attack = 0.012
  ): void {
    const ctx = this.ensureContext();
    const out = this.getOutput();
    if (!ctx || !out) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(30, freq), now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq), now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainLevel, now + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(out);

    osc.start(now);
    osc.stop(now + duration + 0.025);
  }

  private filteredTone(
    freq: number,
    duration: number,
    type: OscillatorType,
    gainLevel: number,
    filterType: BiquadFilterType,
    cutoff: number,
    delay = 0,
    endFreq?: number,
    q = 1.5
  ): void {
    const ctx = this.ensureContext();
    const out = this.getOutput();
    if (!ctx || !out) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(30, freq), now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq), now + duration);
    }

    filter.type = filterType;
    filter.frequency.setValueAtTime(cutoff, now);
    filter.Q.setValueAtTime(q, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainLevel, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(out);

    osc.start(now);
    osc.stop(now + duration + 0.025);
  }

  private noiseBurst(
    duration: number,
    gainLevel: number,
    filterType: BiquadFilterType,
    cutoff: number,
    delay = 0,
    q = 2.0
  ): void {
    const ctx = this.ensureContext();
    const out = this.getOutput();
    if (!ctx || !out) return;

    const now = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = this.getNoiseBuffer(ctx);

    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(cutoff, now);
    filter.Q.setValueAtTime(q, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainLevel, now + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(out);

    src.start(now);
    src.stop(now + duration + 0.015);
  }

  private playUnmuteChime(): void {
    this.tone(587.33, 0.09, 'sine', 0.06, 0, undefined, 0.008);
    this.tone(880, 0.14, 'triangle', 0.055, 0.045, undefined, 0.008);
  }

  /** Tactile synthesized UI clicks for lobby controls, tabs, and CTAs. */
  public playClick(variant: ClickVariant = 'default'): void {
    switch (variant) {
      case 'select':
        this.tone(680, 0.045, 'sine', 0.05, 0, 960, 0.005);
        this.noiseBurst(0.014, 0.025, 'highpass', 3200, 0, 1.2);
        return;
      case 'primary':
        this.tone(210, 0.09, 'sine', 0.075, 0, 95, 0.006);
        this.tone(523.25, 0.11, 'triangle', 0.065, 0.008, 659.25, 0.006);
        this.tone(783.99, 0.15, 'sine', 0.05, 0.04, undefined, 0.008);
        this.noiseBurst(0.018, 0.028, 'bandpass', 2400, 0, 2.2);
        return;
      case 'subtle':
        this.tone(480, 0.038, 'sine', 0.03, 0, 580, 0.005);
        return;
      case 'default':
      default:
        this.tone(560, 0.052, 'triangle', 0.055, 0, 810, 0.005);
        this.noiseBurst(0.012, 0.022, 'highpass', 2800, 0, 1.0);
        return;
    }
  }

  /** Alias for lobby-specific button feedback. */
  public playLobbyClick(variant: ClickVariant = 'default'): void {
    this.playClick(variant);
  }

  /** Confident lock-in synth when submitting an answer. */
  public playLockIn(): void {
    this.tone(440, 0.08, 'sine', 0.07, 0, 587.33, 0.006);
    this.tone(659.25, 0.12, 'triangle', 0.055, 0.042, undefined, 0.008);
    this.noiseBurst(0.015, 0.022, 'bandpass', 2100, 0, 2.5);
  }

  /** Pre-match / pre-duel countdown ticks (3, 2, 1, GO!). */
  public playCountdownTick(final = false): void {
    if (final) {
      // Energetic start chord + tight bass punch
      this.tone(130.81, 0.24, 'sine', 0.11, 0, 65.41, 0.005);
      this.tone(523.25, 0.26, 'triangle', 0.075, 0, undefined, 0.008);
      this.tone(659.25, 0.28, 'triangle', 0.07, 0.01, undefined, 0.008);
      this.tone(783.99, 0.3, 'triangle', 0.068, 0.02, undefined, 0.008);
      this.tone(1046.5, 0.34, 'sine', 0.07, 0.03, undefined, 0.01);
      this.noiseBurst(0.06, 0.025, 'highpass', 4200, 0.01, 0.8);
    } else {
      // Crisp studio woodblock + harmonic ping
      this.tone(587.33, 0.11, 'triangle', 0.075, 0, 554.37, 0.005);
      this.tone(1174.66, 0.065, 'sine', 0.025, 0, undefined, 0.004);
      this.noiseBurst(0.018, 0.026, 'bandpass', 1800, 0, 3.0);
    }
  }

  /** Gentle mid-round clock tick for steady pacing. */
  public playTimerTick(): void {
    this.noiseBurst(0.016, 0.022, 'bandpass', 2600, 0, 4.0);
    this.tone(420, 0.032, 'sine', 0.018, 0, 390, 0.004);
  }

  /** Escalating urgent tick for the final seconds of a question timer. */
  public playUrgentTick(secondsLeft = 4): void {
    const clamped = Math.max(1, Math.min(5, secondsLeft));
    const pitchMap: Record<number, number> = {
      5: 740,
      4: 830.61,
      3: 932.33,
      2: 1046.5,
      1: 1244.51,
    };
    const freq = pitchMap[clamped] || 880;
    const level = 0.042 + (5 - clamped) * 0.008;

    this.tone(freq, 0.075, 'triangle', level, 0, freq * 0.96, 0.004);
    this.noiseBurst(0.022, 0.03, 'bandpass', freq * 2.2, 0, 3.2);

    // Extra double-tick heartbeat cue on the final second
    if (clamped === 1) {
      this.tone(freq * 1.12, 0.065, 'sine', level * 0.85, 0.14, undefined, 0.004);
    }
  }

  /** Bright bell-layered chime for a correct answer. */
  public playCorrect(streak = 1): void {
    const step = Math.min(Math.max(streak - 1, 0), 5) * 26;
    const notes = [523.25 + step, 659.25 + step, 783.99 + step];

    notes.forEach((f, i) => {
      const delay = i * 0.068;
      this.tone(f, 0.22 + i * 0.04, 'triangle', 0.08, delay, undefined, 0.008);
      // Glassy harmonic bell overtone
      this.tone(f * 2, 0.14, 'sine', 0.026, delay, undefined, 0.005);
    });
    this.noiseBurst(0.045, 0.015, 'highpass', 5200, 0.12, 0.9);
  }

  /** Dedicated shimmering synthesizer fanfare awarded for active streaks (2x+). */
  public playStreakBonus(streak = 2): void {
    if (streak < 2) return;

    if (streak === 2) {
      // Crisp 3-note rising accent
      [783.99, 987.77, 1174.66].forEach((f, i) => {
        this.tone(f, 0.18, 'triangle', 0.065, i * 0.055, undefined, 0.007);
        this.tone(f * 2, 0.1, 'sine', 0.02, i * 0.055, undefined, 0.004);
      });
      return;
    }

    if (streak <= 4) {
      // Shimmering 4-note major-7th arpeggio
      [659.25, 830.61, 987.77, 1318.51].forEach((f, i) => {
        this.tone(f, 0.22, 'triangle', 0.068, i * 0.052, undefined, 0.007);
        this.tone(f * 2, 0.12, 'sine', 0.024, i * 0.052, undefined, 0.004);
      });
      this.noiseBurst(0.14, 0.02, 'highpass', 4800, 0.08, 0.7);
      return;
    }

    // 5+ "On Fire" euphoric synth cascade + warm chord swell
    this.filteredTone(261.63, 0.55, 'sawtooth', 0.04, 'lowpass', 1400, 0, undefined, 1.2);
    this.filteredTone(392.0, 0.55, 'sawtooth', 0.035, 'lowpass', 1600, 0.02, undefined, 1.2);
    [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98].forEach((f, i) => {
      const delay = i * 0.048;
      this.tone(f, 0.28, 'triangle', 0.068, delay, undefined, 0.006);
      this.tone(f * 1.5, 0.12, 'sine', 0.018, delay + 0.01, undefined, 0.005);
    });
    this.noiseBurst(0.2, 0.028, 'highpass', 5200, 0.12, 0.7);
  }

  /** Filtered descending synth buzzer for wrong answers or timeout. */
  public playWrong(): void {
    this.filteredTone(235, 0.24, 'sawtooth', 0.055, 'lowpass', 620, 0, 140, 2.0);
    this.filteredTone(180, 0.28, 'triangle', 0.068, 'lowpass', 480, 0.08, 118, 1.4);
  }

  /** Distinctive synth cues when activating match lifelines. */
  public playLifeline(type: 'fiftyFifty' | 'extraTime' = 'fiftyFifty'): void {
    if (type === 'fiftyFifty') {
      this.noiseBurst(0.14, 0.038, 'bandpass', 1600, 0, 2.8);
      this.filteredTone(980, 0.16, 'sawtooth', 0.04, 'bandpass', 1400, 0, 320, 2.5);
      this.tone(520, 0.14, 'triangle', 0.055, 0.06, 260, 0.006);
    } else {
      // Time freeze shimmer sweep
      this.tone(440, 0.36, 'sine', 0.065, 0, 659.25, 0.03);
      this.tone(659.25, 0.4, 'triangle', 0.055, 0.05, 987.77, 0.03);
      this.noiseBurst(0.22, 0.018, 'highpass', 5500, 0.04, 1.0);
    }
  }

  /** Celebratory podium & tournament champion fanfare. */
  public playVictory(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, i) => {
      const delay = i * 0.095;
      this.tone(f, 0.34, 'triangle', 0.082, delay, undefined, 0.01);
      this.tone(f * 2, 0.2, 'sine', 0.022, delay, undefined, 0.008);
    });
    // Sparkling top chord sustain
    this.tone(1174.66, 0.58, 'sine', 0.048, 0.42, undefined, 0.025);
    this.tone(1318.51, 0.62, 'sine', 0.06, 0.44, undefined, 0.02);
    this.tone(1567.98, 0.64, 'sine', 0.04, 0.46, undefined, 0.025);
    this.noiseBurst(0.24, 0.022, 'highpass', 5000, 0.42, 0.7);
  }
}

export const soundFx = new QvizoraAudioEngine();
