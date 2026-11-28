import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from 'react';
import { Link, useParams } from 'react-router-dom';
import { ChristmasGarland } from '../components/atmosphere/ChristmasGarland';
import { SnowCanvas } from '../components/atmosphere/SnowCanvas';
import { Toast } from '../components/layout/Toast';
import { QrGiftCardModal } from '../components/QrGiftCardModal';
import { THEME_OPTIONS } from '../data/demoCalendar';
import { QUICK_IDEAS_BY_EXPERIENCE } from '../data/templates';
import { useToast } from '../hooks/useToast';
import { isSupabaseConfigured } from '../lib/supabase';
import {
  dbThemeToUiTheme,
  formatUnlockDateLongEs,
  getCalendarForEdit,
  isDayPayloadFilled,
  saveCalendarDay,
  uiThemeToDbTheme,
  updateCalendarMeta,
  uploadCalendarImage,
  type EditableCalendarDayRow,
  type EditableCalendarMeta,
} from '../services/calendarService';
import type {
  DbCalendarTheme,
  DbDoor24Style,
  DbExperienceType,
} from '../types/calendar';
import { upsertSavedDraft } from '../utils/draftsStorage';
import {
  buildWhatsAppUrl,
  PACK_OPTIONS,
  PAYMENT_DETAILS,
  type PackOption,
} from '../utils/envConfig';

type EditorTab = 'doors' | 'settings';

const EXPERIENCE_META: Record<
  DbExperienceType,
  { emoji: string; label: string; shortDesc: string }
> = {
  polaroid: {
    emoji: '📸',
    label: 'Polaroid 3D',
    shortDesc: 'Foto revelable + dedicatoria detrás',
  },
  scratch: {
    emoji: '🎟️',
    label: 'Raspa y Gana',
    shortDesc: 'Cupón o vale con reclamo WhatsApp',
  },
  vinyl: {
    emoji: '💿',
    label: 'Vinilo Musical',
    shortDesc: 'Canción Spotify/YouTube + frases',
  },
  envelope: {
    emoji: '💌',
    label: 'Carta con Sello',
    shortDesc: 'Sobre con sello de cera rompible',
  },
  stories: {
    emoji: '✨',
    label: 'Gran Final Stories',
    shortDesc: 'Hasta 6 fotos + cierre con confeti',
  },
};

const DOOR24_OPTIONS: readonly { id: DbDoor24Style; label: string; emoji: string }[] = [
  { id: 'lazo', label: 'Lazo Festivo', emoji: '🎀' },
  { id: 'dorada', label: 'Puerta Dorada', emoji: '✨' },
  { id: 'doble', label: 'Doble Hoja', emoji: '🚪' },
];

interface StoryPhotoItem {
  url: string;
  caption: string;
}

interface DayDraftForm {
  experienceType: DbExperienceType;
  title: string;
  // Polaroid
  imageUrl: string;
  captionRevealed: string;
  handwriting: string;
  signature: string;
  // Scratch
  kicker: string;
  prize: string;
  footnote: string;
  whatsappPhone: string;
  whatsappMessage: string;
  // Vinyl
  spotifyUrl: string;
  phrasesText: string;
  // Envelope
  envelopeNote: string;
  salutation: string;
  body: string;
  // Stories
  headerTag: string;
  introText: string;
  reasonsText: string;
  finaleMessage: string;
  photos: StoryPhotoItem[];
}

function asStr(val: unknown, fallback = ''): string {
  return typeof val === 'string' ? val : fallback;
}

function parsePhotosFromPayload(raw: unknown): StoryPhotoItem[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((item, idx): StoryPhotoItem | null => {
      if (typeof item === 'string' && item.trim()) {
        return { url: item.trim(), caption: `Recuerdo #${idx + 1}` };
      }
      if (item && typeof item === 'object') {
        const obj = item as Record<string, unknown>;
        const url = asStr(obj.url || obj.imageUrl).trim();
        if (!url) return null;
        return {
          url,
          caption: asStr(obj.caption, `Recuerdo #${idx + 1}`),
        };
      }
      return null;
    })
    .filter((item): item is StoryPhotoItem => item !== null)
    .slice(0, 6);
}

function buildDayDraftForm(
  day: EditableCalendarDayRow,
  meta: EditableCalendarMeta
): DayDraftForm {
  const p = day.payload ?? {};
  const phrasesArr = Array.isArray(p.phrases)
    ? p.phrases.filter((x): x is string => typeof x === 'string')
    : [];
  const paragraphsArr = Array.isArray(p.paragraphs)
    ? p.paragraphs.filter((x): x is string => typeof x === 'string')
    : [];
  const reasonsArr = Array.isArray(p.reasons)
    ? p.reasons.filter((x): x is string => typeof x === 'string')
    : [];

  return {
    experienceType: day.experience_type,
    title: asStr(p.title),
    imageUrl: asStr(p.imageUrl ?? p.image_url),
    captionRevealed: asStr(p.captionRevealed ?? p.caption),
    handwriting: asStr(p.handwriting ?? p.message ?? p.note),
    signature: asStr(p.signature, `Con cariño, ${meta.sender_name} ✨`),
    kicker: asStr(p.kicker, '★ VALE POR ★'),
    prize: asStr(p.prize ?? p.couponText ?? p.coupon_text),
    footnote: asStr(p.footnote, 'Válido todo el año · Sin excusas ✨'),
    whatsappPhone: asStr(p.whatsappPhone ?? p.whatsapp_phone),
    whatsappMessage: asStr(p.whatsappMessage ?? p.whatsapp_message),
    spotifyUrl: asStr(p.spotifyUrl ?? p.spotify_url ?? p.musicUrl ?? p.youtubeUrl),
    phrasesText:
      phrasesArr.length > 0
        ? phrasesArr.join('\n')
        : asStr(p.dedication ?? p.message),
    envelopeNote: asStr(p.envelopeNote, `Solo para ${meta.recipient_name}`),
    salutation: asStr(p.salutation, `Querida/o ${meta.recipient_name},`),
    body:
      asStr(p.body ?? p.message) ||
      (paragraphsArr.length > 0 ? paragraphsArr.join('\n\n') : ''),
    headerTag: asStr(p.headerTag, `✨ Día ${day.day_number} · Gran Final`),
    introText: asStr(p.introText),
    reasonsText: reasonsArr.join('\n'),
    finaleMessage: asStr(p.finaleMessage ?? p.message),
    photos: parsePhotosFromPayload(p.photos),
  };
}

function buildPayloadFromForm(form: DayDraftForm): Record<string, unknown> {
  const clean = (s: string) => s.trim();

  if (form.experienceType === 'polaroid') {
    return {
      _filled: true,
      title: clean(form.title),
      imageUrl: clean(form.imageUrl) || undefined,
      captionRevealed: clean(form.captionRevealed),
      handwriting: clean(form.handwriting),
      signature: clean(form.signature),
    };
  }

  if (form.experienceType === 'scratch') {
    return {
      _filled: true,
      title: clean(form.title),
      kicker: clean(form.kicker) || '★ VALE POR ★',
      prize: clean(form.prize),
      footnote: clean(form.footnote),
      whatsappPhone: clean(form.whatsappPhone).replace(/[^\d+]/g, '') || undefined,
      whatsappMessage: clean(form.whatsappMessage) || undefined,
    };
  }

  if (form.experienceType === 'vinyl') {
    const phrases = form.phrasesText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);
    return {
      _filled: true,
      title: clean(form.title),
      spotifyUrl: clean(form.spotifyUrl),
      phrases,
    };
  }

  if (form.experienceType === 'stories') {
    const reasons = form.reasonsText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);
    return {
      _filled: true,
      headerTag: clean(form.headerTag),
      introText: clean(form.introText),
      reasons,
      finaleMessage: clean(form.finaleMessage),
      photos: form.photos.slice(0, 6).map((item, idx) => ({
        url: item.url,
        caption: item.caption.trim() || `Recuerdo #${idx + 1}`,
      })),
    };
  }

  const paragraphs = form.body
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean);

  return {
    _filled: true,
    title: clean(form.title),
    envelopeNote: clean(form.envelopeNote),
    salutation: clean(form.salutation),
    body: clean(form.body),
    paragraphs,
    signature: clean(form.signature),
  };
}

