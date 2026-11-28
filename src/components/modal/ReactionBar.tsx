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
  const [selectedEmoji, setSelectedEmoji] = useState<string>(
    savedReaction?.emoji ?? '❤️'
  );
  const [draft, setDraft] = useState('');
  const [sentFlash, setSentFlash] = useState(false);

  useEffect(() => {
    setSelectedEmoji(savedReaction?.emoji ?? '❤️');
    setDraft('');
    setSentFlash(false);
  }, [day, savedReaction?.emoji]);

  const triggerSentFeedback = () => {
    setSentFlash(true);
    window.setTimeout(() => setSentFlash(false), 2600);
  };

  const handleEmojiClick = (emoji: string) => {
    soundEngine.playChime();
    setSelectedEmoji(emoji);
    onSaveReaction(day, { emoji, message: '' });
    triggerSentFeedback();
    onToast(`¡Reacción ${emoji} enviada!`);
  };

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed) return;
    soundEngine.playChime();
    onSaveReaction(day, { emoji: selectedEmoji, message: trimmed });
    setDraft('');
    triggerSentFeedback();
    onToast('💌 ¡Reacción enviada!');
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
        className="mb-2.5 text-center text-[0.76rem] font-medium"
        style={{ color: 'var(--text-muted)' }}
      >
        Envía una reacción o nota (puedes reaccionar las veces que quieras)
      </p>

      <div className="mb-2.5 flex justify-center gap-2.5">
        {REACTION_EMOJIS.map((emoji) => {
          const isActive = selectedEmoji === emoji;
          return (
            <button
              key={emoji}
              type="button"
              aria-label={`Reaccionar con ${emoji}`}
              onClick={() => handleEmojiClick(emoji)}
              className="grid h-11 w-11 place-items-center rounded-full text-[1.35rem] transition-all duration-200 hover:scale-110 active:scale-95"
              style={
                isActive
                  ? {
                      background: 'rgba(232, 194, 122, 0.28)',
                      border: '1px solid var(--accent-strong)',
                      transform: 'scale(1.1)',
                      boxShadow: '0 0 18px rgba(232, 194, 122, 0.32)',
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
          maxLength={140}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onFocus={() => onInputFocusChange?.(true)}
          onBlur={() => onInputFocusChange?.(false)}
          placeholder="Escribe una nota opcional (ej. ¡Me encantó!)"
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

      {sentFlash && (
        <div className="mt-2 text-center text-[0.8rem] font-semibold text-[#a8f0c6]">
          ✓ ¡Reacción enviada! Puedes volver a reaccionar cuando quieras.
        </div>
      )}
    </div>
  );
}
