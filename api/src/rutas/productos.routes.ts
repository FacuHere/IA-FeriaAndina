import { validarAlcance } from './gestion.ts';
import { Router } from 'express';
import { listarProductos, listarTecnicas } from '../controladores/productos.controller.ts';
import { validarConsultaProductos } from '../validaciones/productos.validaciones.ts';

export const productosRouter = Router();

productosRouter.get('/productos', validarConsultaProductos, validarAlcance, listarProductos);
productosRouter.get('/tecnicas', validarConsultaProductos, validarAlcance, listarTecnicas);
