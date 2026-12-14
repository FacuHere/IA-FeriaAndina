import { ingreso } from '../ingresoPrueba.ts';
import { beforeAll as iniciar } from 'vitest';
let acceso: string;
iniciar(async () => { acceso = await ingreso(); });
import request from 'supertest';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { app } from '../app.ts';
import { pool } from '../servicios/db.ts';

const baseDeDatos = process.env.PGDATABASE ?? '';
const esBaseDePrueba = baseDeDatos.endsWith('_test');

if (!esBaseDePrueba) {
  console.info(
    'Tests de integración de POST /pedidos omitidos: PGDATABASE debe terminar en "_test" para ejecutarlos contra la base de prueba.',
  );
}

interface OpcionesProductoPrueba {
  cooperativaId?: number;
  nombre?: string;
  precio?: number;
  stock: number;
}

interface FilaPedidoDb {
  id: number;
  cooperativa_id: number;
  producto_id: number;
  cantidad: number;
  subtotal: number;
  descuento: number;
  total: number;
}

interface CasoBodyInvalido {
  descripcion: string;
  cuerpo: string | object;
  tipoContenido?: string;
}

const casosValidacion400: CasoBodyInvalido[] = [
  {
    descripcion: 'JSON malformado',
    cuerpo: '{"cooperativaId": 1, "productoId": 1,',
    tipoContenido: 'application/json',
  },
  {
    descripcion: 'body que no es objeto (array)',
    cuerpo: [1, 2, 3],
  },
  {
    descripcion: 'body que no es objeto (texto JSON)',
    cuerpo: '"texto"',
    tipoContenido: 'application/json',
  },
  {
    descripcion: 'body que no es objeto (número JSON)',
    cuerpo: '123',
    tipoContenido: 'application/json',
  },
  {
    descripcion: 'body que no es objeto (null JSON)',
    cuerpo: 'null',
    tipoContenido: 'application/json',
  },
  {
    descripcion: 'falta cooperativaId',
    cuerpo: { productoId: 1, cantidad: 1 },
  },
  {
    descripcion: 'falta productoId',
    cuerpo: { cooperativaId: 1, cantidad: 1 },
  },
  {
    descripcion: 'falta cantidad',
    cuerpo: { cooperativaId: 1, productoId: 1 },
  },
  {
    descripcion: 'cooperativaId es null',
    cuerpo: { cooperativaId: null, productoId: 1, cantidad: 1 },
  },
  {
    descripcion: 'productoId es null',
    cuerpo: { cooperativaId: 1, productoId: null, cantidad: 1 },
  },
  {
    descripcion: 'cantidad es null',
    cuerpo: { cooperativaId: 1, productoId: 1, cantidad: null },
  },
  {
    descripcion: 'cooperativaId es 0',
    cuerpo: { cooperativaId: 0, productoId: 1, cantidad: 1 },
  },
  {
    descripcion: 'productoId es 0',
    cuerpo: { cooperativaId: 1, productoId: 0, cantidad: 1 },
  },
  {
    descripcion: 'cantidad es 0',
    cuerpo: { cooperativaId: 1, productoId: 1, cantidad: 0 },
  },
  {
    descripcion: 'cooperativaId es negativo',
    cuerpo: { cooperativaId: -1, productoId: 1, cantidad: 1 },
  },
  {
    descripcion: 'productoId es negativo',
    cuerpo: { cooperativaId: 1, productoId: -2, cantidad: 1 },
  },
  {
    descripcion: 'cantidad es negativa',
    cuerpo: { cooperativaId: 1, productoId: 1, cantidad: -3 },
  },
  {
    descripcion: 'cooperativaId es decimal',
    cuerpo: { cooperativaId: 1.5, productoId: 1, cantidad: 1 },
  },
  {
    descripcion: 'productoId es decimal',
    cuerpo: { cooperativaId: 1, productoId: 2.5, cantidad: 1 },
  },
  {
    descripcion: 'cantidad es decimal',
    cuerpo: { cooperativaId: 1, productoId: 1, cantidad: 1.5 },
  },
  {
    descripcion: 'cooperativaId es "10" como texto',
    cuerpo: { cooperativaId: '10', productoId: 1, cantidad: 1 },
  },
  {
    descripcion: 'productoId es "10" como texto',
    cuerpo: { cooperativaId: 1, productoId: '10', cantidad: 1 },
  },
  {
    descripcion: 'cantidad es "10" como texto',
    cuerpo: { cooperativaId: 1, productoId: 1, cantidad: '10' },
  },
  {
    descripcion: 'cooperativaId es booleano',
    cuerpo: { cooperativaId: true, productoId: 1, cantidad: 1 },
  },
  {
    descripcion: 'productoId es array',
    cuerpo: { cooperativaId: 1, productoId: [1], cantidad: 1 },
  },
  {
    descripcion: 'cantidad es booleano',
    cuerpo: { cooperativaId: 1, productoId: 1, cantidad: true },
  },
  {
    descripcion: 'cantidad es array',
    cuerpo: { cooperativaId: 1, productoId: 1, cantidad: [10] },
  },
  {
    descripcion: 'cooperativaId excede el entero de 32 bits (2147483648)',
    cuerpo: { cooperativaId: 2147483648, productoId: 1, cantidad: 1 },
  },
  {
    descripcion: 'productoId excede el entero de 32 bits (2147483648)',
    cuerpo: { cooperativaId: 1, productoId: 2147483648, cantidad: 1 },
  },
  {
    descripcion: 'cantidad excede el entero de 32 bits (2147483648)',
    cuerpo: { cooperativaId: 1, productoId: 1, cantidad: 2147483648 },
  },
];

