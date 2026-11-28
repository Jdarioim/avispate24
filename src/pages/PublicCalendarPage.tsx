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
        message: update.message ?? '',
        time,
      };

      setRemoteReactions((prev) => ({
        ...prev,
        [day]: nextReaction,
      }));

      // En vista previa de borrador no enviamos reacción pública
      if (loadState.kind === 'ready' && loadState.data.isPreview) {
        return;
      }

      try {
        const saved = await reactToDay(
          slug,
          day,
          nextReaction.emoji,
          update.message ?? ''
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
        // Mantener UI tranquila si falla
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
                  Preparando tus 24 puertas...
                </h1>
                <p className="text-[0.9rem]" style={{ color: 'var(--text-secondary)' }}>
                  Sincronizando con la hora oficial de Ecuador.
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
                  Configura <code className="font-mono">VITE_SUPABASE_URL</code> y{' '}
                  <code className="font-mono">VITE_SUPABASE_ANON_KEY</code> en tu archivo{' '}
                  <code className="font-mono">.env</code>.
                </p>
                <Link to="/" className="primary-cta inline-flex no-underline">
                  Ir a Avíspate24 ✨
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
                    ? 'Este calendario aún se está preparando'
                    : 'No encontramos este calendario'}
                </h1>
                <p className="mb-5 text-[0.9rem]" style={{ color: 'var(--text-secondary)' }}>
                  {loadState.unpublished
                    ? 'Quien lo está creando todavía está terminando de preparar las sorpresas.'
                    : 'Verifica el enlace o pide a quien te lo envió que te lo comparta nuevamente.'}
                </p>
                <Link to="/" className="primary-cta inline-flex no-underline">
                  Ir a Avíspate24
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
  const totalHours = countdown.days * 24 + countdown.hours;

  const countdownNode =
    nextLockedDoor && countdown.isActive ? (
      <div
        className="inline-flex items-center gap-3 rounded-full px-5 py-2.5 text-[0.9rem] shadow-lg backdrop-blur-md"
        style={{
          background: 'var(--surface-glass)',
          border: '1px solid var(--border-strong)',
          color: 'var(--text-secondary)',
        }}
      >
        <span>Próxima puerta en</span>
        <span
          className="font-mono text-[0.98rem] font-bold tracking-wider"
          style={{ color: 'var(--accent-strong)' }}
        >
          {countdown.days > 0
            ? `${countdown.days}d ${pad2(countdown.hours)}h ${pad2(countdown.minutes)}m ${pad2(countdown.seconds)}s`
            : `${pad2(totalHours)}h ${pad2(countdown.minutes)}m ${pad2(countdown.seconds)}s`}
        </span>
      </div>
    ) : (
      <div
        className="inline-flex items-center gap-2 rounded-full px-5 py-2 text-[0.86rem] backdrop-blur-md"
        style={{
          background: 'var(--surface-glass)',
          border: '1px solid var(--border-subtle)',
          color: 'var(--accent-strong)',
        }}
      >
        <span>✨ Todas tus puertas están listas para abrir</span>
      </div>
    );

  return (
    <CalendarExperienceView
      calendar={config}
      mode="public"
      theme={theme}
      onThemeChange={setTheme}
      openedDays={openedDays}
      reactions={remoteReactions}
      onMarkDoorOpened={markDoorOpened}
      onSaveReaction={handleSaveReaction}
      heroBanner={countdownNode}
      previewBackUrl={isPreview && previewToken ? `/editar/${previewToken}` : undefined}
      showUnboxingInitial={!isPreview}
    />
  );
}
