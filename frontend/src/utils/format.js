import { SERVER_URL } from '../config/env';

export function urlImagen(nombreArchivo) {
  return nombreArchivo ? `${SERVER_URL}/uploads/equipos/${nombreArchivo}` : null;
}


export function urlImagenProducto(nombreArchivo) {
  return nombreArchivo ? `${SERVER_URL}/uploads/productos/${nombreArchivo}` : null;
}

// Muestra un valor como pesos colombianos, por ejemplo $1.500.000
export function formatPrecio(valor) {
  return new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    maximumFractionDigits: 0
  }).format(Number(valor) || 0);
}