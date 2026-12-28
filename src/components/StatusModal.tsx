import type { HudSnapshot } from '../game/types';

interface PauseModalProps {
  hud: HudSnapshot;
  onResume: () => void;
  onRestart: () => void;
  onTitle: () => void;
}

export function PauseModal({ hud, onResume, onRestart, onTitle }: PauseModalProps) {
  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-5 bg-[#040711]/78"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pause-heading"
    >
      <div className="w-full max-w-[380px] rounded-2xl bg-[#0b1224] border border-[#8aa8ff]/25 shadow-[0_24px_70px_rgba(0,0,0,0.72)] p-6 text-center">
        <div className="font-mono-num text-[11px] tracking-[0.24em] text-[#59f3ff]">PAUSED</div>
        <h2
          id="pause-heading"
          className="mt-1 font-display text-4xl font-extrabold tracking-[0.08em] text-[#f4f9ff]"
        >
          HOLD POSITION
        </h2>

        <div className="mt-5 grid grid-cols-3 gap-2 py-3 border-y border-[#8aa8ff]/15 font-mono-num">
          <div>
            <div className="text-[10px] tracking-[0.16em] text-[#8a9bc2]">SCORE</div>
            <div className="mt-0.5 text-lg font-bold text-[#f4f9ff]">{hud.score}</div>
          </div>
          <div>
            <div className="text-[10px] tracking-[0.16em] text-[#8a9bc2]">BOSSES</div>
            <div className="mt-0.5 text-lg font-bold text-[#ff8ab0]">{hud.bossCount}</div>
          </div>
          <div>
            <div className="text-[10px] tracking-[0.16em] text-[#8a9bc2]">ROCKS</div>
            <div className="mt-0.5 text-lg font-bold text-[#ffbe5c]">{hud.asteroidsDestroyed}</div>
          </div>
        </div>

        <div className="mt-5 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onResume}
            className="w-full py-3 rounded-lg bg-[#59f3ff] hover:bg-[#82f7ff] text-[#05111c] font-display text-xl font-extrabold tracking-[0.12em] cursor-pointer transition-colors"
          >
            RESUME
          </button>
          <button
            type="button"
            onClick={onRestart}
            className="w-full py-2.5 rounded-lg bg-[#14203c] hover:bg-[#1b2b4f] border border-[#8aa8ff]/25 text-[#e4eeff] font-display text-lg font-bold tracking-[0.1em] cursor-pointer transition-colors"
          >
            RESTART RUN
          </button>
          <button
            type="button"
            onClick={onTitle}
            className="w-full py-2 rounded-lg text-[#8fa2c9] hover:text-[#e4eeff] font-mono-num text-xs tracking-[0.16em] cursor-pointer transition-colors"
          >
            RETURN TO TITLE
          </button>
        </div>
      </div>
    </div>
  );
}

interface GameOverModalProps {
  hud: HudSnapshot;
  onRestart: () => void;
  onTitle: () => void;
}

export function GameOverModal({ hud, onRestart, onTitle }: GameOverModalProps) {
  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-5 bg-[#040711]/82"
      role="dialog"
      aria-modal="true"
      aria-labelledby="gameover-heading"
    >
      <div className="w-full max-w-[420px] rounded-2xl bg-[#0b1224] border border-[#ff4f7e]/35 shadow-[0_28px_80px_rgba(0,0,0,0.78)] p-6 text-center">
        <div className="font-mono-num text-[11px] tracking-[0.22em] text-[#ff7ca1]">
          {hud.newBest ? 'NEW HIGH SCORE' : 'HULL BREACHED'}
        </div>
        <h2
          id="gameover-heading"
          className="mt-1 font-display text-5xl font-extrabold tracking-[0.06em] text-[#f4f9ff]"
        >
          RUN COMPLETE
        </h2>

        <div className="mt-5 grid grid-cols-2 gap-3 py-4 border-y border-[#8aa8ff]/15 font-mono-num">
          <div className="text-left pl-2">
            <div className="text-[10px] tracking-[0.16em] text-[#8a9bc2]">FINAL SCORE</div>
            <div className="mt-0.5 text-2xl font-bold text-[#59f3ff]">{hud.score}</div>
          </div>
          <div className="text-left pl-2">
            <div className="text-[10px] tracking-[0.16em] text-[#8a9bc2]">BEST SCORE</div>
            <div className="mt-0.5 text-2xl font-bold text-[#f4f9ff]">{hud.best}</div>
          </div>
          <div className="text-left pl-2">
            <div className="text-[10px] tracking-[0.16em] text-[#8a9bc2]">BOSSES DEFEATED</div>
            <div className="mt-0.5 text-xl font-bold text-[#ff8ab0]">{hud.bossCount}</div>
          </div>
          <div className="text-left pl-2">
            <div className="text-[10px] tracking-[0.16em] text-[#8a9bc2]">ASTEROIDS BROKEN</div>
            <div className="mt-0.5 text-xl font-bold text-[#ffbe5c]">{hud.asteroidsDestroyed}</div>
          </div>
        </div>

        <div className="mt-3 font-mono-num text-[11px] tracking-[0.12em] text-[#8fa2c9]">
          {hud.lastBossReached !== 'NONE'
            ? `HIGHEST THREAT · ${hud.lastBossReached}`
            : `ASTEROID TIER · ${hud.asteroidTierLabel}`}
        </div>

        <div className="mt-5 flex flex-col gap-2.5">
          <button
            type="button"
            data-start="true"
            onClick={onRestart}
            className="w-full py-3.5 rounded-lg bg-[#59f3ff] hover:bg-[#82f7ff] text-[#05111c] font-display text-2xl font-extrabold tracking-[0.12em] cursor-pointer transition-colors"
          >
            PLAY AGAIN
          </button>
          <button
            type="button"
            onClick={onTitle}
            className="w-full py-2 rounded-lg text-[#8fa2c9] hover:text-[#e4eeff] font-mono-num text-xs tracking-[0.16em] cursor-pointer transition-colors"
          >
            TITLE SCREEN
          </button>
        </div>
      </div>
    </div>
  );
}
