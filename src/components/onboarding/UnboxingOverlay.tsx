import { useState, type KeyboardEvent } from 'react';
import type { CalendarConfig } from '../../types/calendar';
import { soundEngine } from '../../utils/soundEngine';

interface UnboxingOverlayProps {
  calendar: CalendarConfig;
  visible: boolean;
  onComplete: () => void;
}

export function UnboxingOverlay({
  calendar,
  visible,
  onComplete,
}: UnboxingOverlayProps) {
  const [opening, setOpening] = useState(false);

  const triggerUnboxing = () => {
    if (opening) return;
    setOpening(true);
    soundEngine.playPaperClick();
    soundEngine.playChime();
    window.setTimeout(() => {
      onComplete();
    }, 820);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      triggerUnboxing();
    }
  };

  return (
    <section
      aria-label="Bienvenida al calendario"
      aria-hidden={!visible}
      className={`unboxing-overlay${visible ? '' : ' is-hidden'}`}
    >
      <p
        className="mb-3.5 text-center text-[0.78rem] font-bold uppercase tracking-[0.22em]"
        style={{ color: 'var(--accent)' }}
      >
        {calendar.unboxingEyebrow}
      </p>

      <h1
        className="mb-2 text-center text-[clamp(1.9rem,5.5vw,3rem)] font-medium leading-[1.15]"
        style={{ fontFamily: 'var(--font-serif)' }}
      >
        {calendar.unboxingTitlePrefix}
        <em className="italic" style={{ color: 'var(--accent-strong)' }}>
          {calendar.unboxingTitleEmphasis}
        </em>
      </h1>

      <p
        className="mb-7 max-w-[380px] text-center text-[0.95rem]"
        style={{ color: 'var(--text-secondary)' }}
      >
        {calendar.unboxingSubtitle}
      </p>

      <div
        className="hero-envelope-scene"
        role="button"
        tabIndex={visible ? 0 : -1}
        aria-label="Tocar sello de cera para abrir el calendario"
        onClick={triggerUnboxing}
        onKeyDown={handleKeyDown}
      >
        <div className={`hero-envelope${opening ? ' opening' : ''}`}>
          <div className="hero-ribbon" />

          {/* Tarjeta que se desliza al abrir */}
          <div className="hero-inner-card">
            <span
              className="text-[1.25rem] italic"
              style={{
                fontFamily: 'var(--font-serif)',
                color: 'var(--accent-strong)',
              }}
            >
              {calendar.unboxingInnerTitle}
            </span>
            <small className="mt-1.5 text-[0.78rem] text-[#d6cce4]">
              {calendar.unboxingInnerSubtitle}
            </small>
          </div>

          {/* Solapa triangular SVG */}
          <svg
            className="hero-flap"
            viewBox="0 0 350 130"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="flapGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#f6e7cc" />
                <stop offset="100%" stopColor="#dfc396" />
              </linearGradient>
            </defs>
            <path
              d="M0,14 Q0,0 14,0 L336,0 Q350,0 350,14 L182,118 Q175,123 168,118 Z"
              fill="url(#flapGrad)"
            />
          </svg>

          {/* Sello de cera rojo interactivo */}
          <span className="wax-seal-btn" aria-hidden="true">
            <span
              className="text-[1.3rem] font-bold text-[#f9dfb0] drop-shadow-[0_1px_2px_rgba(60,0,10,0.6)]"
              style={{ fontFamily: 'var(--font-serif)' }}
            >
              {calendar.duration}
            </span>
          </span>

          <div
            className="pointer-events-none absolute right-0 bottom-6 left-0 z-[3] text-center text-[1.75rem] text-[#6b2b2b]"
            style={{ fontFamily: 'var(--font-hand)' }}
          >
            {calendar.unboxingRecipient}
          </div>
        </div>
      </div>

      <button type="button" className="primary-cta" onClick={triggerUnboxing}>
        Abrir mi calendario ✨
      </button>
    </section>
  );
}
