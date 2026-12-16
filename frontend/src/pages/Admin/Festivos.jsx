import { useEffect, useState } from 'react';
import { Plus, Edit, X, CalendarDays, ToggleLeft, ToggleRight } from 'lucide-react';
import api from '../../services/api';
import { useAlert } from '../../context/AlertContext';

const fechaActual = new Date().toISOString().split('T')[0];

export function AdminFestivos() {
  const { mostrarAlerta, confirmar } = useAlert();
  const [festivos, setFestivos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [modalAbierto, setModalAbierto] = useState(false);
  const [festivoEditando, setFestivoEditando] = useState(null);
  const [formData, setFormData] = useState({
    nombre: '',
    fecha: fechaActual,
    aplica_todos_los_años: true,
    activo: true,
  });
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    cargarFestivos();
  }, []);

  const cargarFestivos = async () => {
    try {
      setCargando(true);
      const res = await api.get('/festivos');
      setFestivos(res.data);
    } catch (error) {
      console.error('Error al cargar días festivos:', error);
    } finally {
      setCargando(false);
    }
  };

  const abrirModalCrear = () => {
    setFestivoEditando(null);
    setFormData({
      nombre: '',
      fecha: fechaActual,
      aplica_todos_los_años: true,
      activo: true,
    });
    setModalAbierto(true);
  };

  const abrirModalEditar = (festivo) => {
    setFestivoEditando(festivo);
    setFormData({
      nombre: festivo.nombre || '',
      fecha: festivo.fecha ? festivo.fecha.split('T')[0] : fechaActual,
      aplica_todos_los_años: festivo.aplica_todos_los_años !== false,
      activo: festivo.activo !== false,
    });
    setModalAbierto(true);
  };

  const guardarFestivo = async (e) => {
    e.preventDefault();

    if (!formData.nombre || !formData.fecha) {
      mostrarAlerta('Completa el nombre y la fecha del día festivo.', 'warning');
      return;
    }

    try {
      setGuardando(true);

      if (festivoEditando) {
        await api.put(`/festivos/${festivoEditando.id}`, formData);
        mostrarAlerta('Día festivo actualizado correctamente', 'success');
      } else {
        await api.post('/festivos', formData);
        mostrarAlerta('Día festivo registrado correctamente', 'success');
      }

      await cargarFestivos();
      setModalAbierto(false);
    } catch (error) {
      console.error('Error al guardar festivo:', error);
      mostrarAlerta('Error al guardar el día festivo', 'error');
    } finally {
      setGuardando(false);
    }
  };

  const desactivarFestivo = async (id) => {
    const confirmado = await confirmar({
      titulo: 'Desactivar día festivo',
      mensaje: '¿Estás seguro de que quieres desactivar este día festivo?',
      textoConfirmar: 'Sí, desactivar',
      variante: 'danger',
    });
    if (!confirmado) return;

    try {
      await api.delete(`/festivos/${id}`);
      mostrarAlerta('Día festivo desactivado correctamente', 'success');
      await cargarFestivos();
    } catch (error) {
      console.error('Error al desactivar festivo:', error);
      mostrarAlerta('Error al desactivar el día festivo', 'error');
    }
  };

  const toggleActivo = async (festivo) => {
    try {
      await api.put(`/festivos/${festivo.id}`, {
        nombre: festivo.nombre,
        fecha: festivo.fecha ? festivo.fecha.split('T')[0] : fechaActual,
        aplica_todos_los_años: festivo.aplica_todos_los_años,
        activo: !festivo.activo,
      });
      await cargarFestivos();
    } catch (error) {
      console.error('Error al cambiar estado del festivo:', error);
      mostrarAlerta('Error al cambiar el estado del día festivo', 'error');
    }
  };

  if (cargando) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center px-4 text-[#F3FAFA]">
        <div className="apple-glass-panel rounded-3xl px-8 py-8 text-center">
          <div className="mx-auto mb-4 h-11 w-11 animate-spin rounded-full border-2 border-[#F3FAFA]/25 border-t-[#85CED1]" />
          <p className="text-sm tracking-wide text-[#F3FAFA]/85">Cargando días festivos...</p>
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
              Días Festivos
            </h1>
          </div>
          <button
            onClick={abrirModalCrear}
            className="apple-glass-primary inline-flex w-full items-center justify-center gap-2 rounded-full px-5 py-3 text-sm font-semibold text-[#F3FAFA] sm:w-auto"
          >
            <Plus size={18} />
            Nuevo festivo
          </button>
        </div>

        {festivos.length === 0 ? (
          <div className="apple-glass-panel rounded-3xl px-6 py-16 text-center">
            <CalendarDays className="mx-auto mb-4 text-[#F3FAFA]/55" size={34} />
            <p className="font-medium text-[#F3FAFA]">No hay días festivos registrados</p>
            <p className="mt-1 text-sm text-[#F3FAFA]/75">
              Agrega un día festivo para comenzar a gestionarlos.
            </p>
          </div>
        ) : (
          <div className="apple-glass-panel overflow-hidden rounded-3xl">
            <div className="overflow-x-auto">
              <table className="w-full min-w-200 border-collapse">
                <thead>
                  <tr className="border-b border-[#F3FAFA]/18 bg-[#0E3A42]/18">
                    <th className="px-5 py-4 text-left text-[10px] font-semibold uppercase tracking-[0.18em] text-[#F3FAFA]/80">
                      Nombre
                    </th>
                    <th className="px-4 py-4 text-left text-[10px] font-semibold uppercase tracking-[0.18em] text-[#F3FAFA]/80">
                      Fecha
                    </th>
                    <th className="px-4 py-4 text-left text-[10px] font-semibold uppercase tracking-[0.18em] text-[#F3FAFA]/80">
                      Aplica todos los años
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
                  {festivos.map((festivo) => (
                    <tr
                      key={festivo.id}
                      className="border-b border-[#F3FAFA]/12 transition hover:bg-[#F3FAFA]/8"
                    >
                      <td className="px-5 py-4 font-medium text-[#F3FAFA]">{festivo.nombre}</td>
                      <td className="whitespace-nowrap px-4 py-4 text-sm text-[#F3FAFA]/85">
                        {new Date(festivo.fecha).toLocaleDateString('es-MX', {
                          day: '2-digit',
                          month: 'long',
                          year: 'numeric',
                        })}
                      </td>
                      <td className="px-4 py-4 text-sm text-[#F3FAFA]/80">
                        {festivo.aplica_todos_los_años ? 'Sí' : 'No'}
                      </td>
                      <td className="px-4 py-4">
                        <button
                          onClick={() => toggleActivo(festivo)}
                          className="inline-flex items-center gap-2 text-sm font-medium transition"
                        >
                          {festivo.activo ? (
                            <>
                              <ToggleRight className="text-emerald-200" size={22} />
                              <span className="text-emerald-100">Activo</span>
                            </>
                          ) : (
                            <>
                              <ToggleLeft className="text-[#F3FAFA]/50" size={22} />
                              <span className="text-[#F3FAFA]/65">Inactivo</span>
                            </>
                          )}
                        </button>
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex justify-center gap-2">
                          <button
                            onClick={() => abrirModalEditar(festivo)}
                            title="Editar festivo"
                            className="apple-glass-pill inline-flex h-9 w-9 items-center justify-center rounded-full text-[#F3FAFA]"
                          >
                            <Edit size={15} />
                          </button>
                          {festivo.activo && (
                            <button
                              onClick={() => desactivarFestivo(festivo.id)}
                              title="Desactivar festivo"
                              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-rose-200/35 bg-rose-500/24 text-rose-50 transition hover:bg-rose-500/35"
                            >
                              <CalendarDays size={15} />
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
        )}
      </div>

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
                  {festivoEditando ? 'Editar día festivo' : 'Nuevo día festivo'}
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

            <form onSubmit={guardarFestivo} className="flex max-h-[calc(100dvh-10rem)] flex-col">
              <div className="custom-scrollbar flex flex-col gap-4 overflow-y-auto px-5 py-5 sm:px-7">
                <div>
                  <label className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.18em] text-[#F3FAFA]/80">
                    Nombre
                  </label>
                  <input
                    type="text"
                    value={formData.nombre}
                    onChange={(e) => setFormData({ ...formData, nombre: e.target.value })}
                    className="apple-glass-input w-full rounded-2xl px-3.5 py-2.5 text-sm"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.18em] text-[#F3FAFA]/80">
                    Fecha
                  </label>
                  <input
                    type="date"
                    value={formData.fecha}
                    onChange={(e) => setFormData({ ...formData, fecha: e.target.value })}
                    className="apple-glass-input w-full rounded-2xl px-3.5 py-2.5 text-sm"
                  />
                </div>

                <label
                  htmlFor="aplica_todos_los_años"
                  className="flex cursor-pointer items-center gap-3 rounded-2xl border border-[#F3FAFA]/18 bg-[#0E3A42]/24 px-3.5 py-2.5 transition hover:border-[#85CED1]/50"
                >
                  <input
                    id="aplica_todos_los_años"
                    type="checkbox"
                    checked={formData.aplica_todos_los_años}
                    onChange={(e) =>
                      setFormData({ ...formData, aplica_todos_los_años: e.target.checked })
                    }
                    className="h-4 w-4 rounded accent-[#85CED1]"
                  />
                  <span className="text-sm font-medium text-[#F3FAFA]">
                    Aplica todos los años
                  </span>
                </label>

                {festivoEditando && (
                  <div>
                    <label className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.18em] text-[#F3FAFA]/80">
                      Estado
                    </label>
                    <select
                      value={formData.activo}
                      onChange={(e) => setFormData({ ...formData, activo: e.target.value === 'true' })}
                      className="apple-glass-input w-full rounded-2xl px-3.5 py-2.5 text-sm"
                    >
                      <option value="true">Activo</option>
                      <option value="false">Inactivo</option>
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
  );
}