const authService = require('../services/auth.service');
const env = require('../config/env');

async function register(req, res, next) {
    try {
        const { id_usuario } = await authService.registerUser(req.body);

        return res.status(201).json({
            ok: true,
            message: 'Usuario registrado',
            id_usuario
        });
    } catch (error) {
        next(error);
    }
}

async function login(req, res, next) {
    try {
        const { token, user } = await authService.loginUser(req.body);
        return res.json({ ok: true, token, user });
    } catch (error) {
        next(error);
    }
}

// Datos actuales del usuario con sesión iniciada
function me(req, res) {
    return res.json({ ok: true, user: req.user });
}

// Recuperación SIMULADA: en un sistema real el enlace se enviaría por correo.
// Aquí se devuelve el token (solo fuera de producción) y se muestra en la consola del servidor.
async function forgotPassword(req, res, next) {
    try {
        const resultado = await authService.requestPasswordReset(req.body?.email);

        const respuesta = {
            ok: true,
            message: 'Si el correo está registrado, se generó un enlace de recuperación.'
        };

        if (resultado && env.nodeEnv !== 'production') {
            console.log(`[Recuperación simulada] ${resultado.email} -> /restablecer?token=${resultado.token}`);
            respuesta.token_simulado = resultado.token;
        }

        return res.json(respuesta);
    } catch (error) {
        next(error);
    }
}

async function resetPassword(req, res, next) {
    try {
        await authService.resetPassword(req.body || {});

        return res.json({
            ok: true,
            message: 'Contraseña actualizada. Ya puedes iniciar sesión.'
        });
    } catch (error) {
        next(error);
    }
}

module.exports = { register, login, me, forgotPassword, resetPassword };