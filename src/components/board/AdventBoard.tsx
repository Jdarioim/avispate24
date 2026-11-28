import type { CalendarDoor, DoorReaction } from '../../types/calendar';
import { AdventDoor } from './AdventDoor';

interface AdventBoardProps {
  duration: number;
  doors: CalendarDoor[];
  openedDays: number[];
  openingDay: number | null;
  shakingDay: number | null;
  readyLabel?: string;
  minimalStyle?: boolean;
  reactions: Record<number, DoorReaction>;
  onDoorClick: (door: CalendarDoor) => void;
}

export function AdventBoard({
  duration,
  doors,
  openedDays,
  openingDay,
  shakingDay,
  readyLabel,
  minimalStyle = false,
  reactions,
  onDoorClick,
}: AdventBoardProps) {
  return (
    <section
      aria-label={`Tablero de ${duration} puertas de adviento`}
      className="rounded-[28px] p-[clamp(12px,2.2vw,22px)] backdrop-blur-sm"
      style={{
        background: 'var(--board-frame)',
        border: '1px solid var(--border-subtle)',
        boxShadow: 'var(--shadow-glow)',
      }}
    >
      <div className="bento-grid">
        {doors.map((door) => (
          <AdventDoor
            key={door.day}
            door={door}
            isOpened={openedDays.includes(door.day)}
            isOpening={openingDay === door.day}
            isShaking={shakingDay === door.day}
            readyLabel={readyLabel}
            minimalStyle={minimalStyle}
            reaction={reactions[door.day]}
            onDoorClick={onDoorClick}
          />
        ))}
      </div>
    </section>
  );
}
