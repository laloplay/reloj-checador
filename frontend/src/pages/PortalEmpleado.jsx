import { useState, useEffect, useRef, useCallback } from 'react';
import { 
  Camera, Calendar, AlertTriangle, UserCheck,
  LogOut, ArrowLeft, LoaderCircle, AlertCircle, RefreshCw, MinusCircle, XCircle,
  CalendarDays, FileText, Plane, Gift
} from 'lucide-react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { Logo } from '../components/Logo';

const formatearHoraAmPm = (hora) => {
  if (!hora) return '';
  const match = String(hora).trim().match(/^(\d{1,2}):(\d{2})(?::\d{2})?$/);
  if (!match) return String(hora);
  const horas24 = Number(match[1]);
  const minutos = match[2];
  if (Number.isNaN(horas24)) return String(hora);
  const sufijo = horas24 >= 12 ? 'p.m.' : 'a.m.';
  const horas12 = horas24 % 12 || 12;
  return `${String(horas12).padStart(2, '0')}:${minutos} ${sufijo}`;
};

const CONDITION_COLOR_MAP = {
  puntual:    { label: 'Puntual',       icon: UserCheck,     styles: 'bg-emerald-400/20 border border-emerald-200/35 text-emerald-100', color: '#6ee7b7' },
  retardo:    { label: 'Retardo',       icon: AlertTriangle, styles: 'bg-amber-400/22 border border-amber-200/40 text-amber-100',      color: '#fcd34d' },
  falta:      { label: 'Falta',         icon: MinusCircle,   styles: 'bg-rose-400/22 border border-rose-200/40 text-rose-100',         color: '#fda4af' },
  descanso:   { label: 'Descanso',      icon: Calendar,      styles: 'bg-[#85CED1]/25 border border-[#85CED1]/45 text-[#F3FAFA]',     color: '#85CED1' },
  festivo:    { label: 'Día Festivo',   icon: CalendarDays,  styles: 'bg-violet-400/22 border border-violet-200/35 text-violet-100',   color: '#c4b5fd' },
  permiso:    { label: 'Permiso',       icon: FileText,      styles: 'bg-orange-400/22 border border-orange-200/35 text-orange-100',   color: '#fdba74' },
  vacaciones: { label: 'Vacaciones',    icon: Plane,         styles: 'bg-sky-300/22 border border-sky-200/35 text-sky-100',            color: '#7dd3fc' },
  cumpleanos: { label: '¡Felicidades!', icon: Gift,          styles: 'bg-pink-400/22 border border-pink-200/35 text-pink-100',         color: '#f9a8d4' },
  futuro:     { label: 'Futuro',        icon: null,          styles: 'bg-white/10 border border-white/20 text-[#F3FAFA]/75',           color: '#85CED1' },
};

const PortalHeader = ({ onVolver }) => (
  <header className="apple-glass-panel flex shrink-0 items-center justify-between gap-3 rounded-full px-4 py-2.5 sm:px-6 sm:py-3">
    <Logo size="header" />
    <Link
      to="/"
      onClick={onVolver}
      className="apple-glass-pill inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-xs font-medium text-[#F3FAFA] drop-shadow-[0_1px_6px_rgba(14,58,66,0.28)] transition active:scale-95 touch-manipulation sm:text-sm"
    >
      <ArrowLeft size={16} />
      <span className="hidden sm:inline">Volver al inicio</span>
    </Link>
  </header>
);

