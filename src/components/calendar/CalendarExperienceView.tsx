import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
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
  CalendarDuration,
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
  duration: CalendarDuration;
  onDurationChange: (duration: CalendarDuration) => void;
  openedDays: number[];
  reactions: Record<number, DoorReaction>;
  onMarkDoorOpened: (day: number) => void;
  onSaveReaction: (
    day: number,
    update: { emoji?: string; message?: string }
  ) => unknown;
  onResetDemo?: () => void;
  heroBanner?: ReactNode;
  showUnboxingInitial?: boolean;
}

export function CalendarExperienceView({
  calendar,
  mode,
  theme,
  onThemeChange,
  duration,
  onDurationChange,
  openedDays,
  reactions,
  onMarkDoorOpened,
  onSaveReaction,
  onResetDemo,
  heroBanner,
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

  // Sincronizar data-theme en <html>
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  // Limpiar timers al desmontar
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

  const handleDurationChange = useCallback(
    (nextDuration: CalendarDuration) => {
      if (nextDuration === duration) return;
      soundEngine.playPaperClick();
      setActiveModal(null);
      setOpeningDay(null);
      onDurationChange(nextDuration);
      showToast(`✨ Cambiado a calendario de ${nextDuration} puertas`);
    },
    [duration, onDurationChange, showToast]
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
          `¡Sin hacer trampa! 🎄 Esta puerta se abre el ${dateLabel} a las 00:00 (hora Ecuador).`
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

  return (
    <>
      {/* Capas visuales de atmósfera */}
      <SnowCanvas />
      <ConfettiCanvas ref={confettiRef} />
      <ChristmasGarland />

      {/* Pantalla de bienvenida ("Unboxing" con sello de cera) */}
      <UnboxingOverlay
        calendar={calendar}
        visible={showUnboxing}
        onComplete={handleUnboxingComplete}
      />

      {/* Aplicación principal */}
      <div className="relative z-10 mx-auto max-w-[1080px] px-4 pt-9 pb-16">
        <TopBar
          brandName={calendar.brandName}
          brandBadge={calendar.brandBadge}
          theme={theme}
          onThemeChange={handleThemeChange}
          duration={duration}
          onDurationChange={handleDurationChange}
          showThemePicker={mode === 'demo'}
          showDurationToggle={mode === 'demo'}
          reactionCount={reactionCount}
          onOpenCreatorFeed={handleOpenCreatorFeed}
          soundEnabled={soundEnabled}
          onToggleSound={handleToggleSound}
        />

        <main>
          <HeroHeader
            titlePrefix={calendar.heroTitlePrefix}
            titleEmphasis={calendar.heroTitleEmphasis}
            subtitle={calendar.heroSubtitle}
            unlockedDoors={unlockedDoors}
            onQuickOpen={handleQuickOpen}
            customBanner={heroBanner}
          />

          <AdventBoard
            duration={duration}
            doors={calendar.doors}
            openedDays={openedDays}
            openingDay={openingDay}
            shakingDay={shakingDay}
            readyLabel={mode === 'public' ? 'Abrir' : 'Probar'}
            reactions={reactions}
            onDoorClick={handleDoorClick}
          />

          <p
            className="mt-6.5 text-center text-[0.8rem]"
            style={{ color: 'var(--text-muted)' }}
          >
            Bloqueo horario validado en servidor ({calendar.timezoneLabel}) ·
            Experiencias táctiles 100% web sin instalar apps.
          </p>
        </main>
      </div>

      {/* Toast flotante */}
      <Toast message={toastMsg} visible={toastVisible} />

      {/* Modal reutilizable para las 5 experiencias y panel del creador */}
      <ExperienceModal
        open={activeModal !== null}
        isStories={isStoriesModal}
        onClose={handleCloseModal}
      >
        {activeModal?.kind === 'creator-feed' && (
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
