import { pool } from './db.ts';

export interface Producto {
  id: number;
  nombre: string;
  precio: number;
  stock: number;
  tecnica?: string | null;
}

export const LIMITE_POR_PAGINA = 20;

/**
 * Obtiene los productos de una cooperativa paginados de a 20 registros.
 */
export async function listarProductosPorCooperativa(
  cooperativaId: number,
  pagina: number,
  tecnica: string | null = null,
): Promise<Producto[]> {
  const offset = (pagina - 1) * LIMITE_POR_PAGINA;
  const consulta = `
    SELECT id, nombre, precio, stock, tecnica
    FROM producto
    WHERE cooperativa_id = $1 AND activo
      AND ($4::text IS NULL OR lower(tecnica) = lower($4))
    ORDER BY id ASC
    LIMIT $2 OFFSET $3
  `;

  const resultado = await pool.query<Producto>(consulta, [
    cooperativaId,
    LIMITE_POR_PAGINA,
    offset,
    tecnica,
  ]);

  return resultado.rows;
}

export async function listarTecnicasPorCooperativa(cooperativaId: number): Promise<string[]> {
  const resultado = await pool.query<{ tecnica: string }>(
    `SELECT min(tecnica) AS tecnica FROM producto
     WHERE cooperativa_id = $1 AND activo AND tecnica IS NOT NULL
     GROUP BY lower(tecnica) ORDER BY lower(tecnica)`,
    [cooperativaId],
  );
  return resultado.rows.map(({ tecnica }) => tecnica);
}
