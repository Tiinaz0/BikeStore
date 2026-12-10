const pool = require('../config/db');
const AppError = require('../utils/AppError');

// Productos con esta cantidad o menos (y más de 0) se avisan como "stock bajo"
const STOCK_BAJO = 5;
const MAX_DIAS = 366;
// Hasta este número de días el gráfico va por día; si el período es más largo, va por mes
const DIAS_AGRUPAR_POR_DIA = 45;
const MS_POR_DIA = 24 * 60 * 60 * 1000;

function esVacio(valor) {
    return valor === undefined || valor === null || String(valor).trim() === '';
}

// Convierte "2026-11-05" en una fecha (en UTC, para que la zona horaria no la mueva de día)
function parsearFecha(texto, nombre) {
    const mensaje = `La fecha ${nombre} no es válida (usa el formato AAAA-MM-DD)`;
    const coincidencia = /^(\d{4})-(\d{2})-(\d{2})$/.exec(texto);

    if (!coincidencia) throw new AppError(mensaje, 400);

    const [anio, mes, dia] = coincidencia.slice(1).map(Number);
    const fecha = new Date(Date.UTC(anio, mes - 1, dia));

    // Si el día no existe (por ejemplo 2026-02-31), JavaScript lo corrige: eso se rechaza
    if (fecha.getUTCFullYear() !== anio || fecha.getUTCMonth() !== mes - 1 || fecha.getUTCDate() !== dia) {
        throw new AppError(mensaje, 400);
    }

    return fecha;
}

function formatearFecha(fecha) {
    return fecha.toISOString().slice(0, 10);
}

// Valida los filtros. Si no se indican fechas, se usan los últimos 30 días.
async function resolverFiltros({ desde, hasta, categoria } = {}) {
    const hoy = new Date();
    const hastaFecha = esVacio(hasta)
        ? new Date(Date.UTC(hoy.getFullYear(), hoy.getMonth(), hoy.getDate()))
        : parsearFecha(String(hasta), 'final');

    const desdeFecha = esVacio(desde)
        ? new Date(hastaFecha.getTime() - 29 * MS_POR_DIA)
        : parsearFecha(String(desde), 'inicial');

    if (desdeFecha > hastaFecha) {
        throw new AppError('La fecha inicial no puede ser posterior a la final', 400);
    }

    const dias = Math.round((hastaFecha - desdeFecha) / MS_POR_DIA) + 1;
    if (dias > MAX_DIAS) {
        throw new AppError(`El período no puede superar ${MAX_DIAS} días`, 400);
    }

    let categoriaInfo = null;
    if (!esVacio(categoria)) {
        const idCategoria = Number(categoria);
        if (!Number.isInteger(idCategoria) || idCategoria <= 0) {
            throw new AppError('La categoría del filtro no es válida', 400);
        }

        const [filas] = await pool.execute(
            'SELECT id_categoria, nombre FROM categorias WHERE id_categoria = ?',
            [idCategoria]
        );
        if (!filas.length) throw new AppError('La categoría no existe', 400);

        categoriaInfo = filas[0];
    }

    return {
        desde: formatearFecha(desdeFecha),
        hasta: formatearFecha(hastaFecha),
        desdeFecha,
        hastaFecha,
        dias,
        categoria: categoriaInfo
    };
}

// Completa con ceros los días (o meses) sin ventas, para que el gráfico no tenga huecos
function completarSerie(filas, filtros, agrupacion) {
    const porPeriodo = new Map(filas.map((fila) => [fila.periodo, fila]));
    const serie = [];

    if (agrupacion === 'dia') {
        for (let t = filtros.desdeFecha.getTime(); t <= filtros.hastaFecha.getTime(); t += MS_POR_DIA) {
            const periodo = formatearFecha(new Date(t));
            const fila = porPeriodo.get(periodo);
            serie.push({
                periodo,
                ventas: fila ? Number(fila.ventas) : 0,
                pedidos: fila ? Number(fila.pedidos) : 0
            });
        }
        return serie;
    }

    let anio = filtros.desdeFecha.getUTCFullYear();
    let mes = filtros.desdeFecha.getUTCMonth();
    const anioFin = filtros.hastaFecha.getUTCFullYear();
    const mesFin = filtros.hastaFecha.getUTCMonth();

    while (anio < anioFin || (anio === anioFin && mes <= mesFin)) {
        const periodo = `${anio}-${String(mes + 1).padStart(2, '0')}`;
        const fila = porPeriodo.get(periodo);
        serie.push({
            periodo,
            ventas: fila ? Number(fila.ventas) : 0,
            pedidos: fila ? Number(fila.pedidos) : 0
        });

        mes += 1;
        if (mes > 11) {
            mes = 0;
            anio += 1;
        }
    }

    return serie;
}

