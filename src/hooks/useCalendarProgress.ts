import { useCallback, useEffect, useState } from 'react';
import type { CalendarProgressState, DoorReaction } from '../types/calendar';
import { loadCalendarProgress, saveCalendarProgress } from '../utils/storage';

export function useCalendarProgress(calendarId: string) {
  const [progress, setProgress] = useState<CalendarProgressState>(() =>
    loadCalendarProgress(calendarId)
  );

  useEffect(() => {
    setProgress(loadCalendarProgress(calendarId));
  }, [calendarId]);

  const markDoorOpened = useCallback(
    (day: number) => {
      setProgress((prev) => {
        if (prev.openedDays.includes(day)) return prev;
        const next: CalendarProgressState = {
          ...prev,
          openedDays: [...prev.openedDays, day],
        };
        saveCalendarProgress(calendarId, next);
        return next;
      });
    },
    [calendarId]
  );

  const saveReaction = useCallback(
    (day: number, update: { emoji?: string; message?: string }): DoorReaction => {
      const time = new Date().toLocaleTimeString('es-EC', {
        hour: '2-digit',
        minute: '2-digit',
      });
      let savedReaction: DoorReaction = {
        emoji: update.emoji ?? '❤️',
        message: update.message ?? '',
        time,
      };

      setProgress((prev) => {
        const existing = prev.reactions[day];
        savedReaction = {
          emoji: update.emoji ?? existing?.emoji ?? '❤️',
          message: update.message ?? existing?.message ?? '',
          time,
        };
        const next: CalendarProgressState = {
          ...prev,
          reactions: {
            ...prev.reactions,
            [day]: savedReaction,
          },
        };
        saveCalendarProgress(calendarId, next);
        return next;
      });

      return savedReaction;
    },
    [calendarId]
  );

  const resetProgress = useCallback(() => {
    const empty: CalendarProgressState = { openedDays: [], reactions: {} };
    saveCalendarProgress(calendarId, empty);
    setProgress(empty);
  }, [calendarId]);

  return {
    openedDays: progress.openedDays,
    reactions: progress.reactions,
    reactionCount: Object.keys(progress.reactions).length,
    markDoorOpened,
    saveReaction,
    resetProgress,
  };
}
