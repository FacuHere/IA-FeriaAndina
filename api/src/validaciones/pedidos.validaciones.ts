import type { NextFunction, Request, Response } from 'express';

export interface PedidoBodyLocals {
  cooperativaId: number;
  productoId: number;
  cantidad: number;
}

export const MAX_ENTERO_POSTGRES = 2_147_483_647;

function leerEnteroPositivoDeObjeto(objeto: object, clave: string): number | null {
  if (!Object.prototype.hasOwnProperty.call(objeto, clave)) {
    return null;
  }

  const valor = Object.getOwnPropertyDescriptor(objeto, clave)?.value;
  if (
    typeof valor !== 'number' ||
    !Number.isSafeInteger(valor) ||
    valor < 1 ||
    valor > MAX_ENTERO_POSTGRES
  ) {
    return null;
  }

  return valor;
}

/**
 * Valida que el cuerpo de POST /pedidos incluya cooperativaId, productoId y cantidad
 * como enteros positivos y los guarda en res.locals.
 */
export function validarCrearPedido(
  req: Request,
  res: Response<unknown, PedidoBodyLocals>,
  next: NextFunction,
): void {
  if (typeof req.body !== 'object' || req.body === null || Array.isArray(req.body)) {
    res.status(400).json({
      error: 'El cuerpo debe ser un objeto JSON válido',
    });
    return;
  }

  const cooperativaId = leerEnteroPositivoDeObjeto(req.body, 'cooperativaId');
  if (cooperativaId === null) {
    res.status(400).json({
      error: 'cooperativaId es obligatorio y debe ser un entero positivo',
    });
    return;
  }

  const productoId = leerEnteroPositivoDeObjeto(req.body, 'productoId');
  if (productoId === null) {
    res.status(400).json({
      error: 'productoId es obligatorio y debe ser un entero positivo',
    });
    return;
  }

  const cantidad = leerEnteroPositivoDeObjeto(req.body, 'cantidad');
  if (cantidad === null) {
    res.status(400).json({
      error: 'cantidad es obligatorio y debe ser un entero positivo',
    });
    return;
  }

  res.locals.cooperativaId = cooperativaId;
  res.locals.productoId = productoId;
  res.locals.cantidad = cantidad;

  next();
}
