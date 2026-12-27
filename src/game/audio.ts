import { GamePhase, PowerUpType } from './types';

export interface SoundOptions {
  muted?: boolean;
  sfxVolume?: number;
  musicVolume?: number;
}

const PENTATONIC_SCALE = [
  293.66, // D4
  329.63, // E4
  392.0,  // G4
  440.0,  // A4
  493.88, // B4
  587.33, // D5
  659.25, // E5
  783.99, // G5
];

// Upbeat adventurous temple runner melody pattern (indices into PENTATONIC_SCALE, -1 = rest)
const MELODY_PATTERN = [0, -1, 2, 3, -1, 2, 4, -1, 5, -1, 3, 2, -1, 1, 2, -1];
const BASS_PATTERN = [146.83, -1, -1, 146.83, 196.0, -1, 164.81, -1];

function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(1, value));
}

export class SoundEngine {
  private ctx: AudioContext | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private masterGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private ambientGain: GainNode | null = null;
  private ambientFilter: BiquadFilterNode | null = null;

  private muted = false;
  private sfxVolume = 0.85;
  private musicVolume = 0.65;
  private phase: GamePhase = 'title';
  private speedRatio = 0;

  private coinPitchStep = 0;
  private lastCoinTime = 0;
  private musicTimerId: number | null = null;
  private beatStep = 0;

  constructor(options: SoundOptions = {}) {
    this.muted = Boolean(options.muted);
    this.sfxVolume = options.sfxVolume !== undefined ? clamp01(options.sfxVolume) : 0.85;
    this.musicVolume = options.musicVolume !== undefined ? clamp01(options.musicVolume) : 0.65;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public getSfxVolume(): number {
    return this.sfxVolume;
  }

  public getMusicVolume(): number {
    return this.musicVolume;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    this.syncBusGains();
  }

  public toggleMute(): boolean {
    this.setMuted(!this.muted);
    return this.muted;
  }

  public setSfxVolume(volume: number): void {
    this.sfxVolume = clamp01(volume);
    this.syncBusGains();
  }

  public setMusicVolume(volume: number): void {
    this.musicVolume = clamp01(volume);
    this.syncBusGains();
  }

  public setPhase(phase: GamePhase): void {
    this.phase = phase;
    this.syncBusGains();
    if (phase === 'playing') {
      this.startMusicLoop();
    } else {
      this.stopMusicLoop();
    }
  }

  public updateSpeed(ratio: number): void {
    this.speedRatio = clamp01(ratio);
    if (!this.ctx || !this.ambientFilter || !this.ambientGain || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const targetFreq = this.phase === 'playing' ? 320 + this.speedRatio * 560 : 280;
    const targetVol = this.phase === 'playing' ? 0.032 + this.speedRatio * 0.045 : 0.024;
    this.ambientFilter.frequency.setTargetAtTime(targetFreq, now, 0.12);
    this.ambientGain.gain.setTargetAtTime(this.muted ? 0 : targetVol, now, 0.12);
  }

  private syncBusGains(): void {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    if (this.masterGain) {
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 1, now, 0.04);
    }
    if (this.sfxGain) {
      this.sfxGain.gain.setTargetAtTime(this.sfxVolume, now, 0.04);
    }
    if (this.musicGain) {
      const phaseFactor = this.phase === 'playing' ? 1 : this.phase === 'paused' ? 0.25 : 0.5;
      this.musicGain.gain.setTargetAtTime(this.musicVolume * phaseFactor, now, 0.08);
    }
    if (this.ambientGain) {
      const windLevel = this.phase === 'playing' ? 0.032 + this.speedRatio * 0.045 : 0.024;
      this.ambientGain.gain.setTargetAtTime(this.muted ? 0 : windLevel, now, 0.08);
    }
  }

  public unlock(): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      try {
        this.ctx = new AudioCtx();
        this.setupAudioGraph();
        this.createNoiseBuffer();
        this.startAmbientWind();
        if (this.phase === 'playing') {
          this.startMusicLoop();
        }
      } catch {
        this.ctx = null;
        return;
      }
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
  }

