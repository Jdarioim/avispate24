import type {
  CalendarDuration,
  DbCalendarTheme,
  DbExperienceType,
} from '../types/calendar';

export type TemplateId = 'pareja' | 'familia' | 'infantil';

export interface TemplateDaySpec {
  experienceType: DbExperienceType;
  payload: Record<string, unknown>;
}

export interface CalendarTemplate {
  id: TemplateId;
  name: string;
  emoji: string;
  badge: string;
  description: string;
  recommendedTheme: DbCalendarTheme;
  previewHighlights: string[];
}

export const CALENDAR_TEMPLATES: readonly CalendarTemplate[] = [
  {
    id: 'pareja',
    name: 'Pareja Romántica',
    emoji: '❤️',
    badge: 'Más vendida',
    description:
      'Recuerdos Polaroid, vales Raspa y Gana para citas, canciones dedicadas y cartas selladas con cera.',
    recommendedTheme: 'gala',
    previewHighlights: [
      'Vale por cena sorpresa sin mirar la cuenta',
      'Nuestra canción en vinilo giratorio',
      'Cartas de gratitud y promesas para 2027',
    ],
  },
  {
    id: 'familia',
    name: 'Familia y Distancia',
    emoji: '🏠',
    badge: 'Ideal migrantes',
    description:
      'Diseñada para abrazar a mamá, papá o hermanos desde lejos (o en casa) con recetas, llamadas y nostalgia bonita.',
    recommendedTheme: 'regalo',
    previewHighlights: [
      'Vale por videollamada larga con chocolate caliente',
      'Recuerdos de navidades en familia y pristiños',
      'Gran Final con mensajes de unión para Nochebuena',
    ],
  },
  {
    id: 'infantil',
    name: 'Infantil Mágico',
    emoji: '🎅',
    badge: 'Para peques',
    description:
      'Misiones divertidas de diciembre, noche de pelis con canguil, villancicos y sorpresas del Polo Norte.',
    recommendedTheme: 'polo',
    previewHighlights: [
      'Vale por noche de películas navideñas y canguil',
      'Misión secreta: armar galletas o carta a Papá Noel',
      'Gran Final mágico listo para la mañana de Navidad',
    ],
  },
];

/* ==========================================================================
   IDEAS CONCRETAS PARA LA LANDING ("¿No sabes qué poner?")
   ========================================================================== */

export interface LandingIdeaTab {
  id: 'pareja' | 'familia' | 'infantil' | 'amigos';
  label: string;
  emoji: string;
  ideas: {
    experience: string;
    title: string;
    example: string;
  }[];
}

export const LANDING_IDEAS_TABS: readonly LandingIdeaTab[] = [
  {
    id: 'pareja',
    label: 'Pareja',
    emoji: '❤️',
    ideas: [
      {
        experience: '📸 Polaroid 3D',
        title: 'Foto de su primera salida',
        example: 'Sube una foto de ese día y escribe detrás lo primero que pensaste al verle.',
      },
      {
        experience: '🎟️ Raspa y Gana',
        title: 'Vale por cena o café sorpresa',
        example: '“Vale por una noche de sushi o café en tu lugar favorito, yo invito todo.”',
      },
      {
        experience: '💿 Vinilo Musical',
        title: 'La canción que siempre te recuerda a él/ella',
        example: 'Pega el link de Spotify o YouTube con 3 frases de por qué esa letra es suya.',
      },
      {
        experience: '💌 Carta con Sello',
        title: '5 cosas que admiro de ti este año',
        example: 'Una carta íntima que se abre rompiendo el sello rojo de cera.',
      },
      {
        experience: '🎟️ Raspa y Gana',
        title: 'Escapada de fin de semana',
        example: '“Vale por un roadtrip a la playa, Baños o la sierra en enero.”',
      },
      {
        experience: '✨ Gran Final Día 24',
        title: 'Resumen del año estilo Stories',
        example: 'Hasta 6 fotos favoritas de 2026 con mensaje de Nochebuena y lluvia de confeti.',
      },
    ],
  },
  {
    id: 'familia',
    label: 'Familia y distancia',
    emoji: '✈️',
    ideas: [
      {
        experience: '📸 Polaroid 3D',
        title: 'Foto antigua de Navidad en familia',
        example: 'Ese recuerdo de infancia con una nota emotiva en el reverso manuscrito.',
      },
      {
        experience: '🎟️ Raspa y Gana',
        title: 'Videollamada con chocolate caliente',
        example: '“Vale por 1 hora de videollamada sin apuros, cada uno con su taza caliente.”',
      },
      {
        experience: '💌 Carta con Sello',
        title: 'Gracias por todo, mamá / papá',
        example: 'Las palabras que a veces cuesta decir en persona, guardadas para abrir con calma.',
      },
      {
        experience: '💿 Vinilo Musical',
        title: 'El villancico o pasillo clásico de la casa',
        example: 'La canción que nunca falta cuando arman el pesebre o preparan la cena.',
      },
      {
        experience: '🎟️ Raspa y Gana',
        title: 'Vale por almuerzo casero o pristiños',
        example: '“Yo preparo (o invito) los pristiños con miel y el chocolate de este domingo.”',
      },
      {
        experience: '✨ Gran Final Día 24',
        title: 'Collage familiar 2026',
        example: 'Reúne 6 fotos de los mejores momentos del año aunque estén en distintos países.',
      },
    ],
  },
  {
    id: 'infantil',
    label: 'Infantil',
    emoji: '🧸',
    ideas: [
      {
        experience: '🎟️ Raspa y Gana',
        title: 'Noche de película navideña + canguil',
        example: '“¡Ganaste elegir la película de hoy con montaña de canguil y cobijas!”',
      },
      {
        experience: '💌 Carta con Sello',
        title: 'Mensaje secreto desde el Polo Norte',
        example: 'Un sobre sellado felicitándole por haberse portado increíble este año.',
      },
      {
        experience: '📸 Polaroid 3D',
        title: 'Foto de su logro favorito del año',
        example: 'Su primer gol, un dibujo o un viaje en familia con dedicatoria detrás.',
      },
      {
        experience: '💿 Vinilo Musical',
        title: 'Baile de villancicos en la sala',
        example: 'Pega un link de YouTube con su canción navideña favorita para bailar hoy.',
      },
      {
        experience: '🎟️ Raspa y Gana',
        title: 'Vale por helado o tarde de galletas',
        example: '“Hoy toca hornear galletas navideñas o ir por tu helado favorito.”',
      },
      {
        experience: '✨ Gran Final Día 24',
        title: '¡Llegó la Nochebuena!',
        example: 'Fotos divertidas del año y pista final para buscar su regalo bajo el árbol.',
      },
    ],
  },
  {
    id: 'amigos',
    label: 'Amigos',
    emoji: '🥂',
    ideas: [
      {
        experience: '📸 Polaroid 3D',
        title: 'La foto más épica (o graciosa) del grupo',
        example: 'Esa anécdota que siempre cuentan en cada reunión.',
      },
      {
        experience: '🎟️ Raspa y Gana',
        title: 'Vale por café o bolón el fin de semana',
        example: '“Te debo un desayuno de bolón con café pasado, tú pones el día.”',
      },
      {
        experience: '💿 Vinilo Musical',
        title: 'Himno oficial de nuestra amistad',
        example: 'Esa canción que siempre cantan a todo pulmón en el carro.',
      },
      {
        experience: '💌 Carta con Sello',
        title: 'Gracias por estar siempre',
        example: 'Un mensaje sincero recordándole por qué es de las mejores personas en tu vida.',
      },
      {
        experience: '🎟️ Raspa y Gana',
        title: 'Noche de juegos o karaoke',
        example: '“Vale por una noche de juegos de mesa, pizza y cero hablar de trabajo.”',
      },
      {
        experience: '✨ Gran Final Día 24',
        title: 'Recap de amistad 2026',
        example: 'Las 6 mejores fotos juntos y brindis por todo lo que viene en 2027.',
      },
    ],
  },
];

