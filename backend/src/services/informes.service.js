const ExcelJS = require('exceljs');
const PDFDocument = require('pdfkit');

// Colores de la marca
const AZUL = '#1d4ed8';
const TEAL = '#0d9488';
const GRIS = '#6b7280';
const GRIS_CLARO = '#f3f4f6';
const TEXTO = '#111827';

const formatoPesos = new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    maximumFractionDigits: 0
});

// Muestra un valor como pesos colombianos, por ejemplo "$ 1.500.000"
function pesos(valor) {
    return formatoPesos.format(valor).replace(/\u00a0/g, ' ');
}

function parteFecha(texto) {
    const [anio, mes, dia] = texto.split('-').map(Number);
    return new Date(Date.UTC(anio, mes - 1, dia || 1));
}

// "2026-11-05" -> "5 de noviembre de 2026"
function fechaLarga(texto) {
    return parteFecha(texto).toLocaleDateString('es-CO', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        timeZone: 'UTC'
    });
}

// "2026-11-05" -> "05/11/2026"; "2026-11" -> "nov 2026"
function etiquetaPeriodo(periodo, agrupacion) {
    if (agrupacion === 'dia') {
        const [anio, mes, dia] = periodo.split('-');
        return `${dia}/${mes}/${anio}`;
    }

    return parteFecha(periodo)
        .toLocaleDateString('es-CO', { month: 'short', year: 'numeric', timeZone: 'UTC' })
        .replace('.', '');
}

function ahoraTexto() {
    return new Date().toLocaleString('es-CO', { dateStyle: 'long', timeStyle: 'short' });
}

function nombreCategoria(datos) {
    return datos.periodo.categoria ? datos.periodo.categoria.nombre : 'Todas las categorías';
}

function rotuloPeriodo(datos) {
    return datos.periodo.agrupacion === 'dia' ? 'día' : 'mes';
}

// ---------------------------------------------------------------- Excel

function estiloEncabezado(fila) {
    fila.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    fila.alignment = { vertical: 'middle' };
    fila.eachCell((celda) => {
        celda.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1D4ED8' } };
    });
}

const FORMATO_PESOS_EXCEL = '"$"#,##0';

// Agrega una hoja con una tabla: encabezado, filas y (opcional) fila de totales
function agregarTabla(libro, nombre, columnas, filas, totales) {
    const hoja = libro.addWorksheet(nombre);

    hoja.columns = columnas.map((columna) => ({
        header: columna.titulo,
        key: columna.clave,
        width: columna.ancho
    }));

    estiloEncabezado(hoja.getRow(1));
    hoja.views = [{ state: 'frozen', ySplit: 1 }];

    filas.forEach((fila) => hoja.addRow(fila));

    columnas.forEach((columna, indice) => {
        if (columna.formato) hoja.getColumn(indice + 1).numFmt = columna.formato;
        if (columna.alinear) hoja.getColumn(indice + 1).alignment = { horizontal: columna.alinear };
    });

    // El encabezado conserva su propia alineación
    hoja.getRow(1).alignment = { vertical: 'middle', horizontal: 'left' };

    if (totales) {
        const fila = hoja.addRow(totales);
        fila.font = { bold: true };
        fila.eachCell((celda) => {
            celda.border = { top: { style: 'thin' } };
        });
    }

    return hoja;
}

