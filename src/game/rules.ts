import type {
  ArenaLayout,
  AsteroidKind,
  BossClass,
  BossEntity,
  BossPreview,
  EnemyShot,
  PlayerStats,
  UpgradeDef,
  UpgradeId,
} from './types';

export function getArenaLayout(viewWidth: number, viewHeight: number): ArenaLayout {
  const safeW = Math.max(320, viewWidth);
  const safeH = Math.max(480, viewHeight);
  const isWide = safeW >= 780;
  const maxLane = Math.min(safeW, Math.max(560, Math.min(720, Math.round(safeH * 0.78))));
  const laneWidth = isWide ? maxLane : safeW;
  const laneLeft = Math.round((safeW - laneWidth) * 0.5);
  return {
    viewWidth: safeW,
    viewHeight: safeH,
    laneLeft,
    laneRight: laneLeft + laneWidth,
    laneWidth,
    isWide,
  };
}

export function createInitialPlayerStats(): PlayerStats {
  return {
    fireLevel: 1,
    damage: 1,
    fireRateLevel: 1,
    pierceLevel: 0,
    speedLevel: 1,
    hull: 3,
    maxHull: 3,
    shieldCharges: 1,
    maxShield: 1,
    droneLevel: 0,
    magnetLevel: 0,
    shipTier: 0,
  };
}

export function getPlayerFireCooldown(fireRateLevel: number, speedBoostActive = false): number {
  const base = Math.max(0.085, 0.23 - (fireRateLevel - 1) * 0.032);
  return speedBoostActive ? base * 0.78 : base;
}

export function getPlayerSpreadOffsets(fireLevel: number): number[] {
  switch (Math.max(1, Math.min(5, fireLevel))) {
    case 1:
      return [0];
    case 2:
      return [-7, 7];
    case 3:
      return [-13, 0, 13];
    case 4:
      return [-18, -6, 6, 18];
    default:
      return [-24, -12, 0, 12, 24];
  }
}

export function getPlayerSpeedFactor(speedLevel: number, speedBoostActive = false): number {
  const base = 0.85 + (speedLevel - 1) * 0.14;
  return speedBoostActive ? base * 1.24 : base;
}

export function getMagnetRadius(magnetLevel: number): number {
  return 56 + magnetLevel * 48;
}

export function getAsteroidTier(score: number): {
  level: number;
  label: string;
  baseHp: number;
  speedMult: number;
} {
  const s = Math.max(0, score);
  if (s < 250) {
    return { level: 1, label: 'STANDARD ROCK', baseHp: 1, speedMult: 1.0 };
  }
  if (s < 600) {
    return { level: 2, label: 'HARDENED SHALE', baseHp: 2, speedMult: 1.1 };
  }
  if (s < 1100) {
    return { level: 3, label: 'IRON METEOR', baseHp: 3, speedMult: 1.2 };
  }
  if (s < 1800) {
    return { level: 4, label: 'ARMORED CHONDRITE', baseHp: 4, speedMult: 1.32 };
  }
  if (s < 2700) {
    return { level: 5, label: 'OBSIDIAN CRUST', baseHp: 6, speedMult: 1.44 };
  }
  const extraTiers = Math.floor((s - 2700) / 900);
  return {
    level: 6 + extraTiers,
    label: 'CORE DREADROCK',
    baseHp: 8 + extraTiers * 2,
    speedMult: Math.min(1.85, 1.54 + extraTiers * 0.08),
  };
}

export function computeAsteroidStats(
  score: number,
  width: number,
  isStorm: boolean,
  rng: () => number = Math.random
): {
  hp: number;
  maxHp: number;
  kind: AsteroidKind;
  vx: number;
  vyBase: number;
  scoreValue: number;
} {
  const tier = getAsteroidTier(score);
  const sizeRatio = Math.max(0, Math.min(1, (width - 26) / 38));
  // Large rocks after score 250 take meaningfully more hits than pebbles
  const sizeBonus = tier.level >= 2 ? (sizeRatio > 0.62 ? 2 : sizeRatio > 0.3 ? 1 : 0) : sizeRatio > 0.8 ? 1 : 0;
  const stormBonus = isStorm && tier.level >= 2 ? 1 : 0;
  const hp = Math.max(1, tier.baseHp + sizeBonus + stormBonus);

  let kind: AsteroidKind = 'rock';
  if (hp >= 8) kind = 'core';
  else if (hp >= 5) kind = 'obsidian';
  else if (hp >= 2) kind = 'iron';

  const maxDrift = isStorm ? 36 + tier.level * 9 : 14 + tier.level * 6;
  const vx = (rng() - 0.5) * 2 * maxDrift;
  const vyBase = (130 + Math.min(175, score * 0.07)) * tier.speedMult * (isStorm ? 1.18 : 1.0);
  const scoreValue = 16 + hp * 8 + (isStorm ? 8 : 0);

  return { hp, maxHp: hp, kind, vx, vyBase, scoreValue };
}

