import imageCompression from 'browser-image-compression';
import { BENTO_LAYOUT_12, BENTO_LAYOUT_24 } from '../data/demoCalendar';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type {
  CalendarConfig,
  CalendarDoor,
  CalendarDuration,
  CalendarThemeId,
  DbCalendarStatus,
  DbCalendarTheme,
  DbDoor24Style,
  DbExperienceType,
  DbPlanType,
  DoorExperience,
  DoorReaction,
  PolaroidExperienceData,
  ScratchExperienceData,
  StoriesFinaleExperienceData,
  StoryMiniPolaroid,
  StorySlideData,
  VinylExperienceData,
  WaxLetterExperienceData,
} from '../types/calendar';

/* ==========================================================================
   TIPOS DE RESPUESTA DE RPC (SUPABASE)
   ========================================================================== */

export interface CreateDraftCalendarInput {
  recipientName: string;
  senderName: string;
  totalDays: CalendarDuration;
  theme?: DbCalendarTheme;
  planType?: DbPlanType;
}

export interface CreateDraftCalendarResult {
  id: string;
  slug: string;
  edit_token: string;
  order_code: string;
}

export interface PublicCalendarMeta {
  id: string;
  slug: string;
  status: DbCalendarStatus;
  plan_type: DbPlanType;
  theme: DbCalendarTheme;
  door24_style: DbDoor24Style;
  recipient_name: string;
  sender_name: string;
  start_date: string;
  total_days: CalendarDuration;
  has_pin: boolean;
}

export interface PublicCalendarDayRow {
  day_number: number;
  unlock_date: string;
  is_unlocked: boolean;
  experience_type: DbExperienceType | null;
  payload: Record<string, unknown> | null;
  reaction_emoji: string | null;
  reaction_note: string | null;
  updated_at: string;
}

export type GetPublicCalendarResponse =
  | {
      found: false;
      unpublished?: boolean;
      locked_by_pin: false;
    }
  | {
      locked_by_pin: true;
      invalid_pin?: boolean;
    }
  | {
      found: true;
      locked_by_pin: false;
      is_preview: boolean;
      server_now_ec: string;
      calendar: PublicCalendarMeta;
      days: PublicCalendarDayRow[];
    };

export interface EditableCalendarMeta extends PublicCalendarMeta {
  edit_token: string;
  order_code: string;
  pin_code: string | null;
  created_at: string;
}

export interface EditableCalendarDayRow {
  id: string;
  day_number: number;
  unlock_date: string;
  is_locked_for_edit: boolean;
  experience_type: DbExperienceType;
  payload: Record<string, unknown>;
  reaction_emoji: string | null;
  reaction_note: string | null;
  updated_at: string;
}

export type GetCalendarForEditResponse =
  | { found: false }
  | {
      found: true;
      server_now_ec: string;
      calendar: EditableCalendarMeta;
      days: EditableCalendarDayRow[];
    };

export interface SaveCalendarDayInput {
  editToken: string;
  dayNumber: number;
  experienceType: DbExperienceType;
  payload: Record<string, unknown>;
}

export interface SaveCalendarDayResult {
  id: string;
  day_number: number;
  experience_type: DbExperienceType;
  payload: Record<string, unknown>;
  updated_at: string;
}

export interface UpdateCalendarMetaInput {
  editToken: string;
  recipientName: string;
  senderName: string;
  theme: DbCalendarTheme;
  door24Style: DbDoor24Style;
  startDate: string;
  pinCode?: string | null;
}

export interface ReactToDayResult {
  day_number: number;
  reaction_emoji: string | null;
  reaction_note: string | null;
  updated_at: string;
}

export interface AdminSetStatusResult {
  id: string;
  slug: string;
  order_code: string;
  status: DbCalendarStatus;
}

export interface AdminCalendarListItem {
  id: string;
  order_code: string;
  slug: string;
  edit_token: string;
  recipient_name: string;
  sender_name: string;
  plan_type: DbPlanType;
  total_days: CalendarDuration;
  status: DbCalendarStatus;
  theme?: DbCalendarTheme;
  start_date?: string;
  created_at: string;
  filled_days_count: number;
}

