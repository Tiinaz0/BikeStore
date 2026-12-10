import { useEffect, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Eye, EyeOff, LayoutGrid, Lock, LogIn, Mail } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { rutaInicio } from '../utils/routes';
import { clearSessionNotice, getSessionNotice } from '../utils/storage';

export default function LoginPage() {
  const { login, isAuthenticated, user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Aviso que llega desde otra pantalla (cuenta creada, contraseña cambiada, sesión vencida)
  const [aviso] = useState(() => location.state?.mensaje || getSessionNotice());

  useEffect(() => {
    clearSessionNotice();
  }, []);

  if (isAuthenticated) return <Navigate to={rutaInicio(user, location.state?.from)} replace />;

  function change(event) {
    setForm({ ...form, [event.target.name]: event.target.value });
  }

  async function submit(event) {
    event.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const usuario = await login(form);
            navigate(rutaInicio(usuario, location.state?.from));
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="auth-page">
      <form className="card auth-card" onSubmit={submit}>
        <div className="auth-logo">
          <LayoutGrid size={26} />
        </div>

        <h1>BikeStore</h1>
        <h2>Inicia sesión para continuar</h2>

        {aviso && <p className="notice"><CheckCircle2 size={16} />{aviso}</p>}
        {error && <p className="error"><AlertCircle size={16} />{error}</p>}

        <div className="field">
          <Mail size={16} />
          <input
            name="email"
            type="email"
            placeholder="Correo"
            value={form.email}
            onChange={change}
            autoComplete="username"
            required
          />
        </div>

        <div className="field">
          <Lock size={16} />
          <input
            name="password"
            type={showPassword ? 'text' : 'password'}
            placeholder="Contraseña"
            value={form.password}
            onChange={change}
            autoComplete="current-password"
            className="has-toggle"
            required
          />
          <button
            type="button"
            className="toggle-visibility"
            onClick={() => setShowPassword((value) => !value)}
            aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
          >
            {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        </div>

        <button type="submit" disabled={submitting}>
          <LogIn size={16} />
          {submitting ? 'Ingresando...' : 'Ingresar'}
        </button>

        <p className="auth-links">
          <Link to="/recuperar">¿Olvidaste tu contraseña?</Link>
        </p>
        <p className="auth-links">¿No tienes cuenta? <Link to="/registro">Registrarme</Link></p>
      </form>
    </main>
  );
}