/* ==========================================================================
   BANCO DE IDEAS RÁPIDAS PARA EL BOTÓN "💡 Idea rápida" DEL EDITOR
   ========================================================================== */

export interface QuickIdea {
  experienceType: DbExperienceType;
  label: string;
  payload: Record<string, unknown>;
}

export const QUICK_IDEAS_BY_EXPERIENCE: Record<DbExperienceType, readonly QuickIdea[]> = {
  polaroid: [
    {
      experienceType: 'polaroid',
      label: 'Noche de café',
      payload: {
        title: 'Un recuerdo que siempre me saca una sonrisa',
        captionRevealed: 'Ese día tan nuestro ☕✨',
        handwriting:
          'Cada vez que veo esta foto vuelvo a sentir lo bonito que es compartir la vida contigo.',
      },
    },
    {
      experienceType: 'polaroid',
      label: 'Viaje o paseo inolvidable',
      payload: {
        title: 'Escapada favorita del año',
        captionRevealed: 'Donde fuimos súper felices 🌄',
        handwriting:
          'Prometo que este 2027 vamos a llenar el álbum con muchas más aventuras como esta.',
      },
    },
    {
      experienceType: 'polaroid',
      label: 'Risa espontánea',
      payload: {
        title: 'Mi foto favorita tuya',
        captionRevealed: 'Tu sonrisa lo ilumina todo 💛',
        handwriting:
          'Quise guardar esta foto aquí porque me recuerda la paz y alegría que traes a mis días.',
      },
    },
  ],
  scratch: [
    {
      experienceType: 'scratch',
      label: 'Cena o café sorpresa',
      payload: {
        title: '¡Raspa y descubre tu vale!',
        kicker: '★ VALE POR ★',
        prize: 'Una cena o café en tu lugar favorito + postre sin mirar la cuenta 🍽️🍰',
        footnote: 'Válido cuando tú digas · Sin excusas ✨',
      },
    },
    {
      experienceType: 'scratch',
      label: 'Desayuno de domingo',
      payload: {
        title: '¡Tienes un premio delicioso!',
        kicker: '★ CUPÓN ESPECIAL ★',
        prize: 'Desayuno sorpresa (bolón, café pasado o lo que se te antoje) ☕🥐',
        footnote: 'Canjeable cualquier fin de semana ✨',
      },
    },
    {
      experienceType: 'scratch',
      label: 'Noche de películas',
      payload: {
        title: '¡Raspa tu plan de hoy!',
        kicker: '★ PLAN GARANTIZADO ★',
        prize: 'Maratón de tus películas favoritas con canguil, snacks y cero celulares 🎬🍿',
        footnote: 'Tú eliges la peli y la hora ✨',
      },
    },
    {
      experienceType: 'scratch',
      label: 'Masaje o tarde relax',
      payload: {
        title: '¡Te ganaste un respiro!',
        kicker: '★ VALE RELAX ★',
        prize: '30 minutos de masaje relajante o tarde libre de pendientes ✨💆',
        footnote: 'Te lo mereces por todo tu esfuerzo este año',
      },
    },
  ],
  vinyl: [
    {
      experienceType: 'vinyl',
      label: 'Canción que me recuerda a ti',
      payload: {
        title: 'Lado A · Pensando en ti',
        phrases: [
          '“Cada vez que suena esta canción, sonrío sin darme cuenta ✨”',
          '“Sube el volumen: esta melodía tiene tu nombre 🎶”',
          '“Gracias por ponerle tan buena música a mi año ❤️”',
        ],
        spotifyUrl: 'https://open.spotify.com/search/acustico%20romantico',
      },
    },
    {
      experienceType: 'vinyl',
      label: 'Clásico navideño acogedor',
      payload: {
        title: 'Lado B · Espíritu de Diciembre',
        phrases: [
          '“Diciembre se siente más bonito cuando suena esta canción 🎄”',
          '“Prepárate algo calentito y dale play ✨”',
          '“Un abrazo musical enviado especialmente para ti 💛”',
        ],
        spotifyUrl: 'https://open.spotify.com/search/christmas%20jazz%20cozy',
      },
    },
  ],
  envelope: [
    {
      experienceType: 'envelope',
      label: 'Carta de gratitud',
      payload: {
        title: 'Una carta guardada para hoy',
        envelopeNote: 'Ábrela con calma',
        salutation: 'Para alguien muy especial,',
        body: 'A veces los días pasan tan rápido que olvido detenerme y decirte lo agradecido que estoy de tenerte en mi vida.\n\nGracias por tu cariño, tus consejos y por hacer que los momentos sencillos se vuelvan inolvidables.\n\nOjalá este diciembre te devuelva multiplicada toda la luz que regalas.',
      },
    },
    {
      experienceType: 'envelope',
      label: 'Recordatorio bonito',
      payload: {
        title: 'Lee esto cuando necesites un abrazo',
        envelopeNote: 'Solo para ti',
        salutation: 'Hola tú,',
        body: 'Solo quería recordarte lo increíble que eres y lo orgulloso que me siento de todo lo que lograste este año.\n\nIncluso en los días difíciles supiste salir adelante. Aquí siempre tienes un lugar seguro y alguien que te celebra.',
      },
    },
  ],
  stories: [
    {
      experienceType: 'stories',
      label: 'Gran cierre navideño',
      payload: {
        headerTag: '✨ Gran Final · Navidad',
        introText:
          'Llegamos a la última puerta. Cada día de este calendario guardó un pedacito de todo el cariño que siento por ti.',
        reasons: [
          '✨ Tu luz y la alegría que contagias a todos.',
          '💛 Cada conversación y risa compartida este año.',
          '🎄 El regalo enorme que es caminar juntos hacia el nuevo año.',
        ],
        finaleMessage:
          '¡Feliz Navidad! Lo mejor de mi año no estuvo debajo del árbol, estuvo contigo. ¡Vamos por un año nuevo increíble!',
      },
    },
  ],
};

