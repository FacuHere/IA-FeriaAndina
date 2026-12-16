import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { afterAll, expect, it } from 'vitest';
import { app } from '../app.ts';
import { pool } from '../servicios/db.ts';

afterAll(async () => {
  await pool.end();
});

it('valida el registro sin consultar la base', async () => {
  const api = request(app);
  const clave = randomUUID();
  const clave129Bytes = 'a'.repeat(127) + 'é';
  await api.post('/registro').send({ usuario: 'invalido!', clave, rol: 'comprador' }).expect(400);
  await api.post('/registro').send({ usuario: 'nueva', clave: 'x'.repeat(11), rol: 'comprador' }).expect(400);
  await api.post('/registro').send({ usuario: 'nueva', clave: clave129Bytes, rol: 'comprador' }).expect(400);
  await api.post('/registro').send({ usuario: 'nueva', clave, rol: 'cooperativa' }).expect(400);
  await api.post('/registro').send({ usuario: 'nueva', clave, rol: 'admin' }).expect(400);
  await api.post('/registro').send({ usuario: 'comprador', clave, rol: 'comprador' }).expect(409);
});

it.skipIf(!process.env.PGDATABASE?.endsWith('_test'))(
  'acepta claves de 12 caracteres y 128 bytes UTF-8',
  async () => {
    const api = request(app);
    const sufijo = randomUUID().slice(0, 8);
    const usuarios = [`limite12_${sufijo}`, `limite128_${sufijo}`];
    const claves = ['x'.repeat(12), 'a'.repeat(126) + 'é'];
    try {
      for (let indice = 0; indice < usuarios.length; indice += 1) {
        await api.post('/registro').send({
          usuario: usuarios[indice],
          clave: claves[indice],
          rol: 'comprador',
        }).expect(201);
      }
    } finally {
      await pool.query('DELETE FROM cuenta WHERE usuario = ANY($1)', [usuarios]);
    }
  },
);

