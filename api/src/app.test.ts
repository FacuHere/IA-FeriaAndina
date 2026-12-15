import { expect, it } from 'vitest';
import request from 'supertest';
import { app } from './app.ts';

it('omite la cabecera de identificación del framework en respuestas sin sesión', async () => {
  const respuesta = await request(app).get('/productos').expect(401);
  expect(respuesta.headers).not.toHaveProperty('x-powered-by');
});