async function generarExcel(datos) {
    const libro = new ExcelJS.Workbook();
    libro.creator = 'BikeStore';
    libro.created = new Date();

    // --- Hoja 1: resumen
    const resumen = libro.addWorksheet('Resumen');
    resumen.columns = [{ width: 30 }, { width: 38 }];

    resumen.addRow(['Informe de ventas - BikeStore']).font = { bold: true, size: 16, color: { argb: 'FF1D4ED8' } };
    resumen.addRow([]);
    resumen.addRow(['Período', `${fechaLarga(datos.periodo.desde)} al ${fechaLarga(datos.periodo.hasta)}`]);
    resumen.addRow(['Categoría', nombreCategoria(datos)]);
    resumen.addRow(['Incluye', 'Solo pedidos pagados']);
    resumen.addRow(['Generado el', ahoraTexto()]);
    resumen.addRow([]);

    const encabezadoIndicadores = resumen.addRow(['Indicador', 'Valor']);
    estiloEncabezado(encabezadoIndicadores);

    const indicadores = [
        ['Ventas totales', datos.resumen.ventas_totales, FORMATO_PESOS_EXCEL],
        ['Cantidad de pedidos', datos.resumen.cantidad_pedidos, '#,##0'],
        ['Unidades vendidas', datos.resumen.unidades_vendidas, '#,##0'],
        ['Ticket promedio', datos.resumen.ticket_promedio, FORMATO_PESOS_EXCEL]
    ];

    indicadores.forEach(([nombre, valor, formato]) => {
        const fila = resumen.addRow([nombre, valor]);
        fila.getCell(2).numFmt = formato;
        fila.getCell(2).alignment = { horizontal: 'right' };
    });

    ['A3', 'A4', 'A5', 'A6'].forEach((celda) => {
        resumen.getCell(celda).font = { bold: true };
    });

    // --- Hoja 2: ventas por día o por mes
    const totalVentas = datos.serie.reduce((suma, punto) => suma + punto.ventas, 0);
    const totalPedidos = datos.serie.reduce((suma, punto) => suma + punto.pedidos, 0);

    agregarTabla(
        libro,
        `Ventas por ${rotuloPeriodo(datos)}`,
        [
            { titulo: datos.periodo.agrupacion === 'dia' ? 'Día' : 'Mes', clave: 'periodo', ancho: 18 },
            { titulo: 'Ventas', clave: 'ventas', ancho: 20, formato: FORMATO_PESOS_EXCEL },
            { titulo: 'Pedidos', clave: 'pedidos', ancho: 12, formato: '#,##0' }
        ],
        datos.serie.map((punto) => ({
            periodo: etiquetaPeriodo(punto.periodo, datos.periodo.agrupacion),
            ventas: punto.ventas,
            pedidos: punto.pedidos
        })),
        { periodo: 'Total', ventas: totalVentas, pedidos: totalPedidos }
    );

    // --- Hoja 3: productos más vendidos
    agregarTabla(
        libro,
        'Más vendidos',
        [
            { titulo: '#', clave: 'posicion', ancho: 6 },
            { titulo: 'Producto', clave: 'nombre', ancho: 40 },
            { titulo: 'Categoría', clave: 'categoria', ancho: 24 },
            { titulo: 'Unidades', clave: 'unidades', ancho: 12, formato: '#,##0' },
            { titulo: 'Ventas', clave: 'ventas', ancho: 20, formato: FORMATO_PESOS_EXCEL }
        ],
        datos.mas_vendidos.map((producto, indice) => ({ posicion: indice + 1, ...producto }))
    );

    // --- Hoja 4: ventas por categoría
    agregarTabla(
        libro,
        'Por categoría',
        [
            { titulo: 'Categoría', clave: 'categoria', ancho: 28 },
            { titulo: 'Unidades', clave: 'unidades', ancho: 12, formato: '#,##0' },
            { titulo: 'Ventas', clave: 'ventas', ancho: 20, formato: FORMATO_PESOS_EXCEL },
            { titulo: 'Pedidos', clave: 'pedidos', ancho: 12, formato: '#,##0' }
        ],
        datos.por_categoria
    );

    // --- Hoja 5: alertas de inventario (estado de hoy)
    const alertas = agregarTabla(
        libro,
        'Alertas de inventario',
        [
            { titulo: 'Producto', clave: 'nombre', ancho: 40 },
            { titulo: 'Categoría', clave: 'categoria', ancho: 24 },
            { titulo: 'Existencias', clave: 'stock', ancho: 14, formato: '#,##0' },
            { titulo: 'Estado', clave: 'estado', ancho: 16 }
        ],
        datos.alertas.productos.map((producto) => ({
            ...producto,
            estado: producto.stock === 0 ? 'Agotado' : 'Stock bajo'
        }))
    );

    alertas.addRow([]);
    alertas.addRow([
        `Agotados: ${datos.alertas.agotados} | Stock bajo (${datos.alertas.umbral_stock_bajo} o menos): ${datos.alertas.stock_bajo}`
    ]).font = { italic: true, color: { argb: 'FF6B7280' } };
    alertas.addRow(['Las alertas muestran el inventario de hoy, sin importar el período elegido.']).font = {
        italic: true,
        color: { argb: 'FF6B7280' }
    };

    return Buffer.from(await libro.xlsx.writeBuffer());
}

