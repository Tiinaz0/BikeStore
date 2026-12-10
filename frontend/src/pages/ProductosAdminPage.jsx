import { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, Search } from 'lucide-react';
import Navbar from '../components/navbar';
import ProductoForm from '../components/ProductoForm';
import ProductoTable from '../components/ProductoTable';
import { getCategorias } from '../services/categorias.service';
import {
  createProducto,
  getProductosAdmin,
  setEstadoProducto,
  updateProducto
} from '../services/productos.service';

const filtrosIniciales = { q: '', categoria: '', estado: 'todos' };

export default function ProductosAdminPage() {
  const [productos, setProductos] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [filtros, setFiltros] = useState(filtrosIniciales);
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState('');
  const [mensaje, setMensaje] = useState('');
  const [loading, setLoading] = useState(true);
  const [recarga, setRecarga] = useState(0);

  const hayFiltros = filtros.q || filtros.categoria || filtros.estado !== 'todos';

  // Las categorías se cargan una sola vez
  useEffect(() => {
    getCategorias()
      .then((result) => setCategorias(result.data))
      .catch((err) => setError(err.message));
  }, []);

  // El listado se vuelve a pedir cuando cambian los filtros o cuando se guarda algo.
  // La espera de 300 ms evita una petición por cada letra que se escribe en el buscador.
  useEffect(() => {
    let cancelado = false;

    const timer = setTimeout(async () => {
      setLoading(true);

      try {
        const result = await getProductosAdmin(filtros);
        if (!cancelado) {
          setProductos(result.data);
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

  // Si falla, lanza el error y el formulario lo muestra (así no se pierde lo escrito)
  async function guardar(data) {
    setMensaje('');

    if (editing) {
      await updateProducto(editing.id_producto, data);
      setEditing(null);
      setMensaje('Producto actualizado correctamente');
    } else {
      await createProducto(data);
      setMensaje('Producto registrado correctamente');
    }

    setRecarga((valor) => valor + 1);
  }

  function editar(producto) {
    setMensaje('');
    setEditing(producto);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function cambiarEstado(producto) {
    const accion = producto.activo ? 'inactivar' : 'activar';
    if (!confirm(`¿Deseas ${accion} el producto "${producto.nombre}"?`)) return;

    try {
      setError('');
      setMensaje('');
      await setEstadoProducto(producto.id_producto, !producto.activo);
      setMensaje(producto.activo ? 'Producto inactivado' : 'Producto activado');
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
          <h1>Administración de productos</h1>
          <p>Registra productos, actualiza precios y existencias, e inactiva los que no estén disponibles.</p>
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

        <ProductoForm
          editing={editing}
          categorias={categorias}
          onSubmit={guardar}
          onCancel={() => setEditing(null)}
        />

        <section className="card toolbar">
          <div className="field">
            <Search size={16} />
            <input
              type="search"
              name="q"
              placeholder="Buscar por nombre o descripción"
              value={filtros.q}
              onChange={changeFiltro}
            />
          </div>

          <select name="categoria" value={filtros.categoria} onChange={changeFiltro} aria-label="Filtrar por categoría">
            <option value="">Todas las categorías</option>
            {categorias.map((categoria) => (
              <option key={categoria.id_categoria} value={categoria.id_categoria}>
                {categoria.nombre}
              </option>
            ))}
          </select>

          <select name="estado" value={filtros.estado} onChange={changeFiltro} aria-label="Filtrar por estado">
            <option value="todos">Todos los estados</option>
            <option value="activos">Solo activos</option>
            <option value="inactivos">Solo inactivos</option>
          </select>
        </section>

        {loading ? (
          <p className="loading">Cargando productos...</p>
        ) : (
          <ProductoTable
            productos={productos}
            vacioMensaje={
              hayFiltros
                ? 'Ningún producto coincide con los filtros.'
                : 'Aún no hay productos registrados. Usa el formulario de arriba para registrar el primero.'
            }
            onEdit={editar}
            onToggleEstado={cambiarEstado}
          />
        )}
      </main>
    </>
  );
}