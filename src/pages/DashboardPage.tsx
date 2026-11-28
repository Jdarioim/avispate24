import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ChristmasGarland } from '../components/atmosphere/ChristmasGarland';
import { SnowCanvas } from '../components/atmosphere/SnowCanvas';
import { BuyCreditsModal } from '../components/BuyCreditsModal';
import { Toast } from '../components/layout/Toast';
import { QrGiftCardModal } from '../components/QrGiftCardModal';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../hooks/useToast';
import {
  deleteMyDraft,
  listMyCalendars,
  publishMyCalendar,
  type MyCalendarSummary,
} from '../services/calendarService';
import { BRAND_DOMAIN, BRAND_NAME } from '../utils/envConfig';

const MAX_CALENDARS = 5;

export function DashboardPage() {
  const navigate = useNavigate();
  const { user, profile, loading: authLoading, refreshProfile, signOut } =
    useAuth();
  const { message: toastMsg, visible: toastVisible, showToast } = useToast();

  const [calendars, setCalendars] = useState<MyCalendarSummary[]>([]);
  const [loadingList, setLoadingList] = useState(true);
  const [listError, setListError] = useState<string | null>(null);

  const [showBuyModal, setShowBuyModal] = useState(false);
  const [publishingId, setPublishingId] = useState<string | null>(null);
  const [confirmPublishCal, setConfirmPublishCal] =
    useState<MyCalendarSummary | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [qrCalendar, setQrCalendar] = useState<MyCalendarSummary | null>(null);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', 'noche');
  }, []);

  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/login?next=/mis-calendarios', { replace: true });
    }
  }, [authLoading, navigate, user]);

  const loadData = useCallback(async () => {
    if (!user) return;
    setLoadingList(true);
    setListError(null);
    try {
      const [items] = await Promise.all([listMyCalendars(), refreshProfile()]);
      setCalendars(items);
    } catch (err) {
      setListError(
        err instanceof Error
          ? err.message
          : 'No se pudieron cargar tus calendarios.'
      );
    } finally {
      setLoadingList(false);
    }
  }, [refreshProfile, user]);

  useEffect(() => {
    if (user) {
      void loadData();
    }
  }, [loadData, user]);

  const handleConfirmPublish = async () => {
    if (!confirmPublishCal) return;
    setPublishingId(confirmPublishCal.id);
    try {
      const res = await publishMyCalendar(confirmPublishCal.id);
      setConfirmPublishCal(null);
      showToast(
        `🎉 ¡Publicado! Te quedan ${res.credits} crédito${res.credits === 1 ? '' : 's'}.`
      );
      await loadData();
    } catch (err) {
      showToast(
        err instanceof Error ? `⚠️ ${err.message}` : '⚠️ Error al publicar'
      );
    } finally {
      setPublishingId(null);
    }
  };

  const handleDeleteDraft = async (cal: MyCalendarSummary) => {
    const ok = window.confirm(
      `¿Eliminar el borrador "Para ${cal.recipient_name}" (${cal.order_code})? Esta acción liberará 1 cupo en tu cuenta.`
    );
    if (!ok) return;

    setDeletingId(cal.id);
    try {
      await deleteMyDraft(cal.id);
      showToast('🗑️ Borrador eliminado. Cupo liberado.');
      await loadData();
    } catch (err) {
      showToast(
        err instanceof Error ? `⚠️ ${err.message}` : '⚠️ No se pudo eliminar'
      );
    } finally {
      setDeletingId(null);
    }
  };

  const handleCopyPublicLink = async (slug: string) => {
    const url = `${window.location.origin}/para/${slug}`;
    try {
      await navigator.clipboard.writeText(url);
      showToast('🔗 Enlace público copiado');
    } catch {
      showToast('No se pudo copiar automáticamente.');
    }
  };

  const handleSignOut = async () => {
    await signOut();
    navigate('/', { replace: true });
  };

  if (authLoading || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p style={{ color: 'var(--text-secondary)' }}>Cargando tu cuenta...</p>
      </div>
    );
  }

  const credits = profile?.credits ?? 0;
  const calendarsCount = calendars.length;
  const atQuotaLimit = calendarsCount >= MAX_CALENDARS;
  const displayName =
    profile?.full_name?.trim() ||
    user.email?.split('@')[0] ||
    'Creador';

  return (
    <>
      <SnowCanvas />
      <ChristmasGarland />

      <div className="relative z-10 mx-auto max-w-[1040px] px-4 pt-9 pb-20">
        {/* Barra superior */}
        <header
          className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl px-4 py-3 backdrop-blur-md"
          style={{
            background: 'var(--surface-glass)',
            border: '1px solid var(--border-subtle)',
          }}
        >
          <Link to="/" className="flex items-center gap-2.5 no-underline">
            <span
              className="grid h-9 w-9 place-items-center rounded-xl text-[1.1rem]"
              style={{
                background: 'var(--door-24)',
                color: 'var(--door-24-text)',
              }}
            >
              🎄
            </span>
            <span
              className="text-[1.12rem] font-bold"
              style={{
                fontFamily: 'var(--font-serif)',
                color: 'var(--text-primary)',
              }}
            >
              {BRAND_NAME}
            </span>
          </Link>

          <div className="flex flex-wrap items-center gap-2">
            {profile?.is_admin && (
              <Link
                to="/admin"
                className="soft-btn is-accent !px-3.5 !py-1.5 !text-[0.78rem] no-underline"
              >
                🔐 Panel Admin
              </Link>
            )}
            <button
              type="button"
              onClick={() => void handleSignOut()}
              className="soft-btn !px-3.5 !py-1.5 !text-[0.78rem]"
            >
              Cerrar sesión
            </button>
          </div>
        </header>

        {/* Cabecera de bienvenida + Créditos + Cupos */}
        <section
          className="mb-7 rounded-[26px] p-5 shadow-[0_20px_60px_rgba(0,0,0,0.4)] backdrop-blur-md sm:p-7"
          style={{
            background: 'var(--surface-glass)',
            border: '1px solid var(--border-strong)',
          }}
        >
          <div className="flex flex-col justify-between gap-5 md:flex-row md:items-center">
            <div>
              <div
                className="text-[0.74rem] font-bold uppercase tracking-[0.14em]"
                style={{ color: 'var(--accent-strong)' }}
              >
                Tu espacio en {BRAND_NAME}
              </div>
              <h1
                className="mt-1 text-[clamp(1.55rem,3.6vw,2.2rem)] font-medium leading-tight"
                style={{ fontFamily: 'var(--font-serif)' }}
              >
                ¡Hola,{' '}
                <em className="italic" style={{ color: 'var(--accent-strong)' }}>
                  {displayName}
                </em>
                !
              </h1>
              <p
                className="mt-1 text-[0.84rem]"
                style={{ color: 'var(--text-secondary)' }}
              >
                {profile?.email || user.email} ·{' '}
                <strong style={{ color: 'var(--text-primary)' }}>
                  {calendarsCount} / {MAX_CALENDARS} calendarios creados
                </strong>
              </p>
            </div>

            {/* Tarjeta de saldo de créditos */}
            <div
              className="flex flex-wrap items-center justify-between gap-4 rounded-2xl px-5 py-4"
              style={{
                background:
                  'linear-gradient(135deg, rgba(232,194,122,0.18), rgba(0,0,0,0.34))',
                border: '1px solid var(--border-strong)',
              }}
            >
              <div>
                <div
                  className="text-[0.7rem] font-bold uppercase tracking-wider"
                  style={{ color: 'var(--accent-strong)' }}
                >
                  Créditos disponibles
                </div>
                <div
                  className="text-[1.9rem] font-bold leading-none"
                  style={{ fontFamily: 'var(--font-serif)' }}
                >
                  {credits}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowBuyModal(true)}
                className="primary-cta !px-4 !py-2.5 !text-[0.84rem]"
              >
                💳 Comprar créditos (Packs)
              </button>
            </div>
          </div>

          {/* Botón Nuevo calendario + aviso de límite 5/5 */}
          <div
            className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t pt-4"
            style={{ borderColor: 'var(--border-subtle)' }}
          >
            <div className="text-[0.82rem]" style={{ color: 'var(--text-secondary)' }}>
              {atQuotaLimit ? (
                <span className="text-amber-200">
                  ⚠️ Llegaste al límite de 5/5 calendarios. Elimina un borrador si deseas
                  crear uno nuevo.
                </span>
              ) : (
                <span>
                  Crea tu borrador de 24 días gratis y usa 1 crédito solo al publicarlo.
                </span>
              )}
            </div>

            {atQuotaLimit ? (
              <button
                type="button"
                disabled
                className="soft-btn cursor-not-allowed opacity-50 !px-5 !py-2.5 !text-[0.86rem]"
              >
                + Nuevo calendario (Límite 5/5)
              </button>
            ) : (
              <Link
                to="/crear"
                className="primary-cta !px-5 !py-2.5 !text-[0.86rem] no-underline"
              >
                + Nuevo calendario gratis
              </Link>
            )}
          </div>
        </section>

        {listError && (
          <div className="mb-5 rounded-2xl border border-rose-400/50 bg-rose-950/50 px-4 py-3 text-[0.86rem] text-rose-200">
            ⚠️ {listError}
          </div>
        )}

        {/* Listado de calendarios */}
        {loadingList ? (
          <div
            className="py-14 text-center"
            style={{ color: 'var(--text-secondary)' }}
          >
            Cargando tus calendarios...
          </div>
        ) : calendars.length === 0 ? (
          <div
            className="rounded-[26px] p-10 text-center backdrop-blur-md"
            style={{
              background: 'var(--surface-glass)',
              border: '1px dashed var(--border-strong)',
            }}
          >
            <div className="mb-3 text-[2.4rem]">🎁</div>
            <h2
              className="mb-2 text-[1.45rem] font-medium"
              style={{ fontFamily: 'var(--font-serif)' }}
            >
              Aún no has creado tu primer calendario
            </h2>
            <p
              className="mx-auto mb-6 max-w-[460px] text-[0.9rem]"
              style={{ color: 'var(--text-secondary)' }}
            >
              Empieza gratis con una plantilla editable de 24 días o desde cero. Sube tus
              fotos y prueba la vista previa antes de usar un crédito.
            </p>
            <Link to="/crear" className="primary-cta inline-flex no-underline">
              + Crear mi primer calendario gratis →
            </Link>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {calendars.map((cal) => {
              const isPublished = cal.status === 'published';
              const progressPct = Math.round((cal.filled_days_count / 24) * 100);

              return (
                <article
                  key={cal.id}
                  className="flex flex-col justify-between rounded-[24px] p-5 backdrop-blur-md"
                  style={{
                    background: 'var(--surface-glass)',
                    border: isPublished
                      ? '1px solid rgba(52, 211, 153, 0.42)'
                      : '1px solid var(--border-subtle)',
                  }}
                >
                  <div>
                    <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[0.68rem] font-extrabold uppercase tracking-wider ${
                            isPublished
                              ? 'border border-emerald-400/40 bg-emerald-500/20 text-emerald-300'
                              : 'border border-amber-400/40 bg-amber-500/20 text-amber-200'
                          }`}
                        >
                          {isPublished ? '✓ Publicado' : 'Borrador'}
                        </span>
                        <span
                          className="font-mono text-[0.74rem] font-bold"
                          style={{ color: 'var(--accent-strong)' }}
                        >
                          {cal.order_code}
                        </span>
                      </div>

                      <span
                        className="rounded-full bg-white/8 px-2.5 py-0.5 text-[0.72rem] font-semibold"
                        style={{ color: 'var(--text-secondary)' }}
                      >
                        💌 {cal.reactions_count}{' '}
                        {cal.reactions_count === 1 ? 'reacción' : 'reacciones'}
                      </span>
                    </div>

                    <h2
                      className="text-[1.35rem] font-medium leading-snug"
                      style={{ fontFamily: 'var(--font-serif)' }}
                    >
                      Para {cal.recipient_name}
                    </h2>
                    <p
                      className="text-[0.8rem]"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      De {cal.sender_name} · {BRAND_DOMAIN}/para/{cal.slug}
                    </p>

                    {/* Progreso de 24 puertas */}
                    <div className="mt-3.5">
                      <div
                        className="mb-1 flex items-center justify-between text-[0.76rem]"
                        style={{ color: 'var(--text-secondary)' }}
                      >
                        <span>Progreso de puertas</span>
                        <strong style={{ color: 'var(--accent-strong)' }}>
                          {cal.filled_days_count} / 24 listas
                        </strong>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
                        <div
                          className="h-full rounded-full transition-all"
                          style={{
                            width: `${progressPct}%`,
                            background: 'var(--door-24)',
                          }}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Botones de acción */}
                  <div className="mt-5 flex flex-wrap items-center gap-2">
                    <Link
                      to={`/editar/${cal.edit_token}`}
                      className="soft-btn is-accent !px-3.5 !py-2 !text-[0.8rem] no-underline"
                    >
                      ✏️ Editar
                    </Link>

                    <a
                      href={`/para/${cal.slug}?preview=${cal.edit_token}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="soft-btn !px-3.5 !py-2 !text-[0.8rem] no-underline"
                    >
                      👁️ Vista previa
                    </a>

                    {!isPublished ? (
                      credits >= 1 ? (
                        <button
                          type="button"
                          onClick={() => setConfirmPublishCal(cal)}
                          className="primary-cta !px-4 !py-2 !text-[0.8rem]"
                        >
                          🚀 Publicar con 1 crédito
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setShowBuyModal(true)}
                          className="primary-cta !px-4 !py-2 !text-[0.8rem]"
                        >
                          💳 Obtener créditos para publicar
                        </button>
                      )
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => void handleCopyPublicLink(cal.slug)}
                          className="soft-btn !px-3.5 !py-2 !text-[0.8rem]"
                        >
                          🔗 Copiar enlace
                        </button>
                        <button
                          type="button"
                          onClick={() => setQrCalendar(cal)}
                          className="primary-cta !px-3.5 !py-2 !text-[0.8rem]"
                        >
                          🎄 Tarjeta QR
                        </button>
                      </>
                    )}

                    {!isPublished && (
                      <button
                        type="button"
                        disabled={deletingId === cal.id}
                        onClick={() => void handleDeleteDraft(cal)}
                        className="ml-auto text-[0.76rem] text-rose-300/80 underline hover:text-rose-200 disabled:opacity-50"
                      >
                        {deletingId === cal.id ? 'Eliminando...' : 'Eliminar borrador'}
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Confirmación rápida para publicar con 1 crédito */}
      {confirmPublishCal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
          onClick={() => !publishingId && setConfirmPublishCal(null)}
        >
          <div
            className="w-full max-w-[420px] rounded-[26px] p-6 shadow-2xl"
            style={{
              background: 'var(--surface-card)',
              border: '1px solid var(--border-strong)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <h3
              className="mb-2 text-[1.35rem] font-medium"
              style={{ fontFamily: 'var(--font-serif)' }}
            >
              ¿Publicar calendario ahora?
            </h3>
            <p
              className="mb-4 text-[0.88rem] leading-relaxed"
              style={{ color: 'var(--text-secondary)' }}
            >
              Se descontará <strong>1 crédito</strong> de tu saldo (te quedarán{' '}
              <strong>{Math.max(0, credits - 1)}</strong>) para activar el enlace público de{' '}
              <strong>Para {confirmPublishCal.recipient_name}</strong>. Podrás seguir editando
              las puertas futuras en cualquier momento.
            </p>
            <div className="flex justify-end gap-2.5">
              <button
                type="button"
                disabled={Boolean(publishingId)}
                onClick={() => setConfirmPublishCal(null)}
                className="soft-btn !px-4 !py-2.5"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={Boolean(publishingId)}
                onClick={() => void handleConfirmPublish()}
                className="primary-cta !px-5 !py-2.5 disabled:opacity-60"
              >
                {publishingId ? 'Publicando...' : '✓ Confirmar y publicar'}
              </button>
            </div>
          </div>
        </div>
      )}

      <BuyCreditsModal
        open={showBuyModal}
        onClose={() => setShowBuyModal(false)}
        userEmail={profile?.email || user.email || ''}
        userName={profile?.full_name}
        onToast={showToast}
      />

      {qrCalendar && (
        <QrGiftCardModal
          open={Boolean(qrCalendar)}
          onClose={() => setQrCalendar(null)}
          recipientName={qrCalendar.recipient_name}
          senderName={qrCalendar.sender_name}
          slug={qrCalendar.slug}
          theme={qrCalendar.theme}
          hasPin={qrCalendar.has_pin}
          onToast={showToast}
        />
      )}

      <Toast message={toastMsg} visible={toastVisible} />
    </>
  );
}
