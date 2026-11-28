export type CalendarThemeId = 'noche' | 'clasica' | 'bosque';

export type DbCalendarTheme = 'gala' | 'regalo' | 'polo';
export type DbCalendarStatus = 'draft' | 'published';
export type DbPlanType = 'standard_24' | 'custom_24' | 'business';
export type DbDoor24Style = 'lazo' | 'dorada' | 'doble';
export type DbExperienceType =
  | 'polaroid'
  | 'scratch'
  | 'vinyl'
  | 'envelope'
  | 'stories';

export type CalendarDuration = 24;

export interface DayReactionEntry {
  emoji: string;
  note: string;
  created_at: string;
}

export type DoorVariant = 'a' | 'b' | 'c' | 'd';

export interface ThemeOption {
  id: CalendarThemeId;
  label: string;
  swatchColor: string;
}

export interface BentoLayoutSlot {
  w: 1 | 2;
  h: 1 | 2;
  c6: number;
  r6: number;
  c4: number;
  r4: number;
  variant: DoorVariant;
}

export interface PolaroidExperienceData {
  type: 'polaroid';
  title: string;
  subtitle: string;
  captionRevealed: string;
  stampDate: string;
  handwriting: string;
  memoryNumber: string;
  signature: string;
  /** Opcional para Fase 2 (Supabase Storage); si se omite se usa la ilustración nocturna SVG */
  imageUrl?: string;
}

export interface ScratchExperienceData {
  type: 'scratch';
  title: string;
  subtitle: string;
  kicker: string;
  prize: string;
  footnote: string;
  foilSubtitle: string;
  whatsappMessage: string;
  whatsappPhone?: string;
}

export interface VinylExperienceData {
  type: 'vinyl';
  title: string;
  subtitle: string;
  labelTop: string;
  labelBottom: string;
  phrases: string[];
  spotifyUrl: string;
}

export interface WaxLetterExperienceData {
  type: 'letter';
  title: string;
  subtitle: string;
  envelopeNote: string;
  salutation: string;
  paragraphs: string[];
  signature: string;
}

export interface StoryMiniPolaroid {
  emoji: string;
  caption: string;
  bgColor: string;
  rotateDeg: number;
  imageUrl?: string;
}

export type StorySlideData =
  | {
      kind: 'hero-number';
      bg: string;
      number: number;
      headingPrefix: string;
      headingEmphasis: string;
      text: string;
      emojis: string;
    }
  | {
      kind: 'memories';
      bg: string;
      headingPrefix: string;
      headingEmphasis: string;
      text: string;
      polaroids: StoryMiniPolaroid[];
    }
  | {
      kind: 'reasons';
      bg: string;
      headingPrefix: string;
      headingEmphasis: string;
      reasons: string[];
    }
  | {
      kind: 'finale';
      bg: string;
      emoji: string;
      headingPrefix: string;
      headingEmphasis: string;
      text: string;
      confettiButtonLabel: string;
    };

export interface StoriesFinaleExperienceData {
  type: 'stories';
  headerTag: string;
  slides: StorySlideData[];
}

export interface LockedExperienceData {
  type: 'locked';
}

export type DoorExperience =
  | PolaroidExperienceData
  | ScratchExperienceData
  | VinylExperienceData
  | WaxLetterExperienceData
  | StoriesFinaleExperienceData
  | LockedExperienceData;

export interface CalendarDoor {
  day: number;
  unlocked: boolean;
  /** Fecha de desbloqueo YYYY-MM-DD en hora Ecuador (UTC-5) para calendarios reales */
  unlockDate?: string;
  thumb: string;
  shortLabel: string;
  tag: string;
  isSpecialFinale?: boolean;
  layout: BentoLayoutSlot;
  experience: DoorExperience;
}

export interface CalendarConfig {
  id: string;
  slug: string;
  brandName: string;
  brandBadge: string;
  duration: CalendarDuration;
  year: number;
  timezoneLabel: string;
  defaultTheme: CalendarThemeId;
  door24Style?: DbDoor24Style;
  startDate?: string;
  recipientName?: string;
  senderName?: string;
  unboxingEyebrow: string;
  unboxingTitlePrefix: string;
  unboxingTitleEmphasis: string;
  unboxingSubtitle: string;
  unboxingRecipient: string;
  unboxingInnerTitle: string;
  unboxingInnerSubtitle: string;
  heroTitlePrefix: string;
  heroTitleEmphasis: string;
  heroSubtitle: string;
  doors: CalendarDoor[];
}

export interface DoorReaction {
  emoji: string;
  message: string;
  time: string;
}

export interface CalendarProgressState {
  openedDays: number[];
  reactions: Record<number, DoorReaction>;
}