const BOSS_CLASSES: Array<{ bossClass: BossClass; titles: string[] }> = [
  { bossClass: 'CORVETTE', titles: ['VANGUARD RAIDER', 'CRIMSON LANCER'] },
  { bossClass: 'FRIGATE', titles: ['IRON VULTURE', 'VIPER FRIGATE'] },
  { bossClass: 'DESTROYER', titles: ['STAR BREAKER', 'OBSIDIAN TALON'] },
  { bossClass: 'DREADNOUGHT', titles: ['VOID SOVEREIGN', 'SOLAR REAVER'] },
  { bossClass: 'LEVIATHAN', titles: ['OMEGA CARRIER', 'ECLIPSE LEVIATHAN'] },
];

export function computeBossSpec(score: number, bossNumber: number): BossPreview {
  const safeScore = Math.max(0, score);
  const index = Math.max(0, bossNumber - 1);
  // Tier grows with both score AND how many bosses have appeared
  const scoreTier = Math.floor(safeScore / 650);
  const tier = Math.max(1, Math.min(12, index + 1 + Math.floor(scoreTier * 0.7)));
  const classIdx = Math.min(BOSS_CLASSES.length - 1, Math.floor((tier - 1) / 1.5));
  const entry = BOSS_CLASSES[classIdx];
  const title = entry.titles[index % entry.titles.length];

  // Weapon count scales directly with score & tier: 2 -> 3 -> 4 -> 5 -> 6 -> 7 -> 8+
  const weapons = Math.min(9, 2 + Math.floor(index * 0.9) + Math.floor(safeScore / 700));

  // Health scales meaningfully so higher-score bosses feel truly formidable
  const hp = Math.round(28 + index * 24 + safeScore * 0.045 + tier * 10);

  const threatLabel =
    weapons >= 7
      ? 'EXTREME'
      : weapons >= 5
        ? 'SEVERE'
        : weapons >= 3
          ? 'HIGH'
          : 'MODERATE';

  return {
    tier,
    bossClass: entry.bossClass,
    title: `${title} MK-${tier}`,
    hp,
    weapons,
    threatLabel,
  };
}

export function createBossEntity(
  id: number,
  score: number,
  bossNumber: number,
  laneLeft: number,
  laneWidth: number
): BossEntity {
  const spec = computeBossSpec(score, bossNumber);
  const wScale = Math.min(1, 0.72 + (spec.tier - 1) * 0.05 + (spec.weapons - 2) * 0.025);
  const w = Math.round(Math.min(laneWidth * 0.62, Math.max(150, 260 * wScale)));
  const h = Math.round(Math.max(66, Math.min(118, w * 0.44)));

  return {
    id,
    tier: spec.tier,
    bossClass: spec.bossClass,
    title: spec.title,
    x: laneLeft + laneWidth * 0.5,
    y: -h - 24,
    targetY: Math.max(92, Math.min(138, 108 + spec.tier * 2)),
    w,
    h,
    vx: 72 + Math.min(130, spec.tier * 14),
    hp: spec.hp,
    maxHp: spec.hp,
    displayHp: spec.hp,
    weapons: spec.weapons,
    phase: 0,
    flash: 0,
    fireCooldown: 1.35,
    telegraphTimer: 0,
    telegraphDuration: Math.max(0.38, 0.62 - spec.tier * 0.02),
    patternIndex: 0,
    enraged: false,
    entryDone: false,
    koTimer: 0,
  };
}

export function getBossTurretOffsets(boss: Pick<BossEntity, 'w' | 'h' | 'weapons' | 'bossClass'>): Array<{ x: number; y: number }> {
  const count = Math.max(1, boss.weapons);
  const span = boss.w * 0.76;
  const offsets: Array<{ x: number; y: number }> = [];

  if (count === 1) {
    return [{ x: 0, y: boss.h * 0.42 }];
  }

  for (let i = 0; i < count; i++) {
    const t = i / (count - 1); // 0..1
    const nx = t * 2 - 1; // -1..1
    const x = nx * (span * 0.5);
    // Swept warship curve: inner cannons sit slightly further forward
    const y = boss.h * (0.28 + (1 - Math.abs(nx)) * 0.16);
    offsets.push({ x, y });
  }
  return offsets;
}

