import { Pause, Play, Volume2, VolumeX } from 'lucide-react';
import type { HudSnapshot } from '../game/types';
import { BossClassIcon, HullPipIcon, ShieldPipIcon } from './Icons';

interface GameHudProps {
  hud: HudSnapshot;
  onTogglePause: () => void;
  onToggleMute: () => void;
}

export function GameHud({ hud, onTogglePause, onToggleMute }: GameHudProps) {
  const hpPct = hud.bossMaxHp > 0 ? Math.max(0, Math.min(100, (hud.bossHp / hud.bossMaxHp) * 100)) : 0;
  const drainPct =
    hud.bossMaxHp > 0 ? Math.max(hpPct, Math.min(100, (hud.bossDisplayHp / hud.bossMaxHp) * 100)) : 0;

  return (
    <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between p-4 sm:p-5">
      {/* Top perimeter row */}
      <div className="flex items-start justify-between gap-4">
        {/* Top-left: Hull Integrity & Shield Matrix pips */}
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-1.5" aria-label={`Hull ${hud.hull} of ${hud.maxHull}`}>
            <span className="font-mono-num text-[10px] tracking-[0.2em] text-[#9eb0d6] mr-1">HULL</span>
            {Array.from({ length: hud.maxHull }).map((_, i) => (
              <HullPipIcon key={`h-${i}`} state={i < hud.hull ? 'full' : 'empty'} />
            ))}
          </div>
          {hud.maxShield > 0 && (
            <div className="flex items-center gap-1.5" aria-label={`Shield ${hud.shieldCharges} of ${hud.maxShield}`}>
              <span className="font-mono-num text-[10px] tracking-[0.2em] text-[#7ed9e8] mr-1">SHLD</span>
              {Array.from({ length: hud.maxShield }).map((_, i) => (
                <ShieldPipIcon key={`s-${i}`} state={i < hud.shieldCharges ? 'full' : 'empty'} />
              ))}
            </div>
          )}
          <div className="flex items-center gap-2 text-[10px] font-mono-num tracking-[0.14em] text-[#8fa1c7]">
            <span>{hud.asteroidTierLabel}</span>
            {hud.phase === 'playing' && !hud.bossActive && hud.nextBossSeconds > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-[#ff9bb8]">BOSS {hud.nextBossSeconds}S</span>
              </>
            )}
            {hud.stats.fireLevel > 1 && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-[#59f3ff]">GUN LV.{hud.stats.fireLevel}</span>
              </>
            )}
          </div>
        </div>

        {/* Center: Boss Warship Health Bar (only during active boss fights) */}
        {hud.bossActive && (
          <div
            className="hidden sm:flex flex-col items-center w-[min(42vw,380px)] pt-0.5"
            aria-label={`Boss ${hud.bossTitle}, ${hud.bossHp} of ${hud.bossMaxHp} HP, ${hud.bossWeapons} weapons`}
          >
            <div className="w-full flex items-center justify-between gap-2 mb-1">
              <div className="flex items-center gap-1.5 min-w-0">
                <BossClassIcon className="w-4 h-4 shrink-0" />
                <span className="font-display text-sm font-bold tracking-[0.1em] text-[#ffe1eb] truncate hud-boss-shadow">
                  {hud.bossTitle}
                </span>
              </div>
              <span className="font-mono-num text-[10px] font-bold tracking-[0.12em] text-[#ff9bb8] shrink-0 whitespace-nowrap">
                {hud.bossWeapons} GUNS · {hud.bossHp}/{hud.bossMaxHp}
              </span>
            </div>
            <div className="relative w-full h-2.5 rounded-sm bg-[#160b1c]/90 border border-[#ff4f7e]/45 overflow-hidden">
              <div
                className="absolute inset-y-0 left-0 bg-[#ffbe5c]/75 transition-[width] duration-150"
                style={{ width: `${drainPct}%` }}
              />
              <div
                className={`absolute inset-y-0 left-0 transition-[width] duration-75 ${
                  hud.bossEnraged ? 'bg-[#ff3058]' : 'bg-[#ff4f86]'
                }`}
                style={{ width: `${hpPct}%` }}
              />
            </div>
          </div>
        )}

        {/* Top-right: Score, Best, Combo & Utility buttons */}
        <div className="flex items-start gap-3 sm:gap-4">
          <div className="text-right leading-none">
            <div
              className="font-display text-4xl sm:text-5xl font-extrabold tracking-[0.02em] text-[#f4f9ff] font-mono-num hud-text-shadow"
              aria-label={`Score ${hud.score}`}
            >
              {String(hud.score).padStart(4, '0')}
            </div>
            <div className="mt-1 flex items-center justify-end gap-2 font-mono-num text-[10px] tracking-[0.16em] text-[#8ea0c7]">
              <span>BEST {String(hud.best).padStart(4, '0')}</span>
              {hud.combo > 1 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#ffbe5c] font-bold">{hud.combo}X</span>
                </>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1.5 pointer-events-auto pt-0.5">
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleMute();
              }}
              aria-label={hud.muted ? 'Unmute sound' : 'Mute sound'}
              title="Toggle Sound (M)"
              className="w-9 h-9 grid place-items-center rounded-lg bg-[#0d162a]/90 border border-[#8aa8ff]/25 text-[#d7e5ff] hover:border-[#59f3ff]/60 hover:text-[#59f3ff] transition-colors cursor-pointer"
            >
              {hud.muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onTogglePause();
              }}
              aria-label={hud.phase === 'paused' ? 'Resume game' : 'Pause game'}
              title="Pause (P)"
              className="w-9 h-9 grid place-items-center rounded-lg bg-[#0d162a]/90 border border-[#8aa8ff]/25 text-[#d7e5ff] hover:border-[#59f3ff]/60 hover:text-[#59f3ff] transition-colors cursor-pointer"
            >
              {hud.phase === 'paused' ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile boss health bar docked cleanly right under top row */}
      {hud.bossActive && (
        <div className="sm:hidden mt-2 flex flex-col items-center w-full">
          <div className="w-full flex items-center justify-between text-[10px] font-mono-num text-[#ffadc5] mb-1">
            <span className="truncate font-bold">{hud.bossTitle}</span>
            <span className="shrink-0 ml-2">
              {hud.bossWeapons}G · {hud.bossHp}/{hud.bossMaxHp}
            </span>
          </div>
          <div className="relative w-full h-2 rounded-sm bg-[#160b1c]/90 border border-[#ff4f7e]/45 overflow-hidden">
            <div
              className="absolute inset-y-0 left-0 bg-[#ffbe5c]/75"
              style={{ width: `${drainPct}%` }}
            />
            <div
              className={`absolute inset-y-0 left-0 ${hud.bossEnraged ? 'bg-[#ff3058]' : 'bg-[#ff4f86]'}`}
              style={{ width: `${hpPct}%` }}
            />
          </div>
        </div>
      )}

      {/* Transient mid-top event callout (brief wave/boss notice, never blocks center playfield) */}
      {hud.bannerVisible && (
        <div className="mb-auto mt-10 flex justify-center">
          <div
            className={`font-display text-lg sm:text-xl font-bold tracking-[0.16em] px-4 py-1 ${
              hud.bannerTone === 'crimson'
                ? 'text-[#ff7ca1] hud-boss-shadow'
                : hud.bannerTone === 'amber'
                  ? 'text-[#ffcb70]'
                  : 'text-[#6cf4ff] hud-text-shadow'
            }`}
          >
            {hud.bannerText}
          </div>
        </div>
      )}

      {/* Subtle bottom spacer keeping center unobstructed */}
      <div />
    </div>
  );
}
