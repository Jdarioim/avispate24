import type { CalendarProgressState } from '../types/calendar';

const STORAGE_PREFIX = 'adviento_vivo_demo_v1_';

const EMPTY_PROGRESS: CalendarProgressState = {
  openedDays: [],
  reactions: {},
};

/**
 * Capa de persistencia local preparada para reemplazarse en Fase 2
 * por consultas directas a Supabase (calendar_progress / door_reactions).
 */
export function loadCalendarProgress(calendarId: string): CalendarProgressState {
  try {
    const raw = window.localStorage.getItem(`${STORAGE_PREFIX}${calendarId}`);
    if (!raw) return { ...EMPTY_PROGRESS, openedDays: [], reactions: {} };
    const parsed = JSON.parse(raw) as Partial<CalendarProgressState>;
    return {
      openedDays: Array.isArray(parsed.openedDays) ? parsed.openedDays : [],
      reactions:
        parsed.reactions && typeof parsed.reactions === 'object'
          ? parsed.reactions
          : {},
    };
  } catch {
    return { ...EMPTY_PROGRESS, openedDays: [], reactions: {} };
  }
}

export function saveCalendarProgress(
  calendarId: string,
  state: CalendarProgressState
): void {
  try {
    window.localStorage.setItem(
      `${STORAGE_PREFIX}${calendarId}`,
      JSON.stringify(state)
    );
  } catch {
    // Ignorar errores de cuota o modo privado
  }
}
