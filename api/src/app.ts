import { gestion } from './rutas/gestion.ts';
import express, { type NextFunction, type Request, type Response } from 'express';
import { pedidosRouter } from './rutas/pedidos.routes.ts';
import { productosRouter } from './rutas/productos.routes.ts';

/**
 * Crea y configura la aplicación Express con rutas y manejo genérico de errores.
 */
export function crearApp() {
  const app = express();
  app.disable('x-powered-by');

  app.use(express.json());
  app.use(gestion);
  app.use(productosRouter);
  app.use(pedidosRouter);

  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof SyntaxError && 'status' in err && err.status === 400) {
      res.status(400).json({ error: 'JSON inválido en el cuerpo de la petición' });
      return;
    }

    console.error('Error inesperado en la API:', err);
    res.status(500).json({ error: 'Error interno del servidor' });
  });

  return app;
}

export const app = crearApp();
