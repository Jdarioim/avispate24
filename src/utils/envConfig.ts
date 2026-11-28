export const BRAND_NAME = 'Avíspate24';
export const BRAND_TAGLINE =
  'No vendemos un calendario, vendemos una experiencia emocional diaria.';
export const BRAND_DOMAIN = 'avispate24.com';

export const WHATSAPP_NUMBER =
  (import.meta.env.VITE_WHATSAPP_NUMBER as string | undefined)?.replace(
    /[^\d]/g,
    ''
  ) || '593999999999';

export const PAYMENT_DETAILS =
  (import.meta.env.VITE_PAYMENT_DETAILS as string | undefined)?.trim() ||
  'Banco Pichincha / DeUna! - Cuenta Ahorros XXXXX - Titular: Tu Nombre';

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
    name: '1 Crédito · 1 Calendario',
    price: '$4.99',
    priceNumber: 4.99,
    unitLabel: 'Pago único · USD',
    description: 'Ideal para sorprender a tu pareja, mamá o mejor amigo con 24 días inolvidables.',
    features: [
      '1 crédito para publicar 1 calendario de 24 días',
      'Personalizado desde cero o plantilla lista editable',
      'Las 5 experiencias táctiles + fotos WebP y reacciones',
      'Enlace avispate24.com/para/nombre + Tarjeta QR PNG',
    ],
  },
  {
    id: 'pack2',
    quantity: 2,
    name: 'Pack 2 Créditos',
    price: '$7.99',
    priceNumber: 7.99,
    unitLabel: '$3.99 c/u · Ahorras $1.99',
    description: 'Para regalar 2 experiencias independientes (ej. pareja y familia).',
    features: [
      '2 créditos para publicar 2 calendarios de 24 días',
      'Cada uno con su tema, enlace único y PIN opcional',
      'Bloqueo horario real en servidor (UTC-5 Ecuador)',
      '2 tarjetas navideñas con QR descargables en PNG',
    ],
  },
  {
    id: 'pack3',
    quantity: 3,
    name: 'Pack 3 Créditos',
    price: '$9.99',
    priceNumber: 9.99,
    unitLabel: '$3.33 c/u · Ahorras $4.98',
    highlight: 'Mejor precio',
    description: 'El favorito para toda la familia, amigos o hijos.',
    features: [
      '3 créditos para publicar 3 calendarios de 24 días',
      'Combina temas: Noche Dorada, Clásica y Bosque',
      'Edita puertas futuras cuando quieras desde tu celular',
      '3 tarjetas QR listas para imprimir o enviar por WhatsApp',
    ],
  },
];
