import { useEffect, useState } from 'react';
import { Check, X, Smartphone, Pencil, Trash2 } from 'lucide-react';
import api from '../../services/api';
import { useAlert } from '../../context/AlertContext';

export function AdminDispositivos() {
  const { mostrarAlerta, confirmar } = useAlert();
  const [dispositivos, setDispositivos] = useState([]);
  const [sucursales, setSucursales] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [procesandoId, setProcesandoId] = useState(null);
  const [sucursalesSeleccionadas, setSucursalesSeleccionadas] = useState({});
  const [tiposSeleccionados, setTiposSeleccionados] = useState({});
  const [dispositivoEditando, setDispositivoEditando] = useState(null);
  const [formularioEdicion, setFormularioEdicion] = useState({
    nombre_dispositivo: '',
    ubicacion: '',
    sucursal_id: '',
    tipo: 'kiosco',
  });
  const [errorEdicion, setErrorEdicion] = useState('');
  const [guardandoEdicion, setGuardandoEdicion] = useState(false);

  const cargarDispositivos = async () => {
    try {
      setCargando(true);
      const [dispositivosRes, sucursalesRes] = await Promise.all([
        api.get('/dispositivos'),
        api.get('/sucursales'),
      ]);
      setDispositivos(dispositivosRes.data);
      setSucursales(sucursalesRes.data);
    } catch (error) {
      console.error('Error al cargar dispositivos:', error);
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargarDispositivos();
  }, []);

  const handleSucursalChange = (dispositivoId, sucursalId) => {
    setSucursalesSeleccionadas((prev) => ({ ...prev, [dispositivoId]: sucursalId }));
  };

  const handleTipoChange = (dispositivoId, tipo) => {
    setTiposSeleccionados((prev) => ({ ...prev, [dispositivoId]: tipo }));
  };

  const aprobar = async (id) => {
    const sucursal_id = sucursalesSeleccionadas[id];
    if (!sucursal_id) {
      mostrarAlerta('Por favor, selecciona una sucursal para el dispositivo.', 'warning');
      return;
    }

    try {
      setProcesandoId(id);
      await api.put(`/dispositivos/${id}/aprobar`, {
        sucursal_id,
        tipo: tiposSeleccionados[id] || 'kiosco',
      });
      mostrarAlerta('Dispositivo aprobado correctamente.', 'success');
      await cargarDispositivos();
    } catch (error) {
      console.error('Error al aprobar dispositivo:', error);
      mostrarAlerta('Error al aprobar el dispositivo.', 'error');
    } finally {
      setProcesandoId(null);
    }
  };

  const rechazar = async (id) => {
    try {
      setProcesandoId(id);
      await api.put(`/dispositivos/${id}/rechazar`);
      mostrarAlerta('Dispositivo rechazado.', 'info');
      await cargarDispositivos();
    } catch (error) {
      console.error('Error al rechazar dispositivo:', error);
      mostrarAlerta('Error al rechazar el dispositivo.', 'error');
    } finally {
      setProcesandoId(null);
    }
  };

  const iniciarEdicion = (dispositivo) => {
    setErrorEdicion('');
    setDispositivoEditando(dispositivo);
    setFormularioEdicion({
      nombre_dispositivo: dispositivo.nombre_dispositivo || '',
      ubicacion: dispositivo.ubicacion || '',
      sucursal_id: dispositivo.sucursal_id || '',
      tipo: dispositivo.tipo || 'kiosco',
    });
  };

  const cerrarModalEdicion = () => {
    if (guardandoEdicion) return;
    setDispositivoEditando(null);
    setErrorEdicion('');
  };

  const actualizarCampo = (campo, valor) => {
    setFormularioEdicion((prev) => ({ ...prev, [campo]: valor }));
  };

  const guardarEdicion = async (e) => {
    e.preventDefault();
    if (!dispositivoEditando) return;

    const nombreLimpio = formularioEdicion.nombre_dispositivo.trim();
    if (!nombreLimpio) {
      setErrorEdicion('El nombre del dispositivo es obligatorio.');
      return;
    }

    try {
      setGuardandoEdicion(true);
      setErrorEdicion('');
      await api.put(`/dispositivos/${dispositivoEditando.id}`, {
        ...formularioEdicion,
        nombre_dispositivo: nombreLimpio,
        ubicacion: formularioEdicion.ubicacion.trim(),
        sucursal_id: formularioEdicion.sucursal_id || null,
      });
      setDispositivoEditando(null);
      await cargarDispositivos();
    } catch (error) {
      console.error('Error al actualizar dispositivo:', error);
      setErrorEdicion(
        error.response?.data?.message || 'Error al actualizar el dispositivo.'
      );
    } finally {
      setGuardandoEdicion(false);
    }
  };

  const eliminar = async (id) => {
    const confirmado = await confirmar({
      titulo: 'Eliminar dispositivo',
      mensaje: '¿Seguro que deseas eliminar este dispositivo? Esta acción no se puede deshacer.',
      textoConfirmar: 'Sí, eliminar',
      variante: 'danger',
    });
    if (!confirmado) return;

    try {
      setProcesandoId(id);
      await api.delete(`/dispositivos/${id}`);
      mostrarAlerta('Dispositivo eliminado correctamente.', 'success');
      await cargarDispositivos();
    } catch (error) {
      console.error('Error al eliminar dispositivo:', error);
      mostrarAlerta('Error al eliminar el dispositivo.', 'error');
    } finally {
      setProcesandoId(null);
    }
  };

  const getEstadoBadge = (estado) => {
    const badgeMap = {
      pendiente: 'bg-amber-500/24 text-amber-100 border-amber-200/35',
      aprobado: 'bg-emerald-500/22 text-emerald-100 border-emerald-200/35',
      rechazado: 'bg-rose-500/24 text-rose-100 border-rose-200/35',
    };
    return badgeMap[estado] || badgeMap.pendiente;
  };

  const getEstadoTexto = (estado) => {
    const textMap = {
      pendiente: 'Pendiente',
      aprobado: 'Aprobado',
      rechazado: 'Rechazado',
    };
    return textMap[estado] || estado;
  };

  if (cargando) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center px-4 text-[#F3FAFA]">
        <div className="apple-glass-panel rounded-3xl px-8 py-8 text-center">
          <div className="mx-auto mb-4 h-11 w-11 animate-spin rounded-full border-2 border-[#F3FAFA]/25 border-t-[#85CED1]" />
          <p className="text-sm tracking-wide text-[#F3FAFA]/85">Cargando dispositivos...</p>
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
              Dispositivos
            </h1>
          </div>
        </div>

        {dispositivos.length === 0 ? (
          <div className="apple-glass-panel rounded-3xl px-6 py-16 text-center">
            <Smartphone className="mx-auto mb-4 text-[#F3FAFA]/55" size={34} />
            <p className="font-medium text-[#F3FAFA]">No hay dispositivos registrados</p>
            <p className="mt-1 text-sm text-[#F3FAFA]/75">
              Los dispositivos que inicien sesión aparecerán aquí.
            </p>
          </div>
        ) : (
          <div className="apple-glass-panel overflow-hidden rounded-3xl">
            <div className="overflow-x-auto">
              <table className="w-full min-w-225 border-collapse">
                <thead>
                  <tr className="border-b border-[#F3FAFA]/18 bg-[#0E3A42]/18">
                    <th className="px-5 py-4 text-left text-[10px] font-semibold uppercase tracking-[0.18em] text-[#F3FAFA]/80">
                      Dispositivo
                    </th>
                    <th className="hidden px-5 py-4 text-left text-[10px] font-semibold uppercase tracking-[0.18em] text-[#F3FAFA]/80 md:table-cell">
                      Sucursal
                    </th>
                    <th className="hidden px-5 py-4 text-left text-[10px] font-semibold uppercase tracking-[0.18em] text-[#F3FAFA]/80 lg:table-cell">
                      Ubicación
                    </th>
                    <th className="px-5 py-4 text-left text-[10px] font-semibold uppercase tracking-[0.18em] text-[#F3FAFA]/80">
                      Estado
                    </th>
                    <th className="px-5 py-4 text-left text-[10px] font-semibold uppercase tracking-[0.18em] text-[#F3FAFA]/80">
                      Tipo
                    </th>
                    <th className="px-5 py-4 text-left text-[10px] font-semibold uppercase tracking-[0.18em] text-[#F3FAFA]/80">
                      Registrado
                    </th>
                    <th className="px-5 py-4 text-center text-[10px] font-semibold uppercase tracking-[0.18em] text-[#F3FAFA]/80">
                      Acciones
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {dispositivos.map((dispositivo) => {
                    const sucursalAsignada = sucursales.find((s) => s.id === dispositivo.sucursal_id);
                    return (
                      <tr
                        key={dispositivo.id}
                        className="border-b border-[#F3FAFA]/12 transition-colors hover:bg-[#F3FAFA]/8"
                      >
                        <td className="px-5 py-4">
                          <div className="font-medium text-[#F3FAFA]">
                            {dispositivo.nombre_dispositivo || 'Sin nombre'}
                          </div>
                          <div className="mt-1 font-mono text-xs text-[#F3FAFA]/65">
                            {dispositivo.fingerprint.substring(0, 12)}...
                          </div>
                        </td>
                        <td className="hidden px-5 py-4 text-sm text-[#F3FAFA]/85 md:table-cell">
                          {sucursalAsignada?.nombre || (
                            <span className="text-[#F3FAFA]/55">Sin asignar</span>
                          )}
                        </td>
                        <td className="hidden px-5 py-4 text-sm text-[#F3FAFA]/80 lg:table-cell">
                          {dispositivo.ubicacion || 'N/A'}
                        </td>
                        <td className="px-5 py-4">
                          <span
                            className={`inline-block rounded-full border px-3 py-1 text-xs font-medium ${getEstadoBadge(
                              dispositivo.estado
                            )}`}
                          >
                            {getEstadoTexto(dispositivo.estado)}
                          </span>
                        </td>
                        <td className="px-5 py-4">
                          {dispositivo.estado === 'aprobado' ? (
                            <span
                              className={`inline-block rounded-full border px-3 py-1 text-xs font-medium ${
                                dispositivo.tipo === 'administracion'
                                  ? 'border-[#85CED1]/45 bg-[#17717F]/38 text-[#F3FAFA]'
                                  : 'border-[#F3FAFA]/25 bg-[#0E3A42]/28 text-[#F3FAFA]/90'
                              }`}
                            >
                              {dispositivo.tipo === 'administracion' ? 'Admin' : 'Kiosco'}
                            </span>
                          ) : (
                            <span className="text-sm text-[#F3FAFA]/50">—</span>
                          )}
                        </td>
                        <td className="px-5 py-4 text-sm text-[#F3FAFA]/80">
                          {new Date(dispositivo.created_at).toLocaleDateString('es-ES')}
                        </td>
                        <td className="px-5 py-4">
                          {dispositivo.estado === 'pendiente' ? (
                            <div className="flex flex-wrap items-center justify-center gap-2">
                              <select
                                value={sucursalesSeleccionadas[dispositivo.id] || ''}
                                onChange={(e) => handleSucursalChange(dispositivo.id, e.target.value)}
                                className="apple-glass-input rounded-xl px-3 py-2 text-xs"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <option value="" disabled>
                                  Asignar sucursal
                                </option>
                                {sucursales
                                  .filter((s) => s.activo)
                                  .map((sucursal) => (
                                    <option key={sucursal.id} value={sucursal.id}>
                                      {sucursal.nombre}
                                    </option>
                                  ))}
                              </select>
                              <select
                                value={tiposSeleccionados[dispositivo.id] || 'kiosco'}
                                onChange={(e) => handleTipoChange(dispositivo.id, e.target.value)}
                                className="apple-glass-input rounded-xl px-3 py-2 text-xs"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <option value="kiosco">🖥️ Kiosco</option>
                                <option value="administracion">⚙️ Administración</option>
                              </select>
                              <button
                                onClick={() => aprobar(dispositivo.id)}
                                disabled={procesandoId === dispositivo.id}
                                className="inline-flex items-center gap-1 rounded-full border border-emerald-200/35 bg-emerald-500/24 px-3 py-1.5 text-xs font-medium text-emerald-50 transition hover:bg-emerald-500/35 disabled:cursor-not-allowed disabled:opacity-50"
                              >
                                <Check size={14} />
                                Aprobar
                              </button>
                              <button
                                onClick={() => rechazar(dispositivo.id)}
                                disabled={procesandoId === dispositivo.id}
                                className="inline-flex items-center gap-1 rounded-full border border-rose-200/35 bg-rose-500/24 px-3 py-1.5 text-xs font-medium text-rose-50 transition hover:bg-rose-500/35 disabled:cursor-not-allowed disabled:opacity-50"
                              >
                                <X size={14} />
                                Rechazar
                              </button>
                              <button
                                onClick={() => iniciarEdicion(dispositivo)}
                                disabled={procesandoId === dispositivo.id}
                                title="Editar dispositivo"
                                className="apple-glass-pill inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-medium text-[#F3FAFA] disabled:opacity-50"
                              >
                                <Pencil size={14} /> Editar
                              </button>
                              <button
                                onClick={() => eliminar(dispositivo.id)}
                                disabled={procesandoId === dispositivo.id}
                                title="Eliminar dispositivo"
                                className="inline-flex items-center gap-1 rounded-full border border-rose-200/35 bg-rose-500/24 px-3 py-1.5 text-xs font-medium text-rose-50 transition hover:bg-rose-500/35 disabled:opacity-50"
                              >
                                <Trash2 size={14} /> Eliminar
                              </button>
                            </div>
                          ) : (
                            <div className="flex items-center justify-center gap-2">
                              <button
                                onClick={() => iniciarEdicion(dispositivo)}
                                disabled={procesandoId === dispositivo.id}
                                title="Editar dispositivo"
                                className="apple-glass-pill inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium text-[#F3FAFA] disabled:opacity-50"
                              >
                                <Pencil size={14} /> Editar
                              </button>
                              <button
                                onClick={() => eliminar(dispositivo.id)}
                                disabled={procesandoId === dispositivo.id}
                                title="Eliminar dispositivo"
                                className="inline-flex items-center gap-1.5 rounded-full border border-rose-200/35 bg-rose-500/24 px-3.5 py-1.5 text-xs font-medium text-rose-50 transition hover:bg-rose-500/35 disabled:opacity-50"
                              >
                                <Trash2 size={14} /> Eliminar
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Modal de Edición de Dispositivo */}
        {dispositivoEditando && (
          <div
            onClick={cerrarModalEdicion}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#0E3A42]/45 p-3 backdrop-blur-md sm:p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="apple-glass-sheet flex max-h-[calc(100dvh-1.5rem)] w-full max-w-md flex-col overflow-hidden rounded-[2rem]"
            >
              <div className="flex items-center justify-between border-b border-[#F3FAFA]/16 px-5 pb-4 pt-5 sm:px-7 sm:pb-5 sm:pt-6">
                <div className="min-w-0">
                  <h2 className="m-0 text-lg font-semibold tracking-tight text-[#F3FAFA]">
                    Editar dispositivo
                  </h2>
                  <p className="mt-1 truncate font-mono text-xs text-[#F3FAFA]/70">
                    ID: {dispositivoEditando.fingerprint?.substring(0, 16)}...
                  </p>
                </div>
                <button
                  type="button"
                  onClick={cerrarModalEdicion}
                  className="apple-glass-pill flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#F3FAFA]"
                >
                  <X size={16} />
                </button>
              </div>

              <form onSubmit={guardarEdicion} className="flex max-h-[calc(100dvh-10rem)] flex-col">
                <div className="custom-scrollbar flex flex-col gap-4 overflow-y-auto px-5 py-5 sm:px-7">
                  {errorEdicion && (
                    <div className="rounded-2xl border border-rose-200/40 bg-rose-500/24 px-3.5 py-2.5 text-xs text-rose-50">
                      {errorEdicion}
                    </div>
                  )}

                  <div>
                    <label className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.18em] text-[#F3FAFA]/80">
                      Nombre del dispositivo
                    </label>
                    <input
                      type="text"
                      value={formularioEdicion.nombre_dispositivo}
                      onChange={(e) => actualizarCampo('nombre_dispositivo', e.target.value)}
                      placeholder="Ej. Kiosco Entrada Principal"
                      required
                      className="apple-glass-input w-full rounded-2xl px-3.5 py-2.5 text-sm"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.18em] text-[#F3FAFA]/80">
                      Ubicación
                    </label>
                    <input
                      type="text"
                      value={formularioEdicion.ubicacion}
                      onChange={(e) => actualizarCampo('ubicacion', e.target.value)}
                      placeholder="Ej. Recepción Planta Baja"
                      className="apple-glass-input w-full rounded-2xl px-3.5 py-2.5 text-sm"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.18em] text-[#F3FAFA]/80">
                      Sucursal
                    </label>
                    <select
                      value={formularioEdicion.sucursal_id}
                      onChange={(e) => actualizarCampo('sucursal_id', e.target.value)}
                      className="apple-glass-input w-full rounded-2xl px-3.5 py-2.5 text-sm"
                    >
                      <option value="">Sin sucursal asignada</option>
                      {sucursales
                        .filter((s) => s.activo)
                        .map((sucursal) => (
                          <option key={sucursal.id} value={sucursal.id}>
                            {sucursal.nombre}
                          </option>
                        ))}
                    </select>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.18em] text-[#F3FAFA]/80">
                      Tipo de acceso
                    </label>
                    <select
                      value={formularioEdicion.tipo}
                      onChange={(e) => actualizarCampo('tipo', e.target.value)}
                      className="apple-glass-input w-full rounded-2xl px-3.5 py-2.5 text-sm"
                    >
                      <option value="kiosco">Kiosco (Reloj Checador)</option>
                      <option value="administracion">Administración</option>
                    </select>
                  </div>
                </div>

                <div className="flex gap-3 border-t border-[#F3FAFA]/16 px-5 pb-5 pt-4 sm:px-7 sm:pb-6">
                  <button
                    type="button"
                    onClick={cerrarModalEdicion}
                    disabled={guardandoEdicion}
                    className="apple-glass-pill flex-1 rounded-full py-2.5 text-sm font-medium text-[#F3FAFA] disabled:opacity-50"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={guardandoEdicion}
                    className="apple-glass-primary flex-1 rounded-full py-2.5 text-sm font-semibold text-[#F3FAFA] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {guardandoEdicion ? 'Guardando...' : 'Guardar cambios'}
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
