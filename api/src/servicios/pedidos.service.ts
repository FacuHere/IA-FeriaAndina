import type { PoolClient } from 'pg';
import { pool } from './db.ts';
import { calcularTotalesPedido } from './descuentos.ts';

export interface ItemPedido {
  productoId: number;
  cantidad: number;
}

export interface DatosCrearPedido {
  cooperativaId: number;
  compradorUsuario: string;
  items: ItemPedido[];
}

export interface Pedido {
  id: number;
  cooperativaId: number;
  productoId: number;
  cantidad: number;
  subtotal: number;
  descuento: number;
  total: number;
  creadoEn: Date;
}

export type ResultadoCrearPedido =
  | { estado: 'creado'; pedido: Pedido }
  | { estado: 'no_encontrado' }
  | { estado: 'stock_insuficiente' }
  | { estado: 'limite_excedido' };

interface ProductoBloqueado {
  id: number;
  nombre: string;
  precio: number;
  stock: number;
}

interface DatosInsertarPedido extends ItemPedido {
  cooperativaId: number;
  compradorUsuario: string;
  subtotal: number;
  descuento: number;
  total: number;
}

/**
 * Bloquea la fila del producto perteneciente a la cooperativa mediante FOR UPDATE.
 */
async function bloquearProductoParaPedido(
  cliente: PoolClient,
  productoId: number,
  cooperativaId: number,
): Promise<ProductoBloqueado | null> {
  const consultaProducto = `
    SELECT id, nombre, precio, stock
    FROM producto
    WHERE id = $1 AND cooperativa_id = $2 AND activo
    FOR UPDATE
  `;
  const resultadoProducto = await cliente.query<ProductoBloqueado>(
    consultaProducto,
    [productoId, cooperativaId],
  );

  if (resultadoProducto.rows.length === 0) {
    return null;
  }

  return resultadoProducto.rows[0];
}

/**
 * Descuenta el stock del producto validando que siga siendo suficiente al actualizar.
 */
async function descontarStockProducto(
  cliente: PoolClient,
  cantidad: number,
  productoId: number,
  cooperativaId: number,
): Promise<boolean> {
  const consultaActualizarStock = `
    UPDATE producto
    SET stock = stock - $1
    WHERE id = $2 AND cooperativa_id = $3 AND stock >= $1
    RETURNING stock
  `;
  const resultadoStock = await cliente.query<{ stock: number }>(
    consultaActualizarStock,
    [cantidad, productoId, cooperativaId],
  );

  return resultadoStock.rows.length > 0;
}

/**
 * Inserta el registro del pedido y devuelve la fila creada.
 */
async function insertarPedido(
  cliente: PoolClient,
  datos: DatosInsertarPedido,
): Promise<Pedido> {
  const { cooperativaId, compradorUsuario, productoId, cantidad, subtotal, descuento, total } =
    datos;
  const consultaInsertarPedido = `
    INSERT INTO pedido (cooperativa_id, producto_id, cantidad, subtotal, descuento, total, comprador_usuario)
    VALUES ($1, $2, $3, $4, $5, $6, $7)
    RETURNING
      id,
      cooperativa_id AS "cooperativaId",
      producto_id AS "productoId",
      cantidad,
      subtotal,
      descuento,
      total,
      creado_en AS "creadoEn"
  `;
  const resultadoPedido = await cliente.query<Pedido>(consultaInsertarPedido, [
    cooperativaId,
    productoId,
    cantidad,
    subtotal,
    descuento,
    total,
    compradorUsuario,
  ]);

  return resultadoPedido.rows[0];
}

/**
 * Crea un pedido dentro de una transacción, verificando pertenencia a la cooperativa
 * y descontando el stock sin permitir valores negativos.
 */
export async function crearPedido(
  datos: DatosCrearPedido,
): Promise<ResultadoCrearPedido> {
  const { cooperativaId, compradorUsuario, items } = datos;
  const cliente = await pool.connect();

  try {
    await cliente.query('BEGIN');

    const lineas = [];
    let cantidad = 0;
    let subtotal = 0;
    let descuento = 0;
    // Orden estable de bloqueos para compras concurrentes.
    for (const item of [...items].sort((a, b) => a.productoId - b.productoId)) {
      const producto = await bloquearProductoParaPedido(cliente, item.productoId, cooperativaId);
      if (!producto || producto.stock < item.cantidad) {
        await cliente.query('ROLLBACK');
        return { estado: producto ? 'stock_insuficiente' : 'no_encontrado' };
      }
      const totales = calcularTotalesPedido(producto.precio, item.cantidad);
      lineas.push({ ...item, nombre: producto.nombre, total: totales.total });
      cantidad += item.cantidad;
      subtotal += totales.subtotal;
      descuento += totales.descuento;
      if (cantidad > 2_147_483_647 || subtotal > 2_147_483_647) {
        await cliente.query('ROLLBACK');
        return { estado: 'limite_excedido' };
      }
    }
    const pedido = await insertarPedido(cliente, {
      cooperativaId,
      compradorUsuario,
      productoId: items[0].productoId,
      cantidad,
      subtotal,
      descuento,
      total: subtotal - descuento,
    });
    for (const linea of lineas) {
      if (!(await descontarStockProducto(cliente, linea.cantidad, linea.productoId, cooperativaId))) {
        await cliente.query('ROLLBACK');
        return { estado: 'stock_insuficiente' };
      }
      await cliente.query(
        'INSERT INTO pedido_item (pedido_id, producto_id, nombre, cantidad, total) VALUES ($1,$2,$3,$4,$5)',
        [pedido.id, linea.productoId, linea.nombre, linea.cantidad, linea.total],
      );
    }

    await cliente.query('COMMIT');
    return {
      estado: 'creado',
      pedido,
    };
  } catch (err) {
    try {
      await cliente.query('ROLLBACK');
    } catch {
      // Se preserva el error original si falla el ROLLBACK.
    }
    throw err;
  } finally {
    cliente.release();
  }
}
