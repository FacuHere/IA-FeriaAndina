import { pool } from './db.ts';

export interface Producto {
  id: number;
  nombre: string;
  precio: number;
  stock: number;
}

export const LIMITE_POR_PAGINA = 20;

/**
 * Obtiene los productos de una cooperativa paginados de a 20 registros.
 */
export async function listarProductosPorCooperativa(
  cooperativaId: number,
  pagina: number,
): Promise<Producto[]> {
  const offset = (pagina - 1) * LIMITE_POR_PAGINA;
  const consulta = `
    SELECT id, nombre, precio, stock
    FROM producto
    WHERE cooperativa_id = $1 AND activo
    ORDER BY id ASC
    LIMIT $2 OFFSET $3
  `;

  const resultado = await pool.query<Producto>(consulta, [
    cooperativaId,
    LIMITE_POR_PAGINA,
    offset,
  ]);

  return resultado.rows;
}
