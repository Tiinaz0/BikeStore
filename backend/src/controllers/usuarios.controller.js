const usuariosService = require('../services/usuarios.service');

async function list(req, res, next) {
    try {
        const data = await usuariosService.listUsuarios(req.query);
        res.json({ ok: true, data });
    } catch (error) {
        next(error);
    }
}

async function setEstado(req, res, next) {
    try {
        const data = await usuariosService.setEstadoUsuario(
            req.user.id_usuario,
            req.params.id,
            req.body?.activo
        );

        res.json({
            ok: true,
            message: data.activo ? 'Cuenta activada' : 'Cuenta desactivada',
            data
        });
    } catch (error) {
        next(error);
    }
}

module.exports = { list, setEstado };