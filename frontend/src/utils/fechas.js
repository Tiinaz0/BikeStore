// Fechas en formato AAAA-MM-DD, que es el que usan los campos de fecha y el servidor.
// Se arman con la hora LOCAL del computador (toISOString usaría la hora UTC y podría
// mostrar el día siguiente por la noche).
export function aTexto(fecha) {
  const anio = fecha.getFullYear();
  const mes = String(fecha.getMonth() + 1).padStart(2, '0');
  const dia = String(fecha.getDate()).padStart(2, '0');

  return `${anio}-${mes}-${dia}`;
}

export function rangoUltimosDias(cantidad) {
  const hasta = new Date();
  const desde = new Date();
  desde.setDate(desde.getDate() - (cantidad - 1));

  return { desde: aTexto(desde), hasta: aTexto(hasta) };
}

export function rangoEsteMes() {
  const hoy = new Date();

  return { desde: aTexto(new Date(hoy.getFullYear(), hoy.getMonth(), 1)), hasta: aTexto(hoy) };
}

export function rangoEsteAnio() {
  const hoy = new Date();

  return { desde: aTexto(new Date(hoy.getFullYear(), 0, 1)), hasta: aTexto(hoy) };
}

function partes(texto) {
  const [anio, mes, dia] = texto.split('-').map(Number);
  return { anio, mes, dia };
}

// "2026-11-05" -> "5 nov 2026"
export function formatearFecha(texto) {
  const { anio, mes, dia } = partes(texto);
  const mesTexto = new Date(Date.UTC(anio, mes - 1, 1)).toLocaleDateString('es-CO', {
    month: 'short',
    timeZone: 'UTC'
  });

  return `${dia} ${mesTexto.replace('.', '')} ${anio}`;
}

// Etiqueta corta para el eje del gráfico: "05/11" por día, "nov 26" por mes
export function etiquetaPeriodo(periodo, agrupacion) {
  if (agrupacion === 'dia') {
    const { mes, dia } = partes(periodo);
    return `${String(dia).padStart(2, '0')}/${String(mes).padStart(2, '0')}`;
  }

  const [anio, mes] = periodo.split('-').map(Number);
  const mesTexto = new Date(Date.UTC(anio, mes - 1, 1)).toLocaleDateString('es-CO', {
    month: 'short',
    year: '2-digit',
    timeZone: 'UTC'
  });

  return mesTexto.replace('.', '');
}