import { api } from './api';

// Los productos llevan imagen, por eso se envían como FormData y no como JSON
function toFormData(data) {
  const formData = new FormData();
  formData.append('nombre', data.nombre || '');
  formData.append('descripcion', data.descripcion || '');
  formData.append('precio', data.precio);
  formData.append('stock', data.stock);
  formData.append('id_categoria', data.id_categoria);
  if (data.imagenFile) {
    formData.append('imagen', data.imagenFile);
  }
  return formData;
}

export function getProductosAdmin(filtros = {}) {
  const params = new URLSearchParams();
  if (filtros.q) params.set('q', filtros.q);
  if (filtros.categoria) params.set('categoria', filtros.categoria);
  if (filtros.estado) params.set('estado', filtros.estado);

  const query = params.toString();
  return api(`/admin/productos${query ? `?${query}` : ''}`);
}

export function createProducto(data) {
  return api('/admin/productos', {
    method: 'POST',
    body: toFormData(data)
  });
}

export function updateProducto(id, data) {
  return api(`/admin/productos/${id}`, {
    method: 'PUT',
    body: toFormData(data)
  });
}

export function setEstadoProducto(id, activo) {
  return api(`/admin/productos/${id}/estado`, {
    method: 'PATCH',
    body: JSON.stringify({ activo })
  });
}