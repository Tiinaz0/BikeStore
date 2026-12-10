import { Link } from 'react-router-dom';
import { Package } from 'lucide-react';
import { formatPrecio, urlImagenProducto } from '../utils/format';
import AgregarAlCarrito from './AgregarAlCarrito';

export default function ProductoCard({ producto }) {
  const imagen = urlImagenProducto(producto.imagen);

  return (
    <article className="producto-card">
      <Link to={`/producto/${producto.id_producto}`} className="producto-card-link">
        <div className="producto-card-image">
          {imagen ? <img src={imagen} alt={producto.nombre} /> : <Package size={36} />}
        </div>

        <div className="producto-card-body">
          <small>{producto.categoria}</small>
          <h3>{producto.nombre}</h3>
          <p className="producto-card-price">{formatPrecio(producto.precio)}</p>
          <span className={`badge ${producto.disponible ? 'badge-ok' : 'badge-off'}`}>
            {producto.disponible ? 'Disponible' : 'Agotado'}
          </span>
        </div>
      </Link>

      <AgregarAlCarrito producto={producto} />
    </article>
  );
}