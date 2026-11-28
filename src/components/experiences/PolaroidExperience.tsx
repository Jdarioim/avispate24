import { useEffect, useState } from 'react';
import type {
  DoorReaction,
  PolaroidExperienceData,
} from '../../types/calendar';
import { soundEngine } from '../../utils/soundEngine';
import { ReactionBar } from '../modal/ReactionBar';

interface PolaroidExperienceProps {
  day: number;
  tag: string;
  data: PolaroidExperienceData;
  savedReaction?: DoorReaction;
  onClose: () => void;
  onSaveReaction: (
    day: number,
    update: { emoji?: string; message?: string }
  ) => void;
  onToast: (message: string) => void;
}

export function PolaroidExperience({
  day,
  tag,
  data,
  savedReaction,
  onClose,
  onSaveReaction,
  onToast,
}: PolaroidExperienceProps) {
  const [progress, setProgress] = useState(0);
  const [flipped, setFlipped] = useState(false);

  useEffect(() => {
    const interval = window.setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          window.clearInterval(interval);
          return 100;
        }
        return Math.min(100, prev + 4);
      });
    }, 100);

    return () => window.clearInterval(interval);
  }, []);

  const p = Math.min(100, progress) / 100;
  const brightness = (0.16 + p * 0.84).toFixed(2);
  const blur = ((1 - p) * 14).toFixed(1);
  const saturate = (0.15 + p * 0.9).toFixed(2);
  const isRevealed = progress >= 100;

  const handleRub = () => {
    soundEngine.playPaperClick();
    setProgress((prev) => Math.min(100, prev + 38));
  };

  const handleFlip = () => {
    soundEngine.playPaperClick();
    setFlipped((prev) => !prev);
  };

  return (
    <>
      <div className="mb-3.5 flex items-center justify-between">
        <span
          className="inline-flex items-center gap-2 text-[0.78rem] font-bold uppercase tracking-[0.12em]"
          style={{ color: 'var(--accent-strong)' }}
        >
          📸 {tag}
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

      <div
        className="polaroid-stage"
        title="Toca para girar 3D"
        role="button"
        tabIndex={0}
        onClick={handleFlip}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            handleFlip();
          }
        }}
      >
        <div className={`polaroid-card${flipped ? ' is-flipped' : ''}`}>
          {/* Cara frontal */}
          <div className="polaroid-face">
            <div className="relative flex-1 overflow-hidden rounded-[3px] bg-[#120d17]">
              {data.imageUrl ? (
                <img
                  src={data.imageUrl}
                  alt={data.captionRevealed}
                  className="block h-full w-full object-cover transition-[filter] duration-300"
                  style={{
                    filter: `brightness(${brightness}) blur(${blur}px) saturate(${saturate})`,
                  }}
                />
              ) : (
                <svg
                  className="block h-full w-full transition-[filter] duration-300"
                  style={{
                    filter: `brightness(${brightness}) blur(${blur}px) saturate(${saturate})`,
                  }}
                  viewBox="0 0 320 310"
                  preserveAspectRatio="xMidYMid slice"
                  aria-label="Ilustración de pareja en café nocturno bajo luces navideñas"
                >
                  <defs>
                    <linearGradient id="nightCafeBg" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#141e38" />
                      <stop offset="55%" stopColor="#3b233d" />
                      <stop offset="100%" stopColor="#7c3a32" />
                    </linearGradient>
                    <radialGradient id="lampGlow" cx="50%" cy="35%" r="55%">
                      <stop offset="0%" stopColor="#ffe09e" stopOpacity="0.72" />
                      <stop offset="100%" stopColor="#ffe09e" stopOpacity="0" />
                    </radialGradient>
                  </defs>
                  <rect width="320" height="310" fill="url(#nightCafeBg)" />
                  <rect width="320" height="310" fill="url(#lampGlow)" />

                  {/* Guirnaldas bokeh */}
                  <path
                    d="M0,44 Q90,82 175,52 T320,48"
                    fill="none"
                    stroke="#f5d18c"
                    strokeWidth="1.5"
                    opacity="0.6"
                  />
                  <g fill="#ffe9b0">
                    <circle cx="42" cy="60" r="7" opacity="0.35" />
                    <circle cx="42" cy="60" r="3" />
                    <circle cx="102" cy="66" r="9" opacity="0.3" />
                    <circle cx="102" cy="66" r="3.5" />
                    <circle cx="164" cy="54" r="8" opacity="0.35" />
                    <circle cx="164" cy="54" r="3" />
                    <circle cx="228" cy="46" r="10" opacity="0.28" />
                    <circle cx="228" cy="46" r="3.5" />
                    <circle cx="282" cy="52" r="7" opacity="0.35" />
                    <circle cx="282" cy="52" r="3" />
                  </g>

                  {/* Bokeh de ciudad */}
                  <circle cx="72" cy="115" r="14" fill="#ffcf7d" opacity="0.16" />
                  <circle cx="258" cy="122" r="18" fill="#f7987e" opacity="0.18" />
                  <circle cx="196" cy="96" r="10" fill="#ffe9b0" opacity="0.18" />
                  <circle cx="38" cy="155" r="12" fill="#ffd98a" opacity="0.15" />

                  {/* Mesa de café */}
                  <ellipse cx="160" cy="276" rx="135" ry="42" fill="#2c161c" />
                  <ellipse cx="160" cy="272" rx="126" ry="34" fill="#472329" />

                  {/* Silueta pareja */}
                  <g fill="#1d111a">
                    <circle cx="122" cy="166" r="24" />
                    <path d="M84,262 C86,206 102,194 124,194 C144,194 156,208 160,262 Z" />
                    <circle cx="176" cy="176" r="22" />
                    <path d="M144,262 C148,210 162,200 184,200 C208,200 226,214 232,262 Z" />
                  </g>

                  {/* Bufandas cálidas */}
                  <path
                    d="M104,190 Q124,200 143,191 L141,203 Q123,212 103,202 Z"
                    fill="#b8293d"
                  />
                  <path
                    d="M158,198 Q177,207 196,198 L194,209 Q176,218 156,209 Z"
                    fill="#d99a42"
                  />

                  {/* Dos tazas humeantes */}
                  <rect x="114" y="242" width="22" height="20" rx="4" fill="#f7ecd8" />
                  <path
                    d="M136,246 C143,246 143,257 136,257"
                    fill="none"
                    stroke="#f7ecd8"
                    strokeWidth="2.5"
                  />
                  <rect x="180" y="244" width="22" height="20" rx="4" fill="#e8c27a" />
                  <path
                    d="M202,248 C209,248 209,259 202,259"
                    fill="none"
                    stroke="#e8c27a"
                    strokeWidth="2.5"
                  />

                  {/* Vapor */}
                  <path
                    d="M122,237 Q118,228 124,220"
                    fill="none"
                    stroke="#fff6e0"
                    strokeWidth="1.8"
                    opacity="0.6"
                    strokeLinecap="round"
                  />
                  <path
                    d="M190,239 Q195,229 189,221"
                    fill="none"
                    stroke="#fff6e0"
                    strokeWidth="1.8"
                    opacity="0.6"
                    strokeLinecap="round"
                  />

                  {/* Corazón flotante */}
                  <path
                    d="M150,130 C145,123 134,126 136,134 C138,141 150,149 150,149 C150,149 162,141 164,134 C166,126 155,123 150,130 Z"
                    fill="#f2a65a"
                    opacity="0.85"
                  />
                </svg>
              )}
            </div>
            <div
              className="absolute right-4 bottom-3 left-4 text-center text-[1.55rem] leading-[1.1] text-[#362520]"
              style={{ fontFamily: 'var(--font-hand)' }}
            >
              {isRevealed ? data.captionRevealed : 'Revelando recuerdo...'}
            </div>
          </div>

          {/* Reverso manuscrito */}
          <div className="polaroid-face polaroid-back">
            <span className="rotate-4 self-end rounded-md border-[1.5px] border-[#9e3243] px-2.5 py-1 text-[0.72rem] font-extrabold uppercase tracking-[0.1em] text-[#9e3243]">
              {data.stampDate}
            </span>
            <p
              className="my-2.5 text-[1.68rem] leading-[1.28] text-[#2f1f1b]"
              style={{ fontFamily: 'var(--font-hand)' }}
            >
              {data.handwriting}
            </p>
            <div className="flex items-center justify-between text-[0.82rem] font-bold text-[#7a4e42]">
              <span>{data.memoryNumber}</span>
              <span>{data.signature}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="mb-3.5 flex flex-wrap justify-center gap-2.5">
        {!isRevealed && (
          <button type="button" className="soft-btn" onClick={handleRub}>
            ✨ Frotar para revelar más rápido
          </button>
        )}
        <button
          type="button"
          className="soft-btn is-accent"
          onClick={handleFlip}
        >
          ↻ Girar Polaroid
        </button>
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