describe.skipIf(!esBaseDePrueba)(
  'POST /pedidos (integración con PostgreSQL, requiere PGDATABASE terminado en "_test")',
  () => {
    const productosCreados: number[] = [];

    async function crearProductoPrueba({
      cooperativaId = 1,
      nombre = 'Producto test pedidos',
      precio = 1000,
      stock,
    }: OpcionesProductoPrueba): Promise<number> {
      const resultado = await pool.query<{ id: number }>(
        `INSERT INTO producto (cooperativa_id, nombre, precio, stock)
         VALUES ($1, $2, $3, $4)
         RETURNING id`,
        [cooperativaId, nombre, precio, stock],
      );
      const productoId = resultado.rows[0].id;
      productosCreados.push(productoId);
      return productoId;
    }

    async function obtenerStockProducto(productoId: number): Promise<number> {
      const resultado = await pool.query<{ stock: number }>(
        'SELECT stock FROM producto WHERE id = $1',
        [productoId],
      );
      return resultado.rows[0].stock;
    }

    async function obtenerPedidosProducto(productoId: number): Promise<FilaPedidoDb[]> {
      const resultado = await pool.query<FilaPedidoDb>(
        `SELECT id, cooperativa_id, producto_id, cantidad, subtotal, descuento, total
         FROM pedido
         WHERE producto_id = $1
         ORDER BY id ASC`,
        [productoId],
      );
      return resultado.rows;
    }

    beforeAll(async () => {
      await pool.query(
        `INSERT INTO cooperativa (id, nombre)
         VALUES (1, 'Cooperativa Valle Calchaquí'), (2, 'Cooperativa Puna Viva')
         ON CONFLICT (id) DO NOTHING`,
      );
    });

    afterEach(async () => {
      if (productosCreados.length === 0) {
        return;
      }

      const ids = [...productosCreados];
      productosCreados.length = 0;

      await pool.query('DELETE FROM pedido WHERE producto_id = ANY($1)', [ids]);
      await pool.query('DELETE FROM producto WHERE id = ANY($1)', [ids]);
    });

    afterAll(async () => {
      await pool.end();
    });

    it('devuelve 201 para un pedido válido, persiste el pedido con totales y descuenta el stock', async () => {
      const productoId = await crearProductoPrueba({
        cooperativaId: 1,
        precio: 3200,
        stock: 15,
      });

      const respuesta = await request(app).post('/pedidos').set('Authorization', acceso).send({
        cooperativaId: 1,
        productoId,
        cantidad: 12,
      });

      expect(respuesta.status).toBe(201);
      expect(respuesta.body).toEqual({
        id: expect.any(Number),
        cooperativaId: 1,
        productoId,
        cantidad: 12,
        subtotal: 38400,
        descuento: 3840,
        total: 34560,
        creadoEn: expect.any(String),
      });

      const pedidos = await obtenerPedidosProducto(productoId);
      expect(pedidos).toHaveLength(1);
      expect(pedidos[0]).toEqual({
        id: respuesta.body.id,
        cooperativa_id: 1,
        producto_id: productoId,
        cantidad: 12,
        subtotal: 38400,
        descuento: 3840,
        total: 34560,
      });

      const stockActual = await obtenerStockProducto(productoId);
      expect(stockActual).toBe(3);
    });

    it('devuelve 201 sin descuento cuando la cantidad es 9', async () => {
      const productoId = await crearProductoPrueba({
        cooperativaId: 1,
        precio: 1000,
        stock: 20,
      });

      const respuesta = await request(app).post('/pedidos').set('Authorization', acceso).send({
        cooperativaId: 1,
        productoId,
        cantidad: 9,
      });

      expect(respuesta.status).toBe(201);
      expect(respuesta.body.subtotal).toBe(9000);
      expect(respuesta.body.descuento).toBe(0);
      expect(respuesta.body.total).toBe(9000);
      expect(await obtenerStockProducto(productoId)).toBe(11);
    });

    it('devuelve 201 con 10% de descuento cuando la cantidad es 10', async () => {
      const productoId = await crearProductoPrueba({
        cooperativaId: 1,
        precio: 1000,
        stock: 20,
      });

      const respuesta = await request(app).post('/pedidos').set('Authorization', acceso).send({
        cooperativaId: 1,
        productoId,
        cantidad: 10,
      });

      expect(respuesta.status).toBe(201);
      expect(respuesta.body.subtotal).toBe(10000);
      expect(respuesta.body.descuento).toBe(1000);
      expect(respuesta.body.total).toBe(9000);
      expect(await obtenerStockProducto(productoId)).toBe(10);
    });

    it.each(casosValidacion400)(
      'devuelve 400 con { error } cuando $descripcion',
      async ({ cuerpo, tipoContenido }) => {
        const peticion = request(app).post('/pedidos').set('Authorization', acceso);

        if (tipoContenido) {
          peticion.set('Content-Type', tipoContenido);
        }

        const respuesta = await peticion.send(cuerpo);

        expect(respuesta.status).toBe(400);
        expect(respuesta.body).toEqual({
          error: expect.any(String),
        });
        expect(respuesta.body.error.length).toBeGreaterThan(0);
      },
    );

    it('devuelve 400 con { error } cuando no se envía Content-Type application/json', async () => {
      const respuesta = await request(app)
        .post('/pedidos').set('Authorization', acceso)
        .set('Content-Type', 'text/plain')
        .send('{"cooperativaId": 1, "productoId": 1, "cantidad": 1}');

      expect(respuesta.status).toBe(400);
      expect(respuesta.body).toEqual({
        error: expect.any(String),
      });
      expect(respuesta.body.error.length).toBeGreaterThan(0);
    });

    it('ignora campos extra como descuento y total en el body y calcula en el servidor', async () => {
      const productoId = await crearProductoPrueba({
        cooperativaId: 1,
        precio: 2000,
        stock: 15,
      });

      const respuesta = await request(app).post('/pedidos').set('Authorization', acceso).send({
        cooperativaId: 1,
        productoId,
        cantidad: 10,
        subtotal: 1,
        descuento: 999999,
        total: 1,
      });

      expect(respuesta.status).toBe(201);
      expect(respuesta.body.subtotal).toBe(20000);
      expect(respuesta.body.descuento).toBe(2000);
      expect(respuesta.body.total).toBe(18000);

      const pedidos = await obtenerPedidosProducto(productoId);
      expect(pedidos).toHaveLength(1);
      expect(pedidos[0].subtotal).toBe(20000);
      expect(pedidos[0].descuento).toBe(2000);
      expect(pedidos[0].total).toBe(18000);
    });

    it('devuelve 404 cuando el producto no existe y no inserta fila en pedido', async () => {
      const productoIdEliminado = await crearProductoPrueba({
        cooperativaId: 1,
        stock: 5,
      });
      await pool.query('DELETE FROM producto WHERE id = $1', [productoIdEliminado]);
      productosCreados.pop();

      const respuesta = await request(app).post('/pedidos').set('Authorization', acceso).send({
        cooperativaId: 1,
        productoId: productoIdEliminado,
        cantidad: 1,
      });

      expect(respuesta.status).toBe(404);
      expect(respuesta.body).toEqual({
        error: expect.any(String),
      });
      expect(await obtenerPedidosProducto(productoIdEliminado)).toHaveLength(0);
    });

    it('devuelve 404 cuando el producto pertenece a otra cooperativa, sin crear pedido ni modificar stock', async () => {
      const productoId = await crearProductoPrueba({
        cooperativaId: 2,
        precio: 4500,
        stock: 8,
      });

      const respuesta = await request(app).post('/pedidos').set('Authorization', acceso).send({
        cooperativaId: 1,
        productoId,
        cantidad: 2,
      });

      expect(respuesta.status).toBe(404);
      expect(respuesta.body).toEqual({
        error: expect.any(String),
      });
      expect(await obtenerPedidosProducto(productoId)).toHaveLength(0);
      expect(await obtenerStockProducto(productoId)).toBe(8);
    });

    it('devuelve 409 cuando el stock es 0, dejando stock intacto y sin fila en pedido', async () => {
      const productoId = await crearProductoPrueba({
        cooperativaId: 1,
        stock: 0,
      });

      const respuesta = await request(app).post('/pedidos').set('Authorization', acceso).send({
        cooperativaId: 1,
        productoId,
        cantidad: 1,
      });

      expect(respuesta.status).toBe(409);
      expect(respuesta.body).toEqual({
        error: expect.any(String),
      });
      expect(await obtenerPedidosProducto(productoId)).toHaveLength(0);
      expect(await obtenerStockProducto(productoId)).toBe(0);
    });

    it('devuelve 409 cuando la cantidad supera el stock (stock + 1), dejando stock intacto y sin fila en pedido', async () => {
      const productoId = await crearProductoPrueba({
        cooperativaId: 2,
        stock: 5,
      });

      const respuesta = await request(app).post('/pedidos').set('Authorization', acceso).send({
        cooperativaId: 2,
        productoId,
        cantidad: 6,
      });

      expect(respuesta.status).toBe(409);
      expect(respuesta.body).toEqual({
        error: expect.any(String),
      });
      expect(await obtenerPedidosProducto(productoId)).toHaveLength(0);
      expect(await obtenerStockProducto(productoId)).toBe(5);
    });

    it('devuelve 201 al agotar el stock exacto y deja el stock en 0', async () => {
      const productoId = await crearProductoPrueba({
        cooperativaId: 1,
        precio: 1500,
        stock: 7,
      });

      const respuesta = await request(app).post('/pedidos').set('Authorization', acceso).send({
        cooperativaId: 1,
        productoId,
        cantidad: 7,
      });

      expect(respuesta.status).toBe(201);
      expect(await obtenerStockProducto(productoId)).toBe(0);

      const pedidos = await obtenerPedidosProducto(productoId);
      expect(pedidos).toHaveLength(1);
      expect(pedidos[0].cantidad).toBe(7);
      expect(pedidos[0].subtotal).toBe(10500);
      expect(pedidos[0].descuento).toBe(0);
      expect(pedidos[0].total).toBe(10500);
    });

    it('maneja secuencia con stock 10: 7 (201), 4 (409), 3 (201)', async () => {
      const productoId = await crearProductoPrueba({
        cooperativaId: 1,
        precio: 1000,
        stock: 10,
      });

      const primera = await request(app).post('/pedidos').set('Authorization', acceso).send({
        cooperativaId: 1,
        productoId,
        cantidad: 7,
      });
      expect(primera.status).toBe(201);

      const segunda = await request(app).post('/pedidos').set('Authorization', acceso).send({
        cooperativaId: 1,
        productoId,
        cantidad: 4,
      });
      expect(segunda.status).toBe(409);

      const tercera = await request(app).post('/pedidos').set('Authorization', acceso).send({
        cooperativaId: 1,
        productoId,
        cantidad: 3,
      });
      expect(tercera.status).toBe(201);

      expect(await obtenerStockProducto(productoId)).toBe(0);
      const pedidos = await obtenerPedidosProducto(productoId);
      expect(pedidos).toHaveLength(2);
      expect(pedidos.map((pedido) => pedido.cantidad)).toEqual([7, 3]);
    });

    it('resuelve concurrencia con stock 10 y dos peticiones simultáneas de 6: una 201, otra 409, stock final 4 y una sola fila', async () => {
      const productoId = await crearProductoPrueba({
        cooperativaId: 1,
        precio: 1000,
        stock: 10,
      });

      const [primera, segunda] = await Promise.all([
        request(app).post('/pedidos').set('Authorization', acceso).send({
          cooperativaId: 1,
          productoId,
          cantidad: 6,
        }),
        request(app).post('/pedidos').set('Authorization', acceso).send({
          cooperativaId: 1,
          productoId,
          cantidad: 6,
        }),
      ]);

      const estados = [primera.status, segunda.status].sort((a, b) => a - b);
      expect(estados).toEqual([201, 409]);

      expect(await obtenerStockProducto(productoId)).toBe(4);
      const pedidos = await obtenerPedidosProducto(productoId);
      expect(pedidos).toHaveLength(1);
      expect(pedidos[0].cantidad).toBe(6);
    });
  },
);
