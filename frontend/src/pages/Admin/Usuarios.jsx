import { useContext, useEffect, useState } from 'react';
import { Plus, Edit, Trash2, X, Users } from 'lucide-react';
import api from '../../services/api';
import { AuthContext } from '../../context/AuthContext';
import { useAlert } from '../../context/AlertContext';

export function AdminUsuarios() {
  const { admin } = useContext(AuthContext);
  const { mostrarAlerta, confirmar } = useAlert();
  const [usuarios, setUsuarios] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [modalAbierto, setModalAbierto] = useState(false);
  const [usuarioEditando, setUsuarioEditando] = useState(null);
  const [formData, setFormData] = useState({
    nombre_completo: '',
    username: '',
    password: '',
    confirmarPassword: '',
    activo: true,
  });
  const [errorFormulario, setErrorFormulario] = useState('');
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    cargarUsuarios();
  }, []);

  const cargarUsuarios = async () => {
    try {
      setCargando(true);
      const res = await api.get('/usuarios');
      setUsuarios(res.data);
    } catch (error) {
      console.error('Error al cargar usuarios:', error);
    } finally {
      setCargando(false);
    }
  };

  const abrirModalCrear = () => {
    setUsuarioEditando(null);
    setErrorFormulario('');
    setFormData({
      nombre_completo: '',
      username: '',
      password: '',
      confirmarPassword: '',
      activo: true,
    });
    setModalAbierto(true);
  };

  const abrirModalEditar = (usuario) => {
    setUsuarioEditando(usuario);
    setErrorFormulario('');
    setFormData({
      nombre_completo: usuario.nombre_completo || '',
      username: usuario.username || '',
      password: '',
      confirmarPassword: '',
      activo: usuario.activo ?? true,
    });
    setModalAbierto(true);
  };

  const guardarUsuario = async (e) => {
    e.preventDefault();
    setErrorFormulario('');

    const cleanUsername = formData.username.trim();
    if (!cleanUsername) {
      setErrorFormulario('El nombre de usuario es obligatorio.');
      return;
    }

    if (/\s/.test(cleanUsername)) {
      setErrorFormulario('El nombre de usuario no puede contener espacios.');
      return;
    }

    if (!usuarioEditando && !formData.password) {
      setErrorFormulario('La contraseña es obligatoria para crear un usuario.');
      return;
    }

    if (formData.password || formData.confirmarPassword) {
      if (formData.password !== formData.confirmarPassword) {
        setErrorFormulario('Las contraseñas no coinciden.');
        return;
      }
    }

    try {
      setGuardando(true);

      if (usuarioEditando) {
        const payload = {
          nombre_completo: formData.nombre_completo.trim(),
          username: cleanUsername,
          activo: formData.activo,
        };
        if (formData.password) {
          payload.password = formData.password;
        }
        await api.put(`/usuarios/${usuarioEditando.id}`, payload);
      } else {
        await api.post('/usuarios', {
          nombre_completo: formData.nombre_completo.trim(),
          username: cleanUsername,
          password: formData.password,
        });
      }

      await cargarUsuarios();
      setModalAbierto(false);
    } catch (error) {
      console.error('Error al guardar usuario:', error);
      const mensaje = error.response?.data?.message || 'Error al guardar el usuario';
      setErrorFormulario(mensaje);
    } finally {
      setGuardando(false);
    }
  };

  const eliminarUsuario = async (usuario) => {
    if (String(usuario.id) === String(admin?.id)) {
      mostrarAlerta('No puedes eliminar tu propio usuario.', 'warning');
      return;
    }

    const confirmado = await confirmar({
      titulo: 'Eliminar usuario',
      mensaje: `¿Estás seguro de que deseas eliminar al usuario "${usuario.username}"?`,
      textoConfirmar: 'Sí, eliminar',
      variante: 'danger',
    });
    if (!confirmado) {
      return;
    }

    try {
      await api.delete(`/usuarios/${usuario.id}`);
      mostrarAlerta('Usuario eliminado correctamente.', 'success');
      await cargarUsuarios();
    } catch (error) {
      console.error('Error al eliminar usuario:', error);
      mostrarAlerta(error.response?.data?.message || 'Error al eliminar el usuario', 'error');
    }
  };

  const formatearFecha = (fecha) => {
    if (!fecha) return 'Sin registro';
    try {
      return new Date(fecha).toLocaleString('es-MX', {
        dateStyle: 'medium',
        timeStyle: 'short',
      });
    } catch {
      return 'Sin registro';
    }
  };

  if (cargando) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center px-4 text-[#F3FAFA]">
        <div className="apple-glass-panel rounded-3xl px-8 py-8 text-center">
          <div className="mx-auto mb-4 h-11 w-11 animate-spin rounded-full border-2 border-[#F3FAFA]/25 border-t-[#85CED1]" />
          <p className="text-sm tracking-wide text-[#F3FAFA]/85">Cargando usuarios...</p>
        </div>
      </div>
    );
  }

  const esPropioUsuarioEditando =
    usuarioEditando && String(usuarioEditando.id) === String(admin?.id);

  return (
    <div className="relative min-h-full text-[#F3FAFA]">
      <div className="relative mx-auto flex max-w-7xl flex-col gap-6 px-4 py-4 sm:px-6 sm:py-6 lg:px-8 lg:py-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight text-[#F3FAFA] drop-shadow-[0_2px_10px_rgba(14,58,66,0.28)] sm:text-4xl">
              Usuarios
            </h1>
          </div>

          <button
            onClick={abrirModalCrear}
            className="apple-glass-primary inline-flex w-full items-center justify-center gap-2 rounded-full px-5 py-3 text-sm font-semibold text-[#F3FAFA] sm:w-auto"
          >
            <Plus size={18} />
            Nuevo usuario
          </button>
        </div>

        {usuarios.length === 0 ? (
          <div className="apple-glass-panel rounded-3xl px-6 py-16 text-center">
            <Users className="mx-auto mb-4 text-[#F3FAFA]/55" size={34} />
            <p className="font-medium text-[#F3FAFA]">No hay usuarios registrados</p>
            <p className="mt-1 text-sm text-[#F3FAFA]/75">
              Agrega el primer administrador para comenzar.
            </p>
          </div>
        ) : (
          <div className="apple-glass-panel overflow-hidden rounded-3xl">
            <div className="overflow-x-auto">
              <table className="w-full min-w-200 border-collapse">
                <thead>
                  <tr className="border-b border-[#F3FAFA]/18 bg-[#0E3A42]/18">
                    <th className="px-5 py-4 text-left text-[10px] font-semibold uppercase tracking-[0.18em] text-[#F3FAFA]/80">
                      Nombre completo
                    </th>
                    <th className="px-5 py-4 text-left text-[10px] font-semibold uppercase tracking-[0.18em] text-[#F3FAFA]/80">
                      Usuario
                    </th>
                    <th className="px-5 py-4 text-left text-[10px] font-semibold uppercase tracking-[0.18em] text-[#F3FAFA]/80">
                      Estado
                    </th>
                    <th className="px-5 py-4 text-left text-[10px] font-semibold uppercase tracking-[0.18em] text-[#F3FAFA]/80">
                      Último acceso
                    </th>
                    <th className="px-5 py-4 text-center text-[10px] font-semibold uppercase tracking-[0.18em] text-[#F3FAFA]/80">
                      Acciones
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {usuarios.map((usuario) => {
                    const esPropio = String(usuario.id) === String(admin?.id);
                    return (
                      <tr
                        key={usuario.id}
                        className="border-b border-[#F3FAFA]/12 transition-colors hover:bg-[#F3FAFA]/8"
                      >
                        <td className="px-5 py-4 font-medium text-[#F3FAFA]">
                          <div className="flex items-center gap-2">
                            <span>{usuario.nombre_completo || 'Sin nombre'}</span>
                            {esPropio && (
                              <span className="rounded-full border border-[#85CED1]/45 bg-[#17717F]/38 px-2 py-0.5 text-[10px] font-semibold text-[#F3FAFA]">
                                Tú
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-5 py-4 font-mono text-sm text-[#F3FAFA]/90">
                          {usuario.username}
                        </td>
                        <td className="px-5 py-4">
                          <span
                            className={`inline-block rounded-full border px-3 py-1 text-xs font-medium ${
                              usuario.activo
                                ? 'border-emerald-200/35 bg-emerald-500/22 text-emerald-100'
                                : 'border-rose-200/35 bg-rose-500/24 text-rose-100'
                            }`}
                          >
                            {usuario.activo ? 'Activo' : 'Inactivo'}
                          </span>
                        </td>
                        <td className="px-5 py-4 text-sm text-[#F3FAFA]/80">
                          {formatearFecha(usuario.ultimo_acceso)}
                        </td>
                        <td className="px-5 py-4">
                          <div className="flex justify-center gap-2">
                            <button
                              type="button"
                              onClick={() => abrirModalEditar(usuario)}
                              title="Editar usuario"
                              className="apple-glass-pill inline-flex h-9 w-9 items-center justify-center rounded-full text-[#F3FAFA]"
                            >
                              <Edit size={15} />
                            </button>
                            {!esPropio && (
                              <button
                                type="button"
                                onClick={() => eliminarUsuario(usuario)}
                                title="Eliminar usuario"
                                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-rose-200/35 bg-rose-500/24 text-rose-50 transition hover:bg-rose-500/35"
                              >
                                <Trash2 size={15} />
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
                    {usuarioEditando ? 'Editar usuario' : 'Nuevo usuario'}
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

              <form onSubmit={guardarUsuario} className="flex max-h-[calc(100dvh-10rem)] flex-col">
                <div className="custom-scrollbar flex flex-col gap-4 overflow-y-auto px-5 py-5 sm:px-7">
                  {errorFormulario && (
                    <div className="rounded-2xl border border-rose-200/40 bg-rose-500/24 px-3.5 py-2.5 text-xs text-rose-50">
                      {errorFormulario}
                    </div>
                  )}

                  <div>
                    <label className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.18em] text-[#F3FAFA]/80">
                      Nombre completo
                    </label>
                    <input
                      type="text"
                      value={formData.nombre_completo}
                      onChange={(e) =>
                        setFormData({ ...formData, nombre_completo: e.target.value })
                      }
                      placeholder="Ej. Juan Pérez"
                      className="apple-glass-input w-full rounded-2xl px-3.5 py-2.5 text-sm"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.18em] text-[#F3FAFA]/80">
                      Usuario
                    </label>
                    <input
                      type="text"
                      value={formData.username}
                      onChange={(e) =>
                        setFormData({ ...formData, username: e.target.value.replace(/\s/g, '') })
                      }
                      placeholder="Ej. jperez"
                      required
                      className="apple-glass-input w-full rounded-2xl px-3.5 py-2.5 text-sm"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.18em] text-[#F3FAFA]/80">
                      {usuarioEditando ? 'Nueva contraseña (opcional)' : 'Contraseña'}
                    </label>
                    <input
                      type="password"
                      value={formData.password}
                      onChange={(e) =>
                        setFormData({ ...formData, password: e.target.value })
                      }
                      required={!usuarioEditando}
                      placeholder={usuarioEditando ? 'Dejar en blanco para no cambiar' : '••••••••'}
                      className="apple-glass-input w-full rounded-2xl px-3.5 py-2.5 text-sm"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.18em] text-[#F3FAFA]/80">
                      Confirmar contraseña
                    </label>
                    <input
                      type="password"
                      value={formData.confirmarPassword}
                      onChange={(e) =>
                        setFormData({ ...formData, confirmarPassword: e.target.value })
                      }
                      required={!usuarioEditando || Boolean(formData.password)}
                      placeholder="••••••••"
                      className="apple-glass-input w-full rounded-2xl px-3.5 py-2.5 text-sm"
                    />
                  </div>

                  {usuarioEditando && (
                    <div>
                      <label className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.18em] text-[#F3FAFA]/80">
                        Estado
                      </label>
                      <select
                        value={String(formData.activo)}
                        disabled={esPropioUsuarioEditando}
                        onChange={(e) =>
                          setFormData({ ...formData, activo: e.target.value === 'true' })
                        }
                        className="apple-glass-input w-full rounded-2xl px-3.5 py-2.5 text-sm disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <option value="true">Activo</option>
                        <option value="false">Inactivo</option>
                      </select>
                      {esPropioUsuarioEditando && (
                        <p className="mt-1 text-[11px] text-[#F3FAFA]/65">
                          No puedes desactivar tu propio usuario.
                        </p>
                      )}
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

