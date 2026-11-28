import { useEffect, useState, type KeyboardEvent } from 'react';
import type {
  DoorReaction,
  WaxLetterExperienceData,
} from '../../types/calendar';
import { soundEngine } from '../../utils/soundEngine';
import { ReactionBar } from '../modal/ReactionBar';

interface WaxLetterExperienceProps {
  day: number;
  tag: string;
  data: WaxLetterExperienceData;
  savedReaction?: DoorReaction;
  onClose: () => void;
  onSaveReaction: (
    day: number,
    update: { emoji?: string; message?: string }
  ) => void;
  onToast: (message: string) => void;
}

export function WaxLetterExperience({
  day,
  tag,
  data,
  savedReaction,
  onClose,
  onSaveReaction,
  onToast,
}: WaxLetterExperienceProps) {
  const [envelopeOpened, setEnvelopeOpened] = useState(false);
  const [paperVisible, setPaperVisible] = useState(false);
  const [shownLines, setShownLines] = useState(0);
  const [showSignature, setShowSignature] = useState(false);

  useEffect(() => {
    if (!envelopeOpened) return;

    const timers: ReturnType<typeof setTimeout>[] = [];

    timers.push(
      setTimeout(() => {
        setPaperVisible(true);
        data.paragraphs.forEach((_, idx) => {
          timers.push(
            setTimeout(() => setShownLines(idx + 1), 260 + idx * 650)
          );
        });
        timers.push(
          setTimeout(
            () => setShowSignature(true),
            260 + data.paragraphs.length * 650
          )
        );
      }, 280)
    );

    return () => {
      timers.forEach((t) => clearTimeout(t));
    };
  }, [envelopeOpened, data.paragraphs]);

  const openLetter = () => {
    if (envelopeOpened) return;
    soundEngine.playPaperClick();
    soundEngine.playChime();
    setEnvelopeOpened(true);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      openLetter();
    }
  };

  return (
    <>
      <div className="mb-3.5 flex items-center justify-between">
        <span
          className="inline-flex items-center gap-2 text-[0.78rem] font-bold uppercase tracking-[0.12em]"
          style={{ color: 'var(--accent-strong)' }}
        >
          💌 {tag}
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
        {data.title}
      </h2>
      <p
        className="mb-4.5 text-center text-[0.88rem]"
        style={{ color: 'var(--text-secondary)' }}
      >
        {envelopeOpened
          ? 'Tu carta se despliega línea por línea...'
          : data.subtitle}
      </p>

      <div
        className={`relative mb-3.5 flex flex-col items-center ${
          paperVisible ? 'min-h-0 justify-start' : 'min-h-[260px] justify-center'
        }`}
      >
        {/* Sobre con sello de cera */}
        {!paperVisible && (
          <div
            role="button"
            tabIndex={envelopeOpened ? -1 : 0}
            aria-label="Abrir sobre con sello de cera"
            onClick={openLetter}
            onKeyDown={handleKeyDown}
            className={`h-[205px] w-full max-w-[310px] cursor-pointer rounded-[14px] shadow-[0_20px_45px_rgba(0,0,0,0.45)] transition-all duration-500 ${
              envelopeOpened
                ? 'pointer-events-none translate-y-6 scale-92 opacity-0'
                : 'relative opacity-100'
            }`}
            style={{
              background: 'linear-gradient(155deg, #fbf3e3, #e7d1ae)',
            }}
          >
            <svg
              viewBox="0 0 320 120"
              preserveAspectRatio="none"
              className="block h-[115px] w-full drop-shadow-[0_5px_8px_rgba(60,30,10,0.2)]"
              aria-hidden="true"
            >
              <path
                d="M0,12 Q0,0 12,0 L308,0 Q320,0 320,12 L166,108 Q160,113 154,108 Z"
                fill="#ebd2aa"
              />
            </svg>
            <div
              className="wax-seal-btn"
              style={{ top: '96px', width: '62px', height: '62px' }}
            >
              <span className="text-[1.15rem]">❤️</span>
            </div>
            <div
              className="absolute right-0 bottom-5 left-0 text-center text-[1.55rem] text-[#6e242a]"
              style={{ fontFamily: 'var(--font-hand)' }}
            >
              {data.envelopeNote}
            </div>
          </div>
        )}

        {/* Hoja de carta */}
        {paperVisible && (
          <article
            className="letter-paper relative w-full rounded-[14px] border border-[#c49858]/45 px-5.5 py-6 text-[#361f1b] shadow-[0_20px_50px_rgba(0,0,0,0.45)]"
            style={{
              background: 'linear-gradient(180deg, #fcf6ea 0%, #f3e6cf 100%)',
            }}
          >
            <h3
              className="mb-3 text-[1.35rem] italic text-[#82172a]"
              style={{ fontFamily: 'var(--font-serif)' }}
            >
              {data.salutation}
            </h3>

            {data.paragraphs.map((paragraph, idx) => {
              const isShown = idx < shownLines;
              return (
                <p
                  key={idx}
                  className={`mb-2.5 text-[0.95rem] leading-[1.62] transition-all duration-650 ${
                    isShown
                      ? 'translate-y-0 opacity-100'
                      : 'translate-y-2 opacity-0'
                  }`}
                >
                  {paragraph}
                </p>
              );
            })}

            <p
              className={`mt-2 mb-0 text-right text-[1.8rem] text-[#82172a] transition-opacity duration-700 ${
                showSignature ? 'opacity-100' : 'opacity-0'
              }`}
              style={{ fontFamily: 'var(--font-hand)' }}
            >
              {data.signature}
            </p>
          </article>
        )}
      </div>

      <ReactionBar
        day={day}
        savedReaction={savedReaction}
        onSaveReaction={onSaveReaction}
        onToast={onToast}
      />
    </>
  );
}