// ------------------------------------------------------------------ PDF

// El PDF usa la fuente estándar Helvetica, que solo conoce caracteres latinos (con tildes y ñ).
// Cualquier otro símbolo (por ejemplo un emoji en el nombre de un producto) se cambia por "?".
function limpiar(texto) {
    return String(texto ?? '').replace(
        /[^\u0020-\u007E\u00A0-\u00FF\u2013\u2014\u2018\u2019\u201C\u201D\u2022]/g,
        '?'
    );
}

// Recorta el texto con "..." para que quepa en el ancho de la celda
function ajustar(doc, texto, ancho) {
    let resultado = limpiar(texto);

    if (doc.widthOfString(resultado) <= ancho) return resultado;

    while (resultado.length > 1 && doc.widthOfString(`${resultado}...`) > ancho) {
        resultado = resultado.slice(0, -1);
    }

    return `${resultado}...`;
}

const ALTO_FILA = 18;
const RESERVA_PIE = 36;

function limiteInferior(doc) {
    return doc.page.height - doc.page.margins.bottom - RESERVA_PIE;
}

// Si no queda espacio para lo que sigue, pasa a una página nueva
function asegurarEspacio(doc, altura) {
    if (doc.y + altura > limiteInferior(doc)) doc.addPage();
}

function tituloSeccion(doc, texto) {
    asegurarEspacio(doc, 60);
    doc.x = doc.page.margins.left;
    doc.moveDown(0.8);
    doc.font('Helvetica-Bold').fontSize(13).fillColor(AZUL).text(limpiar(texto), doc.page.margins.left, doc.y);
    doc.moveDown(0.4);
}

function notaSeccion(doc, texto) {
    doc.font('Helvetica').fontSize(9).fillColor(GRIS).text(limpiar(texto), doc.page.margins.left, doc.y);
    doc.moveDown(0.4);
}

// Tabla que continúa en otra página (repitiendo el encabezado) cuando no cabe
function dibujarTabla(doc, columnas, filas) {
    const izquierda = doc.page.margins.left;
    const anchoTotal = columnas.reduce((suma, columna) => suma + columna.ancho, 0);

    function dibujarEncabezado() {
        const y = doc.y;
        doc.rect(izquierda, y, anchoTotal, ALTO_FILA).fill(AZUL);

        let x = izquierda;
        columnas.forEach((columna) => {
            doc.font('Helvetica-Bold').fontSize(9).fillColor('#ffffff');
            doc.text(ajustar(doc, columna.titulo, columna.ancho - 10), x + 5, y + 5, {
                width: columna.ancho - 10,
                align: columna.alinear || 'left',
                lineBreak: false
            });
            x += columna.ancho;
        });

        doc.y = y + ALTO_FILA;
    }

    asegurarEspacio(doc, ALTO_FILA * 2);
    dibujarEncabezado();

    filas.forEach((fila, indice) => {
        if (doc.y + ALTO_FILA > limiteInferior(doc)) {
            doc.addPage();
            dibujarEncabezado();
        }

        const y = doc.y;
        if (indice % 2 === 0) doc.rect(izquierda, y, anchoTotal, ALTO_FILA).fill(GRIS_CLARO);

        let x = izquierda;
        columnas.forEach((columna) => {
            const negrita = columna.negrita ? 'Helvetica-Bold' : 'Helvetica';
            doc.font(negrita).fontSize(9).fillColor(TEXTO);
            doc.text(ajustar(doc, fila[columna.clave], columna.ancho - 10), x + 5, y + 5, {
                width: columna.ancho - 10,
                align: columna.alinear || 'left',
                lineBreak: false
            });
            x += columna.ancho;
        });

        doc.y = y + ALTO_FILA;
    });

    doc.x = izquierda;
    doc.moveDown(0.5);
}

