import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AlertCircle, Eye, EyeOff, Lock, Save } from 'lucide-react';
import { resetPassword } from '../services/auth.service';
import { errorConfirmacion, errorPassword } from '../utils/validators';

export default function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const token = searchParams.get('token');

  const [form, setForm] = useState({ password: '', confirmacion: '' });
  const [error, setError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  function change(event) {
    setForm({ ...form, [event.target.name]: event.target.value });
  }

  async function submit(event) {
    event.preventDefault();
    setError('');

    const problema =
      errorPassword(form.password) || errorConfirmacion(form.password, form.confirmacion);

    if (problema) {
      setError(problema);
      return;
    }

    setSubmitting(true);

    try {
      await resetPassword({ token, password: form.password });
      navigate('/login', {
        state: { mensaje: 'Contraseña actualizada. Ya puedes iniciar sesión.' }
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  if (!token) {
    return (
      <main className="auth-page">
        <div className="card auth-card">
          <h1>BikeStore</h1>
          <h2>Restablecer contraseña</h2>
          <p className="error">
            <AlertCircle size={16} />
            El enlace de recuperación no es válido.
          </p>
          <p className="auth-links"><Link to="/recuperar">Solicitar un enlace nuevo</Link></p>
        </div>
      </main>
    );
  }

  return (
    <main className="auth-page">
      <form className="card auth-card" onSubmit={submit} noValidate>
        <h1>BikeStore</h1>
        <h2>Crea tu contraseña nueva</h2>

        {error && <p className="error"><AlertCircle size={16} />{error}</p>}

        <div className="field">
          <Lock size={16} />
          <input
            name="password"
            type={showPassword ? 'text' : 'password'}
            placeholder="Contraseña nueva"
            value={form.password}
            onChange={change}
            autoComplete="new-password"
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

        <small className="field-hint">Mínimo 8 caracteres, con letras y números.</small>

        <div className="field">
          <Lock size={16} />
          <input
            name="confirmacion"
            type={showPassword ? 'text' : 'password'}
            placeholder="Confirmar contraseña nueva"
            value={form.confirmacion}
            onChange={change}
            autoComplete="new-password"
            required
          />
        </div>

        <button type="submit" disabled={submitting}>
          <Save size={16} />
          {submitting ? 'Guardando...' : 'Guardar contraseña'}
        </button>

        <p className="auth-links">
          ¿El enlace venció? <Link to="/recuperar">Solicitar uno nuevo</Link>
        </p>
      </form>
    </main>
  );
}