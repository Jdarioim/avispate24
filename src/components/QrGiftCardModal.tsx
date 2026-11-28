import { useRef, useState } from 'react';
import { toPng } from 'html-to-image';
import { QRCodeCanvas } from 'qrcode.react';
import type { CalendarDuration, DbCalendarTheme } from '../types/calendar';

interface QrGiftCardModalProps {
  open: boolean;
  onClose: () => void;
  recipientName: string;
  senderName: string;
  slug: string;
  theme: DbCalendarTheme;
  totalDays: CalendarDuration;
  hasPin?: boolean;
  onToast?: (msg: string) => void;
}

const CARD_PALETTES: Record<
  DbCalendarTheme,
  {
    bg: string;
    border: string;
    accent: string;
    textPrimary: string;
    textSecondary: string;
    badgeBg: string;
    badgeText: string;
    qrFg: string;
  }
> = {
  gala: {
    bg: 'linear-gradient(155deg, #1a2748 0%, #0c1324 55%, #241326 100%)',
    border: '#e8c27a',
    accent: '#f6d99c',
    textPrimary: '#fbf6ec',
    textSecondary: '#c7bfd4',
    badgeBg: 'rgba(232, 194, 122, 0.16)',
    badgeText: '#f6d99c',
    qrFg: '#0c1324',
  },
  regalo: {
    bg: 'linear-gradient(155deg, #7c172b 0%, #4a0c19 55%, #2c060e 100%)',
    border: '#e9b95a',
    accent: '#fde09b',
    textPrimary: '#fbf4e8',
    textSecondary: '#f0d7c9',
    badgeBg: 'rgba(253, 224, 155, 0.16)',
    badgeText: '#fde09b',
    qrFg: '#4a0c19',
  },
  polo: {
    bg: 'linear-gradient(155deg, #164937 0%, #0b261d 58%, #071913 100%)',
    border: '#e6b963',
    accent: '#f8dda0',
    textPrimary: '#faf5ea',
    textSecondary: '#cbe2d6',
    badgeBg: 'rgba(230, 185, 99, 0.18)',
    badgeText: '#f8dda0',
    qrFg: '#0b261d',
  },
};

