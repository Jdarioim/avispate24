import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChristmasGarland } from '../components/atmosphere/ChristmasGarland';
import {
  ConfettiCanvas,
  type ConfettiHandle,
} from '../components/atmosphere/ConfettiCanvas';
import { SnowCanvas } from '../components/atmosphere/SnowCanvas';
import { AdventBoard } from '../components/board/AdventBoard';
import { PolaroidExperience } from '../components/experiences/PolaroidExperience';
import { ScratchCardExperience } from '../components/experiences/ScratchCardExperience';
import { StoriesFinaleExperience } from '../components/experiences/StoriesFinaleExperience';
import { VinylExperience } from '../components/experiences/VinylExperience';
import { WaxLetterExperience } from '../components/experiences/WaxLetterExperience';
import { Toast } from '../components/layout/Toast';
import { ExperienceModal } from '../components/modal/ExperienceModal';
import { DEMO_CALENDARS, THEME_OPTIONS } from '../data/demoCalendar';
import { LANDING_IDEAS_TABS, type LandingIdeaTab } from '../data/templates';
import { useCalendarProgress } from '../hooks/useCalendarProgress';
import { useToast } from '../hooks/useToast';
import type {
  CalendarDoor,
  CalendarDuration,
  CalendarThemeId,
} from '../types/calendar';
import { buildWhatsAppUrl, PACK_OPTIONS } from '../utils/envConfig';
import { soundEngine, triggerHaptic } from '../utils/soundEngine';

const EXPERIENCES_SHOWCASE = [
  {
    emoji: '📸',
    tag: 'Foto revelable 3D',
    title: 'Polaroid Interactiva',
    description:
      'Tu foto se revela poco a poco como en cuarto oscuro. Al tocarla gira en 3D y muestra tu dedicatoria manuscrita detrás.',
  },
  {
    emoji: '🎟️',
    tag: 'Cupón táctil',
    title: 'Raspa y Gana Dorado',
    description:
      'El destinatario raspa la lámina dorada con el dedo para descubrir su vale y puede reclamarlo en 1 clic por WhatsApp.',
  },
  {
    emoji: '💿',
    tag: 'Música dedicada',
    title: 'Vinilo Giratorio',
    description:
      'Un disco que gira al bajar la aguja, frases flotantes dedicadas y enlace directo a esa canción en Spotify o YouTube.',
  },
  {
    emoji: '💌',
    tag: 'Sobre sellado',
    title: 'Carta con Sello de Cera',
    description:
      'Un sobre navideño que se abre tocando el sello de cera rojo, desplegando tu carta íntima con animación real.',
  },
  {
    emoji: '✨',
    tag: 'Gran Final Día 24 / 12',
    title: 'Stories con Confeti',
    description:
      'Un resumen estilo Instagram Stories con hasta 6 fotos favoritas del año, razones por las que le quieres y lluvia de confeti.',
  },
];

