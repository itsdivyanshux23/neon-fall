export type GamePhase = 'title' | 'playing' | 'upgrade' | 'paused' | 'gameover';

export type BossClass =
  | 'CORVETTE'
  | 'FRIGATE'
  | 'DESTROYER'
  | 'DREADNOUGHT'
  | 'LEVIATHAN';

export type UpgradeId =
  | 'spread'
  | 'damage'
  | 'firerate'
  | 'pierce'
  | 'speed'
  | 'hull_repair'
  | 'max_hull'
  | 'shield'
  | 'drone'
  | 'magnet';

export interface UpgradeDef {
  id: UpgradeId;
  name: string;
  role: string;
  detail: string;
  accent: 'cyan' | 'amber' | 'mint' | 'violet' | 'crimson';
  maxLevel: number;
  currentLevel: number;
  nextLevel: number;
}

export interface PlayerStats {
  fireLevel: number; // 1..5 (spread projectiles: 1, 2, 3, 4, 5)
  damage: number; // 1..6 per bolt
  fireRateLevel: number; // 1..5
  pierceLevel: number; // 0..3 (bolts pass through extra asteroids)
  speedLevel: number; // 1..4
  hull: number;
  maxHull: number; // 3..6
  shieldCharges: number; // 0..3 rechargeable per boss or pickup
  maxShield: number; // 0..3
  droneLevel: number; // 0..2 flanking wing drones
  magnetLevel: number; // 0..3 energy orb pull radius
  shipTier: number; // 0..3 visual chassis evolution
}

export interface PlayerEntity {
  x: number;
  y: number;
  vx: number;
  r: number;
  bank: number; // -1..1 smooth roll tilt
  invulnTimer: number;
  hitFlash: number;
  shieldPulse: number;
  muzzleFlash: number;
  fireCooldown: number;
  droneCooldown: number;
  stats: PlayerStats;
}

export type AsteroidKind = 'rock' | 'iron' | 'obsidian' | 'core';

export interface Asteroid {
  id: number;
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  rot: number;
  spin: number;
  shape: number;
  seed: number;
  hp: number;
  maxHp: number;
  kind: AsteroidKind;
  flash: number;
  isStorm: boolean;
  scoreValue: number;
  koTimer: number; // > 0 when breaking apart briefly? No, instant burst + debris
}

export interface Raider {
  id: number;
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  hp: number;
  maxHp: number;
  flash: number;
  fireTimer: number;
  telegraph: number;
  phase: number;
  scoreValue: number;
}

export interface BossEntity {
  id: number;
  tier: number;
  bossClass: BossClass;
  title: string;
  x: number;
  y: number;
  targetY: number;
  w: number;
  h: number;
  vx: number;
  hp: number;
  maxHp: number;
  displayHp: number; // delayed trailing drain bar
  weapons: number; // visible turret count & shot multiplier
  phase: number;
  flash: number;
  fireCooldown: number;
  telegraphTimer: number; // > 0 when charging next volley
  telegraphDuration: number;
  patternIndex: number;
  enraged: boolean;
  entryDone: boolean;
  koTimer: number; // > 0 during KO explosion sequence
}

export interface Bullet {
  x: number;
  y: number;
  vx: number;
  vy: number;
  damage: number;
  pierce: number;
  fromDrone: boolean;
  color: string;
  radius: number;
  hitIds: Set<number>;
}

export interface EnemyShot {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  kind: 'plasma' | 'lance' | 'orb';
  color: string;
  life: number;
}

export interface EnergyOrb {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  phase: number;
  value: number;
  kind: 'energy' | 'shield';
}

export interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  scale: number;
}

export interface BossPreview {
  tier: number;
  bossClass: BossClass;
  title: string;
  hp: number;
  weapons: number;
  threatLabel: string;
}

export interface ArenaLayout {
  viewWidth: number;
  viewHeight: number;
  laneLeft: number;
  laneRight: number;
  laneWidth: number;
  isWide: boolean;
}

export interface HudSnapshot {
  phase: GamePhase;
  score: number;
  best: number;
  hull: number;
  maxHull: number;
  shieldCharges: number;
  maxShield: number;
  combo: number;
  comboTimerRatio: number;
  asteroidTierLabel: string;
  asteroidTierLevel: number;
  bossCount: number;
  asteroidsDestroyed: number;
  bossActive: boolean;
  bossTitle: string;
  bossClass: BossClass | null;
  bossHp: number;
  bossMaxHp: number;
  bossDisplayHp: number;
  bossWeapons: number;
  bossEnraged: boolean;
  nextBossSeconds: number;
  muted: boolean;
  bannerText: string;
  bannerTone: 'cyan' | 'amber' | 'crimson';
  bannerVisible: boolean;
  upgradeChoices: UpgradeDef[];
  pendingBoss: BossPreview | null;
  stats: PlayerStats;
  elapsedSeconds: number;
  newBest: boolean;
  lastBossReached: string;
}