export function getBossFireCooldown(boss: Pick<BossEntity, 'tier' | 'weapons' | 'enraged'>): number {
  const base = Math.max(0.72, 1.85 - boss.tier * 0.11 - boss.weapons * 0.05);
  return boss.enraged ? base * 0.78 : base;
}

export function generateBossVolley(
  boss: BossEntity,
  playerX: number,
  playerY: number
): EnemyShot[] {
  const turrets = getBossTurretOffsets(boss);
  const shots: EnemyShot[] = [];
  const baseSpeed = 235 + Math.min(185, boss.tier * 18) + (boss.enraged ? 38 : 0);
  const pattern = boss.patternIndex % (boss.weapons >= 4 ? 3 : 2);

  if (pattern === 0) {
    // Broadside Volley: every mounted weapon turret fires downward with slight fan
    turrets.forEach((turret, idx) => {
      const spreadAngle =
        turrets.length > 1
          ? ((idx / (turrets.length - 1)) - 0.5) * Math.min(0.68, 0.18 + turrets.length * 0.065)
          : 0;
      const angle = Math.PI * 0.5 + spreadAngle;
      shots.push({
        x: boss.x + turret.x,
        y: boss.y + turret.y,
        vx: Math.cos(angle) * baseSpeed,
        vy: Math.sin(angle) * baseSpeed,
        r: boss.enraged ? 5.5 : 5,
        kind: 'plasma',
        color: '#ff5286',
        life: 6,
      });
    });
  } else if (pattern === 1) {
    // Aimed Lance Burst: turrets angle toward player ship
    const activeCount = Math.min(turrets.length, boss.enraged ? turrets.length : Math.max(2, Math.ceil(turrets.length * 0.75)));
    const stride = turrets.length / activeCount;
    for (let k = 0; k < activeCount; k++) {
      const turret = turrets[Math.min(turrets.length - 1, Math.floor(k * stride))];
      const ox = boss.x + turret.x;
      const oy = boss.y + turret.y;
      const dx = playerX - ox;
      const dy = Math.max(40, playerY - oy);
      const baseAngle = Math.atan2(dy, dx);
      const clampedAngle = Math.max(Math.PI * 0.28, Math.min(Math.PI * 0.72, baseAngle));
      const jitter = (k - (activeCount - 1) * 0.5) * 0.06;
      const speed = baseSpeed * 1.12;
      shots.push({
        x: ox,
        y: oy,
        vx: Math.cos(clampedAngle + jitter) * speed,
        vy: Math.sin(clampedAngle + jitter) * speed,
        r: 4.5,
        kind: 'lance',
        color: '#ffae4f',
        life: 6,
      });
    }
  } else {
    // Heavy Orb Barrage + Flanking Shots (for high-weapon bosses)
    const centerOrbSpeed = baseSpeed * 0.85;
    const fanCount = Math.min(7, Math.max(3, Math.floor(boss.weapons * 0.85)));
    for (let k = 0; k < fanCount; k++) {
      const t = (k / (fanCount - 1)) - 0.5;
      const angle = Math.PI * 0.5 + t * 0.92;
      shots.push({
        x: boss.x + t * boss.w * 0.26,
        y: boss.y + boss.h * 0.42,
        vx: Math.cos(angle) * centerOrbSpeed,
        vy: Math.sin(angle) * centerOrbSpeed,
        r: 6.5,
        kind: 'orb',
        color: '#ff3b9a',
        life: 6,
      });
    }
    // Outer wing lances straight down
    const left = turrets[0];
    const right = turrets[turrets.length - 1];
    for (const wing of [left, right]) {
      shots.push({
        x: boss.x + wing.x,
        y: boss.y + wing.y,
        vx: 0,
        vy: baseSpeed * 1.18,
        r: 4.5,
        kind: 'lance',
        color: '#ffae4f',
        life: 6,
      });
    }
  }

  return shots;
}

interface UpgradeTemplate {
  id: UpgradeId;
  name: string;
  role: string;
  accent: UpgradeDef['accent'];
  maxLevel: number;
  getCurrentLevel: (s: PlayerStats) => number;
  getDetail: (s: PlayerStats) => string;
  available: (s: PlayerStats) => boolean;
}

