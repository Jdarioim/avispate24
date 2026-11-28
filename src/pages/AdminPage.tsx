import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ChristmasGarland } from '../components/atmosphere/ChristmasGarland';
import { SnowCanvas } from '../components/atmosphere/SnowCanvas';
import { Toast } from '../components/layout/Toast';
import { useToast } from '../hooks/useToast';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import {
  adminListCalendars,
  adminSetStatus,
  type AdminCalendarListItem,
} from '../services/calendarService';
import type { DbCalendarStatus } from '../types/calendar';

type StatusFilter = 'all' | DbCalendarStatus;

export function AdminPage() {
  const { message: toastMsg, visible: toastVisible, showToast } = useToast();

  const [checkingAuth, setCheckingAuth] = useState(true);
  const [userEmail, setUserEmail] = useState<string | null>(null);

  // Formulario de login (solo email + contraseña, sin registro público)
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  // Listado y filtros
  const [calendars, setCalendars] = useState<AdminCalendarListItem[]>([]);
  const [loadingList, setLoadingList] = useState(false);
  const [listError, setListError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [togglingId, setTogglingId] = useState<string | null>(null);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', 'noche');
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setCheckingAuth(false);
      return;
    }

    let active = true;
    void supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      setUserEmail(data.session?.user?.email ?? null);
      setCheckingAuth(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setUserEmail(session?.user?.email ?? null);
    });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  const fetchCalendars = useCallback(async (query = '') => {
    setLoadingList(true);
    setListError(null);
    try {
      const items = await adminListCalendars(query);
      setCalendars(items);
    } catch (err) {
      setListError(
        err instanceof Error
          ? err.message
          : 'No se pudo cargar la lista. Asegúrate de haber ejecutado supabase/phase3_updates.sql.'
      );
    } finally {
      setLoadingList(false);
    }
  }, []);

  useEffect(() => {
    if (userEmail) {
      void fetchCalendars('');
    }
  }, [userEmail, fetchCalendars]);

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    setAuthError(null);
    setSigningIn(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (error) {
        setAuthError(error.message);
      }
    } finally {
      setSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
    setCalendars([]);
    showToast('Sesión cerrada');
  };

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    void fetchCalendars(search);
  };

  const handleToggleStatus = async (item: AdminCalendarListItem) => {
    const nextStatus: DbCalendarStatus =
      item.status === 'published' ? 'draft' : 'published';
    setTogglingId(item.id);
    try {
      await adminSetStatus(item.id, nextStatus);
      setCalendars((prev) =>
        prev.map((c) => (c.id === item.id ? { ...c, status: nextStatus } : c))
      );
      showToast(
        nextStatus === 'published'
          ? `✅ ${item.order_code} activado (Publicado)`
          : `⏸️ ${item.order_code} pausado (Borrador)`
      );
    } catch (err) {
      showToast(
        err instanceof Error ? `⚠️ ${err.message}` : '⚠️ Error al cambiar estado'
      );
    } finally {
      setTogglingId(null);
    }
  };

  const copyToClipboard = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      showToast(label);
    } catch {
      showToast('No se pudo copiar al portapapeles.');
    }
  };

  const buildDeliveryMessage = (item: AdminCalendarListItem): string => {
    const publicUrl = `${window.location.origin}/para/${item.slug}`;
    const editUrl = `${window.location.origin}/editar/${item.edit_token}`;
    return (
      `🎄 ¡Tu calendario de adviento (${item.order_code}) ya está ACTIVO! ✨\n\n` +
      `🎁 Enlace para enviar a ${item.recipient_name}:\n${publicUrl}\n\n` +
      `🎨 Tu editor privado (para descargar la Tarjeta Imprimible con QR y editar puertas futuras):\n${editUrl}\n\n` +
      `¡Gracias por regalar magia con 24 Puertas Vivas! 💛`
    );
  };

  const filteredCalendars = useMemo(() => {
    const q = search.trim().toLowerCase();
    return calendars.filter((item) => {
      if (statusFilter !== 'all' && item.status !== statusFilter) return false;
      if (!q) return true;
      return (
        item.order_code.toLowerCase().includes(q) ||
        item.recipient_name.toLowerCase().includes(q) ||
        item.sender_name.toLowerCase().includes(q) ||
        item.slug.toLowerCase().includes(q)
      );
    });
  }, [calendars, search, statusFilter]);

  const counts = useMemo(() => {
    const published = calendars.filter((c) => c.status === 'published').length;
    return {
      total: calendars.length,
      published,
      draft: calendars.length - published,
    };
  }, [calendars]);

  if (!isSupabaseConfigured) {
    return (
      <>
        <SnowCanvas />
        <ChristmasGarland />
        <div className="relative z-10 flex min-h-screen items-center justify-center px-4 text-center">
          <div
            className="w-full max-w-[440px] rounded-[26px] p-8 backdrop-blur-md"
            style={{
              background: 'var(--surface-glass)',
              border: '1px solid var(--border-subtle)',
            }}
          >
            <h1 className="mb-2 text-[1.45rem] font-medium" style={{ fontFamily: 'var(--font-serif)' }}>
              Supabase no configurado
            </h1>
            <p className="mb-5 text-[0.88rem]" style={{ color: 'var(--text-secondary)' }}>
              Define <code className="font-mono">VITE_SUPABASE_URL</code> y{' '}
              <code className="font-mono">VITE_SUPABASE_ANON_KEY</code> en tu archivo{' '}
              <code className="font-mono">.env</code>.
            </p>
            <Link to="/" className="primary-cta inline-flex no-underline">
              Ir al inicio
            </Link>
          </div>
        </div>
      </>
    );
  }

  if (checkingAuth) {
    return (
      <div className="flex min-h-screen items-center justify-center text-center">
        <p style={{ color: 'var(--text-secondary)' }}>Verificando sesión...</p>
      </div>
    );
  }

  if (!userEmail) {
    return (
      <>
        <SnowCanvas />
        <ChristmasGarland />
        <div className="relative z-10 flex min-h-screen items-center justify-center px-4 py-12">
          <div
            className="w-full max-w-[420px] rounded-[28px] p-7 shadow-2xl backdrop-blur-md"
            style={{
              background: 'var(--surface-glass)',
              border: '1px solid var(--border-strong)',
            }}
          >
            <div className="mb-5 text-center">
              <div className="mb-2 text-[2rem]">🔐</div>
              <h1
                className="text-[1.55rem] font-medium"
                style={{ fontFamily: 'var(--font-serif)' }}
              >
                Panel Administrador
              </h1>
              <p className="mt-1 text-[0.84rem]" style={{ color: 'var(--text-secondary)' }}>
                Acceso exclusivo para activar pedidos y gestionar entregas.
              </p>
            </div>

            <form onSubmit={handleLogin} className="flex flex-col gap-4">
              <div>
                <label className="mb-1 block text-[0.82rem] font-semibold" style={{ color: 'var(--text-secondary)' }}>
                  Correo electrónico
                </label>
                <input
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-xl px-4 py-3 text-[0.94rem] outline-none"
                  style={{
                    background: 'rgba(0,0,0,0.34)',
                    border: '1px solid var(--border-subtle)',
                  }}
                />
              </div>

              <div>
                <label className="mb-1 block text-[0.82rem] font-semibold" style={{ color: 'var(--text-secondary)' }}>
                  Contraseña
                </label>
                <input
                  type="password"
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-xl px-4 py-3 text-[0.94rem] outline-none"
                  style={{
                    background: 'rgba(0,0,0,0.34)',
                    border: '1px solid var(--border-subtle)',
                  }}
                />
              </div>

              {authError && (
                <div className="rounded-xl border border-rose-400/50 bg-rose-950/50 px-3.5 py-2.5 text-[0.82rem] text-rose-200">
                  ⚠️ {authError}
                </div>
              )}

              <button
                type="submit"
                disabled={signingIn}
                className="primary-cta w-full justify-center !py-3.5 disabled:opacity-60"
              >
                {signingIn ? 'Ingresando...' : 'Iniciar sesión'}
              </button>
            </form>

            <div className="mt-5 text-center">
              <Link
                to="/"
                className="text-[0.8rem] underline opacity-75 hover:opacity-100"
                style={{ color: 'var(--text-secondary)' }}
              >
                ← Volver a la tienda
              </Link>
            </div>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <SnowCanvas />
      <ChristmasGarland />

      <div className="relative z-10 mx-auto max-w-[1080px] px-4 pt-9 pb-16">
        {/* Cabecera */}
        <header
          className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4 backdrop-blur-md"
          style={{
            background: 'var(--surface-glass)',
            border: '1px solid var(--border-strong)',
          }}
        >
          <div>
            <div className="text-[0.72rem] font-bold uppercase tracking-wider" style={{ color: 'var(--accent-strong)' }}>
              24 Puertas Vivas · Administración
            </div>
            <h1
              className="text-[1.45rem] font-medium"
              style={{ fontFamily: 'var(--font-serif)' }}
            >
              Pedidos y activaciones ({counts.total})
            </h1>
            <div className="text-[0.76rem]" style={{ color: 'var(--text-muted)' }}>
              Sesión: {userEmail}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void fetchCalendars(search)}
              className="soft-btn !px-3.5 !py-2 !text-[0.8rem]"
            >
              🔄 Actualizar
            </button>
            <button
              type="button"
              onClick={() => void handleSignOut()}
              className="soft-btn !px-3.5 !py-2 !text-[0.8rem]"
            >
              Cerrar sesión
            </button>
          </div>
        </header>

        {/* Buscador y Filtros */}
        <div
          className="mb-5 flex flex-col gap-3 rounded-2xl p-4 sm:flex-row sm:items-center sm:justify-between"
          style={{
            background: 'var(--surface-glass)',
            border: '1px solid var(--border-subtle)',
          }}
        >
          <form onSubmit={handleSearchSubmit} className="flex flex-1 gap-2">
            <input
              type="search"
              placeholder="Buscar por código (ADV-1234), destinatario o remitente..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-xl px-4 py-2.5 text-[0.88rem] outline-none"
              style={{
                background: 'rgba(0,0,0,0.32)',
                border: '1px solid var(--border-subtle)',
              }}
            />
            <button type="submit" className="soft-btn is-accent !px-4 !py-2">
              Buscar
            </button>
          </form>

          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: 'all', label: `Todos (${counts.total})` },
                { id: 'draft', label: `Borradores (${counts.draft})` },
                { id: 'published', label: `Publicados (${counts.published})` },
              ] as const
            ).map((f) => {
              const active = statusFilter === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setStatusFilter(f.id)}
                  className="rounded-full px-3.5 py-1.5 text-[0.78rem] font-bold transition-all"
                  style={
                    active
                      ? {
                          background: 'var(--accent)',
                          color: 'var(--accent-contrast)',
                        }
                      : {
                          background: 'rgba(255,255,255,0.06)',
                          color: 'var(--text-secondary)',
                        }
                  }
                >
                  {f.label}
                </button>
              );
            })}
          </div>
        </div>

        {listError && (
          <div className="mb-5 rounded-2xl border border-rose-400/50 bg-rose-950/50 px-4 py-3 text-[0.86rem] text-rose-200">
            ⚠️ {listError}
          </div>
        )}

        {loadingList ? (
          <div className="py-12 text-center" style={{ color: 'var(--text-secondary)' }}>
            Cargando pedidos...
          </div>
        ) : filteredCalendars.length === 0 ? (
          <div
            className="rounded-2xl py-12 text-center"
            style={{
              background: 'var(--surface-glass)',
              border: '1px solid var(--border-subtle)',
              color: 'var(--text-secondary)',
            }}
          >
            No hay calendarios que coincidan con tu búsqueda.
          </div>
        ) : (
          <div className="flex flex-col gap-3.5">
            {filteredCalendars.map((item) => {
              const isPublished = item.status === 'published';
              const createdStr = new Date(item.created_at).toLocaleString('es-EC', {
                day: '2-digit',
                month: 'short',
                hour: '2-digit',
                minute: '2-digit',
              });
              const publicUrl = `${window.location.origin}/para/${item.slug}`;
              const editUrl = `${window.location.origin}/editar/${item.edit_token}`;

              return (
                <article
                  key={item.id}
                  className="rounded-2xl p-4 sm:p-5 backdrop-blur-md"
                  style={{
                    background: 'var(--surface-glass)',
                    border: isPublished
                      ? '1px solid rgba(52, 211, 153, 0.4)'
                      : '1px solid var(--border-subtle)',
                  }}
                >
                  <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                    <div className="min-w-0">
                      <div className="mb-1 flex flex-wrap items-center gap-2">
                        <span
                          className="font-mono text-[0.95rem] font-extrabold"
                          style={{ color: 'var(--accent-strong)' }}
                        >
                          {item.order_code}
                        </span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[0.68rem] font-extrabold uppercase ${
                            isPublished
                              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40'
                              : 'bg-amber-500/20 text-amber-200 border border-amber-400/40'
                          }`}
                        >
                          {isPublished ? 'Publicado' : 'Borrador'}
                        </span>
                        <span className="rounded-full bg-white/8 px-2.5 py-0.5 text-[0.7rem]">
                          {item.plan_type}
                        </span>
                        <span className="text-[0.74rem]" style={{ color: 'var(--text-muted)' }}>
                          {createdStr}
                        </span>
                      </div>

                      <div className="text-[1.02rem] font-bold">
                        Para {item.recipient_name}{' '}
                        <span className="font-normal" style={{ color: 'var(--text-secondary)' }}>
                          (de {item.sender_name})
                        </span>
                      </div>

                      <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-[0.78rem]" style={{ color: 'var(--text-secondary)' }}>
                        <span>
                          🚪 Puertas listas:{' '}
                          <strong style={{ color: 'var(--accent-strong)' }}>
                            {item.filled_days_count}/{item.total_days}
                          </strong>
                        </span>
                        <span className="truncate font-mono opacity-80">
                          /para/{item.slug}
                        </span>
                      </div>
                    </div>

                    {/* Acciones en 1 clic */}
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={togglingId === item.id}
                        onClick={() => void handleToggleStatus(item)}
                        className={`${
                          isPublished ? 'soft-btn' : 'primary-cta'
                        } !px-4 !py-2 !text-[0.8rem] disabled:opacity-60`}
                      >
                        {togglingId === item.id
                          ? 'Actualizando...'
                          : isPublished
                            ? '⏸️ Pausar'
                            : '✅ Activar ahora'}
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          void copyToClipboard(
                            publicUrl,
                            `🔗 Link público copiado (${item.order_code})`
                          )
                        }
                        className="soft-btn !px-3 !py-2 !text-[0.78rem]"
                      >
                        🔗 Copiar público
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          void copyToClipboard(
                            editUrl,
                            `✏️ Link editor copiado (${item.order_code})`
                          )
                        }
                        className="soft-btn !px-3 !py-2 !text-[0.78rem]"
                      >
                        ✏️ Copiar editor
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          void copyToClipboard(
                            buildDeliveryMessage(item),
                            `💬 Mensaje de entrega copiado (${item.order_code})`
                          )
                        }
                        className="soft-btn is-accent !px-3.5 !py-2 !text-[0.78rem]"
                      >
                        💬 Copiar mensaje de entrega
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      <Toast message={toastMsg} visible={toastVisible} />
    </>
  );
}
