import { createContext, useRef, useState } from 'react';
import { useAuth } from '../hooks/useAuth';
import { guardarCarrito, leerCarrito } from '../utils/carrito';

export const CartContext = createContext(null);

function cargar(idUsuario) {
  return idUsuario ? leerCarrito(idUsuario) : [];
}

export function CartProvider({ children }) {
  const { user } = useAuth();

  // Solo los clientes tienen carrito, y cada uno conserva el suyo
  const idUsuario = user?.rol === 'cliente' ? user.id_usuario : null;

  const [estado, setEstado] = useState(() => ({ idUsuario, items: cargar(idUsuario) }));

  // Si cambia el usuario (inicia o cierra sesión), se carga el carrito de ese usuario
  let items = estado.items;
  if (estado.idUsuario !== idUsuario) {
    items = cargar(idUsuario);
    setEstado({ idUsuario, items });
  }

  const itemsRef = useRef(items);
  itemsRef.current = items;

  function actualizar(nuevosItems) {
    itemsRef.current = nuevosItems;
    setEstado({ idUsuario, items: nuevosItems });

    if (idUsuario) guardarCarrito(idUsuario, nuevosItems);
  }

  // Devuelve { ok, mensaje } para que quien lo use pueda avisar al usuario
  function agregar(producto, cantidad = 1) {
    if (!idUsuario) {
      return { ok: false, mensaje: 'Inicia sesión como cliente para usar el carrito.' };
    }

    if (!Number.isInteger(cantidad) || cantidad < 1) {
      return { ok: false, mensaje: 'La cantidad debe ser un número entero mayor a 0.' };
    }

    if (!producto.disponible || producto.stock < 1) {
      return { ok: false, mensaje: 'Este producto está agotado.' };
    }

    const actuales = itemsRef.current;
    const existente = actuales.find((item) => item.id_producto === producto.id_producto);
    const yaTiene = existente ? existente.cantidad : 0;
    const nueva = Math.min(yaTiene + cantidad, producto.stock);

    if (nueva === yaTiene) {
      return {
        ok: false,
        mensaje: `Ya tienes en el carrito todas las unidades disponibles (${producto.stock}).`
      };
    }

    actualizar(
      existente
        ? actuales.map((item) =>
            item.id_producto === producto.id_producto ? { ...item, cantidad: nueva } : item
          )
        : [...actuales, { id_producto: producto.id_producto, cantidad: nueva }]
    );

    return {
      ok: true,
      mensaje:
        nueva < yaTiene + cantidad
          ? `Se agregó al carrito. Solo hay ${producto.stock} unidades disponibles.`
          : 'Producto agregado al carrito.'
    };
  }

  function cambiarCantidad(idProducto, cantidad) {
    if (!Number.isInteger(cantidad) || cantidad < 1) return;

    actualizar(
      itemsRef.current.map((item) =>
        item.id_producto === idProducto ? { ...item, cantidad } : item
      )
    );
  }

  function quitar(idProducto) {
    actualizar(itemsRef.current.filter((item) => item.id_producto !== idProducto));
  }

  function vaciar() {
    actualizar([]);
  }

  // Recibe los productos tal como están HOY en el servidor y baja las cantidades
  // que superen las existencias. Devuelve true si cambió algo.
  function sincronizar(productosActuales) {
    const porId = new Map(productosActuales.map((producto) => [producto.id_producto, producto]));
    let cambio = false;

    const ajustados = itemsRef.current.map((item) => {
      const producto = porId.get(item.id_producto);

      if (producto && producto.stock > 0 && item.cantidad > producto.stock) {
        cambio = true;
        return { ...item, cantidad: producto.stock };
      }

      return item;
    });

    if (cambio) actualizar(ajustados);

    return cambio;
  }

  const value = {
    items,
    totalUnidades: items.reduce((suma, item) => suma + item.cantidad, 0),
    agregar,
    cambiarCantidad,
    quitar,
    vaciar,
    sincronizar
  };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}