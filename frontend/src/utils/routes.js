// Página a la que va cada usuario después de iniciar sesión.
// El administrador va siempre a su panel de control; el cliente vuelve a donde estaba (si venía de otra página).
export function rutaInicio(user, destino) {
  if (user?.rol === 'admin') return '/admin/dashboard';

  return destino || '/';
}