import { SoundEngine } from './audio';
import { ParticlePool } from './particles';
import { renderFrame, type StarDot } from './renderer';
import {
  applyUpgrade,
  circleCircleHit,
  circleRectHit,
  computeAsteroidStats,
  computeBossSpec,
  createBossEntity,
  createInitialPlayerStats,
  generateBossVolley,
  getArenaLayout,
  getAsteroidTier,
  getBossFireCooldown,
  getBossIntervalForNext,
  getMagnetRadius,
  getPlayerFireCooldown,
  getPlayerSpeedFactor,
  getPlayerSpreadOffsets,
  rollUpgradeChoices,
} from './rules';
import type {
  ArenaLayout,
  Asteroid,
  BossEntity,
  BossPreview,
  Bullet,
  EnemyShot,
  EnergyOrb,
  FloatingText,
  GamePhase,
  HudSnapshot,
  PlayerEntity,
  Raider,
  UpgradeDef,
  UpgradeId,
} from './types';

const BEST_SCORE_KEY = 'neonfall-best';

export class NeonFallEngine {
  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  private readonly onHudChange: (snapshot: HudSnapshot) => void;
  private readonly sound = new SoundEngine();
  private readonly particles = new ParticlePool(300);

  private resizeObserver: ResizeObserver | null = null;
  private rafId: number | null = null;
  private lastTime = 0;

  private layout: ArenaLayout = getArenaLayout(1280, 720);
  private dpr = 1;

  private phase: GamePhase = 'title';
  private score = 0;
  private best = 0;
  private newBest = false;
  private elapsed = 0;
  private runElapsed = 0;
  private hitstop = 0;
  private trauma = 0;
  private damageVignette = 0;
  private upgradeFlash = 0;
  private deathDelay = 0;
  private pendingDeath = false;

  private combo = 1;
  private comboTimer = 0;
  private readonly comboDuration = 3.2;

  private spawnTimer = 0.55;
  private orbTimer = 1.6;
  private raiderTimer = 8;
  private stormTimer = 0;
  private stormCooldown = 14;
  private speedBoostTimer = 0;
  private milestoneTier = 0;

  private bossTimer = 15;
  private bossCount = 0;
  private bossDefeated = 0;
  private asteroidsDestroyed = 0;
  private nextEntityId = 1;
  private lastBossReached = 'NONE';

  private bannerText = '';
  private bannerTone: 'cyan' | 'amber' | 'crimson' = 'cyan';
  private bannerTimer = 0;

  private stars: StarDot[] = [];
  private asteroids: Asteroid[] = [];
  private raiders: Raider[] = [];
  private boss: BossEntity | null = null;
  private pendingBoss: BossPreview | null = null;
  private pendingBossNumber = 0;
  private upgradeChoices: UpgradeDef[] = [];

  private bullets: Bullet[] = [];
  private enemyShots: EnemyShot[] = [];
  private orbs: EnergyOrb[] = [];
  private floatingTexts: FloatingText[] = [];

  private player: PlayerEntity;

  private keys = new Set<string>();
  private pointerActive = false;
  private pointerTargetX: number | null = null;

  private lastHudPush = 0;
  private destroyed = false;

