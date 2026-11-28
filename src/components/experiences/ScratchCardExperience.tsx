import { useCallback, useEffect, useRef, useState } from 'react';
import type { DoorReaction, ScratchExperienceData } from '../../types/calendar';
import { soundEngine, triggerHaptic } from '../../utils/soundEngine';
import { ReactionBar } from '../modal/ReactionBar';

interface ScratchCardExperienceProps {
  day: number;
  tag: string;
  data: ScratchExperienceData;
  savedReaction?: DoorReaction;
  onClose: () => void;
  onBurstConfetti: (count?: number) => void;
  onSaveReaction: (
    day: number,
    update: { emoji?: string; message?: string }
  ) => void;
  onToast: (message: string) => void;
}

export function ScratchCardExperience({
  day,
  tag,
  data,
  savedReaction,
  onClose,
  onBurstConfetti,
  onSaveReaction,
  onToast,
}: ScratchCardExperienceProps) {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isDrawingRef = useRef(false);
  const isClearedRef = useRef(false);
  const strokeCounterRef = useRef(0);

  const [percent, setPercent] = useState(0);
  const [isCleared, setIsCleared] = useState(false);

  const paintMetallicFoil = useCallback(() => {
    const wrapper = wrapperRef.current;
    const canvas = canvasRef.current;
    if (!wrapper || !canvas) return;

    const rect = wrapper.getBoundingClientRect();
    const w = Math.max(260, Math.floor(rect.width));
    const h = Math.max(180, Math.floor(rect.height));
    canvas.width = w;
    canvas.height = h;

    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;

    // Gradiente metálico dorado cepillado
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#c68e32');
    grad.addColorStop(0.28, '#f6dca0');
    grad.addColorStop(0.52, '#d19b3e');
    grad.addColorStop(0.76, '#fae4af');
    grad.addColorStop(1, '#b67e24');
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Textura cepillada sutil
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
    for (let i = 0; i < 45; i++) {
      ctx.beginPath();
      const y = Math.random() * h;
      ctx.moveTo(0, y);
      ctx.lineTo(w, y + (Math.random() - 0.5) * 14);
      ctx.stroke();
    }

    // Marco interior estampado
    ctx.strokeStyle = 'rgba(116, 68, 12, 0.35)';
    ctx.lineWidth = 2;
    ctx.strokeRect(12, 12, w - 24, h - 24);

    // Texto central en relieve
    ctx.fillStyle = 'rgba(92, 52, 10, 0.85)';
    ctx.font = '800 20px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('✨ RASPA AQUÍ ✨', w / 2, h / 2 - 10);

    ctx.font = '600 13px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = 'rgba(92, 52, 10, 0.65)';
    ctx.fillText(data.foilSubtitle, w / 2, h / 2 + 18);

    isClearedRef.current = false;
    strokeCounterRef.current = 0;
    setIsCleared(false);
    setPercent(0);
  }, [data.foilSubtitle]);

  const completeScratch = useCallback(() => {
    if (isClearedRef.current) return;
    isClearedRef.current = true;
    setIsCleared(true);
    setPercent(100);
    soundEngine.playWinSparkle();
    onBurstConfetti(110);
    triggerHaptic([30, 40, 60]);
  }, [onBurstConfetti]);

  const checkProgress = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || isClearedRef.current) return;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;

    const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    let transparent = 0;
    const totalSamples = Math.floor(imgData.length / (4 * 16));
    for (let i = 3; i < imgData.length; i += 4 * 16) {
      if (imgData[i] < 120) transparent++;
    }
    const pct = Math.min(100, Math.round((transparent / totalSamples) * 100));
    setPercent(pct);

    if (pct >= 50) {
      completeScratch();
    }
  }, [completeScratch]);

  const scratchAt = useCallback(
    (clientX: number, clientY: number) => {
      const canvas = canvasRef.current;
      if (!canvas || isClearedRef.current) return;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) return;

      const rect = canvas.getBoundingClientRect();
      const x = ((clientX - rect.left) / rect.width) * canvas.width;
      const y = ((clientY - rect.top) / rect.height) * canvas.height;

      ctx.globalCompositeOperation = 'destination-out';
      const brush = ctx.createRadialGradient(x, y, 6, x, y, 26);
      brush.addColorStop(0, 'rgba(0,0,0,1)');
      brush.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = brush;
      ctx.beginPath();
      ctx.arc(x, y, 26, 0, Math.PI * 2);
      ctx.fill();

      strokeCounterRef.current += 1;
      if (strokeCounterRef.current % 6 === 0) {
        checkProgress();
      }
    },
    [checkProgress]
  );

  useEffect(() => {
    const rafId = window.requestAnimationFrame(paintMetallicFoil);
    return () => window.cancelAnimationFrame(rafId);
  }, [paintMetallicFoil]);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isDrawingRef.current) return;
      e.preventDefault();
      scratchAt(e.clientX, e.clientY);
    };

    const handleEnd = () => {
      if (!isDrawingRef.current) return;
      isDrawingRef.current = false;
      checkProgress();
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleEnd);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleEnd);
    };
  }, [checkProgress, scratchAt]);

  const waHref = `https://wa.me/${data.whatsappPhone ?? ''}?text=${encodeURIComponent(
    data.whatsappMessage
  )}`;

  return (
    <>
      <div className="mb-3.5 flex items-center justify-between">
        <span
          className="inline-flex items-center gap-2 text-[0.78rem] font-bold uppercase tracking-[0.12em]"
          style={{ color: 'var(--accent-strong)' }}
        >
          🎟️ {tag}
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
        ref={wrapperRef}
        className="relative mx-auto mb-3.5 h-[225px] w-[min(390px,100%)] select-none overflow-hidden rounded-[18px] shadow-[0_18px_42px_rgba(0,0,0,0.45)]"
      >
        <div
          className="coupon-underneath absolute inset-0 flex flex-col items-center justify-center px-5 py-4.5 text-center text-[#3c141c]"
          style={{
            background: 'linear-gradient(145deg, #fbf4e4, #f0dfb9)',
          }}
        >
          <div className="pointer-events-none absolute inset-2.5 rounded-xl border-2 border-dashed border-[#c89139]" />
          <span className="mb-2 text-[0.72rem] font-extrabold uppercase tracking-[0.25em] text-[#b27622]">
            {data.kicker}
          </span>
          <p
            className="mb-2.5 max-w-[90%] text-[clamp(1.22rem,4vw,1.48rem)] font-semibold italic leading-snug text-[#540f1e]"
            style={{ fontFamily: 'var(--font-serif)' }}
          >
            {data.prize}
          </p>
          <span className="rounded-full bg-[#c89139]/18 px-3 py-1 text-[0.74rem] font-bold text-[#7c4d3a]">
            {data.footnote}
          </span>
        </div>

        <canvas
          ref={canvasRef}
          className={`absolute inset-0 h-full w-full cursor-crosshair touch-none transition-opacity duration-600 ${
            isCleared ? 'pointer-events-none opacity-0' : 'opacity-100'
          }`}
          onMouseDown={(e) => {
            e.preventDefault();
            isDrawingRef.current = true;
            scratchAt(e.clientX, e.clientY);
          }}
          onTouchStart={(e) => {
            const touch = e.touches[0];
            if (!touch) return;
            isDrawingRef.current = true;
            scratchAt(touch.clientX, touch.clientY);
          }}
          onTouchMove={(e) => {
            if (!isDrawingRef.current) return;
            const touch = e.touches[0];
            if (!touch) return;
            scratchAt(touch.clientX, touch.clientY);
          }}
          onTouchEnd={() => {
            if (!isDrawingRef.current) return;
            isDrawingRef.current = false;
            checkProgress();
          }}
        />
      </div>

      <div
        className="mx-auto mb-3.5 flex w-[min(390px,100%)] items-center justify-between text-[0.8rem]"
        style={{ color: 'var(--text-secondary)' }}
      >
        <span>
          {isCleared
            ? '🎉 ¡Premio desbloqueado!'
            : 'Desliza para raspar el dorado...'}
        </span>
        <strong>{percent}%</strong>
      </div>

      <div className="mb-3 flex min-h-12 flex-col items-center gap-2.5">
        {isCleared && (
          <>
            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              className="animate-pop-in inline-flex items-center gap-2 rounded-full px-5.5 py-3 text-[0.92rem] font-bold text-white no-underline shadow-[0_10px_26px_rgba(37,211,102,0.35)] transition-all hover:-translate-y-px hover:brightness-105"
              style={{
                background: 'linear-gradient(135deg, #25d366, #169c49)',
              }}
            >
              <span>💬 Reclamar por WhatsApp</span>
            </a>
            <button
              type="button"
              className="soft-btn"
              onClick={paintMetallicFoil}
            >
              ↺ Volver a raspar (demo)
            </button>
          </>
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
