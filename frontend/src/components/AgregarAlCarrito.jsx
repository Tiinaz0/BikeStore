import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ShoppingCart } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useCart } from '../hooks/useCart';

// Botón para agregar un producto al carrito (con selector de cantidad si conCantidad es true).
export default function AgregarAlCarrito({ producto, conCantidad = false }) {
  const { isAuthenticated, user } = useAuth();
  const { agregar } = useCart();
  const navigate = useNavigate();
  const location = useLocation();

  const [cantidad, setCantidad] = useState('1');
  const [respuesta, setRespuesta] = useState(null);

  // El mensaje de confirmación desaparece solo
  useEffect(() => {
    if (!respuesta) return;

    const timer = setTimeout(() => setRespuesta(null), 3000);
    return () => clearTimeout(timer);
  }, [respuesta]);

  // El administrador gestiona la tienda, no compra; y un producto agotado no se puede agregar
  if (user?.rol === 'admin' || !producto.disponible) return null;

  function agregarAlCarrito() {
    if (!isAuthenticated) {
      navigate('/login', {
        state: {
          mensaje: 'Inicia sesión para agregar productos al carrito.',
          from: location.pathname
        }
      });
      return;
    }

    setRespuesta(agregar(producto, Number(cantidad)));
  }

  return (
    <div className="agregar-carrito">
      {conCantidad && (
        <label className="form-field cantidad-field">
          <span>Cantidad</span>
          <input
            type="number"
            min="1"
            max={producto.stock}
            value={cantidad}
            onChange={(event) => setCantidad(event.target.value)}
          />
        </label>
      )}

      <button type="button" onClick={agregarAlCarrito}>
        <ShoppingCart size={16} />
        Agregar al carrito
      </button>

      {respuesta && (
        <small role="status" className={respuesta.ok ? 'agregado-ok' : 'agregado-error'}>
          {respuesta.mensaje}
        </small>
      )}
    </div>
  );
}