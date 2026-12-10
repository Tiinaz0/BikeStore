import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, CheckCircle2, KeyRound, Mail } from 'lucide-react';
import { forgotPassword } from '../services/auth.service';
import { errorEmail } from '../utils/validators';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [resultado, setResultado] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setError('');
    setResultado(null);

    const problema = errorEmail(email);
    if (problema) {
      setError(problema);
      return;
    }

    setSubmitting(true);

    try {
      setResultado(await forgotPassword(email));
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
        <h2>Recuperar contraseña</h2>

        <p className="field-hint">
          Escribe el correo de tu cuenta y te generaremos un enlace para crear una contraseña nueva.
        </p>

        {error && <p className="error"><AlertCircle size={16} />{error}</p>}

        {resultado && <p className="notice"><CheckCircle2 size={16} />{resultado.message}</p>}

        {/* SIMULACIÓN: en un sistema real este enlace llegaría al correo y no se mostraría aquí */}
        {resultado?.token_simulado && (
          <div className="simulated-box">
            <strong>Simulación de correo</strong>
            <p>En un sistema real, este enlace llegaría a tu bandeja de entrada. Es válido por 30 minutos.</p>
            <Link to={`/restablecer?token=${resultado.token_simulado}`}>Abrir enlace de recuperación</Link>
          </div>
        )}

        <div className="field">
          <Mail size={16} />
          <input
            name="email"
            type="email"
            placeholder="Correo"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            autoComplete="username"
            required
          />
        </div>

        <button type="submit" disabled={submitting}>
          <KeyRound size={16} />
          {submitting ? 'Generando...' : 'Generar enlace'}
        </button>

        <p className="auth-links"><Link to="/login">Volver a iniciar sesión</Link></p>
      </form>
    </main>
  );
}