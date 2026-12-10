const crypto = require('crypto');
const bcrypt = require('bcrypt');
const pool = require('../config/db');
const { createToken } = require('../utils/jwt');
const AppError = require('../utils/AppError');
const {
    normalizarEmail,
    validarEmail,
    validarNombre,
    validarPassword
} = require('../utils/validators');

// Minutos que dura el enlace de recuperación de contraseña
const RECUPERACION_MINUTOS = 30;

// Hash de relleno: se compara cuando el correo no existe, para que el login
// tarde lo mismo exista o no la cuenta y no se pueda adivinar qué correos están registrados
const HASH_RELLENO = bcrypt.hashSync('relleno-para-igualar-tiempos', 10);

function hashToken(token) {
    return crypto.createHash('sha256').update(token).digest('hex');
}

async function registerUser({ nombre, email, password }) {
    const nombreLimpio = validarNombre(nombre);
    const emailLimpio = validarEmail(email);
    const passwordValida = validarPassword(password);

    const [existing] = await pool.execute(
        'SELECT id_usuario FROM usuarios WHERE email = ?',
        [emailLimpio]
    );

    if (existing.length) {
        throw new AppError('Ya existe una cuenta con ese correo', 409);
    }

    const hash = await bcrypt.hash(passwordValida, 10);

    try {
        const [result] = await pool.execute(
            'INSERT INTO usuarios (nombre, email, password, rol) VALUES (?, ?, ?, ?)',
            [nombreLimpio, emailLimpio, hash, 'cliente']
        );

        return { id_usuario: result.insertId };
    } catch (error) {
        // Dos registros simultáneos con el mismo correo: lo frena el índice UNIQUE
        if (error.code === 'ER_DUP_ENTRY') {
            throw new AppError('Ya existe una cuenta con ese correo', 409);
        }
        throw error;
    }
}

async function loginUser({ email, password }) {
    const emailLimpio = normalizarEmail(email);

    if (!emailLimpio || typeof password !== 'string' || !password) {
        throw new AppError('El correo y la contraseña son obligatorios', 400);
    }

    const [rows] = await pool.execute(
        'SELECT id_usuario, nombre, email, password, rol, activo FROM usuarios WHERE email = ?',
        [emailLimpio]
    );

    const usuario = rows[0];
    const valid = await bcrypt.compare(password, usuario ? usuario.password : HASH_RELLENO);

    if (!usuario || !valid) {
        throw new AppError('Credenciales incorrectas', 401);
    }

    // Solo se avisa que la cuenta está inactiva a quien demostró conocer la contraseña
    if (!usuario.activo) {
        throw new AppError('Tu cuenta está inactiva. Comunícate con el administrador.', 403);
    }

    const user = {
        id_usuario: usuario.id_usuario,
        nombre: usuario.nombre,
        email: usuario.email,
        rol: usuario.rol
    };

    return { user, token: createToken(user) };
}

// Devuelve los datos ACTUALES del usuario (rol incluido) o null si no existe o está inactivo
async function findActiveUserById(id) {
    const [rows] = await pool.execute(
        'SELECT id_usuario, nombre, email, rol FROM usuarios WHERE id_usuario = ? AND activo = 1',
        [id]
    );

    return rows[0] || null;
}

// Genera un token de recuperación. Devuelve null si no hay cuenta activa con ese correo
// (el controlador responde igual en ambos casos para no revelar qué correos existen).
async function requestPasswordReset(email) {
    const emailLimpio = validarEmail(email);

    const [rows] = await pool.execute(
        'SELECT id_usuario FROM usuarios WHERE email = ? AND activo = 1',
        [emailLimpio]
    );

    if (!rows.length) return null;

    const idUsuario = rows[0].id_usuario;
    const token = crypto.randomBytes(32).toString('hex');

    // Los enlaces anteriores sin usar dejan de servir: solo vale el último
    await pool.execute(
        'UPDATE recuperaciones_password SET usado = 1 WHERE id_usuario = ? AND usado = 0',
        [idUsuario]
    );

    // En la base solo se guarda el hash del token, nunca el token mismo
    await pool.execute(
        `INSERT INTO recuperaciones_password (id_usuario, token_hash, expira_en)
         VALUES (?, ?, DATE_ADD(NOW(), INTERVAL ? MINUTE))`,
        [idUsuario, hashToken(token), RECUPERACION_MINUTOS]
    );

    return { token, email: emailLimpio };
}

async function resetPassword({ token, password }) {
    const mensajeEnlace = 'El enlace de recuperación no es válido o ya venció';

    if (typeof token !== 'string' || !/^[a-f0-9]{64}$/.test(token)) {
        throw new AppError(mensajeEnlace, 400);
    }

    // Se valida primero la contraseña: si es débil, el enlace sigue sirviendo para reintentar
    const passwordValida = validarPassword(password);
    const hash = await bcrypt.hash(passwordValida, 10);

    const connection = await pool.getConnection();

    try {
        // Transacción: o se hacen las dos cosas (cambiar la contraseña y gastar el enlace) o ninguna
        await connection.beginTransaction();

        const [rows] = await connection.execute(
            `SELECT r.id_usuario
             FROM recuperaciones_password r
             JOIN usuarios u ON u.id_usuario = r.id_usuario
             WHERE r.token_hash = ? AND r.usado = 0 AND r.expira_en > NOW() AND u.activo = 1
             FOR UPDATE`,
            [hashToken(token)]
        );

        if (!rows.length) {
            throw new AppError(mensajeEnlace, 400);
        }

        const idUsuario = rows[0].id_usuario;

        await connection.execute(
            'UPDATE usuarios SET password = ? WHERE id_usuario = ?',
            [hash, idUsuario]
        );

        await connection.execute(
            'UPDATE recuperaciones_password SET usado = 1 WHERE id_usuario = ? AND usado = 0',
            [idUsuario]
        );

        await connection.commit();
    } catch (error) {
        await connection.rollback();
        throw error;
    } finally {
        connection.release();
    }
}

module.exports = {
    registerUser,
    loginUser,
    findActiveUserById,
    requestPasswordReset,
    resetPassword
};