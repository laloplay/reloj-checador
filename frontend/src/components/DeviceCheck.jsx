import { useState } from 'react';
import { LoaderCircle, ShieldAlert, LockKeyhole, RefreshCw } from 'lucide-react';
import { useDevice } from '../context/DeviceContext';

/**
 * DeviceCheck — guardián único de acceso por dispositivo.
 *
 * Solo renderiza `children` cuando estado === 'aprobado'.
 * Para cualquier otro estado muestra el UI correspondiente.
 * No hace ninguna verificación propia: lee exclusivamente del DeviceContext.
 */
export function DeviceCheck({ children }) {
  const { estado, fingerprint, registrar, reintentar } = useDevice();
  const [nombreDispositivo, setNombreDispositivo] = useState('');
  const [ubicacion, setUbicacion] = useState('');
  const [formError, setFormError] = useState('');
  const [enviando, setEnviando] = useState(false);

  const handleRegistroSubmit = async (e) => {
    e.preventDefault();
    if (!nombreDispositivo.trim()) {
      setFormError('El nombre del dispositivo es obligatorio.');
      return;
    }
    if (!fingerprint) {
      setFormError('No se pudo identificar este dispositivo. Recarga la página.');
      return;
    }
    setFormError('');
    setEnviando(true);

    try {
      await registrar({
        nombre_dispositivo: nombreDispositivo,
        ubicacion,
      });
    } catch (error) {
      console.error('Error al registrar el dispositivo:', error);
      if (error.response && error.response.status === 409) {
        return;
      }
      setFormError('No se pudo enviar la solicitud. Intenta de nuevo.');
    } finally {
      setEnviando(false);
    }
  };

  // ✅ Dispositivo aprobado: renderiza el contenido protegido
  if (estado === 'aprobado') {
    return children;
  }

  // Formulario de registro para dispositivos nuevos
  if (estado === 'mostrar_formulario') {
    return (
      <div className="apple-aqua-bg relative flex h-screen w-full items-center justify-center overflow-hidden p-4 text-[#F3FAFA]">
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute -left-24 -top-24 h-80 w-80 rounded-full bg-[#85CED1]/70 blur-2xl sm:h-[30rem] sm:w-[30rem]" />
          <div className="absolute -bottom-28 right-[8%] h-80 w-80 rounded-full bg-[#0E3A42]/80 blur-3xl sm:h-[32rem] sm:w-[32rem]" />
        </div>
        <div className="apple-glass-panel relative z-10 w-full max-w-sm rounded-[2rem] p-7 text-center">
          <div className="apple-glass-pill mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full">
            <LockKeyhole className="text-[#F3FAFA]" size={30} />
          </div>
          <h1 className="text-2xl font-semibold text-[#F3FAFA]">Registro de Dispositivo</h1>
          <p className="mb-6 mt-2 text-sm text-[#F3FAFA]/80">Este dispositivo no está autorizado. Por favor, identifícalo para solicitar acceso.</p>
          <form onSubmit={handleRegistroSubmit} className="space-y-4 text-left">
            <div>
              <label htmlFor="nombre" className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-[#F3FAFA]/85">Nombre del dispositivo</label>
              <input
                type="text"
                id="nombre"
                value={nombreDispositivo}
                onChange={(e) => setNombreDispositivo(e.target.value)}
                className="apple-glass-input w-full rounded-2xl px-3.5 py-2.5 text-sm transition"
                placeholder="Ej: Tablet Recepción"
                required
              />
            </div>
            <div>
              <label htmlFor="ubicacion" className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-[#F3FAFA]/85">Ubicación (opcional)</label>
              <input
                type="text"
                id="ubicacion"
                value={ubicacion}
                onChange={(e) => setUbicacion(e.target.value)}
                className="apple-glass-input w-full rounded-2xl px-3.5 py-2.5 text-sm transition"
                placeholder="Ej: Entrada principal"
              />
            </div>
            {formError && <p className="text-sm text-rose-200">{formError}</p>}
            <button type="submit" disabled={enviando} className="apple-glass-primary w-full rounded-full px-4 py-3 text-sm font-semibold text-[#F3FAFA] transition disabled:opacity-50">
              {enviando ? 'Enviando...' : 'Solicitar Autorización'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  const renderStatus = (icon, title, message, action = null) => (
    <div className="apple-aqua-bg relative flex h-screen w-full items-center justify-center overflow-hidden p-4 text-[#F3FAFA]">
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -left-24 -top-24 h-80 w-80 rounded-full bg-[#85CED1]/70 blur-2xl sm:h-[30rem] sm:w-[30rem]" />
        <div className="absolute -bottom-28 right-[8%] h-80 w-80 rounded-full bg-[#0E3A42]/80 blur-3xl sm:h-[32rem] sm:w-[32rem]" />
      </div>
      <div className="apple-glass-panel relative z-10 w-full max-w-sm rounded-[2rem] p-8 text-center">
        <div className="apple-glass-pill mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full">
          {icon}
        </div>
        <h1 className="text-2xl font-semibold text-[#F3FAFA]">{title}</h1>
        <p className="mt-2 text-sm text-[#F3FAFA]/80">{message}</p>
        {action}
      </div>
    </div>
  );

  if (estado === 'cargando') {
    return renderStatus(
      <LoaderCircle className="animate-spin text-[#F3FAFA]" size={32} />,
      'Verificando dispositivo...',
      'Por favor, espera un momento.',
    );
  }

  if (estado === 'pendiente') {
    return renderStatus(
      <ShieldAlert className="text-amber-300" size={32} />,
      'Solicitud Enviada',
      'Este dispositivo necesita ser aprobado por un administrador para poder continuar.',
    );
  }

  if (estado === 'rechazado') {
    return renderStatus(
      <ShieldAlert className="text-rose-300" size={32} />,
      'Dispositivo rechazado',
      'El acceso desde este dispositivo ha sido denegado.',
    );
  }

  // Estado: 'error_verificacion' u cualquier estado desconocido.
  // Nunca dejar al usuario en pantalla en blanco: mostrar error con opción de reintento.
  return renderStatus(
    <ShieldAlert className="text-rose-300" size={32} />,
    'Error de Verificación',
    'No se pudo conectar con el servidor para verificar este dispositivo.',
    reintentar && (
      <button
        onClick={reintentar}
        className="apple-glass-primary mt-6 inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold text-[#F3FAFA] transition"
      >
        <RefreshCw size={16} />
        Reintentar
      </button>
    ),
  );
}
