import { useState } from 'react';
import { CalendarExperienceView } from '../components/calendar/CalendarExperienceView';
import { DEMO_CALENDAR_24 } from '../data/demoCalendar';
import { useCalendarProgress } from '../hooks/useCalendarProgress';
import type { CalendarThemeId } from '../types/calendar';

export function DemoCalendarPage() {
  const [theme, setTheme] = useState<CalendarThemeId>('noche');

  const { openedDays, reactions, markDoorOpened, saveReaction, resetProgress } =
    useCalendarProgress(DEMO_CALENDAR_24.id);

  return (
    <CalendarExperienceView
      calendar={DEMO_CALENDAR_24}
      mode="demo"
      theme={theme}
      onThemeChange={setTheme}
      openedDays={openedDays}
      reactions={reactions}
      onMarkDoorOpened={markDoorOpened}
      onSaveReaction={saveReaction}
      onResetDemo={resetProgress}
    />
  );
}
