import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AlertCircle, ArrowLeft, Package } from 'lucide-react';
import Navbar from '../components/navbar';
import { getProductoCatalogo } from '../services/catalogo.service';
import { formatPrecio, urlImagenProducto } from '../utils/format';
import AgregarAlCarrito from '../components/AgregarAlCarrito';

export default function ProductoDetallePage() {
  const { id } = useParams();
  const [producto, setProducto] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelado = false;
    setLoading(true);
    setError('');

    getProductoCatalogo(id)
      .then((result) => {
        if (!cancelado) setProducto(result.data);
      })
      .catch((err) => {
        if (!cancelado) {
          setProducto(null);
          setError(err.message);
        }
      })
      .finally(() => {
        if (!cancelado) setLoading(false);
      });

    return () => {
      cancelado = true;
    };
  }, [id]);

  const imagen = producto ? urlImagenProducto(producto.imagen) : null;

  return (
    <>
      <Navbar />

      <main className="container">
        <Link to="/" className="back-link">
          <ArrowLeft size={16} />
          Volver al catálogo
        </Link>

        {loading && <p className="loading">Cargando producto...</p>}

        {error && (
          <p className="error">
            <AlertCircle size={16} />
            {error}
          </p>
        )}

        {producto && (
          <article className="card detalle-grid">
            <div className="detalle-image">
              {imagen ? <img src={imagen} alt={producto.nombre} /> : <Package size={64} />}
            </div>

            <div className="detalle-info">
              <small>{producto.categoria}</small>
              <h1>{producto.nombre}</h1>
              <p className="detalle-price">{formatPrecio(producto.precio)}</p>

              <p>
                <span className={`badge ${producto.disponible ? 'badge-ok' : 'badge-off'}`}>
                  {producto.disponible ? 'Disponible' : 'Agotado'}
                </span>
                {producto.disponible && (
                  <small> {producto.stock} {producto.stock === 1 ? 'unidad' : 'unidades'} en existencia</small>
                )}
              </p>

              {producto.descripcion && <p className="detalle-descripcion">{producto.descripcion}</p>}
              <AgregarAlCarrito producto={producto} conCantidad />
            </div>
          </article>
        )}
      </main>
    </>
  );
}