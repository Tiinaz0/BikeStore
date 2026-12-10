const pool = require('../config/db');
const AppError = require('../utils/AppError');
const { borrarArchivo } = require('../utils/files');
const { PRODUCTOS_DIR } = require('../middlewares/upload.middleware');

const SELECT_PRODUCTO = `
    SELECT p.id_producto, p.nombre, p.descripcion, p.precio, p.stock, p.imagen,
    p.activo, p.id_categoria, c.nombre AS categoria, p.created_at, p.updated_at
    FROM productos p
    JOIN categorias c ON c.id_categoria = p.id_categoria
`;

const PRECIO_MAX = 9999999999.99;
const STOCK_MAX = 1000000;

// MySQL devuelve DECIMAL como texto y TINYINT como 0/1: se convierten a número y booleano
function mapProducto(row) {
    return {
        ...row,
        precio: Number(row.precio),
        activo: Boolean(row.activo)
    };
}

function esVacio(valor) {
    return valor === undefined || valor === null || String(valor).trim() === '';
}

// Valida y limpia los datos que llegan del formulario
async function validarProducto(data) {
    const nombre = String(data.nombre ?? '').trim();
    if (!nombre) throw new AppError('El nombre es obligatorio', 400);
    if (nombre.length > 120) throw new AppError('El nombre no puede superar los 120 caracteres', 400);

    const descripcion = String(data.descripcion ?? '').trim();
    if (descripcion.length > 2000) {
        throw new AppError('La descripción no puede superar los 2000 caracteres', 400);
    }

    if (esVacio(data.precio)) throw new AppError('El precio es obligatorio', 400);
    const precio = Number(data.precio);
    if (!Number.isFinite(precio) || precio < 0 || precio > PRECIO_MAX) {
        throw new AppError('El precio debe ser un número mayor o igual a 0', 400);
    }

    if (esVacio(data.stock)) throw new AppError('Las existencias son obligatorias', 400);
    const stock = Number(data.stock);
    if (!Number.isInteger(stock) || stock < 0 || stock > STOCK_MAX) {
        throw new AppError('Las existencias deben ser un número entero mayor o igual a 0', 400);
    }

    const idCategoria = Number(data.id_categoria);
    if (!Number.isInteger(idCategoria) || idCategoria <= 0) {
        throw new AppError('Debes elegir una categoría', 400);
    }

    const [categorias] = await pool.execute(
        'SELECT id_categoria FROM categorias WHERE id_categoria = ?',
        [idCategoria]
    );
    if (!categorias.length) throw new AppError('La categoría no existe', 400);

    return {
        nombre,
        descripcion: descripcion || null,
        precio: Math.round(precio * 100) / 100,
        stock,
        id_categoria: idCategoria
    };
}

function validarId(id) {
    const numero = Number(id);
    if (!Number.isInteger(numero) || numero <= 0) {
        throw new AppError('Producto no encontrado', 404);
    }
    return numero;
}

// Condiciones de búsqueda (texto y categoría) que comparten el panel admin y el catálogo
function construirFiltros({ q, categoria }) {
    const where = [];
    const params = [];

    const texto = String(q ?? '').trim();
    if (texto) {
        // Se escapan los comodines de LIKE para que se busque el texto tal cual
        const like = `%${texto.replace(/[\\%_]/g, '\\$&')}%`;
        where.push('(p.nombre LIKE ? OR p.descripcion LIKE ?)');
        params.push(like, like);
    }

    if (!esVacio(categoria)) {
        const idCategoria = Number(categoria);
        if (!Number.isInteger(idCategoria) || idCategoria <= 0) {
            throw new AppError('La categoría del filtro no es válida', 400);
        }
        where.push('p.id_categoria = ?');
        params.push(idCategoria);
    }

    return { where, params };
}

async function listProductos({ q, categoria, estado } = {}) {
    const { where, params } = construirFiltros({ q, categoria });

    if (estado === 'activos') where.push('p.activo = 1');
    else if (estado === 'inactivos') where.push('p.activo = 0');
    else if (!esVacio(estado) && estado !== 'todos') {
        throw new AppError('El estado del filtro no es válido', 400);
    }

    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';

    const [rows] = await pool.execute(
        `${SELECT_PRODUCTO} ${whereSql} ORDER BY p.id_producto DESC`,
        params
    );

    return rows.map(mapProducto);
}

// ORDER BY no admite parámetros "?", por eso solo se aceptan estas opciones fijas
const ORDENES_CATALOGO = {
    precio_asc: 'p.precio ASC, p.id_producto DESC',
    precio_desc: 'p.precio DESC, p.id_producto DESC'
};

