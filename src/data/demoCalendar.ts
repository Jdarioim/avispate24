import type {
  BentoLayoutSlot,
  CalendarConfig,
  CalendarDoor,
  CalendarDuration,
  DoorExperience,
  ThemeOption,
} from '../types/calendar';

export const THEME_OPTIONS: readonly ThemeOption[] = [
  { id: 'noche', label: 'Noche Dorada', swatchColor: '#0c1324' },
  { id: 'clasica', label: 'Navidad Clásica', swatchColor: '#7c172b' },
  { id: 'bosque', label: 'Bosque Esmeralda', swatchColor: '#164937' },
];

export const REACTION_EMOJIS = ['🥹', '❤️', '😂', '🔥'] as const;

/* ==========================================================================
   EXPERIENCIAS INTERACTIVAS REUTILIZABLES (FASE 1 DEMO -> FASE 2 SUPABASE)
   ========================================================================== */

const POLAROID_DAY_1: DoorExperience = {
  type: 'polaroid',
  title: 'Un recuerdo que cobra luz',
  subtitle: 'Espera a que se revele o frótala, luego tócala para leer el reverso.',
  captionRevealed: 'Nuestra noche de café ☕✨',
  stampDate: '01 · DIC · 2026',
  handwriting:
    '“El día que nos quedamos hablando hasta que cerraron la cafetería... Y desde entonces no he querido irme de ninguna conversación contigo.”',
  memoryNumber: 'Recuerdo #1',
  signature: 'Con todo mi cariño ✨',
};

const SCRATCH_DAY_2: DoorExperience = {
  type: 'scratch',
  title: '¡Raspa y descubre tu vale!',
  subtitle: 'Frota la lámina dorada con el dedo o el mouse para revelar tu premio.',
  kicker: '★ VALE POR ★',
  prize: 'Una cena sorpresa donde tú elijas + postre sin mirar la cuenta',
  footnote: 'Válido todo el año · Sin excusas 🍷🍰',
  foilSubtitle: 'Sorpresa del 2 de diciembre',
  whatsappMessage:
    '¡Acabo de abrir el Día 2 de mi calendario de adviento y reclamo mi vale! 🍽️✨ Vale por una cena sorpresa donde yo elija + postre sin mirar la cuenta 😋',
};

const VINYL_DAY_3: DoorExperience = {
  type: 'vinyl',
  title: 'Lado A · Nuestra Canción',
  subtitle: 'Presiona Play para bajar la aguja y escuchar tu dedicatoria musical.',
  labelTop: 'DIC · 26',
  labelBottom: '33⅓ RPM',
  phrases: [
    '“Cada vez que suena esta melodía, pienso en tus abrazos...”',
    '“Gracias por hacer de este año mi canción favorita 🎶”',
    '“Sube el volumen: este momento es solo para nosotros dos ✨”',
    '“Contigo hasta el tráfico de diciembre se siente bonito ❤️”',
  ],
  spotifyUrl: 'https://open.spotify.com/search/navidad%20romantica%20acustica',
};

const WAX_LETTER_DAY_4: DoorExperience = {
  type: 'letter',
  title: 'Una carta guardada para hoy',
  subtitle: 'Toca el sello de cera rojo para romperlo y leer tu carta.',
  envelopeNote: 'Solo para tus ojos',
  salutation: 'Mi persona favorita,',
  paragraphs: [
    'A veces el día a día pasa tan rápido que se me olvida detenerme y decirte lo mucho que significas para mí.',
    'Gracias por tu risa contagiosa, por escucharme incluso cuando hablo de más y por hacer que los días grises se sientan como hogar.',
    'Si algún día dudas de lo increíble que eres, vuelve a abrir esta puerta #4 y recuérdalo: elegirte es mi parte favorita de cada año.',
  ],
  signature: 'Siempre tuyo ✨',
};

