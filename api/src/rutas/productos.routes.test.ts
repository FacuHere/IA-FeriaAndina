import { ingreso } from '../ingresoPrueba.ts';
import { beforeAll as iniciar } from 'vitest';
let acceso: string;
iniciar(async () => { acceso = await ingreso(); });
import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Producto } from '../servicios/productos.service.ts';

const { queryMock } = vi.hoisted(() => ({
  queryMock: vi.fn<
    (sql: string, params: readonly (number | string | null)[]) => Promise<{ rows: Producto[] }>
  >(),
}));

vi.mock('../servicios/db.ts', () => ({
  pool: {
    query: queryMock,
  },
}));

import { app } from '../app.ts';

describe('GET /productos', () => {
  beforeEach(() => {
    queryMock.mockReset();
  });

  it('devuelve 200 con los productos de la cooperativa usando pagina 1 por defecto', async () => {
    const productosMock: Producto[] = [
      { id: 1, nombre: 'Quinoa orgánica 500g', precio: 2500, stock: 12 },
      { id: 2, nombre: 'Miel de altura 250g', precio: 3200, stock: 8 },
    ];
    queryMock.mockResolvedValueOnce({ rows: productosMock });

    const respuesta = await request(app).get('/productos').set('Authorization', acceso).query({ cooperativaId: '3' });

    expect(respuesta.status).toBe(200);
    expect(respuesta.body).toEqual(productosMock);
    expect(queryMock).toHaveBeenCalledTimes(1);

    const [sql, parametros] = queryMock.mock.calls[0];
    expect(sql).toContain('SELECT id, nombre, precio, stock');
    expect(sql).not.toMatch(/SELECT\s+\*/i);
    expect(sql).toContain('$1');
    expect(sql).toContain('$2');
    expect(sql).toContain('$3');
    expect(parametros).toEqual([3, 20, 0, null]);
  });

  it('calcula el OFFSET correctamente cuando se indica pagina >= 1', async () => {
    queryMock.mockResolvedValueOnce({ rows: [] });

    const respuesta = await request(app)
      .get('/productos').set('Authorization', acceso)
      .query({ cooperativaId: '5', pagina: '3' });

    expect(respuesta.status).toBe(200);
    expect(respuesta.body).toEqual([]);
    expect(queryMock).toHaveBeenCalledWith(expect.any(String), [5, 20, 40, null]);
  });

  it('rechaza un filtro de técnica repetido', async () => {
    await request(app).get('/productos').set('Authorization', acceso)
      .query({ cooperativaId: '1', tecnica: ['Telar', 'Cerámica'] }).expect(400);
    expect(queryMock).not.toHaveBeenCalled();
  });

  it('devuelve 400 cuando falta cooperativaId', async () => {
    const respuesta = await request(app).get('/productos').set('Authorization', acceso);

    expect(respuesta.status).toBe(400);
    expect(respuesta.body).toEqual({
      error: 'cooperativaId es obligatorio y debe ser un entero positivo',
    });
    expect(queryMock).not.toHaveBeenCalled();
  });

  it.each(['0', '-1', 'abc', '1.5'])(
    'devuelve 400 cuando cooperativaId es inválido (%s)',
    async (valorInvalido) => {
      const respuesta = await request(app)
        .get('/productos').set('Authorization', acceso)
        .query({ cooperativaId: valorInvalido });

      expect(respuesta.status).toBe(400);
      expect(respuesta.body).toEqual({
        error: 'cooperativaId es obligatorio y debe ser un entero positivo',
      });
      expect(queryMock).not.toHaveBeenCalled();
    },
  );

  it('devuelve 400 cuando cooperativaId se envía repetido como array', async () => {
    const respuesta = await request(app)
      .get('/productos').set('Authorization', acceso)
      .query({ cooperativaId: ['1', '2'] });

    expect(respuesta.status).toBe(400);
    expect(respuesta.body).toEqual({
      error: 'cooperativaId es obligatorio y debe ser un entero positivo',
    });
    expect(queryMock).not.toHaveBeenCalled();
  });

  it.each(['0', '-2', 'dos', '1.5'])(
    'devuelve 400 cuando pagina es inválida (%s)',
    async (paginaInvalida) => {
      const respuesta = await request(app)
        .get('/productos').set('Authorization', acceso)
        .query({ cooperativaId: '1', pagina: paginaInvalida });

      expect(respuesta.status).toBe(400);
      expect(respuesta.body).toEqual({
        error: 'pagina debe ser un entero mayor o igual a 1',
      });
      expect(queryMock).not.toHaveBeenCalled();
    },
  );

  it('devuelve 500 genérico sin exponer detalles de la base ante un error inesperado', async () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    queryMock.mockRejectedValueOnce(new Error('connection refused to postgres:5432'));

    const respuesta = await request(app).get('/productos').set('Authorization', acceso).query({ cooperativaId: '1' });

    expect(respuesta.status).toBe(500);
    expect(respuesta.body).toEqual({ error: 'Error interno del servidor' });
    expect(JSON.stringify(respuesta.body)).not.toContain('postgres');
    expect(JSON.stringify(respuesta.body)).not.toContain('5432');
    expect(errorSpy).toHaveBeenCalledTimes(1);

    errorSpy.mockRestore();
  });
});