const FAQ_ITEMS = [
  {
    q: '¿Quien recibe el calendario tiene que descargar alguna app?',
    a: 'No. Funciona 100% desde el navegador del celular o computadora con solo abrir el enlace o escanear la tarjeta QR. Además, si quiere, puede guardarlo en su pantalla de inicio como una app (PWA) en 2 segundos.',
  },
  {
    q: '¿Realmente no puede hacer trampa abriendo puertas antes de tiempo?',
    a: 'Exacto. El bloqueo horario se valida directamente en el servidor usando la hora oficial de Ecuador (UTC-5). Aunque cambie la hora de su celular, las puertas futuras siguen selladas hasta las 00:00 de cada día.',
  },
  {
    q: '¿Cómo funciona el pago en Ecuador? ¿Puedo empezar gratis?',
    a: 'Puedes crear tu borrador, cargar fotos, probar la vista previa y personalizar todo completamente gratis y sin tarjeta. Solo cuando estés listo para publicar y compartir, pagas por DeUna! o transferencia bancaria ecuatoriana enviando tu comprobante por WhatsApp.',
  },
  {
    q: '¿Puedo editar o completar puertas después de publicarlo?',
    a: '¡Sí! Guardas tu enlace privado de edición y puedes seguir editando o subiendo fotos en todas las puertas futuras cuya fecha aún no haya llegado. Las puertas que ya se abrieron quedan protegidas para no arruinar el recuerdo.',
  },
  {
    q: '¿Qué pasa si compro un Pack de 2 o 3 calendarios?',
    a: 'Creas cada borrador con sus propios nombres, fotos y tema (puedes combinar 12 y 24 días), nos envías los códigos de pedido por WhatsApp junto con un solo comprobante DeUna! o transferencia, y activamos todos al instante.',
  },
  {
    q: '¿Incluye tarjeta imprimible con código QR?',
    a: 'Sí. Apenas se active tu calendario, desde tu editor puedes descargar una tarjeta navideña elegante en PNG con el nombre del destinatario y su código QR listo para imprimir, pegar en un chocolate o enviar por WhatsApp.',
  },
];

