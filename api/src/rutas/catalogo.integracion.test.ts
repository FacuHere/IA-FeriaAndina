import { ingreso } from '../ingresoPrueba.ts';
import { beforeAll as iniciar } from 'vitest';
let acceso: string;
iniciar(async () => { acceso = await ingreso(); });
import request from 'supertest';
import { afterAll, expect, it } from 'vitest';
import { app } from '../app.ts';
import { pool } from '../servicios/db.ts';

const esPrueba = process.env.PGDATABASE?.endsWith('_test') === true;
afterAll(async () => { await pool.end(); });

it.skipIf(!esPrueba)('separa cooperativas y pagina 21 productos sin repetir filas', async () => {
  const ids: number[] = [];
  try {
    for (const nombre of ['A', 'B']) {
      const resultado = await pool.query<{ id: number }>(
        'INSERT INTO cooperativa (id, nombre) VALUES ($1, $2) RETURNING id',
        [1900000000 + ids.length, 'Prueba catálogo ' + nombre]);
      ids.push(resultado.rows[0].id);
    }
    const esperados: number[] = [];
    for (let i = 0; i < 22; i++) {
      const ajeno = i === 1;
      const fila = await pool.query<{ id: number }>(
        'INSERT INTO producto (cooperativa_id,nombre,precio,stock,tecnica) VALUES ($1,$2,$3,$4,$5) RETURNING id',
        [ajeno ? ids[1] : ids[0], 'Artículo ' + i, 20, 1, ajeno ? 'Cerámica' : i === 21 ? 'Telar' : null]);
      if (!ajeno) esperados.push(fila.rows[0].id);
    }
    for (const pagina of [1, 2, 3]) {
      const respuesta = await request(app).get('/productos').set('Authorization', acceso).query({ cooperativaId: ids[0], pagina }).expect(200);
      expect(respuesta.body.map((producto: { id: number }) => producto.id))
        .toEqual(esperados.slice((pagina - 1) * 20, pagina * 20));
    }
    const tecnicas = await request(app).get('/tecnicas').set('Authorization', acceso)
      .query({ cooperativaId: ids[0] }).expect(200);
    expect(tecnicas.body).toEqual(['Telar']);
    const filtrado = await request(app).get('/productos').set('Authorization', acceso)
      .query({ cooperativaId: ids[0], tecnica: 'telar', pagina: 1 }).expect(200);
    expect(filtrado.body).toMatchObject([{ id: esperados.at(-1), tecnica: 'Telar' }]);
  } finally {
    await pool.query('DELETE FROM producto WHERE cooperativa_id = ANY($1)', [ids]);
    await pool.query('DELETE FROM cooperativa WHERE id = ANY($1)', [ids]);
  }
});

