/**
 * Procedural Wizard Chess Gothic Audio Engine
 * Real-time Web Audio API synthesis for zero latency, zero network overhead,
 * and 100% offline reliability.
 */

class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private ambientGain: GainNode | null = null;
  private isMuted: boolean = false;
  private ambientActive: boolean = false;
  private ambientOscillators: (OscillatorNode | AudioBufferSourceNode)[] = [];
  private ambientFilter: BiquadFilterNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  constructor() {
    // AudioContext will be initialized on first user gesture
    const savedMute = localStorage.getItem('wizard_chess_sound_muted');
    if (savedMute !== null) {
      this.isMuted = savedMute === 'true';
    }
  }

  private initContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(this.isMuted ? 0 : 0.85, this.ctx.currentTime);
      this.masterGain.connect(this.ctx.destination);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.setValueAtTime(1.0, this.ctx.currentTime);
      this.sfxGain.connect(this.masterGain);

      this.ambientGain = this.ctx.createGain();
      this.ambientGain.gain.setValueAtTime(0.28, this.ctx.currentTime);
      this.ambientGain.connect(this.masterGain);

      this.generateNoiseBuffer();
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }

    return this.ctx;
  }

  private generateNoiseBuffer() {
    if (!this.ctx) return;
    const bufferSize = this.ctx.sampleRate * 2;
    this.noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const output = this.noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      output[i] = Math.random() * 2 - 1;
    }
  }

  public ensureAudio() {
    this.initContext();
  }

  public toggleMute(): boolean {
    const ctx = this.initContext();
    this.isMuted = !this.isMuted;
    localStorage.setItem('wizard_chess_sound_muted', String(this.isMuted));
    if (ctx && this.masterGain) {
      const targetGain = this.isMuted ? 0 : 0.85;
      this.masterGain.gain.cancelScheduledValues(ctx.currentTime);
      this.masterGain.gain.setTargetAtTime(targetGain, ctx.currentTime, 0.05);
    }
    return this.isMuted;
  }

  public getMuted(): boolean {
    return this.isMuted;
  }

  // =========================================================================
  // SFX 1: Piece Selection (Mystical arcane crystal tap)
  // =========================================================================
  public playPieceSelect() {
    const ctx = this.initContext();
    if (!ctx || !this.sfxGain || this.isMuted) return;

    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(784, t); // G5
    osc.frequency.exponentialRampToValueAtTime(1175, t + 0.08); // D6

    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(988, t);
    filter.Q.setValueAtTime(3.5, t);

    gain.gain.setValueAtTime(0.22, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);

    osc.start(t);
    osc.stop(t + 0.24);
  }

  // =========================================================================
  // SFX 2: Piece Slide across stone altar (Heavy marble friction)
  // =========================================================================
  public playMoveSlide(duration: number = 0.6) {
    const ctx = this.initContext();
    if (!ctx || !this.sfxGain || this.isMuted || !this.noiseBuffer) return;

    const t = ctx.currentTime;
    const noise = ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(320, t);
    filter.frequency.linearRampToValueAtTime(520, t + duration * 0.4);
    filter.frequency.linearRampToValueAtTime(260, t + duration);
    filter.Q.setValueAtTime(2.8, t);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.01, t);
    gain.gain.linearRampToValueAtTime(0.18, t + 0.06);
    gain.gain.linearRampToValueAtTime(0.12, t + duration * 0.7);
    gain.gain.exponentialRampToValueAtTime(0.001, t + duration);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);

    noise.start(t);
    noise.stop(t + duration + 0.05);
  }

  // =========================================================================
  // SFX 3: Piece Land / Place on Altar Tile (Deep stone impact thud)
  // =========================================================================
  public playPieceLand() {
    const ctx = this.initContext();
    if (!ctx || !this.sfxGain || this.isMuted) return;

    const t = ctx.currentTime;

    // Bass stone body resonance
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(145, t);
    osc.frequency.exponentialRampToValueAtTime(42, t + 0.22);

    gain.gain.setValueAtTime(0.45, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.26);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.28);

    // Marble tile slap transient
    if (this.noiseBuffer) {
      const slap = ctx.createBufferSource();
      slap.buffer = this.noiseBuffer;
      const slapFilter = ctx.createBiquadFilter();
      slapFilter.type = 'lowpass';
      slapFilter.frequency.setValueAtTime(800, t);
      slapFilter.frequency.exponentialRampToValueAtTime(120, t + 0.08);

      const slapGain = ctx.createGain();
      slapGain.gain.setValueAtTime(0.35, t);
      slapGain.gain.exponentialRampToValueAtTime(0.001, t + 0.09);

      slap.connect(slapFilter);
      slapFilter.connect(slapGain);
      slapGain.connect(this.sfxGain);
      slap.start(t);
      slap.stop(t + 0.1);
    }
  }

  // =========================================================================
  // SFX 4: Attack Whoosh (Blade/weapon cleaving the air)
  // =========================================================================
  public playAttackSlash() {
    const ctx = this.initContext();
    if (!ctx || !this.sfxGain || this.isMuted || !this.noiseBuffer) return;

    const t = ctx.currentTime;
    const noise = ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1400, t);
    filter.frequency.exponentialRampToValueAtTime(280, t + 0.22);
    filter.Q.setValueAtTime(3.2, t);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.01, t);
    gain.gain.linearRampToValueAtTime(0.42, t + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.26);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);

    noise.start(t);
    noise.stop(t + 0.28);
  }

  // =========================================================================
  // SFX 5: Melee Strike Impact (Physical weapon strikes statue)
  // =========================================================================
  public playMeleeHit() {
    const ctx = this.initContext();
    if (!ctx || !this.sfxGain || this.isMuted) return;

    const t = ctx.currentTime;

    // Metallic / Stone Clang
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const hitGain = ctx.createGain();

    osc1.type = 'sawtooth';
    osc1.frequency.setValueAtTime(380, t);
    osc1.frequency.exponentialRampToValueAtTime(95, t + 0.18);

    osc2.type = 'square';
    osc2.frequency.setValueAtTime(590, t);
    osc2.frequency.exponentialRampToValueAtTime(140, t + 0.15);

    hitGain.gain.setValueAtTime(0.5, t);
    hitGain.gain.exponentialRampToValueAtTime(0.001, t + 0.24);

    osc1.connect(hitGain);
    osc2.connect(hitGain);
    hitGain.connect(this.sfxGain);

    osc1.start(t);
    osc2.start(t);
    osc1.stop(t + 0.25);
    osc2.stop(t + 0.25);
  }

  // =========================================================================
  // SFX 6: Stone Shatter Burst (Full statue destruction into rock debris)
  // =========================================================================
  public playStoneShatter() {
    const ctx = this.initContext();
    if (!ctx || !this.sfxGain || this.isMuted) return;

    const t = ctx.currentTime;

    // Sub-bass detonation punch
    const subOsc = ctx.createOscillator();
    const subGain = ctx.createGain();
    subOsc.type = 'sine';
    subOsc.frequency.setValueAtTime(110, t);
    subOsc.frequency.exponentialRampToValueAtTime(32, t + 0.45);

    subGain.gain.setValueAtTime(0.7, t);
    subGain.gain.exponentialRampToValueAtTime(0.001, t + 0.5);

    subOsc.connect(subGain);
    subGain.connect(this.sfxGain);
    subOsc.start(t);
    subOsc.stop(t + 0.52);

    // Explosive shattering noise & debris crackles
    if (this.noiseBuffer) {
      const noise = ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1800, t);
      filter.frequency.exponentialRampToValueAtTime(300, t + 0.5);
      filter.Q.setValueAtTime(1.5, t);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.65, t);
      gain.gain.exponentialRampToValueAtTime(0.01, t + 0.48);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.7);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(this.sfxGain);

      noise.start(t);
      noise.stop(t + 0.75);

      // Debris gravel scattering rattles (staggered delay)
      for (let i = 0; i < 4; i++) {
        const rattleDelay = 0.08 + i * 0.06;
        const rattle = ctx.createBufferSource();
        rattle.buffer = this.noiseBuffer;

        const rFilter = ctx.createBiquadFilter();
        rFilter.type = 'highpass';
        rFilter.frequency.setValueAtTime(1200 + i * 400, t + rattleDelay);

        const rGain = ctx.createGain();
        rGain.gain.setValueAtTime(0.001, t);
        rGain.gain.setValueAtTime(0.25 - i * 0.04, t + rattleDelay);
        rGain.gain.exponentialRampToValueAtTime(0.001, t + rattleDelay + 0.08);

        rattle.connect(rFilter);
        rFilter.connect(rGain);
        rGain.connect(this.sfxGain);

        rattle.start(t + rattleDelay);
        rattle.stop(t + rattleDelay + 0.1);
      }
    }
  }

  // =========================================================================
  // SFX 7: Check Alert (Ominous brass bell tone)
  // =========================================================================
  public playCheckWarning() {
    const ctx = this.initContext();
    if (!ctx || !this.sfxGain || this.isMuted) return;

    const t = ctx.currentTime;
    const freqs = [220, 261.63, 311.13]; // A3, C4, Eb4 (diminished triad tension)

    freqs.forEach((freq, idx) => {
      if (!ctx || !this.sfxGain) return;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, t + idx * 0.04);

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(650, t);
      filter.frequency.exponentialRampToValueAtTime(200, t + 0.7);

      gain.gain.setValueAtTime(0.2, t + idx * 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.75);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.sfxGain);

      osc.start(t + idx * 0.04);
      osc.stop(t + 0.8);
    });
  }

  // =========================================================================
  // SFX 8: King Impact / Fall (Heavy Royal Statue crash)
  // =========================================================================
  public playKingImpact() {
    const ctx = this.initContext();
    if (!ctx || !this.sfxGain || this.isMuted) return;

    const t = ctx.currentTime;

    // Deep earthquake rumble
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(95, t);
    osc.frequency.exponentialRampToValueAtTime(28, t + 0.6);

    gain.gain.setValueAtTime(0.8, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.75);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.8);

    this.playStoneShatter();
  }

  // =========================================================================
  // SFX 9: Checkmate Cathedral Bells (Sanctum Judgment Carillon)
  // =========================================================================
  public playCheckmateDoom() {
    const ctx = this.initContext();
    if (!ctx || !this.sfxGain || this.isMuted) return;

    const t = ctx.currentTime;
    // Deep cathedral bronze bell frequencies
    const bellPitches = [110, 164.81, 220, 329.63]; // A2, E3, A3, E4

    bellPitches.forEach((f, i) => {
      if (!ctx || !this.sfxGain) return;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, t);

      // Bell decay envelope
      gain.gain.setValueAtTime(0.35 / (i + 1), t);
      gain.gain.exponentialRampToValueAtTime(0.0005, t + 2.8);

      osc.connect(gain);
      gain.connect(this.sfxGain);

      osc.start(t);
      osc.stop(t + 3.0);
    });
  }

  // =========================================================================
  // Ambient Gothic Cathedral Atmosphere (Wind, cauldrons, cathedral choir drone)
  // =========================================================================
  public toggleAmbient(): boolean {
    const ctx = this.initContext();
    if (!ctx || !this.ambientGain) return false;

    this.ambientActive = !this.ambientActive;
    if (this.ambientActive) {
      this.startAmbient();
    } else {
      this.stopAmbient();
    }
    return this.ambientActive;
  }

  public isAmbientPlaying(): boolean {
    return this.ambientActive;
  }

  private startAmbient() {
    const ctx = this.initContext();
    if (!ctx || !this.ambientGain || !this.noiseBuffer) return;

    this.stopAmbient();

    const t = ctx.currentTime;

    // 1. Warm crackling hearth / brazier cauldrons noise
    const noiseSource = ctx.createBufferSource();
    noiseSource.buffer = this.noiseBuffer;
    noiseSource.loop = true;

    const noiseFilter = ctx.createBiquadFilter();
    noiseFilter.type = 'bandpass';
    noiseFilter.frequency.setValueAtTime(450, t);
    noiseFilter.Q.setValueAtTime(1.8, t);

    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.08, t);

    noiseSource.connect(noiseFilter);
    noiseFilter.connect(noiseGain);
    noiseGain.connect(this.ambientGain);
    noiseSource.start();
    this.ambientOscillators.push(noiseSource);

    // 2. Deep cathedral resonant organ/choir 55Hz & 110Hz pedal drone
    const droneFreqs = [55, 110, 165];
    droneFreqs.forEach((freq, idx) => {
      if (!ctx || !this.ambientGain) return;
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);

      const dFilter = ctx.createBiquadFilter();
      dFilter.type = 'lowpass';
      dFilter.frequency.setValueAtTime(260, t);

      const dGain = ctx.createGain();
      dGain.gain.setValueAtTime(0.04 / (idx + 1), t);

      osc.connect(dFilter);
      dFilter.connect(dGain);
      dGain.connect(this.ambientGain);
      osc.start();
      this.ambientOscillators.push(osc);
    });
  }

  private stopAmbient() {
    this.ambientOscillators.forEach((osc) => {
      try {
        osc.stop();
        osc.disconnect();
      } catch (e) {}
    });
    this.ambientOscillators = [];
  }
}

export const soundEngine = new SoundEngine();

// Attach globally for access from wizardChessEngine.js if needed
if (typeof window !== 'undefined') {
  (window as unknown as { wizardChessSound?: SoundEngine }).wizardChessSound = soundEngine;
}
