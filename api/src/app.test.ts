import { expect, it } from 'vitest';
import request from 'supertest';
import { app } from './app.ts';

it('omite la cabecera de identificación del framework en respuestas de validación', async () => {
  const respuesta = await request(app).get('/productos').expect(400);
  expect(respuesta.headers).not.toHaveProperty('x-powered-by');
});