const UPGRADE_TEMPLATES: UpgradeTemplate[] = [
  {
    id: 'spread',
    name: 'Multi-Blaster Array',
    role: 'Weapon Spread',
    accent: 'cyan',
    maxLevel: 5,
    getCurrentLevel: (s) => s.fireLevel,
    getDetail: (s) => `Fire ${s.fireLevel + 1} parallel plasma bolts per volley`,
    available: (s) => s.fireLevel < 5,
  },
  {
    id: 'damage',
    name: 'Heavy Plasma Core',
    role: 'Impact Damage',
    accent: 'amber',
    maxLevel: 6,
    getCurrentLevel: (s) => s.damage,
    getDetail: (s) => `Bolt damage ${s.damage} → ${s.damage + 1} against armor & bosses`,
    available: (s) => s.damage < 6,
  },
  {
    id: 'firerate',
    name: 'Overclocked Capacitors',
    role: 'Fire Rate',
    accent: 'mint',
    maxLevel: 5,
    getCurrentLevel: (s) => s.fireRateLevel,
    getDetail: (s) => `Boost blaster cycling speed by +18%`,
    available: (s) => s.fireRateLevel < 5,
  },
  {
    id: 'pierce',
    name: 'Rail-Tipped Bolts',
    role: 'Armor Piercing',
    accent: 'violet',
    maxLevel: 3,
    getCurrentLevel: (s) => s.pierceLevel,
    getDetail: (s) => `Bolts punch through +${s.pierceLevel + 1} extra asteroid${s.pierceLevel === 0 ? '' : 's'}`,
    available: (s) => s.pierceLevel < 3,
  },
  {
    id: 'shield',
    name: 'Aegis Deflector',
    role: 'Rechargeable Shield',
    accent: 'cyan',
    maxLevel: 3,
    getCurrentLevel: (s) => s.maxShield,
    getDetail: (s) =>
      s.shieldCharges < s.maxShield
        ? `Refill & expand shield matrix (${Math.min(3, s.maxShield + 1)} charges)`
        : `Add 1 extra deflecting shield charge`,
    available: (s) => s.maxShield < 3 || s.shieldCharges < s.maxShield,
  },
  {
    id: 'drone',
    name: 'Wing Interceptor',
    role: 'Auto Turret Drone',
    accent: 'mint',
    maxLevel: 2,
    getCurrentLevel: (s) => s.droneLevel,
    getDetail: (s) =>
      s.droneLevel === 0
        ? 'Deploy a flanking drone that fires extra support bolts'
        : 'Deploy a second wing drone for dual flanking fire',
    available: (s) => s.droneLevel < 2,
  },
  {
    id: 'max_hull',
    name: 'Reinforced Plating',
    role: 'Max Hull + Repair',
    accent: 'amber',
    maxLevel: 6,
    getCurrentLevel: (s) => s.maxHull,
    getDetail: (s) => `Max hull ${s.maxHull} → ${s.maxHull + 1} and restore +2 integrity`,
    available: (s) => s.maxHull < 6,
  },
  {
    id: 'speed',
    name: 'Vector Thrusters',
    role: 'Evasion Speed',
    accent: 'violet',
    maxLevel: 4,
    getCurrentLevel: (s) => s.speedLevel,
    getDetail: (s) => 'Sharper lateral thrust and faster dodging response',
    available: (s) => s.speedLevel < 4,
  },
  {
    id: 'magnet',
    name: 'Gravity Harvester',
    role: 'Energy Magnet',
    accent: 'cyan',
    maxLevel: 3,
    getCurrentLevel: (s) => s.magnetLevel,
    getDetail: (s) => 'Pull nearby energy orbs directly into your hull',
    available: (s) => s.magnetLevel < 3,
  },
  {
    id: 'hull_repair',
    name: 'Emergency Nanite Patch',
    role: 'Instant Repair',
    accent: 'crimson',
    maxLevel: 99,
    getCurrentLevel: () => 0,
    getDetail: (s) =>
      s.hull < s.maxHull
        ? `Restore hull integrity (${s.hull} → ${Math.min(s.maxHull, s.hull + 2)}/${s.maxHull}) + refill shield`
        : 'Fully recharge shield matrix and trigger an energy burst',
    available: () => true,
  },
];

