const TOKEN_KEY = 'labcrud_token';
const USER_KEY = 'labcrud_user';

export function saveSession(token, user) {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function getUser() {
  const value = localStorage.getItem(USER_KEY);
  return value ? JSON.parse(value) : null;
}

export function clearSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

// Aviso que se muestra en el login (por ejemplo, "tu sesión expiró").
// Se guarda en sessionStorage porque la página se recarga al redirigir.
const NOTICE_KEY = 'bikestore_aviso';

export function setSessionNotice(message) {
  sessionStorage.setItem(NOTICE_KEY, message);
}

export function getSessionNotice() {
  return sessionStorage.getItem(NOTICE_KEY) || '';
}

export function clearSessionNotice() {
  sessionStorage.removeItem(NOTICE_KEY);
}