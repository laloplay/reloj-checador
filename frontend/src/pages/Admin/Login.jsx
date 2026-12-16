import { useContext, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { LockKeyhole, LogIn, UserRound } from 'lucide-react';
import api from '../../services/api';
import { AuthContext } from '../../context/AuthContext';
import { Logo } from '../../components/Logo';

export function AdminLogin() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useContext(AuthContext);

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [cargando, setCargando] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    const cleanUsername = username.trim();

    if (!cleanUsername || !password) {
      setError('Por favor completa todos los campos');
      return;
    }

    try {
      setCargando(true);
      const response = await api.post('/auth/login', {
        username: cleanUsername,
        password,
      });
      const { token } = response.data;

      login(token);
      const destino = location.state?.from?.pathname || '/admin/dashboard';
      navigate(destino, { replace: true });
    } catch (err) {
      setError(
        err.response?.data?.message || 'Error al iniciar sesión. Intenta de nuevo.'
      );
    } finally {
      setCargando(false);
    }
  };

  return (
    <div
      className="apple-aqua-bg relative flex min-h-screen w-full items-center justify-center overflow-hidden p-3 text-[#F3FAFA] [-webkit-tap-highlight-color:transparent] sm:p-4"
      style={{ minHeight: '100dvh' }}
    >
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -left-24 -top-24 h-80 w-80 rounded-full bg-[#85CED1]/70 blur-2xl sm:h-[30rem] sm:w-[30rem]" />
        <div className="absolute left-[18%] top-[12%] h-64 w-64 rounded-full bg-[#F3FAFA]/25 blur-3xl sm:h-96 sm:w-96" />
        <div className="absolute right-[-6%] top-[22%] h-72 w-72 rounded-full bg-[#85CED1]/45 blur-2xl sm:h-[26rem] sm:w-[26rem]" />
        <div className="absolute -bottom-28 right-[8%] h-80 w-80 rounded-full bg-[#0E3A42]/80 blur-3xl sm:h-[32rem] sm:w-[32rem]" />
        <div className="absolute bottom-[10%] left-[12%] h-64 w-64 rounded-full bg-[#17717F]/65 blur-2xl sm:h-96 sm:w-96" />
      </div>

      <div className="relative z-10 w-full max-w-md">
        <header className="apple-glass-panel mb-4 flex items-center justify-center rounded-full px-5 py-3 sm:mb-5">
          <Logo size="header" />
        </header>

        <main className="apple-glass-panel overflow-hidden rounded-[2rem]">
          <div className="border-b border-white/15 p-5 sm:p-7">
            <h1 className="text-3xl font-medium tracking-tight text-[#F3FAFA] drop-shadow-[0_2px_14px_rgba(14,58,66,0.3)] sm:text-4xl">
              Panel Admin
            </h1>
            <p className="mt-2 text-sm text-[#F3FAFA]/80 sm:text-base">
              Ingresa tus credenciales para continuar.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5 p-5 sm:p-7">
            <div>
              <label className="mb-2 block text-sm font-medium tracking-wide text-[#F3FAFA]/90">
                Usuario
              </label>
              <div className="relative">
                <UserRound className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#85CED1]" size={17} />
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  onBlur={() => setUsername((prev) => prev.trim())}
                  placeholder="admin"
                  autoComplete="username"
                  className="apple-glass-input w-full rounded-2xl py-3 pl-11 pr-4 text-sm transition"
                />
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium tracking-wide text-[#F3FAFA]/90">
                Contraseña
              </label>
              <div className="relative">
                <LockKeyhole className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#85CED1]" size={17} />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  autoComplete="current-password"
                  className="apple-glass-input w-full rounded-2xl py-3 pl-11 pr-4 text-sm transition"
                />
              </div>
            </div>

            {error && (
              <div className="rounded-2xl border border-rose-300/35 bg-rose-500/20 p-3 backdrop-blur-md">
                <p className="text-sm text-rose-100">{error}</p>
              </div>
            )}

            <button
              type="submit"
              disabled={cargando}
              className="apple-glass-primary flex w-full items-center justify-center gap-2 rounded-full py-3.5 font-semibold tracking-wide text-[#F3FAFA] transition active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {cargando ? (
                <>
                  <div className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-b-white" />
                  Ingresando...
                </>
              ) : (
                <>
                  <LogIn size={18} />
                  Ingresar
                </>
              )}
            </button>
          </form>
        </main>

        <p className="mt-5 text-center text-xs tracking-wide text-[#F3FAFA]/70">
          Reloj Checador © 2026 UNIFAM
        </p>
      </div>
    </div>
  );
}