function dibujarIndicadores(doc, datos) {
    const izquierda = doc.page.margins.left;
    const ancho = doc.page.width - doc.page.margins.left - doc.page.margins.right;
    const separacion = 10;
    const anchoCaja = (ancho - separacion * 3) / 4;
    const y = doc.y;

    const indicadores = [
        ['Ventas totales', pesos(datos.resumen.ventas_totales)],
        ['Pedidos', String(datos.resumen.cantidad_pedidos)],
        ['Unidades vendidas', String(datos.resumen.unidades_vendidas)],
        ['Ticket promedio', pesos(datos.resumen.ticket_promedio)]
    ];

    indicadores.forEach(([rotulo, valor], indice) => {
        const x = izquierda + indice * (anchoCaja + separacion);
        doc.roundedRect(x, y, anchoCaja, 52, 6).fill(GRIS_CLARO);
        doc.font('Helvetica').fontSize(8).fillColor(GRIS).text(rotulo, x + 10, y + 10, { width: anchoCaja - 20, lineBreak: false });
        doc.font('Helvetica-Bold').fontSize(13).fillColor(AZUL).text(ajustar(doc, valor, anchoCaja - 20), x + 10, y + 28, {
            width: anchoCaja - 20,
            lineBreak: false
        });
    });

    doc.y = y + 52;
    doc.x = izquierda;
}

function dibujarGrafico(doc, datos) {
    const izquierda = doc.page.margins.left;
    const ancho = doc.page.width - doc.page.margins.left - doc.page.margins.right;
    const alto = 110;
    const serie = datos.serie;
    const maximo = Math.max(...serie.map((punto) => punto.ventas), 0);

    if (!maximo) {
        notaSeccion(doc, 'No hay ventas en este período.');
        return;
    }

    asegurarEspacio(doc, alto + 30);

    const y = doc.y + 4;
    const separacion = 2;
    const anchoBarra = (ancho - separacion * (serie.length - 1)) / serie.length;

    serie.forEach((punto, indice) => {
        const altoBarra = punto.ventas ? Math.max((punto.ventas / maximo) * alto, 2) : 0;
        doc.rect(izquierda + indice * (anchoBarra + separacion), y + alto - altoBarra, anchoBarra, altoBarra).fill(AZUL);
    });

    doc.moveTo(izquierda, y + alto).lineTo(izquierda + ancho, y + alto).lineWidth(0.5).strokeColor(GRIS).stroke();

    // Se rotulan solo algunas barras para que las etiquetas no se amontonen
    const salto = Math.max(1, Math.ceil(serie.length / 8));
    doc.font('Helvetica').fontSize(7).fillColor(GRIS);
    serie.forEach((punto, indice) => {
        if (indice % salto !== 0) return;

        const etiqueta = etiquetaPeriodo(punto.periodo, datos.periodo.agrupacion);
        doc.text(etiqueta, izquierda + indice * (anchoBarra + separacion) - 8, y + alto + 4, {
            width: Math.max(anchoBarra, 36) + 8,
            lineBreak: false
        });
    });

    doc.y = y + alto + 22;
    doc.x = izquierda;
}

