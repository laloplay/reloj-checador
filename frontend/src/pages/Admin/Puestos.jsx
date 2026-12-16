import { useEffect, useState } from 'react';
import { Plus, Edit, X, Power, PowerOff, Briefcase } from 'lucide-react';
import api from '../../services/api';
import { useAlert } from '../../context/AlertContext';

export function AdminPuestos() {
    const { mostrarAlerta, confirmar } = useAlert();
    const [puestos, setPuestos] = useState([]);
    const [cargando, setCargando] = useState(true);
    const [modalAbierto, setModalAbierto] = useState(false);
    const [puestoEditando, setPuestoEditando] = useState(null);
    const [mostrarInactivos, setMostrarInactivos] = useState(false);
    const [formData, setFormData] = useState({
        nombre: '',
        descripcion: '',
        salario_base: '',
        activo: true,
    });
    const [guardando, setGuardando] = useState(false);

    useEffect(() => {
        cargarPuestos();
    }, []);

    const cargarPuestos = async () => {
        try {
            setCargando(true);
            const res = await api.get('/puestos');
            setPuestos(res.data);
        } catch (error) {
            console.error('Error al cargar puestos:', error);
        } finally {
            setCargando(false);
        }
    };

    const abrirModalCrear = () => {
        setPuestoEditando(null);
        setFormData({ nombre: '', descripcion: '', salario_base: '', activo: true });
        setModalAbierto(true);
    };

    const abrirModalEditar = (puesto) => {
        setPuestoEditando(puesto);
        setFormData({
            nombre: puesto.nombre,
            descripcion: puesto.descripcion || '',
            salario_base: puesto.salario_base,
            activo: puesto.activo,
        });
        setModalAbierto(true);
    };

    const guardarPuesto = async (e) => {
        e.preventDefault();

        if (!formData.nombre || formData.salario_base === '') {
            mostrarAlerta('Por favor, introduce el nombre y el salario base.', 'warning');
            return;
        }

        try {
            setGuardando(true);

            if (puestoEditando) {
                await api.put(`/puestos/${puestoEditando.id}`, formData);
                mostrarAlerta('Puesto actualizado correctamente', 'success');
            } else {
                await api.post('/puestos', formData);
                mostrarAlerta('Puesto creado correctamente', 'success');
            }

            await cargarPuestos();
            setModalAbierto(false);
        } catch (error) {
            console.error('Error al guardar puesto:', error);
            mostrarAlerta('Error al guardar el puesto', 'error');
        } finally {
            setGuardando(false);
        }
    };

    const desactivarPuesto = async (id) => {
        const confirmado = await confirmar({
            titulo: 'Desactivar puesto',
            mensaje: '¿Estás seguro de que quieres desactivar este puesto?',
            textoConfirmar: 'Sí, desactivar',
            variante: 'danger',
        });
        if (!confirmado) return;

        try {
            await api.delete(`/puestos/${id}`);
            mostrarAlerta('Puesto desactivado correctamente', 'success');
            await cargarPuestos();
        } catch (error) {
            console.error('Error al desactivar puesto:', error);
            mostrarAlerta('Error al desactivar el puesto', 'error');
        }
    };

    const reactivarPuesto = async (id) => {
        try {
            const puesto = puestos.find(p => p.id === id);
            await api.put(`/puestos/${id}`, { ...puesto, activo: true });
            await cargarPuestos();
        } catch (error) {
            console.error('Error al reactivar puesto:', error);
        }
    };

    const puestosFiltrados = mostrarInactivos ? puestos : puestos.filter(p => p.activo);

    const formatCurrency = (value) => {
        return new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(value);
    };

    if (cargando) {
        return (
            <div className="flex min-h-[70vh] items-center justify-center">
                <div className="text-center">
                    <div className="mx-auto mb-4 h-12 w-12 animate-spin rounded-full border-2 border-white/25 border-b-[#85CED1]"></div>
                    <p className="tracking-wide text-[#F3FAFA]/85">Cargando puestos...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="relative min-h-full text-[#F3FAFA]">
            <div className="relative mx-auto flex max-w-7xl flex-col gap-6 px-4 py-4 sm:px-6 sm:py-6 lg:px-8 lg:py-8">
                <div className="mb-2 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                        <h1 className="mt-3 text-3xl font-medium tracking-tight text-[#F3FAFA] drop-shadow-[0_2px_14px_rgba(14,58,66,0.3)] sm:text-4xl">Puestos</h1>
                    </div>
                    <button
                        onClick={abrirModalCrear}
                        className="apple-glass-primary inline-flex w-full items-center justify-center gap-2 rounded-full px-5 py-3 text-sm font-semibold text-[#F3FAFA] transition active:scale-[0.99] sm:w-auto"
                    >
                        <Plus size={18} />
                        Nuevo puesto
                    </button>
                </div>

                <div className="flex items-center gap-3">
                    <input
                        type="checkbox"
                        id="mostrarInactivos"
                        checked={mostrarInactivos}
                        onChange={(e) => setMostrarInactivos(e.target.checked)}
                        className="h-4 w-4 accent-[#85CED1]"
                    />
                    <label htmlFor="mostrarInactivos" className="cursor-pointer text-sm text-[#F3FAFA]/85">
                        Mostrar puestos inactivos
                    </label>
                </div>

                {puestosFiltrados.length === 0 ? (
                    <div className="apple-glass-panel rounded-[2rem] px-6 py-16 text-center">
                        <Briefcase className="mx-auto mb-4 text-[#F3FAFA]/50" size={34} />
                        <p className="font-medium text-[#F3FAFA]">No hay puestos registrados</p>
                        <p className="mt-1 text-sm text-[#F3FAFA]/70">Agrega el primero para comenzar a estructurar tu equipo.</p>
                    </div>
                ) : (
                <>
                    <div className="grid gap-3 md:hidden">
                        {puestosFiltrados.map((puesto) => (
                            <article key={puesto.id} className="apple-glass-panel rounded-3xl p-4">
                                <div className="flex items-start justify-between gap-3">
                                    <div className="min-w-0">
                                        <h2 className="truncate font-semibold text-[#F3FAFA]">{puesto.nombre}</h2>
                                        <p className="mt-1 text-sm text-[#F3FAFA]/75">{puesto.descripcion || 'Sin descripción'}</p>
                                    </div>
                                    <span className={`shrink-0 rounded-full border px-2.5 py-1 text-xs font-medium ${puesto.activo ? 'border-emerald-300/35 bg-emerald-400/20 text-emerald-100' : 'border-rose-300/35 bg-rose-500/20 text-rose-100'}`}>
                                        {puesto.activo ? 'Activo' : 'Inactivo'}
                                    </span>
                                </div>
                                <dl className="mt-4 grid grid-cols-2 gap-x-3 gap-y-3 border-y border-white/15 py-3 text-sm">
                                    <div>
                                        <dt className="text-[10px] uppercase tracking-wider text-[#F3FAFA]/65">Salario Quincenal</dt>
                                        <dd className="mt-1 font-medium text-[#F3FAFA]">
                                            {formatCurrency(puesto.salario_base)}
                                            <span className="block text-xs text-[#F3FAFA]/70">
                                                Diario: {formatCurrency((Number(puesto.salario_base) || 0) / 15)}
                                            </span>
                                        </dd>
                                    </div>
                                    <div>
                                        <dt className="text-[10px] uppercase tracking-wider text-[#F3FAFA]/65">Descripción</dt>
                                        <dd className="mt-1 truncate text-[#F3FAFA]/90">{puesto.descripcion || 'N/A'}</dd>
                                    </div>
                                </dl>
                                <div className="mt-3 flex items-center justify-end gap-2">
                                    <button
                                        onClick={() => abrirModalEditar(puesto)}
                                        className="apple-glass-pill inline-flex h-10 items-center gap-2 rounded-full px-3.5 text-sm font-medium text-[#F3FAFA] transition"
                                    >
                                        <Edit size={16} /> Editar
                                    </button>
                                    {puesto.activo ? (
                                        <button
                                            onClick={() => desactivarPuesto(puesto.id)}
                                            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-rose-300/35 bg-rose-500/20 text-rose-100 transition hover:bg-rose-500/30"
                                            title="Desactivar puesto"
                                            aria-label={`Desactivar ${puesto.nombre}`}
                                        >
                                            <PowerOff size={16} />
                                        </button>
                                    ) : (
                                        <button
                                            onClick={() => reactivarPuesto(puesto.id)}
                                            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-emerald-300/35 bg-emerald-500/20 text-emerald-100 transition hover:bg-emerald-500/30"
                                            title="Reactivar puesto"
                                            aria-label={`Reactivar ${puesto.nombre}`}
                                        >
                                            <Power size={16} />
                                        </button>
                                    )}
                                </div>
                            </article>
                        ))}
                    </div>

                <div className="apple-glass-panel hidden overflow-hidden rounded-[2rem] md:block">
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-225 border-collapse">
                            <thead>
                                <tr className="border-b border-white/15 bg-white/[0.06]">
                                    <th className="px-5 py-4 text-left text-[10px] font-semibold uppercase tracking-[0.18em] text-[#F3FAFA]/75">
                                        Nombre
                                    </th>
                                    <th className="px-5 py-4 text-left text-[10px] font-semibold uppercase tracking-[0.18em] text-[#F3FAFA]/75">
                                        Descripción
                                    </th>
                                    <th className="px-5 py-4 text-left text-[10px] font-semibold uppercase tracking-[0.18em] text-[#F3FAFA]/75">
                                        Salario Quincenal / Diario
                                    </th>
                                    <th className="px-5 py-4 text-left text-[10px] font-semibold uppercase tracking-[0.18em] text-[#F3FAFA]/75">
                                        Estado
                                    </th>
                                    <th className="px-5 py-4 text-center text-[10px] font-semibold uppercase tracking-[0.18em] text-[#F3FAFA]/75">
                                        Acciones
                                    </th>
                                </tr>
                            </thead>
                            <tbody>
                                {puestosFiltrados.map((puesto) => (
                                    <tr key={puesto.id} className="border-b border-white/10 transition hover:bg-white/[0.08]">
                                        <td className="px-5 py-4 text-sm font-medium text-[#F3FAFA]">
                                            {puesto.nombre}
                                        </td>
                                        <td className="px-5 py-4 text-sm text-[#F3FAFA]/80">
                                            {puesto.descripcion || 'N/A'}
                                        </td>
                                        <td className="px-5 py-4 text-sm">
                                            <div className="font-medium text-[#F3FAFA]">{formatCurrency(puesto.salario_base)} <span className="text-xs font-normal text-[#F3FAFA]/65">/ qna</span></div>
                                            <div className="text-xs text-[#F3FAFA]/70">Diario: {formatCurrency((Number(puesto.salario_base) || 0) / 15)}</div>
                                        </td>
                                        <td className="px-5 py-4 text-sm">
                                            <span className={`inline-block rounded-full border px-3 py-1 text-xs font-medium ${puesto.activo ? 'border-emerald-300/35 bg-emerald-400/20 text-emerald-100' : 'border-rose-300/35 bg-rose-500/20 text-rose-100'}`}>
                                                {puesto.activo ? 'Activo' : 'Inactivo'}
                                            </span>
                                        </td>
                                        <td className="px-5 py-4">
                                            <div className="flex justify-center gap-2">
                                                <button onClick={() => abrirModalEditar(puesto)} className="apple-glass-pill inline-flex items-center gap-1 rounded-full p-2.5 text-sm text-[#F3FAFA] transition">
                                                    <Edit size={15} />
                                                </button>
                                                {puesto.activo ? (
                                                    <button onClick={() => desactivarPuesto(puesto.id)} className="inline-flex items-center gap-1 rounded-full border border-rose-300/35 bg-rose-500/20 p-2.5 text-sm text-rose-100 transition hover:bg-rose-500/35">
                                                        <PowerOff size={15} />
                                                    </button>
                                                ) : (
                                                    <button onClick={() => reactivarPuesto(puesto.id)} className="inline-flex items-center gap-1 rounded-full border border-emerald-300/35 bg-emerald-500/20 p-2.5 text-sm text-emerald-100 transition hover:bg-emerald-500/35">
                                                        <Power size={15} />
                                                    </button>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
                </>
                )}
            </div>

            {modalAbierto && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0E3A42]/45 p-3 backdrop-blur-md sm:p-4">
                    <div className="apple-glass-sheet flex max-h-[calc(100dvh-1.5rem)] w-full max-w-md flex-col overflow-hidden rounded-[2rem] text-[#F3FAFA]">
                        <div className="flex items-center justify-between border-b border-white/15 px-5 pb-4 pt-5 sm:px-7 sm:pb-5 sm:pt-6">
                            <div>
                                <h2 className="m-0 text-lg font-medium tracking-wide text-[#F3FAFA]">{puestoEditando ? 'Editar puesto' : 'Nuevo puesto'}</h2>
                            </div>
                            <button
                                onClick={() => setModalAbierto(false)}
                                className="apple-glass-pill flex h-8 w-8 items-center justify-center rounded-full text-[#F3FAFA] transition"
                            >
                                <X size={16} />
                            </button>
                        </div>

                        <form onSubmit={guardarPuesto} className="flex max-h-[calc(100dvh-10rem)] flex-col">
                            <div className="flex flex-col gap-4 overflow-y-auto px-5 py-5 sm:px-7">
                            <div>
                                <label className="mb-1.5 block text-[11px] font-medium uppercase tracking-widest text-[#F3FAFA]/75">Nombre</label>
                                <input
                                    type="text"
                                    value={formData.nombre}
                                    onChange={(e) => setFormData({ ...formData, nombre: e.target.value })}
                                    className="apple-glass-input w-full rounded-2xl px-3.5 py-2.5 text-sm transition"
                                />
                            </div>

                            <div>
                                <label className="mb-1.5 block text-[11px] font-medium uppercase tracking-widest text-[#F3FAFA]/75">Descripción</label>
                                <textarea
                                    value={formData.descripcion}
                                    onChange={(e) => setFormData({ ...formData, descripcion: e.target.value })}
                                    rows="3"
                                    className="apple-glass-input w-full rounded-2xl px-3.5 py-2.5 text-sm transition"
                                />
                            </div>

                            <div>
                                <label className="mb-1.5 block text-[11px] font-medium uppercase tracking-widest text-[#F3FAFA]/75">Salario Base Quincenal (15 días - MXN)</label>
                                <div className="relative">
                                    <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-[#85CED1]">$</span>
                                    <input
                                        type="number"
                                        step="0.01"
                                        min="0"
                                        value={formData.salario_base}
                                        onChange={(e) => setFormData({ ...formData, salario_base: e.target.value })}
                                        className="apple-glass-input w-full rounded-2xl py-2.5 pl-8 pr-4 text-sm transition"
                                    />
                                </div>
                                {formData.salario_base !== '' && Number(formData.salario_base) > 0 && (
                                    <p className="mt-1.5 text-xs text-[#85CED1]">
                                        Salario diario equivalente: <strong>{formatCurrency(Number(formData.salario_base) / 15)}</strong> por día
                                    </p>
                                )}
                            </div>

                            {puestoEditando && (
                                <div>
                                    <label className="mb-1.5 block text-[11px] font-medium uppercase tracking-widest text-[#F3FAFA]/75">Estado</label>
                                    <select
                                        value={formData.activo}
                                        onChange={(e) => setFormData({ ...formData, activo: e.target.value === 'true' })}
                                        className="apple-glass-input w-full rounded-2xl px-3.5 py-2.5 text-sm transition"
                                    >
                                        <option value="true">Activo</option>
                                        <option value="false">Inactivo</option>
                                    </select>
                                </div>
                            )}

                            </div>
                            <div className="flex gap-3 border-t border-white/15 px-5 pb-5 pt-4 sm:px-7 sm:pb-6">
                                <button
                                    type="button"
                                    onClick={() => setModalAbierto(false)}
                                    className="apple-glass-pill flex-1 rounded-full py-2.5 text-sm font-medium text-[#F3FAFA] transition"
                                >
                                    Cancelar
                                </button>
                                <button
                                    type="submit"
                                    disabled={guardando}
                                    className="apple-glass-primary flex-1 rounded-full py-2.5 text-sm font-semibold text-[#F3FAFA] transition disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                    {guardando ? 'Guardando...' : 'Guardar'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}