import { api } from './api';

export function getUsuarios(filtros = {}) {
  const params = new URLSearchParams();
  if (filtros.q) params.set('q', filtros.q);
  if (filtros.rol) params.set('rol', filtros.rol);
  if (filtros.estado) params.set('estado', filtros.estado);

  const query = params.toString();
  return api(`/admin/usuarios${query ? `?${query}` : ''}`);
}

export function setEstadoUsuario(id, activo) {
  return api(`/admin/usuarios/${id}/estado`, {
    method: 'PATCH',
    body: JSON.stringify({ activo })
  });
}