function generarPdf(datos) {
    return new Promise((resolve, reject) => {
        const doc = new PDFDocument({
            size: 'A4',
            margin: 40,
            bufferPages: true,
            info: { Title: 'Informe de ventas - BikeStore', Author: 'BikeStore' }
        });

        const partes = [];
        doc.on('data', (parte) => partes.push(parte));
        doc.on('end', () => resolve(Buffer.concat(partes)));
        doc.on('error', reject);

        try {
            const izquierda = doc.page.margins.left;

            // Encabezado
            doc.font('Helvetica-Bold').fontSize(20).fillColor(AZUL).text('Informe de ventas', izquierda, 40);
            doc.font('Helvetica-Bold').fontSize(11).fillColor(TEAL).text('BikeStore', izquierda, doc.y);
            doc.moveDown(0.6);

            doc.font('Helvetica').fontSize(10).fillColor(TEXTO);
            doc.text(`Período: ${fechaLarga(datos.periodo.desde)} al ${fechaLarga(datos.periodo.hasta)}`, izquierda, doc.y);
            doc.text(`Categoría: ${limpiar(nombreCategoria(datos))}`, izquierda, doc.y);
            doc.fillColor(GRIS).text(`Solo pedidos pagados · Generado el ${ahoraTexto()}`, izquierda, doc.y);
            doc.moveDown(1);

            dibujarIndicadores(doc, datos);

            tituloSeccion(doc, `Ventas por ${rotuloPeriodo(datos)}`);
            dibujarGrafico(doc, datos);

            tituloSeccion(doc, 'Productos más vendidos');
            if (datos.mas_vendidos.length) {
                dibujarTabla(
                    doc,
                    [
                        { titulo: '#', clave: 'posicion', ancho: 28 },
                        { titulo: 'Producto', clave: 'nombre', ancho: 200, negrita: true },
                        { titulo: 'Categoría', clave: 'categoria', ancho: 117 },
                        { titulo: 'Unidades', clave: 'unidades', ancho: 60, alinear: 'right' },
                        { titulo: 'Ventas', clave: 'ventas', ancho: 110, alinear: 'right' }
                    ],
                    datos.mas_vendidos.map((producto, indice) => ({
                        posicion: indice + 1,
                        nombre: producto.nombre,
                        categoria: producto.categoria,
                        unidades: producto.unidades,
                        ventas: pesos(producto.ventas)
                    }))
                );
            } else {
                notaSeccion(doc, 'Aún no hay productos vendidos en este período.');
            }

            tituloSeccion(doc, 'Ventas por categoría');
            if (datos.por_categoria.length) {
                dibujarTabla(
                    doc,
                    [
                        { titulo: 'Categoría', clave: 'categoria', ancho: 215, negrita: true },
                        { titulo: 'Unidades', clave: 'unidades', ancho: 80, alinear: 'right' },
                        { titulo: 'Pedidos', clave: 'pedidos', ancho: 80, alinear: 'right' },
                        { titulo: 'Ventas', clave: 'ventas', ancho: 140, alinear: 'right' }
                    ],
                    datos.por_categoria.map((fila) => ({ ...fila, ventas: pesos(fila.ventas) }))
                );
            } else {
                notaSeccion(doc, 'Sin ventas en este período.');
            }

            tituloSeccion(doc, 'Alertas de inventario');
            notaSeccion(
                doc,
                `Estado de hoy (no depende del período). Agotados: ${datos.alertas.agotados} · ` +
                    `Stock bajo (${datos.alertas.umbral_stock_bajo} o menos): ${datos.alertas.stock_bajo}`
            );
            if (datos.alertas.productos.length) {
                dibujarTabla(
                    doc,
                    [
                        { titulo: 'Producto', clave: 'nombre', ancho: 230, negrita: true },
                        { titulo: 'Categoría', clave: 'categoria', ancho: 140 },
                        { titulo: 'Existencias', clave: 'stock', ancho: 70, alinear: 'right' },
                        { titulo: 'Estado', clave: 'estado', ancho: 75 }
                    ],
                    datos.alertas.productos.map((producto) => ({
                        ...producto,
                        estado: producto.stock === 0 ? 'Agotado' : 'Stock bajo'
                    }))
                );
            } else {
                notaSeccion(doc, 'Todos los productos activos tienen existencias suficientes.');
            }

            // Pie de página con el número de página en todas las hojas
            const paginas = doc.bufferedPageRange();
            for (let i = paginas.start; i < paginas.start + paginas.count; i++) {
                doc.switchToPage(i);

                // Se quita el margen inferior para poder escribir en esa franja sin crear otra página
                const margenInferior = doc.page.margins.bottom;
                doc.page.margins.bottom = 0;

                doc.font('Helvetica').fontSize(8).fillColor(GRIS);
                doc.text('BikeStore · Informe de ventas', izquierda, doc.page.height - 30, {
                    width: 250,
                    lineBreak: false
                });
                doc.text(`Página ${i + 1} de ${paginas.count}`, doc.page.width - 40 - 150, doc.page.height - 30, {
                    width: 150,
                    align: 'right',
                    lineBreak: false
                });

                doc.page.margins.bottom = margenInferior;
            }

            doc.end();
        } catch (error) {
            reject(error);
        }
    });
}

module.exports = { generarExcel, generarPdf };