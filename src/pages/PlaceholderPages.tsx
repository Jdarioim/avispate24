import { Link, useParams } from 'react-router-dom';
import { ChristmasGarland } from '../components/atmosphere/ChristmasGarland';
import { SnowCanvas } from '../components/atmosphere/SnowCanvas';

interface PlaceholderLayoutProps {
  icon: string;
  eyebrow: string;
  title: string;
  description: string;
  badge?: string;
}

function PlaceholderLayout({
  icon,
  eyebrow,
  title,
  description,
  badge,
}: PlaceholderLayoutProps) {
  return (
    <>
      <SnowCanvas />
      <ChristmasGarland />

      <div className="relative z-10 flex min-h-screen flex-col items-center justify-center px-4 py-12 text-center">
        <div
          className="w-full max-w-[520px] rounded-[28px] p-8 shadow-[0_24px_70px_rgba(0,0,0,0.45)] backdrop-blur-md"
          style={{
            background: 'var(--surface-glass)',
            border: '1px solid var(--border-strong)',
          }}
        >
          <div className="mb-3 text-[2.4rem]" aria-hidden="true">
            {icon}
          </div>

          <p
            className="mb-2 text-[0.74rem] font-bold uppercase tracking-[0.2em]"
            style={{ color: 'var(--accent)' }}
          >
            {eyebrow}
          </p>

          <h1
            className="mb-3 text-[1.9rem] font-medium leading-tight"
            style={{ fontFamily: 'var(--font-serif)', color: 'var(--text-primary)' }}
          >
            {title}
          </h1>

          <p
            className="mb-6 text-[0.94rem] leading-relaxed"
            style={{ color: 'var(--text-secondary)' }}
          >
            {description}
          </p>

          {badge && (
            <div
              className="mb-6 inline-block rounded-full px-3.5 py-1.5 font-mono text-[0.78rem]"
              style={{
                background: 'rgba(0, 0, 0, 0.28)',
                border: '1px solid var(--border-subtle)',
                color: 'var(--accent-strong)',
              }}
            >
              {badge}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-center gap-3">
            <Link to="/" className="primary-cta inline-flex">
              ← Volver al calendario demo
            </Link>
          </div>
        </div>
      </div>
    </>
  );
}

export function CreateCalendarPlaceholderPage() {
  return (
    <PlaceholderLayout
      icon="✨"
      eyebrow="Fase 3 · Próximamente"
      title="Creador de Calendarios"
      description="Aquí podrás crear tu borrador gratuito en segundos, elegir entre 12 o 24 puertas, seleccionar tu tema visual y obtener tu enlace privado de edición."
      badge="Ruta activa: /crear"
    />
  );
}

export function EditCalendarPlaceholderPage() {
  const { token } = useParams<{ token: string }>();
  return (
    <PlaceholderLayout
      icon="🎨"
      eyebrow="Fase 3 · Próximamente"
      title="Editor Privado de Puertas"
      description="Aquí personalizarás cada puerta (Polaroid 3D, Raspa y Gana, Vinilo, Carta con sello de cera y Stories), configurarás tu PIN y verás las reacciones en vivo."
      badge={token ? `Token: ${token.slice(0, 12)}...` : 'Ruta activa: /editar/:token'}
    />
  );
}

export function AdminPlaceholderPage() {
  return (
    <PlaceholderLayout
      icon="🛡️"
      eyebrow="Fase 3 · Próximamente"
      title="Panel de Administración"
      description="Panel protegido con Supabase Auth para verificar códigos de pedido (ADV-XXXX) pagados por WhatsApp/DeUna! y activar calendarios a estado publicado."
      badge="Ruta activa: /admin"
    />
  );
}
