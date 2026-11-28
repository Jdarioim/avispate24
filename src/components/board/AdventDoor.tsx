import type { CSSProperties } from 'react';
import type { CalendarDoor, DoorReaction } from '../../types/calendar';

interface AdventDoorProps {
  door: CalendarDoor;
  isOpened: boolean;
  isOpening: boolean;
  isShaking: boolean;
  readyLabel?: string;
  minimalStyle?: boolean;
  reaction?: DoorReaction;
  onDoorClick: (door: CalendarDoor) => void;
}

export function AdventDoor({
  door,
  isOpened,
  isOpening,
  isShaking,
  readyLabel = 'Probar',
  minimalStyle = false,
  reaction,
  onDoorClick,
}: AdventDoorProps) {
  const slotStyle = {
    '--w': door.layout.w,
    '--h': door.layout.h,
    '--c6': door.layout.c6,
    '--r6': door.layout.r6,
    '--c4': door.layout.c4,
    '--r4': door.layout.r4,
  } as CSSProperties;

  const btnClasses = [
    'door-btn',
    isOpening ? 'is-opening' : '',
    isOpened ? 'is-opened' : '',
    isShaking ? 'is-shaking' : '',
  ]
    .filter(Boolean)
    .join(' ');

  const minimalReadyGlowStyle: CSSProperties | undefined =
    minimalStyle && door.unlocked && !door.isSpecialFinale
      ? {
          boxShadow:
            'inset 0 0 0 1px rgba(246, 217, 156, 0.48), 0 0 18px rgba(232, 194, 122, 0.16)',
        }
      : undefined;

  return (
    <div className="door-slot" style={slotStyle}>
      <button
        type="button"
        id={`advent-door-${door.day}`}
        className={btnClasses}
        data-day={door.day}
        data-variant={door.layout.variant}
        data-status={door.unlocked ? 'ready' : 'locked'}
        data-special={door.isSpecialFinale ? 'finale' : undefined}
        aria-label={
          door.unlocked
            ? `Puerta ${door.day}, disponible`
            : `Puerta ${door.day}, bloqueada hasta el ${door.day} de diciembre`
        }
        onClick={() => onDoorClick(door)}
      >
        {/* Interior de la puerta (collage vivo) */}
        <span className="door-cavity" aria-hidden="true">
          <span className="cavity-glow" />
          {!minimalStyle && reaction?.emoji && (
            <span className="cavity-reaction-pill">{reaction.emoji}</span>
          )}
          <span className="relative z-[2] flex w-full flex-col items-center justify-center gap-1">
            <span className="text-[clamp(1.3rem,3.2vw,1.9rem)] leading-none drop-shadow-[0_4px_8px_rgba(0,0,0,0.4)]">
              {door.thumb}
            </span>
            <span
              className="max-w-[95%] truncate text-[0.7rem] font-bold leading-tight"
              style={{ color: 'var(--accent-strong)' }}
            >
              {door.shortLabel}
            </span>
          </span>
        </span>

        {/* Hoja exterior 3D */}
        {door.isSpecialFinale ? (
          <span className="door-leaf" aria-hidden="true">
            <span className="ribbon-v" />
            <span className="ribbon-h" />
            <svg className="bow-svg" viewBox="0 0 200 130">
              <path
                d="M94 74 L66 126 L80 119 L88 130 L104 78 Z"
                fill="#8e1022"
              />
              <path
                d="M106 74 L134 126 L120 119 L112 130 L96 78 Z"
                fill="#b71b30"
              />
              <path
                d="M100 66 C 72 20, 20 8, 16 42 C 12 72, 58 84, 100 66 Z"
                fill="#c9233a"
              />
              <path
                d="M100 66 C 74 46, 46 36, 32 44 C 48 44, 76 54, 100 66 Z"
                fill="#820e1e"
              />
              <path
                d="M100 66 C 128 20, 180 8, 184 42 C 188 72, 142 84, 100 66 Z"
                fill="#c9233a"
              />
              <path
                d="M100 66 C 126 46, 154 36, 168 44 C 152 44, 124 54, 100 66 Z"
                fill="#820e1e"
              />
              <rect x="86" y="52" width="28" height="28" rx="9" fill="#991326" />
            </svg>
            <span className="relative z-[3] self-start rounded-full bg-[#4e0c18] px-2.5 py-1 text-[0.66rem] font-extrabold uppercase tracking-[0.08em] text-[#fce2a6]">
              El gran día ✨
            </span>
            <span
              className="relative z-[3] self-start rounded-xl bg-[#fff6e0]/85 px-2.5 py-0.5 text-[clamp(2.2rem,5.5vw,3.4rem)] font-bold leading-none text-[#460b16]"
              style={{ fontFamily: 'var(--font-serif)' }}
            >
              {door.day}
            </span>
          </span>
        ) : (
          <span
            className="door-leaf"
            aria-hidden="true"
            style={minimalReadyGlowStyle}
          >
            <span className="relative z-[2] flex w-full items-center justify-end">
              {door.unlocked ? (
                minimalStyle ? (
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{
                      background: 'var(--accent-strong)',
                      boxShadow: '0 0 10px rgba(246, 217, 156, 0.9)',
                    }}
                  />
                ) : (
                  <span className="mr-auto rounded-full bg-[#e8c27a]/95 px-2 py-0.5 text-[0.62rem] font-extrabold uppercase tracking-[0.06em] text-[#261408] shadow-[0_2px_8px_rgba(0,0,0,0.25)]">
                    {readyLabel}
                  </span>
                )
              ) : (
                <svg
                  className="mr-auto h-3.5 w-3.5 opacity-45"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                >
                  <rect x="5" y="11" width="14" height="10" rx="2" />
                  <path d="M8 11V7a4 4 0 0 1 8 0v4" />
                </svg>
              )}
            </span>
            <span
              className="relative z-[2] self-start text-[clamp(1.45rem,3.6vw,2.15rem)] font-bold leading-none"
              style={{ fontFamily: 'var(--font-serif)' }}
            >
              {door.day}
            </span>
          </span>
        )}
      </button>
    </div>
  );
}