export function isDayPayloadFilled(
  experienceType: DbExperienceType,
  payload: Record<string, unknown> | null | undefined
): boolean {
  if (!payload || typeof payload !== 'object') return false;
  if (payload._filled === true) return true;

  const hasText = (val: unknown) => typeof val === 'string' && val.trim().length > 0;
  const hasArray = (val: unknown) =>
    Array.isArray(val) &&
    val.some((item) => (typeof item === 'string' ? item.trim().length > 0 : Boolean(item)));

  switch (experienceType) {
    case 'polaroid':
      return (
        hasText(payload.imageUrl ?? payload.image_url) ||
        hasText(payload.handwriting ?? payload.message ?? payload.note) ||
        hasText(payload.captionRevealed ?? payload.caption)
      );
    case 'scratch':
      return hasText(payload.prize ?? payload.couponText ?? payload.coupon_text);
    case 'vinyl':
      return (
        hasText(payload.spotifyUrl ?? payload.spotify_url ?? payload.musicUrl ?? payload.youtubeUrl) ||
        hasArray(payload.phrases) ||
        hasText(payload.dedication ?? payload.message)
      );
    case 'stories':
      return (
        hasArray(payload.photos) ||
        hasArray(payload.slides) ||
        hasText(payload.finaleMessage ?? payload.message) ||
        hasText(payload.introText) ||
        hasArray(payload.reasons)
      );
    case 'envelope':
    default:
      return hasText(payload.body ?? payload.message) || hasArray(payload.paragraphs);
  }
}

/* ==========================================================================
   MAPEO DE TEMAS Y PAYLOADS -> TIPOS FASE 1
   ========================================================================== */

export function dbThemeToUiTheme(theme: DbCalendarTheme): CalendarThemeId {
  switch (theme) {
    case 'regalo':
      return 'clasica';
    case 'polo':
      return 'bosque';
    case 'gala':
    default:
      return 'noche';
  }
}

export function uiThemeToDbTheme(theme: CalendarThemeId): DbCalendarTheme {
  switch (theme) {
    case 'clasica':
      return 'regalo';
    case 'bosque':
      return 'polo';
    case 'noche':
    default:
      return 'gala';
  }
}

function asString(value: unknown, fallback = ''): string {
  return typeof value === 'string' && value.trim().length > 0 ? value : fallback;
}

function asStringArray(value: unknown, fallback: string[]): string[] {
  if (Array.isArray(value)) {
    const clean = value.filter((item): item is string => typeof item === 'string' && item.trim().length > 0);
    if (clean.length > 0) return clean;
  }
  return fallback;
}

function formatDateBadgeEs(isoDate: string): string {
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return isoDate;
  const [year, month, day] = parts;
  const months = [
    'ENE',
    'FEB',
    'MAR',
    'ABR',
    'MAY',
    'JUN',
    'JUL',
    'AGO',
    'SEP',
    'OCT',
    'NOV',
    'DIC',
  ];
  const monthLabel = months[Math.max(0, Math.min(11, month - 1))] ?? 'DIC';
  return `${String(day).padStart(2, '0')} · ${monthLabel} · ${year}`;
}

export function formatUnlockDateLongEs(isoDate?: string): string {
  if (!isoDate) return 'próximamente';
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return isoDate;
  const [, month, day] = parts;
  const months = [
    'enero',
    'febrero',
    'marzo',
    'abril',
    'mayo',
    'junio',
    'julio',
    'agosto',
    'septiembre',
    'octubre',
    'noviembre',
    'diciembre',
  ];
  const monthLabel = months[Math.max(0, Math.min(11, month - 1))] ?? 'diciembre';
  return `${day} de ${monthLabel}`;
}

