import { useState } from 'react';
import { CalendarExperienceView } from '../components/calendar/CalendarExperienceView';
import { DEMO_CALENDARS } from '../data/demoCalendar';
import { useCalendarProgress } from '../hooks/useCalendarProgress';
import type { CalendarDuration, CalendarThemeId } from '../types/calendar';

export function DemoCalendarPage() {
  const [duration, setDuration] = useState<CalendarDuration>(24);
  const [theme, setTheme] = useState<CalendarThemeId>('noche');

  const calendar = DEMO_CALENDARS[duration];
  const { openedDays, reactions, markDoorOpened, saveReaction, resetProgress } =
    useCalendarProgress(calendar.id);

  return (
    <CalendarExperienceView
      calendar={calendar}
      mode="demo"
      theme={theme}
      onThemeChange={setTheme}
      duration={duration}
      onDurationChange={setDuration}
      openedDays={openedDays}
      reactions={reactions}
      onMarkDoorOpened={markDoorOpened}
      onSaveReaction={saveReaction}
      onResetDemo={resetProgress}
    />
  );
}