const CamaraStep = ({ onConsultar, procesando, error, streamActivo, cameraError, videoRef, onRetryCamera }) => (
  <section className="apple-glass-panel flex h-full min-h-0 flex-1 flex-col overflow-hidden rounded-4xl sm:rounded-[2.4rem]">
    <div className="shrink-0 border-b border-white/15 px-5 py-4 sm:px-6 sm:py-5 lg:px-7">
      <div>
        <h1 className="text-3xl font-medium tracking-tight text-[#F3FAFA] drop-shadow-[0_2px_16px_rgba(14,58,66,0.32)] sm:text-4xl lg:text-5xl">
          Portal de Empleado
        </h1>
        <p className="mt-1.5 text-sm font-medium text-[#F3FAFA]/85 drop-shadow-[0_1px_8px_rgba(14,58,66,0.28)] sm:text-base lg:text-lg">
          Consulta tus asistencias y registros del mes.
        </p>
      </div>
    </div>

    <div className="relative flex-1 min-h-0 px-4 py-4 sm:px-5 sm:py-5 lg:px-6 lg:py-6">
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

          {/* Guía facial */}
          {!cameraError && streamActivo && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-45">
              <div className="h-64 w-48 rounded-full border-2 border-dashed border-[#F3FAFA]/80 shadow-[0_0_24px_rgba(133,206,209,0.25)] sm:h-80 sm:w-64" />
            </div>
          )}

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
                <p className="text-sm font-medium tracking-wide text-[#F3FAFA] sm:text-base">Verificando identidad...</p>
              </div>
            </div>
          )}

          {error && !procesando && (
             <div className="absolute inset-0 flex items-center justify-center bg-rose-950/90 px-5 text-center backdrop-blur-md transition-all">
                <div>
                  <XCircle className="mx-auto mb-2 text-rose-300" size={36} />
                  <p className="text-sm font-semibold text-white sm:text-base">{error}</p>
                </div>
             </div>
          )}
        </div>
      </div>
    </div>
    <div className="shrink-0 border-t border-white/15 px-5 py-4 sm:px-6 sm:py-5">
      <div className="mx-auto flex max-w-sm justify-center">
        <button
          onClick={onConsultar}
          disabled={procesando || !streamActivo}
          className="apple-glass-primary group flex w-full items-center justify-center gap-2 rounded-full px-6 py-4 text-sm font-semibold tracking-wide text-[#F3FAFA] drop-shadow-[0_1px_6px_rgba(14,58,66,0.3)] transition active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80 sm:w-auto"
        >
          {procesando ? (
            <LoaderCircle className="animate-spin" size={18} />
          ) : (
            <Camera size={18} className="transition-transform group-hover:scale-110" />
          )}
          {procesando ? 'Verificando...' : 'Consultar mis registros'}
        </button>
      </div>
    </div>
  </section>
);

