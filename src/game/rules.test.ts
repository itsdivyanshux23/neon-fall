import test from 'node:test';
import assert from 'node:assert/strict';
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
  getBossTurretOffsets,
  getPlayerSpreadOffsets,
  rollUpgradeChoices,
} from './rules';

test('asteroids stay finite and become harder to break after score thresholds', () => {
  const low = computeAsteroidStats(50, 32, false, () => 0.5);
  const mid = computeAsteroidStats(450, 44, false, () => 0.5);
  const high = computeAsteroidStats(1400, 52, false, () => 0.5);
  const extreme = computeAsteroidStats(3200, 56, true, () => 0.5);

  for (const s of [low, mid, high, extreme]) {
    assert.ok(Number.isFinite(s.hp) && s.hp >= 1);
    assert.ok(Number.isFinite(s.maxHp) && s.maxHp === s.hp);
    assert.ok(Number.isFinite(s.vx));
    assert.ok(Number.isFinite(s.vyBase) && s.vyBase > 0);
  }

  assert.equal(low.hp, 1);
  assert.ok(mid.hp > low.hp, `expected mid (${mid.hp}) > low (${low.hp})`);
  assert.ok(high.hp > mid.hp, `expected high (${high.hp}) > mid (${mid.hp})`);
  assert.ok(extreme.hp > high.hp, `expected extreme (${extreme.hp}) > high (${high.hp})`);

  assert.equal(getAsteroidTier(0).level, 1);
  assert.ok(getAsteroidTier(700).level >= 3);
  assert.ok(getAsteroidTier(2800).level >= 6);
});

test('bosses scale up weapons and health strictly with higher score', () => {
  const b1 = computeBossSpec(150, 1);
  const b2 = computeBossSpec(900, 2);
  const b3 = computeBossSpec(2200, 3);
  const b4 = computeBossSpec(4000, 5);

  assert.ok(b1.weapons >= 2);
  assert.ok(b2.weapons > b1.weapons);
  assert.ok(b3.weapons > b2.weapons);
  assert.ok(b4.weapons >= b3.weapons);

  assert.ok(b2.hp > b1.hp);
  assert.ok(b3.hp > b2.hp);
  assert.ok(b4.hp > b3.hp);

  assert.equal(b1.bossClass, 'CORVETTE');
  assert.ok(['DESTROYER', 'DREADNOUGHT', 'LEVIATHAN'].includes(b4.bossClass));
});

test('boss entities create matching turret mounts and fire non-empty volleys', () => {
  const boss = createBossEntity(1, 1600, 3, 200, 600);
  const turrets = getBossTurretOffsets(boss);
  assert.equal(turrets.length, boss.weapons);
  assert.ok(boss.weapons >= 4);

  boss.y = boss.targetY;
  for (let p = 0; p < 3; p++) {
    boss.patternIndex = p;
    const shots = generateBossVolley(boss, 500, 700);
    assert.ok(shots.length >= 2, `pattern ${p} must spawn shots`);
    for (const shot of shots) {
      assert.ok(Number.isFinite(shot.x) && Number.isFinite(shot.y));
      assert.ok(Number.isFinite(shot.vx) && Number.isFinite(shot.vy));
      assert.ok(shot.vy > 0, 'boss shots must travel downward toward player');
    }
  }
});

test('upgrade roll always returns 3 unique choices and applies cleanly', () => {
  let stats = createInitialPlayerStats();
  const choices = rollUpgradeChoices(stats, () => 0.25);
  assert.equal(choices.length, 3);
  assert.equal(new Set(choices.map((c) => c.id)).size, 3);

  const afterSpread = applyUpgrade(stats, 'spread').stats;
  assert.equal(afterSpread.fireLevel, 2);
  assert.equal(getPlayerSpreadOffsets(afterSpread.fireLevel).length, 2);

  const afterDmg = applyUpgrade(afterSpread, 'damage').stats;
  assert.equal(afterDmg.damage, 2);

  const afterShield = applyUpgrade(afterDmg, 'shield').stats;
  assert.equal(afterShield.maxShield, 2);
  assert.equal(afterShield.shieldCharges, 2);

  const damaged = { ...afterShield, hull: 1, maxHull: 4 };
  const afterRepair = applyUpgrade(damaged, 'hull_repair').stats;
  assert.equal(afterRepair.hull, 3);

  // Even when maxed out, still returns 3 usable choices
  const maxed = {
    ...createInitialPlayerStats(),
    fireLevel: 5,
    damage: 6,
    fireRateLevel: 5,
    pierceLevel: 3,
    speedLevel: 4,
    hull: 4,
    maxHull: 6,
    shieldCharges: 1,
    maxShield: 3,
    droneLevel: 2,
    magnetLevel: 3,
    shipTier: 3,
  };
  const maxedChoices = rollUpgradeChoices(maxed, () => 0.5);
  assert.equal(maxedChoices.length, 3);
});

test('collision helpers and arena layout stay accurate across desktop and mobile', () => {
  assert.equal(circleCircleHit(0, 0, 10, 15, 0, 10), true);
  assert.equal(circleCircleHit(0, 0, 10, 25, 0, 10), false);

  assert.equal(circleRectHit(10, 10, 5, 12, 5, 20, 20), true);
  assert.equal(circleRectHit(0, 0, 5, 20, 20, 10, 10), false);

  const desktop = getArenaLayout(1440, 900);
  assert.equal(desktop.isWide, true);
  assert.ok(desktop.laneWidth >= 560 && desktop.laneWidth <= 720);
  assert.equal(Math.round(desktop.laneLeft + desktop.laneWidth), Math.round(desktop.laneRight));

  const mobile = getArenaLayout(390, 844);
  assert.equal(mobile.isWide, false);
  assert.equal(mobile.laneLeft, 0);
  assert.equal(mobile.laneWidth, 390);
});
