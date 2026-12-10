import { Eye, EyeOff, Package, Pencil } from 'lucide-react';
import { formatPrecio, urlImagenProducto } from '../utils/format';

export default function ProductoTable({ productos, vacioMensaje, onEdit, onToggleEstado }) {
  if (!productos.length) {
    return (
      <div className="card empty-state">
        <Package size={28} />
        <p>{vacioMensaje}</p>
      </div>
    );
  }

  return (
    <div className="card table-wrap">
      <table>
        <thead>
          <tr>
            <th>Imagen</th>
            <th>Producto</th>
            <th>Categoría</th>
            <th className="num">Precio</th>
            <th className="num">Existencias</th>
            <th>Estado</th>
            <th>Acciones</th>
          </tr>
        </thead>

        <tbody>
          {productos.map((producto) => {
            const imagen = urlImagenProducto(producto.imagen);

            return (
              <tr key={producto.id_producto} className={producto.activo ? '' : 'row-inactive'}>
                <td>
                  <div className="table-thumb">
                    {imagen ? <img src={imagen} alt={producto.nombre} /> : <Package size={20} />}
                  </div>
                </td>
                <td><strong>{producto.nombre}</strong></td>
                <td>{producto.categoria}</td>
                <td className="num">{formatPrecio(producto.precio)}</td>
                <td className="num">
                  {producto.stock > 0 ? producto.stock : <span className="badge badge-off">Agotado</span>}
                </td>
                <td>
                  <span className={`badge ${producto.activo ? 'badge-ok' : 'badge-off'}`}>
                    {producto.activo ? 'Activo' : 'Inactivo'}
                  </span>
                </td>
                <td>
                  <div className="actions">
                    <button className="edit" onClick={() => onEdit(producto)}>
                      <Pencil size={16} />
                      Editar
                    </button>
                    <button className="secondary" onClick={() => onToggleEstado(producto)}>
                      {producto.activo ? <EyeOff size={16} /> : <Eye size={16} />}
                      {producto.activo ? 'Inactivar' : 'Activar'}
                    </button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}