const DiaRow = ({ dia }) => {
  const [tooltipActivo, setTooltipActivo] = useState(null); // Guarda el índice de la condición

  const isFuture = dia.es_futuro;
  
  let rowBg;
  if (dia.asistencia_en_dia_no_laborable) {
    rowBg = 'bg-[#85CED1]/20 border-[#85CED1]/40';
  } else if (isFuture) {
    rowBg = 'bg-white/[0.06] border-white/15 opacity-75';
  } else {
    rowBg = 'bg-[#0E3A42]/24 border-white/18';
  }

  const handleToggleTooltip = (index) => {
    setTooltipActivo(prev => (prev === index ? null : index));
  };

  return (
    <div className={`relative flex items-stretch gap-0 rounded-2xl border backdrop-blur-md transition hover:bg-[#0E3A42]/32 ${tooltipActivo !== null ? 'z-20 overflow-visible' : 'z-0 overflow-hidden'} ${rowBg}`}>
      <div className="flex w-1.5 shrink-0 flex-col">
        {!isFuture && dia.condiciones.map((cond, index) => {
          const config = CONDITION_COLOR_MAP[cond.tipo];
          if (!config) return null;
          return <div key={index} className="flex-1" style={{ backgroundColor: config.color }} title={config.label} />;
        })}
      </div>
      <div className="flex grow items-center justify-between gap-4 px-4 py-3">
        <div className="flex items-center gap-4">
          <div className="w-10 text-center">
            <div className="text-lg font-semibold text-[#F3FAFA]">{dia.dia_num}</div>
            <div className="text-xs capitalize text-[#F3FAFA]/70">{dia.dia_semana.substring(0, 3)}</div>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {isFuture ? <div className="text-sm text-[#F3FAFA]/55">Día futuro</div> : dia.condiciones.map((cond, index) => {
              const config = CONDITION_COLOR_MAP[cond.tipo];
              if (!config) return null;
              const Icono = config.icon;
              const hasMotivo = ['permiso', 'vacaciones', 'descanso', 'festivo', 'cumpleanos'].includes(cond.tipo) && cond.motivo;
              return (
                <div key={index} title={hasMotivo ? '' : config.label} className={`relative flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold backdrop-blur-sm ${config.styles}`} onMouseEnter={hasMotivo ? () => setTooltipActivo(index) : undefined} onMouseLeave={hasMotivo ? () => setTooltipActivo(null) : undefined} onClick={hasMotivo ? () => handleToggleTooltip(index) : undefined}>
                  {Icono && <Icono size={13} />}
                  <span>{cond.label}</span>
                  {hasMotivo && tooltipActivo === index && (<div className="apple-glass-sheet absolute bottom-full left-1/2 z-50 mb-2 w-48 -translate-x-1/2 rounded-2xl px-3.5 py-2.5 text-xs text-[#F3FAFA] shadow-xl"><p className="mb-1 text-[10px] font-medium uppercase tracking-wide text-[#85CED1]">Motivo</p><p>{cond.motivo}</p></div>)}
                </div>
              );
            })}
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-4">
          {dia.hora_entrada && (
            <div className="rounded-full border border-white/20 bg-white/10 px-3 py-1 font-mono text-xs text-[#F3FAFA] sm:text-sm">
              <span>{formatearHoraAmPm(dia.hora_entrada)}</span>
              <span className="mx-1.5 opacity-60">→</span>
              <span>{formatearHoraAmPm(dia.hora_salida) || '--:--'}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const ResumenStep = ({ data, onCerrar, segundos }) => {
  const { empleado, resumen } = data;

  return (
    <section className="apple-glass-panel flex h-full min-h-0 flex-1 flex-col overflow-hidden rounded-4xl sm:rounded-[2.4rem]">
      {/* Header del Resumen */}
      <div className="flex shrink-0 flex-col justify-between gap-4 border-b border-white/15 px-5 py-4 sm:flex-row sm:items-center sm:px-6 sm:py-5">
        <div className="flex items-center gap-4">
          <div className="apple-glass-pill flex h-14 w-14 items-center justify-center rounded-full sm:h-16 sm:w-16">
            <UserCheck className="text-[#F3FAFA]" size={26} />
          </div>
          <div className="min-w-0">
            <h2 className="truncate text-xl font-semibold text-[#F3FAFA] drop-shadow-[0_1px_10px_rgba(14,58,66,0.3)] sm:text-2xl">
              {empleado.nombre_completo}
            </h2>
            <p className="truncate text-sm text-[#F3FAFA]/80">
              {empleado.puesto_nombre || 'Sin puesto'} <span className="mx-1.5 text-white/35">•</span> {empleado.sucursal_nombre || 'Sin sucursal'}
            </p>
          </div>
        </div>
        <div className="flex flex-row items-center justify-between gap-2.5 sm:flex-col sm:items-end">
          <button 
            onClick={onCerrar} 
            className="apple-glass-pill flex items-center gap-2 rounded-full px-4 py-2.5 text-xs font-medium text-[#F3FAFA] transition active:scale-95 touch-manipulation sm:text-sm"
          >
            <LogOut size={16} /> Cerrar Sesión
          </button>
          <span className="text-xs text-[#F3FAFA]/75">Cierre automático en {segundos}s</span>
        </div>
      </div>

      {/* Contenido scrolleable */}
      <div className="flex-1 min-h-0 overflow-y-auto px-5 py-5 sm:px-6 sm:py-6 custom-scrollbar">
        <div className="mx-auto max-w-4xl space-y-6">
          <h3 className="text-center text-lg font-medium capitalize tracking-wide text-[#F3FAFA] drop-shadow-[0_1px_8px_rgba(14,58,66,0.28)] sm:text-left sm:text-xl">
            Resumen de {resumen.mes}
          </h3>
          
          {/* Estadísticas */}
          <div className="grid grid-cols-3 gap-3 sm:gap-4">
            {Object.entries({ 
              Asistencias: resumen.asistencias, 
              Retardos: resumen.retardos, 
              Faltas: resumen.faltas
            }).map(([label, value]) => (
              <div key={label} className="apple-glass-pill rounded-3xl p-4 text-center sm:p-5">
                <p className="text-3xl font-semibold tracking-tight text-[#F3FAFA] drop-shadow-[0_2px_10px_rgba(14,58,66,0.28)] sm:text-4xl">
                  {value}
                </p>
                <p className="mt-1 text-[10px] font-medium uppercase tracking-[0.2em] text-[#F3FAFA]/80 sm:text-xs">
                  {label}
                </p>
              </div>
            ))}
          </div>

          {/* Calendario / Lista de Días */}
          <div className="space-y-2.5">
            {resumen.dias.map((dia) => <DiaRow key={dia.fecha} dia={dia} />)}
          </div>
        </div>
      </div>
    </section>
  );
};

export function PortalEmpleado() {
  const [paso, setPaso] = useState('camara');
  const [procesando, setProcesando] = useState(false);
  const [empleadoData, setEmpleadoData] = useState(null);
  
  // Estados de cámara refactorizados para igualar a CheckIn
  const [streamActivo, setStreamActivo] = useState(false);
  const [cameraError, setCameraError] = useState(false);
  const [errorMensaje, setErrorMensaje] = useState(null);
  
  const [segundosRestantes, setSegundosRestantes] = useState(30);

  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const timerRef = useRef(null);
  const streamRef = useRef(null);
  const mountedRef = useRef(true);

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
    try {
      setCameraError(false);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
      }
      // Se utiliza una resolución similar al componente CheckIn
      const mediaStream = await navigator.mediaDevices.getUserMedia({ 
        video: { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: 'user' } 
      });
      if (!mountedRef.current) {
        mediaStream.getTracks().forEach((track) => track.stop());
        return;
      }
      streamRef.current = mediaStream;
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
      }
      setStreamActivo(true);
    } catch (err) {
      console.error("Error al acceder a la cámara:", err);
      if (mountedRef.current) {
        setStreamActivo(false);
        setCameraError(true);
      }
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    if (paso === 'camara') {
      iniciarCamara();
    } else {
      detenerCamara();
    }
    return () => {
      mountedRef.current = false;
      detenerCamara();
    };
  }, [paso, iniciarCamara, detenerCamara]);

  const handleCerrarSesion = useCallback(() => {
    setPaso('camara');
    setEmpleadoData(null);
    setErrorMensaje(null);
    clearInterval(timerRef.current);
  }, []);

  const resetTimer = useCallback(() => {
    setSegundosRestantes(30);
  }, []);

  useEffect(() => {
    if (paso === 'resumen') {
      resetTimer();
      window.addEventListener('scroll', resetTimer, { passive: true });
      window.addEventListener('click', resetTimer);
      window.addEventListener('touchstart', resetTimer, { passive: true });

      timerRef.current = setInterval(() => {
        setSegundosRestantes(prev => {
          if (prev <= 1) {
            handleCerrarSesion();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }

    return () => {
      clearInterval(timerRef.current);
      window.removeEventListener('scroll', resetTimer);
      window.removeEventListener('click', resetTimer);
      window.removeEventListener('touchstart', resetTimer);
    };
  }, [paso, resetTimer, handleCerrarSesion]);

  const capturarImagen = () => {
    if (!canvasRef.current || !videoRef.current || !streamActivo) return null;
    const canvas = canvasRef.current;
    const video = videoRef.current;
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/jpeg');
  };

  const mostrarError = (msg) => {
    setErrorMensaje(msg);
    setTimeout(() => setErrorMensaje(null), 5000);
  };

  const handleConsultar = async () => {
    const imagenBase64 = capturarImagen();
    if (!imagenBase64) {
      mostrarError("No se pudo capturar la imagen. Intenta de nuevo.");
      return;
    }

    try {
      setProcesando(true);
      setErrorMensaje(null);
      const { data } = await api.post('/portal/consultar', { imagen: imagenBase64 });
      setEmpleadoData(data);
      setPaso('resumen');
    } catch (err) {
      const errorMessage = err.response?.data?.message || 'No se pudo verificar tu identidad.';
      mostrarError(errorMessage);
    } finally {
      setProcesando(false);
    }
  };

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

      {/* Contenedor Principal Limitado */}
      <div className="relative z-10 mx-auto flex w-full max-w-4xl flex-1 flex-col min-h-0 px-3 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-4 sm:pt-4 sm:pb-4 lg:px-5 lg:pt-5 lg:pb-5">
        <PortalHeader onVolver={detenerCamara} />

        <main className="mt-3 flex min-h-0 flex-1 flex-col sm:mt-4">
          {paso === 'camara' ? (
            <CamaraStep
              onConsultar={handleConsultar}
              procesando={procesando}
              error={errorMensaje}
              streamActivo={streamActivo}
              cameraError={cameraError}
              videoRef={videoRef}
              onRetryCamera={iniciarCamara}
            />
          ) : empleadoData ? (
            <ResumenStep
              data={empleadoData}
              onCerrar={handleCerrarSesion}
              segundos={segundosRestantes}
            />
          ) : null}
        </main>
      </div>
      <canvas ref={canvasRef} className="hidden" />
    </div>
  );
}