it.skipIf(!process.env.PGDATABASE?.endsWith('_test'))(
  'registra compradores y cooperativas con acceso independiente a productos e historial',
  async () => {
    const api = request(app);
    const sufijo = randomUUID().slice(0, 8);
    const vendedor = 'coop_' + sufijo;
    const comprador = 'compra_' + sufijo;
    const otro = 'otro_' + sufijo;
    const clave = randomUUID();
    const nombre = 'Cooperativa de prueba ' + sufijo;
    const registro = { usuario: vendedor, clave, rol: 'cooperativa', nombreCooperativa: nombre, cooperativaId: 1 };
    const ingresar = async (usuario: string) => {
      const sesion = await api.post('/sesion').send({ usuario, clave }).expect(200);
      return 'Bearer ' + sesion.body.token;
    };
    let cooperativaId: number | undefined;
    try {
      const alta = await api.post('/registro').send(registro).expect(201);
      cooperativaId = alta.body.cooperativaId;
      expect(cooperativaId).toBeGreaterThan(2);
      expect(alta.body).toEqual({ usuario: vendedor, rol: 'cooperativa', cooperativaId });
      await api.post('/registro').send(registro).expect(409);
      const cooperativas = await pool.query('SELECT id FROM cooperativa WHERE nombre = $1', [nombre]);
      expect(cooperativas.rows).toEqual([{ id: cooperativaId }]);
      const { rows } = await pool.query('SELECT clave_hash FROM cuenta WHERE usuario = $1', [vendedor]);
      expect(rows[0].clave_hash).toMatch(/^[a-f0-9]{32}:[a-f0-9]{128}$/);
      await api.post('/sesion').send({ usuario: vendedor, clave: randomUUID() }).expect(401);
      const tokenVendedor = await ingresar(vendedor);
      const propias = await api.get('/cooperativas').set('Authorization', tokenVendedor).expect(200);
      expect(propias.body).toEqual([{ id: cooperativaId, nombre }]);
      await api.get('/productos?cooperativaId=1').set('Authorization', tokenVendedor).expect(403);
      await api.get('/tecnicas?cooperativaId=1').set('Authorization', tokenVendedor).expect(403);
      const producto = await api.post('/productos').set('Authorization', tokenVendedor)
        .send({ nombre: 'Manta de prueba', precio: 100, stock: 5, tecnica: ' Telar ' }).expect(201);
      expect(producto.body.tecnica).toBe('Telar');
      const edicion = await api.put('/productos/' + producto.body.id).set('Authorization', tokenVendedor)
        .send({ nombre: 'Manta de prueba', precio: 100, stock: 5 }).expect(200);
      expect(edicion.body.tecnica).toBe('Telar');

      for (const usuario of [comprador, otro]) {
        await api.post('/registro').send({ usuario, clave, rol: 'comprador' }).expect(201);
      }
      const tokenComprador = await ingresar(comprador);
      const tokenOtro = await ingresar(otro);
      const todas = await api.get('/cooperativas').set('Authorization', tokenComprador).expect(200);
      expect(todas.body).toContainEqual({ id: cooperativaId, nombre });
      const ordenar = () => api.post('/pedidos').set('Authorization', tokenComprador)
        .send({ cooperativaId, items: [{ productoId: producto.body.id, cantidad: 1 }] }).expect(201);
      const pedido = await ordenar();
      const historial = await api.get('/mis-pedidos').set('Authorization', tokenComprador).expect(200);
      const ajeno = await api.get('/mis-pedidos').set('Authorization', tokenOtro).expect(200);
      expect(historial.body).toMatchObject([{ id: pedido.body.id, total: 100 }]);
      expect(ajeno.body).toEqual([]);

      const catalogo = (token: string) =>
        api.get('/productos?cooperativaId=' + cooperativaId).set('Authorization', token).expect(200);
      await api.delete('/productos/' + producto.body.id).set('Authorization', tokenVendedor).expect(204);
      expect((await catalogo(tokenVendedor)).body).toEqual([]);
      expect((await catalogo(tokenComprador)).body).toEqual([]);
      const nuevo = await api.post('/productos').set('Authorization', tokenVendedor)
        .send({ nombre: 'Manta de prueba', precio: 120, stock: 3 }).expect(201);
      expect(nuevo.body.id).not.toBe(producto.body.id);
      expect((await catalogo(tokenComprador)).body).toEqual([nuevo.body]);
      const compras = await api.get('/mis-pedidos').set('Authorization', tokenComprador).expect(200);
      expect(compras.body).toMatchObject([{ id: pedido.body.id, total: 100 }]);

      const otroPedido = () => api.post('/pedidos').set('Authorization', tokenComprador)
        .send({ cooperativaId, items: [{ productoId: nuevo.body.id, cantidad: 1 }] }).expect(201);
      const preparado = await otroPedido();
      const anterior = await otroPedido();
      await api.patch('/pedidos/' + preparado.body.id).set('Authorization', tokenVendedor)
        .send({ estado: 'preparado' }).expect(200);
      await pool.query("UPDATE pedido SET creado_en = now() - interval '2 days' WHERE id = $1", [anterior.body.id]);
      const pedidos = (periodo: string) => api.get('/pedidos').set('Authorization', tokenVendedor).query({ periodo });
      await pedidos('ayer').expect(400);
      const hoy = await pedidos('hoy').expect(200);
      expect(hoy.body).toMatchObject([
        { id: pedido.body.id, estado: 'recibido' },
        { id: preparado.body.id, estado: 'preparado' },
      ]);
      const todosPedidos = await pedidos('todos').expect(200);
      expect(todosPedidos.body).toHaveLength(3);
      expect(todosPedidos.body[0].id).toBe(anterior.body.id);
    } finally {
      await pool.query('DELETE FROM cuenta WHERE usuario = ANY($1)', [[vendedor, comprador, otro]]);
      if (cooperativaId !== undefined) {
        await pool.query('DELETE FROM pedido WHERE cooperativa_id = $1', [cooperativaId]);
        await pool.query('DELETE FROM producto WHERE cooperativa_id = $1', [cooperativaId]);
        await pool.query('DELETE FROM cooperativa WHERE id = $1', [cooperativaId]);
      }
    }
  },
);