/* ==========================================================================
   GENERADOR DE 12 O 24 DÍAS COMPLETOS POR PLANTILLA
   ========================================================================== */

interface RawTemplateDay {
  experienceType: DbExperienceType;
  payload: Record<string, unknown>;
}

function getParejaDays(recipient: string, sender: string): RawTemplateDay[] {
  return [
    {
      experienceType: 'polaroid',
      payload: {
        title: 'Empezamos nuestro diciembre',
        captionRevealed: `Día 1 contigo, ${recipient} ☕✨`,
        handwriting: `Quise abrir este calendario recordando por qué me haces tan feliz cada día. Prepárate para sorpresas todo diciembre.`,
        signature: `Con amor, ${sender} ❤️`,
        _filled: true,
      },
    },
    {
      experienceType: 'scratch',
      payload: {
        title: '¡Tu primer vale secreto!',
        kicker: '★ VALE POR ★',
        prize: 'Una cita por café o helado en tu lugar favorito ☕🍨',
        footnote: 'Válido esta misma semana · Sin excusas ✨',
        _filled: true,
      },
    },
    {
      experienceType: 'vinyl',
      payload: {
        title: 'Lado A · Nuestra Canción',
        phrases: [
          `“Cada vez que suena esta melodía pienso en ti, ${recipient} 🎶”`,
          '“Contigo hasta el tráfico de diciembre se siente bonito ❤️”',
          `“Gracias por ser mi persona favorita · ${sender} ✨”`,
        ],
        spotifyUrl: 'https://open.spotify.com/search/canciones%20romanticas%20acusticas',
        _filled: true,
      },
    },
    {
      experienceType: 'envelope',
      payload: {
        title: '3 cosas que amo de tu sonrisa',
        envelopeNote: `Solo para ${recipient}`,
        salutation: `Mi amor ${recipient},`,
        body: `A veces el día pasa demasiado rápido y no te digo lo suficiente cuánto te admiro.\n\nMe encanta cómo iluminas cualquier lugar, tu sentido del humor y la paz que siento cuando estamos juntos.\n\nElegirte es mi parte favorita de cada año.`,
        signature: `Siempre tuyo, ${sender} ✨`,
        _filled: true,
      },
    },
    {
      experienceType: 'polaroid',
      payload: {
        title: 'Un recuerdo favorito del año',
        captionRevealed: 'Momentos que guardo en el corazón 📸',
        handwriting: 'Sube aquí una foto nuestra de este año (puedes cambiarla en el editor cuando quieras).',
        signature: `${sender} 💛`,
        _filled: true,
      },
    },
    {
      experienceType: 'scratch',
      payload: {
        title: '¡Raspa tu plan de fin de semana!',
        kicker: '★ PLAN DE CITA ★',
        prize: 'Noche de películas + canguil + tu snack favorito sin ver el celular 🎬🍿',
        footnote: 'Tú eliges la peli · Yo preparo todo',
        _filled: true,
      },
    },
    {
      experienceType: 'envelope',
      payload: {
        title: 'Lo que más agradecí de ti este año',
        envelopeNote: 'Ábrela despacio',
        salutation: `Querida/o ${recipient},`,
        body: 'Gracias por estar conmigo en los días buenos y sobre todo en los días pesados.\n\nTener tu mano cerca hace que cualquier reto se sienta más ligero.',
        signature: `Con todo mi cariño, ${sender}`,
        _filled: true,
      },
    },
    {
      experienceType: 'vinyl',
      payload: {
        title: 'Lado B · Para bailar en la sala',
        phrases: [
          '“Sube el volumen y regálame un baile lento hoy 💃🕺”',
          '“No necesitamos pista, solo estar juntos ✨”',
        ],
        spotifyUrl: 'https://open.spotify.com/search/boleros%20romanticos',
        _filled: true,
      },
    },
    {
      experienceType: 'scratch',
      payload: {
        title: '¡Vale gourmet!',
        kicker: '★ VALE POR ★',
        prize: 'Desayuno de domingo servido con amor (bolón, café o pancakes) 🥞☕',
        footnote: 'Canjeable cualquier mañana libre',
        _filled: true,
      },
    },
    {
      experienceType: 'polaroid',
      payload: {
        title: 'Nuestro lugar feliz',
        captionRevealed: 'Volveremos pronto ✨',
        handwriting: 'No importa el destino: mi lugar favorito siempre es donde estás tú.',
        signature: `${sender} ❤️`,
        _filled: true,
      },
    },
    {
      experienceType: 'envelope',
      payload: {
        title: 'Una promesa para el próximo año',
        envelopeNote: 'Promesa 2027',
        salutation: `Para ${recipient},`,
        body: 'Te prometo más tiempo de calidad, más escapadas improvisadas, más risas hasta tarde y seguir cuidando lo bonito que construimos juntos.',
        signature: `Con amor, ${sender} ✨`,
        _filled: true,
      },
    },
    {
      experienceType: 'scratch',
      payload: {
        title: '¡Raspa tu premio relax!',
        kicker: '★ SPA EN CASA ★',
        prize: '30 minutos de masaje relajante con música suave 💆✨',
        footnote: 'Válido hoy o cuando llegues cansado/a',
        _filled: true,
      },
    },
    {
      experienceType: 'vinyl',
      payload: {
        title: 'Soundtrack de carretera',
        phrases: [
          '“Para cantarla a todo pulmón en nuestro próximo viaje 🚗🎶”',
          '“Cada kilómetro contigo vale oro ✨”',
        ],
        spotifyUrl: 'https://open.spotify.com/search/roadtrip%20espanol',
        _filled: true,
      },
    },
    {
      experienceType: 'polaroid',
      payload: {
        title: 'La risa que más amo',
        captionRevealed: 'Mi sonido favorito 😂❤️',
        handwriting: 'Si alguna vez tienes un día gris, recuerda lo feliz que me haces solo con sonreír.',
        signature: `${sender}`,
        _filled: true,
      },
    },
    {
      experienceType: 'scratch',
      payload: {
        title: '¡Antojo concedido!',
        kicker: '★ ANTOJO LIBRE ★',
        prize: 'Postre sorpresa o tu dulce navideño favorito hoy mismo 🍰🍫',
        footnote: 'Pide tu deseo por WhatsApp ✨',
        _filled: true,
      },
    },
    {
      experienceType: 'envelope',
      payload: {
        title: '5 pequeños detalles tuyos que noto',
        envelopeNote: 'Pequeños detalles',
        salutation: `Hola ${recipient},`,
        body: 'Noto cuando te emocionas hablando de algo que te gusta, cuando cuidas a los tuyos y cuando me miras con complicidad.\n\nEsos detalles silenciosos me enamoran todos los días.',
        signature: `Tuyo/a, ${sender}`,
        _filled: true,
      },
    },
    {
      experienceType: 'polaroid',
      payload: {
        title: 'Luces de diciembre',
        captionRevealed: 'Brillas más que la ciudad ✨🎄',
        handwriting: 'Qué suerte la mía de caminar otra Navidad tomado/a de tu mano.',
        signature: `${sender} 💛`,
        _filled: true,
      },
    },
    {
      experienceType: 'vinyl',
      payload: {
        title: 'Melodía acogedora de Navidad',
        phrases: [
          '“Chocolate caliente, luces encendidas y tú a mi lado ☕🎄”',
          '“Esta Navidad tiene nuestra mejor banda sonora ✨”',
        ],
        spotifyUrl: 'https://open.spotify.com/search/christmas%20jazz',
        _filled: true,
      },
    },
    {
      experienceType: 'scratch',
      payload: {
        title: '¡Cena especial sin mirar la cuenta!',
        kicker: '★ GRAN CITA ★',
        prize: 'Cena romántica donde tú elijas + brindis por nuestro año 🍷🍽️',
        footnote: 'Tú eliges fecha y restaurante ✨',
        _filled: true,
      },
    },
    {
      experienceType: 'envelope',
      payload: {
        title: 'Si pudiera volver a elegirte...',
        envelopeNote: 'Desde el corazón',
        salutation: `Mi ${recipient},`,
        body: 'Si volviera a empezar este año desde cero, te volvería a elegir exactamente igual, sin dudar ni un segundo.\n\nGracias por ser hogar.',
        signature: `Con todo mi amor, ${sender} ❤️`,
        _filled: true,
      },
    },
    {
      experienceType: 'polaroid',
      payload: {
        title: 'Casi llegamos a Navidad',
        captionRevealed: 'Faltan 3 días 🎁✨',
        handwriting: 'Guarda aquí una de tus fotos favoritas del año antes de llegar al gran cierre.',
        signature: `${sender}`,
        _filled: true,
      },
    },
    {
      experienceType: 'scratch',
      payload: {
        title: '¡Aventura 2027!',
        kicker: '★ ESCAPADA ★',
        prize: 'Un paseo de fin de semana a un lugar nuevo que elijamos juntos 🌄✈️',
        footnote: 'Primer plan oficial del próximo año ✨',
        _filled: true,
      },
    },
    {
      experienceType: 'envelope',
      payload: {
        title: 'Víspera de Nochebuena',
        envelopeNote: 'Mañana es el gran día',
        salutation: `Amor mío ${recipient},`,
        body: 'Mañana abrimos la última puerta. Antes de Navidad solo quería agradecerte por haber hecho de este año el más especial.',
        signature: `Nos vemos mañana · ${sender} 🎄`,
        _filled: true,
      },
    },
  ];
}

