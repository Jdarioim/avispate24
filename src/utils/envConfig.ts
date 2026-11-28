export const WHATSAPP_NUMBER = (
  (import.meta.env.VITE_WHATSAPP_NUMBER as string | undefined)?.replace(/[^\d]/g, '') ||
  '593999999999'
);

export const PAYMENT_DETAILS = (
  (import.meta.env.VITE_PAYMENT_DETAILS as string | undefined)?.trim() ||
  'Banco Pichincha / DeUna! - Cuenta Ahorros XXXXX - Titular: Tu Nombre'
);

export function buildWhatsAppUrl(message: string, phoneOverride?: string): string {
  const cleanPhone = (phoneOverride ?? WHATSAPP_NUMBER).replace(/[^\d]/g, '');
  const encoded = encodeURIComponent(message);
  return cleanPhone
    ? `https://wa.me/${cleanPhone}?text=${encoded}`
    : `https://wa.me/?text=${encoded}`;
}

export interface PackOption {
  id: 'pack1' | 'pack2' | 'pack3';
  quantity: 1 | 2 | 3;
  name: string;
  price: string;
  priceNumber: number;
  unitLabel: string;
  highlight?: string;
  description: string;
  features: string[];
}

export const PACK_OPTIONS: readonly PackOption[] = [
  {
    id: 'pack1',
    quantity: 1,
    name: '1 Calendario',
    price: '$4.99',
    priceNumber: 4.99,
    unitLabel: 'Pago único · USD',
    description: 'Ideal para sorprender a tu pareja, mamá o mejor amigo.',
    features: [
      '12 o 24 días con bloqueo horario real (UTC-5 Ecuador)',
      'Personalizado desde cero o plantilla lista editable',
      'Las 5 experiencias táctiles + fotos y reacciones en vivo',
      'Tarjeta navideña imprimible con QR incluida',
    ],
  },
  {
    id: 'pack2',
    quantity: 2,
    name: 'Pack 2 Calendarios',
    price: '$7.99',
    priceNumber: 7.99,
    unitLabel: '$3.99 c/u · Ahorras $1.99',
    description: 'Para regalar a tu pareja y a tu familia, o dos amigos.',
    features: [
      '2 calendarios independientes (12 o 24 días cada uno)',
      'Cada uno con su propio tema, link y PIN opcional',
      'Incluye plantillas editables y compresión de fotos',
      '2 tarjetas navideñas con QR descargables en PNG',
    ],
  },
  {
    id: 'pack3',
    quantity: 3,
    name: 'Pack 3 Calendarios',
    price: '$9.99',
    priceNumber: 9.99,
    unitLabel: '$3.33 c/u · Ahorras $4.98',
    highlight: 'Mejor precio',
    description: 'El favorito para toda la familia, amigos o hijos.',
    features: [
      '3 calendarios completos (12 o 24 días cada uno)',
      'Combina temas: Noche Dorada, Clásica y Bosque',
      'Edita días futuros en cualquier momento desde tu celular',
      '3 tarjetas QR listas para imprimir o enviar por WhatsApp',
    ],
  },
];