export function LandingPage() {
  const [theme, setTheme] = useState<CalendarThemeId>('noche');
  const [duration, setDuration] = useState<CalendarDuration>(24);
  const [activeIdeaTab, setActiveIdeaTab] = useState<LandingIdeaTab['id']>('pareja');
  const [activeDoorDay, setActiveDoorDay] = useState<number | null>(null);
  const [openingDay, setOpeningDay] = useState<number | null>(null);
  const [shakingDay, setShakingDay] = useState<number | null>(null);

  const confettiRef = useRef<ConfettiHandle | null>(null);
  const openingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const shakingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const { message: toastMsg, visible: toastVisible, showToast } = useToast();

  const demoCalendar = DEMO_CALENDARS[duration];
  const { openedDays, reactions, markDoorOpened, saveReaction, resetProgress } =
    useCalendarProgress(demoCalendar.id);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  useEffect(() => {
    return () => {
      if (openingTimerRef.current) clearTimeout(openingTimerRef.current);
      if (shakingTimerRef.current) clearTimeout(shakingTimerRef.current);
      soundEngine.stopVinylMusic();
    };
  }, []);

  const burstConfetti = useCallback((count = 95) => {
    confettiRef.current?.burst(count);
  }, []);

  const handleCloseModal = useCallback(() => {
    soundEngine.stopVinylMusic();
    setActiveDoorDay(null);
  }, []);

  const handleDoorClick = useCallback(
    (door: CalendarDoor) => {
      if (!door.unlocked) {
        soundEngine.playLockedKnock();
        triggerHaptic(35);
        setShakingDay(null);
        window.requestAnimationFrame(() => setShakingDay(door.day));
        if (shakingTimerRef.current) clearTimeout(shakingTimerRef.current);
        shakingTimerRef.current = setTimeout(() => setShakingDay(null), 460);
        showToast(
          `🔒 Puerta bloqueada en la demo. Prueba las puertas 1, 2, 3, 4 y ${duration} (Gran Final).`
        );
        return;
      }

      if (openedDays.includes(door.day)) {
        soundEngine.playChime();
        setActiveDoorDay(door.day);
        return;
      }

      soundEngine.playChime();
      triggerHaptic([20, 30, 20]);
      setOpeningDay(door.day);
      if (openingTimerRef.current) clearTimeout(openingTimerRef.current);
      openingTimerRef.current = setTimeout(() => {
        markDoorOpened(door.day);
        setOpeningDay(null);
        setActiveDoorDay(door.day);
      }, 450);
    },
    [duration, markDoorOpened, openedDays, showToast]
  );

  const handleQuickOpen = useCallback(
    (day: number) => {
      const target = demoCalendar.doors.find((d) => d.day === day);
      if (!target) return;
      handleDoorClick(target);
    },
    [demoCalendar.doors, handleDoorClick]
  );

  const unlockedDemoDoors = useMemo(
    () => demoCalendar.doors.filter((d) => d.unlocked).sort((a, b) => a.day - b.day),
    [demoCalendar.doors]
  );

  const activeDoor = useMemo(
    () => demoCalendar.doors.find((d) => d.day === activeDoorDay) ?? null,
    [activeDoorDay, demoCalendar.doors]
  );

  const currentIdeasTab = useMemo(
    () =>
      LANDING_IDEAS_TABS.find((t) => t.id === activeIdeaTab) ?? LANDING_IDEAS_TABS[0],
    [activeIdeaTab]
  );

  const businessWhatsappUrl = useMemo(
    () =>
      buildWhatsAppUrl(
        '¡Hola! Tengo una cafetería / marca y quiero información sobre el calendario de adviento de cupones para negocios (desde $45).'
      ),
    []
  );

  return (
    <>
      <SnowCanvas />
      <ConfettiCanvas ref={confettiRef} />
      <ChristmasGarland />

      <div className="relative z-10 mx-auto max-w-[1100px] px-4 pt-9 pb-28 sm:pb-20">
        {/* Navegación superior */}
        <header
          className="mb-8 flex flex-wrap items-center justify-between gap-3 rounded-2xl px-4 py-3 backdrop-blur-md"
          style={{
            background: 'var(--surface-glass)',
            border: '1px solid var(--border-subtle)',
          }}
        >
          <Link to="/" className="flex items-center gap-2.5 no-underline">
            <span
              className="grid h-9 w-9 place-items-center rounded-xl text-[1.1rem] shadow-md"
              style={{
                background: 'var(--door-24)',
                color: 'var(--door-24-text)',
              }}
            >
              🎄
            </span>
            <div>
              <div
                className="text-[1.08rem] font-bold leading-tight"
                style={{ fontFamily: 'var(--font-serif)', color: 'var(--text-primary)' }}
              >
                24 Puertas Vivas
              </div>
              <div className="text-[0.68rem] uppercase tracking-[0.12em]" style={{ color: 'var(--accent)' }}>
                Ecuador · Edición 2026
              </div>
            </div>
          </Link>

          <nav className="hidden items-center gap-5 text-[0.84rem] font-semibold md:flex" style={{ color: 'var(--text-secondary)' }}>
            <a href="#demo" className="hover:text-white transition-colors">
              Demo viva
            </a>
            <a href="#experiencias" className="hover:text-white transition-colors">
              Experiencias
            </a>
            <a href="#ideas" className="hover:text-white transition-colors">
              Ideas
            </a>
            <a href="#precios" className="hover:text-white transition-colors">
              Precios
            </a>
            <a href="#faq" className="hover:text-white transition-colors">
              FAQ
            </a>
          </nav>

          <Link
            to="/crear"
            className="primary-cta !px-4 !py-2 !text-[0.82rem] no-underline"
          >
            Crear gratis →
          </Link>
        </header>

        {/* HERO */}
        <section className="mx-auto mb-14 max-w-[820px] pt-2 text-center">
          <div
            className="mb-4 inline-flex flex-wrap items-center justify-center gap-2 rounded-full px-4 py-1.5 text-[0.76rem] font-bold uppercase tracking-[0.12em]"
            style={{
              background: 'rgba(232, 194, 122, 0.14)',
              border: '1px solid var(--border-strong)',
              color: 'var(--accent-strong)',
            }}
          >
            <span>✨ Empieza gratis, paga solo al publicar</span>
            <span className="opacity-50">·</span>
            <span>Desde $3.33 c/u</span>
          </div>

          <h1
            className="mb-4 text-[clamp(2.1rem,5.4vw,3.6rem)] font-semibold leading-[1.08]"
            style={{ fontFamily: 'var(--font-serif)' }}
          >
            Regala 24 días de recuerdos que{' '}
            <em className="italic" style={{ color: 'var(--accent-strong)' }}>
              cobran vida al tocarlos
            </em>
          </h1>

          <p
            className="mx-auto mb-7 max-w-[640px] text-[clamp(0.96rem,2.1vw,1.12rem)] leading-relaxed"
            style={{ color: 'var(--text-secondary)' }}
          >
            Crea en minutos un calendario de adviento interactivo con fotos Polaroid 3D,
            cupones Raspa y Gana, vinilo musical y cartas selladas con cera. Sin descargar apps
            y con bloqueo horario real de Ecuador (UTC-5).
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <Link
              to="/crear"
              className="primary-cta !px-7 !py-3.5 !text-[0.98rem] no-underline"
            >
              Crear mi calendario gratis →
            </Link>
            <a
              href="#demo"
              className="soft-btn !px-6 !py-3.5 !text-[0.92rem] no-underline"
            >
              🎁 Probar demo interactiva
            </a>
          </div>

          <div
            className="mt-6 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-[0.8rem]"
            style={{ color: 'var(--text-muted)' }}
          >
            <span>✓ Sin registro ni contraseña</span>
            <span>✓ Plantillas listas editables</span>
            <span>✓ Pago con DeUna! o transferencia</span>
            <span>✓ Tarjeta QR imprimible incluida</span>
          </div>
        </section>

        {/* DEMO INTERACTIVA INCRUSTADA */}
        <section id="demo" className="mb-18 scroll-mt-10">
          <div className="mb-5 flex flex-col items-center justify-between gap-4 text-center md:flex-row md:text-left">
            <div>
              <span
                className="text-[0.74rem] font-bold uppercase tracking-[0.14em]"
                style={{ color: 'var(--accent)' }}
              >
                Pruébalo ahora mismo
              </span>
              <h2
                className="mt-1 text-[clamp(1.55rem,3.4vw,2.2rem)] font-medium"
                style={{ fontFamily: 'var(--font-serif)' }}
              >
                Toca las puertas iluminadas de esta{' '}
                <em className="italic" style={{ color: 'var(--accent-strong)' }}>
                  demo en vivo
                </em>
              </h2>
            </div>

            {/* Selector de temas y duración */}
            <div className="flex flex-wrap items-center justify-center gap-2.5">
              <div
                className="inline-flex items-center gap-1 rounded-full p-1"
                style={{
                  background: 'var(--surface-glass)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                {THEME_OPTIONS.map((opt) => {
                  const active = theme === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        soundEngine.playPaperClick();
                        setTheme(opt.id);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[0.76rem] font-semibold transition-all"
                      style={
                        active
                          ? {
                              background: 'var(--accent)',
                              color: 'var(--accent-contrast)',
                            }
                          : { color: 'var(--text-secondary)' }
                      }
                    >
                      <span
                        className="h-2.5 w-2.5 rounded-full border border-white/40"
                        style={{ background: opt.swatchColor }}
                      />
                      <span>{opt.label}</span>
                    </button>
                  );
                })}
              </div>

              <div
                className="inline-flex items-center gap-1 rounded-full p-1"
                style={{
                  background: 'var(--surface-glass)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                {([24, 12] as CalendarDuration[]).map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => {
                      soundEngine.playPaperClick();
                      setDuration(d);
                      setActiveDoorDay(null);
                    }}
                    className="rounded-full px-3 py-1.5 text-[0.76rem] font-bold transition-all"
                    style={
                      duration === d
                        ? {
                            background: 'var(--accent)',
                            color: 'var(--accent-contrast)',
                          }
                        : { color: 'var(--text-secondary)' }
                    }
                  >
                    {d} días
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Accesos rápidos a las 5 experiencias jugables */}
          <div className="mb-4 flex flex-wrap items-center justify-center gap-2 md:justify-start">
            {unlockedDemoDoors.map((door) => (
              <button
                key={door.day}
                type="button"
                onClick={() => handleQuickOpen(door.day)}
                className="soft-btn !px-3.5 !py-1.5 !text-[0.78rem]"
              >
                <span>{door.thumb}</span>
                <span>
                  Día {door.day}: {door.shortLabel}
                </span>
              </button>
            ))}
            {openedDays.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  resetProgress();
                  showToast('✨ Demo reiniciada');
                }}
                className="rounded-full px-3 py-1.5 text-[0.75rem] underline opacity-75 hover:opacity-100"
                style={{ color: 'var(--text-secondary)' }}
              >
                Reiniciar puertas
              </button>
            )}
          </div>

          <AdventBoard
            duration={duration}
            doors={demoCalendar.doors}
            openedDays={openedDays}
            openingDay={openingDay}
            shakingDay={shakingDay}
            readyLabel="Probar"
            reactions={reactions}
            onDoorClick={handleDoorClick}
          />
        </section>

        {/* 5 EXPERIENCIAS QUE COBRAN VIDA */}
        <section id="experiencias" className="mb-18 scroll-mt-10">
          <div className="mb-8 text-center">
            <span
              className="text-[0.74rem] font-bold uppercase tracking-[0.14em]"
              style={{ color: 'var(--accent)' }}
            >
              No es un PDF ni un enlace aburrido
            </span>
            <h2
              className="mt-1 text-[clamp(1.6rem,3.6vw,2.35rem)] font-medium"
              style={{ fontFamily: 'var(--font-serif)' }}
            >
              5 Experiencias que{' '}
              <em className="italic" style={{ color: 'var(--accent-strong)' }}>
                cobran vida
              </em>
            </h2>
            <p
              className="mx-auto mt-2 max-w-[580px] text-[0.94rem]"
              style={{ color: 'var(--text-secondary)' }}
            >
              Cada puerta se abre con sonido suave, animación 3D y una interacción táctil
              diseñada para emocionar desde el celular.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {EXPERIENCES_SHOWCASE.map((exp) => (
              <article
                key={exp.title}
                className="flex flex-col rounded-2xl p-5 backdrop-blur-md transition-transform duration-300 hover:-translate-y-1"
                style={{
                  background: 'var(--surface-glass)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                <div className="mb-3 flex items-center justify-between">
                  <span className="text-[2rem]">{exp.emoji}</span>
                  <span
                    className="rounded-full px-2.5 py-0.5 text-[0.66rem] font-bold uppercase tracking-wider"
                    style={{
                      background: 'rgba(232, 194, 122, 0.14)',
                      color: 'var(--accent-strong)',
                    }}
                  >
                    {exp.tag}
                  </span>
                </div>
                <h3
                  className="mb-2 text-[1.12rem] font-semibold"
                  style={{ fontFamily: 'var(--font-serif)' }}
                >
                  {exp.title}
                </h3>
                <p
                  className="text-[0.84rem] leading-relaxed"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  {exp.description}
                </p>
              </article>
            ))}
          </div>
        </section>

        {/* ¿NO SABES QUÉ PONER? */}
        <section id="ideas" className="mb-18 scroll-mt-10">
          <div
            className="rounded-[28px] p-6 sm:p-8 backdrop-blur-md"
            style={{
              background: 'var(--surface-glass)',
              border: '1px solid var(--border-subtle)',
            }}
          >
            <div className="mb-6 text-center">
              <span
                className="text-[0.74rem] font-bold uppercase tracking-[0.14em]"
                style={{ color: 'var(--accent)' }}
              >
                Inspiración lista para copiar o usar en plantilla
              </span>
              <h2
                className="mt-1 text-[clamp(1.55rem,3.4vw,2.2rem)] font-medium"
                style={{ fontFamily: 'var(--font-serif)' }}
              >
                ¿No sabes qué poner en{' '}
                <em className="italic" style={{ color: 'var(--accent-strong)' }}>
                  cada puerta
                </em>
                ?
              </h2>
            </div>

            <div className="mb-6 flex flex-wrap justify-center gap-2">
              {LANDING_IDEAS_TABS.map((tab) => {
                const isActive = tab.id === activeIdeaTab;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      soundEngine.playPaperClick();
                      setActiveIdeaTab(tab.id);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-[0.84rem] font-bold transition-all"
                    style={
                      isActive
                        ? {
                            background: 'var(--accent)',
                            color: 'var(--accent-contrast)',
                          }
                        : {
                            background: 'rgba(255,255,255,0.06)',
                            border: '1px solid var(--border-subtle)',
                            color: 'var(--text-secondary)',
                          }
                    }
                  >
                    <span>{tab.emoji}</span>
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
              {currentIdeasTab.ideas.map((idea) => (
                <div
                  key={idea.title}
                  className="rounded-2xl p-4"
                  style={{
                    background: 'rgba(0,0,0,0.22)',
                    border: '1px solid var(--border-subtle)',
                  }}
                >
                  <div
                    className="mb-1.5 text-[0.72rem] font-bold uppercase tracking-wider"
                    style={{ color: 'var(--accent-strong)' }}
                  >
                    {idea.experience}
                  </div>
                  <h3 className="mb-1 text-[0.96rem] font-bold">{idea.title}</h3>
                  <p
                    className="text-[0.84rem] leading-relaxed"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    {idea.example}
                  </p>
                </div>
              ))}
            </div>

            <div className="mt-6 text-center">
              <Link
                to="/crear"
                className="primary-cta inline-flex !px-6 !py-3 !text-[0.9rem] no-underline"
              >
                Usar una plantilla lista editable →
              </Link>
            </div>
          </div>
        </section>

        {/* PRECIOS EN USD */}
        <section id="precios" className="mb-18 scroll-mt-10">
          <div className="mb-8 text-center">
            <span
              className="text-[0.74rem] font-bold uppercase tracking-[0.14em]"
              style={{ color: 'var(--accent)' }}
            >
              Precios claros en dólares (Ecuador)
            </span>
            <h2
              className="mt-1 text-[clamp(1.6rem,3.6vw,2.35rem)] font-medium"
              style={{ fontFamily: 'var(--font-serif)' }}
            >
              Pago único,{' '}
              <em className="italic" style={{ color: 'var(--accent-strong)' }}>
                sin suscripciones
              </em>
            </h2>
            <p
              className="mx-auto mt-2 max-w-[560px] text-[0.92rem]"
              style={{ color: 'var(--text-secondary)' }}
            >
              Ármalo gratis ahora mismo y paga por DeUna! o transferencia únicamente cuando
              estés feliz con la vista previa.
            </p>
          </div>

          <div className="grid gap-5 md:grid-cols-3">
            {PACK_OPTIONS.map((pack) => {
              const isFeatured = Boolean(pack.highlight);
              return (
                <div
                  key={pack.id}
                  className="relative flex flex-col rounded-[26px] p-6 backdrop-blur-md"
                  style={{
                    background: isFeatured
                      ? 'linear-gradient(160deg, rgba(232,194,122,0.18), rgba(18,28,52,0.88))'
                      : 'var(--surface-glass)',
                    border: isFeatured
                      ? '2px solid var(--accent)'
                      : '1px solid var(--border-subtle)',
                    boxShadow: isFeatured ? '0 16px 50px rgba(0,0,0,0.45)' : undefined,
                  }}
                >
                  {pack.highlight && (
                    <span
                      className="absolute -top-3.5 right-5 rounded-full px-3.5 py-1 text-[0.72rem] font-extrabold uppercase tracking-wider shadow-md"
                      style={{
                        background: 'var(--door-24)',
                        color: 'var(--door-24-text)',
                      }}
                    >
                      ⭐ {pack.highlight}
                    </span>
                  )}

                  <div className="mb-1 text-[0.82rem] font-bold uppercase tracking-wider" style={{ color: 'var(--accent-strong)' }}>
                    {pack.name}
                  </div>
                  <div className="mb-1 flex items-baseline gap-2">
                    <span
                      className="text-[2.5rem] font-bold leading-none"
                      style={{ fontFamily: 'var(--font-serif)' }}
                    >
                      {pack.price}
                    </span>
                    <span className="text-[0.8rem]" style={{ color: 'var(--text-muted)' }}>
                      USD
                    </span>
                  </div>
                  <div className="mb-4 text-[0.8rem] font-semibold" style={{ color: 'var(--accent)' }}>
                    {pack.unitLabel}
                  </div>
                  <p className="mb-5 text-[0.86rem]" style={{ color: 'var(--text-secondary)' }}>
                    {pack.description}
                  </p>

                  <ul className="mb-6 flex flex-1 list-none flex-col gap-2.5 p-0 text-[0.84rem]" style={{ color: 'var(--text-primary)' }}>
                    {pack.features.map((feat) => (
                      <li key={feat} className="flex items-start gap-2">
                        <span style={{ color: 'var(--accent-strong)' }}>✓</span>
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>

                  <Link
                    to="/crear"
                    className={`${
                      isFeatured ? 'primary-cta' : 'soft-btn is-accent'
                    } w-full justify-center text-center !py-3 no-underline`}
                  >
                    Empezar gratis →
                  </Link>
                </div>
              );
            })}
          </div>

          {/* Banner compacto Negocios y Marcas */}
          <div
            className="mt-6 flex flex-col items-center justify-between gap-4 rounded-2xl px-6 py-5 sm:flex-row"
            style={{
              background:
                'linear-gradient(135deg, rgba(232,194,122,0.14), rgba(0,0,0,0.28))',
              border: '1px solid var(--border-strong)',
            }}
          >
            <div className="text-center sm:text-left">
              <div
                className="text-[0.72rem] font-extrabold uppercase tracking-[0.14em]"
                style={{ color: 'var(--accent-strong)' }}
              >
                🏪 Negocios y Marcas · Ecuador
              </div>
              <h3
                className="mt-0.5 text-[1.15rem] font-semibold"
                style={{ fontFamily: 'var(--font-serif)' }}
              >
                ¿Tienes cafetería, tienda o marca? Crea tu calendario de cupones desde $45
              </h3>
              <p className="mt-0.5 text-[0.84rem]" style={{ color: 'var(--text-secondary)' }}>
                Fideliza clientes en diciembre con 24 puertas de descuentos, premios Raspa y
                Gana, tu logo y enlace personalizado.
              </p>
            </div>
            <a
              href={businessWhatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="primary-cta shrink-0 !px-5 !py-2.5 !text-[0.84rem] no-underline"
            >
              💬 Cotizar por WhatsApp
            </a>
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="mx-auto mb-12 max-w-[780px] scroll-mt-10">
          <div className="mb-6 text-center">
            <span
              className="text-[0.74rem] font-bold uppercase tracking-[0.14em]"
              style={{ color: 'var(--accent)' }}
            >
              Resolvemos tus dudas
            </span>
            <h2
              className="mt-1 text-[clamp(1.55rem,3.4vw,2.15rem)] font-medium"
              style={{ fontFamily: 'var(--font-serif)' }}
            >
              Preguntas frecuentes
            </h2>
          </div>

          <div className="flex flex-col gap-3">
            {FAQ_ITEMS.map((item) => (
              <details
                key={item.q}
                className="group rounded-2xl px-5 py-4 backdrop-blur-md"
                style={{
                  background: 'var(--surface-glass)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-[0.95rem] font-bold">
                  <span>{item.q}</span>
                  <span
                    className="text-[1.1rem] transition-transform duration-200 group-open:rotate-45"
                    style={{ color: 'var(--accent-strong)' }}
                  >
                    +
                  </span>
                </summary>
                <p
                  className="mt-3 text-[0.88rem] leading-relaxed"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  {item.a}
                </p>
              </details>
            ))}
          </div>
        </section>

        {/* Footer */}
        <footer
          className="border-t pt-6 text-center text-[0.8rem]"
          style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-muted)' }}
        >
          <p>
            24 Puertas Vivas · Hecho con cariño en Ecuador 🇪🇨 · Bloqueo real UTC-5 ·
            Experiencias 100% web.
          </p>
          <div className="mt-2 flex items-center justify-center gap-4">
            <Link to="/crear" className="underline hover:text-white">
              Crear calendario
            </Link>
            <Link to="/demo" className="underline hover:text-white">
              Demo pantalla completa
            </Link>
            <Link to="/admin" className="underline opacity-60 hover:opacity-100">
              Admin
            </Link>
          </div>
        </footer>
      </div>

      {/* Barra fija inferior en móvil */}
      <div
        className="fixed inset-x-0 bottom-0 z-40 flex items-center justify-between gap-3 px-4 py-3 backdrop-blur-lg sm:hidden"
        style={{
          background: 'rgba(10, 16, 32, 0.92)',
          borderTop: '1px solid var(--border-strong)',
        }}
      >
        <div>
          <div className="text-[0.8rem] font-bold">Empieza gratis hoy</div>
          <div className="text-[0.7rem]" style={{ color: 'var(--accent-strong)' }}>
            Paga solo al publicar · Desde $3.33
          </div>
        </div>
        <Link
          to="/crear"
          className="primary-cta !px-5 !py-2.5 !text-[0.84rem] no-underline"
        >
          Empezar gratis
        </Link>
      </div>

      <Toast message={toastMsg} visible={toastVisible} />

      <ExperienceModal
        open={activeDoor !== null}
        isStories={activeDoor?.experience.type === 'stories'}
        onClose={handleCloseModal}
      >
        {activeDoor && activeDoor.experience.type === 'polaroid' && (
          <PolaroidExperience
            day={activeDoor.day}
            tag={activeDoor.tag}
            data={activeDoor.experience}
            savedReaction={reactions[activeDoor.day]}
            onClose={handleCloseModal}
            onSaveReaction={saveReaction}
            onToast={showToast}
          />
        )}
        {activeDoor && activeDoor.experience.type === 'scratch' && (
          <ScratchCardExperience
            day={activeDoor.day}
            tag={activeDoor.tag}
            data={activeDoor.experience}
            savedReaction={reactions[activeDoor.day]}
            onClose={handleCloseModal}
            onBurstConfetti={burstConfetti}
            onSaveReaction={saveReaction}
            onToast={showToast}
          />
        )}
        {activeDoor && activeDoor.experience.type === 'vinyl' && (
          <VinylExperience
            day={activeDoor.day}
            tag={activeDoor.tag}
            data={activeDoor.experience}
            savedReaction={reactions[activeDoor.day]}
            onClose={handleCloseModal}
            onSaveReaction={saveReaction}
            onToast={showToast}
          />
        )}
        {activeDoor && activeDoor.experience.type === 'letter' && (
          <WaxLetterExperience
            day={activeDoor.day}
            tag={activeDoor.tag}
            data={activeDoor.experience}
            savedReaction={reactions[activeDoor.day]}
            onClose={handleCloseModal}
            onSaveReaction={saveReaction}
            onToast={showToast}
          />
        )}
        {activeDoor && activeDoor.experience.type === 'stories' && (
          <StoriesFinaleExperience
            day={activeDoor.day}
            data={activeDoor.experience}
            savedReaction={reactions[activeDoor.day]}
            onClose={handleCloseModal}
            onBurstConfetti={burstConfetti}
            onSaveReaction={saveReaction}
            onToast={showToast}
          />
        )}
      </ExperienceModal>
    </>
  );
}
