import { useEffect, useState, type FormEvent } from 'react';
import { REACTION_EMOJIS } from '../../data/demoCalendar';
import type { DoorReaction } from '../../types/calendar';
import { soundEngine } from '../../utils/soundEngine';

interface ReactionBarProps {
  day: number;
  savedReaction?: DoorReaction;
  variant?: 'default' | 'stories';
  onSaveReaction: (
    day: number,
    update: { emoji?: string; message?: string }
  ) => void;
  onToast: (message: string) => void;
  onInputFocusChange?: (focused: boolean) => void;
}

export function ReactionBar({
  day,
  savedReaction,
  variant = 'default',
  onSaveReaction,
  onToast,
  onInputFocusChange,
}: ReactionBarProps) {
  const [draft, setDraft] = useState(savedReaction?.message ?? '');

  useEffect(() => {
    setDraft(savedReaction?.message ?? '');
  }, [day, savedReaction?.message]);

  const handleEmojiClick = (emoji: string) => {
    soundEngine.playChime();
    onSaveReaction(day, { emoji });
    onToast(`Reacción ${emoji} guardada en el Día ${day}`);
  };

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed) return;
    soundEngine.playChime();
    onSaveReaction(day, { message: trimmed });
    onToast('💌 Tu respuesta llegó al tablero del creador');
  };

  const isStories = variant === 'stories';

  return (
    <div
      className={
        isStories
          ? 'z-[25] border-t bg-[#0a0e1c]/92 px-4 pt-3 pb-4'
          : 'mt-1.5 border-t pt-3.5'
      }
      style={{ borderColor: 'var(--border-subtle)' }}
    >
      <p
        className="mb-2.5 text-center text-[0.78rem] font-semibold"
        style={{ color: 'var(--text-muted)' }}
      >
        Envía tu reacción al creador de este calendario
      </p>

      <div className="mb-2.5 flex justify-center gap-2.5">
        {REACTION_EMOJIS.map((emoji) => {
          const isActive = savedReaction?.emoji === emoji;
          return (
            <button
              key={emoji}
              type="button"
              aria-label={`Reaccionar con ${emoji}`}
              onClick={() => handleEmojiClick(emoji)}
              className="grid h-11 w-11 place-items-center rounded-full text-[1.35rem] transition-all duration-200 hover:scale-110"
              style={
                isActive
                  ? {
                      background: 'rgba(232, 194, 122, 0.28)',
                      border: '1px solid var(--accent-strong)',
                      transform: 'scale(1.16)',
                      boxShadow: '0 0 18px rgba(232, 194, 122, 0.35)',
                    }
                  : {
                      background: 'rgba(255, 255, 255, 0.08)',
                      border: '1px solid var(--border-subtle)',
                    }
              }
            >
              {emoji}
            </button>
          );
        })}
      </div>

      <form className="flex gap-2" onSubmit={handleSubmit}>
        <input
          type="text"
          maxLength={90}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onFocus={() => onInputFocusChange?.(true)}
          onBlur={() => onInputFocusChange?.(false)}
          placeholder="Escribe una respuesta corta (ej. ¡Me encantó!)"
          className="min-w-0 flex-1 rounded-full bg-black/25 px-3.5 py-2.5 text-[0.86rem] outline-none transition-colors focus:border-[var(--accent-strong)]"
          style={{
            border: '1px solid var(--border-subtle)',
            color: 'var(--text-primary)',
          }}
        />
        <button
          type="submit"
          className="whitespace-nowrap rounded-full px-4 py-2.5 text-[0.84rem] font-bold transition-transform active:scale-95"
          style={{
            background: 'var(--accent)',
            color: 'var(--accent-contrast)',
          }}
        >
          Enviar
        </button>
      </form>

      {(savedReaction?.emoji || savedReaction?.message) && (
        <div className="mt-2 text-center text-[0.8rem] font-semibold text-[#a8f0c6]">
          ✓ Guardado para el creador: {savedReaction.emoji ?? ''}{' '}
          {savedReaction.message ? `“${savedReaction.message}”` : ''}
        </div>
      )}
    </div>
  );
}
