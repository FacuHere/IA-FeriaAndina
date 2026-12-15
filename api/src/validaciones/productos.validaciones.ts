import type { NextFunction, Request, Response } from 'express';

export interface ConsultaProductosLocals {
  cooperativaId: number;
  pagina: number;
  tecnica: string | null;
}

function parsearEnteroPositivo(valor: unknown): number | null {
  if (typeof valor !== 'string' || !/^\d+$/.test(valor)) {
    return null;
  }

  const numero = Number(valor);
  if (!Number.isSafeInteger(numero) || numero < 1) {
    return null;
  }

  return numero;
}

/**
 * Valida que cooperativaId sea un entero positivo obligatorio
 * y que pagina, si se envía, sea un entero mayor o igual a 1.
 * Guarda ambos valores numéricos en res.locals.
 */
export function validarConsultaProductos(
  req: Request,
  res: Response<unknown, ConsultaProductosLocals>,
  next: NextFunction,
): void {
  const cooperativaId = parsearEnteroPositivo(req.query.cooperativaId);
  if (cooperativaId === null) {
    res.status(400).json({
      error: 'cooperativaId es obligatorio y debe ser un entero positivo',
    });
    return;
  }

  let pagina = 1;
  if (req.query.pagina !== undefined) {
    const paginaParseada = parsearEnteroPositivo(req.query.pagina);
    if (paginaParseada === null) {
      res.status(400).json({
        error: 'pagina debe ser un entero mayor o igual a 1',
      });
      return;
    }
    pagina = paginaParseada;
  }

  res.locals.cooperativaId = cooperativaId;
  res.locals.pagina = pagina;
  const { tecnica } = req.query;
  if (tecnica !== undefined &&
    (typeof tecnica !== 'string' || !tecnica.trim() || tecnica.trim().length > 80 || tecnica.includes('\0'))) {
    res.status(400).json({ error: 'La técnica debe tener entre 1 y 80 caracteres' });
    return;
  }
  res.locals.tecnica = typeof tecnica === 'string' ? tecnica.trim() : null;

  next();
}
