import { Router, type RequestHandler, type Response } from 'express';
import { randomBytes, timingSafeEqual, createHash } from 'node:crypto';
import { pool } from '../servicios/db.ts';
import { crearCuenta } from '../controladores/cuentas.controller.ts';
import { autenticarCuenta } from '../servicios/cuentas.service.ts';
import { usuariosDemo, usuarioValido, validarRegistro } from '../validaciones/cuentas.validaciones.ts';

type Sesion = {
  usuario: string;
  rol: 'comprador' | 'cooperativa';
  cooperativaId: number | null;
  vence: number;
};
const sesiones = new Map<string, Sesion>();
const resumen = (texto: string) => createHash('sha256').update(texto).digest();
const fallo = (res: Response, codigo: number, error: string) => {
  res.status(codigo).json({ error });
};
const entero = (v: unknown): v is number =>
  typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= 2147483647;
export const gestion = Router();

gestion.post('/registro', validarRegistro, crearCuenta);

gestion.post('/sesion', async (req, res, next) => {
  const { usuario, clave } = req.body ?? {};
  if (typeof usuario !== 'string' || typeof clave !== 'string')
    return fallo(res, 400, 'Completá usuario y clave');
  let cooperativaId: number | null;
  const demo = usuariosDemo.get(usuario);
  if (demo) {
    const esperada = process.env[demo[0]];
    if (!esperada || esperada.length < 12 || !timingSafeEqual(resumen(clave), resumen(esperada)))
      return fallo(res, 401, 'Credenciales inválidas');
    cooperativaId = demo[1];
  } else {
    if (!usuarioValido(usuario) || clave.length < 12 || Buffer.byteLength(clave) > 128)
      return fallo(res, 401, 'Credenciales inválidas');
    try {
      const cuenta = await autenticarCuenta(usuario, clave);
      if (!cuenta) return fallo(res, 401, 'Credenciales inválidas');
      cooperativaId = cuenta.cooperativaId;
    } catch (error) {
      next(error);
      return;
    }
  }
  const token = randomBytes(32).toString('hex');
  const rol = cooperativaId === null ? 'comprador' : 'cooperativa';
  for (const [k, v] of sesiones) if (v.vence <= Date.now()) sesiones.delete(k);
  sesiones.set(token, { usuario, rol, cooperativaId, vence: Date.now() + 3600000 });
  res.set('Cache-Control', 'no-store').json({ token, rol, cooperativaId });
});

gestion.use((req, res, next) => {
  const token =
    req.get('authorization')?.match(/^Bearer ([a-f0-9]{64})$/)?.[1] ?? '';
  const sesion = sesiones.get(token);
  if (!sesion || sesion.vence <= Date.now())
    return fallo(res, 401, 'Iniciá sesión');
  if (req.method === 'DELETE' && req.path === '/sesion') {
    sesiones.delete(token);
    res.sendStatus(204);
    return;
  }
  res.locals.sesion = sesion;
  next();
});

const soloCooperativa: RequestHandler = (_req, res, next) => {
  if (res.locals.sesion.rol !== 'cooperativa')
    return fallo(res, 403, 'Se requiere cooperativa');
  next();
};
export const soloComprador: RequestHandler = (_req, res, next) => {
  if (res.locals.sesion.rol !== 'comprador')
    return fallo(res, 403, 'Se requiere comprador');
  next();
};
export const validarAlcance: RequestHandler = (_req, res, next) => {
  const propia = res.locals.sesion.cooperativaId;
  if (propia !== null && propia !== res.locals.cooperativaId)
    return fallo(res, 403, 'Cooperativa incorrecta');
  next();
};
type Consulta = (
  req: Parameters<RequestHandler>[0],
  res: Response,
  propia: number,
) => Promise<void>;
const ejecutar =
  (consulta: Consulta): RequestHandler =>
  (req, res, next) => {
    if (
      req.params.id &&
      (!/^\d+$/.test(req.params.id) ||
        !entero(Number(req.params.id)) ||
        !Number(req.params.id))
    )
      return fallo(res, 400, 'Identificador inválido');
    consulta(req, res, res.locals.sesion.cooperativaId).catch(next);
  };
