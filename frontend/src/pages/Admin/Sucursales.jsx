import { useEffect, useState } from 'react';
import { Plus, Edit, X, PowerOff, Building } from 'lucide-react';
import api from '../../services/api';
import { useAlert } from '../../context/AlertContext';

export function AdminSucursales() {
    const { mostrarAlerta, confirmar } = useAlert();
    const [sucursales, setSucursales] = useState([]);
    const [cargando, setCargando] = useState(true);
    const [modalAbierto, setModalAbierto] = useState(false);
    const [sucursalEditando, setSucursalEditando] = useState(null);
    const [formData, setFormData] = useState({
        nombre: '',
        direccion: '',
        activo: true,
    });
    const [guardando, setGuardando] = useState(false);

    useEffect(() => {
        cargarSucursales();
    }, []);

    const cargarSucursales = async () => {
        try {
            setCargando(true);
            const res = await api.get('/sucursales');
            setSucursales(res.data);
        } catch (error) {
            console.error('Error al cargar sucursales:', error);
        } finally {
            setCargando(false);
        }
    };

    const abrirModalCrear = () => {
        setSucursalEditando(null);
        setFormData({ nombre: '', direccion: '', activo: true });
        setModalAbierto(true);
    };

    const abrirModalEditar = (sucursal) => {
        setSucursalEditando(sucursal);
        setFormData({
            nombre: sucursal.nombre,
            direccion: sucursal.direccion || '',
            activo: sucursal.activo,
        });
        setModalAbierto(true);
    };

    const guardarSucursal = async (e) => {
        e.preventDefault();

        if (!formData.nombre) {
            mostrarAlerta('Por favor, introduce el nombre de la sucursal.', 'warning');
            return;
        }

        try {
            setGuardando(true);

            if (sucursalEditando) {
                await api.put(`/sucursales/${sucursalEditando.id}`, formData);
                mostrarAlerta('Sucursal actualizada correctamente', 'success');
            } else {
                await api.post('/sucursales', { nombre: formData.nombre, direccion: formData.direccion });
                mostrarAlerta('Sucursal creada correctamente', 'success');
            }

            await cargarSucursales();
            setModalAbierto(false);
        } catch (error) {
            console.error('Error al guardar sucursal:', error);
            mostrarAlerta('Error al guardar la sucursal', 'error');
        } finally {
            setGuardando(false);
        }
    };

    const desactivarSucursal = async (id) => {
        const confirmado = await confirmar({
            titulo: 'Desactivar sucursal',
            mensaje: '¿Estás seguro de que quieres desactivar esta sucursal?',
            textoConfirmar: 'Sí, desactivar',
            variante: 'danger',
        });
        if (!confirmado) return;

        try {
            await api.delete(`/sucursales/${id}`);
            mostrarAlerta('Sucursal desactivada correctamente', 'success');
            await cargarSucursales();
        } catch (error) {
            console.error('Error al desactivar sucursal:', error);
            mostrarAlerta('Error al desactivar la sucursal', 'error');
        }
    };

    if (cargando) {
        return (
            <div className="flex min-h-[60vh] items-center justify-center px-4 text-[#F3FAFA]">
                <div className="apple-glass-panel rounded-3xl px-8 py-8 text-center">
                    <div className="mx-auto mb-4 h-11 w-11 animate-spin rounded-full border-2 border-[#F3FAFA]/25 border-t-[#85CED1]" />
                    <p className="text-sm tracking-wide text-[#F3FAFA]/85">Cargando sucursales...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="relative min-h-full text-[#F3FAFA]">
            <div className="relative mx-auto flex max-w-7xl flex-col gap-6 px-4 py-4 sm:px-6 sm:py-6 lg:px-8 lg:py-8">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-[#F3FAFA] drop-shadow-[0_2px_10px_rgba(14,58,66,0.28)] sm:text-4xl">
                            Sucursales
                        </h1>
                    </div>
                    <button
                        onClick={abrirModalCrear}
                        className="apple-glass-primary inline-flex w-full items-center justify-center gap-2 rounded-full px-5 py-3 text-sm font-semibold text-[#F3FAFA] sm:w-auto"
                    >
                        <Plus size={18} />
                        Nueva sucursal
                    </button>
                </div>

                {sucursales.length === 0 ? (
                    <div className="apple-glass-panel rounded-3xl px-6 py-16 text-center">
                        <Building className="mx-auto mb-4 text-[#F3FAFA]/55" size={34} />
                        <p className="font-medium text-[#F3FAFA]">No hay sucursales registradas</p>
                        <p className="mt-1 text-sm text-[#F3FAFA]/75">Agrega la primera sucursal para comenzar.</p>
                    </div>
                ) : (
                    <>
                        <div className="grid gap-3 md:hidden">
                            {sucursales.map((sucursal) => (
                                <article key={sucursal.id} className="apple-glass-panel rounded-2xl p-4">
                                    <div className="flex items-start justify-between gap-3">
                                        <div className="min-w-0">
                                            <h2 className="truncate font-semibold text-[#F3FAFA]">{sucursal.nombre}</h2>
                                            <p className="mt-1 text-sm text-[#F3FAFA]/75">{sucursal.direccion || 'Sin dirección asignada'}</p>
                                        </div>
                                        <span
                                            className={`shrink-0 rounded-full border px-2.5 py-1 text-xs font-medium ${
                                                sucursal.activo
                                                    ? 'border-emerald-200/35 bg-emerald-500/22 text-emerald-100'
                                                    : 'border-rose-200/35 bg-rose-500/24 text-rose-100'
                                            }`}
                                        >
                                            {sucursal.activo ? 'Activa' : 'Inactiva'}
                                        </span>
                                    </div>
                                    <dl className="mt-4 grid grid-cols-1 gap-y-3 border-y border-[#F3FAFA]/14 py-3 text-sm">
                                        <div>
                                            <dt className="text-[10px] font-semibold uppercase tracking-wider text-[#F3FAFA]/70">
                                                Dirección
                                            </dt>
                                            <dd className="mt-1 text-[#F3FAFA]/90">{sucursal.direccion || 'N/A'}</dd>
                                        </div>
                                    </dl>
                                    <div className="mt-3 flex items-center justify-end gap-2">
                                        <button
                                            onClick={() => abrirModalEditar(sucursal)}
                                            className="apple-glass-pill inline-flex h-10 items-center gap-2 rounded-full px-4 text-sm font-medium text-[#F3FAFA]"
                                        >
                                            <Edit size={15} /> Editar
                                        </button>
                                        {sucursal.activo && (
                                            <button
                                                onClick={() => desactivarSucursal(sucursal.id)}
                                                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-rose-200/35 bg-rose-500/24 text-rose-50 transition hover:bg-rose-500/35"
                                                title="Desactivar sucursal"
                                                aria-label={`Desactivar ${sucursal.nombre}`}
                                            >
                                                <PowerOff size={16} />
                                            </button>
                                        )}
                                    </div>
                                </article>
                            ))}
                        </div>

                        <div className="apple-glass-panel hidden overflow-hidden rounded-3xl md:block">
                            <div className="overflow-x-auto">
                                <table className="w-full min-w-180 border-collapse">
                                    <thead>
                                        <tr className="border-b border-[#F3FAFA]/18 bg-[#0E3A42]/18">
                                            <th className="px-5 py-4 text-left text-[10px] font-semibold uppercase tracking-[0.18em] text-[#F3FAFA]/80">
                                                Nombre
                                            </th>
                                            <th className="px-4 py-4 text-left text-[10px] font-semibold uppercase tracking-[0.18em] text-[#F3FAFA]/80">
                                                Dirección
                                            </th>
                                            <th className="px-4 py-4 text-left text-[10px] font-semibold uppercase tracking-[0.18em] text-[#F3FAFA]/80">
                                                Estado
                                            </th>
                                            <th className="px-5 py-4 text-center text-[10px] font-semibold uppercase tracking-[0.18em] text-[#F3FAFA]/80">
                                                Acciones
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {sucursales.map((sucursal) => (
                                            <tr
                                                key={sucursal.id}
                                                className="border-b border-[#F3FAFA]/12 transition hover:bg-[#F3FAFA]/8"
                                            >
                                                <td className="px-5 py-4 font-medium text-[#F3FAFA]">
                                                    {sucursal.nombre}
                                                </td>
                                                <td className="px-4 py-4 text-sm text-[#F3FAFA]/80">
                                                    {sucursal.direccion || 'N/A'}
                                                </td>
                                                <td className="px-4 py-4">
                                                    <span
                                                        className={`inline-block rounded-full border px-3 py-1 text-xs font-medium ${
                                                            sucursal.activo
                                                                ? 'border-emerald-200/35 bg-emerald-500/22 text-emerald-100'
                                                                : 'border-rose-200/35 bg-rose-500/24 text-rose-100'
                                                        }`}
                                                    >
                                                        {sucursal.activo ? 'Activa' : 'Inactiva'}
                                                    </span>
                                                </td>
                                                <td className="px-5 py-4">
                                                    <div className="flex justify-center gap-2">
                                                        <button
                                                            onClick={() => abrirModalEditar(sucursal)}
                                                            title="Editar sucursal"
                                                            className="apple-glass-pill inline-flex h-9 w-9 items-center justify-center rounded-full text-[#F3FAFA]"
                                                        >
                                                            <Edit size={15} />
                                                        </button>
                                                        {sucursal.activo && (
                                                            <button
                                                                onClick={() => desactivarSucursal(sucursal.id)}
                                                                title="Desactivar sucursal"
                                                                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-rose-200/35 bg-rose-500/24 text-rose-50 transition hover:bg-rose-500/35"
                                                            >
                                                                <PowerOff size={15} />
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

                {modalAbierto && (
                    <div
                        className="fixed inset-0 z-50 flex items-center justify-center bg-[#0E3A42]/45 p-3 backdrop-blur-md sm:p-4"
                        onClick={() => setModalAbierto(false)}
                    >
                        <div
                            className="apple-glass-sheet flex max-h-[calc(100dvh-1.5rem)] w-full max-w-md flex-col overflow-hidden rounded-[2rem]"
                            onClick={(e) => e.stopPropagation()}
                        >
                            <div className="flex items-center justify-between border-b border-[#F3FAFA]/16 px-5 pb-4 pt-5 sm:px-7 sm:pb-5 sm:pt-6">
                                <div>
                                    <h2 className="m-0 text-lg font-semibold tracking-tight text-[#F3FAFA]">
                                        {sucursalEditando ? 'Editar sucursal' : 'Nueva sucursal'}
                                    </h2>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setModalAbierto(false)}
                                    className="apple-glass-pill flex h-8 w-8 items-center justify-center rounded-full text-[#F3FAFA]"
                                >
                                    <X size={16} />
                                </button>
                            </div>

                            <form onSubmit={guardarSucursal} className="flex max-h-[calc(100dvh-10rem)] flex-col">
                                <div className="custom-scrollbar flex flex-col gap-4 overflow-y-auto px-5 py-5 sm:px-7">
                                    <div>
                                        <label className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.18em] text-[#F3FAFA]/80">
                                            Nombre
                                        </label>
                                        <input
                                            type="text"
                                            value={formData.nombre}
                                            onChange={(e) =>
                                                setFormData({ ...formData, nombre: e.target.value })
                                            }
                                            className="apple-glass-input w-full rounded-2xl px-3.5 py-2.5 text-sm"
                                        />
                                    </div>

                                    <div>
                                        <label className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.18em] text-[#F3FAFA]/80">
                                            Dirección
                                        </label>
                                        <textarea
                                            value={formData.direccion}
                                            onChange={(e) =>
                                                setFormData({ ...formData, direccion: e.target.value })
                                            }
                                            rows="3"
                                            className="apple-glass-input w-full rounded-2xl px-3.5 py-2.5 text-sm"
                                        />
                                    </div>

                                    {sucursalEditando && (
                                        <div>
                                            <label className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.18em] text-[#F3FAFA]/80">
                                                Estado
                                            </label>
                                            <select
                                                value={formData.activo}
                                                onChange={(e) =>
                                                    setFormData({ ...formData, activo: e.target.value === 'true' })
                                                }
                                                className="apple-glass-input w-full rounded-2xl px-3.5 py-2.5 text-sm"
                                            >
                                                <option value="true">Activa</option>
                                                <option value="false">Inactiva</option>
                                            </select>
                                        </div>
                                    )}
                                </div>
                                <div className="flex gap-3 border-t border-[#F3FAFA]/16 px-5 pb-5 pt-4 sm:px-7 sm:pb-6">
                                    <button
                                        type="button"
                                        onClick={() => setModalAbierto(false)}
                                        className="apple-glass-pill flex-1 rounded-full py-2.5 text-sm font-medium text-[#F3FAFA]"
                                    >
                                        Cancelar
                                    </button>
                                    <button
                                        type="submit"
                                        disabled={guardando}
                                        className="apple-glass-primary flex-1 rounded-full py-2.5 text-sm font-semibold text-[#F3FAFA] disabled:cursor-not-allowed disabled:opacity-50"
                                    >
                                        {guardando ? 'Guardando...' : 'Guardar'}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}