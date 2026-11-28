import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ChristmasGarland } from '../components/atmosphere/ChristmasGarland';
import { SnowCanvas } from '../components/atmosphere/SnowCanvas';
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
  CalendarDuration,
  DbCalendarTheme,
  DbDoor24Style,
  DbPlanType,
} from '../types/calendar';
import {
  loadSavedDrafts,
  removeSavedDraft,
  upsertSavedDraft,
  type LocalDraftSummary,
} from '../utils/draftsStorage';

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

function defaultStartDateFor(duration: CalendarDuration): string {
  return duration === 12 ? '2026-12-13' : '2026-12-01';
}

export function CreateCalendarPage() {
  const navigate = useNavigate();

  const [savedDrafts, setSavedDrafts] = useState<LocalDraftSummary[]>(() =>
    loadSavedDrafts()
  );

  const [mode, setMode] = useState<CreationMode>('template');
  const [selectedTemplate, setSelectedTemplate] = useState<TemplateId>('pareja');
  const [recipientName, setRecipientName] = useState('');
  const [senderName, setSenderName] = useState('');
  const [duration, setDuration] = useState<CalendarDuration>(24);
  const [startDate, setStartDate] = useState<string>('2026-12-01');
  const [dateTouched, setDateTouched] = useState(false);
  const [theme, setTheme] = useState<DbCalendarTheme>('gala');
  const [door24Style, setDoor24Style] = useState<DbDoor24Style>('lazo');

  const [submitting, setSubmitting] = useState(false);
  const [progressText, setProgressText] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', dbThemeToUiTheme(theme));
  }, [theme]);

  const handleSelectDuration = (nextDuration: CalendarDuration) => {
    setDuration(nextDuration);
    if (!dateTouched) {
      setStartDate(defaultStartDateFor(nextDuration));
    }
  };

  const handleSelectTemplate = (tplId: TemplateId) => {
    setSelectedTemplate(tplId);
    const tpl = CALENDAR_TEMPLATES.find((t) => t.id === tplId);
    if (tpl) {
      setTheme(tpl.recommendedTheme);
    }
  };

  const handleRemoveLocalDraft = (editToken: string) => {
    setSavedDrafts(removeSavedDraft(editToken));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!isSupabaseConfigured) {
      setErrorMsg(
        'Supabase no está configurado en este entorno. Agrega VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY en .env.'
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
    setProgressText('Creando tu borrador gratuito...');

    try {
      const planType: DbPlanType =
        mode === 'custom'
          ? duration === 12
            ? 'custom_12'
            : 'custom_24'
          : duration === 12
            ? 'standard_12'
            : 'standard_24';

      const created = await createDraftCalendar({
        recipientName: cleanRecipient,
        senderName: cleanSender,
        totalDays: duration,
        theme,
        planType,
      });

      // Guardar puerta final y fecha de inicio elegidas
      setProgressText('Configurando tema, fecha y puerta final...');
      await updateCalendarMeta({
        editToken: created.edit_token,
        recipientName: cleanRecipient,
        senderName: cleanSender,
        theme,
        door24Style,
        startDate,
        pinCode: null,
      });

      // Si eligió plantilla lista editable, precargar todos los días en Supabase
      if (mode === 'template') {
        const templateDays = buildTemplateDays(
          selectedTemplate,
          duration,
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
            )} de ${templateDays.length} puertas)...`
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

      upsertSavedDraft({
        id: created.id,
        slug: created.slug,
        editToken: created.edit_token,
        orderCode: created.order_code,
        recipientName: cleanRecipient,
        senderName: cleanSender,
        totalDays: duration,
        theme,
        status: 'draft',
        updatedAt: new Date().toISOString(),
      });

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

  return (
    <>
      <SnowCanvas />
      <ChristmasGarland />

      <div className="relative z-10 mx-auto max-w-[820px] px-4 pt-9 pb-16">
        {/* Cabecera */}
        <div className="mb-6 flex items-center justify-between gap-3">
          <Link
            to="/"
            className="soft-btn !px-3.5 !py-2 !text-[0.82rem] no-underline"
          >
            ← Volver
          </Link>
          <span
            className="rounded-full px-3 py-1 text-[0.72rem] font-bold uppercase tracking-wider"
            style={{
              background: 'rgba(232,194,122,0.14)',
              border: '1px solid var(--border-subtle)',
              color: 'var(--accent-strong)',
            }}
          >
            Gratis · Sin registro
          </span>
        </div>

        {/* Continuar mis borradores (localStorage) */}
        {savedDrafts.length > 0 && (
          <section
            className="mb-7 rounded-2xl p-5 backdrop-blur-md"
            style={{
              background: 'var(--surface-glass)',
              border: '1px solid var(--border-strong)',
            }}
          >
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2
                className="text-[1.08rem] font-semibold"
                style={{ fontFamily: 'var(--font-serif)' }}
              >
                ✨ Continuar mis borradores en este navegador
              </h2>
              <span className="text-[0.75rem]" style={{ color: 'var(--text-muted)' }}>
                {savedDrafts.length} guardado{savedDrafts.length > 1 ? 's' : ''}
              </span>
            </div>

            <div className="grid gap-2.5 sm:grid-cols-2">
              {savedDrafts.map((draft) => (
                <div
                  key={draft.editToken}
                  className="flex items-center justify-between gap-3 rounded-xl px-3.5 py-3"
                  style={{
                    background: 'rgba(0,0,0,0.26)',
                    border: '1px solid var(--border-subtle)',
                  }}
                >
                  <div className="min-w-0">
                    <div className="truncate text-[0.9rem] font-bold">
                      Para {draft.recipientName}
                    </div>
                    <div
                      className="text-[0.74rem]"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      {draft.orderCode} · {draft.totalDays} días ·{' '}
                      {draft.status === 'published' ? 'Publicado' : 'Borrador'}
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <Link
                      to={`/editar/${draft.editToken}`}
                      className="primary-cta !px-3 !py-1.5 !text-[0.76rem] no-underline"
                    >
                      Abrir
                    </Link>
                    <button
                      type="button"
                      title="Quitar de esta lista"
                      onClick={() => handleRemoveLocalDraft(draft.editToken)}
                      className="grid h-7 w-7 place-items-center rounded-full bg-white/8 text-[0.75rem] opacity-70 hover:opacity-100"
                    >
                      ✕
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Tarjeta principal del asistente */}
        <div
          className="rounded-[28px] p-5 sm:p-8 shadow-[0_24px_70px_rgba(0,0,0,0.45)] backdrop-blur-md"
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
              Crea tu calendario{' '}
              <em className="italic" style={{ color: 'var(--accent-strong)' }}>
                en 1 minuto
              </em>
            </h1>
            <p className="text-[0.9rem]" style={{ color: 'var(--text-secondary)' }}>
              Empieza gratis. Podrás editar fotos, vales, canciones y probar la vista previa
              antes de pagar.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-6">
            {/* Paso 1: Plantilla vs Desde cero */}
            <div>
              <label className="mb-2.5 block text-[0.82rem] font-bold uppercase tracking-wider" style={{ color: 'var(--accent-strong)' }}>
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
                    Todas las puertas ya vienen escritas con ideas lindas y puedes cambiar
                    textos y fotos a tu gusto.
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
                    Puertas en blanco listas para que tú armes cada sorpresa paso a paso con
                    ayuda de nuestro botón de ideas.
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
              <label className="mb-2.5 block text-[0.82rem] font-bold uppercase tracking-wider" style={{ color: 'var(--accent-strong)' }}>
                2. ¿Para quién es este regalo?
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

            {/* Paso 3: Duración y Fecha de inicio */}
            <div>
              <label className="mb-2.5 block text-[0.82rem] font-bold uppercase tracking-wider" style={{ color: 'var(--accent-strong)' }}>
                3. Duración y fecha de inicio
              </label>
              <div className="grid gap-3.5 sm:grid-cols-2">
                <div className="grid grid-cols-2 gap-2.5">
                  {([24, 12] as CalendarDuration[]).map((d) => {
                    const active = duration === d;
                    return (
                      <button
                        key={d}
                        type="button"
                        onClick={() => handleSelectDuration(d)}
                        className="rounded-xl px-3.5 py-3 text-left transition-all"
                        style={{
                          background: active
                            ? 'rgba(232,194,122,0.16)'
                            : 'rgba(0,0,0,0.24)',
                          border: active
                            ? '2px solid var(--accent)'
                            : '1px solid var(--border-subtle)',
                        }}
                      >
                        <div className="text-[1rem] font-bold">{d} días</div>
                        <div
                          className="text-[0.74rem]"
                          style={{ color: 'var(--text-secondary)' }}
                        >
                          {d === 24 ? '1 al 24 de dic' : '13 al 24 de dic'}
                        </div>
                      </button>
                    );
                  })}
                </div>

                <div>
                  <label
                    htmlFor="start-date-input"
                    className="mb-1.5 block text-[0.82rem] font-semibold"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    Fecha de apertura (Día 1 · Hora Ecuador)
                  </label>
                  <input
                    id="start-date-input"
                    type="date"
                    required
                    value={startDate}
                    onChange={(e) => {
                      setDateTouched(true);
                      setStartDate(e.target.value);
                    }}
                    className="w-full rounded-xl px-4 py-2.5 text-[0.94rem] outline-none"
                    style={{
                      background: 'rgba(0,0,0,0.32)',
                      border: '1px solid var(--border-subtle)',
                      color: 'var(--text-primary)',
                    }}
                  />
                </div>
              </div>
            </div>

            {/* Paso 4: Tema visual y Estilo de puerta final */}
            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label className="mb-2.5 block text-[0.82rem] font-bold uppercase tracking-wider" style={{ color: 'var(--accent-strong)' }}>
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
                          <span className="text-[0.76rem] font-bold" style={{ color: 'var(--accent-strong)' }}>
                            Activo
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="mb-2.5 block text-[0.82rem] font-bold uppercase tracking-wider" style={{ color: 'var(--accent-strong)' }}>
                  5. Estilo de puerta final (Día {duration})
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
              disabled={submitting}
              className="primary-cta w-full justify-center !py-4 !text-[1rem] disabled:opacity-60"
            >
              {submitting
                ? progressText ?? 'Creando borrador...'
                : 'Crear borrador gratis e ir al editor →'}
            </button>
          </form>
        </div>
      </div>
    </>
  );
}
