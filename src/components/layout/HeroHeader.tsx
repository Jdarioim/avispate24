import type { ReactNode } from 'react';
import type { CalendarDoor } from '../../types/calendar';

interface HeroHeaderProps {
  titlePrefix: string;
  titleEmphasis: string;
  subtitle: string;
  unlockedDoors: CalendarDoor[];
  onQuickOpen: (day: number) => void;
  customBanner?: ReactNode;
}

export function HeroHeader({
  titlePrefix,
  titleEmphasis,
  subtitle,
  unlockedDoors,
  onQuickOpen,
  customBanner,
}: HeroHeaderProps) {
  const sortedUnlocked = [...unlockedDoors].sort((a, b) => a.day - b.day);

  return (
    <div className="mb-5 text-center">
      <h1
        className="mb-2 text-[clamp(1.75rem,5vw,3.1rem)] font-medium leading-[1.12] tracking-[-0.01em]"
        style={{ fontFamily: 'var(--font-serif)' }}
      >
        {titlePrefix}
        <em className="italic" style={{ color: 'var(--accent-strong)' }}>
          {titleEmphasis}
        </em>
      </h1>

      <p
        className="mx-auto mb-4 max-w-[580px] text-[0.94rem] leading-relaxed sm:text-[0.96rem]"
        style={{ color: 'var(--text-secondary)' }}
      >
        {subtitle}
      </p>

      {customBanner ?? (
        <div
          className="inline-flex flex-wrap items-center justify-center gap-2.5 rounded-2xl px-4 py-2.5 text-[0.84rem]"
          style={{
            background:
              'linear-gradient(135deg, rgba(232, 194, 122, 0.16), rgba(232, 194, 122, 0.06))',
            border: '1px solid var(--border-strong)',
            color: 'var(--text-primary)',
          }}
        >
          <span>
            ✨ <strong>Prototipo interactivo:</strong> prueba las puertas desbloqueadas
          </span>
          <div className="inline-flex flex-wrap justify-center gap-1.5">
            {sortedUnlocked.map((door) => (
              <button
                key={door.day}
                type="button"
                onClick={() => onQuickOpen(door.day)}
                className="rounded-full px-2.5 py-1 text-[0.75rem] font-bold transition-transform duration-200 hover:scale-105 active:scale-95"
                style={{
                  background: 'var(--accent)',
                  color: 'var(--accent-contrast)',
                }}
              >
                Día {door.day} · {door.shortLabel}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
