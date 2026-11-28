import type {
  CalendarDuration,
  DbCalendarStatus,
  DbCalendarTheme,
} from '../types/calendar';

const DRAFTS_STORAGE_KEY = 'adviento_vivo_saved_drafts_v1';

export interface LocalDraftSummary {
  id: string;
  slug: string;
  editToken: string;
  orderCode: string;
  recipientName: string;
  senderName: string;
  totalDays: CalendarDuration;
  theme: DbCalendarTheme;
  status: DbCalendarStatus;
  updatedAt: string;
}

export function loadSavedDrafts(): LocalDraftSummary[] {
  try {
    const raw = window.localStorage.getItem(DRAFTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is LocalDraftSummary =>
        Boolean(item) &&
        typeof item.editToken === 'string' &&
        typeof item.slug === 'string' &&
        typeof item.recipientName === 'string'
    );
  } catch {
    return [];
  }
}

export function upsertSavedDraft(draft: LocalDraftSummary): LocalDraftSummary[] {
  const existing = loadSavedDrafts().filter(
    (item) => item.editToken !== draft.editToken
  );
  const next = [draft, ...existing].slice(0, 12);
  try {
    window.localStorage.setItem(DRAFTS_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignorar errores de cuota/modo privado
  }
  return next;
}

export function removeSavedDraft(editToken: string): LocalDraftSummary[] {
  const next = loadSavedDrafts().filter((item) => item.editToken !== editToken);
  try {
    window.localStorage.setItem(DRAFTS_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignorar errores de cuota
  }
  return next;
}
