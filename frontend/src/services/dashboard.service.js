import { api, apiDescarga } from './api';

export function getDashboard(filtros = {}) {
  const params = new URLSearchParams();
  if (filtros.desde) params.set('desde', filtros.desde);
  if (filtros.hasta) params.set('hasta', filtros.hasta);
  if (filtros.categoria) params.set('categoria', filtros.categoria);

  const query = params.toString();
  return api(`/admin/dashboard${query ? `?${query}` : ''}`);
}

// Descarga el informe con los mismos filtros del panel. formato: 'excel' o 'pdf'
export function descargarInforme(formato, filtros = {}) {
  const params = new URLSearchParams();
  if (filtros.desde) params.set('desde', filtros.desde);
  if (filtros.hasta) params.set('hasta', filtros.hasta);
  if (filtros.categoria) params.set('categoria', filtros.categoria);

  const query = params.toString();
  return apiDescarga(`/admin/dashboard/export/${formato}${query ? `?${query}` : ''}`);
}