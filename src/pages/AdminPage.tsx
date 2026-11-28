import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ChristmasGarland } from '../components/atmosphere/ChristmasGarland';
import { SnowCanvas } from '../components/atmosphere/SnowCanvas';
import { Toast } from '../components/layout/Toast';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../hooks/useToast';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import {
  adminAdjustCredits,
  adminListCalendars,
  adminListUsers,
  adminSetStatus,
  type AdminCalendarListItem,
  type AdminUserListItem,
} from '../services/calendarService';
import type { DbCalendarStatus } from '../types/calendar';
import { BRAND_DOMAIN, BRAND_NAME } from '../utils/envConfig';

type AdminTab = 'users' | 'calendars';
type StatusFilter = 'all' | DbCalendarStatus;

export function AdminPage() {
  const { user, profile, loading: authLoading, refreshProfile, signOut } =
    useAuth();
  const { message: toastMsg, visible: toastVisible, showToast } = useToast();

  // Login admin (sin registro público)
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<AdminTab>('users');

  // Estado pestaña Usuarios y Créditos
  const [users, setUsers] = useState<AdminUserListItem[]>([]);
  const [userSearch, setUserSearch] = useState('');
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [usersError, setUsersError] = useState<string | null>(null);
  const [adjustingUserId, setAdjustingUserId] = useState<string | null>(null);
  const [lastAddedByUser, setLastAddedByUser] = useState<Record<string, number>>({});

  // Estado pestaña Calendarios
  const [calendars, setCalendars] = useState<AdminCalendarListItem[]>([]);
  const [calSearch, setCalSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [loadingCals, setLoadingCals] = useState(false);
  const [calsError, setCalsError] = useState<string | null>(null);
  const [togglingCalId, setTogglingCalId] = useState<string | null>(null);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', 'noche');
  }, []);

  const fetchUsers = useCallback(async (query = '') => {
    setLoadingUsers(true);
    setUsersError(null);
    try {
      const items = await adminListUsers(query);
      setUsers(items);
    } catch (err) {
      setUsersError(
        err instanceof Error
          ? err.message
          : 'No se pudo cargar la lista de usuarios.'
      );
    } finally {
      setLoadingUsers(false);
    }
  }, []);

  const fetchCalendars = useCallback(async (query = '') => {
    setLoadingCals(true);
    setCalsError(null);
    try {
      const items = await adminListCalendars(query);
      setCalendars(items);
    } catch (err) {
      setCalsError(
        err instanceof Error
          ? err.message
          : 'No se pudo cargar la lista de calendarios.'
      );
    } finally {
      setLoadingCals(false);
    }
  }, []);

  useEffect(() => {
    if (user && profile?.is_admin) {
      void fetchUsers('');
      void fetchCalendars('');
    }
  }, [fetchCalendars, fetchUsers, profile?.is_admin, user]);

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
        return;
      }
      await refreshProfile();
    } finally {
      setSigningIn(false);
    }
  };

  const handleAdjustCredits = async (target: AdminUserListItem, delta: number) => {
    setAdjustingUserId(target.id);
    try {
      const updated = await adminAdjustCredits(target.id, delta);
      setUsers((prev) =>
        prev.map((u) =>
          u.id === target.id ? { ...u, credits: updated.credits } : u
        )
      );
      if (delta > 0) {
        setLastAddedByUser((prev) => ({ ...prev, [target.id]: delta }));
      }
      showToast(
        `${delta > 0 ? `+${delta}` : delta} crédito(s) a ${target.email} · Saldo: ${updated.credits}`
      );
    } catch (err) {
      showToast(
        err instanceof Error ? `⚠️ ${err.message}` : '⚠️ Error ajustando créditos'
      );
    } finally {
      setAdjustingUserId(null);
    }
  };

  const handleToggleCalStatus = async (item: AdminCalendarListItem) => {
    const nextStatus: DbCalendarStatus =
      item.status === 'published' ? 'draft' : 'published';
    setTogglingCalId(item.id);
    try {
      await adminSetStatus(item.id, nextStatus);
      setCalendars((prev) =>
        prev.map((c) => (c.id === item.id ? { ...c, status: nextStatus } : c))
      );
      showToast(
        nextStatus === 'published'
          ? `✅ ${item.order_code} activado`
          : `⏸️ ${item.order_code} pausado`
      );
    } catch (err) {
      showToast(
        err instanceof Error ? `⚠️ ${err.message}` : '⚠️ Error al cambiar estado'
      );
    } finally {
      setTogglingCalId(null);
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

  const buildCreditsWhatsappMsg = (u: AdminUserListItem): string => {
    const amount = lastAddedByUser[u.id] ?? Math.max(1, u.credits);
    const dashboardUrl = `${window.location.origin}/mis-calendarios`;
    return (
      `🎄 ¡Listo! Ya acreditamos ${amount} crédito${amount === 1 ? '' : 's'} en tu cuenta de ${BRAND_NAME} (${u.email}). ✨\n\n` +
      `Ahora tienes ${u.credits} crédito${u.credits === 1 ? '' : 's'} disponible${u.credits === 1 ? '' : 's'}. ` +
      `Ingresa a tu panel y publica tu calendario de 24 días en 1 clic:\n${dashboardUrl}\n\n` +
      `¡Gracias por confiar en ${BRAND_NAME}! 💛`
    );
  };

  const buildDeliveryMsg = (item: AdminCalendarListItem): string => {
    const publicUrl = `${window.location.origin}/para/${item.slug}`;
    const editUrl = `${window.location.origin}/editar/${item.edit_token}`;
    return (
      `🎄 ¡Tu calendario de ${BRAND_NAME} (${item.order_code}) ya está ACTIVO! ✨\n\n` +
      `🎁 Enlace para enviar a ${item.recipient_name}:\n${publicUrl}\n\n` +
      `🎨 Tu editor (Tarjeta QR + puertas futuras):\n${editUrl}`
    );
  };

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    if (!q) return users;
    return users.filter(
      (u) =>
        u.email.toLowerCase().includes(q) ||
        u.full_name.toLowerCase().includes(q)
    );
  }, [userSearch, users]);

  const filteredCalendars = useMemo(() => {
    const q = calSearch.trim().toLowerCase();
    return calendars.filter((item) => {
      if (statusFilter !== 'all' && item.status !== statusFilter) return false;
      if (!q) return true;
      return (
        item.order_code.toLowerCase().includes(q) ||
        item.recipient_name.toLowerCase().includes(q) ||
        item.sender_name.toLowerCase().includes(q) ||
        item.slug.toLowerCase().includes(q) ||
        (item.user_email ?? '').toLowerCase().includes(q)
      );
    });
  }, [calSearch, calendars, statusFilter]);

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
            <h1
              className="mb-2 text-[1.45rem] font-medium"
              style={{ fontFamily: 'var(--font-serif)' }}
            >
              Supabase no configurado
            </h1>
            <Link to="/" className="primary-cta inline-flex no-underline">
              Ir a {BRAND_NAME}
            </Link>
          </div>
        </div>
      </>
    );
  }

  if (authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p style={{ color: 'var(--text-secondary)' }}>Verificando permisos...</p>
      </div>
    );
  }

  // No autenticado -> Login admin
  if (!user) {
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
                Admin · {BRAND_NAME}
              </h1>
              <p className="mt-1 text-[0.84rem]" style={{ color: 'var(--text-secondary)' }}>
                Acceso exclusivo para administradores autorizados.
              </p>
            </div>

            <form onSubmit={handleLogin} className="flex flex-col gap-4">
              <div>
                <label
                  className="mb-1 block text-[0.82rem] font-semibold"
                  style={{ color: 'var(--text-secondary)' }}
                >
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
                <label
                  className="mb-1 block text-[0.82rem] font-semibold"
                  style={{ color: 'var(--text-secondary)' }}
                >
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
                ← Volver a {BRAND_NAME}
              </Link>
            </div>
          </div>
        </div>
      </>
    );
  }

  // Autenticado pero NO es administrador -> Acceso restringido
  if (!profile?.is_admin) {
    return (
      <>
        <SnowCanvas />
        <ChristmasGarland />
        <div className="relative z-10 flex min-h-screen items-center justify-center px-4 text-center">
          <div
            className="w-full max-w-[440px] rounded-[28px] p-8 shadow-2xl backdrop-blur-md"
            style={{
              background: 'var(--surface-glass)',
              border: '1px solid var(--border-strong)',
            }}
          >
            <div className="mb-3 text-[2.4rem]">🚫</div>
            <h1
              className="mb-2 text-[1.6rem] font-medium"
              style={{ fontFamily: 'var(--font-serif)' }}
            >
              Acceso restringido
            </h1>
            <p className="mb-6 text-[0.88rem]" style={{ color: 'var(--text-secondary)' }}>
              La cuenta <strong>{user.email}</strong> no tiene permisos de administrador en{' '}
              {BRAND_NAME}.
            </p>
            <div className="flex flex-col gap-2.5">
              <Link
                to="/mis-calendarios"
                className="primary-cta w-full justify-center !py-3 no-underline"
              >
                Volver a Mis calendarios →
              </Link>
              <button
                type="button"
                onClick={() => void signOut()}
                className="soft-btn w-full justify-center !py-2.5"
              >
                Cerrar sesión
              </button>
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

      <div className="relative z-10 mx-auto max-w-[1100px] px-4 pt-9 pb-16">
        <header
          className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4 backdrop-blur-md"
          style={{
            background: 'var(--surface-glass)',
            border: '1px solid var(--border-strong)',
          }}
        >
          <div>
            <div
              className="text-[0.72rem] font-bold uppercase tracking-wider"
              style={{ color: 'var(--accent-strong)' }}
            >
              {BRAND_NAME} · Panel Administrador
            </div>
            <h1
              className="text-[1.45rem] font-medium"
              style={{ fontFamily: 'var(--font-serif)' }}
            >
              Créditos, clientes y soporte
            </h1>
            <div className="text-[0.76rem]" style={{ color: 'var(--text-muted)' }}>
              Admin: {profile.email}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              to="/mis-calendarios"
              className="soft-btn !px-3.5 !py-2 !text-[0.8rem] no-underline"
            >
              Mis calendarios
            </Link>
            <button
              type="button"
              onClick={() => {
                void fetchUsers(userSearch);
                void fetchCalendars(calSearch);
              }}
              className="soft-btn !px-3.5 !py-2 !text-[0.8rem]"
            >
              🔄 Actualizar
            </button>
            <button
              type="button"
              onClick={() => void signOut()}
              className="soft-btn !px-3.5 !py-2 !text-[0.8rem]"
            >
              Cerrar sesión
            </button>
          </div>
        </header>

        {/* Pestañas principales */}
        <div
          className="mb-5 grid grid-cols-2 gap-2 rounded-2xl p-1.5"
          style={{
            background: 'var(--surface-glass)',
            border: '1px solid var(--border-subtle)',
          }}
        >
          <button
            type="button"
            onClick={() => setActiveTab('users')}
            className="rounded-xl py-2.5 text-[0.88rem] font-bold transition-all"
            style={
              activeTab === 'users'
                ? { background: 'var(--accent)', color: 'var(--accent-contrast)' }
                : { color: 'var(--text-secondary)' }
            }
          >
            👥 Usuarios y Créditos ({users.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('calendars')}
            className="rounded-xl py-2.5 text-[0.88rem] font-bold transition-all"
            style={
              activeTab === 'calendars'
                ? { background: 'var(--accent)', color: 'var(--accent-contrast)' }
                : { color: 'var(--text-secondary)' }
            }
          >
            🎄 Calendarios ({calendars.length})
          </button>
        </div>

        {/* PESTAÑA USUARIOS Y CRÉDITOS */}
        {activeTab === 'users' && (
          <section>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void fetchUsers(userSearch);
              }}
              className="mb-5 flex gap-2 rounded-2xl p-3.5"
              style={{
                background: 'var(--surface-glass)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              <input
                type="search"
                placeholder="Buscar cliente por correo o nombre..."
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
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

            {usersError && (
              <div className="mb-4 rounded-2xl border border-rose-400/50 bg-rose-950/50 px-4 py-3 text-[0.86rem] text-rose-200">
                ⚠️ {usersError}
              </div>
            )}

            {loadingUsers ? (
              <div className="py-12 text-center" style={{ color: 'var(--text-secondary)' }}>
                Cargando clientes...
              </div>
            ) : filteredUsers.length === 0 ? (
              <div
                className="rounded-2xl py-12 text-center"
                style={{
                  background: 'var(--surface-glass)',
                  border: '1px solid var(--border-subtle)',
                  color: 'var(--text-secondary)',
                }}
              >
                No se encontraron usuarios con ese criterio.
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                {filteredUsers.map((u) => {
                  const busy = adjustingUserId === u.id;
                  return (
                    <article
                      key={u.id}
                      className="rounded-2xl p-4 sm:p-5 backdrop-blur-md"
                      style={{
                        background: 'var(--surface-glass)',
                        border: '1px solid var(--border-subtle)',
                      }}
                    >
                      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-[1rem] font-bold">
                              {u.full_name || 'Sin nombre'}
                            </span>
                            {u.is_admin && (
                              <span className="rounded-full bg-purple-500/20 px-2 py-0.5 text-[0.66rem] font-extrabold uppercase text-purple-200">
                                Admin
                              </span>
                            )}
                            <span
                              className="rounded-full px-2.5 py-0.5 text-[0.74rem] font-extrabold"
                              style={{
                                background: 'rgba(232,194,122,0.18)',
                                color: 'var(--accent-strong)',
                              }}
                            >
                              💳 {u.credits} crédito{u.credits === 1 ? '' : 's'}
                            </span>
                          </div>
                          <div className="mt-0.5 font-mono text-[0.84rem]" style={{ color: 'var(--text-secondary)' }}>
                            {u.email}
                          </div>
                          <div className="mt-1 text-[0.76rem]" style={{ color: 'var(--text-muted)' }}>
                            Calendarios: <strong>{u.calendars_count}/5</strong> · Publicados:{' '}
                            <strong>{u.published_count}</strong>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          {([1, 2, 3] as const).map((delta) => (
                            <button
                              key={delta}
                              type="button"
                              disabled={busy}
                              onClick={() => void handleAdjustCredits(u, delta)}
                              className="primary-cta !px-3.5 !py-2 !text-[0.8rem] disabled:opacity-50"
                            >
                              +{delta}
                            </button>
                          ))}
                          <button
                            type="button"
                            disabled={busy || u.credits <= 0}
                            onClick={() => void handleAdjustCredits(u, -1)}
                            className="soft-btn !px-3.5 !py-2 !text-[0.8rem] disabled:opacity-40"
                          >
                            -1
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              void copyToClipboard(
                                buildCreditsWhatsappMsg(u),
                                `💬 Mensaje de acreditación copiado para ${u.email}`
                              )
                            }
                            className="soft-btn is-accent !px-3.5 !py-2 !text-[0.78rem]"
                          >
                            💬 Copiar WhatsApp
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* PESTAÑA CALENDARIOS (SOPORTE) */}
        {activeTab === 'calendars' && (
          <section>
            <div
              className="mb-5 flex flex-col gap-3 rounded-2xl p-4 sm:flex-row sm:items-center sm:justify-between"
              style={{
                background: 'var(--surface-glass)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void fetchCalendars(calSearch);
                }}
                className="flex flex-1 gap-2"
              >
                <input
                  type="search"
                  placeholder="Buscar por código, correo del dueño, destinatario o slug..."
                  value={calSearch}
                  onChange={(e) => setCalSearch(e.target.value)}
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
                    { id: 'all', label: 'Todos' },
                    { id: 'draft', label: 'Borradores' },
                    { id: 'published', label: 'Publicados' },
                  ] as const
                ).map((f) => {
                  const active = statusFilter === f.id;
                  return (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setStatusFilter(f.id)}
                      className="rounded-full px-3.5 py-1.5 text-[0.78rem] font-bold"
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

            {calsError && (
              <div className="mb-4 rounded-2xl border border-rose-400/50 bg-rose-950/50 px-4 py-3 text-[0.86rem] text-rose-200">
                ⚠️ {calsError}
              </div>
            )}

            {loadingCals ? (
              <div className="py-12 text-center" style={{ color: 'var(--text-secondary)' }}>
                Cargando calendarios...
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
                No hay calendarios con ese filtro.
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                {filteredCalendars.map((item) => {
                  const isPublished = item.status === 'published';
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
                              className="font-mono text-[0.92rem] font-extrabold"
                              style={{ color: 'var(--accent-strong)' }}
                            >
                              {item.order_code}
                            </span>
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-[0.68rem] font-extrabold uppercase ${
                                isPublished
                                  ? 'border border-emerald-400/40 bg-emerald-500/20 text-emerald-300'
                                  : 'border border-amber-400/40 bg-amber-500/20 text-amber-200'
                              }`}
                            >
                              {isPublished ? 'Publicado' : 'Borrador'}
                            </span>
                            {item.user_email && (
                              <span
                                className="font-mono text-[0.74rem]"
                                style={{ color: 'var(--text-secondary)' }}
                              >
                                {item.user_email}
                              </span>
                            )}
                          </div>

                          <div className="text-[1rem] font-bold">
                            Para {item.recipient_name}{' '}
                            <span
                              className="font-normal"
                              style={{ color: 'var(--text-secondary)' }}
                            >
                              (de {item.sender_name})
                            </span>
                          </div>

                          <div
                            className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-[0.76rem]"
                            style={{ color: 'var(--text-secondary)' }}
                          >
                            <span>
                              🚪 Puertas:{' '}
                              <strong style={{ color: 'var(--accent-strong)' }}>
                                {item.filled_days_count}/24
                              </strong>
                            </span>
                            <span className="truncate font-mono opacity-80">
                              {BRAND_DOMAIN}/para/{item.slug}
                            </span>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            disabled={togglingCalId === item.id}
                            onClick={() => void handleToggleCalStatus(item)}
                            className={`${
                              isPublished ? 'soft-btn' : 'primary-cta'
                            } !px-4 !py-2 !text-[0.8rem] disabled:opacity-60`}
                          >
                            {togglingCalId === item.id
                              ? 'Actualizando...'
                              : isPublished
                                ? '⏸️ Pausar'
                                : '✅ Activar'}
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              void copyToClipboard(publicUrl, '🔗 Link público copiado')
                            }
                            className="soft-btn !px-3 !py-2 !text-[0.78rem]"
                          >
                            🔗 Público
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              void copyToClipboard(editUrl, '✏️ Link editor copiado')
                            }
                            className="soft-btn !px-3 !py-2 !text-[0.78rem]"
                          >
                            ✏️ Editor
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              void copyToClipboard(
                                buildDeliveryMsg(item),
                                '💬 Mensaje de entrega copiado'
                              )
                            }
                            className="soft-btn is-accent !px-3.5 !py-2 !text-[0.78rem]"
                          >
                            💬 Entrega
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        )}
      </div>

      <Toast message={toastMsg} visible={toastVisible} />
    </>
  );
}
