import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { app } from './app.ts';

export async function ingreso(usuario = 'comprador'): Promise<string> {
  const clave = randomUUID();
  process.env['CLAVE_' + usuario.toUpperCase()] = clave;
  const respuesta = await request(app).post('/sesion').send({usuario,clave}).expect(200);
  return 'Bearer ' + respuesta.body.token;
}
