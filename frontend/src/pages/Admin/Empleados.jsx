import { useEffect, useRef, useState } from 'react';
import { Plus, Edit, UserX, X, Camera, Volume2, Users, Search, Building } from 'lucide-react';
import api from '../../services/api';
import { useAlert } from '../../context/AlertContext';

const DAYS_OF_WEEK = [
    { value: 0, label: 'Domingo' },
    { value: 1, label: 'Lunes' },
    { value: 2, label: 'Martes' },
    { value: 3, label: 'Miércoles' },
    { value: 4, label: 'Jueves' },
    { value: 5, label: 'Viernes' },
    { value: 6, label: 'Sábado' },
];

const normalizeDiasDescanso = (value) => {
    if (Array.isArray(value)) {
        return value.map(Number).filter((dia) => Number.isInteger(dia) && dia >= 0 && dia <= 6);
    }

    if (value === '' || value == null) {
        return [];
    }

    const parsed = Number(value);
    return Number.isInteger(parsed) && parsed >= 0 && parsed <= 6 ? [parsed] : [];
};

export function AdminEmpleados() {
    const { mostrarAlerta, confirmar } = useAlert();
    const [empleados, setEmpleados] = useState([]);
    const [turnos, setTurnos] = useState([]);
    const [sucursales, setSucursales] = useState([]);
    const [puestos, setPuestos] = useState([]);
    const [cargando, setCargando] = useState(true);
    const [modalAbierto, setModalAbierto] = useState(false);
    const [empleadoEditando, setEmpleadoEditando] = useState(null);
    const [formData, setFormData] = useState({
        nombre_completo: '',
        fecha_ingreso: '',
        fecha_nacimiento: '',
        turno_id: '',
        sucursal_id: '',
        puesto_id: '',
        dia_descanso: [],
        registro_facial_pendiente: false,
        registro_facial_horas: 48,
    });
    const [fotoBase64, setFotoBase64] = useState(null);
    const [camaraActiva, setCamaraActiva] = useState(false);
    const [streamCamara, setStreamCamara] = useState(null);
    const [guardando, setGuardando] = useState(false);
    const [busquedaNombre, setBusquedaNombre] = useState('');
    const [sucursalFiltro, setSucursalFiltro] = useState('');
    const videoRef = useRef(null);
    const canvasRef = useRef(null);

    useEffect(() => {
        cargarDatos();
    }, []);

    const cargarDatos = async () => {
        try {
            setCargando(true);
            const [empleadosRes, turnosRes, sucursalesRes, puestosRes] = await Promise.all([
                api.get('/empleados'),
                api.get('/turnos'),
                api.get('/sucursales'),
                api.get('/puestos'),
            ]);
            setEmpleados(empleadosRes.data);
            setTurnos(turnosRes.data);
            setSucursales(sucursalesRes.data);
            setPuestos(puestosRes.data);
        } catch (error) {
            console.error('Error al cargar datos:', error);
        } finally {
            setCargando(false);
        }
    };

    const abrirModalCrear = () => {
        setEmpleadoEditando(null);
        setFormData({
            nombre_completo: '',
            fecha_ingreso: '',
            fecha_nacimiento: '',
            turno_id: '',
            sucursal_id: '',
            puesto_id: '',
            dia_descanso: [],
            registro_facial_pendiente: false,
            registro_facial_horas: 48,
        });
        setFotoBase64(null);
        setModalAbierto(true);
    };

    const abrirModalEditar = (empleado) => {
        setEmpleadoEditando(empleado);
        setFormData({
            nombre_completo: empleado.nombre_completo || '',
            fecha_ingreso: empleado.fecha_ingreso?.split('T')[0] || '',
            fecha_nacimiento: empleado.fecha_nacimiento?.split('T')[0] || '',
            turno_id: empleado.turno_id || '',
            sucursal_id: empleado.sucursal_id || '',
            puesto_id: empleado.puesto_id || '',
            dia_descanso: normalizeDiasDescanso(empleado.dia_descanso),
            registro_facial_pendiente: empleado.registro_facial_pendiente === true,
            registro_facial_horas: empleado.registro_facial_horas || 48,
        });
        setFotoBase64(null);
        setModalAbierto(true);
    };

    const guardarEmpleado = async (e) => {
        e.preventDefault();

        if (!formData.nombre_completo) {
            mostrarAlerta('Por favor, completa el nombre completo del empleado.', 'warning');
            return;
        }

        try {
            setGuardando(true);

            let empleadoGuardado;
            if (empleadoEditando) {
                const res = await api.put(`/empleados/${empleadoEditando.id}`, formData);
                empleadoGuardado = res.data;
            } else {
                const res = await api.post('/empleados', formData);
                empleadoGuardado = res.data;
            }

            if (fotoBase64) {
                await api.post(`/empleados/${empleadoGuardado.id}/foto`, {
                    imagen: fotoBase64,
                });
            }

            mostrarAlerta(
                empleadoEditando ? 'Empleado actualizado correctamente' : 'Empleado registrado correctamente',
                'success'
            );
            await cargarDatos();
            cerrarModal();
        } catch (error) {
            console.error('Error al guardar empleado:', error);
            mostrarAlerta('Error al guardar el empleado', 'error');
        } finally {
            setGuardando(false);
        }
    };

    const eliminarEmpleado = async (id) => {
        const confirmado = await confirmar({
            titulo: 'Desactivar empleado',
            mensaje: '¿Estás seguro de que quieres desactivar este empleado? Ya no podrá realizar checadas.',
            textoConfirmar: 'Sí, desactivar',
            variante: 'danger',
        });
        if (!confirmado) return;

        try {
            await api.delete(`/empleados/${id}`);
            mostrarAlerta('Empleado desactivado correctamente', 'success');
            await cargarDatos();
        } catch (error) {
            console.error('Error al eliminar empleado:', error);
            mostrarAlerta('Error al eliminar el empleado', 'error');
        }
    };

    const regenerarAudio = async (id) => {
        try {
            await api.post(`/empleados/${id}/regenerar-audio`);
            mostrarAlerta('Audio regenerado correctamente', 'success');
            await cargarDatos();
        } catch (error) {
            console.error('Error al regenerar el audio:', error);
            const backendMessage = error?.response?.data?.message;

            if (error?.response?.status === 503) {
                mostrarAlerta(
                    backendMessage || 'AWS Polly no tiene permisos. Agrega polly:SynthesizeSpeech al usuario/rol de IAM.',
                    'error'
                );
                return;
            }

            mostrarAlerta(backendMessage || 'Error al regenerar el audio', 'error');
        }
    };

    const activarCamara = async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({
                video: { width: { ideal: 640 }, height: { ideal: 640 }, facingMode: 'user' }
            });
            setCamaraActiva(true);
            setStreamCamara(stream);

            // Esperar al siguiente tick para que el ref esté montado
            setTimeout(() => {
                if (videoRef.current) {
                    videoRef.current.srcObject = stream;
                    videoRef.current.play();
                }
            }, 100);
        } catch (error) {
            console.error('Error al acceder a la cámara:', error);
            mostrarAlerta('No se pudo acceder a la cámara', 'error');
        }
    };

    const detenerCamara = () => {
        if (streamCamara) {
            streamCamara.getTracks().forEach((track) => track.stop());
            setStreamCamara(null);
        }
        setCamaraActiva(false);
    };

    const capturarFoto = () => {
        if (!videoRef.current || !canvasRef.current) return;

        const video = videoRef.current;
        const canvas = canvasRef.current;

        // Asegurarse de que el video tiene frame activo
        if (video.readyState < 2) {
            video.addEventListener('canplay', () => capturarFoto(), { once: true });
            return;
        }

        const width = video.videoWidth;
        const height = video.videoHeight;

        if (!width || !height) return;

        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext('2d');
        ctx.drawImage(video, 0, 0, width, height);

        const foto = canvas.toDataURL('image/jpeg', 0.95);
        setFotoBase64(foto);
        detenerCamara();
    };

    const cerrarModal = () => {
        detenerCamara();
        setFotoBase64(null);
        setModalAbierto(false);
    };

    if (cargando) {
        return (
            <div className="flex min-h-[70vh] items-center justify-center p-4 text-[#F3FAFA]">
                <div className="text-center">
                    <div className="mx-auto mb-4 h-12 w-12 animate-spin rounded-full border-2 border-white/25 border-b-[#85CED1]" />
                    <p className="tracking-wide text-[#F3FAFA]/85">Cargando empleados...</p>
                </div>
            </div>
        );
    }

    const empleadosFiltrados = empleados.filter((empleado) => {
        const coincideNombre = (empleado.nombre_completo || '')
            .toLowerCase()
            .includes(busquedaNombre.trim().toLowerCase());
        const coincideSucursal =
            !sucursalFiltro ||
            (sucursalFiltro === 'sin_asignar'
                ? !empleado.sucursal_id
                : String(empleado.sucursal_id) === String(sucursalFiltro));
        return coincideNombre && coincideSucursal;
    });

    return (
    <div className="relative min-h-full text-[#F3FAFA]">
      <div className="relative mx-auto flex max-w-7xl flex-col gap-6 px-4 py-4 sm:px-6 sm:py-6 lg:px-8 lg:py-8">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                        <h1 className="mt-3 text-3xl font-medium tracking-tight text-[#F3FAFA] drop-shadow-[0_2px_14px_rgba(14,58,66,0.3)] sm:text-4xl">Empleados</h1>
                    </div>
                    <button
                        onClick={abrirModalCrear}
                        className="apple-glass-primary inline-flex w-full items-center justify-center gap-2 rounded-full px-5 py-3 text-sm font-semibold text-[#F3FAFA] transition active:scale-[0.99] sm:w-auto"
                    >
                        <Plus size={18} />
                        Nuevo empleado
                    </button>
                </div>

                {/* Buscador por nombre y filtro por sucursal */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
                    <div className="relative sm:col-span-7 lg:col-span-8">
                        <Search
                            size={18}
                            className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#85CED1]"
                        />
                        <input
                            type="text"
                            value={busquedaNombre}
                            onChange={(e) => setBusquedaNombre(e.target.value)}
                            placeholder="Buscar empleado por nombre..."
                            className="apple-glass-input w-full rounded-full py-3 pl-11 pr-10 text-sm transition"
                        />
                        {busquedaNombre && (
                            <button
                                type="button"
                                onClick={() => setBusquedaNombre('')}
                                aria-label="Limpiar búsqueda"
                                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-[#F3FAFA]/75 transition hover:bg-white/15 hover:text-white"
                            >
                                <X size={16} />
                            </button>
                        )}
                    </div>

                    <div className="relative sm:col-span-5 lg:col-span-4">
                        <Building
                            size={18}
                            className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#85CED1]"
                        />
                        <select
                            value={sucursalFiltro}
                            onChange={(e) => setSucursalFiltro(e.target.value)}
                            className="apple-glass-input w-full rounded-full py-3 pl-11 pr-4 text-sm transition"
                        >
                            <option value="">
                                Todas las sucursales
                            </option>
                            {sucursales.map((sucursal) => (
                                <option
                                    key={sucursal.id}
                                    value={sucursal.id}
                                >
                                    {sucursal.nombre}
                                </option>
                            ))}
                            <option value="sin_asignar">
                                Sin sucursal asignada
                            </option>
                        </select>
                    </div>
                </div>

                {empleados.length === 0 ? (
                    <div className="apple-glass-panel rounded-[2rem] px-6 py-16 text-center">
                        <Users className="mx-auto mb-4 text-[#F3FAFA]/50" size={34} />
                        <p className="font-medium text-[#F3FAFA]">No hay empleados registrados</p>
                        <p className="mt-1 text-sm text-[#F3FAFA]/70">Agrega el primero para comenzar a gestionar tu equipo.</p>
                    </div>
                ) : empleadosFiltrados.length === 0 ? (
                    <div className="apple-glass-panel rounded-[2rem] px-6 py-16 text-center">
                        <Search className="mx-auto mb-4 text-[#F3FAFA]/50" size={34} />
                        <p className="font-medium text-[#F3FAFA]">No se encontraron empleados</p>
                        <p className="mt-1 text-sm text-[#F3FAFA]/70">No hay coincidencias con la búsqueda o sucursal seleccionada.</p>
                        <button
                            type="button"
                            onClick={() => {
                                setBusquedaNombre('');
                                setSucursalFiltro('');
                            }}
                            className="apple-glass-pill mt-4 inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-medium text-[#F3FAFA] transition"
                        >
                            Limpiar filtros
                        </button>
                    </div>
                ) : (
                    <>
                        <div className="grid gap-3 md:hidden">
                            {empleadosFiltrados.map((empleado) => {
                                const turno = turnos.find((t) => t.id === empleado.turno_id);
                                const sucursal = sucursales.find((s) => s.id === empleado.sucursal_id);
                                const puesto = puestos.find((p) => p.id === empleado.puesto_id);
                                return (
                                    <article key={empleado.id} className="apple-glass-panel rounded-3xl p-4">
                                        <div className="flex items-start justify-between gap-3">
                                            <div className="min-w-0">
                                                <h2 className="truncate font-semibold text-[#F3FAFA]">{empleado.nombre_completo}</h2>
                                                <p className="mt-1 text-sm text-[#F3FAFA]/75">{puesto?.nombre || 'Sin puesto asignado'}</p>
                                            </div>
                                            <span className={`shrink-0 rounded-full border px-2.5 py-1 text-xs font-medium ${empleado.activo ? 'border-emerald-300/35 bg-emerald-400/20 text-emerald-100' : 'border-rose-300/35 bg-rose-500/20 text-rose-100'}`}>
                                                {empleado.activo ? 'Activo' : 'Inactivo'}
                                            </span>
                                        </div>
                                        <dl className="mt-4 grid grid-cols-2 gap-x-3 gap-y-3 border-y border-white/15 py-3 text-sm">
                                            <div><dt className="text-[10px] uppercase tracking-wider text-[#F3FAFA]/65">Turno</dt><dd className="mt-1 truncate text-[#F3FAFA]">{turno?.nombre || 'Sin asignar'}</dd></div>
                                            <div><dt className="text-[10px] uppercase tracking-wider text-[#F3FAFA]/65">Sucursal</dt><dd className="mt-1 truncate text-[#F3FAFA]">{sucursal?.nombre || 'Sin asignar'}</dd></div>
                                            <div><dt className="text-[10px] uppercase tracking-wider text-[#F3FAFA]/65">Rostro</dt><dd className={`mt-1 ${empleado.face_id ? 'text-emerald-200' : 'text-[#F3FAFA]/70'}`}>{empleado.face_id ? 'Registrado' : 'Pendiente'}</dd></div>
                                        </dl>
                                        <div className="mt-3 flex items-center justify-end gap-2">
                                            {empleado.face_id && <button onClick={() => regenerarAudio(empleado.id)} className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-emerald-300/35 bg-emerald-500/20 text-emerald-100 transition hover:bg-emerald-500/30" title="Regenerar audio" aria-label={`Regenerar audio de ${empleado.nombre_completo}`}><Volume2 size={16} /></button>}
                                            <button onClick={() => abrirModalEditar(empleado)} className="apple-glass-pill inline-flex h-10 items-center gap-2 rounded-full px-3.5 text-sm font-medium text-[#F3FAFA] transition"><Edit size={16} /> Editar</button>
                                            <button onClick={() => eliminarEmpleado(empleado.id)} className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-rose-300/35 bg-rose-500/20 text-rose-100 transition hover:bg-rose-500/30" title="Desactivar empleado" aria-label={`Desactivar a ${empleado.nombre_completo}`}><UserX size={16} /></button>
                                        </div>
                                    </article>
                                );
                            })}
                        </div>

                    <div className="apple-glass-panel hidden overflow-hidden rounded-[2rem] md:block">
                        <div className="overflow-x-auto">
                        <table className="w-full min-w-225 border-collapse">
                            <thead>
                                <tr className="border-b border-white/15 bg-white/[0.06]">
                                    <th className="px-5 py-4 text-left text-[10px] font-semibold uppercase tracking-[0.18em] text-[#F3FAFA]/75">
                                        Nombre Completo
                                    </th>
                                    <th className="px-4 py-4 text-left text-[10px] font-semibold uppercase tracking-[0.18em] text-[#F3FAFA]/75">
                                        Turno
                                    </th>
                                    <th className="px-4 py-4 text-left text-[10px] font-semibold uppercase tracking-[0.18em] text-[#F3FAFA]/75">
                                        Sucursal
                                    </th>
                                    <th className="px-4 py-4 text-left text-[10px] font-semibold uppercase tracking-[0.18em] text-[#F3FAFA]/75">
                                        Puesto
                                    </th>
                                    <th className="px-4 py-4 text-left text-[10px] font-semibold uppercase tracking-[0.18em] text-[#F3FAFA]/75">
                                        Rostro
                                    </th>
                                    <th className="px-4 py-4 text-left text-[10px] font-semibold uppercase tracking-[0.18em] text-[#F3FAFA]/75">
                                        Estado
                                    </th>
                                    <th className="px-5 py-4 text-center text-[10px] font-semibold uppercase tracking-[0.18em] text-[#F3FAFA]/75">
                                        Acciones
                                    </th>
                                </tr>
                            </thead>
                            <tbody>
                                {empleadosFiltrados.map((empleado) => {
                                    const turno = turnos.find((t) => t.id === empleado.turno_id);
                                    const sucursal = sucursales.find((s) => s.id === empleado.sucursal_id);
                                    const puesto = puestos.find((p) => p.id === empleado.puesto_id);
                                    return (
                                        <tr
                                            key={empleado.id}
                                            className="border-b border-white/10 transition hover:bg-white/[0.08]"
                                        >
                                            <td className="px-5 py-4 text-sm font-medium text-[#F3FAFA]">
                                                {empleado.nombre_completo}
                                            </td>
                                            <td className="px-4 py-4 text-sm text-[#F3FAFA]/80">
                                                {turno?.nombre || 'Sin asignar'}
                                            </td>
                                            <td className="px-4 py-4 text-sm text-[#F3FAFA]/80">
                                                {sucursal?.nombre || 'Sin asignar'}
                                            </td>
                                            <td className="px-4 py-4 text-sm text-[#F3FAFA]/80">
                                                {puesto?.nombre || 'Sin asignar'}
                                            </td>
                                            <td className="px-4 py-4">
                                                <span
                                                    className={`inline-block rounded-full border px-3 py-1 text-xs font-medium ${empleado.face_id
                                                        ? 'border-emerald-300/35 bg-emerald-400/20 text-emerald-100'
                                                        : 'border-white/20 bg-white/10 text-[#F3FAFA]/75'
                                                        }`}
                                                >
                                                    {empleado.face_id ? '✓ Registrado' : '○ Pendiente'}
                                                </span>
                                            </td>
                                            <td className="px-4 py-4">
                                                <span
                                                    className={`inline-block rounded-full border px-3 py-1 text-xs font-medium ${empleado.activo
                                                        ? 'border-emerald-300/35 bg-emerald-400/20 text-emerald-100'
                                                        : 'border-rose-300/35 bg-rose-500/20 text-rose-100'
                                                        }`}
                                                >
                                                    {empleado.activo ? 'Activo' : 'Inactivo'}
                                                </span>
                                            </td>
                                            <td className="px-5 py-4">
                                                <div className="flex justify-center gap-2">
                                                    {empleado.face_id && (
                                                        <button
                                                            onClick={() => regenerarAudio(empleado.id)}
                                                            className="inline-flex items-center gap-1 rounded-full border border-emerald-300/35 bg-emerald-500/20 p-2.5 text-sm text-emerald-100 transition hover:bg-emerald-500/35"
                                                            title="Regenerar audio"
                                                        >
                                                            <Volume2 size={15} />
                                                        </button>
                                                    )}
                                                    <button
                                                        onClick={() => abrirModalEditar(empleado)}
                                                        className="apple-glass-pill inline-flex items-center gap-1 rounded-full p-2.5 text-sm text-[#F3FAFA] transition"
                                                    >
                                                        <Edit size={15} />
                                                    </button>
                                                    <button
                                                        onClick={() => eliminarEmpleado(empleado.id)}
                                                        className="inline-flex items-center gap-1 rounded-full border border-rose-300/35 bg-rose-500/20 p-2.5 text-sm text-rose-100 transition hover:bg-rose-500/35"
                                                    >
                                                        <UserX size={15} />
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                        </div>
                    </div>
                    </>
                )}
            </div>

            {modalAbierto && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0E3A42]/45 p-3 backdrop-blur-md sm:p-4">
                    <div className="apple-glass-sheet max-h-[calc(100dvh-1.5rem)] w-full max-w-3xl overflow-hidden rounded-[2rem] text-[#F3FAFA] sm:max-h-[calc(100dvh-2rem)]">

                        {/* Header */}
                        <div className="flex items-center justify-between border-b border-white/15 px-5 pb-4 pt-5 sm:px-7 sm:pb-5 sm:pt-6">
                            <div>
                                <h2 className="m-0 text-lg font-medium tracking-wide text-[#F3FAFA]">
                                    {empleadoEditando ? 'Editar empleado' : 'Nuevo empleado'}
                                </h2>
                            </div>
                            <button
                                onClick={cerrarModal}
                                className="apple-glass-pill flex h-8 w-8 items-center justify-center rounded-full text-[#F3FAFA] transition"
                            >
                                <X size={16} />
                            </button>
                        </div>

                        {/* Body — dos columnas */}
                        <form onSubmit={guardarEmpleado}>
                            <div className="flex max-h-[calc(100dvh-10rem)] flex-col overflow-y-auto lg:max-h-[70vh] lg:flex-row">

                                {/* Columna izquierda — inputs */}
                                <div className="flex flex-1 flex-col gap-4 border-b border-white/15 px-5 py-5 sm:px-7 lg:border-b-0 lg:border-r">

                                    <div>
                                        <label className="mb-1.5 block text-[11px] font-medium uppercase tracking-widest text-[#F3FAFA]/75">
                                            Nombre completo
                                        </label>
                                        <input
                                            type="text"
                                            value={formData.nombre_completo}
                                            onChange={(e) => setFormData({ ...formData, nombre_completo: e.target.value })}
                                            placeholder="Ej. María López García"
                                            className="apple-glass-input w-full rounded-2xl px-3.5 py-2.5 text-sm transition"
                                        />
                                    </div>

                                    <div className="grid gap-3 sm:grid-cols-2">
                                        <div>
                                            <label className="mb-1.5 block text-[11px] font-medium uppercase tracking-widest text-[#F3FAFA]/75">
                                                Fecha de ingreso
                                            </label>
                                            <input
                                                type="date"
                                                value={formData.fecha_ingreso}
                                                onChange={(e) => setFormData({ ...formData, fecha_ingreso: e.target.value })}
                                                className="apple-glass-input w-full rounded-2xl px-3.5 py-2.5 text-sm transition"
                                            />
                                        </div>
                                        <div>
                                            <label className="mb-1.5 block text-[11px] font-medium uppercase tracking-widest text-[#F3FAFA]/75">
                                                Fecha de nacimiento
                                            </label>
                                            <input
                                                type="date"
                                                value={formData.fecha_nacimiento}
                                                onChange={(e) => setFormData({ ...formData, fecha_nacimiento: e.target.value })}
                                                className="apple-glass-input w-full rounded-2xl px-3.5 py-2.5 text-sm transition"
                                            />
                                        </div>
                                    </div>

                                    <div>
                                        <label className="mb-1.5 block text-[11px] font-medium uppercase tracking-widest text-[#F3FAFA]/75">Turno</label>
                                        <select
                                            value={formData.turno_id}
                                            onChange={(e) => setFormData({ ...formData, turno_id: e.target.value })}
                                            className="apple-glass-input w-full rounded-2xl px-3.5 py-2.5 text-sm transition"
                                        >
                                            <option value="">Sin asignar</option>
                                            {turnos.map((t) => <option key={t.id} value={t.id}>{t.nombre}</option>)}
                                        </select>
                                    </div>

                                    <div>
                                        <label className="mb-1.5 block text-[11px] font-medium uppercase tracking-widest text-[#F3FAFA]/75">Sucursal</label>
                                        <select
                                            value={formData.sucursal_id}
                                            onChange={(e) => setFormData({ ...formData, sucursal_id: e.target.value })}
                                            className="apple-glass-input w-full rounded-2xl px-3.5 py-2.5 text-sm transition"
                                        >
                                            <option value="">Sin asignar</option>
                                            {sucursales.map((s) => <option key={s.id} value={s.id}>{s.nombre}</option>)}
                                        </select>
                                    </div>

                                    <div>
                                        <label className="mb-1.5 block text-[11px] font-medium uppercase tracking-widest text-[#F3FAFA]/75">Puesto</label>
                                        <select
                                            value={formData.puesto_id}
                                            onChange={(e) => setFormData({ ...formData, puesto_id: e.target.value })}
                                            className="apple-glass-input w-full rounded-2xl px-3.5 py-2.5 text-sm transition"
                                        >
                                            <option value="">Sin asignar</option>
                                            {puestos.filter(p => p.activo).map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}
                                        </select>
                                    </div>

                                    <div>
                                        <label className="mb-2 block text-[11px] font-medium uppercase tracking-widest text-[#F3FAFA]/75">Días de descanso</label>
                                        <div className="grid grid-cols-2 gap-2 rounded-2xl border border-white/18 bg-[#0E3A42]/30 p-3 sm:grid-cols-3">
                                            {DAYS_OF_WEEK.map((day) => (
                                                <label key={day.value} className="flex cursor-pointer items-center gap-2 text-sm text-[#F3FAFA]/90">
                                                    <input
                                                        type="checkbox"
                                                        checked={formData.dia_descanso.includes(day.value)}
                                                        onChange={(e) => {
                                                            const checked = e.target.checked;
                                                            setFormData((current) => {
                                                                const currentDays = current.dia_descanso || [];
                                                                return {
                                                                    ...current,
                                                                    dia_descanso: checked
                                                                        ? [...currentDays, day.value].sort((a, b) => a - b)
                                                                        : currentDays.filter((dia) => dia !== day.value),
                                                                };
                                                            });
                                                        }}
                                                        className="h-4 w-4 accent-[#85CED1]"
                                                    />
                                                    <span>{day.label}</span>
                                                </label>
                                            ))}
                                        </div>
                                        <p className="mt-2 text-[11px] text-[#F3FAFA]/65">Marca uno o varios días según el descanso fijo del empleado.</p>
                                    </div>

                                    <div className="space-y-3 rounded-2xl border border-white/18 bg-[#0E3A42]/30 p-4">
                                        <label className="flex cursor-pointer items-center gap-3">
                                            <input
                                                type="checkbox"
                                                checked={formData.registro_facial_pendiente}
                                                onChange={(e) => setFormData({
                                                    ...formData,
                                                    registro_facial_pendiente: e.target.checked,
                                                    registro_facial_horas: e.target.checked ? formData.registro_facial_horas : 48,
                                                })}
                                                className="h-4 w-4 accent-[#85CED1]"
                                            />
                                            <span className="text-sm font-medium text-[#F3FAFA]">Registro facial pendiente</span>
                                        </label>

                                        {formData.registro_facial_pendiente && (
                                            <div>
                                                <label className="mb-1.5 block text-[11px] font-medium uppercase tracking-widest text-[#F3FAFA]/75">Vencimiento</label>
                                                <select
                                                    value={formData.registro_facial_horas}
                                                    onChange={(e) => setFormData({ ...formData, registro_facial_horas: Number(e.target.value) })}
                                                    className="apple-glass-input w-full rounded-2xl px-3.5 py-2.5 text-sm transition"
                                                >
                                                    <option value={24}>24 horas</option>
                                                    <option value={48}>48 horas</option>
                                                    <option value={72}>72 horas</option>
                                                </select>
                                                <p className="mt-2 text-[11px] text-[#F3FAFA]/65">El empleado tendrá este tiempo para registrar su rostro en la sucursal asignada.</p>
                                            </div>
                                        )}
                                    </div>
                                </div>

                                {/* Columna derecha — cámara/foto */}
                                <div className="flex shrink-0 flex-col gap-3 px-5 py-5 sm:px-7 lg:w-80 lg:px-6">
                                    <label className="block text-[11px] font-medium uppercase tracking-widest text-[#F3FAFA]/75">
                                        Foto del rostro
                                    </label>

                                    {fotoBase64 ? (
                                        <div className="flex flex-col gap-2">
                                            <img
                                                src={fotoBase64}
                                                alt="Foto capturada"
                                                className="aspect-square w-full rounded-2xl border border-white/25 object-cover"
                                            />
                                            <button
                                                type="button"
                                                onClick={() => { setFotoBase64(null); activarCamara(); }}
                                                className="apple-glass-pill flex w-full items-center justify-center gap-2 rounded-full py-2 text-sm text-[#F3FAFA] transition"
                                            >
                                                <Camera size={14} />
                                                Retomar foto
                                            </button>
                                        </div>
                                    ) : camaraActiva ? (
                                        <div className="flex flex-col gap-2">
                                            <video
                                                ref={videoRef}
                                                autoPlay
                                                playsInline
                                                muted
                                                onCanPlay={(e) => e.target.play()}
                                                className="aspect-square w-full rounded-2xl border border-white/25 bg-[#0E3A42] object-cover"
                                            />
                                            <button
                                                type="button"
                                                onClick={capturarFoto}
                                                className="apple-glass-primary flex w-full items-center justify-center gap-2 rounded-full py-2.5 text-sm font-semibold text-[#F3FAFA] transition"
                                            >
                                                <Camera size={14} />
                                                Capturar
                                            </button>
                                            <button
                                                type="button"
                                                onClick={detenerCamara}
                                                className="apple-glass-pill w-full rounded-full py-2 text-sm text-[#F3FAFA]/85 transition"
                                            >
                                                Cancelar
                                            </button>
                                        </div>
                                    ) : (
                                        <div className="flex flex-col gap-3">
                                            {empleadoEditando?.face_id && (
                                                <div className="rounded-2xl border border-[#85CED1]/35 bg-[#85CED1]/15 p-3">
                                                    <p className="text-xs leading-relaxed text-[#F3FAFA]">
                                                        Rostro ya registrado. Activa la cámara solo si deseas reemplazarlo.
                                                    </p>
                                                </div>
                                            )}
                                            <button
                                                type="button"
                                                onClick={activarCamara}
                                                className="flex w-full flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-white/30 bg-[#0E3A42]/30 text-[#F3FAFA]/75 transition hover:border-[#85CED1] hover:text-white"
                                                style={{ aspectRatio: '4/3' }}
                                            >
                                                <Camera size={28} className="opacity-70" />
                                                <span className="px-2 text-center text-xs">Activar cámara</span>
                                            </button>
                                        </div>
                                    )}

                                    <canvas ref={canvasRef} className="hidden" />
                                </div>
                            </div>

                            {/* Footer */}
                            <div className="flex gap-3 border-t border-white/15 px-5 pb-5 pt-4 sm:px-7 sm:pb-6">
                                <button
                                    type="button"
                                    onClick={cerrarModal}
                                    className="apple-glass-pill flex-1 rounded-full py-2.5 text-sm font-medium text-[#F3FAFA] transition"
                                >
                                    Cancelar
                                </button>
                                <button
                                    type="submit"
                                    disabled={guardando}
                                    className="apple-glass-primary flex-2 rounded-full py-2.5 text-sm font-semibold text-[#F3FAFA] transition disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                    {guardando ? 'Guardando...' : 'Guardar empleado'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
    </div>
    );
}