function createFinaleStories(totalDays: CalendarDuration): DoorExperience {
  return {
    type: 'stories',
    headerTag: `✨ Día ${totalDays} · Gran Final`,
    slides: [
      {
        kind: 'hero-number',
        bg: 'radial-gradient(circle at 50% 25%, #5c162b 0%, #190916 70%)',
        number: totalDays,
        headingPrefix: `${totalDays} puertas abiertas, `,
        headingEmphasis: 'un solo corazón',
        text: 'Llegamos al gran cierre. Cada día de este diciembre guardó un pedacito de nuestra historia.',
        emojis: '🎄 ✨ 🥂',
      },
      {
        kind: 'memories',
        bg: 'radial-gradient(circle at 50% 25%, #193b4d 0%, #0a1426 70%)',
        headingPrefix: 'Nuestros ',
        headingEmphasis: 'mejores recuerdos',
        text: 'Si tuviera que resumir este año en 3 fotos mentales contigo:',
        polaroids: [
          { emoji: '☕', caption: 'Cafés largos', bgColor: '#24355d', rotateDeg: -4 },
          { emoji: '✈️', caption: 'Escapadas', bgColor: '#6e1d34', rotateDeg: 2 },
          { emoji: '😂', caption: 'Mil risas', bgColor: '#174736', rotateDeg: -2 },
        ],
      },
      {
        kind: 'reasons',
        bg: 'radial-gradient(circle at 50% 25%, #184936 0%, #071913 70%)',
        headingPrefix: '3 cosas que ',
        headingEmphasis: 'amo de ti',
        reasons: [
          '✨ La forma en la que iluminas cualquier lugar al que llegas.',
          '💛 Tu paciencia y la paz que siento cuando estamos juntos.',
          '🔥 Cómo conviertes un plan sencillo en mi recuerdo favorito.',
        ],
      },
      {
        kind: 'finale',
        bg: 'radial-gradient(circle at 50% 25%, #73182a 0%, #1c0812 75%)',
        emoji: '🎁',
        headingPrefix: '¡Feliz Navidad, ',
        headingEmphasis: 'mi regalo favorito!',
        text: 'Gracias por caminar conmigo este 2026. Lo mejor de mi año no estuvo debajo del árbol, estuvo a mi lado todo el tiempo. ¡Por un 2027 lleno de nuevas aventuras!',
        confettiButtonLabel: '🎉 Lanzar más confeti',
      },
    ],
  };
}

/* ==========================================================================
   LAYOUTS BENTO EXACTOS SIN HUECOS (4 COLS MÓVIL / 6 COLS DESKTOP)
   ========================================================================== */

export interface RawLayoutItem extends BentoLayoutSlot {
  day: number;
  special?: boolean;
}

export const BENTO_LAYOUT_24: readonly RawLayoutItem[] = [
  { day: 7,  w: 1, h: 1, c6: 1, r6: 1, c4: 3, r4: 1, variant: 'c' },
  { day: 15, w: 1, h: 1, c6: 2, r6: 1, c4: 4, r4: 1, variant: 'b' },
  { day: 1,  w: 2, h: 1, c6: 3, r6: 1, c4: 1, r4: 1, variant: 'a' },
  { day: 22, w: 1, h: 1, c6: 5, r6: 1, c4: 3, r4: 2, variant: 'd' },
  { day: 10, w: 1, h: 1, c6: 6, r6: 1, c4: 4, r4: 2, variant: 'c' },
  { day: 24, w: 2, h: 2, c6: 1, r6: 2, c4: 1, r4: 2, variant: 'a', special: true },
  { day: 4,  w: 1, h: 1, c6: 3, r6: 2, c4: 4, r4: 3, variant: 'd' },
  { day: 13, w: 1, h: 2, c6: 4, r6: 2, c4: 3, r4: 3, variant: 'b' },
  { day: 9,  w: 2, h: 1, c6: 5, r6: 2, c4: 1, r4: 4, variant: 'a' },
  { day: 20, w: 1, h: 1, c6: 3, r6: 3, c4: 4, r4: 4, variant: 'c' },
  { day: 18, w: 1, h: 1, c6: 5, r6: 3, c4: 1, r4: 5, variant: 'd' },
  { day: 2,  w: 1, h: 1, c6: 6, r6: 3, c4: 2, r4: 5, variant: 'b' },
  { day: 5,  w: 1, h: 1, c6: 1, r6: 4, c4: 2, r4: 6, variant: 'b' },
  { day: 16, w: 1, h: 1, c6: 2, r6: 4, c4: 3, r4: 6, variant: 'd' },
  { day: 11, w: 2, h: 1, c6: 3, r6: 4, c4: 3, r4: 5, variant: 'a' },
  { day: 3,  w: 1, h: 2, c6: 5, r6: 4, c4: 1, r4: 6, variant: 'c' },
  { day: 23, w: 1, h: 1, c6: 6, r6: 4, c4: 4, r4: 6, variant: 'a' },
  { day: 19, w: 1, h: 2, c6: 1, r6: 5, c4: 2, r4: 7, variant: 'a' },
  { day: 8,  w: 1, h: 1, c6: 2, r6: 5, c4: 3, r4: 7, variant: 'c' },
  { day: 14, w: 1, h: 1, c6: 3, r6: 5, c4: 1, r4: 8, variant: 'b' },
  { day: 12, w: 1, h: 1, c6: 4, r6: 5, c4: 3, r4: 8, variant: 'd' },
  { day: 21, w: 1, h: 2, c6: 6, r6: 5, c4: 4, r4: 7, variant: 'b' },
  { day: 17, w: 2, h: 1, c6: 2, r6: 6, c4: 1, r4: 9, variant: 'd' },
  { day: 6,  w: 2, h: 1, c6: 4, r6: 6, c4: 3, r4: 9, variant: 'a' },
];

/**
 * Matriz Bento 12 días (24 celdas exactas sin huecos):
 * - Móvil: 4 columnas × 6 filas
 * - Desktop: 6 columnas × 4 filas
 */