// Reúne todas las métricas del tablero. También la usarán los informes exportables.
async function getDashboard(parametros = {}) {
    const filtros = await resolverFiltros(parametros);
    const agrupacion = filtros.dias <= DIAS_AGRUPAR_POR_DIA ? 'dia' : 'mes';

    // Solo cuentan los pedidos pagados. La fecha final incluye TODO ese día.
    const condiciones = [
        "p.estado = 'pagado'",
        'p.created_at >= ?',
        'p.created_at < DATE_ADD(?, INTERVAL 1 DAY)'
    ];
    const params = [filtros.desde, filtros.hasta];

    if (filtros.categoria) {
        condiciones.push('pr.id_categoria = ?');
        params.push(filtros.categoria.id_categoria);
    }

    const base = `
        FROM pedidos p
        JOIN detalle_pedido d ON d.id_pedido = p.id_pedido
        JOIN productos pr ON pr.id_producto = d.id_producto
        JOIN categorias c ON c.id_categoria = pr.id_categoria
        WHERE ${condiciones.join(' AND ')}
    `;

    const [[resumenFila]] = await pool.execute(
        `SELECT COALESCE(SUM(d.subtotal), 0) AS ventas,
                COUNT(DISTINCT p.id_pedido) AS pedidos,
                COALESCE(SUM(d.cantidad), 0) AS unidades
         ${base}`,
        params
    );

    const formatoPeriodo = agrupacion === 'dia' ? '%Y-%m-%d' : '%Y-%m';
    const [serieFilas] = await pool.execute(
        `SELECT DATE_FORMAT(p.created_at, '${formatoPeriodo}') AS periodo,
                SUM(d.subtotal) AS ventas,
                COUNT(DISTINCT p.id_pedido) AS pedidos
         ${base}
         GROUP BY periodo
         ORDER BY periodo`,
        params
    );

    const [masVendidos] = await pool.execute(
        `SELECT pr.id_producto, pr.nombre, c.nombre AS categoria,
                SUM(d.cantidad) AS unidades, SUM(d.subtotal) AS ventas
         ${base}
         GROUP BY pr.id_producto, pr.nombre, c.nombre
         ORDER BY unidades DESC, ventas DESC, pr.nombre ASC
         LIMIT 10`,
        params
    );

    const [porCategoria] = await pool.execute(
        `SELECT c.id_categoria, c.nombre AS categoria,
                SUM(d.cantidad) AS unidades, SUM(d.subtotal) AS ventas,
                COUNT(DISTINCT p.id_pedido) AS pedidos
         ${base}
         GROUP BY c.id_categoria, c.nombre
         ORDER BY ventas DESC, c.nombre ASC`,
        params
    );

    // Alertas de inventario: reflejan cómo está HOY el stock (no dependen de las fechas)
    const condicionesStock = ['activo = 1'];
    const paramsStock = [];
    if (filtros.categoria) {
        condicionesStock.push('id_categoria = ?');
        paramsStock.push(filtros.categoria.id_categoria);
    }
    const whereStock = condicionesStock.join(' AND ');

    const [[conteos]] = await pool.execute(
        `SELECT COALESCE(SUM(stock = 0), 0) AS agotados,
                COALESCE(SUM(stock BETWEEN 1 AND ${STOCK_BAJO}), 0) AS stock_bajo
         FROM productos
         WHERE ${whereStock}`,
        paramsStock
    );

    const [productosEnAlerta] = await pool.execute(
        `SELECT pr.id_producto, pr.nombre, pr.stock, c.nombre AS categoria
         FROM productos pr
         JOIN categorias c ON c.id_categoria = pr.id_categoria
         WHERE pr.activo = 1 AND pr.stock <= ${STOCK_BAJO}
           ${filtros.categoria ? 'AND pr.id_categoria = ?' : ''}
         ORDER BY pr.stock ASC, pr.nombre ASC
         LIMIT 10`,
        paramsStock
    );

    const ventas = Number(resumenFila.ventas);
    const pedidos = Number(resumenFila.pedidos);

    return {
        periodo: {
            desde: filtros.desde,
            hasta: filtros.hasta,
            agrupacion,
            categoria: filtros.categoria
        },
        resumen: {
            ventas_totales: ventas,
            cantidad_pedidos: pedidos,
            unidades_vendidas: Number(resumenFila.unidades),
            ticket_promedio: pedidos ? Math.round(ventas / pedidos) : 0
        },
        serie: completarSerie(serieFilas, filtros, agrupacion),
        mas_vendidos: masVendidos.map((fila) => ({
            id_producto: fila.id_producto,
            nombre: fila.nombre,
            categoria: fila.categoria,
            unidades: Number(fila.unidades),
            ventas: Number(fila.ventas)
        })),
        por_categoria: porCategoria.map((fila) => ({
            id_categoria: fila.id_categoria,
            categoria: fila.categoria,
            unidades: Number(fila.unidades),
            ventas: Number(fila.ventas),
            pedidos: Number(fila.pedidos)
        })),
        alertas: {
            umbral_stock_bajo: STOCK_BAJO,
            agotados: Number(conteos.agotados),
            stock_bajo: Number(conteos.stock_bajo),
            productos: productosEnAlerta
        }
    };
}

module.exports = { getDashboard };