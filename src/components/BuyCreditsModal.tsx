import { useState } from 'react';
import {
  BRAND_NAME,
  buildWhatsAppUrl,
  PACK_OPTIONS,
  PAYMENT_DETAILS,
  type PackOption,
} from '../utils/envConfig';

interface BuyCreditsModalProps {
  open: boolean;
  onClose: () => void;
  userEmail: string;
  userName?: string;
  onToast?: (msg: string) => void;
}

export function BuyCreditsModal({
  open,
  onClose,
  userEmail,
  userName,
  onToast,
}: BuyCreditsModalProps) {
  const [selectedPackId, setSelectedPackId] = useState<PackOption['id']>('pack3');
  const [qrError, setQrError] = useState(false);

  if (!open) return null;

  const selectedPack =
    PACK_OPTIONS.find((p) => p.id === selectedPackId) ?? PACK_OPTIONS[0];

  const whatsappMessage =
    `¡Hola ${BRAND_NAME}! Quiero comprar créditos para publicar mis calendarios de 24 días 🎄\n` +
    `• Correo de mi cuenta: ${userEmail}\n` +
    (userName ? `• Nombre: ${userName}\n` : '') +
    `• Pack elegido: ${selectedPack.name} (${selectedPack.price} USD)\n\n` +
    `Adjunto mi comprobante de pago (DeUna! / Transferencia) 👇`;

  const whatsappUrl = buildWhatsAppUrl(whatsappMessage);

  const handleCopyDetails = async () => {
    try {
      await navigator.clipboard.writeText(PAYMENT_DETAILS);
      onToast?.('📋 Datos bancarios copiados');
    } catch {
      onToast?.('No se pudo copiar automáticamente.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-0 backdrop-blur-md sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="max-h-[92vh] w-full max-w-[520px] overflow-y-auto rounded-t-[28px] p-5 shadow-2xl sm:rounded-[28px] sm:p-6"
        style={{
          background: 'var(--surface-card)',
          border: '1px solid var(--border-strong)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between gap-2">
          <div>
            <div
              className="text-[0.72rem] font-extrabold uppercase tracking-wider"
              style={{ color: 'var(--accent-strong)' }}
            >
              {BRAND_NAME} · Créditos de publicación
            </div>
            <h2
              className="text-[1.35rem] font-medium"
              style={{ fontFamily: 'var(--font-serif)' }}
            >
              Comprar créditos (Packs Ecuador)
            </h2>
          </div>
          <button
            type="button"
            aria-label="Cerrar"
            onClick={onClose}
            className="grid h-9 w-9 place-items-center rounded-full bg-white/10 hover:bg-white/20"
          >
            ✕
          </button>
        </div>

        <div className="flex flex-col gap-4">
          {/* Cuenta que recibirá los créditos */}
          <div
            className="rounded-2xl px-4 py-3 text-[0.82rem]"
            style={{
              background: 'rgba(232,194,122,0.14)',
              border: '1px solid var(--border-strong)',
            }}
          >
            <div className="text-[0.7rem] font-bold uppercase tracking-wider" style={{ color: 'var(--accent-strong)' }}>
              Se acreditarán en tu cuenta
            </div>
            <div className="mt-0.5 font-mono text-[0.9rem] font-bold">
              {userEmail}
            </div>
          </div>

          {/* Selector de Packs */}
          <div>
            <div
              className="mb-2 text-[0.78rem] font-bold uppercase tracking-wider"
              style={{ color: 'var(--text-secondary)' }}
            >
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
                      background: active
                        ? 'rgba(232,194,122,0.18)'
                        : 'rgba(0,0,0,0.26)',
                      border: active
                        ? '2px solid var(--accent)'
                        : '1px solid var(--border-subtle)',
                    }}
                  >
                    <div className="text-[0.74rem] font-bold">
                      {pack.quantity} {pack.quantity === 1 ? 'crédito' : 'créditos'}
                    </div>
                    <div
                      className="text-[1.15rem] font-extrabold"
                      style={{ color: 'var(--accent-strong)' }}
                    >
                      {pack.price}
                    </div>
                    <div className="text-[0.64rem]" style={{ color: 'var(--text-muted)' }}>
                      {pack.quantity === 1
                        ? '1 calendario'
                        : `$${(pack.priceNumber / pack.quantity).toFixed(2)} c/u`}
                    </div>
                    {pack.highlight && (
                      <div className="mt-0.5 text-[0.62rem] font-bold text-emerald-300">
                        ⭐ {pack.highlight}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* QR DeUna! + Datos bancarios */}
          <div
            className="rounded-2xl p-4"
            style={{
              background: 'rgba(0,0,0,0.28)',
              border: '1px solid var(--border-subtle)',
            }}
          >
            <div
              className="mb-2 text-[0.78rem] font-bold uppercase tracking-wider"
              style={{ color: 'var(--accent-strong)' }}
            >
              2. Paga con DeUna! o Transferencia
            </div>

            {!qrError ? (
              <div className="mb-3 flex justify-center">
                <img
                  src="/qr-deuna.png"
                  alt="QR DeUna!"
                  onError={() => setQrError(true)}
                  className="h-44 w-44 rounded-2xl bg-white object-contain p-2 shadow-md"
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
              onClick={() => void handleCopyDetails()}
              className="soft-btn !px-3 !py-1 !text-[0.74rem]"
            >
              📋 Copiar datos bancarios
            </button>
          </div>

          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="primary-cta w-full justify-center !py-3.5 !text-[0.94rem] no-underline"
          >
            💬 Enviar comprobante por WhatsApp
          </a>

          <p
            className="text-center text-[0.75rem]"
            style={{ color: 'var(--text-muted)' }}
          >
            Apenas validemos tu comprobante acreditamos los créditos en tu cuenta y podrás
            publicar tus calendarios en 1 clic desde <strong>Mis calendarios</strong>.
          </p>
        </div>
      </div>
    </div>
  );
}
