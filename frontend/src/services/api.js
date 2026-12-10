import { API_URL } from '../config/env';
import { clearSession, getToken, setSessionNotice } from '../utils/storage';

// En estas rutas un 401 significa "datos incorrectos", no "sesión vencida"
const RUTAS_SIN_CIERRE = [
  '/auth/login',
  '/auth/register',
  '/auth/forgot-password',
  '/auth/reset-password'
];

// Token vencido o cuenta inactivada: se cierra la sesión y se envía al login
function cerrarSesionSiVencio(status, token, endpoint) {
  if (status === 401 && token && !RUTAS_SIN_CIERRE.includes(endpoint)) {
    clearSession();
    setSessionNotice('Tu sesión expiró o ya no es válida. Inicia sesión de nuevo.');
    window.location.assign('/login');
  }
}

export async function api(endpoint, options = {}) {
  const token = getToken();
  const isFormData = options.body instanceof FormData;

  const headers = {
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    ...(options.headers || {})
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    cerrarSesionSiVencio(response.status, token, endpoint);
    throw new Error(data.message || 'Error en la solicitud');
  }

  return data;
}

// Descarga un archivo (Excel, PDF...). Como necesita la sesión, no puede ser un enlace normal:
// se pide con fetch (enviando el token) y se devuelve como Blob.
export async function apiDescarga(endpoint) {
  const token = getToken();

  const response = await fetch(`${API_URL}${endpoint}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {}
  });

  if (!response.ok) {
    const data = await response.json().catch(() => ({}));

    cerrarSesionSiVencio(response.status, token, endpoint);
    throw new Error(data.message || 'No se pudo descargar el archivo');
  }

  return response.blob();
}