export function rollUpgradeChoices(
  stats: PlayerStats,
  rng: () => number = Math.random
): UpgradeDef[] {
  const eligible = UPGRADE_TEMPLATES.filter((t) => {
    if (t.id === 'hull_repair') return stats.hull < stats.maxHull;
    return t.available(stats);
  });

  // Prioritize offensive upgrades first on early bosses so players feel immediate firepower growth
  const pool = [...eligible];
  const chosen: UpgradeTemplate[] = [];

  // Ensure at least one offensive upgrade if available
  const offensiveIds: UpgradeId[] = ['spread', 'damage', 'firerate', 'pierce', 'drone'];
  const offensivePool = pool.filter((t) => offensiveIds.includes(t.id));
  if (offensivePool.length > 0) {
    const first = offensivePool[Math.floor(rng() * offensivePool.length)];
    chosen.push(first);
    const idx = pool.findIndex((p) => p.id === first.id);
    if (idx >= 0) pool.splice(idx, 1);
  }

  while (chosen.length < 3 && pool.length > 0) {
    const idx = Math.floor(rng() * pool.length);
    chosen.push(pool.splice(idx, 1)[0]);
  }

  // Fallback repeatable upgrades if player maxed almost everything
  if (chosen.length < 3) {
    const fallbacks = UPGRADE_TEMPLATES.filter(
      (t) =>
        (t.id === 'hull_repair' || t.id === 'shield' || t.id === 'damage') &&
        !chosen.some((c) => c.id === t.id)
    );
    while (chosen.length < 3 && fallbacks.length > 0) {
      chosen.push(fallbacks.shift()!);
    }
  }

  return chosen.slice(0, 3).map((t) => {
    const cur = t.getCurrentLevel(stats);
    return {
      id: t.id,
      name: t.name,
      role: t.role,
      detail: t.getDetail(stats),
      accent: t.accent,
      maxLevel: t.maxLevel,
      currentLevel: cur,
      nextLevel: Math.min(t.maxLevel, cur + 1),
    };
  });
}

export function applyUpgrade(
  stats: PlayerStats,
  upgradeId: UpgradeId
): { stats: PlayerStats; summary: string } {
  const next: PlayerStats = { ...stats };
  let summary = 'UPGRADE INSTALLED';

  switch (upgradeId) {
    case 'spread':
      next.fireLevel = Math.min(5, next.fireLevel + 1);
      next.shipTier = Math.min(3, Math.max(next.shipTier, next.fireLevel - 1));
      summary = `MULTI-BLASTER LV.${next.fireLevel}`;
      break;
    case 'damage':
      next.damage = Math.min(8, next.damage + 1);
      summary = `PLASMA DAMAGE ${next.damage}`;
      break;
    case 'firerate':
      next.fireRateLevel = Math.min(5, next.fireRateLevel + 1);
      summary = `FIRE RATE LV.${next.fireRateLevel}`;
      break;
    case 'pierce':
      next.pierceLevel = Math.min(3, next.pierceLevel + 1);
      summary = `PIERCE +${next.pierceLevel}`;
      break;
    case 'speed':
      next.speedLevel = Math.min(4, next.speedLevel + 1);
      summary = `THRUSTERS LV.${next.speedLevel}`;
      break;
    case 'max_hull':
      next.maxHull = Math.min(6, next.maxHull + 1);
      next.hull = Math.min(next.maxHull, next.hull + 2);
      next.shipTier = Math.min(3, Math.max(next.shipTier, next.maxHull - 3));
      summary = `MAX HULL ${next.maxHull}`;
      break;
    case 'shield':
      if (next.maxShield < 3) next.maxShield += 1;
      next.shieldCharges = next.maxShield;
      summary = `SHIELD MATRIX ${next.shieldCharges}/${next.maxShield}`;
      break;
    case 'drone':
      next.droneLevel = Math.min(2, next.droneLevel + 1);
      next.shipTier = Math.min(3, Math.max(next.shipTier, next.droneLevel + 1));
      summary = `WING DRONE ×${next.droneLevel}`;
      break;
    case 'magnet':
      next.magnetLevel = Math.min(3, next.magnetLevel + 1);
      summary = `MAGNET LV.${next.magnetLevel}`;
      break;
    case 'hull_repair':
      next.hull = Math.min(next.maxHull, next.hull + 2);
      next.shieldCharges = next.maxShield;
      summary = `HULL REPAIRED ${next.hull}/${next.maxHull}`;
      break;
  }

  return { stats: next, summary };
}

export function circleCircleHit(
  ax: number,
  ay: number,
  ar: number,
  bx: number,
  by: number,
  br: number
): boolean {
  const dx = ax - bx;
  const dy = ay - by;
  const rr = ar + br;
  return dx * dx + dy * dy <= rr * rr;
}

export function circleRectHit(
  cx: number,
  cy: number,
  cr: number,
  rx: number,
  ry: number,
  rw: number,
  rh: number
): boolean {
  const closestX = Math.max(rx, Math.min(cx, rx + rw));
  const closestY = Math.max(ry, Math.min(cy, ry + rh));
  const dx = cx - closestX;
  const dy = cy - closestY;
  return dx * dx + dy * dy <= cr * cr;
}

export function getBossIntervalForNext(bossCount: number): number {
  // First boss arrives relatively briskly so players experience upgrades early; later bosses keep a crisp cadence
  if (bossCount === 0) return 15;
  return Math.max(19, 25 - Math.min(5, bossCount));
}
