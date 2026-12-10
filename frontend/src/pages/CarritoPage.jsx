import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, CheckCircle2, CreditCard, Minus, Package, Plus, ShoppingCart, Trash2 } from 'lucide-react';
import Navbar from '../components/navbar';
import { useCart } from '../hooks/useCart';
import { getCatalogo } from '../services/catalogo.service';
import { formatPrecio, urlImagenProducto } from '../utils/format';

export default function CarritoPage() {
  const { items, cambiarCantidad, quitar, vaciar, sincronizar } = useCart();
  const navigate = useNavigate();

  const [productos, setProductos] = useState({});
  const [loading, setLoading] = useState(items.length > 0);
  const [error, setError] = useState('');
  const [aviso, setAviso] = useState('');

  // Cambia solo cuando se agregan o quitan productos (no cuando cambia una cantidad)
  const idsClave = items
    .map((item) => item.id_producto)
    .sort((a, b) => a - b)
    .join(',');

  // Los precios y existencias se piden al servidor cada vez: lo guardado en el navegador
  // solo dice qué producto y cuántas unidades
  useEffect(() => {
    if (!idsClave) {
      setProductos({});
      setLoading(false);
      return;
    }

    let cancelado = false;
    setLoading(true);

    getCatalogo({ ids: idsClave })
      .then((result) => {
        if (cancelado) return;

        setProductos(Object.fromEntries(result.data.map((producto) => [producto.id_producto, producto])));
        setError('');

        if (sincronizar(result.data)) {
          setAviso('Ajustamos algunas cantidades a las existencias disponibles.');
        }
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
  }, [idsClave]);

  const lineas = items.map((item) => {
    const producto = productos[item.id_producto];
    const disponible = Boolean(producto && producto.stock > 0);
    const cantidad = disponible ? Math.min(item.cantidad, producto.stock) : item.cantidad;

    return {
      idProducto: item.id_producto,
      producto,
      disponible,
      cantidad,
      subtotal: disponible ? producto.precio * cantidad : 0
    };
  });

  const total = lineas.reduce((suma, linea) => suma + linea.subtotal, 0);
  const unidades = lineas.reduce((suma, linea) => (linea.disponible ? suma + linea.cantidad : suma), 0);

  function cambiarPorTexto(linea, texto) {
    const numero = Number(texto);
    if (!Number.isInteger(numero) || numero < 1) return;

    cambiarCantidad(linea.idProducto, Math.min(numero, linea.producto.stock));
  }

  function vaciarCarrito() {
    if (confirm('¿Deseas vaciar el carrito?')) {
      vaciar();
      setAviso('');
    }
  }

  return (
    <>
      <Navbar />

      <main className="container">
        <header className="page-header">
          <h1>Mi carrito</h1>
          <p>Revisa los productos, cambia las cantidades y mira el total.</p>
        </header>

        {error && (
          <p className="error">
            <AlertCircle size={16} />
            {error}
          </p>
        )}

        {aviso && (
          <p className="notice">
            <CheckCircle2 size={16} />
            {aviso}
          </p>
        )}

        {loading ? (
          <p className="loading">Cargando carrito...</p>
        ) : !items.length ? (
          <div className="card empty-state">
            <ShoppingCart size={28} />
            <p>Tu carrito está vacío.</p>
            <Link to="/">Ir al catálogo</Link>
          </div>
        ) : (
          <div className="carrito-layout">
            <section className="carrito-lineas">
              {lineas.map((linea) => {
                const { producto } = linea;
                const imagen = producto ? urlImagenProducto(producto.imagen) : null;

                return (
                  <article
                    key={linea.idProducto}
                    className={`card carrito-linea ${linea.disponible ? '' : 'carrito-linea-off'}`}
                  >
                    <div className="table-thumb carrito-thumb">
                      {imagen ? <img src={imagen} alt={producto.nombre} /> : <Package size={22} />}
                    </div>

                    <div className="carrito-info">
                      {producto ? (
                        <>
                          <strong>{producto.nombre}</strong>
                          <small>{formatPrecio(producto.precio)} c/u</small>
                        </>
                      ) : (
                        <strong>Producto no disponible</strong>
                      )}

                      {!linea.disponible && (
                        <small className="agregado-error">
                          {producto
                            ? 'Agotado: no se cuenta en el total.'
                            : 'Ya no está a la venta: no se cuenta en el total.'}
                        </small>
                      )}
                    </div>

                    {linea.disponible ? (
                      <div className="cantidad-control">
                        <button
                          type="button"
                          className="secondary"
                          aria-label="Disminuir cantidad"
                          disabled={linea.cantidad <= 1}
                          onClick={() => cambiarCantidad(linea.idProducto, linea.cantidad - 1)}
                        >
                          <Minus size={14} />
                        </button>

                        <input
                          type="number"
                          min="1"
                          max={producto.stock}
                          value={linea.cantidad}
                          aria-label="Cantidad"
                          onChange={(event) => cambiarPorTexto(linea, event.target.value)}
                        />

                        <button
                          type="button"
                          className="secondary"
                          aria-label="Aumentar cantidad"
                          disabled={linea.cantidad >= producto.stock}
                          onClick={() => cambiarCantidad(linea.idProducto, linea.cantidad + 1)}
                        >
                          <Plus size={14} />
                        </button>
                      </div>
                    ) : (
                      <span />
                    )}

                    <strong className="carrito-subtotal">
                      {linea.disponible ? formatPrecio(linea.subtotal) : '—'}
                    </strong>

                    <button
                      type="button"
                      className="secondary"
                      aria-label={`Quitar ${producto ? producto.nombre : 'producto'} del carrito`}
                      onClick={() => quitar(linea.idProducto)}
                    >
                      <Trash2 size={16} />
                    </button>
                  </article>
                );
              })}
            </section>

            <aside className="card carrito-resumen">
              <h2>Resumen</h2>

              <p>
                <span>Unidades</span>
                <strong>{unidades}</strong>
              </p>

              <p className="carrito-total">
                <span>Total</span>
                <strong>{formatPrecio(total)}</strong>
              </p>

              <button type="button" disabled={unidades === 0} onClick={() => navigate('/pago')}>
                <CreditCard size={16} />
                Continuar con la compra
              </button>
              <button type="button" className="secondary" onClick={vaciarCarrito}>
                <Trash2 size={16} />
                Vaciar carrito
              </button>
            </aside>
          </div>
        )}
      </main>
    </>
  );
}