export function EditorPage() {
  const { token = '' } = useParams<{ token: string }>();
  const { message: toastMsg, visible: toastVisible, showToast } = useToast();

  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [calendar, setCalendar] = useState<EditableCalendarMeta | null>(null);
  const [days, setDays] = useState<EditableCalendarDayRow[]>([]);

  const [activeTab, setActiveTab] = useState<EditorTab>('doors');

  // Formulario de Ajustes
  const [metaRecipient, setMetaRecipient] = useState('');
  const [metaSender, setMetaSender] = useState('');
  const [metaTheme, setMetaTheme] = useState<DbCalendarTheme>('gala');
  const [metaDoor24, setMetaDoor24] = useState<DbDoor24Style>('lazo');
  const [metaStartDate, setMetaStartDate] = useState('2026-12-01');
  const [metaPin, setMetaPin] = useState('');
  const [savingMeta, setSavingMeta] = useState(false);

  // Modal editor de puerta
  const [editingDay, setEditingDay] = useState<EditableCalendarDayRow | null>(null);
  const [dayForm, setDayForm] = useState<DayDraftForm | null>(null);
  const [savingDay, setSavingDay] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const ideaIndexRef = useRef<Record<string, number>>({});

  // Modal Activar / Pagar / Compartir + Tarjeta QR
  const [showPublishModal, setShowPublishModal] = useState(false);
  const [selectedPackId, setSelectedPackId] = useState<PackOption['id']>('pack1');
  const [qrImageError, setQrImageError] = useState(false);
  const [showQrCardModal, setShowQrCardModal] = useState(false);

  const loadCalendar = useCallback(async () => {
    if (!isSupabaseConfigured) {
      setLoading(false);
      setErrorMsg(
        'Configura VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY en .env para abrir el editor.'
      );
      return;
    }

    if (!token.trim()) {
      setLoading(false);
      setNotFound(true);
      return;
    }

    setLoading(true);
    setErrorMsg(null);
    setNotFound(false);

    try {
      const res = await getCalendarForEdit(token);
      if (!res.found) {
        setNotFound(true);
        return;
      }

      setCalendar(res.calendar);
      setDays(res.days);

      setMetaRecipient(res.calendar.recipient_name);
      setMetaSender(res.calendar.sender_name);
      setMetaTheme(res.calendar.theme);
      setMetaDoor24(res.calendar.door24_style);
      setMetaStartDate(res.calendar.start_date);
      setMetaPin(res.calendar.pin_code ?? '');

      document.documentElement.setAttribute(
        'data-theme',
        dbThemeToUiTheme(res.calendar.theme)
      );

      upsertSavedDraft({
        id: res.calendar.id,
        slug: res.calendar.slug,
        editToken: res.calendar.edit_token,
        orderCode: res.calendar.order_code,
        recipientName: res.calendar.recipient_name,
        senderName: res.calendar.sender_name,
        totalDays: res.calendar.total_days,
        theme: res.calendar.theme,
        status: res.calendar.status,
        updatedAt: new Date().toISOString(),
      });
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'No pudimos cargar tu calendario para editar.'
      );
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void loadCalendar();
  }, [loadCalendar]);

  const filledDaysCount = useMemo(
    () =>
      days.filter((d) => isDayPayloadFilled(d.experience_type, d.payload)).length,
    [days]
  );

  const reactionsCount = useMemo(
    () => days.filter((d) => Boolean(d.reaction_emoji || d.reaction_note)).length,
    [days]
  );

  const handleOpenDayEditor = (day: EditableCalendarDayRow) => {
    if (!calendar) return;
    setEditingDay(day);
    setDayForm(buildDayDraftForm(day, calendar));
  };

  const handleApplyQuickIdea = () => {
    if (!dayForm) return;
    const pool = QUICK_IDEAS_BY_EXPERIENCE[dayForm.experienceType] ?? [];
    if (pool.length === 0) return;

    const currentIdx = ideaIndexRef.current[dayForm.experienceType] ?? 0;
    const idea = pool[currentIdx % pool.length];
    ideaIndexRef.current[dayForm.experienceType] = currentIdx + 1;

    const p = idea.payload;
    setDayForm((prev) => {
      if (!prev) return prev;
      if (prev.experienceType === 'polaroid') {
        return {
          ...prev,
          title: asStr(p.title, prev.title),
          captionRevealed: asStr(p.captionRevealed, prev.captionRevealed),
          handwriting: asStr(p.handwriting, prev.handwriting),
        };
      }
      if (prev.experienceType === 'scratch') {
        return {
          ...prev,
          title: asStr(p.title, prev.title),
          kicker: asStr(p.kicker, prev.kicker),
          prize: asStr(p.prize, prev.prize),
          footnote: asStr(p.footnote, prev.footnote),
        };
      }
      if (prev.experienceType === 'vinyl') {
        const phrases = Array.isArray(p.phrases)
          ? p.phrases.filter((x): x is string => typeof x === 'string').join('\n')
          : prev.phrasesText;
        return {
          ...prev,
          title: asStr(p.title, prev.title),
          phrasesText: phrases,
          spotifyUrl: prev.spotifyUrl || asStr(p.spotifyUrl),
        };
      }
      if (prev.experienceType === 'stories') {
        const reasons = Array.isArray(p.reasons)
          ? p.reasons.filter((x): x is string => typeof x === 'string').join('\n')
          : prev.reasonsText;
        return {
          ...prev,
          headerTag: asStr(p.headerTag, prev.headerTag),
          introText: asStr(p.introText, prev.introText),
          reasonsText: reasons,
          finaleMessage: asStr(p.finaleMessage, prev.finaleMessage),
        };
      }
      return {
        ...prev,
        title: asStr(p.title, prev.title),
        envelopeNote: asStr(p.envelopeNote, prev.envelopeNote),
        salutation: asStr(p.salutation, prev.salutation),
        body: asStr(p.body, prev.body),
      };
    });

    showToast(`💡 Idea aplicada: ${idea.label}`);
  };

  const handleUploadPolaroidPhoto = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !calendar || !editingDay) return;

    setUploadingImage(true);
    try {
      const publicUrl = await uploadCalendarImage(
        calendar.id,
        editingDay.day_number,
        file
      );
      setDayForm((prev) => (prev ? { ...prev, imageUrl: publicUrl } : prev));
      showToast('📸 Foto comprimida y subida en WebP');
    } catch (err) {
      showToast(
        err instanceof Error
          ? `⚠️ Error subiendo foto: ${err.message}`
          : '⚠️ No se pudo subir la foto. Verifica el bucket calendar-media.'
      );
    } finally {
      setUploadingImage(false);
    }
  };

  const handleUploadStoryPhotos = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (files.length === 0 || !calendar || !editingDay || !dayForm) return;

    const remaining = Math.max(0, 6 - dayForm.photos.length);
    if (remaining === 0) {
      showToast('Máximo 6 fotos para el Gran Final.');
      return;
    }

    const toUpload = files.slice(0, remaining);
    setUploadingImage(true);
    try {
      const uploaded: StoryPhotoItem[] = [];
      for (const file of toUpload) {
        const url = await uploadCalendarImage(
          calendar.id,
          editingDay.day_number,
          file
        );
        uploaded.push({
          url,
          caption: `Recuerdo #${dayForm.photos.length + uploaded.length + 1}`,
        });
      }
      setDayForm((prev) =>
        prev
          ? { ...prev, photos: [...prev.photos, ...uploaded].slice(0, 6) }
          : prev
      );
      showToast(`✨ ${uploaded.length} foto(s) comprimidas y agregadas`);
    } catch (err) {
      showToast(
        err instanceof Error
          ? `⚠️ Error subiendo fotos: ${err.message}`
          : '⚠️ No se pudieron subir las fotos.'
      );
    } finally {
      setUploadingImage(false);
    }
  };

  const handleSaveDay = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingDay || !dayForm || !calendar) return;
    if (editingDay.is_locked_for_edit) return;

    setSavingDay(true);
    try {
      const payload = buildPayloadFromForm(dayForm);
      const saved = await saveCalendarDay({
        editToken: calendar.edit_token,
        dayNumber: editingDay.day_number,
        experienceType: dayForm.experienceType,
        payload,
      });

      setDays((prev) =>
        prev.map((row) =>
          row.day_number === editingDay.day_number
            ? {
                ...row,
                experience_type: saved.experience_type,
                payload: saved.payload,
                updated_at: saved.updated_at,
              }
            : row
        )
      );
      setEditingDay(null);
      setDayForm(null);
      showToast(`✅ Puerta #${editingDay.day_number} guardada`);
    } catch (err) {
      showToast(
        err instanceof Error ? `⚠️ ${err.message}` : '⚠️ Error al guardar la puerta'
      );
    } finally {
      setSavingDay(false);
    }
  };

  const handleSaveSettings = async (e: FormEvent) => {
    e.preventDefault();
    if (!calendar) return;

    const cleanPin = metaPin.replace(/\D/g, '').slice(0, 4);
    if (cleanPin.length > 0 && cleanPin.length < 4) {
      showToast('El PIN opcional debe tener exactamente 4 dígitos (o déjalo vacío).');
      return;
    }

    setSavingMeta(true);
    try {
      await updateCalendarMeta({
        editToken: calendar.edit_token,
        recipientName: metaRecipient.trim(),
        senderName: metaSender.trim(),
        theme: metaTheme,
        door24Style: metaDoor24,
        startDate: metaStartDate,
        pinCode: cleanPin || null,
      });

      document.documentElement.setAttribute('data-theme', dbThemeToUiTheme(metaTheme));
      showToast('✅ Ajustes guardados');
      await loadCalendar();
    } catch (err) {
      showToast(
        err instanceof Error ? `⚠️ ${err.message}` : '⚠️ No se pudieron guardar los ajustes'
      );
    } finally {
      setSavingMeta(false);
    }
  };

  const handleCopyText = async (text: string, feedback: string) => {
    try {
      await navigator.clipboard.writeText(text);
      showToast(feedback);
    } catch {
      showToast('No se pudo copiar automáticamente.');
    }
  };

  if (loading) {
    return (
      <>
        <SnowCanvas />
        <ChristmasGarland />
        <div className="relative z-10 flex min-h-screen items-center justify-center px-4 text-center">
          <div
            className="w-full max-w-[420px] rounded-[26px] p-8 backdrop-blur-md"
            style={{
              background: 'var(--surface-glass)',
              border: '1px solid var(--border-subtle)',
            }}
          >
            <div className="mb-3 text-[2.2rem]">✨</div>
            <h1 className="text-[1.4rem] font-medium" style={{ fontFamily: 'var(--font-serif)' }}>
              Abriendo tu editor privado...
            </h1>
          </div>
        </div>
      </>
    );
  }

  if (notFound || errorMsg || !calendar) {
    return (
      <>
        <SnowCanvas />
        <ChristmasGarland />
        <div className="relative z-10 flex min-h-screen items-center justify-center px-4 text-center">
          <div
            className="w-full max-w-[460px] rounded-[26px] p-8 backdrop-blur-md"
            style={{
              background: 'var(--surface-glass)',
              border: '1px solid var(--border-subtle)',
            }}
          >
            <div className="mb-3 text-[2.2rem]">{notFound ? '🔍' : '⚠️'}</div>
            <h1
              className="mb-2 text-[1.5rem] font-medium"
              style={{ fontFamily: 'var(--font-serif)' }}
            >
              {notFound
                ? 'No encontramos este borrador'
                : 'Ocurrió un error al cargar el editor'}
            </h1>
            <p className="mb-5 text-[0.88rem]" style={{ color: 'var(--text-secondary)' }}>
              {errorMsg ??
                'Verifica que el enlace privado de edición esté completo o crea un nuevo borrador gratis.'}
            </p>
            <Link to="/crear" className="primary-cta inline-flex no-underline">
              Crear nuevo calendario gratis →
            </Link>
          </div>
        </div>
      </>
    );
  }

  const editUrl = `${window.location.origin}/editar/${calendar.edit_token}`;
  const previewUrl = `/para/${calendar.slug}?preview=${calendar.edit_token}`;
  const publicUrl = `${window.location.origin}/para/${calendar.slug}`;
  const progressPct = Math.round((filledDaysCount / calendar.total_days) * 100);
  const selectedPack =
    PACK_OPTIONS.find((p) => p.id === selectedPackId) ?? PACK_OPTIONS[0];

  const saveSelfWhatsappUrl = buildWhatsAppUrl(
    `🎄 Mi enlace privado para seguir editando el calendario de ${calendar.recipient_name} (Código ${calendar.order_code}):\n${editUrl}`,
    ''
  );

  const paymentWhatsappUrl = buildWhatsAppUrl(
    `¡Hola! Quiero activar mi calendario de 24 Puertas Vivas 🎄\n` +
      `• Código de pedido: ${calendar.order_code}\n` +
      `• Pack elegido: ${selectedPack.name} (${selectedPack.price} USD)\n` +
      `• Para: ${calendar.recipient_name} (de ${calendar.sender_name})\n` +
      `• Borrador: ${editUrl}\n\n` +
      `Adjunto mi comprobante de pago (DeUna! / Transferencia) 👇`
  );

  const shareGiftWhatsappUrl = buildWhatsAppUrl(
    `🎄 ¡Te preparé un calendario de adviento interactivo solo para ti, ${calendar.recipient_name}! ✨\n` +
      `Cada día de diciembre se abrirá una nueva sorpresa aquí:\n${publicUrl}` +
      (calendar.pin_code ? `\n🔒 PIN secreto: ${calendar.pin_code}` : ''),
    ''
  );

  const availableTypesForDay: DbExperienceType[] =
    editingDay && editingDay.day_number === calendar.total_days
      ? ['stories', 'polaroid', 'scratch', 'vinyl', 'envelope']
      : ['polaroid', 'scratch', 'vinyl', 'envelope'];

  return (
    <>
      <SnowCanvas />
      <ChristmasGarland />

      <div className="relative z-10 mx-auto max-w-[980px] px-3.5 pt-8 pb-20 sm:px-5">
        {/* Barra superior fija / compacta mobile-first */}
        <header
          className="sticky top-2 z-30 mb-6 rounded-2xl p-3.5 shadow-[0_14px_40px_rgba(0,0,0,0.45)] backdrop-blur-xl sm:p-4"
          style={{
            background: 'var(--surface-glass)',
            border: '1px solid var(--border-strong)',
          }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[0.68rem] font-extrabold uppercase tracking-wider ${
                    calendar.status === 'published'
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40'
                      : 'bg-amber-500/20 text-amber-200 border border-amber-400/40'
                  }`}
                >
                  {calendar.status === 'published' ? '✓ Publicado' : 'Borrador'}
                </span>
                <span
                  className="font-mono text-[0.76rem] font-bold"
                  style={{ color: 'var(--accent-strong)' }}
                >
                  {calendar.order_code}
                </span>
              </div>
              <h1
                className="mt-1 truncate text-[1.15rem] font-semibold sm:text-[1.35rem]"
                style={{ fontFamily: 'var(--font-serif)' }}
              >
                Para {calendar.recipient_name}{' '}
                <span className="text-[0.84rem] font-normal" style={{ color: 'var(--text-secondary)' }}>
                  · {filledDaysCount} de {calendar.total_days} puertas listas
                </span>
              </h1>
            </div>

            <button
              type="button"
              onClick={() => setShowPublishModal(true)}
              className="primary-cta !px-4 !py-2.5 !text-[0.84rem]"
            >
              {calendar.status === 'published'
                ? '🎁 Compartir y QR'
                : '🚀 Activar y compartir'}
            </button>
          </div>

          {/* Barra de progreso */}
          <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{
                width: `${progressPct}%`,
                background: 'var(--door-24)',
              }}
            />
          </div>

          {/* Acciones rápidas secundarias */}
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <a
              href={previewUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="soft-btn !px-3 !py-1.5 !text-[0.76rem] no-underline"
            >
              👁️ Vista previa
            </a>
            <a
              href={saveSelfWhatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="soft-btn !px-3 !py-1.5 !text-[0.76rem] no-underline"
            >
              📲 Guardarme este link por WhatsApp
            </a>
            {calendar.status === 'published' && (
              <button
                type="button"
                onClick={() => setShowQrCardModal(true)}
                className="soft-btn is-accent !px-3 !py-1.5 !text-[0.76rem]"
              >
                🎄 Tarjeta QR
              </button>
            )}
            <Link
              to="/crear"
              className="ml-auto text-[0.75rem] underline opacity-75 hover:opacity-100"
              style={{ color: 'var(--text-secondary)' }}
            >
              + Nuevo calendario
            </Link>
          </div>
        </header>

        {/* Pestañas Puertas / Ajustes */}
        <div
          className="mb-5 grid grid-cols-2 gap-2 rounded-2xl p-1.5"
          style={{
            background: 'var(--surface-glass)',
            border: '1px solid var(--border-subtle)',
          }}
        >
          <button
            type="button"
            onClick={() => setActiveTab('doors')}
            className="rounded-xl py-2.5 text-[0.88rem] font-bold transition-all"
            style={
              activeTab === 'doors'
                ? {
                    background: 'var(--accent)',
                    color: 'var(--accent-contrast)',
                  }
                : { color: 'var(--text-secondary)' }
            }
          >
            🚪 Puertas ({filledDaysCount}/{calendar.total_days})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('settings')}
            className="rounded-xl py-2.5 text-[0.88rem] font-bold transition-all"
            style={
              activeTab === 'settings'
                ? {
                    background: 'var(--accent)',
                    color: 'var(--accent-contrast)',
                  }
                : { color: 'var(--text-secondary)' }
            }
          >
            ⚙️ Ajustes y PIN
          </button>
        </div>

        {/* PESTAÑA PUERTAS */}
        {activeTab === 'doors' && (
          <section>
            {reactionsCount > 0 && (
              <div
                className="mb-4 flex items-center justify-between rounded-2xl px-4 py-3 text-[0.84rem]"
                style={{
                  background: 'rgba(232,194,122,0.14)',
                  border: '1px solid var(--border-strong)',
                }}
              >
                <span>
                  💌 <strong>{calendar.recipient_name}</strong> ya dejó{' '}
                  <strong>{reactionsCount}</strong> reacción
                  {reactionsCount > 1 ? 'es' : ''} en las puertas abiertas.
                </span>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
              {days.map((day) => {
                const filled = isDayPayloadFilled(day.experience_type, day.payload);
                const expInfo = EXPERIENCE_META[day.experience_type];
                const isFinal = day.day_number === calendar.total_days;
                const hasReaction = Boolean(day.reaction_emoji || day.reaction_note);

                return (
                  <button
                    key={day.id}
                    type="button"
                    onClick={() => handleOpenDayEditor(day)}
                    className="group relative flex flex-col justify-between rounded-2xl p-3.5 text-left transition-all hover:-translate-y-0.5"
                    style={{
                      background: isFinal
                        ? 'linear-gradient(145deg, rgba(232,194,122,0.22), rgba(20,30,54,0.88))'
                        : 'var(--surface-glass)',
                      border: filled
                        ? '1px solid var(--border-strong)'
                        : '1px dashed rgba(255,255,255,0.2)',
                    }}
                  >
                    <div className="mb-2 flex items-start justify-between gap-1">
                      <span
                        className="text-[1.45rem] font-bold leading-none"
                        style={{
                          fontFamily: 'var(--font-serif)',
                          color: isFinal ? 'var(--accent-strong)' : 'var(--text-primary)',
                        }}
                      >
                        {day.day_number}
                      </span>
                      <div className="flex items-center gap-1">
                        {day.is_locked_for_edit && (
                          <span
                            title="Puerta ya desbloqueada (solo lectura)"
                            className="rounded-full bg-white/10 px-1.5 py-0.5 text-[0.66rem]"
                          >
                            🔒
                          </span>
                        )}
                        <span
                          className={`rounded-full px-2 py-0.5 text-[0.64rem] font-bold ${
                            filled
                              ? 'bg-emerald-500/20 text-emerald-300'
                              : 'bg-white/10 text-white/60'
                          }`}
                        >
                          {filled ? 'Lista' : 'Pendiente'}
                        </span>
                      </div>
                    </div>

                    <div className="mb-2 flex items-center gap-1.5 text-[0.8rem] font-semibold">
                      <span>{expInfo.emoji}</span>
                      <span className="truncate">{expInfo.label}</span>
                    </div>

                    <div
                      className="text-[0.7rem]"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      {formatUnlockDateLongEs(day.unlock_date)}
                    </div>

                    {hasReaction && (
                      <div
                        className="mt-2.5 rounded-xl px-2.5 py-1.5 text-[0.72rem]"
                        style={{
                          background: 'rgba(0,0,0,0.34)',
                          border: '1px solid var(--border-subtle)',
                        }}
                      >
                        <span className="mr-1 text-[0.9rem]">
                          {day.reaction_emoji ?? '❤️'}
                        </span>
                        <span
                          className="line-clamp-2"
                          style={{ color: 'var(--text-secondary)' }}
                        >
                          {day.reaction_note || 'Reaccionó a esta puerta'}
                        </span>
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {/* PESTAÑA AJUSTES */}
        {activeTab === 'settings' && (
          <section
            className="rounded-[24px] p-5 sm:p-7 backdrop-blur-md"
            style={{
              background: 'var(--surface-glass)',
              border: '1px solid var(--border-subtle)',
            }}
          >
            <h2
              className="mb-1 text-[1.35rem] font-medium"
              style={{ fontFamily: 'var(--font-serif)' }}
            >
              Ajustes del calendario
            </h2>
            <p className="mb-5 text-[0.84rem]" style={{ color: 'var(--text-secondary)' }}>
              Cambia nombres, estilo visual, fecha de inicio o protege el regalo con un PIN
              de 4 dígitos.
            </p>

            <form onSubmit={handleSaveSettings} className="flex flex-col gap-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-[0.82rem] font-semibold" style={{ color: 'var(--text-secondary)' }}>
                    Para (destinatario)
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={50}
                    value={metaRecipient}
                    onChange={(e) => setMetaRecipient(e.target.value)}
                    className="w-full rounded-xl px-4 py-3 text-[0.94rem] outline-none"
                    style={{
                      background: 'rgba(0,0,0,0.3)',
                      border: '1px solid var(--border-subtle)',
                      color: 'var(--text-primary)',
                    }}
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-[0.82rem] font-semibold" style={{ color: 'var(--text-secondary)' }}>
                    De parte de (tu nombre)
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={50}
                    value={metaSender}
                    onChange={(e) => setMetaSender(e.target.value)}
                    className="w-full rounded-xl px-4 py-3 text-[0.94rem] outline-none"
                    style={{
                      background: 'rgba(0,0,0,0.3)',
                      border: '1px solid var(--border-subtle)',
                      color: 'var(--text-primary)',
                    }}
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-[0.82rem] font-semibold" style={{ color: 'var(--text-secondary)' }}>
                    Fecha de inicio (Día 1 · UTC-5)
                  </label>
                  <input
                    type="date"
                    required
                    value={metaStartDate}
                    onChange={(e) => setMetaStartDate(e.target.value)}
                    className="w-full rounded-xl px-4 py-3 text-[0.94rem] outline-none"
                    style={{
                      background: 'rgba(0,0,0,0.3)',
                      border: '1px solid var(--border-subtle)',
                      color: 'var(--text-primary)',
                    }}
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-[0.82rem] font-semibold" style={{ color: 'var(--text-secondary)' }}>
                    PIN secreto opcional (4 dígitos)
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={4}
                    placeholder="Ej. 2412 (vacío = libre)"
                    value={metaPin}
                    onChange={(e) => setMetaPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                    className="w-full rounded-xl px-4 py-3 font-mono text-[0.94rem] tracking-[0.25em] outline-none"
                    style={{
                      background: 'rgba(0,0,0,0.3)',
                      border: '1px solid var(--border-subtle)',
                      color: 'var(--text-primary)',
                    }}
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-2 block text-[0.82rem] font-semibold" style={{ color: 'var(--text-secondary)' }}>
                    Tema visual
                  </label>
                  <div className="flex flex-col gap-2">
                    {THEME_OPTIONS.map((opt) => {
                      const dbTheme = uiThemeToDbTheme(opt.id);
                      const active = metaTheme === dbTheme;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setMetaTheme(dbTheme)}
                          className="flex items-center justify-between rounded-xl px-3.5 py-2.5 text-left"
                          style={{
                            background: active ? 'rgba(232,194,122,0.16)' : 'rgba(0,0,0,0.24)',
                            border: active
                              ? '2px solid var(--accent)'
                              : '1px solid var(--border-subtle)',
                          }}
                        >
                          <span className="flex items-center gap-2 text-[0.86rem] font-semibold">
                            <span
                              className="h-3.5 w-3.5 rounded-full border border-white/50"
                              style={{ background: opt.swatchColor }}
                            />
                            {opt.label}
                          </span>
                          {active && (
                            <span className="text-[0.74rem] font-bold" style={{ color: 'var(--accent-strong)' }}>
                              ✓
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="mb-2 block text-[0.82rem] font-semibold" style={{ color: 'var(--text-secondary)' }}>
                    Puerta final (Día {calendar.total_days})
                  </label>
                  <div className="flex flex-col gap-2">
                    {DOOR24_OPTIONS.map((opt) => {
                      const active = metaDoor24 === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setMetaDoor24(opt.id)}
                          className="flex items-center justify-between rounded-xl px-3.5 py-2.5 text-left"
                          style={{
                            background: active ? 'rgba(232,194,122,0.16)' : 'rgba(0,0,0,0.24)',
                            border: active
                              ? '2px solid var(--accent)'
                              : '1px solid var(--border-subtle)',
                          }}
                        >
                          <span className="text-[0.86rem] font-semibold">
                            {opt.emoji} {opt.label}
                          </span>
                          {active && (
                            <span className="text-[0.74rem] font-bold" style={{ color: 'var(--accent-strong)' }}>
                              ✓
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={savingMeta}
                className="primary-cta w-full justify-center !py-3.5 disabled:opacity-60 sm:w-auto sm:self-start sm:!px-8"
              >
                {savingMeta ? 'Guardando...' : 'Guardar ajustes'}
              </button>
            </form>
          </section>
        )}
      </div>

      {/* MODAL EDITOR DE PUERTA INDIVIDUAL */}
      {editingDay && dayForm && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-0 backdrop-blur-md sm:items-center sm:p-4"
          onClick={() => !savingDay && setEditingDay(null)}
        >
          <div
            className="max-h-[92vh] w-full max-w-[580px] overflow-y-auto rounded-t-[28px] p-5 shadow-2xl sm:rounded-[28px] sm:p-6"
            style={{
              background: 'var(--surface-card)',
              border: '1px solid var(--border-strong)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between gap-2">
              <div>
                <div
                  className="text-[0.74rem] font-bold uppercase tracking-wider"
                  style={{ color: 'var(--accent-strong)' }}
                >
                  Día {editingDay.day_number} · {formatUnlockDateLongEs(editingDay.unlock_date)}
                </div>
                <h2
                  className="text-[1.35rem] font-medium"
                  style={{ fontFamily: 'var(--font-serif)' }}
                >
                  Personalizar puerta #{editingDay.day_number}
                </h2>
              </div>
              <button
                type="button"
                aria-label="Cerrar"
                onClick={() => setEditingDay(null)}
                className="grid h-9 w-9 place-items-center rounded-full bg-white/10 hover:bg-white/20"
              >
                ✕
              </button>
            </div>

            {/* Reacción recibida del destinatario */}
            {(editingDay.reaction_emoji || editingDay.reaction_note) && (
              <div
                className="mb-4 rounded-2xl p-3.5 text-[0.84rem]"
                style={{
                  background: 'rgba(232,194,122,0.14)',
                  border: '1px solid var(--border-strong)',
                }}
              >
                <div className="mb-1 text-[0.72rem] font-extrabold uppercase tracking-wider" style={{ color: 'var(--accent-strong)' }}>
                  💌 Reacción recibida de {calendar.recipient_name}
                </div>
                <div className="flex items-start gap-2">
                  <span className="text-[1.4rem]">{editingDay.reaction_emoji ?? '❤️'}</span>
                  <p className="m-0 pt-0.5">
                    {editingDay.reaction_note || 'Reaccionó con este emoji a tu sorpresa.'}
                  </p>
                </div>
              </div>
            )}

            {/* Aviso de bloqueo si ya se abrió en un calendario publicado */}
            {editingDay.is_locked_for_edit && (
              <div className="mb-4 rounded-2xl border border-amber-400/50 bg-amber-950/40 px-4 py-3 text-[0.84rem] text-amber-100">
                🔒 <strong>Puerta protegida:</strong> esta fecha ya llegó en hora de Ecuador y el
                calendario está publicado, por lo que ya no puede modificarse para no alterar el
                recuerdo de {calendar.recipient_name}.
              </div>
            )}

            <form onSubmit={handleSaveDay} className="flex flex-col gap-4">
              {/* Selector de experiencia + botón Idea rápida */}
              <div>
                <div className="mb-2 flex items-center justify-between gap-2">
                  <label className="text-[0.8rem] font-bold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
                    Tipo de experiencia
                  </label>
                  {!editingDay.is_locked_for_edit && (
                    <button
                      type="button"
                      onClick={handleApplyQuickIdea}
                      className="soft-btn is-accent !px-3 !py-1 !text-[0.75rem]"
                    >
                      💡 Idea rápida
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2">
                  {availableTypesForDay.map((expType) => {
                    const info = EXPERIENCE_META[expType];
                    const active = dayForm.experienceType === expType;
                    return (
                      <button
                        key={expType}
                        type="button"
                        disabled={editingDay.is_locked_for_edit}
                        onClick={() =>
                          setDayForm((prev) =>
                            prev ? { ...prev, experienceType: expType } : prev
                          )
                        }
                        className="rounded-xl p-2.5 text-left transition-all disabled:opacity-60"
                        style={{
                          background: active ? 'rgba(232,194,122,0.18)' : 'rgba(0,0,0,0.24)',
                          border: active
                            ? '2px solid var(--accent)'
                            : '1px solid var(--border-subtle)',
                        }}
                      >
                        <div className="text-[0.86rem] font-bold">
                          {info.emoji} {info.label}
                        </div>
                        <div className="text-[0.7rem]" style={{ color: 'var(--text-muted)' }}>
                          {info.shortDesc}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* CAMPOS SEGÚN EXPERIENCIA */}
              {dayForm.experienceType === 'polaroid' && (
                <>
                  <div>
                    <label className="mb-1.5 block text-[0.82rem] font-semibold" style={{ color: 'var(--text-secondary)' }}>
                      Foto Polaroid (compresión automática a WebP)
                    </label>
                    <div
                      className="flex flex-col items-center gap-3 rounded-2xl p-4"
                      style={{
                        background: 'rgba(0,0,0,0.26)',
                        border: '1px dashed var(--border-strong)',
                      }}
                    >
                      {dayForm.imageUrl ? (
                        <div className="relative w-full max-w-[240px]">
                          <img
                            src={dayForm.imageUrl}
                            alt="Vista previa Polaroid"
                            className="h-[190px] w-full rounded-xl object-cover shadow-lg"
                          />
                          {!editingDay.is_locked_for_edit && (
                            <button
                              type="button"
                              onClick={() =>
                                setDayForm((prev) =>
                                  prev ? { ...prev, imageUrl: '' } : prev
                                )
                              }
                              className="absolute top-2 right-2 rounded-full bg-black/70 px-2.5 py-1 text-[0.72rem] text-white"
                            >
                              Quitar
                            </button>
                          )}
                        </div>
                      ) : (
                        <p className="m-0 text-center text-[0.8rem]" style={{ color: 'var(--text-muted)' }}>
                          Si no subes foto, se mostrará nuestra ilustración nocturna navideña.
                        </p>
                      )}

                      {!editingDay.is_locked_for_edit && (
                        <label className="soft-btn is-accent cursor-pointer !px-4 !py-2 !text-[0.82rem]">
                          {uploadingImage
                            ? '⏳ Comprimiendo y subiendo...'
                            : dayForm.imageUrl
                              ? '🔄 Cambiar foto'
                              : '📤 Subir foto desde tu celular'}
                          <input
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            disabled={uploadingImage}
                            onChange={(e) => void handleUploadPolaroidPhoto(e)}
                            className="hidden"
                          />
                        </label>
                      )}
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block text-[0.82rem] font-semibold" style={{ color: 'var(--text-secondary)' }}>
                      Título de la puerta
                    </label>
                    <input
                      type="text"
                      disabled={editingDay.is_locked_for_edit}
                      placeholder="Ej. Un recuerdo que cobra luz"
                      value={dayForm.title}
                      onChange={(e) =>
                        setDayForm((prev) => (prev ? { ...prev, title: e.target.value } : prev))
                      }
                      className="w-full rounded-xl px-3.5 py-2.5 text-[0.9rem] outline-none disabled:opacity-60"
                      style={{
                        background: 'rgba(0,0,0,0.3)',
                        border: '1px solid var(--border-subtle)',
                      }}
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-[0.82rem] font-semibold" style={{ color: 'var(--text-secondary)' }}>
                      Texto corto al pie de la Polaroid
                    </label>
                    <input
                      type="text"
                      disabled={editingDay.is_locked_for_edit}
                      placeholder="Ej. Nuestra noche de café ☕✨"
                      value={dayForm.captionRevealed}
                      onChange={(e) =>
                        setDayForm((prev) =>
                          prev ? { ...prev, captionRevealed: e.target.value } : prev
                        )
                      }
                      className="w-full rounded-xl px-3.5 py-2.5 text-[0.9rem] outline-none disabled:opacity-60"
                      style={{
                        background: 'rgba(0,0,0,0.3)',
                        border: '1px solid var(--border-subtle)',
                      }}
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-[0.82rem] font-semibold" style={{ color: 'var(--text-secondary)' }}>
                      Dedicatoria manuscrita (reverso 3D)
                    </label>
                    <textarea
                      rows={3}
                      disabled={editingDay.is_locked_for_edit}
                      placeholder="Escribe la historia detrás de este recuerdo..."
                      value={dayForm.handwriting}
                      onChange={(e) =>
                        setDayForm((prev) =>
                          prev ? { ...prev, handwriting: e.target.value } : prev
                        )
                      }
                      className="w-full rounded-xl px-3.5 py-2.5 text-[0.9rem] outline-none disabled:opacity-60"
                      style={{
                        background: 'rgba(0,0,0,0.3)',
                        border: '1px solid var(--border-subtle)',
                      }}
                    />
                  </div>
                </>
              )}

              {dayForm.experienceType === 'scratch' && (
                <>
                  <div>
                    <label className="mb-1 block text-[0.82rem] font-semibold" style={{ color: 'var(--text-secondary)' }}>
                      Título del Raspa y Gana
                    </label>
                    <input
                      type="text"
                      disabled={editingDay.is_locked_for_edit}
                      placeholder="Ej. ¡Raspa y descubre tu vale!"
                      value={dayForm.title}
                      onChange={(e) =>
                        setDayForm((prev) => (prev ? { ...prev, title: e.target.value } : prev))
                      }
                      className="w-full rounded-xl px-3.5 py-2.5 text-[0.9rem] outline-none disabled:opacity-60"
                      style={{
                        background: 'rgba(0,0,0,0.3)',
                        border: '1px solid var(--border-subtle)',
                      }}
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-[0.82rem] font-semibold" style={{ color: 'var(--text-secondary)' }}>
                      Premio o texto del cupón *
                    </label>
                    <textarea
                      rows={3}
                      disabled={editingDay.is_locked_for_edit}
                      placeholder="Ej. Una cena sorpresa donde tú elijas + postre sin mirar la cuenta"
                      value={dayForm.prize}
                      onChange={(e) =>
                        setDayForm((prev) => (prev ? { ...prev, prize: e.target.value } : prev))
                      }
                      className="w-full rounded-xl px-3.5 py-2.5 text-[0.9rem] outline-none disabled:opacity-60"
                      style={{
                        background: 'rgba(0,0,0,0.3)',
                        border: '1px solid var(--border-subtle)',
                      }}
                    />
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-[0.82rem] font-semibold" style={{ color: 'var(--text-secondary)' }}>
                        Nota pequeña / validez
                      </label>
                      <input
                        type="text"
                        disabled={editingDay.is_locked_for_edit}
                        placeholder="Ej. Válido todo el año ✨"
                        value={dayForm.footnote}
                        onChange={(e) =>
                          setDayForm((prev) =>
                            prev ? { ...prev, footnote: e.target.value } : prev
                          )
                        }
                        className="w-full rounded-xl px-3.5 py-2.5 text-[0.9rem] outline-none disabled:opacity-60"
                        style={{
                          background: 'rgba(0,0,0,0.3)',
                          border: '1px solid var(--border-subtle)',
                        }}
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[0.82rem] font-semibold" style={{ color: 'var(--text-secondary)' }}>
                        Tu WhatsApp para reclamarlo (opcional)
                      </label>
                      <input
                        type="tel"
                        disabled={editingDay.is_locked_for_edit}
                        placeholder="Ej. 593999123456"
                        value={dayForm.whatsappPhone}
                        onChange={(e) =>
                          setDayForm((prev) =>
                            prev ? { ...prev, whatsappPhone: e.target.value } : prev
                          )
                        }
                        className="w-full rounded-xl px-3.5 py-2.5 text-[0.9rem] outline-none disabled:opacity-60"
                        style={{
                          background: 'rgba(0,0,0,0.3)',
                          border: '1px solid var(--border-subtle)',
                        }}
                      />
                    </div>
                  </div>
                </>
              )}

              {dayForm.experienceType === 'vinyl' && (
                <>
                  <div>
                    <label className="mb-1 block text-[0.82rem] font-semibold" style={{ color: 'var(--text-secondary)' }}>
                      Título del vinilo
                    </label>
                    <input
                      type="text"
                      disabled={editingDay.is_locked_for_edit}
                      placeholder="Ej. Lado A · Nuestra Canción"
                      value={dayForm.title}
                      onChange={(e) =>
                        setDayForm((prev) => (prev ? { ...prev, title: e.target.value } : prev))
                      }
                      className="w-full rounded-xl px-3.5 py-2.5 text-[0.9rem] outline-none disabled:opacity-60"
                      style={{
                        background: 'rgba(0,0,0,0.3)',
                        border: '1px solid var(--border-subtle)',
                      }}
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-[0.82rem] font-semibold" style={{ color: 'var(--text-secondary)' }}>
                      Enlace de Spotify o YouTube
                    </label>
                    <input
                      type="url"
                      disabled={editingDay.is_locked_for_edit}
                      placeholder="https://open.spotify.com/track/... o https://youtu.be/..."
                      value={dayForm.spotifyUrl}
                      onChange={(e) =>
                        setDayForm((prev) =>
                          prev ? { ...prev, spotifyUrl: e.target.value } : prev
                        )
                      }
                      className="w-full rounded-xl px-3.5 py-2.5 text-[0.9rem] outline-none disabled:opacity-60"
                      style={{
                        background: 'rgba(0,0,0,0.3)',
                        border: '1px solid var(--border-subtle)',
                      }}
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-[0.82rem] font-semibold" style={{ color: 'var(--text-secondary)' }}>
                      Frases dedicadas (una por línea)
                    </label>
                    <textarea
                      rows={4}
                      disabled={editingDay.is_locked_for_edit}
                      placeholder="Cada vez que suena esta canción pienso en ti...&#10;Sube el volumen ✨"
                      value={dayForm.phrasesText}
                      onChange={(e) =>
                        setDayForm((prev) =>
                          prev ? { ...prev, phrasesText: e.target.value } : prev
                        )
                      }
                      className="w-full rounded-xl px-3.5 py-2.5 text-[0.9rem] outline-none disabled:opacity-60"
                      style={{
                        background: 'rgba(0,0,0,0.3)',
                        border: '1px solid var(--border-subtle)',
                      }}
                    />
                  </div>
                </>
              )}

              {dayForm.experienceType === 'envelope' && (
                <>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-[0.82rem] font-semibold" style={{ color: 'var(--text-secondary)' }}>
                        Título de la carta
                      </label>
                      <input
                        type="text"
                        disabled={editingDay.is_locked_for_edit}
                        placeholder="Ej. Una carta guardada para hoy"
                        value={dayForm.title}
                        onChange={(e) =>
                          setDayForm((prev) => (prev ? { ...prev, title: e.target.value } : prev))
                        }
                        className="w-full rounded-xl px-3.5 py-2.5 text-[0.9rem] outline-none disabled:opacity-60"
                        style={{
                          background: 'rgba(0,0,0,0.3)',
                          border: '1px solid var(--border-subtle)',
                        }}
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[0.82rem] font-semibold" style={{ color: 'var(--text-secondary)' }}>
                        Etiqueta en el sobre
                      </label>
                      <input
                        type="text"
                        disabled={editingDay.is_locked_for_edit}
                        placeholder="Ej. Solo para tus ojos"
                        value={dayForm.envelopeNote}
                        onChange={(e) =>
                          setDayForm((prev) =>
                            prev ? { ...prev, envelopeNote: e.target.value } : prev
                          )
                        }
                        className="w-full rounded-xl px-3.5 py-2.5 text-[0.9rem] outline-none disabled:opacity-60"
                        style={{
                          background: 'rgba(0,0,0,0.3)',
                          border: '1px solid var(--border-subtle)',
                        }}
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block text-[0.82rem] font-semibold" style={{ color: 'var(--text-secondary)' }}>
                      Saludo
                    </label>
                    <input
                      type="text"
                      disabled={editingDay.is_locked_for_edit}
                      placeholder="Ej. Mi persona favorita,"
                      value={dayForm.salutation}
                      onChange={(e) =>
                        setDayForm((prev) =>
                          prev ? { ...prev, salutation: e.target.value } : prev
                        )
                      }
                      className="w-full rounded-xl px-3.5 py-2.5 text-[0.9rem] outline-none disabled:opacity-60"
                      style={{
                        background: 'rgba(0,0,0,0.3)',
                        border: '1px solid var(--border-subtle)',
                      }}
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-[0.82rem] font-semibold" style={{ color: 'var(--text-secondary)' }}>
                      Mensaje de la carta
                    </label>
                    <textarea
                      rows={5}
                      disabled={editingDay.is_locked_for_edit}
                      placeholder="Escribe tu mensaje aquí..."
                      value={dayForm.body}
                      onChange={(e) =>
                        setDayForm((prev) => (prev ? { ...prev, body: e.target.value } : prev))
                      }
                      className="w-full rounded-xl px-3.5 py-2.5 text-[0.9rem] outline-none disabled:opacity-60"
                      style={{
                        background: 'rgba(0,0,0,0.3)',
                        border: '1px solid var(--border-subtle)',
                      }}
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-[0.82rem] font-semibold" style={{ color: 'var(--text-secondary)' }}>
                      Firma
                    </label>
                    <input
                      type="text"
                      disabled={editingDay.is_locked_for_edit}
                      value={dayForm.signature}
                      onChange={(e) =>
                        setDayForm((prev) =>
                          prev ? { ...prev, signature: e.target.value } : prev
                        )
                      }
                      className="w-full rounded-xl px-3.5 py-2.5 text-[0.9rem] outline-none disabled:opacity-60"
                      style={{
                        background: 'rgba(0,0,0,0.3)',
                        border: '1px solid var(--border-subtle)',
                      }}
                    />
                  </div>
                </>
              )}

              {dayForm.experienceType === 'stories' && (
                <>
                  {/* Galería hasta 6 fotos */}
                  <div>
                    <div className="mb-1.5 flex items-center justify-between">
                      <label className="text-[0.82rem] font-semibold" style={{ color: 'var(--text-secondary)' }}>
                        Fotos del año ({dayForm.photos.length}/6 · WebP automático)
                      </label>
                      {!editingDay.is_locked_for_edit && dayForm.photos.length < 6 && (
                        <label className="soft-btn is-accent cursor-pointer !px-3 !py-1 !text-[0.76rem]">
                          {uploadingImage ? '⏳ Subiendo...' : '+ Agregar fotos'}
                          <input
                            type="file"
                            multiple
                            accept="image/jpeg,image/png,image/webp"
                            disabled={uploadingImage}
                            onChange={(e) => void handleUploadStoryPhotos(e)}
                            className="hidden"
                          />
                        </label>
                      )}
                    </div>

                    {dayForm.photos.length > 0 ? (
                      <div className="grid grid-cols-3 gap-2.5">
                        {dayForm.photos.map((photo, idx) => (
                          <div
                            key={`${photo.url}-${idx}`}
                            className="relative rounded-xl p-1.5"
                            style={{
                              background: 'rgba(0,0,0,0.3)',
                              border: '1px solid var(--border-subtle)',
                            }}
                          >
                            <img
                              src={photo.url}
                              alt={photo.caption}
                              className="h-20 w-full rounded-lg object-cover"
                            />
                            <input
                              type="text"
                              disabled={editingDay.is_locked_for_edit}
                              value={photo.caption}
                              maxLength={24}
                              onChange={(e) =>
                                setDayForm((prev) => {
                                  if (!prev) return prev;
                                  const copy = [...prev.photos];
                                  copy[idx] = { ...copy[idx], caption: e.target.value };
                                  return { ...prev, photos: copy };
                                })
                              }
                              className="mt-1 w-full rounded bg-transparent px-1 text-[0.72rem] outline-none"
                              placeholder="Título corto"
                            />
                            {!editingDay.is_locked_for_edit && (
                              <button
                                type="button"
                                onClick={() =>
                                  setDayForm((prev) =>
                                    prev
                                      ? {
                                          ...prev,
                                          photos: prev.photos.filter((_, i) => i !== idx),
                                        }
                                      : prev
                                  )
                                }
                                className="absolute top-2 right-2 grid h-5 w-5 place-items-center rounded-full bg-black/80 text-[0.68rem] text-white"
                              >
                                ✕
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div
                        className="rounded-xl p-4 text-center text-[0.8rem]"
                        style={{
                          background: 'rgba(0,0,0,0.22)',
                          border: '1px dashed var(--border-subtle)',
                          color: 'var(--text-muted)',
                        }}
                      >
                        Sube hasta 6 fotos favoritas para mostrarlas como Polaroids en las
                        Stories del Gran Final.
                      </div>
                    )}
                  </div>

                  <div>
                    <label className="mb-1 block text-[0.82rem] font-semibold" style={{ color: 'var(--text-secondary)' }}>
                      Mensaje de bienvenida (Slide 1)
                    </label>
                    <textarea
                      rows={2}
                      disabled={editingDay.is_locked_for_edit}
                      placeholder="Llegamos al gran cierre..."
                      value={dayForm.introText}
                      onChange={(e) =>
                        setDayForm((prev) =>
                          prev ? { ...prev, introText: e.target.value } : prev
                        )
                      }
                      className="w-full rounded-xl px-3.5 py-2.5 text-[0.9rem] outline-none disabled:opacity-60"
                      style={{
                        background: 'rgba(0,0,0,0.3)',
                        border: '1px solid var(--border-subtle)',
                      }}
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-[0.82rem] font-semibold" style={{ color: 'var(--text-secondary)' }}>
                      3 razones por las que le quieres (una por línea)
                    </label>
                    <textarea
                      rows={3}
                      disabled={editingDay.is_locked_for_edit}
                      placeholder="✨ Tu alegría contagiosa&#10;💛 La paz que siento contigo&#10;🔥 Cada aventura compartida"
                      value={dayForm.reasonsText}
                      onChange={(e) =>
                        setDayForm((prev) =>
                          prev ? { ...prev, reasonsText: e.target.value } : prev
                        )
                      }
                      className="w-full rounded-xl px-3.5 py-2.5 text-[0.9rem] outline-none disabled:opacity-60"
                      style={{
                        background: 'rgba(0,0,0,0.3)',
                        border: '1px solid var(--border-subtle)',
                      }}
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-[0.82rem] font-semibold" style={{ color: 'var(--text-secondary)' }}>
                      Mensaje final de Navidad (Último Slide)
                    </label>
                    <textarea
                      rows={3}
                      disabled={editingDay.is_locked_for_edit}
                      placeholder="¡Feliz Navidad! Gracias por este año increíble..."
                      value={dayForm.finaleMessage}
                      onChange={(e) =>
                        setDayForm((prev) =>
                          prev ? { ...prev, finaleMessage: e.target.value } : prev
                        )
                      }
                      className="w-full rounded-xl px-3.5 py-2.5 text-[0.9rem] outline-none disabled:opacity-60"
                      style={{
                        background: 'rgba(0,0,0,0.3)',
                        border: '1px solid var(--border-subtle)',
                      }}
                    />
                  </div>
                </>
              )}

              <div className="mt-2 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setEditingDay(null)}
                  className="soft-btn !px-4 !py-2.5"
                >
                  {editingDay.is_locked_for_edit ? 'Cerrar' : 'Cancelar'}
                </button>
                {!editingDay.is_locked_for_edit && (
                  <button
                    type="submit"
                    disabled={savingDay || uploadingImage}
                    className="primary-cta !px-6 !py-2.5 disabled:opacity-60"
                  >
                    {savingDay ? 'Guardando...' : 'Guardar puerta'}
                  </button>
                )}
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL ACTIVAR / PAGAR (ECUADOR) O COMPARTIR */}
      {showPublishModal && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-0 backdrop-blur-md sm:items-center sm:p-4"
          onClick={() => setShowPublishModal(false)}
        >
          <div
            className="max-h-[92vh] w-full max-w-[520px] overflow-y-auto rounded-t-[28px] p-5 shadow-2xl sm:rounded-[28px] sm:p-6"
            style={{
              background: 'var(--surface-card)',
              border: '1px solid var(--border-strong)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <h2
                className="text-[1.35rem] font-medium"
                style={{ fontFamily: 'var(--font-serif)' }}
              >
                {calendar.status === 'published'
                  ? '🎉 ¡Tu calendario está publicado!'
                  : '🚀 Activar tu calendario'}
              </h2>
              <button
                type="button"
                aria-label="Cerrar"
                onClick={() => setShowPublishModal(false)}
                className="grid h-9 w-9 place-items-center rounded-full bg-white/10 hover:bg-white/20"
              >
                ✕
              </button>
            </div>

            {calendar.status === 'published' ? (
              <div className="flex flex-col gap-4">
                <p className="text-[0.88rem]" style={{ color: 'var(--text-secondary)' }}>
                  Ya puedes enviar este enlace a <strong>{calendar.recipient_name}</strong> o
                  descargar la tarjeta imprimible con código QR.
                </p>

                <div
                  className="rounded-2xl p-3.5"
                  style={{
                    background: 'rgba(0,0,0,0.32)',
                    border: '1px solid var(--border-subtle)',
                  }}
                >
                  <div className="mb-1 text-[0.72rem] font-bold uppercase tracking-wider" style={{ color: 'var(--accent-strong)' }}>
                    Enlace público del regalo
                  </div>
                  <div className="break-all font-mono text-[0.82rem]">{publicUrl}</div>
                  <button
                    type="button"
                    onClick={() =>
                      void handleCopyText(publicUrl, '🔗 Enlace público copiado')
                    }
                    className="soft-btn is-accent mt-2.5 !px-3.5 !py-1.5 !text-[0.78rem]"
                  >
                    📋 Copiar enlace
                  </button>
                </div>

                <a
                  href={shareGiftWhatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="primary-cta w-full justify-center !py-3 no-underline"
                >
                  💬 Enviar regalo por WhatsApp
                </a>

                <button
                  type="button"
                  onClick={() => {
                    setShowPublishModal(false);
                    setShowQrCardModal(true);
                  }}
                  className="soft-btn is-accent w-full justify-center !py-3"
                >
                  🎄 Abrir Tarjeta Imprimible con QR
                </button>
              </div>
            ) : (
              <div className="flex flex-col gap-4">
                {/* Código de pedido destacado */}
                <div
                  className="flex items-center justify-between rounded-2xl px-4 py-3"
                  style={{
                    background: 'rgba(232,194,122,0.16)',
                    border: '1px solid var(--border-strong)',
                  }}
                >
                  <div>
                    <div className="text-[0.7rem] font-bold uppercase tracking-wider" style={{ color: 'var(--accent-strong)' }}>
                      Tu código de pedido
                    </div>
                    <div className="font-mono text-[1.45rem] font-extrabold tracking-wider">
                      {calendar.order_code}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      void handleCopyText(calendar.order_code, '📋 Código copiado')
                    }
                    className="soft-btn !px-3 !py-1.5 !text-[0.76rem]"
                  >
                    Copiar
                  </button>
                </div>

                {/* Selector de Pack */}
                <div>
                  <div className="mb-2 text-[0.78rem] font-bold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
                    1. Elige tu Pack (Pago único USD)
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {PACK_OPTIONS.map((pack) => {
                      const active = selectedPackId === pack.id;
                      return (
                        <button
                          key={pack.id}
                          type="button"
                          onClick={() => setSelectedPackId(pack.id)}
                          className="rounded-xl p-2.5 text-center transition-all"
                          style={{
                            background: active ? 'rgba(232,194,122,0.18)' : 'rgba(0,0,0,0.26)',
                            border: active
                              ? '2px solid var(--accent)'
                              : '1px solid var(--border-subtle)',
                          }}
                        >
                          <div className="text-[0.72rem] font-bold">{pack.quantity} cal.</div>
                          <div
                            className="text-[1.1rem] font-extrabold"
                            style={{ color: 'var(--accent-strong)' }}
                          >
                            {pack.price}
                          </div>
                          {pack.highlight && (
                            <div className="text-[0.62rem] text-emerald-300">Mejor precio</div>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Datos de pago Ecuador + QR DeUna! opcional */}
                <div
                  className="rounded-2xl p-4"
                  style={{
                    background: 'rgba(0,0,0,0.28)',
                    border: '1px solid var(--border-subtle)',
                  }}
                >
                  <div className="mb-2 text-[0.78rem] font-bold uppercase tracking-wider" style={{ color: 'var(--accent-strong)' }}>
                    2. Paga con DeUna! o Transferencia (Ecuador)
                  </div>

                  {!qrImageError ? (
                    <div className="mb-3 flex justify-center">
                      <img
                        src="/qr-deuna.png"
                        alt="QR DeUna!"
                        onError={() => setQrImageError(true)}
                        className="h-44 w-44 rounded-2xl bg-white p-2 object-contain shadow-md"
                      />
                    </div>
                  ) : (
                    <div
                      className="mb-3 rounded-xl px-3.5 py-2.5 text-center text-[0.78rem]"
                      style={{
                        background: 'rgba(232,194,122,0.1)',
                        border: '1px dashed var(--border-subtle)',
                        color: 'var(--text-secondary)',
                      }}
                    >
                      💳 Pago rápido disponible por <strong>DeUna!</strong> o transferencia bancaria
                    </div>
                  )}

                  <p className="mb-2 text-[0.84rem] leading-relaxed">{PAYMENT_DETAILS}</p>
                  <button
                    type="button"
                    onClick={() =>
                      void handleCopyText(PAYMENT_DETAILS, '📋 Datos de pago copiados')
                    }
                    className="soft-btn !px-3 !py-1 !text-[0.74rem]"
                  >
                    📋 Copiar datos bancarios
                  </button>
                </div>

                {/* Botón WhatsApp prellenado */}
                <a
                  href={paymentWhatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="primary-cta w-full justify-center !py-3.5 !text-[0.94rem] no-underline"
                >
                  💬 Enviar comprobante por WhatsApp
                </a>

                <p className="text-center text-[0.75rem]" style={{ color: 'var(--text-muted)' }}>
                  Activamos tu enlace en pocos minutos y podrás seguir editando puertas futuras
                  desde este mismo editor.
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      <QrGiftCardModal
        open={showQrCardModal}
        onClose={() => setShowQrCardModal(false)}
        recipientName={calendar.recipient_name}
        senderName={calendar.sender_name}
        slug={calendar.slug}
        theme={calendar.theme}
        totalDays={calendar.total_days}
        hasPin={Boolean(calendar.pin_code)}
        onToast={showToast}
      />

      <Toast message={toastMsg} visible={toastVisible} />
    </>
  );
}
