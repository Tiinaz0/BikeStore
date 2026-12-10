// Deja un nombre de archivo sin tildes, espacios ni símbolos: "Bicicletas de montaña" -> "bicicletas-de-montana"
function limpiarNombre(texto) {
  return texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

// Ejemplo: informe-ventas_2026-11-01_2026-11-30_accesorios.pdf
export function nombreInforme({ desde, hasta, categoria }, extension) {
  const sufijo = categoria ? `_${limpiarNombre(categoria)}` : '';

  return `informe-ventas_${desde}_${hasta}${sufijo}.${extension}`;
}

// Hace que el navegador guarde el archivo recibido (el mismo efecto que pulsar un enlace de descarga)
export function guardarArchivo(blob, nombre) {
  const url = URL.createObjectURL(blob);
  const enlace = document.createElement('a');

  enlace.href = url;
  enlace.download = nombre;
  document.body.appendChild(enlace);
  enlace.click();
  enlace.remove();

  setTimeout(() => URL.revokeObjectURL(url), 1000);
}