// Los clientes (y los visitantes) solo ven datos públicos de productos activos
function mapProductoPublico(row) {
    const producto = mapProducto(row);

    return {
        id_producto: producto.id_producto,
        nombre: producto.nombre,
        descripcion: producto.descripcion,
        precio: producto.precio,
        stock: producto.stock,
        disponible: producto.stock > 0,
        imagen: producto.imagen,
        id_categoria: producto.id_categoria,
        categoria: producto.categoria
    };
}

// Convierte "1,5,7" en [1, 5, 7]. Se usa para pedir varios productos a la vez (el carrito).
function parsearIds(ids) {
    if (esVacio(ids)) return null;

    const lista = String(ids).split(',').map((valor) => Number(valor.trim()));

    if (lista.length > 100 || lista.some((id) => !Number.isInteger(id) || id <= 0)) {
        throw new AppError('La lista de productos no es válida', 400);
    }

    return [...new Set(lista)];
}

async function listCatalogo({ q, categoria, orden, ids } = {}) {
    const { where, params } = construirFiltros({ q, categoria });
    where.push('p.activo = 1');

    const listaIds = parsearIds(ids);
    if (listaIds) {
        where.push(`p.id_producto IN (${listaIds.map(() => '?').join(', ')})`);
        params.push(...listaIds);
    }

    let ordenSql = 'p.id_producto DESC';
    if (!esVacio(orden)) {
        ordenSql = ORDENES_CATALOGO[orden];
        if (!ordenSql) throw new AppError('El orden solicitado no es válido', 400);
    }

    const [rows] = await pool.execute(
        `${SELECT_PRODUCTO} WHERE ${where.join(' AND ')} ORDER BY ${ordenSql}`,
        params
    );

    return rows.map(mapProductoPublico);
}

async function getProductoCatalogo(id) {
    const producto = await getProductoById(id);

    // Un producto inactivo no se muestra al público: para ellos es como si no existiera
    if (!producto.activo) throw new AppError('Producto no encontrado', 404);

    return mapProductoPublico(producto);
}

async function getProductoById(id) {
    const idProducto = validarId(id);

    const [rows] = await pool.execute(
        `${SELECT_PRODUCTO} WHERE p.id_producto = ?`,
        [idProducto]
    );

    if (!rows.length) throw new AppError('Producto no encontrado', 404);

    return mapProducto(rows[0]);
}

async function createProducto(data, imagen) {
    try {
        const producto = await validarProducto(data);

        const [result] = await pool.execute(
            `INSERT INTO productos (nombre, descripcion, precio, stock, imagen, id_categoria)
            VALUES (?, ?, ?, ?, ?, ?)`,
            [
                producto.nombre,
                producto.descripcion,
                producto.precio,
                producto.stock,
                imagen || null,
                producto.id_categoria
            ]
        );

        return getProductoById(result.insertId);
    } catch (error) {
        // Si algo falla, la imagen que ya se subió no debe quedar huérfana en el disco
        await borrarArchivo(PRODUCTOS_DIR, imagen);
        throw error;
    }
}

async function updateProducto(id, data, imagen) {
    try {
        const actual = await getProductoById(id);
        const producto = await validarProducto(data);
        const nuevaImagen = imagen || actual.imagen;

        await pool.execute(
            `UPDATE productos
            SET nombre = ?, descripcion = ?, precio = ?, stock = ?, imagen = ?, id_categoria = ?
            WHERE id_producto = ?`,
            [
                producto.nombre,
                producto.descripcion,
                producto.precio,
                producto.stock,
                nuevaImagen,
                producto.id_categoria,
                actual.id_producto
            ]
        );

        if (imagen && actual.imagen && actual.imagen !== imagen) {
            await borrarArchivo(PRODUCTOS_DIR, actual.imagen);
        }

        return getProductoById(actual.id_producto);
    } catch (error) {
        await borrarArchivo(PRODUCTOS_DIR, imagen);
        throw error;
    }
}

// Activa o inactiva un producto (no se borra: conserva su historial de pedidos)
async function setEstadoProducto(id, activo) {
    const valor = String(activo).toLowerCase();
    let estado;

    if (valor === 'true' || valor === '1') estado = 1;
    else if (valor === 'false' || valor === '0') estado = 0;
    else throw new AppError('El campo activo debe ser true o false', 400);

    const actual = await getProductoById(id);

    await pool.execute(
        'UPDATE productos SET activo = ? WHERE id_producto = ?',
        [estado, actual.id_producto]
    );

    return getProductoById(actual.id_producto);
}

module.exports = {
    listProductos,
    listCatalogo,
    getProductoCatalogo,
    getProductoById,
    createProducto,
    updateProducto,
    setEstadoProducto
};