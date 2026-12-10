import { Link } from 'react-router-dom';
import { Bike, LogOut, ShoppingCart } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useCart } from '../hooks/useCart';

export default function Navbar() {
  const { user, isAuthenticated, logout } = useAuth();
  const { totalUnidades } = useCart();

  return (
    <nav className="navbar">
      <Link to="/" className="brand">
        <Bike size={24} />
        BikeStore
      </Link>

      <div className="nav-right">
        {user?.rol === 'admin' && (
          <>
            <Link to="/admin/dashboard" className="nav-link">Panel</Link>
            <Link to="/admin/productos" className="nav-link">Productos</Link>
            <Link to="/admin/usuarios" className="nav-link">Usuarios</Link>
          </>
        )}

        {user?.rol === 'cliente' && (
          <Link to="/carrito" className="nav-link nav-cart">
            <ShoppingCart size={18} />
            Carrito
            {totalUnidades > 0 && (
              <span className="cart-badge" aria-label={`${totalUnidades} unidades en el carrito`}>
                {totalUnidades}
              </span>
            )}
          </Link>
        )}

        {isAuthenticated ? (
          <>
            <span>
              {user?.nombre} · <strong>{user?.rol}</strong>
            </span>
            <button className="secondary" onClick={logout}>
              <LogOut size={16} />
              Cerrar sesión
            </button>
          </>
        ) : (
          <>
            <Link to="/login" className="nav-link">Iniciar sesión</Link>
            <Link to="/registro" className="nav-link nav-link-strong">Registrarme</Link>
          </>
        )}
      </div>
    </nav>
  );
}