function mapPayloadToExperience(
  dayNumber: number,
  totalDays: CalendarDuration,
  unlockDate: string,
  experienceType: DbExperienceType,
  payload: Record<string, unknown>,
  meta: PublicCalendarMeta
): {
  thumb: string;
  shortLabel: string;
  tag: string;
  experience: DoorExperience;
} {
  const sender = meta.sender_name || 'Alguien especial';
  const recipient = meta.recipient_name || 'ti';

  if (experienceType === 'polaroid') {
    const data: PolaroidExperienceData = {
      type: 'polaroid',
      title: asString(payload.title, `Recuerdo del Día ${dayNumber}`),
      subtitle: asString(
        payload.subtitle,
        'Espera a que se revele o frótala, luego tócala para leer el reverso.'
      ),
      captionRevealed: asString(
        payload.captionRevealed ?? payload.caption,
        `Nuestro recuerdo #${dayNumber} ✨`
      ),
      stampDate: asString(payload.stampDate, formatDateBadgeEs(unlockDate)),
      handwriting: asString(
        payload.handwriting ?? payload.message ?? payload.note,
        `Un momento guardado especialmente para ti, ${recipient}.`
      ),
      memoryNumber: asString(payload.memoryNumber, `Recuerdo #${dayNumber}`),
      signature: asString(payload.signature, `Con cariño, ${sender} ✨`),
      imageUrl: asString(payload.imageUrl ?? payload.image_url) || undefined,
    };

    return {
      thumb: '📸',
      shortLabel: asString(payload.shortLabel, 'Polaroid 3D'),
      tag: `Día ${dayNumber} · Recuerdo revelable`,
      experience: data,
    };
  }

  if (experienceType === 'scratch') {
    const prize = asString(
      payload.prize ?? payload.couponText ?? payload.coupon_text,
      'Un plan sorpresa elegido con todo mi cariño ✨'
    );
    const data: ScratchExperienceData = {
      type: 'scratch',
      title: asString(payload.title, '¡Raspa y descubre tu vale!'),
      subtitle: asString(
        payload.subtitle,
        'Frota la lámina dorada con el dedo o el mouse para revelar tu premio.'
      ),
      kicker: asString(payload.kicker, '★ VALE POR ★'),
      prize,
      footnote: asString(payload.footnote, 'Válido todo el año · Sin excusas ✨'),
      foilSubtitle: asString(
        payload.foilSubtitle,
        `Sorpresa del ${formatUnlockDateLongEs(unlockDate)}`
      ),
      whatsappMessage: asString(
        payload.whatsappMessage ?? payload.whatsapp_message,
        `¡Acabo de abrir el Día ${dayNumber} de mi calendario y reclamo mi vale! ✨ ${prize}`
      ),
      whatsappPhone:
        asString(payload.whatsappPhone ?? payload.whatsapp_phone) || undefined,
    };

    return {
      thumb: '🎟️',
      shortLabel: asString(payload.shortLabel, 'Raspa y Gana'),
      tag: `Día ${dayNumber} · Cupón sorpresa`,
      experience: data,
    };
  }

  if (experienceType === 'vinyl') {
    const data: VinylExperienceData = {
      type: 'vinyl',
      title: asString(payload.title, 'Lado A · Nuestra Canción'),
      subtitle: asString(
        payload.subtitle,
        'Presiona Play para bajar la aguja y escuchar tu dedicatoria musical.'
      ),
      labelTop: asString(payload.labelTop, `DÍA · ${String(dayNumber).padStart(2, '0')}`),
      labelBottom: asString(payload.labelBottom, '33⅓ RPM'),
      phrases: asStringArray(payload.phrases, [
        asString(
          payload.dedication ?? payload.message,
          `“Esta canción siempre me recuerda a ti, ${recipient} ✨”`
        ),
        `“Gracias por compartir este año conmigo · ${sender} ❤️”`,
      ]),
      spotifyUrl: asString(
        payload.spotifyUrl ?? payload.spotify_url ?? payload.musicUrl ?? payload.youtubeUrl,
        'https://open.spotify.com'
      ),
    };

    return {
      thumb: '💿',
      shortLabel: asString(payload.shortLabel, 'Nuestro Vinilo'),
      tag: `Día ${dayNumber} · Canción dedicada`,
      experience: data,
    };
  }

  if (experienceType === 'stories') {
    const rawSlides = Array.isArray(payload.slides)
      ? (payload.slides as StorySlideData[])
      : null;

    const rawPhotos = Array.isArray(payload.photos)
      ? payload.photos
          .map((item, idx): StoryMiniPolaroid | null => {
            if (typeof item === 'string' && item.trim()) {
              return {
                emoji: '📸',
                caption: `Recuerdo #${idx + 1}`,
                bgColor: '#24355d',
                rotateDeg: idx % 2 === 0 ? -3 : 2,
                imageUrl: item.trim(),
              };
            }
            if (item && typeof item === 'object') {
              const obj = item as Record<string, unknown>;
              const url = asString(obj.url ?? obj.imageUrl);
              if (!url) return null;
              return {
                emoji: '📸',
                caption: asString(obj.caption, `Recuerdo #${idx + 1}`),
                bgColor: '#24355d',
                rotateDeg: idx % 2 === 0 ? -3 : 2,
                imageUrl: url,
              };
            }
            return null;
          })
          .filter((item): item is StoryMiniPolaroid => item !== null)
          .slice(0, 6)
      : [];

    const memoriesSlide: StorySlideData | null =
      rawPhotos.length > 0
        ? {
            kind: 'memories',
            bg: 'radial-gradient(circle at 50% 25%, #193b4d 0%, #0a1426 70%)',
            headingPrefix: 'Nuestros ',
            headingEmphasis: 'mejores recuerdos',
            text: asString(
              payload.photosIntro,
              'Algunos de los momentos que guardo con más cariño este año:'
            ),
            polaroids: rawPhotos,
          }
        : null;

    const defaultSlides: StorySlideData[] = [
      {
        kind: 'hero-number',
        bg: 'radial-gradient(circle at 50% 25%, #5c162b 0%, #190916 70%)',
        number: totalDays,
        headingPrefix: `${totalDays} puertas abiertas, `,
        headingEmphasis: 'una sola historia',
        text: asString(
          payload.introText,
          `Llegamos al gran cierre, ${recipient}. Cada puerta guardó un pedacito de cariño para ti.`
        ),
        emojis: '🎄 ✨ 🥂',
      },
      ...(memoriesSlide ? [memoriesSlide] : []),
      {
        kind: 'reasons',
        bg: 'radial-gradient(circle at 50% 25%, #184936 0%, #071913 70%)',
        headingPrefix: 'Lo que ',
        headingEmphasis: 'celebro de ti',
        reasons: asStringArray(payload.reasons, [
          '✨ Tu luz y tu energía en cada momento compartido.',
          '💛 La paz y la alegría que traes a mis días.',
          '🔥 Cada plan sencillo que contigo se vuelve inolvidable.',
        ]),
      },
      {
        kind: 'finale',
        bg: 'radial-gradient(circle at 50% 25%, #73182a 0%, #1c0812 75%)',
        emoji: '🎁',
        headingPrefix: '¡Feliz Navidad, ',
        headingEmphasis: `${recipient}!`,
        text: asString(
          payload.finaleMessage ?? payload.message,
          `Gracias por caminar conmigo este año. Con todo mi cariño, ${sender}.`
        ),
        confettiButtonLabel: '🎉 Lanzar más confeti',
      },
    ];

    const data: StoriesFinaleExperienceData = {
      type: 'stories',
      headerTag: asString(
        payload.headerTag,
        `✨ Día ${dayNumber} · Gran Final`
      ),
      slides: rawSlides && rawSlides.length > 0 ? rawSlides : defaultSlides,
    };

    return {
      thumb: '✨',
      shortLabel: asString(payload.shortLabel, 'Gran Final'),
      tag: `Día ${dayNumber} · Especial Navidad`,
      experience: data,
    };
  }

  // 'envelope' -> 'letter' (WaxLetterExperience)
  const fallbackBody = asString(
    payload.body ?? payload.message,
    `Hoy quise dejar esta carta guardada especialmente para ti, ${recipient}. Gracias por ser parte de mi vida.`
  );
  const data: WaxLetterExperienceData = {
    type: 'letter',
    title: asString(payload.title, 'Una carta guardada para hoy'),
    subtitle: asString(
      payload.subtitle,
      'Toca el sello de cera rojo para romperlo y leer tu carta.'
    ),
    envelopeNote: asString(payload.envelopeNote, `Solo para ${recipient}`),
    salutation: asString(payload.salutation, `Querida/o ${recipient},`),
    paragraphs: asStringArray(
      payload.paragraphs,
      fallbackBody.split(/\n+/).filter((line) => line.trim().length > 0)
    ),
    signature: asString(payload.signature, `Con todo mi cariño, ${sender} ✨`),
  };

  return {
    thumb: '💌',
    shortLabel: asString(payload.shortLabel, 'Carta Viva'),
    tag: `Día ${dayNumber} · Sello de cera`,
    experience: data,
  };
}

