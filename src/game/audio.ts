export class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    if (!this.muted) {
      this.tone(660, 0.06, 'triangle', 0.04);
    }
    return this.muted;
  }

  public unlock(): void {
    if (this.muted) return;
    try {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (AudioCtx) {
          this.ctx = new AudioCtx();
        }
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
    } catch {
      // Ignore audio errors in restricted contexts
    }
  }

  private getContext(): AudioContext | null {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return null;
    return this.ctx;
  }

  private tone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    volume = 0.04,
    endFreq?: number,
    delay = 0
  ): void {
    const ctx = this.getContext();
    if (!ctx) return;
    try {
      const t0 = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      if (endFreq !== undefined) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t0 + duration);
      }
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(volume, t0 + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + duration + 0.02);
    } catch {
      // Ignore transient Web Audio failures
    }
  }

  private vary(base: number, pct = 0.08): number {
    return base * (1 + (Math.random() * 2 - 1) * pct);
  }

  public playStart(): void {
    this.tone(420, 0.09, 'triangle', 0.045, 640);
    this.tone(640, 0.14, 'triangle', 0.04, 880, 0.07);
  }

  public playShot(): void {
    this.tone(this.vary(520, 0.07), 0.045, 'triangle', 0.012, 240);
  }

  public playAsteroidHit(): void {
    this.tone(this.vary(240, 0.1), 0.045, 'square', 0.016, 110);
  }

  public playAsteroidBreak(heavy: boolean): void {
    const base = heavy ? 160 : 230;
    this.tone(this.vary(base, 0.1), heavy ? 0.16 : 0.11, 'sawtooth', heavy ? 0.036 : 0.025, 58);
    this.tone(this.vary(base * 1.6, 0.12), 0.07, 'triangle', 0.018, 95);
  }

  public playPickup(isShield = false): void {
    if (isShield) {
      this.tone(620, 0.1, 'sine', 0.04, 980);
      this.tone(980, 0.14, 'triangle', 0.035, 1320, 0.07);
    } else {
      this.tone(this.vary(820, 0.06), 0.08, 'sine', 0.028, 1240);
    }
  }

  public playBossWarning(): void {
    this.tone(135, 0.24, 'sawtooth', 0.04, 92, 0);
    this.tone(110, 0.28, 'sawtooth', 0.042, 74, 0.22);
  }

  public playBossTelegraph(): void {
    this.tone(240, 0.26, 'sine', 0.024, 540);
  }

  public playBossShot(): void {
    this.tone(this.vary(190, 0.08), 0.11, 'sawtooth', 0.028, 72);
  }

  public playBossDefeated(): void {
    this.tone(220, 0.24, 'sawtooth', 0.05, 55, 0);
    this.tone(520, 0.16, 'triangle', 0.045, 780, 0.12);
    this.tone(780, 0.2, 'triangle', 0.045, 1040, 0.24);
    this.tone(1040, 0.34, 'sine', 0.05, 1320, 0.36);
  }

  public playUpgradeSelect(): void {
    this.tone(523, 0.09, 'triangle', 0.045, 659, 0);
    this.tone(659, 0.11, 'triangle', 0.045, 784, 0.07);
    this.tone(784, 0.18, 'sine', 0.045, 1046, 0.14);
  }

  public playShieldDeflect(): void {
    this.tone(480, 0.16, 'sine', 0.055, 180);
    this.tone(920, 0.1, 'triangle', 0.03, 420);
  }

  public playPlayerHit(): void {
    this.tone(160, 0.24, 'sawtooth', 0.06, 48);
    this.tone(95, 0.28, 'square', 0.035, 36);
  }

  public playGameOver(): void {
    this.tone(260, 0.2, 'sawtooth', 0.048, 175, 0);
    this.tone(175, 0.24, 'sawtooth', 0.048, 110, 0.16);
    this.tone(110, 0.42, 'sawtooth', 0.052, 48, 0.34);
  }

  public playPause(): void {
    this.tone(360, 0.06, 'triangle', 0.025, 280);
  }
}
