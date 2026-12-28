import type { UpgradeId } from '../game/types';

export function HullPipIcon({ state }: { state: 'full' | 'empty' }) {
  return (
    <svg viewBox="0 0 24 24" className="w-5 h-5" aria-hidden="true">
      <path
        d="M12 2.5L20 7.2V16.8L12 21.5L4 16.8V7.2L12 2.5Z"
        fill={state === 'full' ? '#ff4f7e' : 'rgba(20, 29, 52, 0.7)'}
        stroke={state === 'full' ? '#ffd5e0' : 'rgba(138, 152, 190, 0.45)'}
        strokeWidth="1.8"
      />
      {state === 'full' && (
        <path d="M12 6.2L16.2 8.7V11.2L12 8.7L7.8 11.2V8.7L12 6.2Z" fill="#ffe6ed" opacity="0.85" />
      )}
    </svg>
  );
}

export function ShieldPipIcon({ state }: { state: 'full' | 'empty' }) {
  return (
    <svg viewBox="0 0 24 24" className="w-5 h-5" aria-hidden="true">
      <path
        d="M12 2.8L19.5 6V12.2C19.5 16.6 16.3 20.1 12 21.4C7.7 20.1 4.5 16.6 4.5 12.2V6L12 2.8Z"
        fill={state === 'full' ? '#59f3ff' : 'rgba(16, 26, 46, 0.65)'}
        stroke={state === 'full' ? '#e8ffff' : 'rgba(89, 243, 255, 0.32)'}
        strokeWidth="1.8"
      />
      {state === 'full' && (
        <path d="M12 6.3L16 8V11.2L12 9.4L8 11.2V8L12 6.3Z" fill="#ecffff" opacity="0.9" />
      )}
    </svg>
  );
}

export function UpgradeIcon({ id }: { id: UpgradeId }) {
  switch (id) {
    case 'spread':
      return (
        <svg viewBox="0 0 24 24" className="w-7 h-7" fill="none" aria-hidden="true">
          <path d="M12 4L14.5 16H9.5L12 4Z" fill="#59f3ff" stroke="#eaffff" strokeWidth="1.3" />
          <path d="M5.5 7.5L8.5 17H5L5.5 7.5Z" fill="#59f3ff" opacity="0.82" />
          <path d="M18.5 7.5L19 17H15.5L18.5 7.5Z" fill="#59f3ff" opacity="0.82" />
          <rect x="7" y="18.5" width="10" height="2.2" rx="1.1" fill="#eaffff" opacity="0.7" />
        </svg>
      );
    case 'damage':
      return (
        <svg viewBox="0 0 24 24" className="w-7 h-7" fill="none" aria-hidden="true">
          <path
            d="M12 3L19 11.5L14.5 11.5L16.5 21L5 11.5L9.8 11.5L12 3Z"
            fill="#ffbe5c"
            stroke="#fff5de"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'firerate':
      return (
        <svg viewBox="0 0 24 24" className="w-7 h-7" fill="none" aria-hidden="true">
          <circle cx="12" cy="12" r="8" stroke="#5effc8" strokeWidth="1.8" opacity="0.55" />
          <path d="M12 6.5V12L16 14.5" stroke="#e8fff5" strokeWidth="2.1" strokeLinecap="round" />
          <path d="M18.5 4.5L21 7M21 4.5L18.5 7" stroke="#5effc8" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
    case 'pierce':
      return (
        <svg viewBox="0 0 24 24" className="w-7 h-7" fill="none" aria-hidden="true">
          <path d="M12 2.5L16 9H13.6V21.5H10.4V9H8L12 2.5Z" fill="#c092ff" stroke="#f6eeff" strokeWidth="1.3" />
          <path d="M4.5 12H8M16 12H19.5" stroke="#c092ff" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case 'speed':
      return (
        <svg viewBox="0 0 24 24" className="w-7 h-7" fill="none" aria-hidden="true">
          <path d="M6 15L12 6L18 15L12 12.5L6 15Z" fill="#c092ff" stroke="#f5ecff" strokeWidth="1.4" />
          <path d="M8 19L12 16.5L16 19" stroke="#59f3ff" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'shield':
      return (
        <svg viewBox="0 0 24 24" className="w-7 h-7" fill="none" aria-hidden="true">
          <path
            d="M12 3L19.5 6.2V12.4C19.5 16.8 16.2 20.1 12 21.4C7.8 20.1 4.5 16.8 4.5 12.4V6.2L12 3Z"
            fill="rgba(89, 243, 255, 0.25)"
            stroke="#59f3ff"
            strokeWidth="1.9"
          />
          <path d="M12 7L16 8.8V12.2C16 14.8 14.2 17 12 17.8" stroke="#ecffff" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
    case 'drone':
      return (
        <svg viewBox="0 0 24 24" className="w-7 h-7" fill="none" aria-hidden="true">
          <path d="M12 4L15 11H9L12 4Z" fill="#eafff6" opacity="0.55" />
          <path d="M5.5 9L8.8 17L5.5 15.2L2.2 17L5.5 9Z" fill="#5effc8" stroke="#eafff6" strokeWidth="1.2" />
          <path d="M18.5 9L21.8 17L18.5 15.2L15.2 17L18.5 9Z" fill="#5effc8" stroke="#eafff6" strokeWidth="1.2" />
        </svg>
      );
    case 'max_hull':
      return (
        <svg viewBox="0 0 24 24" className="w-7 h-7" fill="none" aria-hidden="true">
          <path
            d="M12 3L19.5 7.2V16.8L12 21L4.5 16.8V7.2L12 3Z"
            fill="rgba(255, 190, 92, 0.25)"
            stroke="#ffbe5c"
            strokeWidth="1.9"
          />
          <path d="M12 8.2V15.8M8.2 12H15.8" stroke="#fff4de" strokeWidth="2.1" strokeLinecap="round" />
        </svg>
      );
    case 'magnet':
      return (
        <svg viewBox="0 0 24 24" className="w-7 h-7" fill="none" aria-hidden="true">
          <path
            d="M7 5V12C7 14.8 9.2 17 12 17C14.8 17 17 14.8 17 12V5"
            stroke="#59f3ff"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
          <rect x="5" y="4" width="4" height="3.2" fill="#eaffff" rx="0.8" />
          <rect x="15" y="4" width="4" height="3.2" fill="#eaffff" rx="0.8" />
        </svg>
      );
    case 'hull_repair':
      return (
        <svg viewBox="0 0 24 24" className="w-7 h-7" fill="none" aria-hidden="true">
          <path
            d="M12 4.5C14.5 4.5 16.5 6 17.5 8C19 8.5 20 10 20 11.8C20 15.6 15.5 19.2 12 20.5C8.5 19.2 4 15.6 4 11.8C4 10 5 8.5 6.5 8C7.5 6 9.5 4.5 12 4.5Z"
            fill="rgba(255, 79, 126, 0.28)"
            stroke="#ff4f7e"
            strokeWidth="1.8"
          />
          <path d="M12 8.8V15.2M8.8 12H15.2" stroke="#ffeaf0" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
  }
}

export function BossClassIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
      <path
        d="M12 21L9 14L3 11L4.5 5.5L8.5 7.5L10 3.5H14L15.5 7.5L19.5 5.5L21 11L15 14L12 21Z"
        fill="#ff4f7e"
        stroke="#ffd6e2"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <circle cx="12" cy="11" r="2.2" fill="#fff0f5" />
    </svg>
  );
}
