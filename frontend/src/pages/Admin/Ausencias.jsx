import { useEffect, useState } from 'react';
import { Plus, Edit, CheckCircle2, X, CalendarDays, UserRound } from 'lucide-react';
import api from '../../services/api';
import { useAlert } from '../../context/AlertContext';

const TIPOS = [
  { value: 'vacaciones', label: 'Vacaciones' },
  { value: 'permiso', label: 'Permiso' },
  { value: 'descanso', label: 'Descanso' },
];

const formatDate = (date) => new Date(date).toLocaleDateString('es-MX', {
  day: '2-digit',
  month: 'long',
  year: 'numeric',
});

export function AdminAusencias() {
  const { mostrarAlerta, confirmar } = useAlert();
  const [empleados, setEmpleados] = useState([]);
  const [ausencias, setAusencias] = useState([]);
  const [empleadoFiltro, setEmpleadoFiltro] = useState('');
  const [cargando, setCargando] = useState(true);
  const [cargandoConsulta, setCargandoConsulta] = useState(false);
  const [modalAbierto, setModalAbierto] = useState(false);
  const [ausenciaEditando, setAusenciaEditando] = useState(null);
  const [formData, setFormData] = useState({
    empleado_id: '',
    tipo: 'vacaciones',
    fecha_inicio: '',
    fecha_fin: '',
    motivo: '',
    aprobado: false,
  });
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    cargarDatos();
  }, []);

  useEffect(() => {
    if (!cargando) {
      cargarAusencias();
    }
  }, [empleadoFiltro, cargando]);

  const cargarDatos = async () => {
    try {
      setCargando(true);
      const [empleadosRes, ausenciasRes] = await Promise.all([
        api.get('/empleados'),
        api.get('/ausencias'),
      ]);
      setEmpleados(empleadosRes.data);
      setAusencias(ausenciasRes.data);
    } catch (error) {
      console.error('Error al cargar ausencias:', error);
    } finally {
      setCargando(false);
    }
  };

  const cargarAusencias = async () => {
    try {
      setCargandoConsulta(true);
      const query = empleadoFiltro ? `?empleado_id=${empleadoFiltro}` : '';
      const res = await api.get(`/ausencias${query}`);
      setAusencias(res.data);
    } catch (error) {
      console.error('Error al filtrar ausencias:', error);
    } finally {
      setCargandoConsulta(false);
    }
  };

  const abrirModalCrear = () => {
    setAusenciaEditando(null);
    setFormData({
      empleado_id: empleadoFiltro || '',
      tipo: 'vacaciones',
      fecha_inicio: '',
      fecha_fin: '',
      motivo: '',
      aprobado: false,
    });
    setModalAbierto(true);
  };

  const abrirModalEditar = (ausencia) => {
    setAusenciaEditando(ausencia);
    setFormData({
      empleado_id: ausencia.empleado_id || '',
      tipo: ausencia.tipo || 'vacaciones',
      fecha_inicio: ausencia.fecha_inicio ? ausencia.fecha_inicio.split('T')[0] : '',
      fecha_fin: ausencia.fecha_fin ? ausencia.fecha_fin.split('T')[0] : '',
      motivo: ausencia.motivo || '',
      aprobado: ausencia.aprobado === true,
    });
    setModalAbierto(true);
  };

  const guardarAusencia = async (e) => {
    e.preventDefault();

    if (!formData.empleado_id || !formData.fecha_inicio || !formData.fecha_fin) {
      mostrarAlerta('Completa empleado, fecha de inicio y fecha de fin.', 'warning');
      return;
    }

    try {
      setGuardando(true);
      if (ausenciaEditando) {
        await api.put(`/ausencias/${ausenciaEditando.id}`, formData);
        mostrarAlerta('Ausencia actualizada correctamente', 'success');
      } else {
        await api.post('/ausencias', formData);
        mostrarAlerta('Ausencia registrada correctamente', 'success');
      }
      await cargarAusencias();
      setModalAbierto(false);
    } catch (error) {
      console.error('Error al guardar ausencia:', error);
      mostrarAlerta('Error al guardar la ausencia', 'error');
    } finally {
      setGuardando(false);
    }
  };

  const aprobarAusencia = async (ausencia) => {
    try {
      await api.put(`/ausencias/${ausencia.id}/aprobar`, { aprobado: !ausencia.aprobado });
      await cargarAusencias();
    } catch (error) {
      console.error('Error al aprobar ausencia:', error);
      mostrarAlerta('Error al cambiar el estado de aprobación', 'error');
    }
  };

  const eliminarAusencia = async (id) => {
    const confirmado = await confirmar({
      titulo: 'Eliminar ausencia',
      mensaje: '¿Seguro que deseas eliminar este registro de ausencia?',
      textoConfirmar: 'Sí, eliminar',
      variante: 'danger',
    });
    if (!confirmado) return;

    try {
      await api.delete(`/ausencias/${id}`);
      mostrarAlerta('Ausencia eliminada correctamente', 'success');
      await cargarAusencias();
    } catch (error) {
      console.error('Error al eliminar ausencia:', error);
      mostrarAlerta('Error al eliminar la ausencia', 'error');
    }
  };

  const empleadoSeleccionado = empleados.find((empleado) => empleado.id === empleadoFiltro);

  if (cargando) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center px-4 text-[#F3FAFA]">
        <div className="apple-glass-panel rounded-3xl px-8 py-8 text-center">
          <div className="mx-auto mb-4 h-11 w-11 animate-spin rounded-full border-2 border-[#F3FAFA]/25 border-t-[#85CED1]" />
          <p className="text-sm tracking-wide text-[#F3FAFA]/85">Cargando ausencias...</p>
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
              Ausencias
            </h1>
          </div>
          <button
            onClick={abrirModalCrear}
            className="apple-glass-primary inline-flex w-full items-center justify-center gap-2 rounded-full px-5 py-3 text-sm font-semibold text-[#F3FAFA] sm:w-auto"
          >
            <Plus size={18} />
            Nueva ausencia
          </button>
        </div>

        <div className="apple-glass-panel rounded-3xl p-5 sm:p-6">
          <div className="grid grid-cols-1 items-end gap-5 md:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.18em] text-[#F3FAFA]/80">
                Filtrar por empleado
              </label>
              <select
                value={empleadoFiltro}
                onChange={(e) => setEmpleadoFiltro(e.target.value)}
                className="apple-glass-input w-full rounded-2xl px-3.5 py-2.5 text-sm"
              >
                <option value="">Todos los empleados</option>
                {empleados.map((empleado) => (
                  <option key={empleado.id} value={empleado.id}>
                    {empleado.nombre_completo}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex items-center md:justify-end">
              <span className="apple-glass-pill inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm text-[#F3FAFA]">
                <UserRound size={16} className="text-[#85CED1]" />
                {empleadoSeleccionado ? empleadoSeleccionado.nombre_completo : 'Vista general'}
              </span>
            </div>
          </div>
        </div>

        <div className="apple-glass-panel overflow-hidden rounded-3xl">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#F3FAFA]/16 px-5 py-5 sm:px-6">
            <div>
              <h2 className="text-xl font-semibold tracking-tight text-[#F3FAFA]">Listado</h2>
              <p className="mt-0.5 text-sm text-[#F3FAFA]/75">Registro de ausencias y su aprobación</p>
            </div>
            {cargandoConsulta && (
              <p className="text-xs font-medium text-[#85CED1]">Actualizando...</p>
            )}
          </div>

          <div className="overflow-x-auto">
            {ausencias.length === 0 ? (
              <div className="px-6 py-16 text-center">
                <CalendarDays className="mx-auto mb-3 text-[#F3FAFA]/55" size={32} />
                <p className="font-medium text-[#F3FAFA]">No hay ausencias registradas.</p>
              </div>
            ) : (
              <table className="w-full min-w-200 border-collapse">
                <thead>
                  <tr className="border-b border-[#F3FAFA]/18 bg-[#0E3A42]/18">
                    <th className="px-5 py-4 text-left text-[10px] font-semibold uppercase tracking-[0.18em] text-[#F3FAFA]/80">
                      Empleado
                    </th>
                    <th className="px-4 py-4 text-left text-[10px] font-semibold uppercase tracking-[0.18em] text-[#F3FAFA]/80">
                      Tipo
                    </th>
                    <th className="px-4 py-4 text-left text-[10px] font-semibold uppercase tracking-[0.18em] text-[#F3FAFA]/80">
                      Fechas
                    </th>
                    <th className="px-4 py-4 text-left text-[10px] font-semibold uppercase tracking-[0.18em] text-[#F3FAFA]/80">
                      Motivo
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
                  {ausencias.map((ausencia) => (
                    <tr
                      key={ausencia.id}
                      className="border-b border-[#F3FAFA]/12 transition hover:bg-[#F3FAFA]/8"
                    >
                      <td className="px-5 py-4 font-medium text-[#F3FAFA]">
                        {ausencia.empleado_nombre_completo || 'Sin empleado'}
                      </td>
                      <td className="px-4 py-4">
                        <span
                          className={`inline-block rounded-full border px-3 py-1 text-xs font-medium ${
                            ausencia.tipo === 'vacaciones'
                              ? 'border-[#85CED1]/45 bg-[#17717F]/38 text-[#F3FAFA]'
                              : ausencia.tipo === 'permiso'
                                ? 'border-amber-200/35 bg-amber-500/24 text-amber-100'
                                : 'border-emerald-200/35 bg-emerald-500/22 text-emerald-100'
                          }`}
                        >
                          {TIPOS.find((tipo) => tipo.value === ausencia.tipo)?.label || ausencia.tipo}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-4 text-sm text-[#F3FAFA]/90">
                        {formatDate(ausencia.fecha_inicio)} - {formatDate(ausencia.fecha_fin)}
                      </td>
                      <td className="max-w-xs px-4 py-4 text-sm text-[#F3FAFA]/75">
                        {ausencia.motivo || 'Sin motivo'}
                      </td>
                      <td className="px-4 py-4">
                        <button
                          onClick={() => aprobarAusencia(ausencia)}
                          className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition ${
                            ausencia.aprobado
                              ? 'border-emerald-200/35 bg-emerald-500/24 text-emerald-100 hover:bg-emerald-500/34'
                              : 'border-[#F3FAFA]/25 bg-[#0E3A42]/28 text-[#F3FAFA]/85 hover:bg-[#0E3A42]/40'
                          }`}
                        >
                          <CheckCircle2 size={15} />
                          {ausencia.aprobado ? 'Aprobada' : 'Pendiente'}
                        </button>
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex justify-center gap-2">
                          <button
                            onClick={() => abrirModalEditar(ausencia)}
                            title="Editar ausencia"
                            className="apple-glass-pill inline-flex h-9 w-9 items-center justify-center rounded-full text-[#F3FAFA]"
                          >
                            <Edit size={15} />
                          </button>
                          <button
                            onClick={() => eliminarAusencia(ausencia.id)}
                            title="Eliminar ausencia"
                            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-rose-200/35 bg-rose-500/24 text-rose-50 transition hover:bg-rose-500/35"
                          >
                            <X size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>

      {modalAbierto && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0E3A42]/45 p-3 backdrop-blur-md sm:p-4"
          onClick={() => setModalAbierto(false)}
        >
          <div
            className="apple-glass-sheet flex max-h-[calc(100dvh-1.5rem)] w-full max-w-lg flex-col overflow-hidden rounded-[2rem]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#F3FAFA]/16 px-5 pb-4 pt-5 sm:px-7 sm:pb-5 sm:pt-6">
              <div>
                <h2 className="m-0 text-lg font-semibold tracking-tight text-[#F3FAFA]">
                  {ausenciaEditando ? 'Editar ausencia' : 'Nueva ausencia'}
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

            <form onSubmit={guardarAusencia} className="flex max-h-[calc(100dvh-10rem)] flex-col">
              <div className="custom-scrollbar flex flex-col gap-4 overflow-y-auto px-5 py-5 sm:px-7">
                <div>
                  <label className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.18em] text-[#F3FAFA]/80">
                    Empleado
                  </label>
                  <select
                    value={formData.empleado_id}
                    onChange={(e) => setFormData({ ...formData, empleado_id: e.target.value })}
                    className="apple-glass-input w-full rounded-2xl px-3.5 py-2.5 text-sm"
                  >
                    <option value="">Selecciona un empleado</option>
                    {empleados.map((empleado) => (
                      <option key={empleado.id} value={empleado.id}>
                        {empleado.nombre_completo}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.18em] text-[#F3FAFA]/80">
                    Tipo
                  </label>
                  <select
                    value={formData.tipo}
                    onChange={(e) => setFormData({ ...formData, tipo: e.target.value })}
                    className="apple-glass-input w-full rounded-2xl px-3.5 py-2.5 text-sm"
                  >
                    {TIPOS.map((tipo) => (
                      <option key={tipo.value} value={tipo.value}>
                        {tipo.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.18em] text-[#F3FAFA]/80">
                      Fecha inicio
                    </label>
                    <input
                      type="date"
                      value={formData.fecha_inicio}
                      onChange={(e) => setFormData({ ...formData, fecha_inicio: e.target.value })}
                      className="apple-glass-input w-full rounded-2xl px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.18em] text-[#F3FAFA]/80">
                      Fecha fin
                    </label>
                    <input
                      type="date"
                      value={formData.fecha_fin}
                      onChange={(e) => setFormData({ ...formData, fecha_fin: e.target.value })}
                      className="apple-glass-input w-full rounded-2xl px-3.5 py-2.5 text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.18em] text-[#F3FAFA]/80">
                    Motivo
                  </label>
                  <textarea
                    value={formData.motivo}
                    onChange={(e) => setFormData({ ...formData, motivo: e.target.value })}
                    rows="4"
                    className="apple-glass-input w-full rounded-2xl px-3.5 py-2.5 text-sm"
                  />
                </div>

                <label className="flex cursor-pointer items-center gap-3 rounded-2xl border border-[#F3FAFA]/18 bg-[#0E3A42]/24 px-3.5 py-2.5 transition hover:border-[#85CED1]/50">
                  <input
                    type="checkbox"
                    checked={formData.aprobado}
                    onChange={(e) => setFormData({ ...formData, aprobado: e.target.checked })}
                    className="h-4 w-4 accent-[#85CED1]"
                  />
                  <span className="text-sm font-medium text-[#F3FAFA]">Aprobada</span>
                </label>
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