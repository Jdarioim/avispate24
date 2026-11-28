import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ChristmasGarland } from '../components/atmosphere/ChristmasGarland';
import { SnowCanvas } from '../components/atmosphere/SnowCanvas';
import { useAuth } from '../contexts/AuthContext';
import { THEME_OPTIONS } from '../data/demoCalendar';
import {
  buildTemplateDays,
  CALENDAR_TEMPLATES,
  type TemplateId,
} from '../data/templates';
import { isSupabaseConfigured } from '../lib/supabase';
import {
  createDraftCalendar,
  dbThemeToUiTheme,
  saveCalendarDay,
  uiThemeToDbTheme,
  updateCalendarMeta,
} from '../services/calendarService';
import type {
  DbCalendarTheme,
  DbDoor24Style,
  DbPlanType,
} from '../types/calendar';
import { BRAND_NAME } from '../utils/envConfig';

type CreationMode = 'template' | 'custom';

const DOOR24_STYLES: readonly {
  id: DbDoor24Style;
  label: string;
  emoji: string;
  desc: string;
}[] = [
  { id: 'lazo', label: 'Lazo Festivo', emoji: '🎀', desc: 'Cinta dorada elegante' },
  { id: 'dorada', label: 'Puerta Dorada', emoji: '✨', desc: 'Brillo metálico de gala' },
  { id: 'doble', label: 'Doble Hoja', emoji: '🚪', desc: 'Apertura especial central' },
];

