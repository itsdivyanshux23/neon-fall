interface TitleOverlayProps {
  best: number;
  onStart: () => void;
}

export function TitleOverlay({ best, onStart }: TitleOverlayProps) {
  return (
    <div className="fixed inset-0 z-20 flex flex-col items-center justify-between px-6 py-10 pointer-events-none">
      {/* Top calm spacer with best score if recorded */}
      <div className="flex flex-col items-center gap-1 pt-2">
        {best > 0 && (
          <div className="font-mono-num text-xs tracking-[0.22em] text-[#9fb2dc]">
            BEST <span className="text-[#59f3ff] font-bold">{String(best).padStart(5, '0')}</span>
          </div>
        )}
      </div>

      {/* Center negative-space SVG Title Lockup + Primary CTA */}
      <div className="flex flex-col items-center text-center pointer-events-auto -mt-12">
        <svg
          viewBox="0 0 560 156"
          className="w-[min(92vw,490px)] h-auto drop-shadow-[0_12px_36px_rgba(0,0,0,0.65)]"
          role="img"
          aria-label="NEON FALL"
        >
          <defs>
            <linearGradient id="nfWordFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#f4faff" />
              <stop offset="100%" stopColor="#9cd7ff" />
            </linearGradient>
            <linearGradient id="nfAccentFill" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#59f3ff" />
              <stop offset="100%" stopColor="#5effc8" />
            </linearGradient>
          </defs>
          {/* Sleek top chevron wing emblem */}
          <path
            d="M280 8L304 28L280 22L256 28L280 8Z"
            fill="url(#nfAccentFill)"
          />
          <line x1="126" y1="22" x2="238" y2="22" stroke="#59f3ff" strokeOpacity="0.45" strokeWidth="1.5" />
          <line x1="322" y1="22" x2="434" y2="22" stroke="#59f3ff" strokeOpacity="0.45" strokeWidth="1.5" />
          {/* Display wordmark */}
          <text
            x="280"
            y="104"
            textAnchor="middle"
            fontFamily="Barlow Condensed, Outfit, sans-serif"
            fontWeight="800"
            fontSize="94"
            letterSpacing="10"
            fill="url(#nfWordFill)"
            stroke="#060913"
            strokeWidth="6"
            paintOrder="stroke fill"
          >
            NEON <tspan fill="url(#nfAccentFill)">FALL</tspan>
          </text>
          {/* Sharp bottom divider line */}
          <line x1="168" y1="122" x2="392" y2="122" stroke="#8aa8ff" strokeOpacity="0.32" strokeWidth="1.5" />
          <text
            x="280"
            y="144"
            textAnchor="middle"
            fontFamily="JetBrains Mono, monospace"
            fontWeight="500"
            fontSize="12"
            letterSpacing="5.5"
            fill="#9db2de"
          >
            SPACE SURVIVAL
          </text>
        </svg>

        <button
          type="button"
          data-start="true"
          onClick={onStart}
          className="mt-8 px-11 py-3.5 rounded-lg bg-[#59f3ff] hover:bg-[#82f7ff] active:scale-[0.97] text-[#05111c] font-display text-2xl font-extrabold tracking-[0.14em] transition-transform cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#59f3ff] shadow-[0_10px_34px_rgba(89,243,255,0.32)]"
        >
          START RUN
        </button>
      </div>

      {/* Flat borderless bottom control hint line */}
      <div className="pb-1 text-center font-mono-num text-[11px] tracking-[0.14em] text-[#8d9ec4]">
        DRAG OR ← / → / A / D STEER · AUTO-FIRE · P PAUSE · M SOUND
      </div>
    </div>
  );
}
