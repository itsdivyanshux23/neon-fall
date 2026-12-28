import { getBossTurretOffsets } from './rules';
import type { ParticlePool } from './particles';
import type {
  ArenaLayout,
  Asteroid,
  BossEntity,
  Bullet,
  EnemyShot,
  EnergyOrb,
  FloatingText,
  PlayerEntity,
  Raider,
} from './types';

export interface StarDot {
  x: number;
  y: number;
  s: number;
  a: number;
  speed: number;
  layer: number;
  tint: string;
}

export interface RenderState {
  layout: ArenaLayout;
  elapsed: number;
  shakeX: number;
  shakeY: number;
  stars: StarDot[];
  asteroids: Asteroid[];
  raiders: Raider[];
  boss: BossEntity | null;
  bullets: Bullet[];
  enemyShots: EnemyShot[];
  orbs: EnergyOrb[];
  floatingTexts: FloatingText[];
  particles: ParticlePool;
  player: PlayerEntity;
  isTitle: boolean;
  speedBoostTimer: number;
  stormTimer: number;
  damageVignette: number;
  upgradeFlash: number;
}

const ASTEROID_PALETTES = {
  rock: {
    base: '#7a728a',
    light: '#aba2bd',
    dark: '#413a50',
    rim: '#b8a9cc',
    crack: '#2c2538',
    bar: '#a7b8d8',
  },
  iron: {
    base: '#5c6b86',
    light: '#8fa3c4',
    dark: '#2b3446',
    rim: '#79b8ff',
    crack: '#ffbe63',
    bar: '#ffbe5c',
  },
  obsidian: {
    base: '#493c5a',
    light: '#7e6396',
    dark: '#221a2d',
    rim: '#d47cff',
    crack: '#ff6ca3',
    bar: '#ff70a6',
  },
  core: {
    base: '#5e2c3e',
    light: '#9e4c64',
    dark: '#2c111b',
    rim: '#ff5278',
    crack: '#ffda75',
    bar: '#ff4f7e',
  },
};

let cachedBgCanvas: HTMLCanvasElement | null = null;
let cachedBgKey = '';

function getCachedBackdrop(
  layout: ArenaLayout,
  mode: 'normal' | 'storm' | 'boost'
): HTMLCanvasElement {
  const { viewWidth: W, viewHeight: H, laneLeft, laneRight, laneWidth, isWide } = layout;
  const key = `${W}x${H}:${laneLeft}:${laneWidth}:${mode}`;
  if (cachedBgCanvas && cachedBgKey === key) {
    return cachedBgCanvas;
  }

  const off = document.createElement('canvas');
  off.width = Math.max(1, Math.round(W));
  off.height = Math.max(1, Math.round(H));
  const bctx = off.getContext('2d');
  if (!bctx) return off;

  // Deep cold space base
  bctx.fillStyle = '#060913';
  bctx.fillRect(0, 0, W, H);

  // Primary atmospheric nebula glow centered on the combat corridor
  const cx = laneLeft + laneWidth * 0.5;
  const g1 = bctx.createRadialGradient(cx, H * 0.28, 18, cx, H * 0.42, Math.max(W, H) * 0.66);
  g1.addColorStop(0, mode === 'storm' ? '#2c193f' : mode === 'boost' ? '#12324f' : '#14254a');
  g1.addColorStop(0.55, '#0a1024');
  g1.addColorStop(1, '#050811');
  bctx.fillStyle = g1;
  bctx.fillRect(0, 0, W, H);

  // Soft secondary nebula tint
  const g2 = bctx.createRadialGradient(cx, H * 0.72, 20, cx, H * 0.72, laneWidth * 0.72);
  g2.addColorStop(0, mode === 'storm' ? 'rgba(255, 79, 126, 0.12)' : 'rgba(89, 243, 255, 0.08)');
  g2.addColorStop(1, 'rgba(6, 9, 19, 0)');
  bctx.fillStyle = g2;
  bctx.fillRect(0, 0, W, H);

  // Side gutter dimming & crisp combat lane boundaries on wide desktop viewports
  if (isWide) {
    bctx.fillStyle = 'rgba(2, 4, 10, 0.52)';
    bctx.fillRect(0, 0, laneLeft, H);
    bctx.fillRect(laneRight, 0, W - laneRight, H);

    const railGrad = bctx.createLinearGradient(0, 0, 0, H);
    railGrad.addColorStop(0, 'rgba(89, 243, 255, 0.08)');
    railGrad.addColorStop(0.5, 'rgba(89, 243, 255, 0.28)');
    railGrad.addColorStop(1, 'rgba(89, 243, 255, 0.1)');
    bctx.strokeStyle = railGrad;
    bctx.lineWidth = 1.5;
    bctx.beginPath();
    bctx.moveTo(laneLeft, 0);
    bctx.lineTo(laneLeft, H);
    bctx.moveTo(laneRight, 0);
    bctx.lineTo(laneRight, H);
    bctx.stroke();
  }

  // Faint lane guide lines inside the playfield for motion readability
  bctx.strokeStyle = mode === 'boost' ? 'rgba(94, 255, 200, 0.085)' : 'rgba(138, 172, 255, 0.05)';
  bctx.lineWidth = 1;
  for (let i = 1; i <= 3; i++) {
    const x = laneLeft + (laneWidth * i) / 4;
    bctx.beginPath();
    bctx.moveTo(x, 0);
    bctx.lineTo(x, H);
    bctx.stroke();
  }

  cachedBgCanvas = off;
  cachedBgKey = key;
  return off;
}

