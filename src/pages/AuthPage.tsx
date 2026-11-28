import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ChristmasGarland } from '../components/atmosphere/ChristmasGarland';
import { SnowCanvas } from '../components/atmosphere/SnowCanvas';
import { useAuth } from '../contexts/AuthContext';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { BRAND_NAME, BRAND_TAGLINE } from '../utils/envConfig';

interface AuthPageProps {
  mode: 'login' | 'register';
}

export function AuthPage({ mode }: AuthPageProps) {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user, loading: authLoading, refreshProfile } = useAuth();

  const nextPath = searchParams.get('next') || '/mis-calendarios';
  const safeNext = nextPath.startsWith('/') ? nextPath : '/mis-calendarios';

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', 'noche');
  }, []);

  useEffect(() => {
    if (!authLoading && user) {
      navigate(safeNext, { replace: true });
    }
  }, [authLoading, navigate, safeNext, user]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);

    if (!isSupabaseConfigured || !supabase) {
      setErrorMsg(
        'Supabase no está configurado en este entorno. Agrega VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY en .env.'
      );
      return;
    }

    const cleanEmail = email.trim().toLowerCase();
    const cleanName = fullName.trim();

    if (mode === 'register' && cleanName.length < 2) {
      setErrorMsg('Ingresa tu nombre para personalizar tu cuenta.');
      return;
    }

    if (password.length < 6) {
      setErrorMsg('La contraseña debe tener al menos 6 caracteres.');
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'register') {
        const { data, error } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
          options: {
            data: {
              full_name: cleanName,
            },
          },
        });

        if (error) {
          setErrorMsg(error.message);
          return;
        }

        if (data.session) {
          await refreshProfile();
          navigate(safeNext, { replace: true });
        } else {
          setInfoMsg(
            '¡Cuenta creada! Revisa tu correo electrónico para confirmar tu cuenta y luego inicia sesión.'
          );
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });

        if (error) {
          setErrorMsg(
            error.message === 'Invalid login credentials'
              ? 'Correo o contraseña incorrectos. Verifica tus datos.'
              : error.message
          );
          return;
        }

        await refreshProfile();
        navigate(safeNext, { replace: true });
      }
    } finally {
      setSubmitting(false);
    }
  };

  const switchQuery =
    searchParams.get('next') ? `?next=${encodeURIComponent(safeNext)}` : '';

  return (
    <>
      <SnowCanvas />
      <ChristmasGarland />

      <div className="relative z-10 flex min-h-screen flex-col items-center justify-center px-4 py-12">
        <Link
          to="/"
          className="mb-6 flex items-center gap-2.5 no-underline"
        >
          <span
            className="grid h-10 w-10 place-items-center rounded-xl text-[1.15rem] shadow-md"
            style={{
              background: 'var(--door-24)',
              color: 'var(--door-24-text)',
            }}
          >
            🎄
          </span>
          <div className="text-left">
            <div
              className="text-[1.2rem] font-bold leading-tight"
              style={{
                fontFamily: 'var(--font-serif)',
                color: 'var(--text-primary)',
              }}
            >
              {BRAND_NAME}
            </div>
            <div
              className="text-[0.68rem] uppercase tracking-[0.12em]"
              style={{ color: 'var(--accent)' }}
            >
              24 días · Experiencia emocional diaria
            </div>
          </div>
        </Link>

        <div
          className="w-full max-w-[430px] rounded-[28px] p-6 shadow-[0_24px_70px_rgba(0,0,0,0.45)] backdrop-blur-md sm:p-8"
          style={{
            background: 'var(--surface-glass)',
            border: '1px solid var(--border-strong)',
          }}
        >
          <div className="mb-6 text-center">
            <h1
              className="text-[1.65rem] font-medium leading-tight"
              style={{ fontFamily: 'var(--font-serif)' }}
            >
              {mode === 'register'
                ? 'Crea tu cuenta gratis'
                : 'Inicia sesión'}
            </h1>
            <p
              className="mt-1.5 text-[0.86rem]"
              style={{ color: 'var(--text-secondary)' }}
            >
              {mode === 'register'
                ? 'Guarda hasta 5 borradores, sube fotos y publica cuando quieras.'
                : BRAND_TAGLINE}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            {mode === 'register' && (
              <div>
                <label
                  htmlFor="auth-fullname"
                  className="mb-1.5 block text-[0.82rem] font-semibold"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  Tu nombre
                </label>
                <input
                  id="auth-fullname"
                  type="text"
                  required
                  maxLength={60}
                  autoComplete="name"
                  placeholder="Ej. Darío Paredes"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full rounded-xl px-4 py-3 text-[0.94rem] outline-none"
                  style={{
                    background: 'rgba(0,0,0,0.34)',
                    border: '1px solid var(--border-subtle)',
                    color: 'var(--text-primary)',
                  }}
                />
              </div>
            )}

            <div>
              <label
                htmlFor="auth-email"
                className="mb-1.5 block text-[0.82rem] font-semibold"
                style={{ color: 'var(--text-secondary)' }}
              >
                Correo electrónico
              </label>
              <input
                id="auth-email"
                type="email"
                required
                autoComplete="email"
                placeholder="tu-correo@ejemplo.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-xl px-4 py-3 text-[0.94rem] outline-none"
                style={{
                  background: 'rgba(0,0,0,0.34)',
                  border: '1px solid var(--border-subtle)',
                  color: 'var(--text-primary)',
                }}
              />
            </div>

            <div>
              <label
                htmlFor="auth-password"
                className="mb-1.5 block text-[0.82rem] font-semibold"
                style={{ color: 'var(--text-secondary)' }}
              >
                Contraseña
              </label>
              <input
                id="auth-password"
                type="password"
                required
                minLength={6}
                autoComplete={
                  mode === 'register' ? 'new-password' : 'current-password'
                }
                placeholder="Mínimo 6 caracteres"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-xl px-4 py-3 text-[0.94rem] outline-none"
                style={{
                  background: 'rgba(0,0,0,0.34)',
                  border: '1px solid var(--border-subtle)',
                  color: 'var(--text-primary)',
                }}
              />
            </div>

            {errorMsg && (
              <div className="rounded-xl border border-rose-400/50 bg-rose-950/50 px-3.5 py-2.5 text-[0.82rem] text-rose-200">
                ⚠️ {errorMsg}
              </div>
            )}

            {infoMsg && (
              <div className="rounded-xl border border-emerald-400/50 bg-emerald-950/50 px-3.5 py-2.5 text-[0.82rem] text-emerald-200">
                ✓ {infoMsg}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="primary-cta mt-1 w-full justify-center !py-3.5 !text-[0.95rem] disabled:opacity-60"
            >
              {submitting
                ? mode === 'register'
                  ? 'Creando cuenta...'
                  : 'Ingresando...'
                : mode === 'register'
                  ? 'Crear cuenta gratis →'
                  : 'Entrar a mi cuenta →'}
            </button>
          </form>

          <div
            className="mt-5 border-t pt-4 text-center text-[0.84rem]"
            style={{
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-secondary)',
            }}
          >
            {mode === 'register' ? (
              <>
                ¿Ya tienes cuenta?{' '}
                <Link
                  to={`/login${switchQuery}`}
                  className="font-bold underline"
                  style={{ color: 'var(--accent-strong)' }}
                >
                  Iniciar sesión
                </Link>
              </>
            ) : (
              <>
                ¿Aún no tienes cuenta?{' '}
                <Link
                  to={`/registro${switchQuery}`}
                  className="font-bold underline"
                  style={{ color: 'var(--accent-strong)' }}
                >
                  Crear cuenta gratis
                </Link>
              </>
            )}
          </div>
        </div>

        <Link
          to="/"
          className="mt-5 text-[0.82rem] underline opacity-75 hover:opacity-100"
          style={{ color: 'var(--text-secondary)' }}
        >
          ← Volver al inicio
        </Link>
      </div>
    </>
  );
}
