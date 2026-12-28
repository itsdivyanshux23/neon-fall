import { useCallback, useEffect, useRef, useState } from 'react';
import { GameHud } from './components/GameHud';
import { GameOverModal, PauseModal } from './components/StatusModal';
import { TitleOverlay } from './components/TitleOverlay';
import { UpgradeModal } from './components/UpgradeModal';
import { NeonFallEngine } from './game/engine';
import { createInitialPlayerStats } from './game/rules';
import type { HudSnapshot, UpgradeId } from './game/types';

const INITIAL_HUD: HudSnapshot = {
  phase: 'title',
  score: 0,
  best: 0,
  hull: 3,
  maxHull: 3,
  shieldCharges: 1,
  maxShield: 1,
  combo: 1,
  comboTimerRatio: 0,
  asteroidTierLabel: 'STANDARD ROCK',
  asteroidTierLevel: 1,
  bossCount: 0,
  asteroidsDestroyed: 0,
  bossActive: false,
  bossTitle: '',
  bossClass: null,
  bossHp: 0,
  bossMaxHp: 0,
  bossDisplayHp: 0,
  bossWeapons: 0,
  bossEnraged: false,
  nextBossSeconds: 15,
  muted: false,
  bannerText: '',
  bannerTone: 'cyan',
  bannerVisible: false,
  upgradeChoices: [],
  pendingBoss: null,
  stats: createInitialPlayerStats(),
  elapsedSeconds: 0,
  newBest: false,
  lastBossReached: 'NONE',
};

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<NeonFallEngine | null>(null);
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const engine = new NeonFallEngine(canvas, (snapshot) => {
      setHud(snapshot);
    });
    engineRef.current = engine;
    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  const handleStart = useCallback(() => engineRef.current?.startRun(), []);
  const handleTogglePause = useCallback(() => engineRef.current?.togglePause(), []);
  const handleToggleMute = useCallback(() => engineRef.current?.toggleMute(), []);
  const handleReturnTitle = useCallback(() => engineRef.current?.returnToTitle(), []);
  const handleSelectUpgrade = useCallback(
    (id: UpgradeId) => engineRef.current?.selectUpgrade(id),
    []
  );

  return (
    <main className="relative w-screen h-[100dvh] overflow-hidden bg-[#060913]">
      <canvas
        ref={canvasRef}
        data-testid="game-canvas"
        className="block w-full h-full touch-none"
        aria-label="Neon Fall game arena"
      />

      {hud.phase === 'title' && <TitleOverlay best={hud.best} onStart={handleStart} />}

      {hud.phase !== 'title' && (
        <GameHud
          hud={hud}
          onTogglePause={handleTogglePause}
          onToggleMute={handleToggleMute}
        />
      )}

      {hud.phase === 'upgrade' && (
        <UpgradeModal
          choices={hud.upgradeChoices}
          pendingBoss={hud.pendingBoss}
          onSelect={handleSelectUpgrade}
        />
      )}

      {hud.phase === 'paused' && (
        <PauseModal
          hud={hud}
          onResume={handleTogglePause}
          onRestart={handleStart}
          onTitle={handleReturnTitle}
        />
      )}

      {hud.phase === 'gameover' && (
        <GameOverModal
          hud={hud}
          onRestart={handleStart}
          onTitle={handleReturnTitle}
        />
      )}
    </main>
  );
}
