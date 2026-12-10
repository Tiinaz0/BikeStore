import { useEffect, useState } from 'react';
import { AlertCircle, Package, Search } from 'lucide-react';
import Navbar from '../components/navbar';
import ProductoCard from '../components/ProductoCard';
import { getCatalogo } from '../services/catalogo.service';
import { getCategorias } from '../services/categorias.service';

const filtrosIniciales = { q: '', categoria: '', orden: '' };

export default function CatalogoPage() {
  const [productos, setProductos] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [filtros, setFiltros] = useState(filtrosIniciales);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const hayFiltros = Boolean(filtros.q || filtros.categoria || filtros.orden);

  useEffect(() => {
    getCategorias()
      .then((result) => setCategorias(result.data))
      .catch((err) => setError(err.message));
  }, []);

  // La espera de 300 ms evita una petición por cada letra que se escribe en el buscador
  useEffect(() => {
    let cancelado = false;

    const timer = setTimeout(async () => {
      setLoading(true);

      try {
        const result = await getCatalogo(filtros);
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
  }, [filtros]);

  function changeFiltro(event) {
    setFiltros({ ...filtros, [event.target.name]: event.target.value });
  }

  return (
    <>
      <Navbar />

      <main className="container">
        <header className="page-header">
          <h1>Catálogo de productos</h1>
          <p>Encuentra bicicletas, accesorios y repuestos.</p>
        </header>

        <section className="card toolbar">
          <div className="field">
            <Search size={16} />
            <input
              type="search"
              name="q"
              placeholder="Buscar productos"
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

          <select name="orden" value={filtros.orden} onChange={changeFiltro} aria-label="Ordenar por precio">
            <option value="">Más recientes</option>
            <option value="precio_asc">Precio: menor a mayor</option>
            <option value="precio_desc">Precio: mayor a menor</option>
          </select>
        </section>

        {error && (
          <p className="error">
            <AlertCircle size={16} />
            {error}
          </p>
        )}

        {loading ? (
          <p className="loading">Cargando productos...</p>
        ) : productos.length ? (
          <div className="catalogo-grid">
            {productos.map((producto) => (
              <ProductoCard key={producto.id_producto} producto={producto} />
            ))}
          </div>
        ) : (
          <div className="card empty-state">
            <Package size={28} />
            <p>
              {hayFiltros
                ? 'No encontramos productos con esos filtros.'
                : 'Aún no hay productos disponibles.'}
            </p>
            {hayFiltros && (
              <button className="secondary" onClick={() => setFiltros(filtrosIniciales)}>
                Limpiar filtros
              </button>
            )}
          </div>
        )}
      </main>
    </>
  );
}