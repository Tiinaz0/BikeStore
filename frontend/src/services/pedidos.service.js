import { api } from './api';

export function crearPedido(data) {
  return api('/pedidos', {
    method: 'POST',
    body: JSON.stringify(data)
  });
}

export function getPedido(id) {
  return api(`/pedidos/${id}`);
}