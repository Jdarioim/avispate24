import { useEffect, useState } from 'react';
import type { DoorReaction, VinylExperienceData } from '../../types/calendar';
import { soundEngine } from '../../utils/soundEngine';
import { ReactionBar } from '../modal/ReactionBar';

interface VinylExperienceProps {
  day: number;
  tag: string;
  data: VinylExperienceData;
  savedReaction?: DoorReaction;
  onClose: () => void;
  onSaveReaction: (
    day: number,
    update: { emoji?: string; message?: string }
  ) => void;
  onToast: (message: string) => void;
}

const IDLE_BARS = Array.from({ length: 12 }, () => 6);

export function VinylExperience({
  day,
  tag,
  data,
  savedReaction,
  onClose,
  onSaveReaction,
  onToast,
}: VinylExperienceProps) {
  const [playing, setPlaying] = useState(false);
  const [phraseIndex, setPhraseIndex] = useState(0);
  const [lyricFading, setLyricFading] = useState(false);
  const [eqHeights, setEqHeights] = useState<number[]>(IDLE_BARS);

  useEffect(() => {
    if (!playing) {
      soundEngine.stopVinylMusic();
      setEqHeights(IDLE_BARS);
      return;
    }

    let fadeTimer: ReturnType<typeof setTimeout> | null = null;

    soundEngine.startVinylMusic((step) => {
      if (step % 3 === 0) {
        const nextIdx = Math.floor(step / 3) % data.phrases.length;
        setLyricFading(true);
        if (fadeTimer) clearTimeout(fadeTimer);
        fadeTimer = setTimeout(() => {
          setPhraseIndex(nextIdx);
          setLyricFading(false);
        }, 220);
      }
    });

    const eqTimer = window.setInterval(() => {
      const now = Date.now();
      setEqHeights(
        Array.from({ length: 12 }, (_, idx) => {
          const wave = Math.sin(now / 160 + idx * 0.7) * 0.5 + 0.5;
          return Math.round(7 + wave * 20 + Math.random() * 5);
        })
      );
    }, 110);

    return () => {
      if (fadeTimer) clearTimeout(fadeTimer);
      window.clearInterval(eqTimer);
      soundEngine.stopVinylMusic();
    };
  }, [playing, data.phrases.length]);

  return (
    <>
      <div className="mb-3.5 flex items-center justify-between">
        <span
          className="inline-flex items-center gap-2 text-[0.78rem] font-bold uppercase tracking-[0.12em]"
          style={{ color: 'var(--accent-strong)' }}
        >
          💿 {tag}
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
        {data.subtitle}
      </p>

      {/* Tornamesa */}
      <div
        className="relative mx-auto mb-3.5 flex h-[250px] w-full max-w-[310px] items-center justify-center overflow-hidden rounded-[22px] shadow-[inset_0_2px_12px_rgba(255,255,255,0.06),0_18px_40px_rgba(0,0,0,0.45)]"
        style={{
          background: 'linear-gradient(145deg, #23192c, #120d1a)',
          border: '1px solid rgba(232, 194, 122, 0.25)',
        }}
      >
        <div className={`vinyl-disc${playing ? ' is-playing' : ''}`}>
          <div
            className="absolute top-1/2 left-1/2 flex h-[78px] w-[78px] -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center rounded-full border-[3px] border-[#f2cf88] text-center text-[0.56rem] font-extrabold uppercase tracking-[0.05em] text-[#fff6e6]"
            style={{
              background: 'radial-gradient(circle at 30% 30%, #e04258, #911428)',
            }}
          >
            <span>{data.labelTop}</span>
            <span className="my-0.5 text-[1rem]">❤️</span>
            <span>{data.labelBottom}</span>
            <span className="absolute h-2.5 w-2.5 rounded-full border-2 border-[#2b1d1b] bg-[#d9c29c]" />
          </div>
        </div>

        {/* Brazo tocador SVG */}
        <svg
          className={`tonearm${playing ? ' is-playing' : ''}`}
          viewBox="0 0 40 160"
          aria-hidden="true"
        >
          <circle
            cx="20"
            cy="18"
            r="14"
            fill="#c9a563"
            stroke="#533d1e"
            strokeWidth="2"
          />
          <circle cx="20" cy="18" r="6" fill="#2c2235" />
          <path
            d="M20 24 L20 112 L10 138"
            fill="none"
            stroke="#e4cfa0"
            strokeWidth="4.5"
            strokeLinecap="round"
          />
          <rect
            x="3"
            y="132"
            width="12"
            height="18"
            rx="3"
            fill="#c8283a"
            transform="rotate(22 9 141)"
          />
        </svg>
      </div>

      {/* Ecualizador */}
      <div
        className="mb-2.5 flex h-[30px] items-end justify-center gap-1"
        aria-hidden="true"
      >
        {eqHeights.map((h, idx) => (
          <span
            key={idx}
            className="w-[5px] rounded-full transition-[height] duration-100 ease-out"
            style={{
              height: `${h}px`,
              background: 'linear-gradient(180deg, #fce2a6, #d49334)',
            }}
          />
        ))}
      </div>

      {/* Frase karaoke */}
      <div
        className="mb-3.5 flex min-h-[54px] items-center justify-center rounded-[14px] bg-black/24 px-3.5 py-2.5 text-center text-[1.02rem] italic transition-opacity duration-300"
        style={{
          fontFamily: 'var(--font-serif)',
          border: '1px solid var(--border-subtle)',
          color: 'var(--accent-strong)',
          opacity: lyricFading ? 0 : 1,
        }}
      >
        {data.phrases[phraseIndex]}
      </div>

      {/* Controles */}
      <div className="mb-3.5 flex flex-wrap justify-center gap-2.5">
        <button
          type="button"
          className="primary-cta !px-5.5 !py-2.5 !text-[0.9rem]"
          onClick={() => setPlaying((prev) => !prev)}
        >
          {playing ? '⏸ Pausar vinilo' : '▶ Reproducir vinilo'}
        </button>

        <a
          href={data.spotifyUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 rounded-full bg-[#1db954] px-4.5 py-2.5 text-[0.85rem] font-extrabold text-[#091d10] no-underline shadow-[0_8px_20px_rgba(29,185,84,0.3)] transition-transform hover:-translate-y-px"
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="currentColor"
            aria-hidden="true"
          >
            <path d="M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2zm4.58 14.42a.75.75 0 0 1-1.03.25c-2.82-1.72-6.37-2.11-10.55-1.15a.75.75 0 1 1-.34-1.46c4.57-1.05 8.5-.6 11.67 1.33a.75.75 0 0 1 .25 1.03zm1.22-2.72a.94.94 0 0 1-1.29.31c-3.23-1.98-8.15-2.55-11.96-1.39a.94.94 0 0 1-.55-1.8c4.35-1.32 9.77-.68 13.49 1.6a.94.94 0 0 1 .31 1.28zm.1-2.83C14.03 8.57 7.64 8.36 3.94 9.48a1.12 1.12 0 1 1-.65-2.15c4.25-1.29 11.31-1.04 15.77 1.61a1.12 1.12 0 1 1-1.16 1.93z" />
          </svg>
          Abrir en Spotify
        </a>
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
