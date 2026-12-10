const pedidosService = require('../services/pedidos.service');

async function create(req, res, next) {
    try {
        const data = await pedidosService.createPedido(req.user.id_usuario, req.body);

        res.status(201).json({
            ok: true,
            message: 'Pago aprobado. Tu pedido fue registrado.',
            data
        });
    } catch (error) {
        next(error);
    }
}

async function getById(req, res, next) {
    try {
        const data = await pedidosService.getPedido(req.user.id_usuario, req.params.id);
        res.json({ ok: true, data });
    } catch (error) {
        next(error);
    }
}

module.exports = { create, getById };