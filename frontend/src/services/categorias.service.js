import { api } from './api';

export function getCategorias() {
  return api('/categorias');
}