import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ChristmasGarland } from '../atmosphere/ChristmasGarland';
import { SnowCanvas } from '../atmosphere/SnowCanvas';

interface PinGateOverlayProps {
  slug: string;
  errorMessage?: string | null;
  submitting: boolean;
  onSubmitPin: (pin: string) => void;
}

export function PinGateOverlay({
  slug,
  errorMessage,
  submitting,
  onSubmitPin,
}: PinGateOverlayProps) {
  const [pin, setPin] = useState('');

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const trimmed = pin.trim();
    if (!trimmed || submitting) return;
    onSubmitPin(trimmed);
  };

  return (
    <>
      <SnowCanvas />
      <ChristmasGarland />

      <div className="relative z-10 flex min-h-screen flex-col items-center justify-center px-4 py-12">
        <div
          className="w-full max-w-[420px] rounded-[28px] p-7 text-center shadow-[0_24px_70px_rgba(0,0,0,0.5)] backdrop-blur-md sm:p-8"
          style={{
            background: 'var(--surface-glass)',
            border: '1px solid var(--border-strong)',
          }}
        >
          <div
            className="mx-auto mb-4 grid h-16 w-16 place-items-center rounded-full text-[1.75rem]"
            style={{
              background:
                'radial-gradient(circle at 35% 30%, rgba(232, 194, 122, 0.3), rgba(232, 194, 122, 0.08))',
              border: '1px solid var(--border-strong)',
            }}
            aria-hidden="true"
          >
            🔐
          </div>

          <p
            className="mb-2 text-[0.74rem] font-bold uppercase tracking-[0.2em]"
            style={{ color: 'var(--accent)' }}
          >
            Calendario protegido
          </p>

          <h1
            className="mb-2 text-[1.8rem] font-medium leading-tight"
            style={{ fontFamily: 'var(--font-serif)', color: 'var(--text-primary)' }}
          >
            Ingresa tu <em className="italic" style={{ color: 'var(--accent-strong)' }}>PIN secreto</em>
          </h1>

          <p
            className="mb-6 text-[0.9rem] leading-relaxed"
            style={{ color: 'var(--text-secondary)' }}
          >
            Quien preparó este calendario (<span className="font-semibold">/{slug}</span>) lo
            protegió con una clave especial para que solo tú puedas abrirlo.
          </p>

          <form onSubmit={handleSubmit} className="flex flex-col gap-3">
            <input
              type="password"
              inputMode="numeric"
              autoComplete="one-time-code"
              autoFocus
              maxLength={12}
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              placeholder="Escribe el PIN aquí"
              aria-label="PIN de acceso al calendario"
              className="w-full rounded-2xl bg-black/30 px-4 py-3.5 text-center text-[1.2rem] font-bold tracking-[0.28em] outline-none transition-colors focus:border-[var(--accent-strong)]"
              style={{
                border: '1px solid var(--border-subtle)',
                color: 'var(--text-primary)',
              }}
            />

            {errorMessage && (
              <p
                role="alert"
                className="rounded-xl bg-[#d9364e]/18 px-3 py-2 text-[0.82rem] font-semibold text-[#ffb3be]"
                style={{ border: '1px solid rgba(217, 54, 78, 0.4)' }}
              >
                {errorMessage}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting || pin.trim().length === 0}
              className="primary-cta mt-1 w-full disabled:cursor-not-allowed disabled:opacity-55"
            >
              {submitting ? 'Verificando PIN...' : 'Desbloquear calendario ✨'}
            </button>
          </form>

          <div className="mt-5">
            <Link
              to="/"
              className="text-[0.8rem] font-semibold underline-offset-4 hover:underline"
              style={{ color: 'var(--text-muted)' }}
            >
              ← Volver al calendario demo
            </Link>
          </div>
        </div>
      </div>
    </>
  );
}