  private setupAudioGraph(): void {
    if (!this.ctx) return;
    // Master dynamics compressor keeps overlapping coins, footsteps, wind & crashes crystal clear
    const compressor = this.ctx.createDynamicsCompressor();
    compressor.threshold.value = -14;
    compressor.knee.value = 18;
    compressor.ratio.value = 6;
    compressor.attack.value = 0.004;
    compressor.release.value = 0.14;

    const masterGain = this.ctx.createGain();
    masterGain.gain.value = this.muted ? 0 : 1;

    const sfxGain = this.ctx.createGain();
    sfxGain.gain.value = this.sfxVolume;

    const musicGain = this.ctx.createGain();
    musicGain.gain.value = this.musicVolume * (this.phase === 'playing' ? 1 : 0.5);

    sfxGain.connect(compressor);
    musicGain.connect(compressor);
    compressor.connect(masterGain);
    masterGain.connect(this.ctx.destination);

    this.compressor = compressor;
    this.masterGain = masterGain;
    this.sfxGain = sfxGain;
    this.musicGain = musicGain;
  }

  private createNoiseBuffer(): void {
    if (!this.ctx) return;
    const sampleRate = this.ctx.sampleRate;
    const length = sampleRate * 2;
    const buffer = this.ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buffer;
  }

  private startAmbientWind(): void {
    if (!this.ctx || !this.noiseBuffer || !this.musicGain) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 300;
    filter.Q.value = 0.9;

    const gain = this.ctx.createGain();
    gain.gain.value = this.muted ? 0 : 0.024;

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);
    src.start();