export interface MappedPublicCalendar {
  config: CalendarConfig;
  initialReactions: Record<number, DoorReaction>;
  serverNowEc: string;
  isPreview: boolean;
}

export function mapPublicCalendarToConfig(
  response: Extract<GetPublicCalendarResponse, { found: true }>
): MappedPublicCalendar {
  const { calendar: meta, days, server_now_ec, is_preview } = response;
  const duration: CalendarDuration = meta.total_days === 12 ? 12 : 24;
  const layoutSource = duration === 24 ? BENTO_LAYOUT_24 : BENTO_LAYOUT_12;
  const dayMap = new Map<number, PublicCalendarDayRow>(
    days.map((d) => [d.day_number, d])
  );

  const initialReactions: Record<number, DoorReaction> = {};

  const doors: CalendarDoor[] = layoutSource.map((slot) => {
    const row = dayMap.get(slot.day);
    const isUnlocked = Boolean(row?.is_unlocked && row.payload !== null && row.experience_type);

    if (row && (row.reaction_emoji || row.reaction_note)) {
      const time = row.updated_at
        ? new Date(row.updated_at).toLocaleTimeString('es-EC', {
            hour: '2-digit',
            minute: '2-digit',
          })
        : 'Guardado';
      initialReactions[slot.day] = {
        emoji: row.reaction_emoji ?? '❤️',
        message: row.reaction_note ?? '',
        time,
      };
    }

    const layout = {
      w: slot.w,
      h: slot.h,
      c6: slot.c6,
      r6: slot.r6,
      c4: slot.c4,
      r4: slot.r4,
      variant: slot.variant,
    };

    if (!isUnlocked || !row || !row.payload || !row.experience_type) {
      return {
        day: slot.day,
        unlocked: false,
        unlockDate: row?.unlock_date,
        thumb: '✨',
        shortLabel: `Día ${slot.day}`,
        tag: `Día ${slot.day} · Próximamente`,
        isSpecialFinale: slot.day === duration,
        layout,
        experience: { type: 'locked' },
      };
    }

    const mapped = mapPayloadToExperience(
      slot.day,
      duration,
      row.unlock_date,
      row.experience_type,
      row.payload,
      meta
    );

    return {
      day: slot.day,
      unlocked: true,
      unlockDate: row.unlock_date,
      thumb: mapped.thumb,
      shortLabel: mapped.shortLabel,
      tag: mapped.tag,
      isSpecialFinale: slot.day === duration,
      layout,
      experience: mapped.experience,
    };
  });

  const year = Number(meta.start_date?.slice(0, 4)) || new Date().getFullYear();

  const config: CalendarConfig = {
    id: meta.id,
    slug: meta.slug,
    brandName: `${duration} Puertas Vivas`,
    brandBadge: is_preview ? 'Vista Previa' : 'Edición Real',
    duration,
    year,
    timezoneLabel: 'UTC-5 Hora Ecuador',
    defaultTheme: dbThemeToUiTheme(meta.theme),
    door24Style: meta.door24_style,
    startDate: meta.start_date,
    recipientName: meta.recipient_name,
    senderName: meta.sender_name,
    unboxingEyebrow: `De parte de ${meta.sender_name}`,
    unboxingTitlePrefix: `Para ${meta.recipient_name} · `,
    unboxingTitleEmphasis: `Diciembre ${year}`,
    unboxingSubtitle: `${duration} días de recuerdos, música, cartas y sorpresas interactivas creadas especialmente para ti.`,
    unboxingRecipient: `Para ${meta.recipient_name}`,
    unboxingInnerTitle: `¡Hola, ${meta.recipient_name}!`,
    unboxingInnerSubtitle: `Tus ${duration} puertas te esperan`,
    heroTitlePrefix: `El calendario de ${meta.recipient_name}, `,
    heroTitleEmphasis: 'vivo en cada puerta',
    heroSubtitle: `Un regalo de ${meta.sender_name}. Cada día a las 00:00 (hora Ecuador) se desbloquea una nueva experiencia táctil.`,
    doors,
  };

  return {
    config,
    initialReactions,
    serverNowEc: server_now_ec,
    isPreview: is_preview,
  };
}

