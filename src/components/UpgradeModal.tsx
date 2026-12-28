import type { BossPreview, UpgradeDef, UpgradeId } from '../game/types';
import { BossClassIcon, UpgradeIcon } from './Icons';

interface UpgradeModalProps {
  choices: UpgradeDef[];
  pendingBoss: BossPreview | null;
  onSelect: (id: UpgradeId) => void;
}

const ACCENT_STYLES: Record<UpgradeDef['accent'], { border: string; iconBg: string; label: string; keyBg: string }> = {
  cyan: {
    border: 'border-[#59f3ff]/35 hover:border-[#59f3ff]',
    iconBg: 'bg-[#0e2638] border-[#59f3ff]/35',
    label: 'text-[#59f3ff]',
    keyBg: 'bg-[#59f3ff]/15 text-[#88f8ff]',
  },
  amber: {
    border: 'border-[#ffbe5c]/35 hover:border-[#ffbe5c]',
    iconBg: 'bg-[#2c2111] border-[#ffbe5c]/35',
    label: 'text-[#ffbe5c]',
    keyBg: 'bg-[#ffbe5c]/15 text-[#ffd592]',
  },
  mint: {
    border: 'border-[#5effc8]/35 hover:border-[#5effc8]',
    iconBg: 'bg-[#102924] border-[#5effc8]/35',
    label: 'text-[#5effc8]',
    keyBg: 'bg-[#5effc8]/15 text-[#9effde]',
  },
  violet: {
    border: 'border-[#c092ff]/35 hover:border-[#c092ff]',
    iconBg: 'bg-[#211535] border-[#c092ff]/35',
    label: 'text-[#c092ff]',
    keyBg: 'bg-[#c092ff]/15 text-[#dec5ff]',
  },
  crimson: {
    border: 'border-[#ff4f7e]/35 hover:border-[#ff4f7e]',
    iconBg: 'bg-[#2d1320] border-[#ff4f7e]/35',
    label: 'text-[#ff7ca1]',
    keyBg: 'bg-[#ff4f7e]/15 text-[#ffa4bc]',
  },
};

export function UpgradeModal({ choices, pendingBoss, onSelect }: UpgradeModalProps) {
  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-4 sm:p-6 bg-[#040711]/80"
      role="dialog"
      aria-modal="true"
      aria-labelledby="upgrade-heading"
    >
      <div className="w-full max-w-[780px] rounded-2xl bg-[#0b1224] border border-[#8aa8ff]/25 shadow-[0_28px_80px_rgba(0,0,0,0.75)] p-5 sm:p-7">
        {/* Header showing game is paused and incoming boss specs */}
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3 pb-5 border-b border-[#8aa8ff]/15">
          <div>
            <div className="font-mono-num text-[11px] tracking-[0.2em] text-[#59f3ff]">
              GAME PAUSED · BOSS INCOMING
            </div>
            <h2
              id="upgrade-heading"
              className="mt-1 font-display text-3xl sm:text-4xl font-extrabold tracking-[0.06em] text-[#f4f9ff]"
            >
              SELECT ONE UPGRADE
            </h2>
          </div>

          {pendingBoss && (
            <div className="flex items-center gap-3 px-3.5 py-2 rounded-lg bg-[#1d0f21] border border-[#ff4f7e]/40">
              <BossClassIcon className="w-6 h-6 shrink-0" />
              <div className="leading-tight">
                <div className="font-display text-base font-bold tracking-[0.08em] text-[#ffdce6]">
                  {pendingBoss.title}
                </div>
                <div className="font-mono-num text-[11px] tracking-[0.08em] text-[#ff93b2]">
                  {pendingBoss.bossClass} · {pendingBoss.weapons} GUNS · {pendingBoss.hp} HP
                </div>
              </div>
            </div>
          )}
        </div>

        {/* 3 Tactical Upgrade Cards */}
        <div className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          {choices.map((choice, idx) => {
            const style = ACCENT_STYLES[choice.accent];
            const isRepeatable = choice.maxLevel > 20;
            return (
              <button
                key={choice.id}
                type="button"
                data-upgrade-index={idx + 1}
                onClick={() => onSelect(choice.id)}
                className={`group flex sm:flex-col items-center sm:items-start text-left gap-3.5 sm:gap-0 p-4 rounded-xl bg-[#101a33] border ${style.border} transition-transform active:scale-[0.98] hover:-translate-y-0.5 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#59f3ff]`}
              >
                <div className="w-auto sm:w-full flex items-center justify-between gap-2">
                  <div className={`w-12 h-12 rounded-lg border grid place-items-center shrink-0 ${style.iconBg}`}>
                    <UpgradeIcon id={choice.id} />
                  </div>
                  <span
                    className={`hidden sm:inline-flex items-center justify-center w-6 h-6 rounded font-mono-num text-xs font-bold ${style.keyBg}`}
                  >
                    {idx + 1}
                  </span>
                </div>

                <div className="flex-1 sm:mt-4 min-w-0">
                  <div className={`font-mono-num text-[10px] tracking-[0.16em] uppercase ${style.label}`}>
                    {choice.role}
                    {!isRepeatable && ` · LV.${choice.currentLevel} → ${choice.nextLevel}`}
                  </div>
                  <div className="mt-1 font-display text-xl font-bold tracking-[0.04em] text-[#f3f7ff]">
                    {choice.name}
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#a6b5d8]">{choice.detail}</p>
                </div>

                <div className={`hidden sm:block mt-4 pt-3 w-full border-t border-[#8aa8ff]/12 font-mono-num text-[11px] font-bold tracking-[0.14em] ${style.label}`}>
                  INSTALL &amp; ENGAGE [{idx + 1}]
                </div>
              </button>
            );
          })}
        </div>

        <p className="mt-4 text-center font-mono-num text-[11px] tracking-[0.12em] text-[#7f92b8]">
          PRESS 1, 2, OR 3 OR CLICK AN UPGRADE TO RESUME BATTLE
        </p>
      </div>
    </div>
  );
}