function getFamiliaDays(recipient: string, sender: string): RawTemplateDay[] {
  return [
    {
      experienceType: 'envelope',
      payload: {
        title: '¡Bienvenido diciembre en familia!',
        envelopeNote: `Para ${recipient}`,
        salutation: `Querida/o ${recipient},`,
        body: `Aunque a veces los kilómetros o la rutina nos mantengan ocupados, quise preparar este calendario para acompañarte cada mañana de diciembre.\n\nCada puerta guarda un abrazo de parte de ${sender}.`,
        signature: `Con todo mi cariño, ${sender} 🎄`,
        _filled: true,
      },
    },
    {
      experienceType: 'polaroid',
      payload: {
        title: 'Recuerdo de casa',
        captionRevealed: 'Donde siempre somos felices 🏠💛',
        handwriting: 'Nada se compara con el calor de nuestra familia y las risas alrededor de la mesa.',
        signature: `${sender} ✨`,
        _filled: true,
      },
    },
    {
      experienceType: 'scratch',
      payload: {
        title: '¡Vale de tiempo juntos!',
        kicker: '★ VALE FAMILIAR ★',
        prize: 'Videollamada o visita larga con chocolate caliente y cero apuros ☕💛',
        footnote: 'Tú pones el día y la hora ✨',
        _filled: true,
      },
    },
    {
      experienceType: 'vinyl',
      payload: {
        title: 'El villancico clásico de la casa',
        phrases: [
          '“La música que nos transporta directo a la Navidad en casa 🎶”',
          `“Un abrazo musical gigante para ti, ${recipient} 🎄”`,
        ],
        spotifyUrl: 'https://open.spotify.com/search/villancicos%20ecuador',
        _filled: true,
      },
    },
    {
      experienceType: 'envelope',
      payload: {
        title: 'Gracias por tus consejos',
        envelopeNote: 'Gratitud',
        salutation: `Querida/o ${recipient},`,
        body: 'Gracias por enseñarme con el ejemplo, por escucharme siempre y por creer en mí incluso cuando dudo.\n\nLlevo tu cariño a donde voy.',
        signature: `Te quiero muchísimo, ${sender}`,
        _filled: true,
      },
    },
    {
      experienceType: 'scratch',
      payload: {
        title: '¡Antojo tradicional!',
        kicker: '★ VALE DULCE ★',
        prize: 'Pristiños con miel, buñuelos o tu postre navideño favorito 🍯☕',
        footnote: 'Tradición ecuatoriana infaltable en diciembre',
        _filled: true,
      },
    },
    {
      experienceType: 'polaroid',
      payload: {
        title: 'Una Navidad que no olvido',
        captionRevealed: 'Nuestros recuerdos valen oro 📸',
        handwriting: 'Puedes subir aquí una foto familiar antigua o de nuestra última reunión.',
        signature: `${sender} ❤️`,
        _filled: true,
      },
    },
    {
      experienceType: 'vinyl',
      payload: {
        title: 'Música que huele a hogar',
        phrases: [
          '“Esta canción siempre me hace pensar en nuestra mesa navideña 🎶”',
          '“La distancia nunca apaga lo que nos une ✨”',
        ],
        spotifyUrl: 'https://open.spotify.com/search/musica%20navidena%20clasica',
        _filled: true,
      },
    },
    {
      experienceType: 'envelope',
      payload: {
        title: 'Lo que más admiro de ti',
        envelopeNote: 'Con orgullo',
        salutation: `Para ${recipient},`,
        body: 'Admiro tu fuerza, tu generosidad y la forma en la que siempre encuentras palabras de aliento para todos.\n\nQué bendición tenerte en mi vida.',
        signature: `Con amor, ${sender} 💛`,
        _filled: true,
      },
    },
    {
      experienceType: 'scratch',
      payload: {
        title: '¡Almuerzo especial!',
        kicker: '★ VALE POR ★',
        prize: 'Almuerzo o cena especial invitada/preparada por mí en nuestra próxima reunión 🍽️✨',
        footnote: 'Con sobremesa larga incluida',
        _filled: true,
      },
    },
    {
      experienceType: 'polaroid',
      payload: {
        title: 'Risas en familia',
        captionRevealed: 'El mejor regalo de todos 😂❤️',
        handwriting: 'No hay nada más bonito que escucharnos reír juntos por las anécdotas de siempre.',
        signature: `${sender}`,
        _filled: true,
      },
    },
    {
      experienceType: 'envelope',
      payload: {
        title: 'Un abrazo a través de la pantalla',
        envelopeNote: 'Abrazo virtual',
        salutation: `Hola ${recipient},`,
        body: 'Si hoy estás cansado/a, cierra los ojos un segundo y recibe este abrazo fuerte. Te pienso mucho y deseo que tengas una semana llena de paz.',
        signature: `Siempre cerca, ${sender} ✨`,
        _filled: true,
      },
    },
    {
      experienceType: 'vinyl',
      payload: {
        title: 'Melodía para el cafecito de la tarde',
        phrases: [
          '“Pausa de 5 minutos para respirar y disfrutar tu café ☕🎶”',
          '“Te mando energía bonita desde aquí 💛”',
        ],
        spotifyUrl: 'https://open.spotify.com/search/cafe%20acustico%20tranquilo',
        _filled: true,
      },
    },
    {
      experienceType: 'scratch',
      payload: {
        title: '¡Vale sorpresa!',
        kicker: '★ DETALLE ESPECIAL ★',
        prize: 'Un regalito o detalle enviado/entregado pensado solo en tu gusto 🎁✨',
        footnote: 'Canjeable en diciembre',
        _filled: true,
      },
    },
    {
      experienceType: 'polaroid',
      payload: {
        title: 'Pequeños grandes momentos',
        captionRevealed: 'Gracias por este año 2026 ✨',
        handwriting: 'Cada foto contigo es un tesoro que algún día volveremos a ver con aún más cariño.',
        signature: `${sender}`,
        _filled: true,
      },
    },
    {
      experienceType: 'envelope',
      payload: {
        title: 'Comienza la Novena',
        envelopeNote: '16 de diciembre',
        salutation: `Querida/o ${recipient},`,
        body: 'Empiezan los días más cálidos de diciembre. Que en tu casa nunca falten salud, unión, buena comida y motivos para agradecer.',
        signature: `Con todo mi cariño, ${sender} 🎄`,
        _filled: true,
      },
    },
    {
      experienceType: 'scratch',
      payload: {
        title: '¡Tarde de cine o álbumes!',
        kicker: '★ PLAN EN FAMILIA ★',
        prize: 'Tarde viendo fotos antiguas y recordando nuestras mejores historias 📸☕',
        footnote: 'Incluye risas aseguradas',
        _filled: true,
      },
    },
    {
      experienceType: 'vinyl',
      payload: {
        title: 'Canción de agradecimiento',
        phrases: [
          '“Gracias por ser raíz y refugio siempre 💛”',
          '“Por muchos diciembres más celebrando juntos 🎄”',
        ],
        spotifyUrl: 'https://open.spotify.com/search/gracias%20familia%20acustico',
        _filled: true,
      },
    },
    {
      experienceType: 'polaroid',
      payload: {
        title: 'Casi llega Nochebuena',
        captionRevealed: 'Luces, cariño y hogar ✨',
        handwriting: 'Ya casi abrimos la gran puerta final. Gracias por disfrutar cada día de este calendario.',
        signature: `${sender}`,
        _filled: true,
      },
    },
    {
      experienceType: 'envelope',
      payload: {
        title: 'Mis deseos para tu 2027',
        envelopeNote: 'Buenos deseos',
        salutation: `Querida/o ${recipient},`,
        body: 'Deseo que el próximo año te regale salud, tranquilidad, sueños cumplidos y muchos abrazos reales juntos.',
        signature: `Te quiero mucho, ${sender} ✨`,
        _filled: true,
      },
    },
    {
      experienceType: 'scratch',
      payload: {
        title: '¡Vale de ayuda total!',
        kicker: '★ COMODÍN ★',
        prize: 'Un día libre de pendientes: yo me encargo de ese trámite o favor que necesites ✨',
        footnote: 'Válido todo el año 2027',
        _filled: true,
      },
    },
    {
      experienceType: 'polaroid',
      payload: {
        title: 'Cuenta regresiva',
        captionRevealed: 'Faltan 2 días para Navidad 🎄',
        handwriting: 'Nada supera el cariño de nuestra familia. ¡Qué bonito celebrar juntos!',
        signature: `${sender} 💛`,
        _filled: true,
      },
    },
    {
      experienceType: 'envelope',
      payload: {
        title: 'Víspera de Navidad',
        envelopeNote: 'Mañana celebramos',
        salutation: `Querida/o ${recipient},`,
        body: 'Mañana llega el gran cierre del calendario. Gracias por abrir cada puerta con tanta ilusión.',
        signature: `Un abrazo enorme, ${sender} 🎁`,
        _filled: true,
      },
    },
  ];
}