    this.ambientFilter = filter;
    this.ambientGain = gain;
  }

  private canPlaySfx(): boolean {
    return !this.muted && this.sfxVolume > 0.001 && Boolean(this.ctx && this.sfxGain) && this.ctx!.state === 'running';
  }

  private startMusicLoop(): void {
    if (this.musicTimerId !== null || typeof window === 'undefined') return;
    this.beatStep = 0;
    this.musicTimerId = window.setInterval(() => {
      if (this.phase !== 'playing' || this.muted || this.musicVolume <= 0.01) return;
      if (!this.ctx || !this.musicGain || this.ctx.state !== 'running') return;
      this.scheduleBeatStep(this.beatStep);
      this.beatStep = (this.beatStep + 1) % 16;
    }, 145);
  }

  private stopMusicLoop(): void {
    if (this.musicTimerId !== null) {
      window.clearInterval(this.musicTimerId);
      this.musicTimerId = null;
    }
  }

  private scheduleBeatStep(step: number): void {
    if (!this.ctx || !this.musicGain) return;
    const now = this.ctx.currentTime;

    // Warm tribal hand-drum kick on downbeats
    if (step % 4 === 0 || step === 14) {
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(step % 4 === 0 ? 112 : 148, now);
      osc.frequency.exponentialRampToValueAtTime(48, now + 0.095);

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(step % 4 === 0 ? 0.08 : 0.045, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.11);

      osc.connect(g);
      g.connect(this.musicGain);
      osc.start(now);
      osc.stop(now + 0.12);
    }

    // Light canyon shaker on off-beats
    if (this.noiseBuffer && (step % 2 === 1 || step === 0)) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;

      const hp = this.ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = step % 4 === 2 ? 4200 : 5400;

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(step % 2 === 1 ? 0.018 : 0.012, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.038);

      src.connect(hp);
      hp.connect(g);
      g.connect(this.musicGain);
      src.start(now, Math.random() * 1.4, 0.045);
    }

    // Plucked sunstone bassline
    const bassFreq = BASS_PATTERN[step % BASS_PATTERN.length];
    if (bassFreq > 0) {
      const osc = this.ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(bassFreq, now);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.055, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      osc.connect(g);
      g.connect(this.musicGain);
      osc.start(now);
      osc.stop(now + 0.2);
    }

    // Gentle sunlit marimba/pentatonic motif (speeds up subtly via brightness)
    const noteIdx = MELODY_PATTERN[step];
    if (noteIdx >= 0) {
      const freq = PENTATONIC_SCALE[noteIdx];
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.028 + this.speedRatio * 0.014, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      osc.connect(g);
      g.connect(this.musicGain);
      osc.start(now);
      osc.stop(now + 0.18);
    }
  }

  // --- CORE MOVEMENT & INTERACTION SOUNDS (Upgraded) ---

  public playFootstep(stepIndex: number): void {
    if (!this.canPlaySfx() || !this.noiseBuffer) return;
    const now = this.ctx!.currentTime;
    const src = this.ctx!.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx!.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = stepIndex % 2 === 0 ? 540 : 460;
    filter.Q.value = 1.2;

    const gain = this.ctx!.createGain();
    gain.gain.setValueAtTime(0.055, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain!);
    src.start(now, Math.random() * 1.2, 0.065);

    // Subtle stone heel thump
    const thump = this.ctx!.createOscillator();
    thump.type = 'sine';
    thump.frequency.setValueAtTime(stepIndex % 2 === 0 ? 96 : 86, now);
    thump.frequency.exponentialRampToValueAtTime(42, now + 0.04);
    const tGain = this.ctx!.createGain();
    tGain.gain.setValueAtTime(0.032, now);
    tGain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
    thump.connect(tGain);
    tGain.connect(this.sfxGain!);
    thump.start(now);
    thump.stop(now + 0.05);
  }

  public playLaneShift(): void {
    if (!this.canPlaySfx() || !this.noiseBuffer) return;
    const now = this.ctx!.currentTime;
    const src = this.ctx!.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx!.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(420, now);
    filter.frequency.exponentialRampToValueAtTime(1240, now + 0.085);
    filter.Q.value = 1.6;

    const gain = this.ctx!.createGain();
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain!);
    src.start(now, 0.2, 0.11);
  }

  public playJump(): void {
    if (!this.canPlaySfx()) return;
    const now = this.ctx!.currentTime;
    const osc = this.ctx!.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(165, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.13);

    const gain = this.ctx!.createGain();
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);

    osc.connect(gain);
    gain.connect(this.sfxGain!);
    osc.start(now);
    osc.stop(now + 0.17);
  }

  public playLand(): void {
    if (!this.canPlaySfx()) return;
    const now = this.ctx!.currentTime;
    const osc = this.ctx!.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(132, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.095);

    const gain = this.ctx!.createGain();
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.115);

    osc.connect(gain);
    gain.connect(this.sfxGain!);
    osc.start(now);
    osc.stop(now + 0.12);

    if (this.noiseBuffer) {
      const src = this.ctx!.createBufferSource();
      src.buffer = this.noiseBuffer;
      const lp = this.ctx!.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 680;
      const nGain = this.ctx!.createGain();
      nGain.gain.setValueAtTime(0.06, now);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
      src.connect(lp);
      lp.connect(nGain);
      nGain.connect(this.sfxGain!);
      src.start(now, 0.4, 0.08);
    }
  }

  public playSlide(): void {
    if (!this.canPlaySfx() || !this.noiseBuffer) return;
    const now = this.ctx!.currentTime;
    const src = this.ctx!.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx!.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1060, now);
    filter.frequency.exponentialRampToValueAtTime(310, now + 0.28);
    filter.Q.value = 1.1;

    const gain = this.ctx!.createGain();
    gain.gain.setValueAtTime(0.095, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.31);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain!);
    src.start(now, 0.3, 0.32);
  }

  public playCoin(): void {
    if (!this.canPlaySfx()) return;
    const now = this.ctx!.currentTime;
    if (now - this.lastCoinTime < 0.78) {
      this.coinPitchStep = Math.min(8, this.coinPitchStep + 1);
    } else {
      this.coinPitchStep = 0;
    }
    this.lastCoinTime = now;

    // Pentatonic ascending temple coin bell with airy sparkle overtone
    const semitones = [0, 2, 4, 7, 9, 12, 14, 16, 19];
    const baseFreq = 680 * Math.pow(2, semitones[this.coinPitchStep] / 12);

    const osc = this.ctx!.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.setValueAtTime(baseFreq * 1.5, now + 0.042);

    const shimmer = this.ctx!.createOscillator();
    shimmer.type = 'triangle';
    shimmer.frequency.setValueAtTime(baseFreq * 2, now + 0.02);

    const gain = this.ctx!.createGain();
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.23);

    const sGain = this.ctx!.createGain();
    sGain.gain.setValueAtTime(0.032, now + 0.02);
    sGain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);

    osc.connect(gain);
    gain.connect(this.sfxGain!);
    shimmer.connect(sGain);
    sGain.connect(this.sfxGain!);

    osc.start(now);
    osc.stop(now + 0.24);
    shimmer.start(now + 0.02);
    shimmer.stop(now + 0.17);
  }

  public playPowerUp(type: PowerUpType = 'shield'): void {
    if (!this.canPlaySfx()) return;
    const now = this.ctx!.currentTime;

    if (type === 'speed') {
      // Turbo turbine rising sweep + bright chime
      const osc = this.ctx!.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(220, now);
      osc.frequency.exponentialRampToValueAtTime(1180, now + 0.26);
      const lp = this.ctx!.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(1800, now);
      const g = this.ctx!.createGain();
      g.gain.setValueAtTime(0.095, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
      osc.connect(lp);
      lp.connect(g);
      g.connect(this.sfxGain!);
      osc.start(now);
      osc.stop(now + 0.35);
      return;
    }

    if (type === 'magnet') {
      // Resonant magnetic hum sweep
      [330, 495, 660, 990].forEach((freq, i) => {
        const t = now + i * 0.045;
        const osc = this.ctx!.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, t);
        osc.frequency.exponentialRampToValueAtTime(freq * 1.18, t + 0.16);
        const g = this.ctx!.createGain();
        g.gain.setValueAtTime(0.09, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
        osc.connect(g);
        g.connect(this.sfxGain!);
        osc.start(t);
        osc.stop(t + 0.26);
      });
      return;
    }

    // Shield (jade crystal chord) or Double (golden double-bell fanfare)
    const notes = type === 'double' ? [587.33, 739.99, 880, 1174.66] : [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => {
      const t = now + i * 0.055;
      const osc = this.ctx!.createOscillator();
      osc.type = type === 'double' ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      const gain = this.ctx!.createGain();
      gain.gain.setValueAtTime(0.105, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.34);
      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(t);
      osc.stop(t + 0.36);
    });
  }

  public playShieldBreak(): void {
    if (!this.canPlaySfx()) return;
    const now = this.ctx!.currentTime;
    [920, 640, 410].forEach((freq, i) => {
      const t = now + i * 0.038;
      const osc = this.ctx!.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.45, t + 0.14);
      const gain = this.ctx!.createGain();
      gain.gain.setValueAtTime(0.08, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(t);
      osc.stop(t + 0.17);
    });
  }

  public playCrash(): void {
    if (!this.canPlaySfx()) return;
    const now = this.ctx!.currentTime;

    const osc = this.ctx!.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(148, now);
    osc.frequency.exponentialRampToValueAtTime(32, now + 0.38);

    const oscGain = this.ctx!.createGain();
    oscGain.gain.setValueAtTime(0.22, now);
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);

    osc.connect(oscGain);
    oscGain.connect(this.sfxGain!);
    osc.start(now);
    osc.stop(now + 0.42);

    if (this.noiseBuffer) {
      const src = this.ctx!.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = this.ctx!.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 640;
      const nGain = this.ctx!.createGain();
      nGain.gain.setValueAtTime(0.18, now);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
      src.connect(filter);
      filter.connect(nGain);
      nGain.connect(this.sfxGain!);
      src.start(now, 0.1, 0.32);
    }
  }

  public playMilestone(): void {
    if (!this.canPlaySfx()) return;
    const now = this.ctx!.currentTime;
    const chord = [440, 554.37, 659.25, 880];
    chord.forEach((f, idx) => {
      const t = now + idx * 0.055;
      const osc = this.ctx!.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, t);
      const gain = this.ctx!.createGain();
      gain.gain.setValueAtTime(0.085, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.46);
      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(t);
      osc.stop(t + 0.48);
    });
  }

  // --- 7 NEW SOUNDS ---

  /** 1) Close dodge / near-miss Doppler whoosh + tension ping */
  public playNearMiss(): void {
    if (!this.canPlaySfx()) return;
    const now = this.ctx!.currentTime;

    if (this.noiseBuffer) {
      const src = this.ctx!.createBufferSource();
      src.buffer = this.noiseBuffer;
      const bp = this.ctx!.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1600, now);
      bp.frequency.exponentialRampToValueAtTime(520, now + 0.14);
      bp.Q.value = 2.4;
      const g = this.ctx!.createGain();
      g.gain.setValueAtTime(0.095, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      src.connect(bp);
      bp.connect(g);
      g.connect(this.sfxGain!);
      src.start(now, 0.5, 0.16);
    }

    const ping = this.ctx!.createOscillator();
    ping.type = 'sine';
    ping.frequency.setValueAtTime(880, now);
    ping.frequency.exponentialRampToValueAtTime(1180, now + 0.09);
    const pg = this.ctx!.createGain();
    pg.gain.setValueAtTime(0.045, now);
    pg.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    ping.connect(pg);
    pg.connect(this.sfxGain!);
    ping.start(now);
    ping.stop(now + 0.12);
  }

  /** 2) Heroic temple brass/gong chord on Run Start */
  public playStartRun(): void {
    if (!this.canPlaySfx()) return;
    const now = this.ctx!.currentTime;
    [293.66, 440, 587.33].forEach((freq, i) => {
      const t = now + i * 0.04;
      const osc = this.ctx!.createOscillator();
      osc.type = i === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, t);
      const g = this.ctx!.createGain();
      g.gain.setValueAtTime(0.11 - i * 0.015, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.55);
      osc.connect(g);
      g.connect(this.sfxGain!);
      osc.start(t);
      osc.stop(t + 0.58);
    });
  }

  /** 3) Stone/timber shatter + energy burst when smashing obstacles with Speed Boost */
  public playObstacleSmash(): void {
    if (!this.canPlaySfx()) return;
    const now = this.ctx!.currentTime;

    const punch = this.ctx!.createOscillator();
    punch.type = 'square';
    punch.frequency.setValueAtTime(195, now);
    punch.frequency.exponentialRampToValueAtTime(52, now + 0.16);
    const lp = this.ctx!.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 920;
    const pg = this.ctx!.createGain();
    pg.gain.setValueAtTime(0.14, now);
    pg.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    punch.connect(lp);
    lp.connect(pg);
    pg.connect(this.sfxGain!);
    punch.start(now);
    punch.stop(now + 0.2);

    if (this.noiseBuffer) {
      const src = this.ctx!.createBufferSource();
      src.buffer = this.noiseBuffer;
      const bp = this.ctx!.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1100, now);
      bp.Q.value = 0.8;
      const ng = this.ctx!.createGain();
      ng.gain.setValueAtTime(0.18, now);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      src.connect(bp);
      bp.connect(ng);
      ng.connect(this.sfxGain!);
      src.start(now, 0.25, 0.26);
    }

    const zap = this.ctx!.createOscillator();
    zap.type = 'triangle';
    zap.frequency.setValueAtTime(760, now + 0.02);
    zap.frequency.exponentialRampToValueAtTime(1420, now + 0.12);
    const zg = this.ctx!.createGain();
    zg.gain.setValueAtTime(0.06, now + 0.02);
    zg.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    zap.connect(zg);
    zg.connect(this.sfxGain!);
    zap.start(now + 0.02);
    zap.stop(now + 0.15);
  }

  /** 4) Dramatic canyon fall whistle when dropping into a chasm gap */
  public playChasmFall(): void {
    if (!this.canPlaySfx()) return;
    const now = this.ctx!.currentTime;
    const whistle = this.ctx!.createOscillator();
    whistle.type = 'sine';
    whistle.frequency.setValueAtTime(560, now);
    whistle.frequency.exponentialRampToValueAtTime(115, now + 0.62);
    const g = this.ctx!.createGain();
    g.gain.setValueAtTime(0.13, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.65);
    whistle.connect(g);
    g.connect(this.sfxGain!);
    whistle.start(now);
    whistle.stop(now + 0.68);
  }

  /** 5) Celebratory ascending arpeggio fanfare for New Personal Best */
  public playNewBest(): void {
    if (!this.canPlaySfx()) return;
    const now = this.ctx!.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((freq, i) => {
      const t = now + i * 0.075;
      const osc = this.ctx!.createOscillator();
      osc.type = i === notes.length - 1 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, t);
      const g = this.ctx!.createGain();
      g.gain.setValueAtTime(0.11, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.52);
      osc.connect(g);
      g.connect(this.sfxGain!);
      osc.start(t);
      osc.stop(t + 0.55);
    });
  }

  /** 6) Crisp tactile marimba click for UI buttons & character customization */
  public playUiClick(): void {
    if (!this.canPlaySfx()) return;
    const now = this.ctx!.currentTime;
    const osc = this.ctx!.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(620, now);
    osc.frequency.exponentialRampToValueAtTime(920, now + 0.045);
    const g = this.ctx!.createGain();
    g.gain.setValueAtTime(0.065, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    osc.connect(g);
    g.connect(this.sfxGain!);
    osc.start(now);
    osc.stop(now + 0.07);
  }

  /** 7) Soft two-tone chime on Pause / Resume */
  public playPause(paused: boolean): void {
    if (!this.canPlaySfx()) return;
    const now = this.ctx!.currentTime;
    const pair = paused ? [523.25, 392.0] : [392.0, 523.25];
    pair.forEach((freq, i) => {
      const t = now + i * 0.06;
      const osc = this.ctx!.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      const g = this.ctx!.createGain();
      g.gain.setValueAtTime(0.075, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      osc.connect(g);
      g.connect(this.sfxGain!);
      osc.start(t);
      osc.stop(t + 0.18);
    });
  }

  public dispose(): void {
    this.stopMusicLoop();
    if (this.ctx) {
      void this.ctx.close().catch(() => {});
      this.ctx = null;
    }
    this.compressor = null;
    this.masterGain = null;
    this.sfxGain = null;
    this.musicGain = null;
    this.ambientGain = null;
    this.ambientFilter = null;
    this.noiseBuffer = null;
  }
}
