import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  rot: number;
  vrot: number;
  life: number;
}

export interface ConfettiHandle {
  burst: (count?: number) => void;
}

const CONFETTI_COLORS = [
  '#f6d99c',
  '#e8c27a',
  '#e04258',
  '#fff5e4',
  '#4ec98b',
  '#ffb86c',
];

export const ConfettiCanvas = forwardRef<ConfettiHandle>(function ConfettiCanvas(
  _props,
  ref
) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef<{
    w: number;
    h: number;
    particles: Particle[];
    rafId: number | null;
  }>({
    w: 0,
    h: 0,
    particles: [],
    rafId: null,
  });

  const resize = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = window.innerWidth;
    const h = window.innerHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    stateRef.current.w = w;
    stateRef.current.h = h;
  };

  useImperativeHandle(ref, () => ({
    burst(count = 95) {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      resize();
      const s = stateRef.current;

      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = Math.random() * 7 + 3.5;
        s.particles.push({
          x: s.w * 0.5 + (Math.random() - 0.5) * 140,
          y: s.h * 0.42 + (Math.random() - 0.5) * 80,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 4.5,
          size: Math.random() * 6 + 4,
          color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
          rot: Math.random() * 360,
          vrot: (Math.random() - 0.5) * 12,
          life: 1,
        });
      }

      const render = () => {
        ctx.clearRect(0, 0, s.w, s.h);
        s.particles = s.particles.filter((p) => p.life > 0.02 && p.y < s.h + 30);

        for (const p of s.particles) {
          p.vy += 0.16;
          p.vx *= 0.985;
          p.x += p.vx;
          p.y += p.vy;
          p.rot += p.vrot;
          p.life -= 0.0085;

          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate((p.rot * Math.PI) / 180);
          ctx.globalAlpha = Math.max(0, p.life);
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.size / 2, -p.size * 0.32, p.size, p.size * 0.64);
          ctx.restore();
        }

        if (s.particles.length > 0) {
          s.rafId = window.requestAnimationFrame(render);
        } else {
          ctx.clearRect(0, 0, s.w, s.h);
          s.rafId = null;
        }
      };

      if (s.rafId === null) {
        s.rafId = window.requestAnimationFrame(render);
      }
    },
  }));

  useEffect(() => {
    resize();
    window.addEventListener('resize', resize);
    const current = stateRef.current;
    return () => {
      window.removeEventListener('resize', resize);
      if (current.rafId !== null) {
        window.cancelAnimationFrame(current.rafId);
      }
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[200] h-full w-full"
    />
  );
});