gestion.get(
  '/cooperativas',
  ejecutar(async (_req, res, propia) => {
    res.json(
      (
        await pool.query(
          'SELECT id,nombre FROM cooperativa WHERE $1::integer IS NULL OR id=$1 ORDER BY nombre',
          [propia],
        )
      ).rows,
    );
  }),
);
const guardar = ejecutar(async (req, res, propia) => {
  const { nombre, precio, stock, tecnica } = req.body ?? {};
  if (
    typeof nombre !== 'string' ||
    !nombre.trim() ||
    nombre.length > 100 ||
    !entero(precio) ||
    !entero(stock) ||
    (tecnica !== undefined &&
      (typeof tecnica !== 'string' || tecnica.trim().length > 80 || tecnica.includes('\0')))
  )
    return fallo(res, 400, 'Revisá nombre, precio, stock y técnica (hasta 80 caracteres)');
  const campos = [propia, nombre.trim(), precio, stock, typeof tecnica === 'string' ? tecnica.trim() : null];
  const resultado =
    req.method === 'POST'
      ? await pool.query(
          `INSERT INTO producto(cooperativa_id,nombre,precio,stock,tecnica)
           VALUES ($1,$2,$3,$4,NULLIF($5,'')) RETURNING id,nombre,precio,stock,tecnica`,
          campos,
        )
      : await pool.query(
          `UPDATE producto SET nombre=$2,precio=$3,stock=$4,
           tecnica=CASE WHEN $5::text IS NULL THEN tecnica ELSE NULLIF($5,'') END
           WHERE cooperativa_id=$1 AND id=$6 AND activo RETURNING id,nombre,precio,stock,tecnica`,
          [...campos, req.params.id],
        );
  if (!resultado.rowCount) return fallo(res, 404, 'Producto no disponible');
  res.status(req.method === 'POST' ? 201 : 200).json(resultado.rows[0]);
});
gestion.post('/productos', soloCooperativa, guardar);
gestion.put('/productos/:id', soloCooperativa, guardar);
gestion.delete(
  '/productos/:id',
  soloCooperativa,
  ejecutar(async (req, res, propia) => {
    const r = await pool.query(
      'UPDATE producto SET activo=false WHERE id=$1 AND cooperativa_id=$2 AND activo',
      [req.params.id, propia],
    );
    if (!r.rowCount) return fallo(res, 404, 'Producto no disponible');
    res.sendStatus(204);
  }),
);
gestion.get(
  '/pedidos',
  soloCooperativa,
  ejecutar(async (req, res, propia) => {
    const { periodo } = req.query;
    if (periodo !== undefined && periodo !== 'hoy' && periodo !== 'todos')
      return fallo(res, 400, 'Elegí hoy o todos para consultar los pedidos');
    res.json(
      (
        await pool.query(
          `WITH reloj AS (
      SELECT date_trunc('day', now() AT TIME ZONE 'America/Argentina/Jujuy') AS inicio
    )
    SELECT p.id, string_agg(d.nombre, ', ' ORDER BY d.producto_id) AS nombre,
    p.cantidad,p.total,p.estado FROM pedido p
    JOIN detalle_pedido d ON d.pedido_id=p.id
    CROSS JOIN reloj
    WHERE p.cooperativa_id=$1 AND (NOT $2::boolean OR (
      p.creado_en >= (reloj.inicio AT TIME ZONE 'America/Argentina/Jujuy')
      AND p.creado_en < ((reloj.inicio + interval '1 day') AT TIME ZONE 'America/Argentina/Jujuy')
    ))
    GROUP BY p.id
    ORDER BY CASE WHEN $2::boolean THEN
      CASE p.estado WHEN 'recibido' THEN 1 WHEN 'preparado' THEN 2 ELSE 3 END
    END, p.id DESC`,
          [propia, periodo === 'hoy'],
        )
      ).rows,
    );
  }),
);
gestion.get(
  '/mis-pedidos',
  soloComprador,
  ejecutar(async (_req, res) => {
    const sesion: Sesion = res.locals.sesion;
    const resultado = await pool.query(
      `SELECT p.id, c.nombre AS cooperativa, p.creado_en AS "creadoEn", p.estado, p.total,
       json_agg(json_build_object('productoId', d.producto_id, 'nombre', d.nombre,
         'cantidad', d.cantidad, 'total', d.total) ORDER BY d.producto_id) AS items
       FROM pedido p JOIN cooperativa c ON c.id = p.cooperativa_id
       JOIN detalle_pedido d ON d.pedido_id = p.id
       WHERE p.comprador_usuario = $1
       GROUP BY p.id, c.nombre ORDER BY p.id DESC LIMIT 50`,
      [sesion.usuario],
    );
    res.set('Cache-Control', 'no-store').json(resultado.rows);
  }),
);
gestion.patch(
  '/pedidos/:id',
  soloCooperativa,
  ejecutar(async (req, res, propia) => {
    const estado = req.body?.estado;
    if (estado !== 'preparado' && estado !== 'entregado')
      return fallo(res, 400, 'Estado inválido');
    const r = await pool.query(
      `UPDATE pedido SET estado=$1, entregado_en=CASE WHEN $1='entregado' THEN now() ELSE NULL END
    WHERE id=$2 AND cooperativa_id=$3 AND estado=$4 RETURNING id,estado`,
      [
        estado,
        req.params.id,
        propia,
        estado === 'preparado' ? 'recibido' : 'preparado',
      ],
    );
    if (!r.rowCount) return fallo(res, 409, 'Cambio no disponible');
    res.json(r.rows[0]);
  }),
);
gestion.get(
  '/ventas',
  soloCooperativa,
  ejecutar(async (_req, res, propia) => {
    res.json(
      (
        await pool.query(
          `SELECT a.id,a.nombre,to_char(p.entregado_en AT TIME ZONE 'America/Argentina/Jujuy','YYYY-MM') AS mes,
    sum(d.cantidad)::text AS unidades,sum(d.total)::text AS total
    FROM pedido p JOIN detalle_pedido d ON d.pedido_id=p.id
    JOIN producto a ON a.id=d.producto_id AND a.cooperativa_id=p.cooperativa_id
    WHERE p.cooperativa_id=$1 AND p.estado='entregado'
    GROUP BY a.id,a.nombre,mes ORDER BY mes DESC, sum(d.total) DESC`,
          [propia],
        )
      ).rows,
    );
  }),
);
