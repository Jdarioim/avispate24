import { useCallback, useEffect, useState } from 'react';
import type {
  DoorReaction,
  StoriesFinaleExperienceData,
  StorySlideData,
} from '../../types/calendar';
import { soundEngine } from '../../utils/soundEngine';
import { ReactionBar } from '../modal/ReactionBar';

interface StoriesFinaleExperienceProps {
  day: number;
  data: StoriesFinaleExperienceData;
  savedReaction?: DoorReaction;
  onClose: () => void;
  onBurstConfetti: (count?: number) => void;
  onSaveReaction: (
    day: number,
    update: { emoji?: string; message?: string }
  ) => void;
  onToast: (message: string) => void;
}

const SLIDE_MS = 5500;
const TICK_MS = 60;

export function StoriesFinaleExperience({
  day,
  data,
  savedReaction,
  onClose,
  onBurstConfetti,
  onSaveReaction,
  onToast,
}: StoriesFinaleExperienceProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [progress, setProgress] = useState(0);
  const [paused, setPaused] = useState(false);

  const slides = data.slides;
  const currentSlide = slides[currentIndex];

  useEffect(() => {
    soundEngine.playWinSparkle();
    onBurstConfetti(130);
  }, [onBurstConfetti]);

  const goNext = useCallback(() => {
    setCurrentIndex((prev) => {
      if (prev < slides.length - 1) {
        soundEngine.playPaperClick();
        const next = prev + 1;
        if (next === slides.length - 1) {
          onBurstConfetti(80);
        }
        setProgress(0);
        return next;
      }
      return prev;
    });
  }, [slides.length, onBurstConfetti]);

  const goPrev = useCallback(() => {
    setCurrentIndex((prev) => {
      if (prev > 0) {
        soundEngine.playPaperClick();
        setProgress(0);
        return prev - 1;
      }
      setProgress(0);
      return prev;
    });
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => {
      if (paused) return;
      setProgress((prev) => {
        const next = prev + (TICK_MS / SLIDE_MS) * 100;
        if (next >= 100) {
          if (currentIndex < slides.length - 1) {
            setCurrentIndex((idx) => Math.min(slides.length - 1, idx + 1));
            return 0;
          }
          return 100;
        }
        return next;
      });
    }, TICK_MS);

    return () => window.clearInterval(timer);
  }, [paused, currentIndex, slides.length]);

  const renderSlideBody = (slide: StorySlideData) => {
    switch (slide.kind) {
      case 'hero-number':
        return (
          <>
            <div
              className="mb-2 text-[4.5rem] font-bold leading-none text-[#fce2a6] drop-shadow-[0_8px_28px_rgba(232,194,122,0.45)]"
              style={{ fontFamily: 'var(--font-serif)' }}
            >
              {slide.number}
            </div>
            <h2
              className="mb-3 text-[1.75rem] leading-[1.18]"
              style={{ fontFamily: 'var(--font-serif)' }}
            >
              {slide.headingPrefix}
              <em className="italic text-[#fce2a6]">{slide.headingEmphasis}</em>
            </h2>
            <p className="mb-4 text-[0.96rem] leading-[1.55] text-[#fff8ec]/90">
              {slide.text}
            </p>
            <div className="mt-2 text-[2.1rem]">{slide.emojis}</div>
          </>
        );

      case 'memories':
        return (
          <>
            <h2
              className="mb-3 text-[1.75rem] leading-[1.18]"
              style={{ fontFamily: 'var(--font-serif)' }}
            >
              {slide.headingPrefix}
              <em className="italic text-[#fce2a6]">{slide.headingEmphasis}</em>
            </h2>
            <p className="mb-4 text-[0.96rem] leading-[1.55] text-[#fff8ec]/90">
              {slide.text}
            </p>
            <div
              className={`mt-2.5 grid gap-2 ${
                slide.polaroids.length <= 2
                  ? 'grid-cols-2'
                  : slide.polaroids.length === 4
                    ? 'grid-cols-2'
                    : 'grid-cols-3'
              }`}
            >
              {slide.polaroids.map((item, idx) => (
                <div
                  key={`${item.caption}-${idx}`}
                  className="rounded-md bg-[#fbf5ea] px-1.5 pt-1.5 pb-2.5 text-[#331e1b] shadow-[0_8px_20px_rgba(0,0,0,0.4)]"
                  style={{ transform: `rotate(${item.rotateDeg}deg)` }}
                >
                  {item.imageUrl ? (
                    <img
                      src={item.imageUrl}
                      alt={item.caption}
                      className="h-[68px] w-full rounded-[3px] object-cover"
                    />
                  ) : (
                    <div
                      className="grid h-[68px] place-items-center rounded-[3px] text-[1.8rem]"
                      style={{ background: item.bgColor }}
                    >
                      {item.emoji}
                    </div>
                  )}
                  <div
                    className="mt-1 truncate text-[0.88rem]"
                    style={{ fontFamily: 'var(--font-hand)' }}
                  >
                    {item.caption}
                  </div>
                </div>
              ))}
            </div>
          </>
        );

      case 'reasons':
        return (
          <>
            <h2
              className="mb-3 text-[1.75rem] leading-[1.18]"
              style={{ fontFamily: 'var(--font-serif)' }}
            >
              {slide.headingPrefix}
              <em className="italic text-[#fce2a6]">{slide.headingEmphasis}</em>
            </h2>
            <ul className="mt-2.5 flex list-none flex-col gap-2.5 p-0 text-left">
              {slide.reasons.map((reason) => (
                <li
                  key={reason}
                  className="rounded-[14px] border border-[#fce2a6]/35 bg-white/12 px-3.5 py-2.5 text-[0.9rem] backdrop-blur-sm"
                >
                  {reason}
                </li>
              ))}
            </ul>
          </>
        );

      case 'finale':
        return (
          <>
            <div className="mb-2 text-[2.4rem]">{slide.emoji}</div>
            <h2
              className="mb-3 text-[1.75rem] leading-[1.18]"
              style={{ fontFamily: 'var(--font-serif)' }}
            >
              {slide.headingPrefix}
              <em className="italic text-[#fce2a6]">{slide.headingEmphasis}</em>
            </h2>
            <p className="mb-4 text-[0.96rem] leading-[1.55] text-[#fff8ec]/90">
              {slide.text}
            </p>
            <button
              type="button"
              className="primary-cta pointer-events-auto relative z-[25] !px-5 !py-2.5 !text-[0.86rem]"
              onClick={(e) => {
                e.stopPropagation();
                soundEngine.playWinSparkle();
                onBurstConfetti(110);
              }}
            >
              {slide.confettiButtonLabel}
            </button>
          </>
        );
    }
  };

  return (
    <div className="relative flex h-full flex-1 flex-col overflow-hidden text-white">
      {/* Barras de progreso */}
      <div
        className="absolute top-3 right-3 left-3 z-[20] grid gap-1.5"
        style={{ gridTemplateColumns: `repeat(${slides.length}, 1fr)` }}
      >
        {slides.map((_, i) => {
          const widthPct =
            i < currentIndex ? 100 : i > currentIndex ? 0 : progress;
          return (
            <div
              key={i}
              className="h-[3.5px] overflow-hidden rounded-full bg-white/28"
            >
              <div
                className="h-full rounded-full bg-[#fce2a6] transition-[width] duration-100 linear"
                style={{ width: `${widthPct}%` }}
              />
            </div>
          );
        })}
      </div>

      {/* Header flotante */}
      <div className="absolute top-6 right-3.5 left-3.5 z-[20] flex items-center justify-between">
        <span className="inline-flex items-center gap-2 text-[0.78rem] font-bold uppercase tracking-[0.12em] text-[#fce2a6]">
          {data.headerTag}
        </span>
        <button
          type="button"
          aria-label="Cerrar"
          onClick={onClose}
          className="grid h-9 w-9 place-items-center rounded-full bg-white/10 text-[1.05rem] text-white transition-all duration-200 hover:rotate-90 hover:bg-white/20"
        >
          ✕
        </button>
      </div>

      {/* Zonas de tap izquierda / derecha */}
      <div
        role="button"
        tabIndex={-1}
        aria-label="Historia anterior"
        title="Anterior"
        onClick={goPrev}
        className="absolute top-[66px] bottom-[155px] left-0 z-[15] w-[34%] cursor-pointer"
      />
      <div
        role="button"
        tabIndex={-1}
        aria-label="Siguiente historia"
        title="Siguiente"
        onClick={goNext}
        className="absolute top-[66px] right-0 bottom-[155px] z-[15] w-[66%] cursor-pointer"
      />

      {/* Slide activo */}
      <div
        className="relative flex flex-1 flex-col items-center justify-center px-6 pt-[78px] pb-6 text-center transition-[background] duration-500"
        style={{ background: currentSlide.bg }}
      >
        <div
          key={currentIndex}
          className="story-content pointer-events-none relative z-[18] max-w-[340px]"
        >
          {renderSlideBody(currentSlide)}
        </div>
      </div>

      {/* Controles inferiores */}
      <div className="z-[20] flex items-center justify-between bg-black/35 px-4 py-2 text-[0.76rem] text-white/72">
        <button
          type="button"
          onClick={goPrev}
          className="font-bold text-[#fce2a6]"
        >
          ← Anterior
        </button>
        <span>
          {currentIndex + 1} / {slides.length}
        </span>
        <button
          type="button"
          onClick={goNext}
          className="font-bold text-[#fce2a6]"
        >
          Siguiente →
        </button>
      </div>

      <ReactionBar
        day={day}
        variant="stories"
        savedReaction={savedReaction}
        onSaveReaction={onSaveReaction}
        onToast={onToast}
        onInputFocusChange={setPaused}
      />
    </div>
  );
}
