import { formatPrecio } from '../utils/format';
import { etiquetaPeriodo } from '../utils/fechas';

// Gráfico de barras de las ventas (hecho con HTML y CSS, sin librerías)
export default function GraficoVentas({ serie, agrupacion }) {
  const maximo = Math.max(...serie.map((punto) => punto.ventas), 0);
  const total = serie.reduce((suma, punto) => suma + punto.ventas, 0);

  if (!maximo) {
    return <p className="grafico-vacio">No hay ventas en este período.</p>;
  }

  // En períodos largos por día solo se rotulan algunas barras para que no se amontonen
  const salto = agrupacion === 'dia' ? Math.ceil(serie.length / 8) : 1;

  return (
    <div
      className="grafico"
      role="img"
      aria-label={`Ventas por ${agrupacion === 'dia' ? 'día' : 'mes'}: total ${formatPrecio(total)}`}
    >
      <div className="grafico-barras">
        {serie.map((punto) => {
          const etiqueta = etiquetaPeriodo(punto.periodo, agrupacion);
          const alto = punto.ventas ? Math.max((punto.ventas / maximo) * 100, 2) : 0;

          return (
            <div
              key={punto.periodo}
              className="grafico-columna"
              title={`${etiqueta}: ${formatPrecio(punto.ventas)} · ${punto.pedidos} ${punto.pedidos === 1 ? 'pedido' : 'pedidos'}`}
            >
              <div className="grafico-barra" style={{ height: `${alto}%` }} />
            </div>
          );
        })}
      </div>

      <div className="grafico-etiquetas" aria-hidden="true">
        {serie.map((punto, indice) => (
          <span key={punto.periodo} className="grafico-etiqueta">
            {indice % salto === 0 ? etiquetaPeriodo(punto.periodo, agrupacion) : ''}
          </span>
        ))}
      </div>
    </div>
  );
}