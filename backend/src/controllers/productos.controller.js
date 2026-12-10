const productosService = require('../services/productos.service');

async function list(req, res, next) {
    try {
        const data = await productosService.listProductos(req.query);
        res.json({ ok: true, data });
    } catch (error) {
        next(error);
    }
}

async function getById(req, res, next) {
    try {
        const data = await productosService.getProductoById(req.params.id);
        res.json({ ok: true, data });
    } catch (error) {
        next(error);
    }
}

async function create(req, res, next) {
    try {
        const data = await productosService.createProducto(
            req.body,
            req.file?.filename
        );

        res.status(201).json({ ok: true, data });
    } catch (error) {
        next(error);
    }
}

async function update(req, res, next) {
    try {
        const data = await productosService.updateProducto(
            req.params.id,
            req.body,
            req.file?.filename
        );

        res.json({ ok: true, message: 'Producto actualizado', data });
    } catch (error) {
        next(error);
    }
}

async function setEstado(req, res, next) {
    try {
        const data = await productosService.setEstadoProducto(
            req.params.id,
            req.body?.activo
        );

        res.json({
            ok: true,
            message: data.activo ? 'Producto activado' : 'Producto inactivado',
            data
        });
    } catch (error) {
        next(error);
    }
}

// ----- Catálogo público (sin sesión) -----
async function listCatalogo(req, res, next) {
    try {
        const data = await productosService.listCatalogo(req.query);
        res.json({ ok: true, data });
    } catch (error) {
        next(error);
    }
}

async function getCatalogoById(req, res, next) {
    try {
        const data = await productosService.getProductoCatalogo(req.params.id);
        res.json({ ok: true, data });
    } catch (error) {
        next(error);
    }
}

module.exports = { list, getById, create, update, setEstado, listCatalogo, getCatalogoById };