export const BENTO_LAYOUT_12: readonly RawLayoutItem[] = [
  { day: 12, w: 2, h: 2, c6: 1, r6: 1, c4: 1, r4: 2, variant: 'a', special: true },
  { day: 1,  w: 2, h: 1, c6: 3, r6: 1, c4: 1, r4: 1, variant: 'a' },
  { day: 7,  w: 2, h: 1, c6: 5, r6: 1, c4: 3, r4: 1, variant: 'c' },
  { day: 4,  w: 1, h: 1, c6: 3, r6: 2, c4: 4, r4: 2, variant: 'd' },
  { day: 3,  w: 1, h: 2, c6: 4, r6: 2, c4: 3, r4: 2, variant: 'c' },
  { day: 9,  w: 2, h: 1, c6: 5, r6: 2, c4: 1, r4: 4, variant: 'b' },
  { day: 5,  w: 1, h: 2, c6: 1, r6: 3, c4: 1, r4: 5, variant: 'b' },
  { day: 8,  w: 1, h: 2, c6: 2, r6: 3, c4: 2, r4: 5, variant: 'd' },
  { day: 2,  w: 1, h: 1, c6: 3, r6: 3, c4: 4, r4: 3, variant: 'b' },
  { day: 10, w: 1, h: 2, c6: 5, r6: 3, c4: 3, r4: 5, variant: 'c' },
  { day: 11, w: 1, h: 2, c6: 6, r6: 3, c4: 4, r4: 5, variant: 'a' },
  { day: 6,  w: 2, h: 1, c6: 3, r6: 4, c4: 3, r4: 4, variant: 'd' },
];

function buildDoor(item: RawLayoutItem, duration: CalendarDuration): CalendarDoor {
  const layout: BentoLayoutSlot = {
    w: item.w,
    h: item.h,
    c6: item.c6,
    r6: item.r6,
    c4: item.c4,
    r4: item.r4,
    variant: item.variant,
  };

  if (item.day === 1) {
    return {
      day: 1,
      unlocked: true,
      thumb: '📸',
      shortLabel: 'Polaroid 3D',
      tag: 'Día 1 · Recuerdo revelable',
      layout,
      experience: POLAROID_DAY_1,
    };
  }
  if (item.day === 2) {
    return {
      day: 2,
      unlocked: true,
      thumb: '🎟️',
      shortLabel: 'Raspa y Gana',
      tag: 'Día 2 · Cupón sorpresa',
      layout,
      experience: SCRATCH_DAY_2,
    };
  }
  if (item.day === 3) {
    return {
      day: 3,
      unlocked: true,
      thumb: '💿',
      shortLabel: 'Nuestro Vinilo',
      tag: 'Día 3 · Canción dedicada',
      layout,
      experience: VINYL_DAY_3,
    };
  }
  if (item.day === 4) {
    return {
      day: 4,
      unlocked: true,
      thumb: '💌',
      shortLabel: 'Carta Viva',
      tag: 'Día 4 · Sello de cera',
      layout,
      experience: WAX_LETTER_DAY_4,
    };
  }
  if (item.day === duration) {
    return {
      day: duration,
      unlocked: true,
      thumb: '✨',
      shortLabel: 'Gran Final',
      tag: `Día ${duration} · Especial Navidad`,
      isSpecialFinale: true,
      layout,
      experience: createFinaleStories(duration),
    };
  }

  return {
    day: item.day,
    unlocked: false,
    thumb: '✨',
    shortLabel: `Día ${item.day}`,
    tag: `Día ${item.day} · Próximamente`,
    layout,
    experience: { type: 'locked' },
  };
}

export function createDemoCalendar(duration: CalendarDuration): CalendarConfig {
  const layoutSource = duration === 24 ? BENTO_LAYOUT_24 : BENTO_LAYOUT_12;
  return {
    id: `demo-calendar-${duration}`,
    slug: `para-ti-diciembre-2026-${duration}`,
    brandName: `${duration} Puertas Vivas`,
    brandBadge: 'Demo EC',
    duration,
    year: 2026,
    timezoneLabel: 'UTC-5 Hora Ecuador',
    defaultTheme: 'noche',
    unboxingEyebrow: 'Un regalo hecho solo para ti',
    unboxingTitlePrefix: 'Para ti · ',
    unboxingTitleEmphasis: 'Diciembre 2026',
    unboxingSubtitle: `${duration} días de recuerdos, música, cartas y sorpresas interactivas que cobran vida al tocarlas.`,
    unboxingRecipient: 'Para mi persona favorita',
    unboxingInnerTitle: '¡Feliz Diciembre!',
    unboxingInnerSubtitle: `Tus ${duration} puertas te esperan`,
    heroTitlePrefix: 'Tu calendario de diciembre, ',
    heroTitleEmphasis: 'vivo en cada puerta',
    heroSubtitle:
      'Cada día desbloquea una experiencia táctil distinta. Al abrirlas, tu tablero se convierte en un mural de recuerdos y reacciones.',
    doors: layoutSource.map((item) => buildDoor(item, duration)),
  };
}

export const DEMO_CALENDARS: Record<CalendarDuration, CalendarConfig> = {
  24: createDemoCalendar(24),
  12: createDemoCalendar(12),
};