export function CreateCalendarPage() {
  const navigate = useNavigate();
  const { user, profile, loading: authLoading, refreshProfile } = useAuth();

  const [mode, setMode] = useState<CreationMode>('template');
  const [selectedTemplate, setSelectedTemplate] = useState<TemplateId>('pareja');
  const [recipientName, setRecipientName] = useState('');
  const [senderName, setSenderName] = useState('');
  const [startDate, setStartDate] = useState<string>('2026-12-01');
  const [theme, setTheme] = useState<DbCalendarTheme>('gala');
  const [door24Style, setDoor24Style] = useState<DbDoor24Style>('lazo');

  const [submitting, setSubmitting] = useState(false);
  const [progressText, setProgressText] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', dbThemeToUiTheme(theme));
  }, [theme]);

  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/registro?next=/crear', { replace: true });
    }
  }, [authLoading, navigate, user]);

  useEffect(() => {
    if (profile?.full_name && !senderName) {
      setSenderName(profile.full_name);
    }
  }, [profile?.full_name, senderName]);

  const handleSelectTemplate = (tplId: TemplateId) => {
    setSelectedTemplate(tplId);
    const tpl = CALENDAR_TEMPLATES.find((t) => t.id === tplId);
    if (tpl) {
      setTheme(tpl.recommendedTheme);
    }
  };

  const atLimit = (profile?.calendars_count ?? 0) >= 5;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!isSupabaseConfigured) {
      setErrorMsg(
        'Supabase no está configurado en este entorno. Agrega VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY en .env.'
      );
      return;
    }

    if (atLimit) {
      setErrorMsg(
        'Límite alcanzado: puedes tener máximo 5 calendarios en tu cuenta. Elimina un borrador desde Mis calendarios para liberar cupo.'
      );
      return;
    }

    const cleanRecipient = recipientName.trim();
    const cleanSender = senderName.trim();

    if (!cleanRecipient || !cleanSender) {
      setErrorMsg('Completa el nombre del destinatario y tu nombre para continuar.');
      return;
    }

    setSubmitting(true);
    setProgressText('Creando tu calendario de 24 días...');

    try {
      const planType: DbPlanType = mode === 'custom' ? 'custom_24' : 'standard_24';

      const created = await createDraftCalendar({
        recipientName: cleanRecipient,
        senderName: cleanSender,
        theme,
        planType,
      });

      setProgressText('Configurando tema, fecha y puerta 24...');
      await updateCalendarMeta({
        editToken: created.edit_token,
        recipientName: cleanRecipient,
        senderName: cleanSender,
        theme,
        door24Style,
        startDate,
        pinCode: null,
      });

      if (mode === 'template') {
        const templateDays = buildTemplateDays(
          selectedTemplate,
          cleanRecipient,
          cleanSender
        );

        const batchSize = 4;
        for (let i = 0; i < templateDays.length; i += batchSize) {
          const slice = templateDays.slice(i, i + batchSize);
          setProgressText(
            `Cargando plantilla editable (${Math.min(
              i + slice.length,
              templateDays.length
            )} de 24 puertas)...`
          );
          await Promise.all(
            slice.map((daySpec) =>
              saveCalendarDay({
                editToken: created.edit_token,
                dayNumber: daySpec.dayNumber,
                experienceType: daySpec.experienceType,
                payload: daySpec.payload,
              })
            )
          );
        }
      }

      await refreshProfile();
      navigate(`/editar/${created.edit_token}`);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'No pudimos crear el borrador. Intenta nuevamente.'
      );
      setSubmitting(false);
      setProgressText(null);
    }
  };

  if (authLoading || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p style={{ color: 'var(--text-secondary)' }}>Preparando tu cuenta...</p>
      </div>
    );
  }

  return (
    <>
      <SnowCanvas />
      <ChristmasGarland />

      <div className="relative z-10 mx-auto max-w-[820px] px-4 pt-9 pb-16">
        <div className="mb-6 flex items-center justify-between gap-3">
          <Link
            to="/mis-calendarios"
            className="soft-btn !px-3.5 !py-2 !text-[0.82rem] no-underline"
          >
            ← Mis calendarios
          </Link>
          <span
            className="rounded-full px-3 py-1 text-[0.72rem] font-bold uppercase tracking-wider"
            style={{
              background: 'rgba(232,194,122,0.14)',
              border: '1px solid var(--border-subtle)',
              color: 'var(--accent-strong)',
            }}
          >
            {BRAND_NAME} · 24 Días · {profile?.calendars_count ?? 0}/5 cupos
          </span>
        </div>

        {atLimit && (
          <div className="mb-6 rounded-2xl border border-amber-400/50 bg-amber-950/50 p-4 text-[0.88rem] text-amber-100">
            ⚠️ <strong>Límite alcanzado (5/5 calendarios):</strong> puedes eliminar un
            borrador en{' '}
            <Link to="/mis-calendarios" className="font-bold underline">
              Mis calendarios
            </Link>{' '}
            para crear uno nuevo.
          </div>
        )}

        <div
          className="rounded-[28px] p-5 shadow-[0_24px_70px_rgba(0,0,0,0.45)] backdrop-blur-md sm:p-8"
          style={{
            background: 'var(--surface-glass)',
            border: '1px solid var(--border-subtle)',
          }}
        >
          <div className="mb-6 text-center">
            <h1
              className="mb-2 text-[clamp(1.65rem,4vw,2.35rem)] font-medium leading-tight"
              style={{ fontFamily: 'var(--font-serif)' }}
            >
              Crea tu calendario de{' '}
              <em className="italic" style={{ color: 'var(--accent-strong)' }}>
                24 días
              </em>
            </h1>
            <p className="text-[0.9rem]" style={{ color: 'var(--text-secondary)' }}>
              Empieza gratis. Edita fotos, vales y canciones y usa 1 crédito solo cuando
              estés listo para publicar.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-6">
            {/* Paso 1: Plantilla vs Desde cero */}
            <div>
              <label
                className="mb-2.5 block text-[0.82rem] font-bold uppercase tracking-wider"
                style={{ color: 'var(--accent-strong)' }}
              >
                1. ¿Cómo prefieres empezar?
              </label>
              <div className="grid gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => setMode('template')}
                  className="rounded-2xl p-4 text-left transition-all"
                  style={{
                    background:
                      mode === 'template'
                        ? 'rgba(232,194,122,0.16)'
                        : 'rgba(0,0,0,0.22)',
                    border:
                      mode === 'template'
                        ? '2px solid var(--accent)'
                        : '1px solid var(--border-subtle)',
                  }}
                >
                  <div className="mb-1 flex items-center justify-between">
                    <span className="text-[1rem] font-bold">⚡ Plantilla lista editable</span>
                    <span
                      className="rounded-full px-2 py-0.5 text-[0.65rem] font-extrabold uppercase"
                      style={{
                        background: 'var(--accent)',
                        color: 'var(--accent-contrast)',
                      }}
                    >
                      Recomendado
                    </span>
                  </div>
                  <p className="text-[0.8rem]" style={{ color: 'var(--text-secondary)' }}>
                    Las 24 puertas ya vienen redactadas con cariño y puedes editar textos y
                    subir tus propias fotos.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setMode('custom')}
                  className="rounded-2xl p-4 text-left transition-all"
                  style={{
                    background:
                      mode === 'custom'
                        ? 'rgba(232,194,122,0.16)'
                        : 'rgba(0,0,0,0.22)',
                    border:
                      mode === 'custom'
                        ? '2px solid var(--accent)'
                        : '1px solid var(--border-subtle)',
                  }}
                >
                  <div className="mb-1 text-[1rem] font-bold">🎨 Personalizado desde cero</div>
                  <p className="text-[0.8rem]" style={{ color: 'var(--text-secondary)' }}>
                    24 puertas en blanco listas para que armes cada sorpresa con ayuda del
                    botón de ideas rápidas.
                  </p>
                </button>
              </div>

              {mode === 'template' && (
                <div className="mt-3.5 grid gap-3 sm:grid-cols-3">
                  {CALENDAR_TEMPLATES.map((tpl) => {
                    const active = selectedTemplate === tpl.id;
                    return (
                      <button
                        key={tpl.id}
                        type="button"
                        onClick={() => handleSelectTemplate(tpl.id)}
                        className="flex flex-col rounded-2xl p-3.5 text-left transition-all"
                        style={{
                          background: active
                            ? 'rgba(232,194,122,0.16)'
                            : 'rgba(0,0,0,0.2)',
                          border: active
                            ? '2px solid var(--accent)'
                            : '1px solid var(--border-subtle)',
                        }}
                      >
                        <div className="mb-1.5 flex items-center justify-between">
                          <span className="text-[1.45rem]">{tpl.emoji}</span>
                          <span
                            className="rounded-full px-2 py-0.5 text-[0.64rem] font-bold"
                            style={{
                              background: 'rgba(255,255,255,0.1)',
                              color: 'var(--accent-strong)',
                            }}
                          >
                            {tpl.badge}
                          </span>
                        </div>
                        <div className="mb-1 text-[0.9rem] font-bold">{tpl.name}</div>
                        <p
                          className="text-[0.76rem] leading-snug"
                          style={{ color: 'var(--text-secondary)' }}
                        >
                          {tpl.description}
                        </p>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Paso 2: Nombres */}
            <div>
              <label
                className="mb-2.5 block text-[0.82rem] font-bold uppercase tracking-wider"
                style={{ color: 'var(--accent-strong)' }}
              >
                2. ¿Para quién es esta experiencia?
              </label>
              <div className="grid gap-3.5 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="recipient-input"
                    className="mb-1.5 block text-[0.82rem] font-semibold"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    Nombre del destinatario *
                  </label>
                  <input
                    id="recipient-input"
                    type="text"
                    required
                    maxLength={50}
                    placeholder="Ej. Camila, Mamá, Mateito..."
                    value={recipientName}
                    onChange={(e) => setRecipientName(e.target.value)}
                    className="w-full rounded-xl px-4 py-3 text-[0.94rem] outline-none"
                    style={{
                      background: 'rgba(0,0,0,0.32)',
                      border: '1px solid var(--border-subtle)',
                      color: 'var(--text-primary)',
                    }}
                  />
                </div>
                <div>
                  <label
                    htmlFor="sender-input"
                    className="mb-1.5 block text-[0.82rem] font-semibold"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    Tu nombre (de parte de) *
                  </label>
                  <input
                    id="sender-input"
                    type="text"
                    required
                    maxLength={50}
                    placeholder="Ej. Darío, Tu familia..."
                    value={senderName}
                    onChange={(e) => setSenderName(e.target.value)}
                    className="w-full rounded-xl px-4 py-3 text-[0.94rem] outline-none"
                    style={{
                      background: 'rgba(0,0,0,0.32)',
                      border: '1px solid var(--border-subtle)',
                      color: 'var(--text-primary)',
                    }}
                  />
                </div>
              </div>
            </div>

            {/* Paso 3: Fecha de inicio */}
            <div>
              <label
                htmlFor="start-date-input"
                className="mb-2 block text-[0.82rem] font-bold uppercase tracking-wider"
                style={{ color: 'var(--accent-strong)' }}
              >
                3. Fecha de inicio (Día 1 de 24 · Hora Ecuador UTC-5)
              </label>
              <input
                id="start-date-input"
                type="date"
                required
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full max-w-[280px] rounded-xl px-4 py-2.5 text-[0.94rem] outline-none"
                style={{
                  background: 'rgba(0,0,0,0.32)',
                  border: '1px solid var(--border-subtle)',
                  color: 'var(--text-primary)',
                }}
              />
            </div>

            {/* Paso 4: Tema visual y Estilo de puerta 24 */}
            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label
                  className="mb-2.5 block text-[0.82rem] font-bold uppercase tracking-wider"
                  style={{ color: 'var(--accent-strong)' }}
                >
                  4. Tema visual
                </label>
                <div className="flex flex-col gap-2">
                  {THEME_OPTIONS.map((opt) => {
                    const dbTheme = uiThemeToDbTheme(opt.id);
                    const active = theme === dbTheme;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setTheme(dbTheme)}
                        className="flex items-center justify-between rounded-xl px-3.5 py-2.5 text-left transition-all"
                        style={{
                          background: active
                            ? 'rgba(232,194,122,0.16)'
                            : 'rgba(0,0,0,0.22)',
                          border: active
                            ? '2px solid var(--accent)'
                            : '1px solid var(--border-subtle)',
                        }}
                      >
                        <span className="flex items-center gap-2.5 text-[0.88rem] font-semibold">
                          <span
                            className="h-4 w-4 rounded-full border border-white/50"
                            style={{ background: opt.swatchColor }}
                          />
                          {opt.label}
                        </span>
                        {active && (
                          <span
                            className="text-[0.76rem] font-bold"
                            style={{ color: 'var(--accent-strong)' }}
                          >
                            Activo
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label
                  className="mb-2.5 block text-[0.82rem] font-bold uppercase tracking-wider"
                  style={{ color: 'var(--accent-strong)' }}
                >
                  5. Estilo de puerta final (Día 24)
                </label>
                <div className="flex flex-col gap-2">
                  {DOOR24_STYLES.map((st) => {
                    const active = door24Style === st.id;
                    return (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => setDoor24Style(st.id)}
                        className="flex items-center justify-between rounded-xl px-3.5 py-2.5 text-left transition-all"
                        style={{
                          background: active
                            ? 'rgba(232,194,122,0.16)'
                            : 'rgba(0,0,0,0.22)',
                          border: active
                            ? '2px solid var(--accent)'
                            : '1px solid var(--border-subtle)',
                        }}
                      >
                        <span className="flex items-center gap-2.5">
                          <span className="text-[1.1rem]">{st.emoji}</span>
                          <span>
                            <span className="block text-[0.88rem] font-semibold">
                              {st.label}
                            </span>
                            <span
                              className="block text-[0.72rem]"
                              style={{ color: 'var(--text-muted)' }}
                            >
                              {st.desc}
                            </span>
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {errorMsg && (
              <div className="rounded-xl border border-rose-400/50 bg-rose-950/50 px-4 py-3 text-[0.86rem] text-rose-200">
                ⚠️ {errorMsg}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting || atLimit}
              className="primary-cta w-full justify-center !py-4 !text-[1rem] disabled:opacity-60"
            >
              {submitting
                ? progressText ?? 'Creando borrador...'
                : 'Crear borrador de 24 días gratis →'}
            </button>
          </form>
        </div>
      </div>
    </>
  );
}