/* ==========================================================================
   WRAPPERS TIPADOS PARA LAS 7 FUNCIONES RPC
   ========================================================================== */

function requireSupabase() {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error(
      'SUPABASE_NOT_CONFIGURED: Configura VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY en .env'
    );
  }
  return supabase;
}

export async function createDraftCalendar(
  input: CreateDraftCalendarInput
): Promise<CreateDraftCalendarResult> {
  const client = requireSupabase();
  const { data, error } = await client.rpc('create_draft_calendar', {
    p_recipient_name: input.recipientName,
    p_sender_name: input.senderName,
    p_total_days: input.totalDays,
    p_theme: input.theme ?? 'gala',
    p_plan_type:
      input.planType ?? (input.totalDays === 12 ? 'standard_12' : 'standard_24'),
  });

  if (error) throw new Error(error.message);
  return data as CreateDraftCalendarResult;
}

export async function getPublicCalendar(
  slug: string,
  pin?: string | null,
  editToken?: string | null
): Promise<GetPublicCalendarResponse> {
  const client = requireSupabase();
  const { data, error } = await client.rpc('get_public_calendar', {
    p_slug: slug,
    p_pin: pin ?? null,
    p_edit_token: editToken ?? null,
  });

  if (error) throw new Error(error.message);
  return data as GetPublicCalendarResponse;
}

