import type { CalendarDoor, DoorReaction } from '../../types/calendar';

interface CreatorFeedModalProps {
  doors: CalendarDoor[];
  reactions: Record<number, DoorReaction>;
  onClose: () => void;
  onResetDemo?: () => void;
}

export function CreatorFeedModal({
  doors,
  reactions,
  onClose,
  onResetDemo,
}: CreatorFeedModalProps) {
  const entries = Object.entries(reactions).sort(
    (a, b) => Number(a[0]) - Number(b[0])
  );

  const doorMap = new Map<number, CalendarDoor>(doors.map((d) => [d.day, d]));

  return (
    <>
      <div className="mb-3.5 flex items-center justify-between">
        <span
          className="inline-flex items-center gap-2 text-[0.78rem] font-bold uppercase tracking-[0.12em]"
          style={{ color: 'var(--accent-strong)' }}
        >
          💌 Panel del Creador · En vivo
        </span>
        <button
          type="button"
          aria-label="Cerrar"
          onClick={onClose}
          className="grid h-9 w-9 place-items-center rounded-full bg-white/10 text-[1.05rem] transition-all duration-200 hover:rotate-90 hover:bg-white/20"
        >
          ✕
        </button>
      </div>

      <h2
        className="mb-1.5 text-center text-[1.5rem] font-medium"
        style={{ fontFamily: 'var(--font-serif)' }}
      >
        Así ves sus reacciones
      </h2>
      <p
        className="mb-4 text-center text-[0.88rem]"
        style={{ color: 'var(--text-secondary)' }}
      >
        Quien regala el calendario recibe al instante qué puertas ya fueron
        abiertas y cómo reaccionó su persona especial.
      </p>

      {entries.length === 0 ? (
        <div
          className="rounded-2xl bg-black/20 px-3.5 py-6 text-center text-[0.9rem]"
          style={{
            border: '1px dashed var(--border-subtle)',
            color: 'var(--text-secondary)',
          }}
        >
          <div className="mb-2 text-[2rem]">✨</div>
          Aún no has enviado reacciones.
          <br />
          Abre una puerta desbloqueada y toca un emoji o escribe una respuesta
          para probarlo.
        </div>
      ) : (
        <ul className="m-0 flex list-none flex-col gap-2.5 p-0">
          {entries.map(([dayKey, data]) => {
            const dayNum = Number(dayKey);
            const meta = doorMap.get(dayNum);
            return (
              <li
                key={dayKey}
                className="flex items-start gap-3 rounded-[14px] bg-black/22 px-3.5 py-3"
                style={{ border: '1px solid var(--border-subtle)' }}
              >
                <span className="text-[1.6rem] leading-none">
                  {data.emoji || '❤️'}
                </span>
                <div>
                  <div
                    className="mb-0.5 text-[0.76rem] font-bold"
                    style={{ color: 'var(--accent-strong)' }}
                  >
                    Día {dayNum}
                    {meta ? ` · ${meta.shortLabel}` : ''} · {data.time || 'Hoy'}
                  </div>
                  <p className="m-0 text-[0.88rem]">
                    {data.message
                      ? `“${data.message}”`
                      : 'Reaccionó con entusiasmo a esta puerta.'}
                  </p>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {onResetDemo && (
        <div className="mt-4.5 text-center">
          <button type="button" className="soft-btn" onClick={onResetDemo}>
            ↺ Reiniciar progreso de demo
          </button>
        </div>
      )}
    </>
  );
}
