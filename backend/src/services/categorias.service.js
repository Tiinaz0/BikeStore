const pool = require('../config/db');

async function listCategorias() {
    const [rows] = await pool.execute(
        'SELECT id_categoria, nombre FROM categorias ORDER BY nombre'
    );
    return rows;
}

module.exports = { listCategorias };