import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, CreditCard, Info, Package, ShoppingCart } from 'lucide-react';
import Navbar from '../components/navbar';
import { useCart } from '../hooks/useCart';
import { getCatalogo } from '../services/catalogo.service';
import { crearPedido } from '../services/pedidos.service';
import { formatPrecio } from '../utils/format';
import {
  errorCiudad,
  errorCvv,
  errorDireccion,
  errorTarjeta,
  errorTelefono,
  errorTitular,
  errorVencimiento
} from '../utils/validators';

const formInicial = {
  direccion: '',
  ciudad: '',
  telefono: '',
  titular: '',
  tarjeta: '',
  vencimiento: '',
  cvv: ''
};

// Escribe la tarjeta en grupos de 4 números: 4242 4242 4242 4242
function formatearTarjeta(valor) {
  return valor.replace(/\D/g, '').slice(0, 19).replace(/(.{4})/g, '$1 ').trim();
}

// Escribe el vencimiento como MM/AA
function formatearVencimiento(valor) {
  const digitos = valor.replace(/\D/g, '').slice(0, 4);
  return digitos.length > 2 ? `${digitos.slice(0, 2)}/${digitos.slice(2)}` : digitos;
}

export default function CheckoutPage() {
  const { items, vaciar } = useCart();
  const navigate = useNavigate();

  const [productos, setProductos] = useState({});
  const [loading, setLoading] = useState(items.length > 0);
  const [errorCarga, setErrorCarga] = useState('');
  const [form, setForm] = useState(formInicial);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [recarga, setRecarga] = useState(0);

  const idsClave = items
    .map((item) => item.id_producto)
    .sort((a, b) => a - b)
    .join(',');

  // El resumen se arma con los precios y existencias ACTUALES del servidor
  useEffect(() => {
    if (!idsClave) {
      setLoading(false);
      return;
    }

    let cancelado = false;
    setLoading(true);

    getCatalogo({ ids: idsClave })
      .then((result) => {
        if (cancelado) return;

        setProductos(Object.fromEntries(result.data.map((producto) => [producto.id_producto, producto])));
        setErrorCarga('');
      })
      .catch((err) => {
        if (!cancelado) setErrorCarga(err.message);
      })
      .finally(() => {
        if (!cancelado) setLoading(false);
      });

    return () => {
      cancelado = true;
    };
  }, [idsClave, recarga]);

  const lineas = items.map((item) => {
    const producto = productos[item.id_producto];
    const disponible = Boolean(producto && producto.stock >= item.cantidad);

    return {
      idProducto: item.id_producto,
      producto,
      cantidad: item.cantidad,
      disponible,
      subtotal: disponible ? producto.precio * item.cantidad : 0
    };
  });

  const hayProblemas = lineas.some((linea) => !linea.disponible);
  const total = lineas.reduce((suma, linea) => suma + linea.subtotal, 0);

  function change(event) {
    const { name, value } = event.target;

    let nuevo = value;
    if (name === 'tarjeta') nuevo = formatearTarjeta(value);
    if (name === 'vencimiento') nuevo = formatearVencimiento(value);
    if (name === 'cvv') nuevo = value.replace(/\D/g, '').slice(0, 4);

    setForm({ ...form, [name]: nuevo });
  }

  async function submit(event) {
    event.preventDefault();
    setError('');

    const problema =
      errorDireccion(form.direccion) ||
      errorCiudad(form.ciudad) ||
      errorTelefono(form.telefono) ||
      errorTitular(form.titular) ||
      errorTarjeta(form.tarjeta) ||
      errorVencimiento(form.vencimiento) ||
      errorCvv(form.cvv);

    if (problema) {
      setError(problema);
      return;
    }

    setSubmitting(true);

    try {
      const result = await crearPedido({
        items: lineas.map((linea) => ({ id_producto: linea.idProducto, cantidad: linea.cantidad })),
        direccion_envio: form.direccion,
        ciudad: form.ciudad,
        telefono: form.telefono,
        total_esperado: total,
        pago: {
          titular: form.titular,
          numero_tarjeta: form.tarjeta,
          vencimiento: form.vencimiento,
          cvv: form.cvv
        }
      });

      // Primero se va a la confirmación y luego se vacía el carrito
      navigate(`/pedido/${result.data.id_pedido}/confirmacion`, { replace: true });
      vaciar();
    } catch (err) {
      setError(err.message);
      // Puede que hayan cambiado precios o existencias: se vuelve a pedir el resumen
      setRecarga((valor) => valor + 1);
      setSubmitting(false);
    }
  }

  if (!items.length) {
    return (
      <>
        <Navbar />
        <main className="container">
          <div className="card empty-state">
            <ShoppingCart size={28} />
            <p>Tu carrito está vacío, no hay nada que pagar.</p>
            <Link to="/">Ir al catálogo</Link>
          </div>
        </main>
      </>
    );
  }

  return (
    <>
      <Navbar />

      <main className="container">
        <header className="page-header">
          <h1>Finalizar compra</h1>
          <p>Revisa el resumen de tu pedido, escribe tu dirección y realiza el pago.</p>
        </header>

        {errorCarga && (
          <p className="error">
            <AlertCircle size={16} />
            {errorCarga}
          </p>
        )}

        {loading ? (
          <p className="loading">Cargando resumen...</p>
        ) : hayProblemas ? (
          <div className="card empty-state">
            <AlertCircle size={28} />
            <p>
              Algunos productos de tu carrito ya no están disponibles o cambiaron sus existencias.
              Revisa tu carrito antes de pagar.
            </p>
            <Link to="/carrito">Revisar carrito</Link>
          </div>
        ) : (
          <form className="carrito-layout" onSubmit={submit} noValidate>
            <div className="checkout-campos">
              <section className="card form-grid">
                <h2>Dirección de envío</h2>

                <label className="form-field">
                  <span>Dirección</span>
                  <input name="direccion" value={form.direccion} onChange={change} maxLength={255} autoComplete="street-address" />
                </label>

                <div className="form-row">
                  <label className="form-field">
                    <span>Ciudad</span>
                    <input name="ciudad" value={form.ciudad} onChange={change} maxLength={100} autoComplete="address-level2" />
                  </label>

                  <label className="form-field">
                    <span>Teléfono (opcional)</span>
                    <input name="telefono" value={form.telefono} onChange={change} maxLength={20} autoComplete="tel" />
                  </label>
                </div>
              </section>

              <section className="card form-grid">
                <h2>Pago</h2>

                <p className="simulated-box">
                  <strong><Info size={14} /> Pago simulado</strong>
                  No se realiza ningún cobro real. Puedes usar la tarjeta de prueba
                  4242 4242 4242 4242, con una fecha futura y cualquier código de 3 números.
                </p>

                <label className="form-field">
                  <span>Titular de la tarjeta</span>
                  <input name="titular" value={form.titular} onChange={change} maxLength={120} autoComplete="off" />
                </label>

                <label className="form-field">
                  <span>Número de tarjeta</span>
                  <input
                    name="tarjeta"
                    value={form.tarjeta}
                    onChange={change}
                    inputMode="numeric"
                    placeholder="0000 0000 0000 0000"
                    autoComplete="off"
                  />
                </label>

                <div className="form-row">
                  <label className="form-field">
                    <span>Vencimiento (MM/AA)</span>
                    <input
                      name="vencimiento"
                      value={form.vencimiento}
                      onChange={change}
                      inputMode="numeric"
                      placeholder="MM/AA"
                      autoComplete="off"
                    />
                  </label>

                  <label className="form-field">
                    <span>Código de seguridad</span>
                    <input
                      name="cvv"
                      type="password"
                      value={form.cvv}
                      onChange={change}
                      inputMode="numeric"
                      placeholder="123"
                      autoComplete="off"
                    />
                  </label>
                </div>
              </section>
            </div>

            <aside className="card carrito-resumen">
              <h2>Resumen del pedido</h2>

              <ul className="resumen-lista">
                {lineas.map((linea) => (
                  <li key={linea.idProducto}>
                    <span>
                      <Package size={14} /> {linea.producto.nombre} × {linea.cantidad}
                    </span>
                    <strong>{formatPrecio(linea.subtotal)}</strong>
                  </li>
                ))}
              </ul>

              <p className="carrito-total">
                <span>Total</span>
                <strong>{formatPrecio(total)}</strong>
              </p>

              {error && (
                <p className="error">
                  <AlertCircle size={16} />
                  {error}
                </p>
              )}

              <button type="submit" disabled={submitting}>
                <CreditCard size={16} />
                {submitting ? 'Procesando pago...' : `Pagar ${formatPrecio(total)}`}
              </button>

              <Link to="/carrito" className="auth-links">Volver al carrito</Link>
            </aside>
          </form>
        )}
      </main>
    </>
  );
}