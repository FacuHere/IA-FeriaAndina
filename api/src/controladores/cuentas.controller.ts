import type { RequestHandler } from 'express';
import { registrarCuenta } from '../servicios/cuentas.service.ts';
import type { Registro } from '../validaciones/cuentas.validaciones.ts';

export const crearCuenta: RequestHandler = async (_req, res, next) => {
  try {
    const registro: Registro = res.locals.registro;
    const cuenta = await registrarCuenta(registro);
    res.set('Cache-Control', 'no-store');
    if (!cuenta) {
      res.status(409).json({ error: 'Ese usuario no está disponible.' });
      return;
    }
    res.status(201).json(cuenta);
  } catch (error) {
    next(error);
  }
};
