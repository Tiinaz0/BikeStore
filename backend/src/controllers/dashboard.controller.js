const dashboardService = require('../services/dashboard.service');
const informesService = require('../services/informes.service');

const TIPO_EXCEL = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
const TIPO_PDF = 'application/pdf';

async function get(req, res, next) {
    try {
        const data = await dashboardService.getDashboard(req.query);
        res.json({ ok: true, data });
    } catch (error) {
        next(error);
    }
}

// Nombre del archivo solo con letras, números y guiones (sin tildes ni espacios)
function nombreArchivo(datos, extension) {
    const categoria = datos.periodo.categoria
        ? `_${datos.periodo.categoria.nombre
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-|-$/g, '')}`
        : '';

    return `informe-ventas_${datos.periodo.desde}_${datos.periodo.hasta}${categoria}.${extension}`;
}

function enviarArchivo(res, buffer, tipo, nombre) {
    res.set({
        'Content-Type': tipo,
        'Content-Disposition': `attachment; filename="${nombre}"`,
        'Content-Length': buffer.length,
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff'
    });

    res.send(buffer);
}

// Los informes usan exactamente los mismos filtros (y las mismas validaciones) que el panel
async function exportExcel(req, res, next) {
    try {
        const datos = await dashboardService.getDashboard(req.query);
        const buffer = await informesService.generarExcel(datos);

        enviarArchivo(res, buffer, TIPO_EXCEL, nombreArchivo(datos, 'xlsx'));
    } catch (error) {
        next(error);
    }
}

async function exportPdf(req, res, next) {
    try {
        const datos = await dashboardService.getDashboard(req.query);
        const buffer = await informesService.generarPdf(datos);

        enviarArchivo(res, buffer, TIPO_PDF, nombreArchivo(datos, 'pdf'));
    } catch (error) {
        next(error);
    }
}

module.exports = { get, exportExcel, exportPdf };