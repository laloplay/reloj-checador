import { useEffect, useRef, useState, useCallback } from 'react';
import {
  Bell,
  Camera as CameraIcon,
  Camera,
  Clock3,
  RefreshCw,
  X,
  AlertCircle,
  AlertTriangle,
  User,
  HelpCircle,
  CheckCircle2,
  XCircle,
  LoaderCircle,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { useClock } from '../hooks/useClock';
import { useCameraPermission } from '../hooks/useCameraPermission';
import { useSpeech } from '../hooks/useSpeech';
import { Logo } from '../components/Logo';
import { useDevice } from '../context/DeviceContext';

const StatusDisplay = ({ icon, title, message, children }) => (
  <div className="apple-aqua-bg relative flex h-screen w-full items-center justify-center overflow-hidden px-4 text-[#F3FAFA]">
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className="absolute -left-24 -top-24 h-96 w-96 rounded-full bg-[#85CED1]/50 blur-3xl" />
      <div className="absolute -bottom-24 -right-20 h-112 w-md rounded-full bg-[#0E3A42]/60 blur-3xl" />
    </div>
    <div className="apple-glass-panel relative z-10 w-full max-w-sm rounded-4xl p-8 text-center">
      <div className="apple-glass-pill mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full">
        {icon}
      </div>
      <h1 className="text-2xl font-semibold text-[#F3FAFA] drop-shadow-[0_1px_10px_rgba(14,58,66,0.28)]">{title}</h1>
      <p className="mt-2 text-sm text-[#F3FAFA]/85">{message}</p>
      {children && <div className="mt-6">{children}</div>}
    </div>
  </div>
);

// Nuevo componente para el modal de confirmación de registro facial
const ConfirmacionRegistroFacialModal = ({ isOpen, onClose, empleado, onConfirm, cargandoDetalles }) => {
  if (!isOpen || !empleado) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0E3A42]/45 p-4 backdrop-blur-md">
      <div className="apple-glass-sheet w-full max-w-md overflow-hidden rounded-4xl text-[#F3FAFA]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/15 px-7 pb-5 pt-6">
          <div>
            <h2 className="m-0 text-lg font-medium tracking-wide text-[#F3FAFA]">
              {empleado.nombre_completo}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="apple-glass-pill flex h-8 w-8 items-center justify-center rounded-full text-[#F3FAFA] transition"
          >
            <X size={16} />
          </button>
        </div>

        {/* Body */}
        <div className="flex flex-col gap-4 px-7 py-5">
          {cargandoDetalles ? (
            <div className="flex items-center justify-center py-10 text-[#F3FAFA]/85">
              <LoaderCircle className="animate-spin text-[#85CED1]" size={32} />
              <p className="ml-3 text-sm">Cargando detalles...</p>
            </div>
          ) : (
            <div className="rounded-2xl border border-white/20 bg-white/10 p-4 backdrop-blur-md">
              <p className="text-center text-xs text-[#85CED1]">Confirmar datos para registrar rostro:</p>
              <p className="mt-1 text-center text-lg font-semibold text-[#F3FAFA]">{empleado.nombre_completo}</p>
              <div className="mt-4 space-y-2 border-t border-white/15 pt-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-[#F3FAFA]/70">Puesto:</span>
                  <span className="font-medium text-[#F3FAFA]">{empleado.puesto_nombre || 'No asignado'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#F3FAFA]/70">Turno:</span>
                  <span className="font-medium text-[#F3FAFA]">{empleado.turno_nombre || 'No asignado'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#F3FAFA]/70">Ingreso:</span>
                  <span className="font-medium text-[#F3FAFA]">
                    {empleado.fecha_ingreso
                      ? new Date(empleado.fecha_ingreso).toLocaleDateString('es-MX', { year: 'numeric', month: 'long', day: 'numeric' })
                      : 'No asignada'}
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex gap-3 border-t border-white/15 px-7 pb-6 pt-4">
          <button
            type="button"
            onClick={onClose}
            className="apple-glass-pill flex-1 rounded-full py-2.5 text-sm font-medium text-[#F3FAFA] transition"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={cargandoDetalles}
            className="apple-glass-primary flex-2 rounded-full py-2.5 text-sm font-semibold text-[#F3FAFA] transition disabled:cursor-not-allowed disabled:opacity-50"
          >
            Aceptar y Abrir Cámara
          </button>
        </div>
      </div>
    </div>
  );
};

const AppHeader = ({ onOpenPendientes, pendientesCount }) => (
  <header className="apple-glass-panel flex shrink-0 items-center justify-between gap-3 rounded-full px-4 py-2.5 sm:px-6 sm:py-3">
    <Logo size="header" />
    <button
      type="button"
      onClick={onOpenPendientes}
      className="apple-glass-pill relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[#F3FAFA] transition active:scale-95 touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80 sm:h-12 sm:w-12"
      aria-label="Abrir pendientes faciales"
    >
      <Bell size={18} />
      {pendientesCount > 0 && (
        <span className="absolute -right-1 -top-1 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white ring-2 ring-[#17717F]">
          {pendientesCount > 9 ? '9+' : pendientesCount}
        </span>
      )}
    </button>
  </header>
);

const ResultadoOverlay = ({ resultado }) => {
  if (!resultado) return null;
  const { estado, mensaje, detalle, esRetardo, minutosDiferencia, tipo } = resultado;
  const esSalida = tipo === 'salida';
  const esExito = estado === 'exito';
  const esAviso = estado === 'aviso';

  const bgClass = esExito
    ? 'bg-emerald-950/90'
    : esAviso
      ? 'bg-amber-950/92'
      : 'bg-rose-950/90';

  const iconWrapClass = esExito
    ? 'bg-emerald-500/20'
    : esAviso
      ? 'bg-amber-500/20 border border-amber-400/30'
      : 'bg-rose-500/20';

  return (
    <div
      role="status"
      aria-live="polite"
      className={`absolute inset-0 flex items-center justify-center px-5 backdrop-blur-sm ${bgClass}`}
    >
      <div className="max-w-md text-center text-white">
        <div
          className={`mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-full sm:h-20 sm:w-20 ${iconWrapClass}`}
        >
          {esExito ? (
            <CheckCircle2 className="text-emerald-400" size={36} />
          ) : esAviso ? (
            <Clock3 className="text-amber-400" size={36} />
          ) : (
            <XCircle className="text-rose-400" size={36} />
          )}
        </div>
        <p className={`mb-1 text-lg font-semibold sm:text-xl ${esAviso ? 'text-amber-100' : 'text-white'}`}>
          {mensaje || (esExito ? 'Operación completada' : esAviso ? 'Aún no es tu hora de entrada' : 'Ocurrió un error')}
        </p>
        {esAviso && detalle ? (
          <p className="mt-2 text-sm leading-relaxed text-amber-200/95 sm:text-base">{detalle}</p>
        ) : esExito && esSalida ? (
          <p className="text-sm text-emerald-200">¡Nos vemos mañana!</p>
        ) : esExito && esRetardo ? (
          <p className="text-sm text-amber-300">
            Registrado con {typeof minutosDiferencia === 'number' ? `${minutosDiferencia} min ` : ''}de retardo
          </p>
        ) : esExito && tipo === 'entrada' ? (
          <p className="text-sm text-emerald-200">Entrada registrada a tiempo</p>
        ) : null}
      </div>
    </div>
  );
};

const CameraView = ({ videoRef, procesando, resultado, streamActivo, cameraError, onRetryCamera }) => (
  <div className="relative flex-1 min-h-0 px-4 pb-4 sm:px-5 sm:pb-5 lg:px-6 lg:pb-6">
    <div className="relative h-full w-full">
      <div className="apple-glass-pill absolute left-4 top-4 z-10 inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-[10px] font-medium uppercase tracking-[0.2em] text-[#F3FAFA] drop-shadow-[0_1px_6px_rgba(14,58,66,0.35)] sm:left-5 sm:top-5 sm:text-[11px]">
        <span className="relative flex h-2 w-2">
          {streamActivo && (
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#85CED1] opacity-85 motion-reduce:animate-none" />
          )}
          <span
            className={`relative inline-flex h-2 w-2 rounded-full ${
              streamActivo ? 'bg-[#85CED1]' : cameraError ? 'bg-rose-400' : 'bg-white/60'
            }`}
          />
        </span>
        <Camera size={13} className="text-[#F3FAFA]" />
        {streamActivo ? 'Cámara activa' : cameraError ? 'Cámara no disponible' : 'Iniciando cámara'}
      </div>

      <div className="relative h-full min-h-50 overflow-hidden rounded-3xl border border-white/30 bg-[#0E3A42]/35 shadow-[inset_0_1px_1px_rgba(255,255,255,0.45),0_16px_42px_rgba(8,34,39,0.28)] sm:rounded-[1.75rem]">
        <video ref={videoRef} autoPlay playsInline muted className="h-full w-full object-cover object-center" />
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_50%,rgba(14,58,66,0.28)_100%)]" />

        {cameraError && (
          <div className="absolute inset-0 flex items-center justify-center bg-[#0E3A42]/80 px-6 text-center backdrop-blur-xl">
            <div>
              <AlertCircle className="mx-auto mb-3 text-rose-300" size={32} />
              <p className="mb-1 text-sm font-medium text-[#F3FAFA] sm:text-base">No se pudo acceder a la cámara</p>
              <p className="mb-4 text-xs text-[#F3FAFA]/75 sm:text-sm">Revisa los permisos del navegador e inténtalo de nuevo.</p>
              <button
                type="button"
                onClick={onRetryCamera}
                className="apple-glass-pill inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-medium text-[#F3FAFA] transition active:scale-95 touch-manipulation"
              >
                <RefreshCw size={14} />
                Reintentar
              </button>
            </div>
          </div>
        )}

        {!cameraError && !streamActivo && (
          <div className="absolute inset-0 flex items-center justify-center bg-[#0E3A42]/60 backdrop-blur-xl">
            <div className="text-center">
              <div className="mx-auto mb-3 h-9 w-9 animate-spin rounded-full border-2 border-white/25 border-b-[#85CED1]" />
              <p className="text-sm font-medium text-[#F3FAFA]">Iniciando cámara...</p>
            </div>
          </div>
        )}

        {procesando && (
          <div className="absolute inset-0 flex items-center justify-center bg-[#0E3A42]/65 backdrop-blur-xl">
            <div className="text-center">
              <div className="mx-auto mb-3 h-11 w-11 animate-spin rounded-full border-2 border-white/25 border-b-[#85CED1]" />
              <p className="text-sm font-medium tracking-wide text-[#F3FAFA] sm:text-base">Verificando...</p>
            </div>
          </div>
        )}

        <ResultadoOverlay resultado={resultado} />
      </div>
    </div>
  </div>
);

const PendientesSidePanel = ({ isOpen, onClose, pendientes, onSelect, isLoading }) => (
  <div className={`fixed inset-0 z-40 flex ${isOpen ? '' : 'pointer-events-none'}`} aria-hidden={!isOpen}>
    <button
      type="button"
      onClick={onClose}
      tabIndex={isOpen ? 0 : -1}
      className={`absolute inset-0 bg-[#0E3A42]/40 backdrop-blur-sm transition-opacity duration-300 motion-reduce:transition-none ${
        isOpen ? 'opacity-100' : 'opacity-0'
      }`}
      aria-label="Cerrar panel"
    />
    <div
      className={`apple-glass-sheet relative ml-auto flex h-full w-full max-w-md flex-col text-[#F3FAFA] transition-transform duration-300 ease-out motion-reduce:transition-none ${
        isOpen ? 'translate-x-0' : 'translate-x-full'
      }`}
    >
      <div className="flex shrink-0 items-center justify-between gap-3 border-b border-white/15 p-4 sm:p-5">
        <div className="min-w-0">
          <h2 className="truncate text-xl font-semibold text-[#F3FAFA]">Registro facial pendiente</h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          tabIndex={isOpen ? 0 : -1}
          className="apple-glass-pill flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[#F3FAFA] transition active:scale-95 touch-manipulation"
          aria-label="Cerrar panel de pendientes"
        >
          <X size={18} />
        </button>
      </div>

      <div className="flex-1 space-y-3 overflow-y-auto p-4 sm:p-5">

        {isLoading ? (
          <div className="flex flex-col items-center justify-center gap-3 py-10 text-[#F3FAFA]/80">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-white/25 border-b-[#85CED1]" />
            <p className="text-sm">Cargando pendientes...</p>
          </div>
        ) : pendientes.length === 0 ? (
          <div className="rounded-2xl border border-white/15 bg-white/10 p-5 text-center text-sm text-[#F3FAFA]/80 backdrop-blur-md">
            No hay empleados con registro pendiente.
          </div>
        ) : (
          pendientes.map((empleado) => (
            <button
              key={empleado.id}
              type="button"
              onClick={() => onSelect(empleado)}
              tabIndex={isOpen ? 0 : -1}
              className="apple-glass-pill w-full touch-manipulation rounded-2xl p-4 text-left transition active:scale-[0.98]"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate font-semibold text-[#F3FAFA]">{empleado.nombre_completo}</p>
                  <p className="mt-1 truncate text-sm text-[#85CED1]">{empleado.sucursal_nombre || 'Sin sucursal'}</p>
                  <p className="mt-2 text-xs font-medium text-amber-200">Expira en: {empleado.tiempo_restante_texto || 'N/A'}</p>
                </div>
                <span className="shrink-0 rounded-full border border-rose-300/30 bg-rose-500/25 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-rose-100">
                  Pendiente
                </span>
              </div>
            </button>
          ))
        )}
      </div>
    </div>
  </div>
);

export function CheckIn() {
  const { tipo } = useDevice();
  const { permission, requestPermission } = useCameraPermission();
  const { reproducirChecada, desbloquearAudio } = useSpeech();

  const { hora, fecha } = useClock();

  const [procesando, setProcesando] = useState(false);
  const [processingType, setProcessingType] = useState(null);
  const [resultado, setResultado] = useState(null);
  const [streamActivo, setStreamActivo] = useState(false);
  const [cameraError, setCameraError] = useState(false);
  const [pendientesFacial, setPendientesFacial] = useState([]);
  const [panelPendientesAbierto, setPanelPendientesAbierto] = useState(false);
  const [pendienteSeleccionado, setPendienteSeleccionado] = useState(null);
  const [solicitudEnviando, setSolicitudEnviando] = useState(false);
  const [cargandoPendientes, setCargandoPendientes] = useState(false);
  const [empleadoParaConfirmar, setEmpleadoParaConfirmar] = useState(null); // Empleado para mostrar en el modal
  const [confirmacionModalAbierto, setConfirmacionModalAbierto] = useState(false); // Estado del modal de confirmación
  const [cargandoDetalles, setCargandoDetalles] = useState(false);

  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const mountedRef = useRef(true);
  const resultadoTimeoutRef = useRef(null);

  const detenerCamara = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current?.srcObject) {
      const currentStream = videoRef.current.srcObject;
      if (currentStream && typeof currentStream.getTracks === 'function') {
        currentStream.getTracks().forEach((track) => track.stop());
      }
      videoRef.current.srcObject = null;
    }
    setStreamActivo(false);
  }, []);

  const iniciarCamara = useCallback(async () => {
    setCameraError(false);
    try {
      // Detener cualquier stream previo antes de solicitar uno nuevo
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: 'user' },
      });

      // Si el componente se desmontó mientras se resolvía el permiso/cámara, apagar de inmediato
      if (!mountedRef.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }

      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      setStreamActivo(true);
    } catch (error) {
      console.error('Error al acceder a la cámara:', error);
      if (mountedRef.current) {
        setStreamActivo(false);
        setCameraError(true);
      }
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;

    const cargarPendientes = async () => {
      try {
        setCargandoPendientes(true);
        const { data } = await api.get('/empleados/pendientes-facial');
        if (mountedRef.current) {
          setPendientesFacial(Array.isArray(data) ? data : []);
        }
      } catch (error) {
        console.error('Error al cargar pendientes faciales:', error);
      } finally {
        if (mountedRef.current) {
          setCargandoPendientes(false);
        }
      }
    };
    cargarPendientes();

    if (permission === 'granted') {
      iniciarCamara();
    }

    return () => {
      mountedRef.current = false;
      if (resultadoTimeoutRef.current) {
        clearTimeout(resultadoTimeoutRef.current);
      }
      detenerCamara();
    };
  }, [permission, iniciarCamara, detenerCamara]);

  const mostrarResultado = (estadoOExito, mensaje, extras = {}) => {
    const estado =
      typeof estadoOExito === 'string'
        ? estadoOExito
        : estadoOExito
          ? 'exito'
          : 'error';
    const duracionMs = extras.duracionMs || (estado === 'aviso' ? 6000 : 4000);

    if (resultadoTimeoutRef.current) {
      clearTimeout(resultadoTimeoutRef.current);
    }

    setResultado({ estado, mensaje, ...extras });
    resultadoTimeoutRef.current = setTimeout(() => {
      setResultado(null);
      resultadoTimeoutRef.current = null;
    }, duracionMs);
  };

  const capturarImagen = () => {
    if (!canvasRef.current || !videoRef.current) return null;

    const canvas = canvasRef.current;
    const video = videoRef.current;
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    const ctx = canvas.getContext('2d');
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    return canvas.toDataURL('image/jpeg');
  };

  const refrescarPendientes = async () => {
    try {
      const { data } = await api.get('/empleados/pendientes-facial');
      setPendientesFacial(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error('Error al refrescar pendientes faciales:', error);
    }
  };

  const capturarYEnviar = async (checkinType) => {
    if (!canvasRef.current || !videoRef.current || procesando || !streamActivo) return;

    try {
      setProcesando(true);
      setProcessingType(checkinType);
      const imagenBase64 = capturarImagen();

      const response = await api.post('/checadas', {
        imagen: imagenBase64,
        tipo: checkinType,
      });

      const data = response.data;
      const mensajeDeVoz = checkinType === 'salida' ? 'Salida registrada' : 'Entrada registrada';

      await reproducirChecada(data.audio_url, mensajeDeVoz);

      mostrarResultado('exito', checkinType === 'salida' ? 'Salida registrada' : 'Checada registrada', {
        empleadoId: data.empleado_id,
        confianza: data.confianza_facial,
        esRetardo: data.es_retardo,
        minutosDiferencia: data.minutos_diferencia,
        tipo: checkinType,
      });
    } catch (error) {
      const errData = error.response?.data;
      if (errData?.codigo === 'ENTRADA_ANTICIPADA') {
        const nombre = errData.empleado_nombre?.trim();
        const horaRaw = String(errData.hora_permitida || '');
        const matchHora = horaRaw.match(/^(\d{1,2}):(\d{2})/);
        const horaPermitida = matchHora
          ? `${Number(matchHora[1]) % 12 || 12}:${matchHora[2]} ${Number(matchHora[1]) >= 12 ? 'p.m.' : 'a.m.'}`
          : horaRaw;

        reproducirChecada(
          errData.audio_url,
          `${nombre ? `Hola ${nombre}, aún` : 'Aún'} no es tu hora de registro, por favor espera un momento`
        );

        mostrarResultado('aviso', `Puedes checar a partir de las ${horaPermitida}`, {
          duracionMs: 10000,
        });
        return;
      }

      console.error('Error al capturar y enviar:', error);
      mostrarResultado('error', errData?.message || 'No se reconoció el rostro');
    } finally {
      setProcesando(false);
      setProcessingType(null);
    }
  };

  const registrarFacialPendiente = async () => {
    if (!pendienteSeleccionado || !streamActivo) return;

    try {
      setProcesando(true);
      const imagenBase64 = capturarImagen();

      await api.post(`/empleados/${pendienteSeleccionado.id}/foto`, {
        imagen: imagenBase64,
      });

      mostrarResultado(true, `Registro facial de ${pendienteSeleccionado.nombre_completo} completado`);
      setPendienteSeleccionado(null);
      setPanelPendientesAbierto(false);
      await refrescarPendientes();
    } catch (error) {
      console.error('Error al registrar facial pendiente:', error);
      mostrarResultado(false, error.response?.data?.message || 'No se pudo registrar el rostro');
    } finally {
      setProcesando(false);
    }
  };

  const enviarSolicitudCorreccion = async () => {
    if (!pendienteSeleccionado) return;

    try {
      setSolicitudEnviando(true);
      await api.post('/solicitudes-correccion', {
        empleado_id: pendienteSeleccionado.id,
        mensaje: `Solicitud de corrección para ${pendienteSeleccionado.nombre_completo}`,
      });

      mostrarResultado(true, 'Solicitud de corrección enviada al administrador');
      setPendienteSeleccionado(null);
      setPanelPendientesAbierto(false);
    } catch (error) {
      console.error('Error al enviar solicitud de corrección:', error);
      mostrarResultado(false, error.response?.data?.message || 'No se pudo enviar la solicitud');
    } finally {
      setSolicitudEnviando(false);
    }
  };

  const confirmarRegistroFacial = () => {
    setPendienteSeleccionado(empleadoParaConfirmar); // Establece el empleado para el registro facial
    setConfirmacionModalAbierto(false); // Cierra el modal
    setEmpleadoParaConfirmar(null); // Limpia el estado del modal
  };

  const cancelarConfirmacionRegistroFacial = () => {
    setConfirmacionModalAbierto(false);
    setEmpleadoParaConfirmar(null);
    setPendienteSeleccionado(null); // Asegura que no haya empleado seleccionado para registro facial
  };

  const handleSelectPendiente = async (empleado) => {
    setPanelPendientesAbierto(false);
    setPendienteSeleccionado(null); // Limpia la selección anterior para evitar conflictos
    setEmpleadoParaConfirmar(null); // Limpia el empleado anterior del modal
    setCargandoDetalles(true);
    try {
      const { data } = await api.get(`/empleados/${empleado.id}`);
      setEmpleadoParaConfirmar(data); // Guarda el empleado para mostrar en el modal
      setConfirmacionModalAbierto(true); // Abre el modal de confirmación
    } catch (error) {
      console.error('Error al cargar detalles del empleado:', error);
      mostrarResultado(false, 'No se pudieron cargar los detalles del empleado.');
    } finally {
      setCargandoDetalles(false);
    }
  };

  if (permission === 'cargando') {
    return <StatusDisplay
      icon={<LoaderCircle className="animate-spin text-[#F3FAFA]" size={32} />}
      title="Verificando cámara..."
      message="Un momento, por favor."
    />;
  }

  if (permission === 'denied') {
    return <StatusDisplay
      icon={<AlertTriangle className="text-rose-300" size={32} />}
      title="Acceso a la cámara denegado"
      message="Para poder checar, necesitas habilitar el permiso de la cámara en la configuración de tu navegador."
    />;
  }

  if (permission === 'prompt') {
    return <StatusDisplay
      icon={<CameraIcon size={32} className="text-[#F3FAFA]" />}
      title="Se necesita la cámara"
      message="Para registrar tu asistencia, necesitamos acceso a la cámara."
    >
      <button
        onClick={requestPermission}
        className="apple-glass-primary w-full max-w-xs rounded-full px-5 py-3 font-semibold text-[#F3FAFA] transition"
      >
        Activar Cámara
      </button>
    </StatusDisplay>;
  }

  // Si llegamos aquí, el permiso está concedido (permission === 'granted')
  return (
    <div
      className="apple-aqua-bg relative flex h-screen w-full select-none flex-col overflow-hidden text-[#F3FAFA] [-webkit-tap-highlight-color:transparent]"
      style={{ height: '100dvh' }}
    >
      {/* Volúmenes orgánicos estilo wallpaper Apple en Aqua Splash / Marea / Profundo */}
      <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
        <div className="absolute -left-24 -top-24 h-80 w-80 rounded-full bg-[#85CED1]/70 blur-2xl sm:h-120 sm:w-120" />
        <div className="absolute left-[18%] top-[12%] h-64 w-64 rounded-full bg-[#F3FAFA]/25 blur-3xl sm:h-96 sm:w-96" />
        <div className="absolute right-[-6%] top-[22%] h-72 w-72 rounded-full bg-[#85CED1]/45 blur-2xl sm:h-104 sm:w-104" />
        <div className="absolute -bottom-28 right-[8%] h-80 w-80 rounded-full bg-[#0E3A42]/80 blur-3xl sm:h-128 sm:w-lg" />
        <div className="absolute bottom-[10%] left-[12%] h-64 w-64 rounded-full bg-[#17717F]/65 blur-2xl sm:h-96 sm:w-96" />
      </div>

      <div className="relative z-10 mx-auto flex w-full max-w-4xl flex-1 flex-col min-h-0 px-3 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-4 sm:pt-4 sm:pb-4 lg:px-5 lg:pt-5 lg:pb-5">
        <AppHeader onOpenPendientes={() => setPanelPendientesAbierto(true)} pendientesCount={pendientesFacial.length} />

        <main className="mt-3 flex min-h-0 flex-1 flex-col sm:mt-4">
          <section className="apple-glass-panel flex h-full min-h-0 flex-1 flex-col overflow-hidden rounded-4xl sm:rounded-[2.4rem]">
            <div className="shrink-0 border-b border-white/15 px-5 py-4 sm:px-6 sm:py-5 lg:px-7">
              <div>
                <div className="text-4xl font-medium tabular-nums tracking-tight text-[#F3FAFA] drop-shadow-[0_2px_16px_rgba(14,58,66,0.32)] sm:text-5xl lg:text-6xl">
                  {hora}
                </div>
                <div className="mt-1.5 text-sm font-medium text-[#F3FAFA]/85 drop-shadow-[0_1px_8px_rgba(14,58,66,0.28)] sm:text-base lg:text-lg">
                  {fecha}
                </div>
              </div>
            </div>

            <CameraView
              videoRef={videoRef}
              procesando={procesando}
              resultado={resultado}
              streamActivo={streamActivo}
              cameraError={cameraError}
              onRetryCamera={iniciarCamara}
            />
            <canvas ref={canvasRef} className="hidden" />

            <div className="shrink-0 border-t border-white/15 px-5 py-4 sm:px-6 sm:py-5">
              <div className="mx-auto max-w-sm">
                {cargandoDetalles ? (
                  <div className="flex items-center justify-center">
                    <div className="flex flex-col items-center justify-center gap-3 py-10 text-[#F3FAFA]/85">
                      <div className="h-8 w-8 animate-spin rounded-full border-2 border-white/25 border-b-[#85CED1]" />
                      <p className="text-sm font-medium">Cargando datos...</p>
                    </div>
                  </div>
                ) : pendienteSeleccionado ? (
                  <div className="flex flex-col gap-3">
                    <div className="rounded-2xl border border-white/20 bg-white/10 p-4 backdrop-blur-md">
                      <p className="text-center text-xs font-medium text-[#F3FAFA]/80">Registrando rostro para:</p>
                      <p className="mt-1 text-center text-lg font-semibold text-[#F3FAFA]">{pendienteSeleccionado.nombre_completo}</p>
                    </div>

                    <button
                      onClick={registrarFacialPendiente}
                      disabled={procesando || !streamActivo}
                      className="apple-glass-primary flex w-full items-center justify-center gap-2 rounded-full px-5 py-3.5 text-sm font-semibold tracking-wide text-[#F3FAFA] transition active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
                    >
                      <User size={18} />
                      {procesando ? 'Procesando...' : 'Completar registro facial'}
                    </button>
                    <div className="grid grid-cols-2 gap-2.5">
                      <button
                        onClick={enviarSolicitudCorreccion}
                        disabled={solicitudEnviando}
                        className="apple-glass-pill flex items-center justify-center gap-2 rounded-full px-3 py-2.5 text-xs font-medium text-[#F3FAFA] transition active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 touch-manipulation"
                      >
                        <HelpCircle size={14} />
                        {solicitudEnviando ? 'Enviando...' : 'Pedir ayuda'}
                      </button>
                      <button
                        onClick={() => setPendienteSeleccionado(null)} // Cancela el modo de registro facial
                        className="apple-glass-pill flex items-center justify-center gap-2 rounded-full px-3 py-2.5 text-xs font-medium text-[#F3FAFA] transition active:scale-[0.98] touch-manipulation"
                      >
                        <X size={14} />
                        Cancelar
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col gap-2.5">
                    <div className="grid grid-cols-2 gap-3">
                      <button
                        onPointerDownCapture={desbloquearAudio}
                        onClick={() => capturarYEnviar('entrada')}
                        disabled={procesando || !streamActivo}
                        className="apple-glass-primary group flex items-center justify-center gap-2 rounded-full px-5 py-4 text-sm font-semibold tracking-wide text-[#F3FAFA] drop-shadow-[0_1px_6px_rgba(14,58,66,0.3)] transition active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
                      >
                        <RefreshCw
                          size={16}
                          className={`transition-transform ${
                            procesando && processingType === 'entrada' ? 'animate-spin' : 'group-hover:rotate-45'
                          }`}
                        />
                        Entrada
                      </button>
                      <button
                        onPointerDownCapture={desbloquearAudio}
                        onClick={() => capturarYEnviar('salida')}
                        disabled={procesando || !streamActivo}
                        className="apple-glass-pill group flex items-center justify-center gap-2 rounded-full px-5 py-4 text-sm font-medium tracking-wide text-[#F3FAFA] drop-shadow-[0_1px_6px_rgba(14,58,66,0.28)] transition active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
                      >
                        <RefreshCw
                          size={16}
                          className={`transition-transform ${
                            procesando && processingType === 'salida' ? 'animate-spin' : 'group-hover:-rotate-45'
                          }`}
                        />
                        Salida
                      </button>
                    </div>
                    <Link
                      to="/portal"
                      onClick={detenerCamara}
                      className="apple-glass-pill w-full rounded-full px-4 py-2.5 text-center text-xs font-medium text-[#F3FAFA] transition active:scale-[0.98] sm:hidden"
                    >
                      Consultar mis registros
                    </Link>
                  </div>
                )}
              </div>
            </div>
          </section>
        </main>
      </div>

      <PendientesSidePanel
        isOpen={panelPendientesAbierto}
        onClose={() => setPanelPendientesAbierto(false)}
        pendientes={pendientesFacial}
        onSelect={handleSelectPendiente}
        isLoading={cargandoPendientes}
      />

      {/* Modal de confirmación de registro facial */}
      <ConfirmacionRegistroFacialModal
        isOpen={confirmacionModalAbierto}
        onClose={cancelarConfirmacionRegistroFacial}
        empleado={empleadoParaConfirmar}
        onConfirm={confirmarRegistroFacial}
        cargandoDetalles={cargandoDetalles}
      />
      <Link
        to="/portal"
        onClick={detenerCamara}
        className="apple-glass-pill fixed bottom-4 right-4 z-20 hidden rounded-full px-5 py-3 text-sm font-medium text-[#F3FAFA] drop-shadow-[0_1px_6px_rgba(14,58,66,0.3)] transition active:scale-95 sm:bottom-5 sm:right-5 sm:block lg:bottom-6 lg:right-6"
      >
        Consultar mis registros
      </Link>
      {tipo === 'administracion' && (
        <Link
          to="/admin/login"
          onClick={detenerCamara}
          className="apple-glass-pill fixed bottom-4 left-4 z-20 rounded-full px-4 py-2 text-xs font-medium text-[#F3FAFA]/85 transition hover:text-white active:scale-95"
        >
          Admin
        </Link>
      )}
    </div>
  );
}
