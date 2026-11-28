import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { Link } from 'react-router-dom';
import { ChristmasGarland } from '../atmosphere/ChristmasGarland';
import {
  ConfettiCanvas,
  type ConfettiHandle,
} from '../atmosphere/ConfettiCanvas';
import { SnowCanvas } from '../atmosphere/SnowCanvas';
import { AdventBoard } from '../board/AdventBoard';
import { PolaroidExperience } from '../experiences/PolaroidExperience';
import { ScratchCardExperience } from '../experiences/ScratchCardExperience';
import { StoriesFinaleExperience } from '../experiences/StoriesFinaleExperience';
import { VinylExperience } from '../experiences/VinylExperience';
import { WaxLetterExperience } from '../experiences/WaxLetterExperience';
import { HeroHeader } from '../layout/HeroHeader';
import { Toast } from '../layout/Toast';
import { TopBar } from '../layout/TopBar';
import { CreatorFeedModal } from '../modal/CreatorFeedModal';
import { ExperienceModal } from '../modal/ExperienceModal';
import { UnboxingOverlay } from '../onboarding/UnboxingOverlay';
import { useToast } from '../../hooks/useToast';
import { formatUnlockDateLongEs } from '../../services/calendarService';
import type {
  CalendarConfig,
  CalendarDoor,
  CalendarThemeId,
  DoorReaction,
} from '../../types/calendar';
import { soundEngine, triggerHaptic } from '../../utils/soundEngine';

type ActiveModal =
  | { kind: 'experience'; day: number }
  | { kind: 'creator-feed' }
  | null;

interface CalendarExperienceViewProps {
  calendar: CalendarConfig;
  mode: 'demo' | 'public';
  theme: CalendarThemeId;
  onThemeChange: (theme: CalendarThemeId) => void;
  openedDays: number[];
  reactions: Record<number, DoorReaction>;
  onMarkDoorOpened: (day: number) => void;
  onSaveReaction: (
    day: number,
    update: { emoji?: string; message?: string }
  ) => unknown;
  onResetDemo?: () => void;
  heroBanner?: ReactNode;
  previewBackUrl?: string;
  showUnboxingInitial?: boolean;
}

