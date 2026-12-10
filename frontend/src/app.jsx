import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import ProtectedRoute from './components/ProtectedRoute';
import CatalogoPage from './pages/CatalogoPage';
import ProductoDetallePage from './pages/ProductoDetallePage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import ForgotPasswordPage from './pages/ForgotPasswordPage';
import ResetPasswordPage from './pages/ResetPasswordPage';
import DashboardPage from './pages/DashboardPage';
import ProductosAdminPage from './pages/ProductosAdminPage';
import UsuariosAdminPage from './pages/UsuariosAdminPage';
import CarritoPage from './pages/CarritoPage';
import CheckoutPage from './pages/CheckoutPage';
import PedidoConfirmacionPage from './pages/PedidoConfirmacionPage';
import './assets/styles.css';

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <CartProvider>
          <Routes>
            <Route path="/" element={<CatalogoPage />} />
            <Route path="/producto/:id" element={<ProductoDetallePage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/registro" element={<RegisterPage />} />
            <Route path="/recuperar" element={<ForgotPasswordPage />} />
            <Route path="/restablecer" element={<ResetPasswordPage />} />

            <Route element={<ProtectedRoute roles={['cliente']} />}>
              <Route path="/carrito" element={<CarritoPage />} />
              <Route path="/pago" element={<CheckoutPage />} />
              <Route path="/pedido/:id/confirmacion" element={<PedidoConfirmacionPage />} />
            </Route>

            <Route element={<ProtectedRoute roles={['admin']} />}>
              <Route path="/admin/dashboard" element={<DashboardPage />} />
              <Route path="/admin/productos" element={<ProductosAdminPage />} />
              <Route path="/admin/usuarios" element={<UsuariosAdminPage />} />
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </CartProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}