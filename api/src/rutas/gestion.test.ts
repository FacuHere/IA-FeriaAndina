import request from 'supertest';
import { afterAll, it, expect } from 'vitest';
import { app } from '../app.ts';
import { ingreso } from '../ingresoPrueba.ts';
import { pool } from '../servicios/db.ts';

afterAll(async () => {
  await pool.end();
});

it.skipIf(!process.env.PGDATABASE?.endsWith('_test'))(
  'confirma un carrito, conserva el stock ante un fallo y registra ventas por producto',
  async () => {
    await pool.query(
      "INSERT INTO cooperativa(id,nombre) VALUES (1,'Valle'),(2,'Puna') ON CONFLICT DO NOTHING",
    );
    const [vendedor, otroVendedor, comprador] = await Promise.all(
      ['valle', 'puna', 'comprador'].map(ingreso),
    );
    const api = request(app);
    const alta = (token: string, nombre: string, stock: number) => api
      .post('/productos').set('Authorization', token)
      .send({ nombre, precio: 100, stock }).expect(201);
    const primera = (await alta(vendedor, 'Manta de carrito', 12)).body.id;
    const segunda = (await alta(vendedor, 'Bolso de carrito', 5)).body.id;
    const ajena = (await alta(otroVendedor, 'Producto de otra cooperativa', 5)).body.id;
    const ids = [primera, segunda, ajena];
    let pedidoId: number | undefined;
    const ordenar = (segundo: number, cantidad: number) => api
      .post('/pedidos').set('Authorization', comprador).send({
        cooperativaId: 1,
        items: [{ productoId: primera, cantidad: 10 }, { productoId: segundo, cantidad }],
      });
    try {
      await ordenar(primera, 1).expect(400);
      await ordenar(ajena, 1).expect(404);
      await ordenar(segunda, 6).expect(409);
      const saldo = await pool.query('SELECT stock FROM producto WHERE id = $1', [primera]);
      expect(saldo.rows[0].stock).toBe(12);
      const resultado = await ordenar(segunda, 2).expect(201);
      pedidoId = resultado.body.id;
      expect(resultado.body).toMatchObject({ cantidad: 12, subtotal: 1200, descuento: 100, total: 1100 });
      const saldos = await pool.query('SELECT stock FROM producto WHERE id = ANY($1) ORDER BY id', [[primera, segunda]]);
      expect(saldos.rows).toEqual([{ stock: 2 }, { stock: 3 }]);
      await api.get('/mis-pedidos').expect(401);
      await api.get('/mis-pedidos').set('Authorization', vendedor).expect(403);
      const historial = await api.get('/mis-pedidos').set('Authorization', comprador).expect(200);
      expect(historial.body).toEqual(expect.arrayContaining([expect.objectContaining({
        id: pedidoId, estado: 'recibido', total: 1100,
        items: [
          { productoId: primera, nombre: 'Manta de carrito', total: 900, cantidad: 10 },
          { productoId: segunda, nombre: 'Bolso de carrito', total: 200, cantidad: 2 },
        ],
      })]));
      for (const estado of ['preparado', 'entregado'])
        await api.patch('/pedidos/' + pedidoId).set('Authorization', vendedor).send({ estado }).expect(200);
      const ventas = await api.get('/ventas').set('Authorization', vendedor).expect(200);
      expect(ventas.body).toEqual(expect.arrayContaining([
        expect.objectContaining({ id: primera, unidades: '10', total: '900' }),
        expect.objectContaining({ id: segunda, unidades: '2', total: '200' }),
      ]));
    } finally {
      if (pedidoId !== undefined) await pool.query('DELETE FROM pedido WHERE id=$1', [pedidoId]);
      await pool.query('DELETE FROM producto WHERE id=ANY($1)', [ids]);
    }
  },
);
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