export async function getCalendarForEdit(
  editToken: string
): Promise<GetCalendarForEditResponse> {
  const client = requireSupabase();
  const { data, error } = await client.rpc('get_calendar_for_edit', {
    p_edit_token: editToken,
  });

  if (error) throw new Error(error.message);
  return data as GetCalendarForEditResponse;
}

export async function saveCalendarDay(
  input: SaveCalendarDayInput
): Promise<SaveCalendarDayResult> {
  const client = requireSupabase();
  const { data, error } = await client.rpc('save_calendar_day', {
    p_edit_token: input.editToken,
    p_day_number: input.dayNumber,
    p_experience_type: input.experienceType,
    p_payload: input.payload,
  });

  if (error) throw new Error(error.message);
  return data as SaveCalendarDayResult;
}

export async function updateCalendarMeta(
  input: UpdateCalendarMetaInput
): Promise<Record<string, unknown>> {
  const client = requireSupabase();
  const { data, error } = await client.rpc('update_calendar_meta', {
    p_edit_token: input.editToken,
    p_recipient_name: input.recipientName,
    p_sender_name: input.senderName,
    p_theme: input.theme,
    p_door24_style: input.door24Style,
    p_start_date: input.startDate,
    p_pin_code: input.pinCode ?? null,
  });

  if (error) throw new Error(error.message);
  return data as Record<string, unknown>;
}

export async function reactToDay(
  slug: string,
  dayNumber: number,
  emoji?: string | null,
  note?: string | null
): Promise<ReactToDayResult> {
  const client = requireSupabase();
  const { data, error } = await client.rpc('react_to_day', {
    p_slug: slug,
    p_day_number: dayNumber,
    p_emoji: emoji ?? null,
    p_note: note ?? null,
  });

  if (error) throw new Error(error.message);
  return data as ReactToDayResult;
}

export async function adminSetStatus(
  calendarId: string,
  status: DbCalendarStatus
): Promise<AdminSetStatusResult> {
  const client = requireSupabase();
  const { data, error } = await client.rpc('admin_set_status', {
    p_calendar_id: calendarId,
    p_status: status,
  });

  if (error) throw new Error(error.message);
  return data as AdminSetStatusResult;
}

export async function adminListCalendars(
  search = ''
): Promise<AdminCalendarListItem[]> {
  const client = requireSupabase();
  const { data, error } = await client.rpc('admin_list_calendars', {
    p_search: search,
  });

  if (error) throw new Error(error.message);
  return Array.isArray(data) ? (data as AdminCalendarListItem[]) : [];
}

/**
 * Comprime una imagen en el navegador a WebP (max 1080px, calidad 0.75)
 * y la sube al bucket público `calendar-media` en Supabase Storage.
 */
export async function uploadCalendarImage(
  calendarId: string,
  dayNumber: number,
  file: File
): Promise<string> {
  const client = requireSupabase();

  const compressedBlob = await imageCompression(file, {
    maxWidthOrHeight: 1080,
    initialQuality: 0.75,
    fileType: 'image/webp',
    maxSizeMB: 1.8,
    useWebWorker: true,
  });

  const path = `${calendarId}/day-${dayNumber}-${Date.now()}.webp`;

  const { error: uploadError } = await client.storage
    .from('calendar-media')
    .upload(path, compressedBlob, {
      contentType: 'image/webp',
      cacheControl: '31536000',
      upsert: true,
    });

  if (uploadError) {
    throw new Error(uploadError.message);
  }

  const { data } = client.storage.from('calendar-media').getPublicUrl(path);
  return data.publicUrl;
}