  constructor(canvas: HTMLCanvasElement, onHudChange: (snapshot: HudSnapshot) => void) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) throw new Error('Could not acquire 2D canvas context');
    this.ctx = ctx;
    this.onHudChange = onHudChange;

    try {
      this.best = Number(window.localStorage.getItem(BEST_SCORE_KEY) || 0) || 0;
    } catch {
      this.best = 0;
    }

    this.player = this.makeInitialPlayer();
    this.handleResize();
    this.seedAmbientTitleField();
    this.setPhase('title');
    this.bindEvents();
    this.pushHud(true);

    // Honor ?autostart=1 for instant entry
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      this.startRun();
    }

    this.lastTime = performance.now();
    this.rafId = requestAnimationFrame(this.loop);
  }

  private makeInitialPlayer(): PlayerEntity {
    return {
      x: this.layout.laneLeft + this.layout.laneWidth * 0.5,
      y: this.layout.viewHeight - 92,
      vx: 0,
      r: 13,
      bank: 0,
      invulnTimer: 0,
      hitFlash: 0,
      shieldPulse: 0,
      muzzleFlash: 0,
      fireCooldown: 0,
      droneCooldown: 0,
      stats: createInitialPlayerStats(),
    };
  }

  private setPhase(next: GamePhase): void {
    this.phase = next;
    document.body.dataset.state = next;
  }

  private seedAmbientTitleField(): void {
    this.asteroids = [];
    this.raiders = [];
    this.boss = null;
    this.bullets = [];
    this.enemyShots = [];
    this.orbs = [];
    this.floatingTexts = [];
    const { laneLeft, laneWidth, viewHeight } = this.layout;
    for (let i = 0; i < 6; i++) {
      const w = 28 + Math.random() * 32;
      const stats = computeAsteroidStats(i < 4 ? 0 : 400, w, false);
      const side = i % 2 === 0 ? 0 : 1;
      const x =
        side === 0
          ? laneLeft + 18 + Math.random() * Math.max(24, laneWidth * 0.2 - w * 0.5)
          : laneLeft + laneWidth * 0.8 + Math.random() * Math.max(24, laneWidth * 0.16 - w * 0.5);
      this.asteroids.push({
        id: this.nextEntityId++,
        x,
        y: (viewHeight / 6) * i - 30,
        w,
        h: w * (0.76 + Math.random() * 0.28),
        vx: 0,
        vy: 30 + Math.random() * 24,
        rot: Math.random() * Math.PI * 2,
        spin: (Math.random() - 0.5) * 0.8,
        shape: i % 3,
        seed: Math.random(),
        hp: stats.hp,
        maxHp: stats.maxHp,
        kind: stats.kind,
        flash: 0,
        isStorm: false,
        scoreValue: stats.scoreValue,
        koTimer: 0,
      });
    }
  }

  private rebuildStars(): void {
    const W = this.layout.viewWidth;
    const H = this.layout.viewHeight;
    const count = Math.min(180, Math.max(60, Math.floor((W * H) / 7200)));
    const tints = ['#c8e2ff', '#ffffff', '#9dc6ff', '#d8f9ff'];
    this.stars = Array.from({ length: count }, () => {
      const layer = Math.floor(Math.random() * 3); // 0 far, 1 mid, 2 near
      return {
        x: Math.random() * W,
        y: Math.random() * H,
        s: layer === 2 ? 2.1 : layer === 1 ? 1.4 : 0.9,
        a: layer === 2 ? 0.85 : layer === 1 ? 0.55 : 0.3,
        speed: layer === 2 ? 120 : layer === 1 ? 62 : 26,
        layer,
        tint: tints[Math.floor(Math.random() * tints.length)],
      };
    });
  }

  private handleResize = (): void => {
    const parent = this.canvas.parentElement;
    const rect = parent ? parent.getBoundingClientRect() : { width: window.innerWidth, height: window.innerHeight };
    const W = Math.max(320, Math.floor(rect.width));
    const H = Math.max(480, Math.floor(rect.height));
    const prevCenter = this.layout.laneLeft + this.layout.laneWidth * 0.5;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.layout = getArenaLayout(W, H);
    this.canvas.width = Math.round(W * this.dpr);
    this.canvas.height = Math.round(H * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    const newCenter = this.layout.laneLeft + this.layout.laneWidth * 0.5;
    const shift = newCenter - prevCenter;

    if (this.player) {
      this.player.y = Math.max(H - 120, H - 92);
      this.player.x = this.clampPlayerX(this.player.x + shift);
    }
    if (this.boss) {
      this.boss.x = Math.max(
        this.layout.laneLeft + this.boss.w * 0.5 + 12,
        Math.min(this.layout.laneRight - this.boss.w * 0.5 - 12, this.boss.x + shift)
      );
    }
    this.rebuildStars();
  };

  private clampPlayerX(x: number): number {
    const pad = this.player.r + 14;
    return Math.max(this.layout.laneLeft + pad, Math.min(this.layout.laneRight - pad, x));
  }

  private bindEvents(): void {
    this.resizeObserver = new ResizeObserver(this.handleResize);
    if (this.canvas.parentElement) {
      this.resizeObserver.observe(this.canvas.parentElement);
    }
    window.addEventListener('keydown', this.onKeyDown, { passive: false });
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
    document.addEventListener('visibilitychange', this.onVisibilityChange);

    this.canvas.addEventListener('pointerdown', this.onPointerDown);
    this.canvas.addEventListener('pointermove', this.onPointerMove);
    this.canvas.addEventListener('pointerup', this.onPointerUp);
    this.canvas.addEventListener('pointercancel', this.onPointerUp);
  }

  public destroy(): void {
    this.destroyed = true;
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
    this.resizeObserver?.disconnect();
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
    this.canvas.removeEventListener('pointerdown', this.onPointerDown);
    this.canvas.removeEventListener('pointermove', this.onPointerMove);
    this.canvas.removeEventListener('pointerup', this.onPointerUp);
    this.canvas.removeEventListener('pointercancel', this.onPointerUp);
  }

  private clearHeldInputs(): void {
    this.keys.clear();
    this.pointerActive = false;
    this.pointerTargetX = null;
  }

  private onBlur = (): void => {
    this.clearHeldInputs();
  };

  private onVisibilityChange = (): void => {
    if (document.hidden) {
      this.clearHeldInputs();
    }
  };

  private onKeyDown = (e: KeyboardEvent): void => {
    this.sound.unlock();
    const key = e.key;
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' '].includes(key)) {
      e.preventDefault();
    }
    const lower = key.toLowerCase();

    if (lower === 'm') {
      this.toggleMute();
      return;
    }

    if (this.phase === 'title' || this.phase === 'gameover') {
      if ((key === 'Enter' || key === ' ') && !e.repeat) {
        this.startRun();
      }
      return;
    }

    if (this.phase === 'upgrade') {
      if (!e.repeat && (key === '1' || key === '2' || key === '3')) {
        const idx = Number(key) - 1;
        const choice = this.upgradeChoices[idx];
        if (choice) this.selectUpgrade(choice.id);
      }
      return;
    }

    if (!e.repeat && (key === 'Escape' || lower === 'p')) {
      this.togglePause();
      return;
    }

    this.keys.add(lower);
    this.keys.add(key);
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.key);
    this.keys.delete(e.key.toLowerCase());
  };

  private updatePointerTarget(clientX: number): void {
    const rect = this.canvas.getBoundingClientRect();
    const localX = clientX - rect.left;
    this.pointerTargetX = localX;
  }

  private onPointerDown = (e: PointerEvent): void => {
    if (this.phase !== 'playing') return;
    this.sound.unlock();
    this.pointerActive = true;
    try {
      this.canvas.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic pointer events
    }
    this.updatePointerTarget(e.clientX);
  };

  private onPointerMove = (e: PointerEvent): void => {
    if (!this.pointerActive || this.phase !== 'playing') return;
    this.updatePointerTarget(e.clientX);
  };

  private onPointerUp = (): void => {
    this.pointerActive = false;
  };

  public startRun(): void {
    this.sound.playStart();
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    this.clearHeldInputs();

    this.score = 0;
    this.newBest = false;
    this.runElapsed = 0;
    this.hitstop = 0;
    this.trauma = 0;
    this.damageVignette = 0;
    this.upgradeFlash = 0;
    this.deathDelay = 0;
    this.pendingDeath = false;

    this.combo = 1;
    this.comboTimer = 0;

    this.spawnTimer = 0.45;
    this.orbTimer = 1.6;
    this.raiderTimer = 9;
    this.stormTimer = 0;
    this.stormCooldown = 14;
    this.speedBoostTimer = 0;
    this.milestoneTier = 0;

    this.bossCount = 0;
    this.bossDefeated = 0;
    this.asteroidsDestroyed = 0;
    this.bossTimer = getBossIntervalForNext(0);
    this.boss = null;
    this.pendingBoss = null;
    this.pendingBossNumber = 0;
    this.upgradeChoices = [];
    this.lastBossReached = 'NONE';

    this.asteroids = [];
    this.raiders = [];
    this.bullets = [];
    this.enemyShots = [];
    this.orbs = [];
    this.floatingTexts = [];
    this.particles.clear();

    this.player = this.makeInitialPlayer();
    this.showBanner('ENGAGE ASTEROID BELT', 'cyan', 2.1);
    this.setPhase('playing');
    this.lastTime = performance.now();
    this.pushHud(true);
  }

  public togglePause(): void {
    if (this.phase === 'playing') {
      this.clearHeldInputs();
      this.sound.playPause();
      this.setPhase('paused');
      this.pushHud(true);
    } else if (this.phase === 'paused') {
      this.lastTime = performance.now();
      this.sound.playPause();
      this.setPhase('playing');
      this.pushHud(true);
    }
  }

  public returnToTitle(): void {
    this.clearHeldInputs();
    this.seedAmbientTitleField();
    this.pendingBoss = null;
    this.upgradeChoices = [];
    this.pendingDeath = false;
    this.setPhase('title');
    this.pushHud(true);
  }

  public toggleMute(): void {
    this.sound.toggleMute();
    this.pushHud(true);
  }

  private showBanner(text: string, tone: 'cyan' | 'amber' | 'crimson', duration = 2.4): void {
    this.bannerText = text;
    this.bannerTone = tone;
    this.bannerTimer = duration;
  }

  private spawnFloatingText(x: number, y: number, text: string, color: string, scale = 1): void {
    this.floatingTexts.push({
      x,
      y,
      vy: -56,
      text,
      color,
      life: 0.85,
      maxLife: 0.85,
      scale,
    });
    if (this.floatingTexts.length > 26) {
      this.floatingTexts.shift();
    }
  }

  private addTrauma(amount: number): void {
    this.trauma = Math.min(1, this.trauma + amount);
  }

  private triggerBossEncounter(): void {
    const nextNumber = this.bossCount + 1;
    const preview = computeBossSpec(this.score, nextNumber);
    this.pendingBoss = preview;
    this.pendingBossNumber = nextNumber;
    this.lastBossReached = preview.title;
    this.upgradeChoices = rollUpgradeChoices(this.player.stats);

    // Clear held inputs and automatically pause into upgrade menu
    this.clearHeldInputs();
    this.sound.playBossWarning();
    this.setPhase('upgrade');
    this.pushHud(true);
  }

  public selectUpgrade(upgradeId: UpgradeId): void {
    if (this.phase !== 'upgrade') return;
    const { stats, summary } = applyUpgrade(this.player.stats, upgradeId);
    this.player.stats = stats;
    this.player.shieldPulse = 1;
    this.upgradeFlash = 1;
    this.sound.playUpgradeSelect();
    this.particles.ring(this.player.x, this.player.y, '#59f3ff', 32, 0.45);
    this.particles.burst(this.player.x, this.player.y, '#5effc8', 18, {
      speedMin: 60,
      speedMax: 220,
      gravity: 0,
    });
    this.spawnFloatingText(this.player.x, this.player.y - 36, summary, '#5effc8', 1.05);

    // Now spawn the incoming boss warship with its upgraded weapons & health
    if (this.pendingBossNumber > 0) {
      this.bossCount = this.pendingBossNumber;
      this.boss = createBossEntity(
        this.nextEntityId++,
        this.score,
        this.bossCount,
        this.layout.laneLeft,
        this.layout.laneWidth
      );
      this.lastBossReached = this.boss.title;
      this.showBanner(`${this.boss.bossClass} · ${this.boss.weapons} WEAPONS`, 'crimson', 2.8);
      this.pendingBoss = null;
      this.pendingBossNumber = 0;
    }

    this.upgradeChoices = [];
    this.clearHeldInputs();
    this.lastTime = performance.now();
    this.setPhase('playing');
    this.pushHud(true);
  }

  private damagePlayer(sourceX: number, sourceY: number): void {
    if (this.player.invulnTimer > 0 || this.pendingDeath) return;

    if (this.player.stats.shieldCharges > 0) {
      this.player.stats.shieldCharges -= 1;
      this.player.invulnTimer = 1.25;
      this.player.shieldPulse = 1;
      this.hitstop = 0.045;
      this.addTrauma(0.35);
      this.sound.playShieldDeflect();
      this.particles.ring(this.player.x, this.player.y, '#59f3ff', 30, 0.35);
      this.particles.burst(sourceX, sourceY, '#59f3ff', 14, { gravity: 0 });
      this.spawnFloatingText(this.player.x, this.player.y - 32, 'SHIELD', '#59f3ff', 1);
      this.pushHud(true);
      return;
    }

    this.player.stats.hull -= 1;
    this.player.hitFlash = 0.14;
    this.player.invulnTimer = 1.65;
    this.damageVignette = 1;
    this.combo = 1;
    this.comboTimer = 0;
    this.hitstop = 0.065;
    this.addTrauma(0.62);
    this.sound.playPlayerHit();
    this.particles.ring(this.player.x, this.player.y, '#ff4f7e', 34, 0.38);
    this.particles.burst(this.player.x, this.player.y, '#ff6d91', 20, {
      speedMin: 60,
      speedMax: 240,
      kind: 'shard',
      gravity: 60,
    });

    if (this.player.stats.hull <= 0) {
      this.player.stats.hull = 0;
      this.pendingDeath = true;
      this.deathDelay = 0.62;
      this.particles.burst(this.player.x, this.player.y, '#ffbe5c', 36, {
        speedMin: 80,
        speedMax: 320,
        sizeMax: 5.5,
        lifeMax: 0.9,
      });
      this.particles.ring(this.player.x, this.player.y, '#ff4f7e', 58, 0.55);
      this.sound.playGameOver();
      this.clearHeldInputs();
    }
    this.pushHud(true);
  }

  private finalizeGameOver(): void {
    const finalScore = Math.floor(this.score);
    if (finalScore > this.best) {
      this.best = finalScore;
      this.newBest = true;
      try {
        window.localStorage.setItem(BEST_SCORE_KEY, String(this.best));
      } catch {
        // Ignore storage errors
      }
    }
    this.pendingDeath = false;
    this.setPhase('gameover');
    this.pushHud(true);
  }

  private spawnAsteroid(isStorm = false, forcedY?: number): void {
    const { laneLeft, laneWidth } = this.layout;
    const width = isStorm ? 26 + Math.random() * 32 : 28 + Math.random() * 36;
    const height = width * (0.74 + Math.random() * 0.3);
    const stats = computeAsteroidStats(this.score, width, isStorm);
    const x = laneLeft + 14 + Math.random() * Math.max(40, laneWidth - width - 28);
    const y = forcedY ?? -height - 20;

    this.asteroids.push({
      id: this.nextEntityId++,
      x,
      y,
      w: width,
      h: height,
      vx: stats.vx,
      vy: stats.vyBase * (0.86 + Math.random() * 0.28),
      rot: Math.random() * Math.PI * 2,
      spin: (Math.random() - 0.5) * (isStorm ? 2.8 : 1.5),
      shape: Math.floor(Math.random() * 3),
      seed: Math.random(),
      hp: stats.hp,
      maxHp: stats.maxHp,
      kind: stats.kind,
      flash: 0,
      isStorm,
      scoreValue: stats.scoreValue,
      koTimer: 0,
    });
  }

  private spawnRaider(): void {
    const { laneLeft, laneWidth } = this.layout;
    const w = 34;
    const h = 30;
    const tier = getAsteroidTier(this.score).level;
    const hp = 2 + Math.floor(tier * 0.7);
    this.raiders.push({
      id: this.nextEntityId++,
      x: laneLeft + 36 + Math.random() * Math.max(40, laneWidth - 72),
      y: -40,
      w,
      h,
      vx: (Math.random() > 0.5 ? 1 : -1) * (58 + tier * 10),
      vy: 92 + Math.min(80, tier * 12),
      hp,
      maxHp: hp,
      flash: 0,
      fireTimer: 1.2 + Math.random() * 0.9,
      telegraph: 0,
      phase: Math.random() * Math.PI * 2,
      scoreValue: 55 + hp * 15,
    });
  }

  private spawnOrb(x?: number, y?: number, forceShield = false): void {
    const { laneLeft, laneWidth } = this.layout;
    const isShield = forceShield || (this.player.stats.shieldCharges < this.player.stats.maxShield && Math.random() < 0.16);
    this.orbs.push({
      x: x ?? laneLeft + 28 + Math.random() * Math.max(40, laneWidth - 56),
      y: y ?? -20,
      vx: (Math.random() - 0.5) * 18,
      vy: isShield ? 105 : 122 + Math.min(100, this.score * 0.04),
      r: isShield ? 9.5 : 7.5,
      phase: Math.random() * Math.PI * 2,
      value: isShield ? 50 : 40,
      kind: isShield ? 'shield' : 'energy',
    });
  }

  private updateStars(dt: number, speedMult = 1): void {
    const W = this.layout.viewWidth;
    const H = this.layout.viewHeight;
    for (let i = 0; i < this.stars.length; i++) {
      const s = this.stars[i];
      s.y += s.speed * speedMult * dt;
      if (s.y > H + 8) {
        s.y = -8;
        s.x = Math.random() * W;
      }
    }
  }

  private updateTitle(dt: number): void {
    this.elapsed += dt;
    this.updateStars(dt, 0.72);
    // Gentle idling glide for the player ship on the live title canvas
    const cx = this.layout.laneLeft + this.layout.laneWidth * 0.5;
    const prevX = this.player.x;
    this.player.x = cx + Math.sin(this.elapsed * 0.9) * Math.min(72, this.layout.laneWidth * 0.16);
    this.player.y = this.layout.viewHeight * 0.78 + Math.sin(this.elapsed * 1.6) * 6;
    const targetBank = Math.max(-1, Math.min(1, (this.player.x - prevX) / Math.max(0.01, dt * 140)));
    this.player.bank += (targetBank - this.player.bank) * Math.min(1, dt * 7);

    for (let i = this.asteroids.length - 1; i >= 0; i--) {
      const a = this.asteroids[i];
      a.y += a.vy * dt;
      a.x += a.vx * dt;
      a.rot += a.spin * dt;
      if (a.x < this.layout.laneLeft + 10 || a.x + a.w > this.layout.laneRight - 10) a.vx *= -1;
      if (a.y > this.layout.viewHeight + 70) {
        a.y = -a.h - 30;
        const side = i % 2 === 0 ? 0 : 1;
        a.x =
          side === 0
            ? this.layout.laneLeft + 18 + Math.random() * Math.max(24, this.layout.laneWidth * 0.2 - a.w * 0.5)
            : this.layout.laneLeft + this.layout.laneWidth * 0.8 + Math.random() * Math.max(24, this.layout.laneWidth * 0.16 - a.w * 0.5);
      }
    }
  }

  private updatePlaying(rawDt: number): void {
    this.elapsed += rawDt;

    // Real-time visual timers keep ticking during hitstop
    this.trauma = Math.max(0, this.trauma - rawDt * 2.4);
    this.damageVignette = Math.max(0, this.damageVignette - rawDt * 2.1);
    this.upgradeFlash = Math.max(0, this.upgradeFlash - rawDt * 2.5);
    this.bannerTimer = Math.max(0, this.bannerTimer - rawDt);
    this.particles.update(rawDt);

    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const f = this.floatingTexts[i];
      f.y += f.vy * rawDt;
      f.vy *= 0.94;
      f.life -= rawDt;
      if (f.life <= 0) this.floatingTexts.splice(i, 1);
    }

    if (this.pendingDeath) {
      this.deathDelay -= rawDt;
      if (this.deathDelay <= 0) {
        this.finalizeGameOver();
      }
      return;
    }

    if (this.hitstop > 0) {
      this.hitstop -= rawDt;
      return;
    }

    const dt = rawDt;
    this.runElapsed += dt;
    this.speedBoostTimer = Math.max(0, this.speedBoostTimer - dt);
    this.stormTimer = Math.max(0, this.stormTimer - dt);

    // Steady survival score ramp
    this.score += dt * (11 + Math.min(28, this.runElapsed * 0.25));

    // Combo decay
    if (this.combo > 1) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) {
        this.combo = 1;
        this.comboTimer = 0;
      }
    }

    // Score-threshold asteroid armor escalation notices
    const newTier = getAsteroidTier(this.score);
    if (newTier.level > this.milestoneTier + 1) {
      this.milestoneTier = newTier.level - 1;
      this.showBanner(`ARMORED ASTEROIDS · ${newTier.label}`, 'amber', 2.6);
      this.speedBoostTimer = Math.max(this.speedBoostTimer, 4.5);
    }

    this.updateStars(dt, this.speedBoostTimer > 0 ? 1.9 : this.stormTimer > 0 ? 1.45 : 1.0);

    // Player movement with smooth banking
    const p = this.player;
    p.invulnTimer = Math.max(0, p.invulnTimer - dt);
    p.hitFlash = Math.max(0, p.hitFlash - dt);
    p.shieldPulse = Math.max(0, p.shieldPulse - dt * 2.6);
    p.muzzleFlash = Math.max(0, p.muzzleFlash - dt);

    const prevX = p.x;
    const moveSpeed = Math.min(540, this.layout.laneWidth * getPlayerSpeedFactor(p.stats.speedLevel, this.speedBoostTimer > 0));
    let dir = 0;
    if (this.keys.has('ArrowLeft') || this.keys.has('a')) dir -= 1;
    if (this.keys.has('ArrowRight') || this.keys.has('d')) dir += 1;

    if (dir !== 0) {
      this.pointerTargetX = null;
      p.x += dir * moveSpeed * dt;
    } else if (this.pointerTargetX !== null) {
      const clampedTarget = this.clampPlayerX(this.pointerTargetX);
      const diff = clampedTarget - p.x;
      p.x += diff * Math.min(1, dt * 16);
      if (!this.pointerActive && Math.abs(diff) < 1.5) {
        this.pointerTargetX = null;
      }
    }
    p.x = this.clampPlayerX(p.x);
    p.vx = (p.x - prevX) / Math.max(0.001, dt);
    const targetBank = Math.max(-1, Math.min(1, p.vx / 340));
    p.bank += (targetBank - p.bank) * Math.min(1, dt * 12);

    // Automatic player blaster firing
    p.fireCooldown = Math.max(0, p.fireCooldown - dt);
    if (p.fireCooldown <= 0) {
      const offsets = getPlayerSpreadOffsets(p.stats.fireLevel);
      const boltSpeed = 640 + p.stats.fireRateLevel * 28;
      const boltColor =
        p.stats.damage >= 4 ? '#ffbe5c' : p.stats.pierceLevel > 0 ? '#b78cff' : '#59f3ff';
      for (let i = 0; i < offsets.length; i++) {
        const dx = offsets[i];
        // Slight outward fan angle on outer bolts when 4+ spread
        const fanVx = offsets.length >= 4 ? dx * 1.4 : dx * 0.6;
        this.bullets.push({
          x: p.x + dx,
          y: p.y - 22,
          vx: fanVx,
          vy: -boltSpeed,
          damage: p.stats.damage,
          pierce: p.stats.pierceLevel,
          fromDrone: false,
          color: boltColor,
          radius: p.stats.damage >= 3 ? 4.4 : 3.6,
          hitIds: new Set<number>(),
        });
      }
      p.muzzleFlash = 0.06;
      p.fireCooldown = getPlayerFireCooldown(p.stats.fireRateLevel, this.speedBoostTimer > 0);
      this.sound.playShot();
    }

    // Flanking Wing Drones
    if (p.stats.droneLevel > 0) {
      p.droneCooldown = Math.max(0, p.droneCooldown - dt);
      if (p.droneCooldown <= 0) {
        const sides = p.stats.droneLevel === 1 ? [-1] : [-1, 1];
        for (const side of sides) {
          this.bullets.push({
            x: p.x + side * 38,
            y: p.y - 2,
            vx: 0,
            vy: -600,
            damage: Math.max(1, Math.ceil(p.stats.damage * 0.7)),
            pierce: 0,
            fromDrone: true,
            color: '#5effc8',
            radius: 3.1,
            hitIds: new Set<number>(),
          });
        }
        p.droneCooldown = 0.34;
      }
    }

    // Asteroid storms keep late runs thrilling (paused during active boss fights)
    if (!this.boss) {
      this.stormCooldown -= dt;
      if (this.stormCooldown <= 0 && this.stormTimer <= 0) {
        this.stormTimer = 4.2;
        this.stormCooldown = 20 + Math.random() * 10;
        this.showBanner('ASTEROID STORM INCOMING', 'amber', 2.2);
        const count = 4 + Math.min(6, Math.floor(this.score / 500));
        for (let i = 0; i < count; i++) {
          this.spawnAsteroid(true, -40 - i * 68);
        }
      }
    }

    // Regular asteroid spawning (slower during boss battles so focus stays on the enemy ship)
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      const cap = this.boss ? 5 : 13;
      if (this.asteroids.length < cap) {
        this.spawnAsteroid(this.stormTimer > 0);
      }
      const difficulty = Math.min(0.45, this.score * 0.00018);
      const baseInterval = this.boss ? 1.55 : Math.max(0.46, 1.18 - difficulty);
      this.spawnTimer = baseInterval + Math.random() * (this.stormTimer > 0 ? 0.14 : 0.32);
    }

    // Occasional Raider Scout fighters after score 220
    if (this.score > 220 && !this.boss) {
      this.raiderTimer -= dt;
      if (this.raiderTimer <= 0) {
        this.spawnRaider();
        this.raiderTimer = Math.max(5.5, 11 - this.score * 0.0012);
      }
    }

    // Energy orbs & shield cells
    this.orbTimer -= dt;
    if (this.orbTimer <= 0) {
      this.spawnOrb();
      this.orbTimer = 2.0 + Math.random() * 1.4;
    }

    // Boss arrival -> automatically opens upgrade menu and pauses game!
    if (!this.boss) {
      this.bossTimer -= dt;
      if (this.bossTimer <= 0) {
        this.bossTimer = getBossIntervalForNext(this.bossCount + 1);
        this.triggerBossEncounter();
        return;
      }
    }

    // Update player bullets
    for (let i = this.bullets.length - 1; i >= 0; i--) {
      const b = this.bullets[i];
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (b.y < -30 || b.x < this.layout.laneLeft - 30 || b.x > this.layout.laneRight + 30) {
        this.bullets.splice(i, 1);
      }
    }

    // Update Boss Warship
    if (this.boss) {
      const b = this.boss;
      b.flash = Math.max(0, b.flash - dt);
      b.displayHp += (b.hp - b.displayHp) * Math.min(1, dt * 6);
      b.phase += dt * 2.2;

      if (b.koTimer > 0) {
        b.koTimer -= dt;
        if (Math.random() < 0.55) {
          this.particles.burst(
            b.x + (Math.random() - 0.5) * b.w * 0.85,
            b.y + (Math.random() - 0.5) * b.h * 0.7,
            Math.random() > 0.4 ? '#ffbe5c' : '#ff4f7e',
            10,
            { speedMin: 40, speedMax: 220, kind: 'shard' }
          );
          this.addTrauma(0.18);
        }
        if (b.koTimer <= 0) {
          const bonus = 240 + b.tier * 90 + b.weapons * 35;
          this.score += bonus;
          this.bossDefeated += 1;
          this.particles.burst(b.x, b.y, '#59f3ff', 42, { speedMin: 90, speedMax: 340, lifeMax: 0.9 });
          this.particles.ring(b.x, b.y, '#ffbe5c', Math.max(55, b.w * 0.52), 0.55);
          this.spawnFloatingText(b.x, b.y, `+${bonus} BOSS KO`, '#ffbe5c', 1.25);
          this.spawnOrb(b.x - 18, b.y, false);
          this.spawnOrb(b.x + 18, b.y, true);
          this.sound.playBossDefeated();
          this.addTrauma(0.68);
          this.enemyShots = [];
          this.boss = null;
          this.bossTimer = getBossIntervalForNext(this.bossCount);
          this.showBanner(`WARSHIP DESTROYED · +${bonus}`, 'cyan', 2.6);
          this.pushHud(true);
        }
      } else {
        // Entry descent
        if (!b.entryDone) {
          b.y += 95 * dt;
          if (b.y >= b.targetY) {
            b.y = b.targetY;
            b.entryDone = true;
          }
        } else {
          // Lateral warship patrol with subtle hover weave
          b.x += b.vx * dt;
          b.y = b.targetY + Math.sin(b.phase) * 10;
          const minX = this.layout.laneLeft + b.w * 0.5 + 14;
          const maxX = this.layout.laneRight - b.w * 0.5 - 14;
          if (b.x <= minX) {
            b.x = minX;
            b.vx = Math.abs(b.vx);
          } else if (b.x >= maxX) {
            b.x = maxX;
            b.vx = -Math.abs(b.vx);
          }
        }

        // Enrage phase below 45% HP
        if (!b.enraged && b.hp <= b.maxHp * 0.45) {
          b.enraged = true;
          b.vx *= 1.28;
          this.particles.ring(b.x, b.y, '#ff4f7e', b.w * 0.52, 0.42);
          this.showBanner('BOSS ENRAGED · OVERDRIVE WEAPONS', 'crimson', 2.2);
          this.sound.playBossWarning();
          this.addTrauma(0.32);
        }

        // Weapon Telegraph & Firing Cycle
        if (b.entryDone) {
          if (b.telegraphTimer > 0) {
            b.telegraphTimer -= dt;
            if (b.telegraphTimer <= 0) {
              const volley = generateBossVolley(b, p.x, p.y);
              this.enemyShots.push(...volley);
              b.patternIndex += 1;
              b.fireCooldown = getBossFireCooldown(b);
              this.sound.playBossShot();
              this.addTrauma(0.08);
            }
          } else {
            b.fireCooldown -= dt;
            if (b.fireCooldown <= 0) {
              b.telegraphTimer = b.telegraphDuration;
              this.sound.playBossTelegraph();
            }
          }
        }

        // Player bullets hitting boss hull
        const rx = b.x - b.w * 0.46;
        const ry = b.y - b.h * 0.42;
        const rw = b.w * 0.92;
        const rh = b.h * 0.84;
        for (let j = this.bullets.length - 1; j >= 0; j--) {
          const shot = this.bullets[j];
          if (circleRectHit(shot.x, shot.y, shot.radius, rx, ry, rw, rh)) {
            b.hp -= shot.damage;
            b.flash = 0.055;
            this.particles.burst(shot.x, shot.y, '#ffbe5c', 4, {
              speedMin: 40,
              speedMax: 150,
              lifeMax: 0.25,
            });
            this.bullets.splice(j, 1);
            if (b.hp <= 0) {
              b.hp = 0;
              b.koTimer = 0.72;
              this.hitstop = 0.08;
              this.addTrauma(0.55);
              this.enemyShots = [];
              break;
            }
          }
        }

        // Boss body collision with player
        if (b.koTimer <= 0 && circleRectHit(p.x, p.y, p.r * 0.85, rx, ry, rw, rh)) {
          this.damagePlayer(p.x, p.y);
        }
      }
    }

    // Update Raider scout fighters
    for (let i = this.raiders.length - 1; i >= 0; i--) {
      const r = this.raiders[i];
      r.phase += dt * 3;
      r.x += (r.vx + Math.sin(r.phase) * 35) * dt;
      r.y += r.vy * dt;
      r.flash = Math.max(0, r.flash - dt);

      if (r.x < this.layout.laneLeft + 24) {
        r.x = this.layout.laneLeft + 24;
        r.vx = Math.abs(r.vx);
      } else if (r.x > this.layout.laneRight - 24) {
        r.x = this.layout.laneRight - 24;
        r.vx = -Math.abs(r.vx);
      }

      if (r.y > 40 && r.y < this.layout.viewHeight * 0.55) {
        if (r.telegraph > 0) {
          r.telegraph -= dt;
          if (r.telegraph <= 0) {
            const dx = p.x - r.x;
            const dy = Math.max(60, p.y - r.y);
            const len = Math.hypot(dx, dy) || 1;
            this.enemyShots.push({
              x: r.x,
              y: r.y + r.h * 0.5,
              vx: (dx / len) * 280,
              vy: (dy / len) * 280,
              r: 4.2,
              kind: 'lance',
              color: '#ffae4f',
              life: 5,
            });
            r.fireTimer = 2.4;
          }
        } else {
          r.fireTimer -= dt;
          if (r.fireTimer <= 0) r.telegraph = 0.42;
        }
      }

      if (r.y > this.layout.viewHeight + 50) {
        this.raiders.splice(i, 1);
        continue;
      }

      let destroyed = false;
      for (let j = this.bullets.length - 1; j >= 0; j--) {
        const b = this.bullets[j];
        if (b.hitIds.has(r.id)) continue;
        if (circleCircleHit(b.x, b.y, b.radius, r.x, r.y, r.w * 0.46)) {
          r.hp -= b.damage;
          r.flash = 0.07;
          b.hitIds.add(r.id);
          this.particles.burst(b.x, b.y, '#ff6b98', 4, { lifeMax: 0.25 });
          if (b.pierce > 0) {
            b.pierce -= 1;
          } else {
            this.bullets.splice(j, 1);
          }
          if (r.hp <= 0) {
            destroyed = true;
            break;
          }
        }
      }

      if (destroyed) {
        const pts = Math.round(r.scoreValue * Math.min(3, 1 + (this.combo - 1) * 0.15));
        this.score += pts;
        this.bumpCombo();
        this.particles.burst(r.x, r.y, '#ff6b98', 16, { kind: 'shard', speedMax: 220 });
        this.spawnFloatingText(r.x, r.y, `+${pts}`, '#ff8db0', 0.95);
        this.sound.playAsteroidBreak(true);
        if (Math.random() < 0.4) this.spawnOrb(r.x, r.y, false);
        this.raiders.splice(i, 1);
        continue;
      }

      if (circleCircleHit(p.x, p.y, p.r * 0.85, r.x, r.y, r.w * 0.36)) {
        this.damagePlayer(r.x, r.y);
        this.particles.burst(r.x, r.y, '#ff6b98', 14);
        this.raiders.splice(i, 1);
      }
    }

    // Update Asteroids (with real finite HP, armor cracks, knockback, and damage!)
    for (let i = this.asteroids.length - 1; i >= 0; i--) {
      const o = this.asteroids[i];
      o.x += o.vx * dt;
      o.y += o.vy * dt;
      o.rot += o.spin * dt;
      o.flash = Math.max(0, o.flash - dt);

      if (o.x < this.layout.laneLeft + 8) {
        o.x = this.layout.laneLeft + 8;
        o.vx = Math.abs(o.vx);
      } else if (o.x + o.w > this.layout.laneRight - 8) {
        o.x = this.layout.laneRight - 8 - o.w;
        o.vx = -Math.abs(o.vx);
      }

      if (o.y > this.layout.viewHeight + 80) {
        this.asteroids.splice(i, 1);
        continue;
      }

      let broken = false;
      for (let j = this.bullets.length - 1; j >= 0; j--) {
        const b = this.bullets[j];
        if (b.hitIds.has(o.id)) continue;
        if (circleRectHit(b.x, b.y, b.radius + 1, o.x, o.y, o.w, o.h)) {
          o.hp -= b.damage;
          o.flash = 0.065;
          o.y -= o.maxHp >= 3 ? 2.5 : 4.5; // crisp impact knockback
          b.hitIds.add(o.id);
          this.particles.burst(b.x, b.y, o.kind === 'rock' ? '#ffd9a3' : '#ffbe5c', 4, {
            speedMin: 35,
            speedMax: 130,
            lifeMax: 0.24,
          });
          if (b.pierce > 0) {
            b.pierce -= 1;
          } else {
            this.bullets.splice(j, 1);
          }

          if (o.hp <= 0) {
            broken = true;
            break;
          } else {
            this.sound.playAsteroidHit();
          }
        }
      }

      if (broken) {
        const cx = o.x + o.w * 0.5;
        const cy = o.y + o.h * 0.5;
        const heavy = o.maxHp >= 3;
        const pts = Math.round(o.scoreValue * Math.min(3, 1 + (this.combo - 1) * 0.15));
        this.score += pts;
        this.asteroidsDestroyed += 1;
        this.bumpCombo();

        const shardColor =
          o.kind === 'core'
            ? '#ff5f87'
            : o.kind === 'obsidian'
              ? '#c07bff'
              : o.kind === 'iron'
                ? '#ffbe5c'
                : '#b8a9cc';
        this.particles.burst(cx, cy, shardColor, heavy ? 20 : 12, {
          speedMin: 55,
          speedMax: heavy ? 250 : 185,
          kind: 'shard',
          gravity: 70,
        });
        if (heavy) {
          this.particles.ring(cx, cy, shardColor, o.w * 0.5, 0.28);
          this.hitstop = Math.max(this.hitstop, 0.025);
          this.addTrauma(0.16);
        }
        this.spawnFloatingText(cx, cy, `+${pts}`, heavy ? '#ffbe5c' : '#dce8ff', heavy ? 1.0 : 0.85);
        this.sound.playAsteroidBreak(heavy);

        // Armored rocks occasionally drop energy orbs as reward
        if (heavy && Math.random() < 0.28) {
          this.spawnOrb(cx, cy, false);
        }
        this.asteroids.splice(i, 1);
        continue;
      }

      // Collision with player (generous forgiving inner hitbox)
      const cx = o.x + o.w * 0.5;
      const cy = o.y + o.h * 0.5;
      if (circleCircleHit(p.x, p.y, p.r * 0.72, cx, cy, Math.min(o.w, o.h) * 0.36)) {
        this.damagePlayer(cx, cy);
        this.particles.burst(cx, cy, '#ffbe5c', 16, { kind: 'shard' });
        this.asteroids.splice(i, 1);
      }
    }

    // Update enemy projectiles (boss weapons + raider shots!)
    for (let i = this.enemyShots.length - 1; i >= 0; i--) {
      const s = this.enemyShots[i];
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.life -= dt;
      if (
        s.life <= 0 ||
        s.y > this.layout.viewHeight + 30 ||
        s.y < -40 ||
        s.x < this.layout.laneLeft - 40 ||
        s.x > this.layout.laneRight + 40
      ) {
        this.enemyShots.splice(i, 1);
        continue;
      }
      if (circleCircleHit(p.x, p.y, p.r * 0.76, s.x, s.y, s.r)) {
        this.damagePlayer(s.x, s.y);
        this.enemyShots.splice(i, 1);
      }
    }

    // Update Energy Orbs & Shield Cells (with magnet pull!)
    const magnetR = getMagnetRadius(p.stats.magnetLevel);
    for (let i = this.orbs.length - 1; i >= 0; i--) {
      const o = this.orbs[i];
      o.phase += dt * 5;
      const dx = p.x - o.x;
      const dy = p.y - o.y;
      const dist = Math.hypot(dx, dy);
      if (dist < magnetR && dist > 1) {
        const pull = (1 - dist / magnetR) * (360 + p.stats.magnetLevel * 120);
        o.x += (dx / dist) * pull * dt;
        o.y += (dy / dist) * pull * dt;
      } else {
        o.x += o.vx * dt;
        o.y += o.vy * dt;
      }

      if (o.y > this.layout.viewHeight + 30) {
        this.orbs.splice(i, 1);
        continue;
      }

      if (circleCircleHit(p.x, p.y, p.r + 6, o.x, o.y, o.r)) {
        if (o.kind === 'shield') {
          if (p.stats.shieldCharges < p.stats.maxShield) {
            p.stats.shieldCharges += 1;
            this.spawnFloatingText(o.x, o.y - 10, 'SHIELD +1', '#5effc8', 1);
          } else {
            this.score += 75;
            this.spawnFloatingText(o.x, o.y - 10, '+75 SHIELD', '#5effc8', 1);
          }
          p.shieldPulse = 0.85;
          this.particles.ring(o.x, o.y, '#5effc8', 24, 0.3);
          this.sound.playPickup(true);
        } else {
          const pts = Math.round(o.value * Math.min(3, 1 + (this.combo - 1) * 0.15));
          this.score += pts;
          this.bumpCombo();
          this.particles.burst(o.x, o.y, '#59f3ff', 10, { gravity: 0, speedMax: 150 });
          this.spawnFloatingText(o.x, o.y - 8, `+${pts}`, '#59f3ff', 0.9);
          this.sound.playPickup(false);
        }
        this.orbs.splice(i, 1);
      }
    }
  }

  private bumpCombo(): void {
    this.combo = Math.min(12, this.combo + 1);
    this.comboTimer = this.comboDuration;
  }

  private pushHud(force = false): void {
    const now = performance.now();
    if (!force && now - this.lastHudPush < 90) return;
    this.lastHudPush = now;

    const astTier = getAsteroidTier(this.score);
    const snapshot: HudSnapshot = {
      phase: this.phase,
      score: Math.floor(this.score),
      best: Math.max(this.best, Math.floor(this.score)),
      hull: this.player.stats.hull,
      maxHull: this.player.stats.maxHull,
      shieldCharges: this.player.stats.shieldCharges,
      maxShield: this.player.stats.maxShield,
      combo: this.combo,
      comboTimerRatio: this.combo > 1 ? Math.max(0, this.comboTimer / this.comboDuration) : 0,
      asteroidTierLabel: astTier.label,
      asteroidTierLevel: astTier.level,
      bossCount: this.bossDefeated,
      asteroidsDestroyed: this.asteroidsDestroyed,
      bossActive: Boolean(this.boss),
      bossTitle: this.boss ? this.boss.title : '',
      bossClass: this.boss ? this.boss.bossClass : null,
      bossHp: this.boss ? Math.ceil(this.boss.hp) : 0,
      bossMaxHp: this.boss ? this.boss.maxHp : 0,
      bossDisplayHp: this.boss ? this.boss.displayHp : 0,
      bossWeapons: this.boss ? this.boss.weapons : 0,
      bossEnraged: this.boss ? this.boss.enraged : false,
      nextBossSeconds: this.boss ? 0 : Math.max(0, Math.ceil(this.bossTimer)),
      muted: this.sound.isMuted(),
      bannerText: this.bannerText,
      bannerTone: this.bannerTone,
      bannerVisible: this.bannerTimer > 0 && this.phase === 'playing',
      upgradeChoices: this.upgradeChoices,
      pendingBoss: this.pendingBoss,
      stats: { ...this.player.stats },
      elapsedSeconds: Math.floor(this.runElapsed),
      newBest: this.newBest,
      lastBossReached: this.lastBossReached,
    };
    this.onHudChange(snapshot);
  }

  private loop = (now: number): void => {
    if (this.destroyed) return;
    const rawDt = Math.min(0.05, Math.max(0, (now - this.lastTime) / 1000 || 0));
    this.lastTime = now;

    if (this.phase === 'title') {
      this.updateTitle(rawDt);
    } else if (this.phase === 'playing') {
      this.updatePlaying(rawDt);
      this.pushHud(false);
    }

    const shakeMag = this.trauma * this.trauma * 14;
    const shakeX = shakeMag > 0 ? (Math.random() - 0.5) * 2 * shakeMag : 0;
    const shakeY = shakeMag > 0 ? (Math.random() - 0.5) * 2 * shakeMag : 0;

    renderFrame(this.ctx, {
      layout: this.layout,
      elapsed: this.elapsed,
      shakeX,
      shakeY,
      stars: this.stars,
      asteroids: this.asteroids,
      raiders: this.raiders,
      boss: this.boss,
      bullets: this.bullets,
      enemyShots: this.enemyShots,
      orbs: this.orbs,
      floatingTexts: this.floatingTexts,
      particles: this.particles,
      player: this.player,
      isTitle: this.phase === 'title',
      speedBoostTimer: this.speedBoostTimer,
      stormTimer: this.stormTimer,
      damageVignette: this.damageVignette,
      upgradeFlash: this.upgradeFlash,
    });

    this.rafId = requestAnimationFrame(this.loop);
  };
}
