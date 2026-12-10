import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, Eye, EyeOff, Lock, Mail, User, UserPlus } from 'lucide-react';
import { register } from '../services/auth.service';
import { errorConfirmacion, errorEmail, errorNombre, errorPassword } from '../utils/validators';

export default function RegisterPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    nombre: '',
    email: '',
    password: '',
    confirmacion: ''
  });
  const [error, setError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  function change(event) {
    setForm({ ...form, [event.target.name]: event.target.value });
  }

  async function submit(event) {
    event.preventDefault();
    setError('');

    // Primero se revisan los datos aquí; el servidor vuelve a validarlos igualmente
    const problema =
      errorNombre(form.nombre) ||
      errorEmail(form.email) ||
      errorPassword(form.password) ||
      errorConfirmacion(form.password, form.confirmacion);

    if (problema) {
      setError(problema);
      return;
    }

    setSubmitting(true);

    try {
      await register({ nombre: form.nombre, email: form.email, password: form.password });
      navigate('/login', {
        state: { mensaje: 'Cuenta creada correctamente. Ya puedes iniciar sesión.' }
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="auth-page">
      <form className="card auth-card" onSubmit={submit} noValidate>
        <h1>BikeStore</h1>
        <h2>Crear cuenta</h2>

        {error && <p className="error"><AlertCircle size={16} />{error}</p>}

        <div className="field">
          <User size={16} />
          <input
            name="nombre"
            placeholder="Nombre"
            value={form.nombre}
            onChange={change}
            autoComplete="name"
            required
          />
        </div>

        <div className="field">
          <Mail size={16} />
          <input
            name="email"
            type="email"
            placeholder="Correo"
            value={form.email}
            onChange={change}
            autoComplete="email"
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
            placeholder="Confirmar contraseña"
            value={form.confirmacion}
            onChange={change}
            autoComplete="new-password"
            required
          />
        </div>

        <button type="submit" disabled={submitting}>
          <UserPlus size={16} />
          {submitting ? 'Creando cuenta...' : 'Registrarme'}
        </button>

        <p className="auth-links">¿Ya tienes cuenta? <Link to="/login">Iniciar sesión</Link></p>
      </form>
    </main>
  );
}