function getInfantilDays(recipient: string, sender: string): RawTemplateDay[] {
  return [
    {
      experienceType: 'envelope',
      payload: {
        title: '¡Mensaje mágico del Polo Norte!',
        envelopeNote: `Para ${recipient} 🎅`,
        salutation: `¡Hola, ${recipient}!`,
        body: `¡Ya empezó la cuenta regresiva más mágica del año!\n\nCada día se abrirá una nueva puerta con juegos, música y sorpresas preparadas con mucho amor por ${sender}.`,
        signature: `Con magia navideña, ${sender} ✨`,
        _filled: true,
      },
    },
    {
      experienceType: 'scratch',
      payload: {
        title: '¡Raspa tu misión divertida!',
        kicker: '★ PREMIO MÁGICO ★',
        prize: 'Noche de película navideña con montaña de canguil 🎬🍿',
        footnote: '¡Tú eliges qué peli vemos hoy!',
        _filled: true,
      },
    },
    {
      experienceType: 'vinyl',
      payload: {
        title: '¡Hora de bailar villancicos!',
        phrases: [
          `“¡A bailar por toda la sala, ${recipient}! 🕺🎄”`,
          '“Los duendes dicen que tienes los mejores pasos ✨”',
        ],
        spotifyUrl: 'https://open.spotify.com/search/villancicos%20infantiles',
        _filled: true,
      },
    },
    {
      experienceType: 'polaroid',
      payload: {
        title: '¡Tu foto de superestrella!',
        captionRevealed: `${recipient} brillando este año ⭐`,
        handwriting: 'Estamos súper orgullosos de todo lo que aprendiste y creciste este año.',
        signature: `Te amamos, ${sender} 💛`,
        _filled: true,
      },
    },
    {
      experienceType: 'scratch',
      payload: {
        title: '¡Vale delicioso!',
        kicker: '★ VALE POR ★',
        prize: 'Taza de chocolate caliente con marshmallows gigantes ☕🍫',
        footnote: 'Canjeable hoy en la tarde ✨',
        _filled: true,
      },
    },
    {
      experienceType: 'envelope',
      payload: {
        title: 'Misión secreta #1: Dibujo navideño',
        envelopeNote: 'Misión de duendes',
        salutation: `Agente ${recipient}:`,
        body: 'Tu misión de hoy es dibujar el reno más divertido del mundo y ponerle un nombre gracioso.\n\n¡Cuando termines lo pegamos cerca del árbol!',
        signature: `Cuartel de Navidad · ${sender} 🦌`,
        _filled: true,
      },
    },
    {
      experienceType: 'scratch',
      payload: {
        title: '¡Premio dulce!',
        kicker: '★ VALE POR ★',
        prize: 'Un helado de tu sabor favorito o postre especial 🍨✨',
        footnote: '¡Te lo ganaste por ser increíble!',
        _filled: true,
      },
    },
    {
      experienceType: 'polaroid',
      payload: {
        title: 'Aventura favorita',
        captionRevealed: '¡Qué día tan divertido! 🎉',
        handwriting: 'Sube aquí una foto de un paseo o juego inolvidable de este año.',
        signature: `${sender} ❤️`,
        _filled: true,
      },
    },
    {
      experienceType: 'vinyl',
      payload: {
        title: 'La canción de los renos',
        phrases: [
          '“Rodolfo el reno te manda un saludo gigante 🦌🎶”',
          '“¡Cántala súper fuerte hoy! ✨”',
        ],
        spotifyUrl: 'https://open.spotify.com/search/rodolfo%20el%20reno',
        _filled: true,
      },
    },
    {
      experienceType: 'scratch',
      payload: {
        title: '¡Tarde de chef!',
        kicker: '★ AVENTURA EN COCINA ★',
        prize: 'Decorar galletas navideñas o hacer cupcakes juntos 🍪🎄',
        footnote: 'Incluye probar el glaseado ✨',
        _filled: true,
      },
    },
    {
      experienceType: 'envelope',
      payload: {
        title: 'Hora de escribir la carta a Papá Noel',
        envelopeNote: 'Carta mágica',
        salutation: `Querida/o ${recipient},`,
        body: 'Hoy es el día perfecto para pensar en tus deseos de Navidad y agradecer por todas las cosas bonitas de este año.',
        signature: `Con amor, ${sender} 🎅`,
        _filled: true,
      },
    },
    {
      experienceType: 'scratch',
      payload: {
        title: '¡Fuerte de cobijas!',
        kicker: '★ PLAN SECRETO ★',
        prize: 'Construir un fuerte gigante con cobijas y linternas en la sala ⛺✨',
        footnote: 'Con cuento navideño incluido',
        _filled: true,
      },
    },
    {
      experienceType: 'polaroid',
      payload: {
        title: 'Tu sonrisa mágica',
        captionRevealed: 'Alegría pura 😊✨',
        handwriting: 'Tu alegría convierte nuestra casa en el lugar más bonito del mundo.',
        signature: `${sender} 💛`,
        _filled: true,
      },
    },
    {
      experienceType: 'vinyl',
      payload: {
        title: 'Música para armar adornos',
        phrases: [
          '“¡Pon play mientras miramos las luces del árbol! 🎄🎶”',
          '“Ya falta menos para Navidad ✨”',
        ],
        spotifyUrl: 'https://open.spotify.com/search/navidad%20alegre%20ninos',
        _filled: true,
      },
    },
    {
      experienceType: 'scratch',
      payload: {
        title: '¡Vale de juegos!',
        kicker: '★ HORA DE JUGAR ★',
        prize: '1 hora completa jugando a tu juego favorito sin interrupciones 🎲🎮',
        footnote: '¡Tú pones las reglas!',
        _filled: true,
      },
    },
    {
      experienceType: 'envelope',
      payload: {
        title: 'Misión secreta #2: Acto de bondad',
        envelopeNote: 'Superpoder navideño',
        salutation: `Súper ${recipient},`,
        body: 'El mejor superpoder de Navidad es hacer sonreír a alguien. Hoy regala un abrazo gigante o ayuda con algo bonito en casa.',
        signature: `¡Misión activada! · ${sender} 🌟`,
        _filled: true,
      },
    },
    {
      experienceType: 'polaroid',
      payload: {
        title: 'Recuerdo de luces',
        captionRevealed: 'Brillando juntos ✨🎄',
        handwriting: 'Cada Navidad contigo es una nueva aventura que guardamos para siempre.',
        signature: `${sender}`,
        _filled: true,
      },
    },
    {
      experienceType: 'scratch',
      payload: {
        title: '¡Paseo nocturno!',
        kicker: '★ AVENTURA ★',
        prize: 'Paseo especial a ver las luces navideñas de la ciudad ✨🚗',
        footnote: 'Con música navideña a todo volumen',
        _filled: true,
      },
    },
    {
      experienceType: 'vinyl',
      payload: {
        title: 'Cuento musical antes de dormir',
        phrases: [
          '“Melodía mágica para soñar con el trineo de Papá Noel 🛷✨”',
          '“¡Duerme rico, campeón/a! 🌙”',
        ],
        spotifyUrl: 'https://open.spotify.com/search/christmas%20lullaby',
        _filled: true,
      },
    },
    {
      experienceType: 'envelope',
      payload: {
        title: '¡Ya se escuchan los cascabeles!',
        envelopeNote: 'Faltan 4 días',
        salutation: `Hola ${recipient},`,
        body: 'Los renos ya están practicando para despegar. ¡Qué emoción! Sigue abriendo cada puerta porque lo mejor viene al final.',
        signature: `${sender} 🦌🔔`,
        _filled: true,
      },
    },
    {
      experienceType: 'scratch',
      payload: {
        title: '¡Vale de pijamada!',
        kicker: '★ NOCHE ESPECIAL ★',
        prize: 'Pijamada familiar con cuentos, juegos y desayuno rico al día siguiente 🌙🥞',
        footnote: '¡Aprobado por los duendes!',
        _filled: true,
      },
    },
    {
      experienceType: 'polaroid',
      payload: {
        title: 'Casi llegamos al gran día',
        captionRevealed: '¡Solo faltan 2 días! 🎁',
        handwriting: 'Gracias por llenar nuestra casa de juegos, risas y abrazos.',
        signature: `Te amamos, ${sender} ❤️`,
        _filled: true,
      },
    },
    {
      experienceType: 'envelope',
      payload: {
        title: '¡Mañana es Nochebuena!',
        envelopeNote: 'Última pista',
        salutation: `Querida/o ${recipient},`,
        body: 'Prepara tu pijama más cómoda porque mañana se abre la gran puerta mágica de Navidad. ¡Descansa temprano!',
        signature: `Con todo nuestro amor, ${sender} 🎄✨`,
        _filled: true,
      },
    },
  ];
}

