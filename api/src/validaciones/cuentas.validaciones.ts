import type { RequestHandler } from 'express';

export const usuarioValido = (usuario: string) =>
  usuario.length >= 3 && usuario.length <= 32 && !/[^a-z0-9_]/.test(usuario);
export const usuariosDemo = new Map<string, [string, number | null]>([
  ['comprador', ['CLAVE_COMPRADOR', null]],
  ['valle', ['CLAVE_VALLE', 1]],
  ['puna', ['CLAVE_PUNA', 2]],
]);

export type Registro = {
  usuario: string;
  clave: string;
  nombreCooperativa: string | null;
};

export const validarRegistro: RequestHandler = (req, res, next) => {
  const { usuario, clave, rol, nombreCooperativa } = req.body ?? {};
  const nombre = typeof nombreCooperativa === 'string' ? nombreCooperativa.trim() : '';
  if (typeof usuario !== 'string' || !usuarioValido(usuario)) {
    res.status(400).json({ error: 'Usá entre 3 y 32 letras minúsculas, números o guiones bajos para el usuario.' });
    return;
  }
  if (usuariosDemo.has(usuario)) {
    res.status(409).json({ error: 'Ese usuario no está disponible.' });
    return;
  }
  if (typeof clave !== 'string' || clave.length < 12 || Buffer.byteLength(clave) > 128) {
    res.status(400).json({ error: 'La clave debe tener al menos 12 caracteres y hasta 128 bytes.' });
    return;
  }
  if (
    (rol !== 'comprador' && rol !== 'cooperativa') ||
    (rol === 'cooperativa' && (!nombre || nombre.length > 100 || nombre.includes('\0'))) ||
    (rol === 'comprador' && nombreCooperativa !== undefined)
  ) {
    res.status(400).json({ error: 'Elegí un tipo de cuenta e indicá el nombre si registrás una cooperativa.' });
    return;
  }
  res.locals.registro = { usuario, clave, nombreCooperativa: nombre || null } satisfies Registro;
  next();
};
