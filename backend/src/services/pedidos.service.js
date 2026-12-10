const crypto = require('crypto');
const pool = require('../config/db');
const AppError = require('../utils/AppError');
const {
    validarDireccion,
    validarCiudad,
    validarTelefono,
    validarPago
} = require('../utils/validators');

const MAX_LINEAS = 50;
const MAX_CANTIDAD = 1000;

// Revisa la lista de productos del carrito y junta las líneas repetidas
function validarItems(items) {
    if (!Array.isArray(items) || !items.length) {
        throw new AppError('Tu carrito está vacío', 400);
    }

    if (items.length > MAX_LINEAS) {
        throw new AppError(`No puedes comprar más de ${MAX_LINEAS} productos distintos a la vez`, 400);
    }

    const acumulado = new Map();

    for (const item of items) {
        const idProducto = Number(item?.id_producto);
        const cantidad = Number(item?.cantidad);

        if (
            !Number.isInteger(idProducto) || idProducto <= 0 ||
            !Number.isInteger(cantidad) || cantidad < 1 || cantidad > MAX_CANTIDAD
        ) {
            throw new AppError('Alguno de los productos del pedido no es válido', 400);
        }

        acumulado.set(idProducto, (acumulado.get(idProducto) || 0) + cantidad);
    }

    return [...acumulado.entries()]
        .map(([id_producto, cantidad]) => ({ id_producto, cantidad }))
        .sort((a, b) => a.id_producto - b.id_producto);
}

function describirFaltante(producto, cantidad) {
    if (producto.stock === 0) return `${producto.nombre}: está agotado`;
    return `${producto.nombre}: solo quedan ${producto.stock} unidades (pediste ${cantidad})`;
}

// Crea el pedido y registra el pago simulado. Todo ocurre en UNA transacción:
// o se guarda todo (pedido, detalle, pago y descuento de existencias) o no se guarda nada.
async function createPedido(idUsuario, body = {}) {
    const items = validarItems(body.items);
    const direccion = validarDireccion(body.direccion_envio);
    const ciudad = validarCiudad(body.ciudad);
    const telefono = validarTelefono(body.telefono);
    const pago = validarPago(body.pago);

    const totalEsperado = Number(body.total_esperado);
    if (body.total_esperado === undefined || body.total_esperado === null || !Number.isFinite(totalEsperado)) {
        throw new AppError('Falta el total del pedido', 400);
    }

    const connection = await pool.getConnection();

    try {
        await connection.beginTransaction();

        // FOR UPDATE bloquea esas filas hasta terminar: si dos clientes compran
        // la última unidad a la vez, el segundo espera y luego ve que ya no queda.
        // Se ordenan por id para que nunca se bloqueen entre sí (deadlock).
        const ids = items.map((item) => item.id_producto);
        const [productos] = await connection.execute(
            `SELECT id_producto, nombre, precio, stock, activo
            FROM productos
            WHERE id_producto IN (${ids.map(() => '?').join(', ')})
            ORDER BY id_producto
            FOR UPDATE`,
            ids
        );

        const porId = new Map(productos.map((producto) => [producto.id_producto, producto]));
        const problemas = [];

        for (const item of items) {
            const producto = porId.get(item.id_producto);

            if (!producto) problemas.push('Un producto de tu carrito ya no existe');
            else if (!producto.activo) problemas.push(`${producto.nombre}: ya no está disponible`);
            else if (producto.stock < item.cantidad) problemas.push(describirFaltante(producto, item.cantidad));
        }

        if (problemas.length) {
            throw new AppError(
                `No pudimos procesar tu pedido. ${problemas.join('. ')}. Revisa tu carrito.`,
                409
            );
        }

        // El total se calcula SIEMPRE con los precios de la base de datos, en centavos
        // para evitar errores de redondeo. Nunca se confía en los precios del navegador.
        let totalCentavos = 0;
        const lineas = items.map((item) => {
            const producto = porId.get(item.id_producto);
            const precioCentavos = Math.round(Number(producto.precio) * 100);
            const subtotalCentavos = precioCentavos * item.cantidad;
            totalCentavos += subtotalCentavos;

            return {
                id_producto: item.id_producto,
                cantidad: item.cantidad,
                precio_unitario: precioCentavos / 100,
                subtotal: subtotalCentavos / 100
            };
        });
        const total = totalCentavos / 100;

        if (Math.abs(total - totalEsperado) > 0.009) {
            throw new AppError(
                'Los precios cambiaron mientras comprabas. Revisa el resumen e inténtalo de nuevo.',
                409
            );
        }

        // Se inserta con un número temporal y se reemplaza por uno basado en el id:
        // como el id nunca se repite, el número del pedido tampoco (RF-10)
        const [resultado] = await connection.execute(
            `INSERT INTO pedidos (numero_pedido, id_usuario, total, estado, direccion_envio, ciudad, telefono)
             VALUES (?, ?, ?, 'pagado', ?, ?, ?)`,
            [`TMP-${crypto.randomBytes(6).toString('hex')}`, idUsuario, total, direccion, ciudad, telefono]
        );

        const idPedido = resultado.insertId;
        const numeroPedido = `BS-${new Date().getFullYear()}-${String(idPedido).padStart(6, '0')}`;

        await connection.execute(
            'UPDATE pedidos SET numero_pedido = ? WHERE id_pedido = ?',
            [numeroPedido, idPedido]
        );

        for (const linea of lineas) {
            // El detalle guarda el precio de ESE momento: si el producto sube de precio después,
            // el pedido ya hecho no cambia
            await connection.execute(
                `INSERT INTO detalle_pedido (id_pedido, id_producto, cantidad, precio_unitario, subtotal)
                VALUES (?, ?, ?, ?, ?)`,
                [idPedido, linea.id_producto, linea.cantidad, linea.precio_unitario, linea.subtotal]
            );

            await connection.execute(
                'UPDATE productos SET stock = stock - ? WHERE id_producto = ?',
                [linea.cantidad, linea.id_producto]
            );
        }

        // Pago simulado: siempre se aprueba si los datos son válidos.
        // Solo se guardan el titular y los últimos 4 dígitos, nunca el número completo ni el CVV.
        await connection.execute(
            `INSERT INTO pagos (id_pedido, titular, ultimos4, monto, estado)
            VALUES (?, ?, ?, ?, 'aprobado')`,
            [idPedido, pago.titular, pago.ultimos4, total]
        );

        await connection.commit();

        return getPedido(idUsuario, idPedido);
    } catch (error) {
        await connection.rollback();
        throw error;
    } finally {
        connection.release();
    }
}

