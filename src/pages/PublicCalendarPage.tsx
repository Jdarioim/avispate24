import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { ChristmasGarland } from '../components/atmosphere/ChristmasGarland';
import { SnowCanvas } from '../components/atmosphere/SnowCanvas';
import { CalendarExperienceView } from '../components/calendar/CalendarExperienceView';
import { PinGateOverlay } from '../components/calendar/PinGateOverlay';
import { useCalendarProgress } from '../hooks/useCalendarProgress';
import { useServerCountdown } from '../hooks/useServerCountdown';
import { isSupabaseConfigured } from '../lib/supabase';
import {
  formatUnlockDateLongEs,
  getPublicCalendar,
  mapPublicCalendarToConfig,
  reactToDay,
  type MappedPublicCalendar,
} from '../services/calendarService';
import type { CalendarThemeId, DoorReaction } from '../types/calendar';

type LoadState =
  | { kind: 'loading' }
  | { kind: 'unconfigured' }
  | { kind: 'not-found'; unpublished?: boolean }
  | { kind: 'pin-locked'; errorMessage: string | null }
  | { kind: 'error'; message: string }
  | { kind: 'ready'; data: MappedPublicCalendar };

function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

export function PublicCalendarPage() {
  const { slug = '' } = useParams<{ slug: string }>();
  const [searchParams] = useSearchParams();
  const previewToken = searchParams.get('preview');

  const [loadState, setLoadState] = useState<LoadState>(() =>
    isSupabaseConfigured ? { kind: 'loading' } : { kind: 'unconfigured' }
  );
  const [validatedPin, setValidatedPin] = useState<string | null>(null);
  const [pinSubmitting, setPinSubmitting] = useState(false);
  const [theme, setTheme] = useState<CalendarThemeId>('noche');
  const [remoteReactions, setRemoteReactions] = useState<
    Record<number, DoorReaction>
  >({});

  const calendarId =
    loadState.kind === 'ready' ? loadState.data.config.id : `public-${slug}`;

  const { openedDays, markDoorOpened } = useCalendarProgress(calendarId);

  const fetchCalendar = useCallback(
    async (pinAttempt?: string | null) => {
      if (!isSupabaseConfigured) {
        setLoadState({ kind: 'unconfigured' });
        return;
      }

      if (!slug.trim()) {
        setLoadState({ kind: 'not-found' });
        return;
      }

      try {
        const res = await getPublicCalendar(
          slug,
          pinAttempt ?? validatedPin,
          previewToken
        );

        if (res.locked_by_pin) {
          setLoadState({
            kind: 'pin-locked',
            errorMessage: res.invalid_pin
              ? 'El PIN ingresado no coincide. Intenta nuevamente.'
              : null,
          });
          return;
        }

        if (!res.found) {
          setLoadState({
            kind: 'not-found',
            unpublished: res.unpublished,
          });
          return;
        }

        const mapped = mapPublicCalendarToConfig(res);
        if (pinAttempt) {
          setValidatedPin(pinAttempt);
        }
        setTheme(mapped.config.defaultTheme);
        setRemoteReactions(mapped.initialReactions);
        setLoadState({ kind: 'ready', data: mapped });
      } catch (err) {
        setLoadState({
          kind: 'error',
          message:
            err instanceof Error
              ? err.message
              : 'No se pudo cargar este calendario.',
        });
      }
    },
    [slug, validatedPin, previewToken]
  );

  useEffect(() => {
    setLoadState(
      isSupabaseConfigured ? { kind: 'loading' } : { kind: 'unconfigured' }
    );
    void fetchCalendar(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug, previewToken]);

  const handleSubmitPin = useCallback(
    async (pin: string) => {
      setPinSubmitting(true);
      try {
        await fetchCalendar(pin);
      } finally {
        setPinSubmitting(false);
      }
    },
    [fetchCalendar]
  );

  const nextLockedDoor = useMemo(() => {
    if (loadState.kind !== 'ready') return null;
    const locked = loadState.data.config.doors
      .filter((d) => !d.unlocked && d.unlockDate)
      .sort((a, b) => a.day - b.day);
    return locked[0] ?? null;
  }, [loadState]);

  const handleCountdownZero = useCallback(() => {
    void fetchCalendar(validatedPin);
  }, [fetchCalendar, validatedPin]);

  const countdown = useServerCountdown(
    loadState.kind === 'ready' ? loadState.data.serverNowEc : null,
    nextLockedDoor?.unlockDate ?? null,
    handleCountdownZero
  );

  const handleSaveReaction = useCallback(
    async (day: number, update: { emoji?: string; message?: string }) => {
      const time = new Date().toLocaleTimeString('es-EC', {
        hour: '2-digit',
        minute: '2-digit',
      });

      const previous = remoteReactions[day];
      const nextReaction: DoorReaction = {
        emoji: update.emoji ?? previous?.emoji ?? '❤️',
        message: update.message ?? previous?.message ?? '',
        time,
      };

      // Actualización optimista inmediata
      setRemoteReactions((prev) => ({
        ...prev,
        [day]: nextReaction,
      }));

      // En modo vista previa (draft) no enviamos RPC de reacción pública
      if (loadState.kind === 'ready' && loadState.data.isPreview) {
        return;
      }

      try {
        const saved = await reactToDay(
          slug,
          day,
          update.emoji ?? nextReaction.emoji,
          update.message !== undefined ? update.message : null
        );
        setRemoteReactions((prev) => ({
          ...prev,
          [day]: {
            emoji: saved.reaction_emoji ?? nextReaction.emoji,
            message: saved.reaction_note ?? nextReaction.message,
            time: saved.updated_at
              ? new Date(saved.updated_at).toLocaleTimeString('es-EC', {
                  hour: '2-digit',
                  minute: '2-digit',
                })
              : time,
          },
        }));
      } catch {
        // Revertir si el servidor rechaza la reacción
        setRemoteReactions((prev) => {
          const copy = { ...prev };
          if (previous) {
            copy[day] = previous;
          } else {
            delete copy[day];
          }
          return copy;
        });
      }
    },
    [loadState, remoteReactions, slug]
  );

  if (loadState.kind === 'pin-locked') {
    return (
      <PinGateOverlay
        slug={slug}
        errorMessage={loadState.errorMessage}
        submitting={pinSubmitting}
        onSubmitPin={handleSubmitPin}
      />
    );
  }

  if (loadState.kind !== 'ready') {
    return (
      <>
        <SnowCanvas />
        <ChristmasGarland />
        <div className="relative z-10 flex min-h-screen flex-col items-center justify-center px-4 py-12 text-center">
          <div
            className="w-full max-w-[460px] rounded-[28px] p-8 shadow-[0_24px_70px_rgba(0,0,0,0.45)] backdrop-blur-md"
            style={{
              background: 'var(--surface-glass)',
              border: '1px solid var(--border-subtle)',
            }}
          >
            {loadState.kind === 'loading' && (
              <>
                <div className="mb-3 text-[2.2rem]">🎄</div>
                <h1
                  className="mb-2 text-[1.6rem] font-medium"
                  style={{ fontFamily: 'var(--font-serif)' }}
                >
                  Preparando tus puertas...
                </h1>
                <p className="text-[0.9rem]" style={{ color: 'var(--text-secondary)' }}>
                  Validando la hora oficial de Ecuador (UTC-5) en el servidor.
                </p>
              </>
            )}

            {loadState.kind === 'unconfigured' && (
              <>
                <div className="mb-3 text-[2.2rem]">🔌</div>
                <h1
                  className="mb-2 text-[1.6rem] font-medium"
                  style={{ fontFamily: 'var(--font-serif)' }}
                >
                  Supabase aún no está configurado
                </h1>
                <p className="mb-5 text-[0.9rem]" style={{ color: 'var(--text-secondary)' }}>
                  Agrega <code className="font-mono">VITE_SUPABASE_URL</code> y{' '}
                  <code className="font-mono">VITE_SUPABASE_ANON_KEY</code> en tu archivo{' '}
                  <code className="font-mono">.env</code> para abrir calendarios reales.
                </p>
                <Link to="/" className="primary-cta inline-flex">
                  Probar calendario demo ✨
                </Link>
              </>
            )}

            {loadState.kind === 'not-found' && (
              <>
                <div className="mb-3 text-[2.2rem]">🎁</div>
                <h1
                  className="mb-2 text-[1.6rem] font-medium"
                  style={{ fontFamily: 'var(--font-serif)' }}
                >
                  {loadState.unpublished
                    ? 'Este calendario aún está en borrador'
                    : 'No encontramos este calendario'}
                </h1>
                <p className="mb-5 text-[0.9rem]" style={{ color: 'var(--text-secondary)' }}>
                  {loadState.unpublished
                    ? 'Su creador todavía está terminando de preparar las sorpresas o activando su publicación.'
                    : 'Verifica que el enlace sea correcto o pide a quien te lo envió que te lo comparta nuevamente.'}
                </p>
                <Link to="/" className="primary-cta inline-flex">
                  Ir al inicio ✨
                </Link>
              </>
            )}

            {loadState.kind === 'error' && (
              <>
                <div className="mb-3 text-[2.2rem]">⚠️</div>
                <h1
                  className="mb-2 text-[1.6rem] font-medium"
                  style={{ fontFamily: 'var(--font-serif)' }}
                >
                  Ocurrió un problema al cargar
                </h1>
                <p className="mb-5 text-[0.88rem]" style={{ color: 'var(--text-secondary)' }}>
                  {loadState.message}
                </p>
                <button
                  type="button"
                  onClick={() => void fetchCalendar(validatedPin)}
                  className="primary-cta"
                >
                  Reintentar
                </button>
              </>
            )}
          </div>
        </div>
      </>
    );
  }

  const { config, isPreview } = loadState.data;
  const unlockedCount = config.doors.filter((d) => d.unlocked).length;

  const countdownBanner = (
    <div
      className="inline-flex flex-wrap items-center justify-center gap-3 rounded-2xl px-4 py-2.5 text-[0.84rem]"
      style={{
        background:
          'linear-gradient(135deg, rgba(232, 194, 122, 0.16), rgba(232, 194, 122, 0.06))',
        border: '1px solid var(--border-strong)',
        color: 'var(--text-primary)',
      }}
    >
      {isPreview && (
        <span className="rounded-full bg-[#e8c27a] px-2.5 py-0.5 text-[0.72rem] font-extrabold uppercase tracking-wider text-[#1c130a]">
          Vista Previa
        </span>
      )}

      {nextLockedDoor && countdown.isActive ? (
        <>
          <span>
            ⏳ Próxima puerta (<strong>Día {nextLockedDoor.day}</strong> ·{' '}
            {formatUnlockDateLongEs(nextLockedDoor.unlockDate)}):
          </span>
          <span
            className="rounded-full px-3 py-1 font-mono text-[0.84rem] font-bold tracking-wider"
            style={{
              background: 'rgba(0, 0, 0, 0.34)',
              border: '1px solid var(--border-subtle)',
              color: 'var(--accent-strong)',
            }}
          >
            {countdown.days > 0 ? `${countdown.days}d ` : ''}
            {pad2(countdown.hours)}:{pad2(countdown.minutes)}:{pad2(countdown.seconds)}
          </span>
        </>
      ) : (
        <span>
          ✨ ¡Todas las puertas disponibles ({unlockedCount}/{config.duration}) están listas para abrir!
        </span>
      )}
    </div>
  );

  return (
    <CalendarExperienceView
      calendar={config}
      mode="public"
      theme={theme}
      onThemeChange={setTheme}
      duration={config.duration}
      onDurationChange={() => {}}
      openedDays={openedDays}
      reactions={remoteReactions}
      onMarkDoorOpened={markDoorOpened}
      onSaveReaction={handleSaveReaction}
      heroBanner={countdownBanner}
    />
  );
}
