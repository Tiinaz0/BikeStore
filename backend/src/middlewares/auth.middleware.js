const jwt = require('jsonwebtoken');
const env = require('../config/env');
const authService = require('../services/auth.service');

async function authenticate(req, res, next) {
    const header = req.headers.authorization;

    if (!header || !header.startsWith('Bearer ')) {
        return res.status(401).json({
            ok: false,
            message: 'Token requerido'
        });
    }

    const token = header.substring(7);
    let payload;

    try {
        payload = jwt.verify(token, env.jwt.secret);
    } catch {
        return res.status(401).json({
            ok: false,
            message: 'Token inválido o expirado'
        });
    }

    try {
        // Se consultan los datos actuales: si la cuenta se inactivó o cambió de rol,
        // el efecto es inmediato y no al vencer el token
        const user = Number.isInteger(payload.id_usuario)
            ? await authService.findActiveUserById(payload.id_usuario)
            : null;

        if (!user) {
            return res.status(401).json({
                ok: false,
                message: 'Tu sesión ya no es válida. Inicia sesión de nuevo.'
            });
        }

        req.user = user;
        next();
    } catch (error) {
        next(error);
    }
}

function authorize(...roles) {
    return (req, res, next) => {
        if (!roles.includes(req.user.rol)) {
            return res.status(403).json({
                ok: false,
                message: 'No tienes permisos para realizar esta operacion'
            });
        }
        next();
    };
}

module.exports = { authenticate, authorize };