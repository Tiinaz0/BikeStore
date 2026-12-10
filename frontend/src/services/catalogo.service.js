import { api } from './api';

// Catálogo público: no necesita sesión (el token se envía solo si existe)
export function getCatalogo(filtros = {}) {
  const params = new URLSearchParams();
  if (filtros.q) params.set('q', filtros.q);
  if (filtros.categoria) params.set('categoria', filtros.categoria);
  if (filtros.orden) params.set('orden', filtros.orden);
  if (filtros.ids) params.set('ids', filtros.ids);

  const query = params.toString();
  return api(`/productos${query ? `?${query}` : ''}`);
}

export function getProductoCatalogo(id) {
  return api(`/productos/${id}`);
}