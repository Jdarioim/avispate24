/* ==========================================================================
   MOTOR DE AUDIO SINTETIZADO (WEB AUDIO API - CERO ARCHIVOS EXTERNOS)
   ========================================================================== */

type WebkitWindow = Window & {
  webkitAudioContext?: typeof AudioContext;
};

const VINYL_CHORDS: readonly (readonly number[])[] = [
  [349.23, 440.0, 523.25, 659.25], // Fmaj7
  [329.63, 392.0, 493.88, 587.33], // Em7
  [293.66, 349.23, 440.0, 523.25], // Dm7
  [261.63, 329.63, 392.0, 493.88], // Cmaj7
];

const VINYL_MELODY: readonly number[] = [
  880, 783.99, 659.25, 783.99, 659.25, 587.33, 523.25, 659.25,
];

class SoundEngineService {
  private ctx: AudioContext | null = null;
  private enabled = true;
  private vinylTimer: ReturnType<typeof setInterval> | null = null;
  private vinylStep = 0;

  private ensureContext(): AudioContext | null {
    try {
      if (!this.ctx) {
        const AudioCtx =
          window.AudioContext || (window as WebkitWindow).webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    volume = 0.08,
    delay = 0
  ): void {
    if (!this.enabled) return;
    const c = this.ensureContext();
    if (!c) return;

    try {
      const now = c.currentTime + delay;
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(volume, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      osc.connect(gain);
      gain.connect(c.destination);
      osc.start(now);
      osc.stop(now + duration + 0.05);
    } catch {
      // Silenciar fallos de autoplay del navegador
    }
  }

  /** Campanita mágica al abrir una puerta o el sobre */
  public playChime(): void {
    this.playTone(587.33, 0.55, 'sine', 0.07, 0);
    this.playTone(880.0, 0.65, 'triangle', 0.055, 0.08);
    this.playTone(1174.66, 0.85, 'sine', 0.05, 0.16);
  }

  /** Brillo festivo al ganar el raspa y gana o abrir el gran final */
  public playWinSparkle(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((n, idx) =>
      this.playTone(n, 0.55, 'triangle', 0.065, idx * 0.065)
    );
  }

  /** Sonido suave de papel / sello de cera / giro polaroid */
  public playPaperClick(): void {
    if (!this.enabled) return;
    const c = this.ensureContext();
    if (!c) return;

    try {
      const bufferSize = Math.floor(c.sampleRate * 0.09);
      const buffer = c.createBuffer(1, bufferSize, c.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.35));
      }

      const noise = c.createBufferSource();
      noise.buffer = buffer;

      const filter = c.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 1400;

      const gain = c.createGain();
      gain.gain.value = 0.09;

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(c.destination);
      noise.start();
    } catch {
      // Silenciar si Web Audio está bloqueado
    }
  }

  /** Toque de madera suave para puerta bloqueada */
  public playLockedKnock(): void {
    this.playTone(160, 0.12, 'triangle', 0.08, 0);
    this.playTone(125, 0.14, 'triangle', 0.06, 0.08);
  }

  /** Melodía lo-fi / caja musical cálida para el Día 3 (Vinilo) */
  public startVinylMusic(onBeat?: (step: number) => void): void {
    this.stopVinylMusic();
    this.ensureContext();
    this.vinylStep = 0;

    const triggerStep = () => {
      const chordIdx = Math.floor(this.vinylStep / 2) % VINYL_CHORDS.length;
      if (this.vinylStep % 2 === 0) {
        VINYL_CHORDS[chordIdx].forEach((freq, i) => {
          this.playTone(freq, 1.5, 'sine', 0.032, i * 0.04);
        });
      }
      const melFreq = VINYL_MELODY[this.vinylStep % VINYL_MELODY.length];
      this.playTone(melFreq, 0.75, 'triangle', 0.035, 0.18);
      if (onBeat) onBeat(this.vinylStep);
      this.vinylStep++;
    };

    triggerStep();
    this.vinylTimer = setInterval(triggerStep, 920);
  }

  public stopVinylMusic(): void {
    if (this.vinylTimer) {
      clearInterval(this.vinylTimer);
      this.vinylTimer = null;
    }
  }

  public toggle(): boolean {
    this.enabled = !this.enabled;
    if (!this.enabled) {
      this.stopVinylMusic();
    } else {
      this.playTone(740, 0.25, 'sine', 0.05);
    }
    return this.enabled;
  }

  public isEnabled(): boolean {
    return this.enabled;
  }
}

export const soundEngine = new SoundEngineService();

export function triggerHaptic(pattern: number | number[]): void {
  if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
    try {
      navigator.vibrate(pattern);
    } catch {
      // Ignorar si no soportado
    }
  }
}
