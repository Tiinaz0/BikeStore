import { createContext, useEffect, useMemo, useState } from 'react';
import { getMe, login as loginService } from '../services/auth.service';
import { clearSession, getToken, getUser, saveSession } from '../utils/storage';

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(getToken());
  const [user, setUser] = useState(getUser());
  
  // Al abrir la app se pide el usuario actual al servidor: así el rol y el estado de la cuenta
  // siempre están al día. Si la sesión ya no es válida, api.js la cierra solo.
  useEffect(() => {
    if (!getToken()) return;

    getMe()
      .then((result) => {
        const tokenActual = getToken();
        if (!tokenActual) return;

        saveSession(tokenActual, result.user);
        setUser(result.user);
      })
      .catch(() => {});
  }, []);

  async function login(credentials) {
    const result = await loginService(credentials);
    saveSession(result.token, result.user);
    setToken(result.token);
    setUser(result.user);
    return result.user;
  }

  function logout() {
    clearSession();
    setToken(null);
    setUser(null);
  }

  const value = useMemo(
    ()=>({
      token,
      user,
      isAuthenticated: Boolean(token),
      login,
      logout
    }),
    [token, user]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}