const pool = require('../config/db');
const AppError = require('../utils/AppError');

function esVacio(valor) {
    return valor === undefined || valor === null || String(valor).trim() === '';
}

function mapUsuario(row) {
    return {
        id_usuario: row.id_usuario,
        nombre: row.nombre,
        email: row.email,
        rol: row.rol,
        activo: Boolean(row.activo),
        created_at: row.created_at
    };
}

// Lista y busca usuarios. Nunca se devuelve la contraseña (ni su hash).
async function listUsuarios({ q, rol, estado } = {}) {
    const where = [];
    const params = [];

    const texto = String(q ?? '').trim();
    if (texto) {
        // Se escapan los comodines de LIKE para que se busque el texto tal cual
        const like = `%${texto.replace(/[\\%_]/g, '\\$&')}%`;
        where.push('(nombre LIKE ? OR email LIKE ?)');
        params.push(like, like);
    }

    if (!esVacio(rol)) {
        if (!['admin', 'cliente'].includes(rol)) {
            throw new AppError('El rol del filtro no es válido', 400);
        }
        where.push('rol = ?');
        params.push(rol);
    }

    if (estado === 'activos') where.push('activo = 1');
    else if (estado === 'inactivos') where.push('activo = 0');
    else if (!esVacio(estado) && estado !== 'todos') {
        throw new AppError('El estado del filtro no es válido', 400);
    }

    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';

    const [rows] = await pool.execute(
        `SELECT id_usuario, nombre, email, rol, activo, created_at
         FROM usuarios
         ${whereSql}
         ORDER BY id_usuario DESC`,
        params
    );

    return rows.map(mapUsuario);
}

// Activa o desactiva una cuenta. Reglas para que el sistema nunca se quede sin administrador:
// - Un administrador no puede desactivar su propia cuenta.
// - Nunca se puede desactivar al último administrador activo.
async function setEstadoUsuario(idAdmin, id, activo) {
    const idUsuario = Number(id);
    if (!Number.isInteger(idUsuario) || idUsuario <= 0) {
        throw new AppError('Usuario no encontrado', 404);
    }

    const valor = String(activo).toLowerCase();
    let estado;
    if (valor === 'true' || valor === '1') estado = 1;
    else if (valor === 'false' || valor === '0') estado = 0;
    else throw new AppError('El campo activo debe ser true o false', 400);

    if (estado === 0 && idUsuario === idAdmin) {
        throw new AppError('No puedes desactivar tu propia cuenta', 400);
    }

    const connection = await pool.getConnection();

    try {
        await connection.beginTransaction();

        // Se bloquea la fila mientras se decide, para que dos cambios simultáneos no se pisen
        const [rows] = await connection.execute(
            'SELECT id_usuario, rol, activo FROM usuarios WHERE id_usuario = ? FOR UPDATE',
            [idUsuario]
        );

        if (!rows.length) {
            throw new AppError('Usuario no encontrado', 404);
        }

        const usuario = rows[0];

        if (estado === 0 && usuario.rol === 'admin' && usuario.activo) {
            const [otros] = await connection.execute(
                `SELECT id_usuario FROM usuarios
                 WHERE rol = 'admin' AND activo = 1 AND id_usuario <> ?
                 FOR UPDATE`,
                [idUsuario]
            );

            if (!otros.length) {
                throw new AppError('No se puede desactivar al último administrador activo', 409);
            }
        }

        await connection.execute(
            'UPDATE usuarios SET activo = ? WHERE id_usuario = ?',
            [estado, idUsuario]
        );

        const [actualizado] = await connection.execute(
            'SELECT id_usuario, nombre, email, rol, activo, created_at FROM usuarios WHERE id_usuario = ?',
            [idUsuario]
        );

        await connection.commit();

        return mapUsuario(actualizado[0]);
    } catch (error) {
        await connection.rollback();

        // Dos administradores cambiando cuentas a la vez: MySQL frena a uno para evitar un bloqueo
        if (error.code === 'ER_LOCK_DEADLOCK') {
            throw new AppError(
                'Otro administrador está haciendo un cambio al mismo tiempo. Inténtalo de nuevo.',
                409
            );
        }

        throw error;
    } finally {
        connection.release();
    }
}

module.exports = { listUsuarios, setEstadoUsuario };