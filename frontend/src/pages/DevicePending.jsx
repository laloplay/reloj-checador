import { useLocation } from 'react-router-dom';
import { Clock, ShieldAlert } from 'lucide-react';
import { Logo } from '../components/Logo';

export function DevicePending({ estado: estadoProp }) {
  const location = useLocation();
  const estado = estadoProp || location.state?.estado ||'pendiente';

  const isPendiente = estado === 'pendiente';
  const titulo = isPendiente ? 'Dispositivo en espera' : 'Dispositivo no autorizado';
  const mensaje = isPendiente
    ? 'Este dispositivo está en espera de aprobación del administrador.'
    : 'Este dispositivo no tiene autorización para usar el sistema.';
  const Icon = isPendiente ? Clock : ShieldAlert;

  return (
    <div className="apple-aqua-bg relative flex min-h-screen flex-col items-center justify-center overflow-hidden p-4 text-[#F3FAFA]">
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -left-24 -top-24 h-80 w-80 rounded-full bg-[#85CED1]/70 blur-2xl sm:h-120 sm:w-120" />
        <div className="absolute -bottom-28 right-[8%] h-80 w-80 rounded-full bg-[#0E3A42]/80 blur-3xl sm:h-128 sm:w-lg" />
      </div>

      <div className="apple-glass-panel relative z-10 w-full max-w-md rounded-4xl p-8 text-center">
        <div className="mb-6 flex justify-center">
          <Logo size="lg" />
        </div>

        <div className="apple-glass-pill mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full">
          <Icon
            size={40}
            className={isPendiente ? 'text-amber-300' : 'text-rose-300'}
          />
        </div>

        <h1 className="mb-3 text-3xl font-medium tracking-wide text-[#F3FAFA]">
          {titulo}
        </h1>

        <p className="mb-5 text-base leading-relaxed text-[#F3FAFA]/85">
          {mensaje}
        </p>

        <p className="text-xs tracking-wide text-[#F3FAFA]/65">
          Contacta a tu administrador para más información
        </p>
      </div>
    </div>
  );
}
