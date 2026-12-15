import { Router, type RequestHandler, type Response } from 'express';
import { randomBytes, timingSafeEqual, createHash } from 'node:crypto';
import { pool } from '../servicios/db.ts';

type Sesion = {
  rol: 'comprador' | 'cooperativa';
  cooperativaId: number | null;
  vence: number;
};
const sesiones = new Map<string, Sesion>();
const usuarios = new Map<string, [string, number | null]>([
  ['comprador', ['CLAVE_COMPRADOR', null]],
  ['valle', ['CLAVE_VALLE', 1]],
  ['puna', ['CLAVE_PUNA', 2]],
]);
const resumen = (texto: string) => createHash('sha256').update(texto).digest();
const fallo = (res: Response, codigo: number, error: string) => {
  res.status(codigo).json({ error });
};
const entero = (v: unknown): v is number =>
  typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= 2147483647;
export const gestion = Router();

gestion.post('/sesion', (req, res) => {
  const { usuario, clave } = req.body ?? {};
  if (typeof usuario !== 'string' || typeof clave !== 'string')
    return fallo(res, 400, 'Completá usuario y clave');
  const cuenta = usuarios.get(usuario);
  const esperada = cuenta && process.env[cuenta[0]];
  if (
    !cuenta ||
    !esperada ||
    esperada.length < 12 ||
    !timingSafeEqual(resumen(clave), resumen(esperada))
  )
    return fallo(res, 401, 'Credenciales inválidas');
  const token = randomBytes(32).toString('hex');
  const cooperativaId = cuenta[1];
  const rol = cooperativaId === null ? 'comprador' : 'cooperativa';
  for (const [k, v] of sesiones) if (v.vence <= Date.now()) sesiones.delete(k);
  sesiones.set(token, { rol, cooperativaId, vence: Date.now() + 3600000 });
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
  const { nombre, precio, stock } = req.body ?? {};
  if (
    typeof nombre !== 'string' ||
    !nombre.trim() ||
    nombre.length > 100 ||
    !entero(precio) ||
    !entero(stock)
  )
    return fallo(res, 400, 'Revisá nombre, precio y stock');
  const campos = [propia, nombre.trim(), precio, stock];
  const resultado =
    req.method === 'POST'
      ? await pool.query(
          'INSERT INTO producto(cooperativa_id,nombre,precio,stock) VALUES ($1,$2,$3,$4) RETURNING id,nombre,precio,stock',
          campos,
        )
      : await pool.query(
          'UPDATE producto SET nombre=$2,precio=$3,stock=$4 WHERE cooperativa_id=$1 AND id=$5 AND activo RETURNING id,nombre,precio,stock',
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
  ejecutar(async (_req, res, propia) => {
    res.json(
      (
        await pool.query(
          `SELECT p.id,a.nombre,p.cantidad,p.total,p.estado FROM pedido p
    JOIN producto a ON a.id=p.producto_id AND a.cooperativa_id=p.cooperativa_id
    WHERE p.cooperativa_id=$1 ORDER BY p.id DESC`,
          [propia],
        )
      ).rows,
    );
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
    sum(p.cantidad)::text AS unidades,sum(p.total)::text AS total
    FROM pedido p JOIN producto a ON a.id=p.producto_id AND a.cooperativa_id=p.cooperativa_id
    WHERE p.cooperativa_id=$1 AND p.estado='entregado'
    GROUP BY a.id,a.nombre,mes ORDER BY mes DESC, sum(p.total) DESC`,
          [propia],
        )
      ).rows,
    );
  }),
);
