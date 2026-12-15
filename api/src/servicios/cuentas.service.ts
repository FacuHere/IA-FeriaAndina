import { randomBytes, scrypt as derivar, timingSafeEqual } from 'node:crypto';
import type { Registro } from '../validaciones/cuentas.validaciones.ts';
import { pool } from './db.ts';

const scrypt = (clave: string, sal: Buffer) =>
  new Promise<Buffer>((resolve, reject) => {
    derivar(clave, sal, 64, (error, hash) => {
      if (error) reject(error);
      else resolve(hash);
    });
  });

export async function registrarCuenta({ usuario, clave, nombreCooperativa }: Registro) {
  const sal = randomBytes(16);
  const hash = await scrypt(clave, sal);
  const conexion = await pool.connect();
  try {
    await conexion.query('BEGIN');
    let cooperativaId: number | null = null;
    if (nombreCooperativa !== null) {
      const cooperativa = await conexion.query<{ id: number }>(
        'INSERT INTO cooperativa (nombre) VALUES ($1) RETURNING id',
        [nombreCooperativa],
      );
      cooperativaId = cooperativa.rows[0].id;
    }
    const cuenta = await conexion.query(
      'INSERT INTO cuenta (usuario, clave_hash, cooperativa_id) VALUES ($1, $2, $3) ON CONFLICT (usuario) DO NOTHING',
      [usuario, sal.toString('hex') + ':' + hash.toString('hex'), cooperativaId],
    );
    if (!cuenta.rowCount) {
      await conexion.query('ROLLBACK');
      return null;
    }
    await conexion.query('COMMIT');
    return { usuario, rol: cooperativaId === null ? 'comprador' : 'cooperativa', cooperativaId };
  } catch (error) {
    await conexion.query('ROLLBACK');
    throw error;
  } finally {
    conexion.release();
  }
}

export async function autenticarCuenta(usuario: string, clave: string) {
  const { rows: [cuenta] } = await pool.query<{ clave_hash: string; cooperativa_id: number | null }>(
    'SELECT clave_hash, cooperativa_id FROM cuenta WHERE usuario = $1',
    [usuario],
  );
  const [sal, guardado] = cuenta?.clave_hash.split(':') ?? ['0'.repeat(32), '0'.repeat(128)];
  const hash = await scrypt(clave, Buffer.from(sal, 'hex'));
  const esperado = Buffer.from(guardado, 'hex');
  if (esperado.length !== hash.length || !timingSafeEqual(hash, esperado) || !cuenta) return null;
  return { cooperativaId: cuenta.cooperativa_id };
}
