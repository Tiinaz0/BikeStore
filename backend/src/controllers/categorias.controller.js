const categoriasService = require('../services/categorias.service');

async function list(req, res, next) {
    try {
        const data = await categoriasService.listCategorias();
        res.json({ ok: true, data });
    } catch (error) {
        next(error);
    }
}

module.exports = { list };