function getFinaleSpec(
  templateId: TemplateId,
  duration: CalendarDuration,
  recipient: string,
  sender: string
): TemplateDaySpec {
  if (templateId === 'familia') {
    return {
      experienceType: 'stories',
      payload: {
        headerTag: `✨ Día ${duration} · Navidad en Familia`,
        introText: `Llegamos al gran día, ${recipient}. Cada puerta guardó un abrazo y un recuerdo de lo mucho que significas para nuestra familia.`,
        reasons: [
          '🏠 Tu cariño que siempre nos hace sentir en casa.',
          '💛 Cada consejo, risa y momento compartido este año.',
          '🎄 La bendición de tenernos y caminar juntos hacia el 2027.',
        ],
        finaleMessage: `¡Feliz Navidad, ${recipient}! Gracias por ser un pilar tan grande en mi vida. Te mando el abrazo más fuerte del mundo. — ${sender}`,
        _filled: true,
      },
    };
  }

  if (templateId === 'infantil') {
    return {
      experienceType: 'stories',
      payload: {
        headerTag: `🎅 Día ${duration} · ¡Llegó Navidad!`,
        introText: `¡Lo lograste, ${recipient}! Abriste todas las puertas mágicas hasta llegar a Nochebuena.`,
        reasons: [
          '⭐ Lo increíble y valiente que fuiste todo este año.',
          '😂 Todas las risas y juegos que compartimos juntos.',
          '🎁 ¡Eres nuestro regalo más bonito de toda la vida!',
        ],
        finaleMessage: `¡Feliz Navidad, ${recipient}! Que tu corazón esté siempre lleno de magia, juegos y sueños gigantes. Te amamos infinito. — ${sender}`,
        _filled: true,
      },
    };
  }

  return {
    experienceType: 'stories',
    payload: {
      headerTag: `✨ Día ${duration} · Gran Final`,
      introText: `Llegamos a la última puerta, ${recipient}. Cada día de este calendario guardó un pedacito de nuestra historia.`,
      reasons: [
        '✨ La forma en la que iluminas cualquier lugar al que llegas.',
        '💛 Tu paciencia y la paz que siento cuando estamos juntos.',
        '🔥 Cómo conviertes un plan sencillo en mi recuerdo favorito.',
      ],
      finaleMessage: `¡Feliz Navidad, ${recipient}! Lo mejor de mi año no estuvo debajo del árbol, estuvo a mi lado todo el tiempo. Con todo mi amor, ${sender}.`,
      _filled: true,
    },
  };
}

export function buildTemplateDays(
  templateId: TemplateId,
  duration: CalendarDuration,
  recipientName: string,
  senderName: string
): Array<{ dayNumber: number; experienceType: DbExperienceType; payload: Record<string, unknown> }> {
  const recipient = recipientName.trim() || 'ti';
  const sender = senderName.trim() || 'Alguien especial';

  const baseDays =
    templateId === 'familia'
      ? getFamiliaDays(recipient, sender)
      : templateId === 'infantil'
        ? getInfantilDays(recipient, sender)
        : getParejaDays(recipient, sender);

  const regularCount = duration - 1;
  const selectedRegular = baseDays.slice(0, regularCount).map((item, idx) => ({
    dayNumber: idx + 1,
    experienceType: item.experienceType,
    payload: item.payload,
  }));

  const finale = getFinaleSpec(templateId, duration, recipient, sender);

  return [
    ...selectedRegular,
    {
      dayNumber: duration,
      experienceType: finale.experienceType,
      payload: finale.payload,
    },
  ];
}
