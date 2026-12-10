import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import Navbar from '../components/navbar';
import { getPedido } from '../services/pedidos.service';
import { formatPrecio } from '../utils/format';

export default function PedidoConfirmacionPage() {
  const { id } = useParams();
  const [pedido, setPedido] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelado = false;

    getPedido(id)
      .then((result) => {
        if (!cancelado) setPedido(result.data);
      })
      .catch((err) => {
        if (!cancelado) setError(err.message);
      })
      .finally(() => {
        if (!cancelado) setLoading(false);
      });

    return () => {
      cancelado = true;
    };
  }, [id]);

  return (
    <>
      <Navbar />

      <main className="container">
        {loading && <p className="loading">Cargando confirmación...</p>}

        {error && (
          <>
            <p className="error">
              <AlertCircle size={16} />
              {error}
            </p>
            <Link to="/">Ir al catálogo</Link>
          </>
        )}

        {pedido && (
          <article className="card confirmacion">
            <CheckCircle2 size={44} className="confirmacion-icono" />
            <h1>¡Pago exitoso!</h1>
            <p>Tu pedido fue registrado. Guarda este número para cualquier consulta:</p>
            <p className="numero-pedido">{pedido.numero_pedido}</p>

            <dl className="confirmacion-datos">
              <div>
                <dt>Fecha</dt>
                <dd>{new Date(pedido.fecha).toLocaleString('es-CO', { dateStyle: 'long', timeStyle: 'short' })}</dd>
              </div>
              <div>
                <dt>Pago</dt>
                <dd>Tarjeta terminada en {pedido.pago.ultimos4} · {pedido.pago.titular}</dd>
              </div>
              <div>
                <dt>Envío a</dt>
                <dd>
                  {pedido.direccion_envio}, {pedido.ciudad}
                  {pedido.telefono && ` · Tel. ${pedido.telefono}`}
                </dd>
              </div>
            </dl>

            <ul className="resumen-lista">
              {pedido.items.map((item) => (
                <li key={item.id_producto}>
                  <span>
                    {item.nombre} × {item.cantidad} <small>({formatPrecio(item.precio_unitario)} c/u)</small>
                  </span>
                  <strong>{formatPrecio(item.subtotal)}</strong>
                </li>
              ))}
            </ul>

            <p className="carrito-total">
              <span>Total pagado</span>
              <strong>{formatPrecio(pedido.total)}</strong>
            </p>

            <Link to="/" className="auth-links">Seguir comprando</Link>
          </article>
        )}
      </main>
    </>
  );
}