import type { NextFunction, Request, Response } from 'express';
import type { ItemPedido } from '../servicios/pedidos.service.ts';

export interface PedidoBodyLocals {
  sesion: { usuario: string };
  cooperativaId: number;
  items: ItemPedido[];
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

  if (Object.prototype.hasOwnProperty.call(req.body, 'items')) {
    const entrada: unknown = req.body.items;
    if (!Array.isArray(entrada) || entrada.length < 1 || entrada.length > 20) {
      res.status(400).json({ error: 'Incluí de 1 a 20 productos por pedido' });
      return;
    }
    const items: ItemPedido[] = [];
    const productos = new Set<number>();
    for (const dato of entrada as unknown[]) {
      if (!dato || typeof dato !== 'object' || Array.isArray(dato)) {
        res.status(400).json({ error: 'Revisá los productos del pedido' });
        return;
      }
      const productoId = leerEnteroPositivoDeObjeto(dato, 'productoId');
      const cantidad = leerEnteroPositivoDeObjeto(dato, 'cantidad');
      if (productoId === null || cantidad === null || productos.has(productoId)) {
        res.status(400).json({ error: 'Usá productos distintos y cantidades enteras positivas' });
        return;
      }
      productos.add(productoId);
      items.push({ productoId, cantidad });
    }
    res.locals.cooperativaId = cooperativaId;
    res.locals.items = items;
    next();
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
  res.locals.items = [{ productoId, cantidad }];

  next();
}