function drawNebulaAndBackdrop(
  ctx: CanvasRenderingContext2D,
  layout: ArenaLayout,
  elapsed: number,
  stormTimer: number,
  speedBoostTimer: number
): void {
  const { viewHeight: H, laneLeft, laneRight, isWide } = layout;
  const mode = stormTimer > 0 ? 'storm' : speedBoostTimer > 0 ? 'boost' : 'normal';
  const bg = getCachedBackdrop(layout, mode);
  ctx.drawImage(bg, 0, 0);

  // Lightweight scrolling tick marks along wide corridor rails
  if (isWide) {
    const tickSpacing = 96;
    const scrollOffset = (elapsed * (speedBoostTimer > 0 ? 150 : 75)) % tickSpacing;
    ctx.strokeStyle = 'rgba(130, 175, 255, 0.14)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let y = scrollOffset; y < H; y += tickSpacing) {
      ctx.moveTo(laneLeft - 6, y);
      ctx.lineTo(laneLeft, y);
      ctx.moveTo(laneRight, y);
      ctx.lineTo(laneRight + 6, y);
    }
    ctx.stroke();
  }
}

function drawStars(
  ctx: CanvasRenderingContext2D,
  stars: StarDot[],
  elapsed: number,
  speedBoostTimer: number
): void {
  const streakLen = speedBoostTimer > 0 ? 10 : 0;
  for (let i = 0; i < stars.length; i++) {
    const s = stars[i];
    const twinkle = 0.72 + 0.28 * Math.sin(elapsed * (1.8 + s.layer) + s.x * 0.05);
    ctx.globalAlpha = s.a * twinkle;
    ctx.fillStyle = s.tint;
    if (streakLen > 0 && s.layer >= 2) {
      ctx.fillRect(s.x, s.y, s.s, s.s + streakLen * 0.8);
    } else {
      ctx.fillRect(s.x, s.y, s.s, s.s);
    }
  }
  ctx.globalAlpha = 1;
}