export function CalendarExperienceView({
  calendar,
  mode,
  theme,
  onThemeChange,
  openedDays,
  reactions,
  onMarkDoorOpened,
  onSaveReaction,
  onResetDemo,
  heroBanner,
  previewBackUrl,
  showUnboxingInitial = true,
}: CalendarExperienceViewProps) {
  const [showUnboxing, setShowUnboxing] = useState(showUnboxingInitial);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [activeModal, setActiveModal] = useState<ActiveModal>(null);
  const [openingDay, setOpeningDay] = useState<number | null>(null);
  const [shakingDay, setShakingDay] = useState<number | null>(null);

  const confettiRef = useRef<ConfettiHandle | null>(null);
  const openingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const shakingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const { message: toastMsg, visible: toastVisible, showToast } = useToast();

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

  const handleUnboxingComplete = useCallback(() => {
    burstConfetti(65);
    setShowUnboxing(false);
  }, [burstConfetti]);

  const handleThemeChange = useCallback(
    (nextTheme: CalendarThemeId) => {
      onThemeChange(nextTheme);
      soundEngine.playPaperClick();
    },
    [onThemeChange]
  );

  const handleToggleSound = useCallback(() => {
    const active = soundEngine.toggle();
    setSoundEnabled(active);
  }, []);

  const handleCloseModal = useCallback(() => {
    soundEngine.stopVinylMusic();
    setActiveModal(null);
  }, []);

  const handleDoorClick = useCallback(
    (door: CalendarDoor) => {
      if (!door.unlocked) {
        soundEngine.playLockedKnock();
        triggerHaptic(40);
        setShakingDay(null);
        window.requestAnimationFrame(() => {
          setShakingDay(door.day);
        });
        if (shakingTimerRef.current) clearTimeout(shakingTimerRef.current);
        shakingTimerRef.current = setTimeout(() => setShakingDay(null), 460);

        const dateLabel = door.unlockDate
          ? formatUnlockDateLongEs(door.unlockDate)
          : `${door.day} de diciembre`;

        showToast(
          `Esta puerta se abre el ${dateLabel} a las 00:00 (hora Ecuador).`
        );
        return;
      }

      if (openedDays.includes(door.day)) {
        soundEngine.playChime();
        setActiveModal({ kind: 'experience', day: door.day });
        return;
      }

      soundEngine.playChime();
      triggerHaptic([20, 30, 20]);
      setOpeningDay(door.day);

      if (openingTimerRef.current) clearTimeout(openingTimerRef.current);
      openingTimerRef.current = setTimeout(() => {
        onMarkDoorOpened(door.day);
        setOpeningDay(null);
        setActiveModal({ kind: 'experience', day: door.day });
      }, 480);
    },
    [openedDays, onMarkDoorOpened, showToast]
  );

  const handleQuickOpen = useCallback(
    (day: number) => {
      const targetDoor = calendar.doors.find((d) => d.day === day);
      if (!targetDoor) return;
      const el = document.getElementById(`advent-door-${day}`);
      el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      handleDoorClick(targetDoor);
    },
    [calendar.doors, handleDoorClick]
  );

  const handleOpenCreatorFeed = useCallback(() => {
    soundEngine.playPaperClick();
    setActiveModal({ kind: 'creator-feed' });
  }, []);

  const handleResetDemo = useCallback(() => {
    if (!onResetDemo) return;
    onResetDemo();
    setActiveModal(null);
    showToast('✨ Demo reiniciada: las puertas volvieron a cerrarse.');
  }, [onResetDemo, showToast]);

  const unlockedDoors = useMemo(
    () => calendar.doors.filter((d) => d.unlocked),
    [calendar.doors]
  );

  const activeDoor = useMemo(() => {
    if (activeModal?.kind !== 'experience') return null;
    return calendar.doors.find((d) => d.day === activeModal.day) ?? null;
  }, [activeModal, calendar.doors]);

  const reactionCount = useMemo(
    () => Object.keys(reactions).length,
    [reactions]
  );

  const isStoriesModal = activeDoor?.experience.type === 'stories';
  const isMinimalPublic = mode === 'public';

  return (
    <>
      <SnowCanvas />
      <ConfettiCanvas ref={confettiRef} />
      <ChristmasGarland />

      {/* Pantalla de bienvenida ("Unboxing" con sello de cera) */}
      <UnboxingOverlay
        calendar={calendar}
        visible={showUnboxing}
        onComplete={handleUnboxingComplete}
      />

      {/* Franja ultra fina solo en modo vista previa */}
      {isMinimalPublic && previewBackUrl && (
        <div
          className="fixed inset-x-0 top-0 z-40 flex items-center justify-center gap-3 px-4 py-1.5 text-[0.74rem] backdrop-blur-md"
          style={{
            background: 'rgba(10, 16, 32, 0.85)',
            borderBottom: '1px solid var(--border-subtle)',
            color: 'var(--text-secondary)',
          }}
        >
          <span>Modo vista previa</span>
          <Link
            to={previewBackUrl}
            className="font-bold underline"
            style={{ color: 'var(--accent-strong)' }}
          >
            ← Volver al editor
          </Link>
        </div>
      )}

      {/* Botón flotante pequeño de sonido para vista minimalista del destinatario */}
      {isMinimalPublic && (
        <button
          type="button"
          aria-label={soundEnabled ? 'Silenciar sonido' : 'Activar sonido'}
          title={soundEnabled ? 'Silenciar sonido' : 'Activar sonido'}
          onClick={handleToggleSound}
          className={`fixed right-4 z-30 grid h-10 w-10 place-items-center rounded-full text-[1.05rem] shadow-lg backdrop-blur-md transition-transform hover:scale-105 active:scale-95 ${
            previewBackUrl ? 'top-11' : 'top-4'
          }`}
          style={{
            background: 'var(--surface-glass)',
            border: '1px solid var(--border-subtle)',
            color: 'var(--text-primary)',
          }}
        >
          {soundEnabled ? '🔊' : '🔇'}
        </button>
      )}

      <div
        className={`relative z-10 mx-auto max-w-[1080px] px-4 pb-16 ${
          isMinimalPublic
            ? previewBackUrl
              ? 'pt-14'
              : 'pt-10'
            : 'pt-9'
        }`}
      >
        {!isMinimalPublic && (
          <TopBar
            brandName={calendar.brandName}
            brandBadge={calendar.brandBadge}
            theme={theme}
            onThemeChange={handleThemeChange}
            showThemePicker={mode === 'demo'}
            reactionCount={reactionCount}
            onOpenCreatorFeed={handleOpenCreatorFeed}
            soundEnabled={soundEnabled}
            onToggleSound={handleToggleSound}
          />
        )}

        <main>
          {isMinimalPublic ? (
            <header className="mx-auto mb-7 max-w-[680px] text-center">
              <h1
                className="text-[clamp(2rem,5.2vw,3.15rem)] font-medium leading-[1.08]"
                style={{ fontFamily: 'var(--font-serif)' }}
              >
                Para{' '}
                <em className="italic" style={{ color: 'var(--accent-strong)' }}>
                  {calendar.recipientName || 'ti'}
                </em>
              </h1>
              {calendar.senderName && (
                <p
                  className="mt-1.5 text-[0.94rem] tracking-wide"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  De {calendar.senderName}
                </p>
              )}
              {heroBanner && <div className="mt-5 flex justify-center">{heroBanner}</div>}
            </header>
          ) : (
            <HeroHeader
              titlePrefix={calendar.heroTitlePrefix}
              titleEmphasis={calendar.heroTitleEmphasis}
              subtitle={calendar.heroSubtitle}
              unlockedDoors={unlockedDoors}
              onQuickOpen={handleQuickOpen}
              customBanner={heroBanner}
            />
          )}

          <AdventBoard
            duration={24}
            doors={calendar.doors}
            openedDays={openedDays}
            openingDay={openingDay}
            shakingDay={shakingDay}
            readyLabel={isMinimalPublic ? undefined : 'Probar'}
            minimalStyle={isMinimalPublic}
            reactions={reactions}
            onDoorClick={handleDoorClick}
          />

          {!isMinimalPublic && (
            <p
              className="mt-6.5 text-center text-[0.8rem]"
              style={{ color: 'var(--text-muted)' }}
            >
              Avíspate24 · Bloqueo horario validado en servidor ({calendar.timezoneLabel})
            </p>
          )}
        </main>
      </div>

      <Toast message={toastMsg} visible={toastVisible} />

      <ExperienceModal
        open={activeModal !== null}
        isStories={isStoriesModal}
        onClose={handleCloseModal}
      >
        {!isMinimalPublic && activeModal?.kind === 'creator-feed' && (
          <CreatorFeedModal
            doors={calendar.doors}
            reactions={reactions}
            onClose={handleCloseModal}
            onResetDemo={onResetDemo ? handleResetDemo : undefined}
          />
        )}

        {activeDoor && activeDoor.experience.type === 'polaroid' && (
          <PolaroidExperience
            day={activeDoor.day}
            tag={activeDoor.tag}
            data={activeDoor.experience}
            savedReaction={reactions[activeDoor.day]}
            onClose={handleCloseModal}
            onSaveReaction={onSaveReaction}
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
            onSaveReaction={onSaveReaction}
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
            onSaveReaction={onSaveReaction}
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
            onSaveReaction={onSaveReaction}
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
            onSaveReaction={onSaveReaction}
            onToast={showToast}
          />
        )}
      </ExperienceModal>
    </>
  );
}
