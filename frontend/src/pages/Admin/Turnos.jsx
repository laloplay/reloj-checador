import { useEffect, useState } from 'react';
import { Plus, Edit, Trash2, X, Power, Clock } from 'lucide-react';
import api from '../../services/api';
import { useAlert } from '../../context/AlertContext';

export function AdminTurnos() {
  const { mostrarAlerta, confirmar } = useAlert();
  const [turnos, setTurnos] = useState([]);
  const [sucursales, setSucursales] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [modalAbierto, setModalAbierto] = useState(false);
  const [mostrarInactivos, setMostrarInactivos] = useState(false);
  const [turnoEditando, setTurnoEditando] = useState(null);
  const [formData, setFormData] = useState({
    nombre: '',
    hora_inicio: '',
    hora_fin: '',
    minutos_anticipacion: '',
    sucursal_id: '',
    activo: true,
  });
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    cargarDatos();
  }, []);

  const cargarDatos = async () => {
    try {
      setCargando(true);
      const [turnosRes, sucursalesRes] = await Promise.all([
        api.get('/turnos'),
        api.get('/sucursales'),
      ]);
      setTurnos(turnosRes.data);
      setSucursales(sucursalesRes.data);
    } catch (error) {
      console.error('Error al cargar turnos:', error);
    } finally {
      setCargando(false);
    }
  };

  const abrirModalCrear = () => {
    setTurnoEditando(null);
    setFormData({ nombre: '', hora_inicio: '', hora_fin: '', minutos_anticipacion: '', sucursal_id: '', activo: true });
    setModalAbierto(true);
  };

  const abrirModalEditar = (turno) => {
    setTurnoEditando(turno);

    const [h, m] = turno.hora_inicio.split(':').map(Number);
    const duracion = parseFloat(turno.duracion_horas);
    const finTotalMinutos = h * 60 + m + duracion * 60;
    const finHora = Math.floor(finTotalMinutos / 60) % 24;
    const finMinutos = Math.round(finTotalMinutos % 60);
    const hora_fin = `${String(finHora).padStart(2, '0')}:${String(finMinutos).padStart(2, '0')}`;

    setFormData({
      nombre: turno.nombre,
      hora_inicio: turno.hora_inicio,
      hora_fin: hora_fin,
      minutos_anticipacion:
        turno.minutos_anticipacion !== null && turno.minutos_anticipacion !== undefined
          ? String(turno.minutos_anticipacion)
          : '',
      sucursal_id: turno.sucursal_id || '',
      activo: turno.activo !== false,
    });
    setModalAbierto(true);
  };

  const guardarTurno = async (e) => {
    e.preventDefault();

    if (!formData.nombre || !formData.hora_inicio || !formData.hora_fin) {
      mostrarAlerta('Por favor completa nombre, hora de inicio y hora de fin', 'warning');
      return;
    }

    const anticipacionTexto = String(formData.minutos_anticipacion ?? '').trim();
    let minutosAnticipacionPayload = null;
    if (anticipacionTexto !== '') {
      const numero = Number(anticipacionTexto);
      if (!/^\d+$/.test(anticipacionTexto) || !Number.isInteger(numero) || numero < 0 || numero > 240) {
        mostrarAlerta('Los minutos de anticipación deben ser un número entero entre 0 y 240', 'warning');
        return;
      }
      minutosAnticipacionPayload = numero;
    }

    const payload = {
      nombre: formData.nombre,
      hora_inicio: formData.hora_inicio,
      hora_fin: formData.hora_fin,
      sucursal_id: formData.sucursal_id,
      minutos_anticipacion: minutosAnticipacionPayload,
      activo: formData.activo !== false,
    };

    try {
      setGuardando(true);

      if (turnoEditando) {
        await api.put(`/turnos/${turnoEditando.id}`, payload);
        mostrarAlerta('Turno actualizado correctamente', 'success');
      } else {
        await api.post('/turnos', payload);
        mostrarAlerta('Turno creado correctamente', 'success');
      }

      await cargarDatos();
      setModalAbierto(false);
    } catch (error) {
      console.error('Error al guardar turno:', error);
      mostrarAlerta(error.response?.data?.message || 'Error al guardar el turno', 'error');
    } finally {
      setGuardando(false);
    }
  };

  const eliminarTurno = async (id) => {
    const confirmado = await confirmar({
      titulo: 'Desactivar turno',
      mensaje: '¿Estás seguro de que quieres eliminar este turno?',
      textoConfirmar: 'Sí, eliminar',
      variante: 'danger',
    });
    if (!confirmado) return;

    try {
      await api.delete(`/turnos/${id}`);
      mostrarAlerta('Turno eliminado correctamente', 'success');
      await cargarDatos();
    } catch (error) {
      console.error('Error al eliminar turno:', error);
      mostrarAlerta('Error al eliminar el turno', 'error');
    }
  };

  const reactivarTurno = async (id) => {
    try {
      const turno = turnos.find(t => t.id === id);
      if (!turno) return;

      const [h, m] = turno.hora_inicio.split(':').map(Number);
      const duracion = parseFloat(turno.duracion_horas);
      const finTotalMinutos = h * 60 + m + duracion * 60;
      const finHora = Math.floor(finTotalMinutos / 60) % 24;
      const finMinutos = Math.round(finTotalMinutos % 60);
      const hora_fin = `${String(finHora).padStart(2, '0')}:${String(finMinutos).padStart(2, '0')}`;

      await api.put(`/turnos/${id}`, {
        nombre: turno.nombre,
        hora_inicio: turno.hora_inicio,
        hora_fin,
        sucursal_id: turno.sucursal_id || '',
        minutos_anticipacion:
          turno.minutos_anticipacion !== null && turno.minutos_anticipacion !== undefined
            ? turno.minutos_anticipacion
            : null,
        activo: true,
      });
      mostrarAlerta('Turno reactivado correctamente', 'success');
      await cargarDatos();
    } catch (error) {
      console.error('Error al reactivar turno:', error);
      mostrarAlerta('Error al reactivar el turno', 'error');
    }
  };

  const turnosFiltrados = mostrarInactivos
    ? turnos
    : turnos.filter(t => t.activo);

  if (cargando) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center">
        <div className="text-center">
          <div className="mx-auto mb-4 h-12 w-12 animate-spin rounded-full border-2 border-white/25 border-b-[#85CED1]"></div>
          <p className="tracking-wide text-[#F3FAFA]/85">Cargando turnos...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative min-h-full text-[#F3FAFA]">
      <div className="relative mx-auto flex max-w-7xl flex-col gap-6 px-4 py-4 sm:px-6 sm:py-6 lg:px-8 lg:py-8">
        <div className="mb-2 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="mt-3 text-3xl font-medium tracking-tight text-[#F3FAFA] drop-shadow-[0_2px_14px_rgba(14,58,66,0.3)] sm:text-4xl">Turnos</h1>
          </div>
          <button
            onClick={abrirModalCrear}
            className="apple-glass-primary inline-flex w-full items-center justify-center gap-2 rounded-full px-5 py-3 text-sm font-semibold text-[#F3FAFA] transition active:scale-[0.99] sm:w-auto"
          >
            <Plus size={18} />
            Nuevo turno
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
            Mostrar turnos inactivos
          </label>
        </div>

        {turnosFiltrados.length === 0 ? (
          <div className="apple-glass-panel rounded-[2rem] px-6 py-16 text-center">
            <Clock className="mx-auto mb-4 text-[#F3FAFA]/50" size={34} />
            <p className="font-medium text-[#F3FAFA]">No hay turnos registrados</p>
            <p className="mt-1 text-sm text-[#F3FAFA]/70">Agrega el primero para comenzar a gestionar los horarios.</p>
          </div>
        ) : (
        <>
          <div className="grid gap-3 md:hidden">
            {turnosFiltrados.map((turno) => {
              const sucursal = sucursales.find((s) => s.id === turno.sucursal_id);
              const [h, m] = turno.hora_inicio.split(':').map(Number);
              const duracion = parseFloat(turno.duracion_horas);
              const finTotalMinutos = h * 60 + m + duracion * 60;
              const finHora = Math.floor(finTotalMinutos / 60) % 24;
              const finMinutos = Math.round(finTotalMinutos % 60);
              const hora_fin = `${String(finHora).padStart(2, '0')}:${String(finMinutos).padStart(2, '0')}`;

              return (
                <article key={turno.id} className="apple-glass-panel rounded-3xl p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h2 className="truncate font-semibold text-[#F3FAFA]">{turno.nombre}</h2>
                      <p className="mt-1 text-sm text-[#F3FAFA]/75">{`${turno.hora_inicio} → ${hora_fin}`}</p>
                    </div>
                    <span className={`shrink-0 rounded-full border px-2.5 py-1 text-xs font-medium ${turno.activo ? 'border-emerald-300/35 bg-emerald-400/20 text-emerald-100' : 'border-rose-300/35 bg-rose-500/20 text-rose-100'}`}>
                      {turno.activo ? 'Activo' : 'Inactivo'}
                    </span>
                  </div>
                  <dl className="mt-4 grid grid-cols-2 gap-x-3 gap-y-3 border-y border-white/15 py-3 text-sm">
                    <div>
                      <dt className="text-[10px] uppercase tracking-wider text-[#F3FAFA]/65">Horario</dt>
                      <dd className="mt-1 truncate text-[#F3FAFA]">{`${turno.hora_inicio} → ${hora_fin}`}</dd>
                    </div>
                    <div>
                      <dt className="text-[10px] uppercase tracking-wider text-[#F3FAFA]/65">Sucursal</dt>
                      <dd className="mt-1 truncate text-[#F3FAFA]">{sucursal?.nombre || 'Global'}</dd>
                    </div>
                    <div>
                      <dt className="text-[10px] uppercase tracking-wider text-[#F3FAFA]/65">Anticipación</dt>
                      <dd className="mt-1 text-[#F3FAFA]">
                        {turno.minutos_anticipacion !== null && turno.minutos_anticipacion !== undefined
                          ? `${turno.minutos_anticipacion} min`
                          : 'Sin límite'}
                      </dd>
                    </div>
                  </dl>
                  <div className="mt-3 flex items-center justify-end gap-2">
                    <button
                      onClick={() => abrirModalEditar(turno)}
                      className="apple-glass-pill inline-flex h-10 items-center gap-2 rounded-full px-3.5 text-sm font-medium text-[#F3FAFA] transition"
                    >
                      <Edit size={16} /> Editar
                    </button>
                    {turno.activo ? (
                      <button
                        onClick={() => eliminarTurno(turno.id)}
                        className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-rose-300/35 bg-rose-500/20 text-rose-100 transition hover:bg-rose-500/30"
                        title="Eliminar turno"
                        aria-label={`Eliminar ${turno.nombre}`}
                      >
                        <Trash2 size={16} />
                      </button>
                    ) : (
                      <button
                        onClick={() => reactivarTurno(turno.id)}
                        className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-emerald-300/35 bg-emerald-500/20 text-emerald-100 transition hover:bg-emerald-500/30"
                        title="Reactivar turno"
                        aria-label={`Reactivar ${turno.nombre}`}
                      >
                        <Power size={16} />
                      </button>
                    )}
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
                    Nombre
                  </th>
                  <th className="px-4 py-4 text-left text-[10px] font-semibold uppercase tracking-[0.18em] text-[#F3FAFA]/75">
                    Horario
                  </th>
                  <th className="px-4 py-4 text-left text-[10px] font-semibold uppercase tracking-[0.18em] text-[#F3FAFA]/75">
                    Sucursal
                  </th>
                  <th className="px-4 py-4 text-left text-[10px] font-semibold uppercase tracking-[0.18em] text-[#F3FAFA]/75">
                    Anticipación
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
                {turnosFiltrados.map((turno) => {
                  const sucursal = sucursales.find((s) => s.id === turno.sucursal_id);
                  const [h, m] = turno.hora_inicio.split(':').map(Number);
                  const duracion = parseFloat(turno.duracion_horas);
                  const finTotalMinutos = h * 60 + m + duracion * 60;
                  const finHora = Math.floor(finTotalMinutos / 60) % 24;
                  const finMinutos = Math.round(finTotalMinutos % 60);
                  const hora_fin = `${String(finHora).padStart(2, '0')}:${String(finMinutos).padStart(2, '0')}`;

                  return (
                    <tr
                      key={turno.id}
                      className="border-b border-white/10 transition hover:bg-white/[0.08]"
                    >
                      <td className="px-5 py-4 text-sm font-medium text-[#F3FAFA]">
                      {turno.nombre}
                      </td>
                      <td className="px-4 py-4 text-sm text-[#F3FAFA]/85">
                      {`${turno.hora_inicio} → ${hora_fin}`}
                      </td>
                      <td className="px-4 py-4 text-sm text-[#F3FAFA]/80">
                      {sucursal?.nombre || 'Global'}
                      </td>
                      <td className="px-4 py-4 text-sm">
                        {turno.minutos_anticipacion !== null && turno.minutos_anticipacion !== undefined ? (
                          <span className="inline-block rounded-full border border-[#85CED1]/45 bg-[#85CED1]/20 px-2.5 py-0.5 text-xs font-medium text-[#F3FAFA]">
                            {turno.minutos_anticipacion} min
                          </span>
                        ) : (
                          <span className="text-[#F3FAFA]/65">Sin límite</span>
                        )}
                      </td>
                      <td className="px-4 py-4 text-sm">
                        <span
                          className={`inline-block rounded-full border px-3 py-1 text-xs font-medium ${turno.activo
                            ? 'border-emerald-300/35 bg-emerald-400/20 text-emerald-100'
                            : 'border-rose-300/35 bg-rose-500/20 text-rose-100'
                            }`}
                        >
                          {turno.activo ? 'Activo' : 'Inactivo'}
                        </span>
                      </td>
                      <td className="px-4 py-4">
                        <div className="flex justify-center gap-2">
                          <button
                            onClick={() => abrirModalEditar(turno)}
                            className="apple-glass-pill inline-flex items-center gap-1 rounded-full p-2.5 text-sm text-[#F3FAFA] transition"
                          >
                            <Edit size={15} />
                          </button>
                          {turno.activo ? (
                            <button
                              onClick={() => eliminarTurno(turno.id)}
                              className="inline-flex items-center gap-1 rounded-full border border-rose-300/35 bg-rose-500/20 p-2.5 text-sm text-rose-100 transition hover:bg-rose-500/35"
                            >
                              <Trash2 size={15} />
                            </button>
                          ) : (
                            <button onClick={() => reactivarTurno(turno.id)}
                              className="inline-flex items-center gap-1 rounded-full border border-emerald-300/35 bg-emerald-500/20 p-2.5 text-sm text-emerald-100 transition hover:bg-emerald-500/35"
                            >
                              <Power size={15} />
                            </button>
                          )}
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
          <div className="apple-glass-sheet flex max-h-[calc(100dvh-1.5rem)] w-full max-w-md flex-col overflow-hidden rounded-[2rem] text-[#F3FAFA]">
            <div className="flex items-center justify-between border-b border-white/15 px-5 pb-4 pt-5 sm:px-7 sm:pb-5 sm:pt-6">
              <div>
                <h2 className="m-0 text-lg font-medium tracking-wide text-[#F3FAFA]">
                  {turnoEditando ? 'Editar turno' : 'Nuevo turno'}
                </h2>
              </div>
              <button
                onClick={() => setModalAbierto(false)}
                className="apple-glass-pill flex h-8 w-8 items-center justify-center rounded-full text-[#F3FAFA] transition"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={guardarTurno} className="flex max-h-[calc(100dvh-10rem)] flex-col">
              <div className="flex flex-col gap-4 overflow-y-auto px-5 py-5 sm:px-7">
              <div>
                <label className="mb-1.5 block text-[11px] font-medium uppercase tracking-widest text-[#F3FAFA]/75">Nombre</label>
                <input
                  type="text"
                  value={formData.nombre}
                  onChange={(e) => setFormData({ ...formData, nombre: e.target.value })}
                  placeholder="ej: Matutino, Vespertino"
                  className="apple-glass-input w-full rounded-2xl px-3.5 py-2.5 text-sm transition"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-[11px] font-medium uppercase tracking-widest text-[#F3FAFA]/75">Hora de inicio</label>
                <input
                  type="time"
                  value={formData.hora_inicio}
                  onChange={(e) => setFormData({ ...formData, hora_inicio: e.target.value })}
                  className="apple-glass-input w-full rounded-2xl px-3.5 py-2.5 text-sm transition"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-[11px] font-medium uppercase tracking-widest text-[#F3FAFA]/75">Hora de fin</label>
                <input
                  type="time"
                  value={formData.hora_fin}
                  onChange={(e) => setFormData({ ...formData, hora_fin: e.target.value })}
                  className="apple-glass-input w-full rounded-2xl px-3.5 py-2.5 text-sm transition"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-[11px] font-medium uppercase tracking-widest text-[#F3FAFA]/75">Sucursal</label>
                <select
                  value={formData.sucursal_id}
                  onChange={(e) =>
                    setFormData({ ...formData, sucursal_id: e.target.value })
                  }
                  className="apple-glass-input w-full rounded-2xl px-3.5 py-2.5 text-sm transition"
                >
                  <option value="">Global (todas las sucursales)</option>
                  {sucursales.map((sucursal) => (
                    <option key={sucursal.id} value={sucursal.id}>
                      {sucursal.nombre}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-[11px] font-medium uppercase tracking-widest text-[#F3FAFA]/75">
                  Minutos permitidos para registrar entrada antes de la hora
                </label>
                <input
                  type="number"
                  min="0"
                  max="240"
                  step="1"
                  value={formData.minutos_anticipacion}
                  onChange={(e) => setFormData({ ...formData, minutos_anticipacion: e.target.value })}
                  placeholder="Sin límite"
                  className="apple-glass-input w-full rounded-2xl px-3.5 py-2.5 text-sm transition"
                />
                <p className="mt-2 text-xs text-[#F3FAFA]/70">
                  Si lo dejas vacío no hay límite. Ejemplo: con 5 minutos, un turno de 7:00 permite registrar desde las 6:55.
                </p>
              </div>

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