// Devuelve un pedido SOLO si pertenece al usuario que lo pide
async function getPedido(idUsuario, idPedido) {
    const id = Number(idPedido);

    if (!Number.isInteger(id) || id <= 0) {
        throw new AppError('Pedido no encontrado', 404);
    }

    const [pedidos] = await pool.execute(
        `SELECT p.id_pedido, p.numero_pedido, p.total, p.estado, p.direccion_envio, p.ciudad,
                p.telefono, p.created_at, pg.titular, pg.ultimos4, pg.estado AS estado_pago
        FROM pedidos p
        LEFT JOIN pagos pg ON pg.id_pedido = p.id_pedido
        WHERE p.id_pedido = ? AND p.id_usuario = ?`,
        [id, idUsuario]
    );

    if (!pedidos.length) {
        throw new AppError('Pedido no encontrado', 404);
    }

    const [detalle] = await pool.execute(
        `SELECT d.id_producto, pr.nombre, d.cantidad, d.precio_unitario, d.subtotal
        FROM detalle_pedido d
        JOIN productos pr ON pr.id_producto = d.id_producto
        WHERE d.id_pedido = ?
        ORDER BY d.id_detalle`,
        [id]
    );

    const pedido = pedidos[0];

    return {
        id_pedido: pedido.id_pedido,
        numero_pedido: pedido.numero_pedido,
        total: Number(pedido.total),
        estado: pedido.estado,
        fecha: pedido.created_at,
        direccion_envio: pedido.direccion_envio,
        ciudad: pedido.ciudad,
        telefono: pedido.telefono,
        pago: {
            titular: pedido.titular,
            ultimos4: pedido.ultimos4,
            estado: pedido.estado_pago
        },
        items: detalle.map((linea) => ({
            id_producto: linea.id_producto,
            nombre: linea.nombre,
            cantidad: linea.cantidad,
            precio_unitario: Number(linea.precio_unitario),
            subtotal: Number(linea.subtotal)
        }))
    };
}

module.exports = { createPedido, getPedido };