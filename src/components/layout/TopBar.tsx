import { THEME_OPTIONS } from '../../data/demoCalendar';
import type { CalendarDuration, CalendarThemeId } from '../../types/calendar';

interface TopBarProps {
  brandName: string;
  brandBadge: string;
  theme: CalendarThemeId;
  onThemeChange: (theme: CalendarThemeId) => void;
  duration: CalendarDuration;
  onDurationChange: (duration: CalendarDuration) => void;
  showThemePicker?: boolean;
  showDurationToggle?: boolean;
  reactionCount: number;
  onOpenCreatorFeed: () => void;
  soundEnabled: boolean;
  onToggleSound: () => void;
}

export function TopBar({
  brandName,
  brandBadge,
  theme,
  onThemeChange,
  duration,
  onDurationChange,
  showThemePicker = true,
  showDurationToggle = true,
  reactionCount,
  onOpenCreatorFeed,
  soundEnabled,
  onToggleSound,
}: TopBarProps) {
  return (
    <header
      className="mb-6 flex flex-wrap items-center justify-between gap-2.5 rounded-[20px] px-3.5 py-3 shadow-[0_8px_30px_rgba(0,0,0,0.22)] backdrop-blur-md sm:gap-3 sm:px-4"
      style={{
        background: 'var(--surface-glass)',
        border: '1px solid var(--border-subtle)',
      }}
    >
      {/* Marca */}
      <div
        className="flex items-center gap-2.5 text-[1.08rem] font-semibold sm:text-[1.15rem]"
        style={{ fontFamily: 'var(--font-serif)', color: 'var(--text-primary)' }}
      >
        <svg width="24" height="24" viewBox="0 0 32 32" aria-hidden="true">
          <path d="M16 9 C11 2, 4 4, 8 9 Z" fill="#d83449" />
          <path d="M16 9 C21 2, 28 4, 24 9 Z" fill="#d83449" />
          <rect x="4" y="9" width="24" height="7" rx="2.5" fill="#e8c27a" />
          <rect x="6" y="15" width="20" height="14" rx="3" fill="#f7ddb0" />
          <rect x="14" y="9" width="4" height="20" fill="#d83449" />
        </svg>
        <span>{brandName}</span>
        <span
          className="rounded-full px-2 py-0.5 text-[0.66rem] font-bold uppercase tracking-wider"
          style={{
            fontFamily: 'var(--font-sans)',
            background: 'rgba(232, 194, 122, 0.16)',
            color: 'var(--accent-strong)',
            border: '1px solid var(--border-subtle)',
          }}
        >
          {brandBadge}
        </span>
      </div>

      {/* Selector de 3 temas en vivo */}
      {showThemePicker && (
        <div
          className="grid w-full grid-cols-3 gap-1 rounded-2xl p-1 sm:inline-flex sm:w-auto sm:items-center sm:gap-1.5 sm:rounded-full"
          style={{
            background: 'rgba(0, 0, 0, 0.22)',
            border: '1px solid var(--border-subtle)',
          }}
          role="group"
          aria-label="Elegir tema visual"
        >
          {THEME_OPTIONS.map((opt) => {
            const active = opt.id === theme;
            return (
              <button
                key={opt.id}
                type="button"
                aria-pressed={active}
                onClick={() => onThemeChange(opt.id)}
                className="inline-flex items-center justify-center gap-1 rounded-xl px-1.5 py-1.5 text-[0.7rem] font-semibold transition-all duration-200 sm:gap-1.5 sm:whitespace-nowrap sm:rounded-full sm:px-3 sm:text-[0.8rem]"
                style={
                  active
                    ? {
                        background: 'var(--accent)',
                        color: 'var(--accent-contrast)',
                        boxShadow: '0 2px 10px rgba(0, 0, 0, 0.2)',
                      }
                    : { color: 'var(--text-secondary)' }
                }
              >
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full border-[1.5px] border-white/70 sm:h-[11px] sm:w-[11px]"
                  style={{ background: opt.swatchColor }}
                />
                <span className="truncate">{opt.label}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* Acciones: 12/24 días + Reacciones + Sonido */}
      <div className="flex flex-wrap items-center gap-2">
        {showDurationToggle && (
          <div
            className="inline-flex items-center rounded-full p-0.5"
            style={{
              background: 'rgba(0, 0, 0, 0.24)',
              border: '1px solid var(--border-subtle)',
            }}
            role="group"
            aria-label="Duración del calendario"
          >
            {([12, 24] as const).map((days) => {
              const active = duration === days;
              return (
                <button
                  key={days}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onDurationChange(days)}
                  className="rounded-full px-2.5 py-1 text-[0.74rem] font-bold transition-all duration-200"
                  style={
                    active
                      ? {
                          background: 'var(--accent)',
                          color: 'var(--accent-contrast)',
                        }
                      : { color: 'var(--text-secondary)' }
                  }
                >
                  {days}d
                </button>
              );
            })}
          </div>
        )}

        <button
          type="button"
          onClick={onOpenCreatorFeed}
          title="Ver reacciones guardadas"
          className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.08] px-3 py-2 text-[0.8rem] font-semibold transition-all duration-200 hover:-translate-y-px hover:bg-white/[0.14]"
          style={{
            border: '1px solid var(--border-subtle)',
            color: 'var(--text-primary)',
          }}
        >
          <span>💌 Reacciones</span>
          <span className="inline-flex h-[19px] min-w-[19px] items-center justify-center rounded-full bg-[#d9364e] px-1.5 text-[0.72rem] font-extrabold text-white">
            {reactionCount}
          </span>
        </button>

        <button
          type="button"
          aria-pressed={soundEnabled}
          onClick={onToggleSound}
          title="Activar o silenciar sonido"
          className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.08] px-3 py-2 text-[0.8rem] font-semibold transition-all duration-200 hover:-translate-y-px hover:bg-white/[0.14]"
          style={{
            border: '1px solid var(--border-subtle)',
            color: 'var(--text-primary)',
          }}
        >
          <span>{soundEnabled ? '🔊' : '🔇'}</span>
          <span>{soundEnabled ? 'Sonido' : 'Silencio'}</span>
        </button>
      </div>
    </header>
  );
}
