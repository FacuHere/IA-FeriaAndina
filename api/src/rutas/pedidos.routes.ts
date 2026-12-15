import { soloComprador } from './gestion.ts';
import { Router } from 'express';
import { crearPedidoHandler } from '../controladores/pedidos.controller.ts';
import { validarCrearPedido } from '../validaciones/pedidos.validaciones.ts';

export const pedidosRouter = Router();

pedidosRouter.post('/pedidos', soloComprador, validarCrearPedido, crearPedidoHandler);
