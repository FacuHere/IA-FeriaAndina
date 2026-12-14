import type { PoolClient } from 'pg';
import { pool } from './db.ts';
import { calcularTotalesPedido } from './descuentos.ts';

export interface DatosCrearPedido {
  cooperativaId: number;
  productoId: number;
  cantidad: number;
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
  | { estado: 'stock_insuficiente' };

interface ProductoBloqueado {
  id: number;
  precio: number;
  stock: number;
}

interface DatosInsertarPedido extends DatosCrearPedido {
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
    SELECT id, precio, stock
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
  const { cooperativaId, productoId, cantidad, subtotal, descuento, total } =
    datos;
  const consultaInsertarPedido = `
    INSERT INTO pedido (cooperativa_id, producto_id, cantidad, subtotal, descuento, total)
    VALUES ($1, $2, $3, $4, $5, $6)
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
  const { cooperativaId, productoId, cantidad } = datos;
  const cliente = await pool.connect();

  try {
    await cliente.query('BEGIN');

    const producto = await bloquearProductoParaPedido(
      cliente,
      productoId,
      cooperativaId,
    );
    if (!producto) {
      await cliente.query('ROLLBACK');
      return { estado: 'no_encontrado' };
    }

    if (producto.stock < cantidad) {
      await cliente.query('ROLLBACK');
      return { estado: 'stock_insuficiente' };
    }

    const stockActualizado = await descontarStockProducto(
      cliente,
      cantidad,
      productoId,
      cooperativaId,
    );
    if (!stockActualizado) {
      await cliente.query('ROLLBACK');
      return { estado: 'stock_insuficiente' };
    }

    const { subtotal, descuento, total } = calcularTotalesPedido(
      producto.precio,
      cantidad,
    );

    const pedido = await insertarPedido(cliente, {
      cooperativaId,
      productoId,
      cantidad,
      subtotal,
      descuento,
      total,
    });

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
