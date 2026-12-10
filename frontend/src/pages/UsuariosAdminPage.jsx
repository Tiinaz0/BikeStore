import { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, Search, UserCheck, UserX, Users } from 'lucide-react';
import Navbar from '../components/navbar';
import { useAuth } from '../hooks/useAuth';
import { getUsuarios, setEstadoUsuario } from '../services/usuarios.service';

const filtrosIniciales = { q: '', rol: '', estado: 'todos' };

export default function UsuariosAdminPage() {
  const { user } = useAuth();

  const [usuarios, setUsuarios] = useState([]);
  const [filtros, setFiltros] = useState(filtrosIniciales);
  const [error, setError] = useState('');
  const [mensaje, setMensaje] = useState('');
  const [loading, setLoading] = useState(true);
  const [recarga, setRecarga] = useState(0);

  const hayFiltros = filtros.q || filtros.rol || filtros.estado !== 'todos';

  // La espera de 300 ms evita una petición por cada letra que se escribe en el buscador
  useEffect(() => {
    let cancelado = false;

    const timer = setTimeout(async () => {
      setLoading(true);

      try {
        const result = await getUsuarios(filtros);
        if (!cancelado) {
          setUsuarios(result.data);
          setError('');
        }
      } catch (err) {
        if (!cancelado) setError(err.message);
      } finally {
        if (!cancelado) setLoading(false);
      }
    }, 300);

    return () => {
      cancelado = true;
      clearTimeout(timer);
    };
  }, [filtros, recarga]);

  function changeFiltro(event) {
    setFiltros({ ...filtros, [event.target.name]: event.target.value });
  }

  async function cambiarEstado(usuario) {
    const pregunta = usuario.activo
      ? `¿Deseas desactivar la cuenta de "${usuario.nombre}"? No podrá iniciar sesión hasta que la actives de nuevo.`
      : `¿Deseas activar la cuenta de "${usuario.nombre}"?`;

    if (!confirm(pregunta)) return;

    try {
      setError('');
      setMensaje('');
      const result = await setEstadoUsuario(usuario.id_usuario, !usuario.activo);
      setMensaje(`${result.message}: ${usuario.nombre}`);
      setRecarga((valor) => valor + 1);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <>
      <Navbar />

      <main className="container">
        <header className="page-header">
          <h1>Administración de usuarios</h1>
          <p>Consulta las cuentas registradas, búscalas y actívalas o desactívalas.</p>
        </header>

        {error && (
          <p className="error">
            <AlertCircle size={16} />
            {error}
          </p>
        )}

        {mensaje && (
          <p className="notice">
            <CheckCircle2 size={16} />
            {mensaje}
          </p>
        )}

        <section className="card toolbar">
          <div className="field">
            <Search size={16} />
            <input
              type="search"
              name="q"
              placeholder="Buscar por nombre o correo"
              value={filtros.q}
              onChange={changeFiltro}
            />
          </div>

          <select name="rol" value={filtros.rol} onChange={changeFiltro} aria-label="Filtrar por rol">
            <option value="">Todos los roles</option>
            <option value="admin">Administradores</option>
            <option value="cliente">Clientes</option>
          </select>

          <select name="estado" value={filtros.estado} onChange={changeFiltro} aria-label="Filtrar por estado">
            <option value="todos">Todos los estados</option>
            <option value="activos">Solo activas</option>
            <option value="inactivos">Solo inactivas</option>
          </select>
        </section>

        {loading ? (
          <p className="loading">Cargando usuarios...</p>
        ) : !usuarios.length ? (
          <div className="card empty-state">
            <Users size={28} />
            <p>
              {hayFiltros
                ? 'Ningún usuario coincide con los filtros.'
                : 'Aún no hay usuarios registrados.'}
            </p>
          </div>
        ) : (
          <div className="card table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Nombre</th>
                  <th>Correo</th>
                  <th>Rol</th>
                  <th>Estado</th>
                  <th>Registro</th>
                  <th>Acciones</th>
                </tr>
              </thead>

              <tbody>
                {usuarios.map((usuario) => {
                  const esPropia = usuario.id_usuario === user?.id_usuario;

                  return (
                    <tr key={usuario.id_usuario} className={usuario.activo ? '' : 'row-inactive'}>
                      <td><strong>{usuario.nombre}</strong></td>
                      <td>{usuario.email}</td>
                      <td>
                        <span className={`badge ${usuario.rol === 'admin' ? 'badge-admin' : 'badge-off'}`}>
                          {usuario.rol === 'admin' ? 'Administrador' : 'Cliente'}
                        </span>
                      </td>
                      <td>
                        <span className={`badge ${usuario.activo ? 'badge-ok' : 'badge-off'}`}>
                          {usuario.activo ? 'Activa' : 'Inactiva'}
                        </span>
                      </td>
                      <td>{new Date(usuario.created_at).toLocaleDateString('es-CO')}</td>
                      <td>
                        {esPropia ? (
                          <span className="celda-propia">Tu cuenta</span>
                        ) : (
                          <button className="secondary" onClick={() => cambiarEstado(usuario)}>
                            {usuario.activo ? <UserX size={16} /> : <UserCheck size={16} />}
                            {usuario.activo ? 'Desactivar' : 'Activar'}
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {!loading && usuarios.length > 0 && (
          <p className="field-hint">{usuarios.length} {usuarios.length === 1 ? 'usuario' : 'usuarios'}</p>
        )}
      </main>
    </>
  );
}