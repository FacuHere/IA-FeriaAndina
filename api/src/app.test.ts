import { expect, it, vi } from 'vitest';
import request from 'supertest';
import { app } from './app.ts';
import { ingreso } from './ingresoPrueba.ts';
import { pool } from './servicios/db.ts';

it('omite la cabecera de identificación del framework en respuestas sin sesión', async () => {
  const respuesta = await request(app).get('/productos').expect(401);
  expect(respuesta.headers).not.toHaveProperty('x-powered-by');
});

it('POST /pedidos devuelve 401 cuando falta la sesión', async () => {
  const respuesta = await request(app).post('/pedidos')
    .send({ cooperativaId: 1, productoId: 1, cantidad: 1 }).expect(401);
  expect(respuesta.body).toEqual({ error: 'Iniciá sesión' });
});

it('POST /pedidos devuelve 500 genérico cuando PostgreSQL no está disponible', async () => {
  const acceso = await ingreso();
  const conexion = vi.spyOn(pool, 'connect').mockRejectedValueOnce(new Error('Fallo simulado de PostgreSQL'));
  const log = vi.spyOn(console, 'error').mockImplementation(() => {});
  try {
    const respuesta = await request(app).post('/pedidos').set('Authorization', acceso)
      .send({ cooperativaId: 1, productoId: 1, cantidad: 1 }).expect(500);
    expect(respuesta.body).toEqual({ error: 'Error interno del servidor' });
    expect(log).toHaveBeenCalledOnce();
  } finally {
    conexion.mockRestore();
    log.mockRestore();
  }
});