export function QrGiftCardModal({
  open,
  onClose,
  recipientName,
  senderName,
  slug,
  theme,
  totalDays,
  hasPin,
  onToast,
}: QrGiftCardModalProps) {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const [downloading, setDownloading] = useState(false);

  if (!open) return null;

  const publicUrl = `${window.location.origin}/para/${slug}`;
  const palette = CARD_PALETTES[theme] ?? CARD_PALETTES.gala;

  const handleDownloadPng = async () => {
    if (!cardRef.current) return;
    setDownloading(true);
    try {
      const dataUrl = await toPng(cardRef.current, {
        pixelRatio: 2.5,
        cacheBust: true,
      });
      const link = document.createElement('a');
      link.download = `tarjeta-navidad-${slug}.png`;
      link.href = dataUrl;
      link.click();
      onToast?.('🎄 Tarjeta QR descargada en PNG');
    } catch {
      onToast?.('No se pudo generar la imagen. Intenta nuevamente.');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        className="relative max-h-[92vh] w-full max-w-[440px] overflow-y-auto rounded-[28px] p-5 shadow-2xl"
        style={{
          background: 'var(--surface-card)',
          border: '1px solid var(--border-strong)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2
              className="text-[1.2rem] font-semibold"
              style={{ fontFamily: 'var(--font-serif)' }}
            >
              🎄 Tarjeta Imprimible con QR
            </h2>
            <p className="text-[0.78rem]" style={{ color: 'var(--text-secondary)' }}>
              Descárgala en PNG para imprimir o enviar por WhatsApp.
            </p>
          </div>
          <button
            type="button"
            aria-label="Cerrar"
            onClick={onClose}
            className="grid h-9 w-9 place-items-center rounded-full bg-white/10 text-[1rem] hover:bg-white/20"
          >
            ✕
          </button>
        </div>

        {/* Tarjeta exportable a PNG */}
        <div
          ref={cardRef}
          style={{
            background: palette.bg,
            border: `2px solid ${palette.border}`,
            borderRadius: '24px',
            padding: '28px 24px',
            color: palette.textPrimary,
            textAlign: 'center',
            position: 'relative',
            overflow: 'hidden',
            boxShadow: '0 20px 50px rgba(0, 0, 0, 0.45)',
          }}
        >
          {/* Marco interior decorativo */}
          <div
            style={{
              position: 'absolute',
              inset: '10px',
              border: `1px solid ${palette.border}`,
              opacity: 0.35,
              borderRadius: '18px',
              pointerEvents: 'none',
            }}
          />

          <div style={{ position: 'relative', zIndex: 2 }}>
            <div
              style={{
                display: 'inline-block',
                padding: '5px 14px',
                borderRadius: '999px',
                background: palette.badgeBg,
                border: `1px solid ${palette.border}`,
                color: palette.badgeText,
                fontSize: '11px',
                fontWeight: 800,
                letterSpacing: '0.14em',
                textTransform: 'uppercase',
                marginBottom: '14px',
              }}
            >
              ✨ {totalDays} Puertas Vivas · Navidad ✨
            </div>

            <div
              style={{
                fontFamily: "'Fraunces', Georgia, serif",
                fontSize: '28px',
                fontWeight: 600,
                lineHeight: 1.15,
                marginBottom: '4px',
              }}
            >
              Para{' '}
              <span style={{ fontStyle: 'italic', color: palette.accent }}>
                {recipientName}
              </span>
            </div>

            <div
              style={{
                fontSize: '14px',
                color: palette.textSecondary,
                marginBottom: '20px',
              }}
            >
              Un regalo especial de parte de <strong style={{ color: palette.textPrimary }}>{senderName}</strong>
            </div>

            {/* Código QR en marco crema */}
            <div
              style={{
                display: 'inline-flex',
                flexDirection: 'column',
                alignItems: 'center',
                background: '#fbf6ec',
                padding: '14px',
                borderRadius: '18px',
                border: `2px solid ${palette.border}`,
                boxShadow: '0 10px 26px rgba(0, 0, 0, 0.32)',
                marginBottom: '18px',
              }}
            >
              <QRCodeCanvas
                value={publicUrl}
                size={184}
                bgColor="#fbf6ec"
                fgColor={palette.qrFg}
                level="M"
              />
              <span
                style={{
                  marginTop: '8px',
                  fontSize: '11px',
                  fontWeight: 700,
                  color: palette.qrFg,
                  letterSpacing: '0.06em',
                }}
              >
                ESCANEA CON TU CÁMARA
              </span>
            </div>

            <p
              style={{
                margin: '0 auto',
                maxWidth: '280px',
                fontSize: '13px',
                lineHeight: 1.45,
                color: palette.textPrimary,
              }}
            >
              Escanea cada día de diciembre para abrir una nueva puerta con fotos, música y
              sorpresas.
            </p>

            {hasPin && (
              <p
                style={{
                  marginTop: '8px',
                  fontSize: '11px',
                  color: palette.accent,
                  fontWeight: 700,
                }}
              >
                🔒 Este regalo está protegido con PIN secreto
              </p>
            )}

            <div
              style={{
                marginTop: '14px',
                fontSize: '11px',
                color: palette.textSecondary,
                opacity: 0.85,
                wordBreak: 'break-all',
              }}
            >
              {publicUrl.replace(/^https?:\/\//, '')}
            </div>
          </div>
        </div>

        <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
          <button
            type="button"
            disabled={downloading}
            onClick={() => void handleDownloadPng()}
            className="primary-cta flex-1 justify-center !py-3 !text-[0.9rem] disabled:opacity-60"
          >
            {downloading ? 'Generando PNG...' : '📥 Descargar tarjeta PNG'}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="soft-btn justify-center !py-3 !text-[0.86rem]"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
}