function drawAsteroid(ctx: CanvasRenderingContext2D, o: Asteroid): void {
  const cx = o.x + o.w * 0.5;
  const cy = o.y + o.h * 0.5;
  const palette = ASTEROID_PALETTES[o.kind];
  const dmgRatio = Math.max(0, Math.min(1, 1 - o.hp / o.maxHp));
  const points = o.shape === 0 ? 8 : o.shape === 1 ? 7 : 10;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(o.rot);

  // Build faceted polygon path
  const verts: Array<{ x: number; y: number }> = [];
  for (let k = 0; k < points; k++) {
    const a = (Math.PI * 2 * k) / points - Math.PI * 0.5;
    const jitter = 0.78 + ((k * 17 + Math.floor(o.seed * 19)) % 7) * 0.042;
    verts.push({
      x: Math.cos(a) * o.w * 0.52 * jitter,
      y: Math.sin(a) * o.h * 0.52 * jitter,
    });
  }

  ctx.beginPath();
  ctx.moveTo(verts[0].x, verts[0].y);
  for (let k = 1; k < verts.length; k++) {
    ctx.lineTo(verts[k].x, verts[k].y);
  }
  ctx.closePath();

  if (o.flash > 0) {
    ctx.fillStyle = '#fff5ea';
    ctx.fill();
  } else {
    const grad = ctx.createLinearGradient(-o.w * 0.35, -o.h * 0.35, o.w * 0.35, o.h * 0.38);
    grad.addColorStop(0, palette.light);
    grad.addColorStop(0.55, palette.base);
    grad.addColorStop(1, palette.dark);
    ctx.fillStyle = grad;
    ctx.fill();
  }

  // Armored outline so harder asteroids read immediately
  ctx.lineWidth = o.kind === 'rock' ? 1.2 : 2;
  ctx.strokeStyle = o.flash > 0 ? '#ffffff' : palette.rim;
  ctx.stroke();

  // Internal crater / mineral armor plates
  if (o.flash <= 0) {
    ctx.fillStyle = palette.dark;
    ctx.globalAlpha = 0.6;
    ctx.beginPath();
    ctx.ellipse(-o.w * 0.14, o.h * 0.08, o.w * 0.16, o.h * 0.11, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(o.w * 0.17, -o.h * 0.14, Math.max(2, o.w * 0.075), 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    // Glowing mineral core seam for iron/obsidian/core asteroids
    if (o.kind !== 'rock') {
      ctx.strokeStyle = palette.crack;
      ctx.globalAlpha = o.kind === 'core' ? 0.65 : 0.38;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-o.w * 0.22, -o.h * 0.16);
      ctx.lineTo(0, o.h * 0.02);
      ctx.lineTo(o.w * 0.18, o.h * 0.14);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    // Dynamic fracture cracks as asteroid takes damage
    if (dmgRatio > 0.15) {
      ctx.strokeStyle = dmgRatio > 0.55 ? '#ffdf7e' : palette.crack;
      ctx.lineWidth = dmgRatio > 0.55 ? 2 : 1.5;
      ctx.beginPath();
      ctx.moveTo(-o.w * 0.06, -o.h * 0.34);
      ctx.lineTo(o.w * 0.05, -o.h * 0.05);
      ctx.lineTo(-o.w * 0.16, o.h * 0.16);
      if (dmgRatio > 0.45) {
        ctx.moveTo(o.w * 0.05, -o.h * 0.05);
        ctx.lineTo(o.w * 0.3, o.h * 0.12);
      }
      ctx.stroke();
    }
  }

  ctx.restore();

  // Diegetic mini HP bar only on damaged multi-hit asteroids so field stays uncluttered
  if (o.maxHp >= 2 && o.hp < o.maxHp) {
    const bw = Math.max(24, o.w * 0.72);
    const bh = 3.5;
    const bx = cx - bw * 0.5;
    const by = o.y - 8;
    ctx.fillStyle = 'rgba(6, 9, 19, 0.85)';
    ctx.fillRect(bx - 1, by - 1, bw + 2, bh + 2);
    ctx.fillStyle = palette.bar;
    ctx.fillRect(bx, by, bw * Math.max(0, o.hp / o.maxHp), bh);
  }
}

function drawRaider(ctx: CanvasRenderingContext2D, r: Raider, elapsed: number): void {
  ctx.save();
  ctx.translate(r.x, r.y);

  // Telegraph glow before dart shot
  if (r.telegraph > 0) {
    const pulse = 0.5 + 0.5 * Math.sin(elapsed * 32);
    ctx.strokeStyle = `rgba(255, 174, 79, ${0.45 + pulse * 0.45})`;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, r.h * 0.45);
    ctx.lineTo(0, r.h * 0.45 + 34);
    ctx.stroke();
  }

  // Twin rear thruster flare
  ctx.fillStyle = '#ff9848';
  ctx.beginPath();
  ctx.moveTo(-6, -r.h * 0.42);
  ctx.lineTo(-3, -r.h * 0.78 - Math.random() * 5);
  ctx.lineTo(0, -r.h * 0.42);
  ctx.moveTo(0, -r.h * 0.42);
  ctx.lineTo(3, -r.h * 0.78 - Math.random() * 5);
  ctx.lineTo(6, -r.h * 0.42);
  ctx.fill();

  // Enemy fighter silhouette (pointed downward toward player)
  ctx.fillStyle = r.flash > 0 ? '#fff5ea' : '#581f47';
  ctx.strokeStyle = r.flash > 0 ? '#ffffff' : '#ff6b98';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(0, r.h * 0.52);
  ctx.lineTo(r.w * 0.22, r.h * 0.05);
  ctx.lineTo(r.w * 0.52, -r.h * 0.12);
  ctx.lineTo(r.w * 0.34, -r.h * 0.44);
  ctx.lineTo(0, -r.h * 0.26);
  ctx.lineTo(-r.w * 0.34, -r.h * 0.44);
  ctx.lineTo(-r.w * 0.52, -r.h * 0.12);
  ctx.lineTo(-r.w * 0.22, r.h * 0.05);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  if (r.flash <= 0) {
    // Cockpit visor
    ctx.fillStyle = '#ffb5cc';
    ctx.beginPath();
    ctx.ellipse(0, r.h * 0.02, 3.2, 6, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawBossShip(ctx: CanvasRenderingContext2D, b: BossEntity, elapsed: number): void {
  const hw = b.w * 0.5;
  const hh = b.h * 0.5;
  const turrets = getBossTurretOffsets(b);
  const chargeRatio =
    b.telegraphTimer > 0 && b.telegraphDuration > 0
      ? 1 - b.telegraphTimer / b.telegraphDuration
      : 0;
  const isKo = b.koTimer > 0;
  const flicker = isKo && Math.floor(elapsed * 28) % 2 === 0;
  const hullPrimary = b.flash > 0 || flicker ? '#fff4ee' : b.enraged ? '#4e142f' : '#2a183b';
  const hullMid = b.flash > 0 || flicker ? '#ffe3d6' : b.enraged ? '#8c1f4e' : '#562152';
  const trim = b.flash > 0 || flicker ? '#ffffff' : b.enraged ? '#ff446e' : '#ff6aa2';
  const coreGlow = b.enraged ? '#ff3a5e' : '#ff5e9e';

  ctx.save();
  ctx.translate(b.x, b.y);
  if (isKo) {
    ctx.translate((Math.random() - 0.5) * 9, (Math.random() - 0.5) * 7);
    ctx.globalAlpha = Math.max(0.2, b.koTimer / 0.75);
  }

  // Telegraph targeting sightlines & charge aura before shooting
  if (chargeRatio > 0 && !isKo) {
    ctx.save();
    for (let i = 0; i < turrets.length; i++) {
      const t = turrets[i];
      ctx.strokeStyle = `rgba(255, 174, 79, ${0.14 + chargeRatio * 0.34})`;
      ctx.lineWidth = 1 + chargeRatio * 1.2;
      ctx.setLineDash([6, 8]);
      ctx.beginPath();
      ctx.moveTo(t.x, t.y + 8);
      ctx.lineTo(t.x, t.y + 92 + chargeRatio * 48);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Massive rear engine thrusters (top side of the downward-facing enemy battleship)
  const engineCount = Math.min(5, 2 + Math.floor(b.tier / 2));
  for (let i = 0; i < engineCount; i++) {
    const ex = engineCount === 1 ? 0 : ((i / (engineCount - 1)) - 0.5) * b.w * 0.56;
    const flameH = 14 + Math.sin(elapsed * 32 + i * 2) * 5 + (b.enraged ? 7 : 0);
    const eGrad = ctx.createLinearGradient(ex, -hh * 0.65, ex, -hh * 0.65 - flameH);
    eGrad.addColorStop(0, '#ffd6e6');
    eGrad.addColorStop(0.35, b.enraged ? '#ff4468' : '#ff6aa8');
    eGrad.addColorStop(1, 'rgba(255, 68, 104, 0)');
    ctx.fillStyle = eGrad;
    ctx.beginPath();
    ctx.moveTo(ex - 7, -hh * 0.58);
    ctx.lineTo(ex, -hh * 0.62 - flameH);
    ctx.lineTo(ex + 7, -hh * 0.58);
    ctx.closePath();
    ctx.fill();
  }

  // Outer wing armor silhouette (evolves with boss class)
  ctx.fillStyle = hullPrimary;
  ctx.strokeStyle = trim;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(0, hh * 0.92); // Sharp bow prow pointing down
  ctx.lineTo(hw * 0.18, hh * 0.42);
  ctx.lineTo(hw * 0.48, hh * 0.55);
  ctx.lineTo(hw * 0.88, hh * 0.25);
  ctx.lineTo(hw * 1.0, -hh * 0.15);
  ctx.lineTo(hw * 0.78, -hh * 0.78);
  ctx.lineTo(hw * 0.42, -hh * 0.64);
  ctx.lineTo(hw * 0.24, -hh * 0.92);
  ctx.lineTo(-hw * 0.24, -hh * 0.92);
  ctx.lineTo(-hw * 0.42, -hh * 0.64);
  ctx.lineTo(-hw * 0.78, -hh * 0.78);
  ctx.lineTo(-hw * 1.0, -hh * 0.15);
  ctx.lineTo(-hw * 0.88, hh * 0.25);
  ctx.lineTo(-hw * 0.48, hh * 0.55);
  ctx.lineTo(-hw * 0.18, hh * 0.42);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Heavy upper armor shoulder plates for Destroyer / Dreadnought / Leviathan
  if (b.tier >= 2) {
    ctx.fillStyle = hullMid;
    ctx.strokeStyle = 'rgba(255, 190, 215, 0.35)';
    ctx.lineWidth = 1.2;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(side * hw * 0.22, -hh * 0.52);
      ctx.lineTo(side * hw * 0.72, -hh * 0.42);
      ctx.lineTo(side * hw * 0.82, hh * 0.08);
      ctx.lineTo(side * hw * 0.36, hh * 0.26);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }

  // Forward twin armor mandibles for high-tier Dreadnoughts
  if (b.tier >= 4) {
    ctx.fillStyle = hullMid;
    ctx.strokeStyle = trim;
    ctx.lineWidth = 1.5;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(side * hw * 0.42, hh * 0.48);
      ctx.lineTo(side * hw * 0.56, hh * 1.05);
      ctx.lineTo(side * hw * 0.32, hh * 0.76);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }

  // Armored dorsal spine ridge
  if (b.flash <= 0 && !flicker) {
    ctx.fillStyle = '#3a1b4a';
    ctx.strokeStyle = 'rgba(255, 140, 185, 0.4)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, hh * 0.74);
    ctx.lineTo(hw * 0.16, hh * 0.08);
    ctx.lineTo(hw * 0.13, -hh * 0.65);
    ctx.lineTo(-hw * 0.13, -hh * 0.65);
    ctx.lineTo(-hw * 0.16, hh * 0.08);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Central reactor bridge & menacing cockpit eye
    const pulse = 0.7 + 0.3 * Math.sin(elapsed * (b.enraged ? 14 : 6));
    ctx.fillStyle = coreGlow;
    ctx.globalAlpha = 0.28 + pulse * 0.25;
    ctx.beginPath();
    ctx.ellipse(0, -hh * 0.04, 18, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    ctx.fillStyle = '#ffe5f0';
    ctx.strokeStyle = coreGlow;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, hh * 0.32);
    ctx.lineTo(8, -hh * 0.06);
    ctx.lineTo(0, -hh * 0.34);
    ctx.lineTo(-8, -hh * 0.06);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Mounted Weapon Turrets — exact count matches b.weapons!
  for (let i = 0; i < turrets.length; i++) {
    const t = turrets[i];
    ctx.save();
    ctx.translate(t.x, t.y);

    // Turret housing
    ctx.fillStyle = '#1b1128';
    ctx.strokeStyle = trim;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(-5.5, -5, 11, 14, 2.5);
    ctx.fill();
    ctx.stroke();

    // Twin barrel tip
    ctx.fillStyle = b.enraged ? '#ff446e' : '#ff8fb8';
    ctx.fillRect(-3.2, 7, 2.2, 8);
    ctx.fillRect(1, 7, 2.2, 8);

    // Charge-up orb on every active barrel tip
    if (chargeRatio > 0 && !isKo) {
      ctx.fillStyle = '#ffd580';
      ctx.globalAlpha = 0.45 + chargeRatio * 0.55;
      ctx.beginPath();
      ctx.arc(0, 14, 2.5 + chargeRatio * 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    ctx.restore();
  }

  // Enraged shield crackle ring
  if (b.enraged && !isKo) {
    ctx.strokeStyle = `rgba(255, 68, 110, ${0.22 + 0.14 * Math.sin(elapsed * 18)})`;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(0, 0, hw * 1.06, hh * 0.96, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.restore();
}

function drawPlayerShip(ctx: CanvasRenderingContext2D, p: PlayerEntity, elapsed: number, speedBoostTimer: number): void {
  const tierColors = ['#29b8db', '#7d7aff', '#ffbc54', '#ff5cc2'];
  const accent = tierColors[Math.min(tierColors.length - 1, p.stats.shipTier)];
  const blink = p.invulnTimer > 0 && Math.floor(elapsed * 18) % 2 === 0;

  // Flanking Wing Interceptor Drones
  if (p.stats.droneLevel > 0) {
    const sides = p.stats.droneLevel === 1 ? [-1] : [-1, 1];
    for (const side of sides) {
      const dx = p.x + side * 38;
      const dy = p.y + 8 + Math.sin(elapsed * 6 + side) * 4;
      ctx.save();
      ctx.translate(dx, dy);
      ctx.fillStyle = '#5effc8';
      ctx.beginPath();
      ctx.moveTo(0, -9);
      ctx.lineTo(7, 5);
      ctx.lineTo(0, 2);
      ctx.lineTo(-7, 5);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#081826';
      ctx.beginPath();
      ctx.arc(0, 0, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  ctx.save();
  ctx.translate(p.x, p.y);

  // Subtle horizontal banking scale based on steering velocity
  const scaleX = 1 - Math.abs(p.bank) * 0.16;
  ctx.rotate(p.bank * 0.14);
  ctx.scale(scaleX, 1);

  if (blink) ctx.globalAlpha = 0.45;

  // Shield aura ring when shield charges are active
  if (p.stats.shieldCharges > 0 || p.shieldPulse > 0) {
    const sr = 26 + p.shieldPulse * 14;
    ctx.strokeStyle =
      p.shieldPulse > 0
        ? `rgba(120, 255, 232, ${0.4 + p.shieldPulse * 0.5})`
        : `rgba(89, 243, 255, ${0.26 + 0.1 * Math.sin(elapsed * 5)})`;
    ctx.lineWidth = p.shieldPulse > 0 ? 3 : 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, sr, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Thruster exhaust flame
  const boost = speedBoostTimer > 0;
  const flameLen = (boost ? 26 : 16) + Math.random() * 8;
  const fGrad = ctx.createLinearGradient(0, 10, 0, 12 + flameLen);
  fGrad.addColorStop(0, '#fff7dc');
  fGrad.addColorStop(0.35, boost ? '#5effc8' : '#ff9d45');
  fGrad.addColorStop(1, 'rgba(255, 110, 64, 0)');
  ctx.fillStyle = fGrad;
  ctx.beginPath();
  ctx.moveTo(-6, 11);
  ctx.lineTo(0, 12 + flameLen);
  ctx.lineTo(6, 11);
  ctx.closePath();
  ctx.fill();

  // Outer swept fighter wings
  ctx.fillStyle = p.hitFlash > 0 ? '#ffffff' : accent;
  ctx.strokeStyle = p.hitFlash > 0 ? '#ffffff' : '#d6f7ff';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(-5, -1);
  ctx.lineTo(-22, 13);
  ctx.lineTo(-16, -6);
  ctx.lineTo(-7, -11);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(5, -1);
  ctx.lineTo(22, 13);
  ctx.lineTo(16, -6);
  ctx.lineTo(7, -11);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Extra forward canard fins on upgraded chassis tiers
  if (p.stats.shipTier >= 1) {
    ctx.fillStyle = '#0e283b';
    ctx.strokeStyle = accent;
    ctx.beginPath();
    ctx.moveTo(-8, -8);
    ctx.lineTo(-16, -15);
    ctx.lineTo(-11, -3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(8, -8);
    ctx.lineTo(16, -15);
    ctx.lineTo(11, -3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Central sleek fuselage
  ctx.fillStyle = p.hitFlash > 0 ? '#ffffff' : '#e6f6ff';
  ctx.strokeStyle = accent;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(0, -24);
  ctx.lineTo(9, 4);
  ctx.lineTo(6, 13);
  ctx.lineTo(-6, 13);
  ctx.lineTo(-9, 4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Cockpit canopy
  if (p.hitFlash <= 0) {
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.ellipse(0, -6, 3.6, 7.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(-1, -8, 1.3, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Brief muzzle flash
  if (p.muzzleFlash > 0) {
    ctx.fillStyle = '#e8ffff';
    ctx.globalAlpha = Math.min(1, p.muzzleFlash * 16);
    ctx.beginPath();
    ctx.arc(0, -25, 5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawBullets(ctx: CanvasRenderingContext2D, bullets: Bullet[]): void {
  for (let i = 0; i < bullets.length; i++) {
    const b = bullets[i];
    ctx.save();
    ctx.translate(b.x, b.y);
    const angle = Math.atan2(b.vy, b.vx) + Math.PI * 0.5;
    ctx.rotate(angle);

    // Outer glow aura
    ctx.fillStyle = b.color;
    ctx.globalAlpha = 0.4;
    ctx.beginPath();
    ctx.roundRect(-b.radius * 1.4, -13, b.radius * 2.8, 22, b.radius);
    ctx.fill();

    // Bright core bolt
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#f2ffff';
    ctx.beginPath();
    ctx.roundRect(-b.radius * 0.65, -11, b.radius * 1.3, 17, b.radius * 0.65);
    ctx.fill();
    ctx.restore();
  }
}

function drawEnemyShots(ctx: CanvasRenderingContext2D, shots: EnemyShot[]): void {
  for (let i = 0; i < shots.length; i++) {
    const s = shots[i];
    ctx.save();
    ctx.translate(s.x, s.y);
    if (s.kind === 'lance') {
      const angle = Math.atan2(s.vy, s.vx) - Math.PI * 0.5;
      ctx.rotate(angle);
      ctx.fillStyle = 'rgba(255, 174, 79, 0.35)';
      ctx.beginPath();
      ctx.roundRect(-6, -13, 12, 26, 6);
      ctx.fill();
      ctx.fillStyle = '#ffae4f';
      ctx.beginPath();
      ctx.moveTo(0, 12);
      ctx.lineTo(4, -4);
      ctx.lineTo(0, -10);
      ctx.lineTo(-4, -4);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#fff5df';
      ctx.fillRect(-1.5, -5, 3, 11);
    } else if (s.kind === 'orb') {
      ctx.fillStyle = 'rgba(255, 59, 154, 0.32)';
      ctx.beginPath();
      ctx.arc(0, 0, s.r * 1.75, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ff4b91';
      ctx.beginPath();
      ctx.arc(0, 0, s.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffeaf3';
      ctx.beginPath();
      ctx.arc(0, 0, s.r * 0.45, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = 'rgba(255, 82, 134, 0.35)';
      ctx.beginPath();
      ctx.arc(0, 0, s.r * 1.65, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ff4f86';
      ctx.beginPath();
      ctx.arc(0, 0, s.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff1f5';
      ctx.beginPath();
      ctx.arc(-1, -1, s.r * 0.42, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

function drawOrbs(ctx: CanvasRenderingContext2D, orbs: EnergyOrb[]): void {
  for (let i = 0; i < orbs.length; i++) {
    const o = orbs[i];
    const pulse = 1 + Math.sin(o.phase) * 0.14;
    const isShield = o.kind === 'shield';
    ctx.save();
    ctx.translate(o.x, o.y);

    // Subtle outer halo
    ctx.fillStyle = isShield ? 'rgba(94, 255, 200, 0.25)' : 'rgba(89, 243, 255, 0.25)';
    ctx.beginPath();
    ctx.arc(0, 0, o.r * pulse * 1.85, 0, Math.PI * 2);
    ctx.fill();

    if (isShield) {
      ctx.fillStyle = '#5effc8';
      ctx.strokeStyle = '#eafff6';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(0, -o.r * 1.15);
      ctx.lineTo(o.r * 0.95, -o.r * 0.45);
      ctx.lineTo(o.r * 0.72, o.r * 0.65);
      ctx.lineTo(0, o.r * 1.15);
      ctx.lineTo(-o.r * 0.72, o.r * 0.65);
      ctx.lineTo(-o.r * 0.95, -o.r * 0.45);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.fillStyle = '#59f3ff';
      ctx.beginPath();
      ctx.arc(0, 0, o.r * pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ecffff';
      ctx.beginPath();
      ctx.arc(-o.r * 0.25, -o.r * 0.25, o.r * 0.35, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

function drawFloatingTexts(ctx: CanvasRenderingContext2D, items: FloatingText[]): void {
  if (items.length === 0) return;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let i = 0; i < items.length; i++) {
    const f = items[i];
    const alpha = Math.max(0, Math.min(1, f.life / f.maxLife));
    ctx.globalAlpha = alpha;
    ctx.font = `700 ${Math.round(13 * f.scale)}px "JetBrains Mono", monospace`;
    ctx.strokeStyle = 'rgba(6, 9, 19, 0.9)';
    ctx.lineWidth = 3;
    ctx.strokeText(f.text, f.x, f.y);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.restore();
}

export function renderFrame(ctx: CanvasRenderingContext2D, state: RenderState): void {
  const { layout } = state;
  ctx.save();
  if (state.shakeX !== 0 || state.shakeY !== 0) {
    ctx.translate(state.shakeX, state.shakeY);
  }

  drawNebulaAndBackdrop(ctx, layout, state.elapsed, state.stormTimer, state.speedBoostTimer);
  drawStars(ctx, state.stars, state.elapsed, state.speedBoostTimer);

  // Subtle ambient vignette at top & bottom for HUD legibility
  for (let i = 0; i < state.asteroids.length; i++) {
    drawAsteroid(ctx, state.asteroids[i]);
  }
  for (let i = 0; i < state.raiders.length; i++) {
    drawRaider(ctx, state.raiders[i], state.elapsed);
  }
  if (state.boss) {
    drawBossShip(ctx, state.boss, state.elapsed);
  }
  drawOrbs(ctx, state.orbs);
  drawBullets(ctx, state.bullets);
  drawEnemyShots(ctx, state.enemyShots);
  state.particles.draw(ctx);

  drawPlayerShip(ctx, state.player, state.elapsed, state.speedBoostTimer);
  drawFloatingTexts(ctx, state.floatingTexts);

  // Brief upgrade install energy flash
  if (state.upgradeFlash > 0) {
    ctx.fillStyle = `rgba(89, 243, 255, ${state.upgradeFlash * 0.16})`;
    ctx.fillRect(0, 0, layout.viewWidth, layout.viewHeight);
  }

  // Damage peripheral screen vignette
  if (state.damageVignette > 0) {
    const vGrad = ctx.createRadialGradient(
      layout.viewWidth * 0.5,
      layout.viewHeight * 0.5,
      layout.viewHeight * 0.25,
      layout.viewWidth * 0.5,
      layout.viewHeight * 0.5,
      Math.max(layout.viewWidth, layout.viewHeight) * 0.65
    );
    vGrad.addColorStop(0, 'rgba(255, 50, 90, 0)');
    vGrad.addColorStop(1, `rgba(255, 45, 90, ${state.damageVignette * 0.42})`);
    ctx.fillStyle = vGrad;
    ctx.fillRect(0, 0, layout.viewWidth, layout.viewHeight);
  }

  ctx.restore();
}
