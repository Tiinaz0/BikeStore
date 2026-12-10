import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, AlertTriangle, CheckCircle2, FileSpreadsheet, FileText, PackageX } from 'lucide-react';
import Navbar from '../components/navbar';
import GraficoVentas from '../components/GraficoVentas';
import { getCategorias } from '../services/categorias.service';
import { descargarInforme, getDashboard } from '../services/dashboard.service';
import { formatearFecha, rangoEsteAnio, rangoEsteMes, rangoUltimosDias } from '../utils/fechas';
import { guardarArchivo, nombreInforme } from '../utils/descargas';
import { formatPrecio } from '../utils/format';

const PRESETS = [
  { texto: 'Últimos 7 días', rango: () => rangoUltimosDias(7) },
  { texto: 'Últimos 30 días', rango: () => rangoUltimosDias(30) },
  { texto: 'Este mes', rango: rangoEsteMes },
  { texto: 'Este año', rango: rangoEsteAnio }
];

export default function DashboardPage() {
  const [filtros, setFiltros] = useState(() => ({ ...rangoUltimosDias(30), categoria: '' }));
  const [categorias, setCategorias] = useState([]);
  const [datos, setDatos] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [exportando, setExportando] = useState('');
  const [aviso, setAviso] = useState('');

  // Problema con las fechas elegidas (se avisa sin molestar al servidor)
  const problemaFechas = !filtros.desde || !filtros.hasta
    ? 'Elige la fecha inicial y la final.'
    : filtros.desde > filtros.hasta
      ? 'La fecha inicial no puede ser posterior a la final.'
      : '';

  useEffect(() => {
    getCategorias()
      .then((result) => setCategorias(result.data))
      .catch((err) => setError(err.message));
  }, []);

  useEffect(() => {
    if (problemaFechas) return;

    let cancelado = false;
    setLoading(true);

    getDashboard(filtros)
      .then((result) => {
        if (cancelado) return;

        setDatos(result.data);
        setError('');
      })
      .catch((err) => {
        if (!cancelado) setError(err.message);
      })
      .finally(() => {
        if (!cancelado) setLoading(false);
      });

    return () => {
      cancelado = true;
    };
  }, [filtros, problemaFechas]);

  function changeFiltro(event) {
    setFiltros({ ...filtros, [event.target.name]: event.target.value });
  }
  // Descarga el informe con los mismos filtros que se están viendo
  async function exportar(formato) {
    setExportando(formato);
    setError('');
    setAviso('');

    try {
      const extension = formato === 'excel' ? 'xlsx' : 'pdf';
      const categoria = categorias.find((fila) => String(fila.id_categoria) === String(filtros.categoria));
      const archivo = await descargarInforme(formato, filtros);

      guardarArchivo(archivo, nombreInforme({ ...filtros, categoria: categoria?.nombre }, extension));
      setAviso(`El informe en ${formato === 'excel' ? 'Excel' : 'PDF'} se descargó correctamente.`);
    } catch (err) {
      setError(err.message);
    } finally {
      setExportando('');
    }
  }

  const sinExportar = Boolean(problemaFechas || loading || exportando);

  const maxCategoria = datos ? Math.max(...datos.por_categoria.map((fila) => fila.ventas), 0) : 0;
  const alertas = datos?.alertas;

  return (
    <>
      <Navbar />

      <main className="container">
        <header className="page-header">
          <h1>Panel de control</h1>
          <p>Ventas, pedidos y alertas de inventario de la tienda.</p>
        </header>

        <section className="card dashboard-filtros">
          <div className="dashboard-campos">
            <label className="form-field">
              <span>Desde</span>
              <input type="date" name="desde" value={filtros.desde} max={filtros.hasta || undefined} onChange={changeFiltro} />
            </label>

            <label className="form-field">
              <span>Hasta</span>
              <input type="date" name="hasta" value={filtros.hasta} min={filtros.desde || undefined} onChange={changeFiltro} />
            </label>

            <label className="form-field">
              <span>Categoría</span>
              <select name="categoria" value={filtros.categoria} onChange={changeFiltro}>
                <option value="">Todas las categorías</option>
                {categorias.map((categoria) => (
                  <option key={categoria.id_categoria} value={categoria.id_categoria}>
                    {categoria.nombre}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="presets">
            {PRESETS.map((preset) => (
              <button
                key={preset.texto}
                type="button"
                className="secondary"
                onClick={() => setFiltros({ ...filtros, ...preset.rango() })}
              >
                {preset.texto}
              </button>
            ))}
          </div>
        </section>

        <div className="exportar">
          <button type="button" className="secondary" disabled={sinExportar} onClick={() => exportar('excel')}>
            <FileSpreadsheet size={16} />
            {exportando === 'excel' ? 'Generando...' : 'Exportar Excel'}
          </button>

          <button type="button" className="secondary" disabled={sinExportar} onClick={() => exportar('pdf')}>
            <FileText size={16} />
            {exportando === 'pdf' ? 'Generando...' : 'Exportar PDF'}
          </button>
        </div>

        {aviso && (
          <p className="notice" role="status">
            <CheckCircle2 size={16} />
            {aviso}
          </p>
        )} 
        
        {problemaFechas && (
          <p className="error">
            <AlertCircle size={16} />
            {problemaFechas}
          </p>
        )}

        {error && (
          <p className="error">
            <AlertCircle size={16} />
            {error}
          </p>
        )}

        {loading && !datos && <p className="loading">Cargando panel...</p>}

        {datos && (
          <>
            <p className="field-hint dashboard-periodo">
              Del {formatearFecha(datos.periodo.desde)} al {formatearFecha(datos.periodo.hasta)}
              {datos.periodo.categoria && ` · Categoría: ${datos.periodo.categoria.nombre}`}
              {' · '}Solo pedidos pagados
              {loading && ' · Actualizando...'}
            </p>

            <section className="kpi-grid">
              <article className="card kpi">
                <span>Ventas totales</span>
                <strong className="kpi-valor">{formatPrecio(datos.resumen.ventas_totales)}</strong>
              </article>

              <article className="card kpi">
                <span>Pedidos</span>
                <strong className="kpi-valor">{datos.resumen.cantidad_pedidos}</strong>
              </article>

              <article className="card kpi">
                <span>Unidades vendidas</span>
                <strong className="kpi-valor">{datos.resumen.unidades_vendidas}</strong>
              </article>

              <article className="card kpi">
                <span>Ticket promedio</span>
                <strong className="kpi-valor">{formatPrecio(datos.resumen.ticket_promedio)}</strong>
              </article>
            </section>

            <section className="card">
              <h2>Ventas por {datos.periodo.agrupacion === 'dia' ? 'día' : 'mes'}</h2>
              <GraficoVentas serie={datos.serie} agrupacion={datos.periodo.agrupacion} />
            </section>

            <div className="dashboard-columnas">
              <section className="card">
                <h2>Productos más vendidos</h2>

                {datos.mas_vendidos.length ? (
                  <div className="table-wrap">
                    <table>
                      <thead>
                        <tr>
                          <th>#</th>
                          <th>Producto</th>
                          <th>Categoría</th>
                          <th className="num">Unidades</th>
                          <th className="num">Ventas</th>
                        </tr>
                      </thead>
                      <tbody>
                        {datos.mas_vendidos.map((producto, indice) => (
                          <tr key={producto.id_producto}>
                            <td>{indice + 1}</td>
                            <td><strong>{producto.nombre}</strong></td>
                            <td>{producto.categoria}</td>
                            <td className="num">{producto.unidades}</td>
                            <td className="num">{formatPrecio(producto.ventas)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p className="grafico-vacio">Aún no hay productos vendidos en este período.</p>
                )}
              </section>

              <div className="dashboard-lado">
                <section className="card">
                  <h2>Ventas por categoría</h2>

                  {datos.por_categoria.length ? (
                    <ul className="categoria-lista">
                      {datos.por_categoria.map((fila) => (
                        <li key={fila.id_categoria}>
                          <div className="categoria-linea">
                            <span>{fila.categoria}</span>
                            <strong>{formatPrecio(fila.ventas)}</strong>
                          </div>
                          <div className="categoria-barra">
                            <div style={{ width: `${maxCategoria ? (fila.ventas / maxCategoria) * 100 : 0}%` }} />
                          </div>
                          <small>
                            {fila.unidades} {fila.unidades === 1 ? 'unidad' : 'unidades'} · {fila.pedidos}{' '}
                            {fila.pedidos === 1 ? 'pedido' : 'pedidos'}
                          </small>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="grafico-vacio">Sin ventas en este período.</p>
                  )}
                </section>

                <section className="card alertas">
                  <h2>Alertas de inventario</h2>

                  {alertas.agotados === 0 && alertas.stock_bajo === 0 ? (
                    <p className="alerta-ok">
                      <CheckCircle2 size={16} />
                      Todos los productos activos tienen existencias suficientes.
                    </p>
                  ) : (
                    <>
                      <div className="alertas-resumen">
                        <span className="badge badge-off">
                          <PackageX size={12} /> {alertas.agotados} {alertas.agotados === 1 ? 'agotado' : 'agotados'}
                        </span>
                        <span className="badge badge-alerta">
                          <AlertTriangle size={12} /> {alertas.stock_bajo} con stock bajo (≤ {alertas.umbral_stock_bajo})
                        </span>
                      </div>

                      <ul className="alertas-lista">
                        {alertas.productos.map((producto) => (
                          <li key={producto.id_producto}>
                            <span>
                              {producto.nombre} <small>({producto.categoria})</small>
                            </span>
                            <strong className={producto.stock === 0 ? 'stock-agotado' : 'stock-bajo'}>
                              {producto.stock === 0
                                ? 'Agotado'
                                : `${producto.stock} ${producto.stock === 1 ? 'unidad' : 'unidades'}`}
                            </strong>
                          </li>
                        ))}
                      </ul>

                      <Link to="/admin/productos">Gestionar productos</Link>
                    </>
                  )}
                </section>
              </div>
            </div>
          </>
        )}
      </main>
    </>
  );
}