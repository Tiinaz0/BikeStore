// El carrito se guarda en el navegador (localStorage), una copia aparte por cada usuario.
// Solo se guarda qué producto y cuántas unidades; los precios se consultan al servidor
// cada vez que se muestra el carrito, para que nunca queden desactualizados.
const PREFIJO = 'bikestore_carrito_';

export function leerCarrito(idUsuario) {
  try {
    const guardado = JSON.parse(localStorage.getItem(`${PREFIJO}${idUsuario}`));

    if (!Array.isArray(guardado)) return [];

    // Se descartan datos dañados o editados a mano
    return guardado.filter(
      (item) =>
        Number.isInteger(item?.id_producto) &&
        item.id_producto > 0 &&
        Number.isInteger(item?.cantidad) &&
        item.cantidad > 0
    );
  } catch {
    return [];
  }
}

export function guardarCarrito(idUsuario, items) {
  localStorage.setItem(`${PREFIJO}${idUsuario}`, JSON.stringify(items));
}