import type { NextFunction, Request, Response } from 'express';
import { crearPedido } from '../servicios/pedidos.service.ts';
import type { PedidoBodyLocals } from '../validaciones/pedidos.validaciones.ts';

/**
 * Controlador de POST /pedidos: crea un pedido, descuenta stock y devuelve
 * 201, 404 si el producto no pertenece a la cooperativa, o 409 si falta stock.
 */
export async function crearPedidoHandler(
  _req: Request,
  res: Response<unknown, PedidoBodyLocals>,
  next: NextFunction,
): Promise<void> {
  try {
    const { cooperativaId, productoId, cantidad } = res.locals;
    const resultado = await crearPedido({ cooperativaId, productoId, cantidad });

    if (resultado.estado === 'no_encontrado') {
      res.status(404).json({
        error: 'Producto no encontrado para esa cooperativa',
      });
      return;
    }

    if (resultado.estado === 'stock_insuficiente') {
      res.status(409).json({
        error: 'Stock insuficiente',
      });
      return;
    }

    res.status(201).json(resultado.pedido);
  } catch (err) {
    next(err);
  }
}
