interface ToastProps {
  message: string;
  visible: boolean;
}

export function Toast({ message, visible }: ToastProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed bottom-6 left-1/2 z-[180] max-w-[min(440px,92vw)] rounded-2xl px-5 py-3 text-center text-[0.9rem] font-semibold text-[#fff6e5] shadow-[0_18px_45px_rgba(0,0,0,0.5)] backdrop-blur-md transition-all duration-300"
      style={{
        background: 'rgba(16, 22, 40, 0.95)',
        border: '1px solid var(--border-strong)',
        transform: visible ? 'translate(-50%, 0)' : 'translate(-50%, 120px)',
        opacity: visible ? 1 : 0,
      }}
    >
      {message}
    </div>
  );
}
