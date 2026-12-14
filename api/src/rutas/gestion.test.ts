import request from 'supertest';
import { afterAll, it, expect } from 'vitest';
import { app } from '../app.ts';
import { ingreso } from '../ingresoPrueba.ts';
import { pool } from '../servicios/db.ts';

afterAll(async () => {
  await pool.end();
});
it('exige login y permite cerrar sesión', async () => {
  await request(app).get('/ventas').expect(401);
  const token = await ingreso();
  await request(app).get('/ventas').set('Authorization', token).expect(403);
  await request(app).delete('/sesion').set('Authorization', token).expect(204);
  await request(app).get('/productos').set('Authorization', token).expect(401);
});

it.skipIf(!process.env.PGDATABASE?.endsWith('_test'))(
  'publicar, confirmar, preparar, entregar y medir solo ventas propias',
  async () => {
    await pool.query(
      "INSERT INTO cooperativa(id,nombre) VALUES (1,'Valle'),(2,'Puna') ON CONFLICT DO NOTHING",
    );
    const [a, b, c] = await Promise.all(
      ['valle', 'puna', 'comprador'].map(ingreso),
    );
    const api = request(app);
    const datos = { nombre: 'Prueba de feria', precio: 100, stock: 12 };
    await api
      .post('/productos')
      .set('Authorization', c)
      .send(datos)
      .expect(403);
    const {
      body: { id },
    } = await api
      .post('/productos')
      .set('Authorization', a)
      .send(datos)
      .expect(201);
    try {
      await api
        .put('/productos/' + id)
        .set('Authorization', b)
        .send(datos)
        .expect(404);
      await api
        .get('/productos?cooperativaId=1')
        .set('Authorization', b)
        .expect(403);
      await api
        .put('/productos/' + id)
        .set('Authorization', a)
        .send({ ...datos, stock: 10 })
        .expect(200);
      const pedido = { cooperativaId: 1, productoId: id, cantidad: 10 };
      await api
        .post('/pedidos')
        .set('Authorization', a)
        .send(pedido)
        .expect(403);
      const r = await api
        .post('/pedidos')
        .set('Authorization', c)
        .send(pedido)
        .expect(201);
      expect(r.body.total).toBe(900);
      await api
        .post('/pedidos')
        .set('Authorization', c)
        .send(pedido)
        .expect(409);
      const ruta = '/pedidos/' + r.body.id;
      const avanzar = (token: string, estado: string) =>
        api.patch(ruta).set('Authorization', token).send({ estado });
      await avanzar(b, 'preparado').expect(409);
      await avanzar(a, 'entregado').expect(409);
      await avanzar(a, 'preparado').expect(200);
      const ventas = async (token: string) =>
        (
          await api.get('/ventas').set('Authorization', token).expect(200)
        ).body.find((v: { id: number }) => v.id === id);
      expect(await ventas(a)).toBeUndefined();
      await avanzar(a, 'entregado').expect(200);
      await avanzar(a, 'entregado').expect(409);
      await api
        .delete('/productos/' + id)
        .set('Authorization', a)
        .expect(204);
      await api
        .post('/pedidos')
        .set('Authorization', c)
        .send(pedido)
        .expect(404);
      expect(await ventas(a)).toMatchObject({ unidades: '10', total: '900' });
      expect(await ventas(b)).toBeUndefined();
    } finally {
      await pool.query('DELETE FROM pedido WHERE producto_id=$1', [id]);
      await pool.query('DELETE FROM producto WHERE id=$1', [id]);
    }
  },
);
