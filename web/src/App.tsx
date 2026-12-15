import { useEffect, useState, type FormEvent } from 'react';
import type { Producto } from './catalogo/catalogoSlice';
import './feria.css';

type Sesion = {
  token: string;
  rol: 'comprador' | 'cooperativa';
  cooperativaId: number | null;
};
type Tienda = { id: number; nombre: string };
type Pedido = Tienda & { cantidad: number; total: number; estado: string };
type Venta = Tienda & { mes: string; unidades: string; total: string };
const dinero = (n: number | string) =>
  Number(n).toLocaleString('es-AR', {
    style: 'currency',
    currency: 'ARS',
    maximumFractionDigits: 0,
  });
const vacio = { id: 0, nombre: '', precio: 0, stock: 0 };
export function App() {
  const [sesion, entrar] = useState<Sesion | null>(null);
  const [tiendas, listar] = useState<Tienda[]>([]);
  const [tienda, elegir] = useState(0);
  const [pagina, paginar] = useState(1);
  const [productos, catalogo] = useState<Producto[]>([]);
  const [pedidos, recibir] = useState<Pedido[]>([]);
  const [ventas, medir] = useState<Venta[]>([]);
  const [actual, editar] = useState<Producto>(vacio);
  const [aviso, informar] = useState('');
  const [cargando, esperar] = useState(false);
  const [revision, refrescar] = useState(0);
  const admin = sesion?.rol === 'cooperativa';
  async function api<T>(
    ruta: string,
    method = 'GET',
    body?: unknown,
    token = sesion?.token,
  ): Promise<T> {
    const r = await fetch(ruta, {
      method,
      headers: {
        ...(token ? { Authorization: 'Bearer ' + token } : {}),
        ...(body ? { 'Content-Type': 'application/json' } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    }).catch(() => {
      throw Error('No pudimos conectarnos. Intentá nuevamente.');
    });
    if (r.status === 401 && token) salir();
    if (r.status === 204) return null as T;
    const datos: unknown = await r.json().catch(() => {
      throw Error('No pudimos cargar los datos. Intentá nuevamente.');
    });
    if (!r.ok) {
      const mensaje =
        typeof datos === 'object' &&
        datos !== null &&
        'error' in datos &&
        typeof datos.error === 'string'
          ? datos.error
          : 'Revisá los datos';
      throw Error(mensaje);
    }
    return datos as T;
  }
  function salir() {
    entrar(null);
    listar([]);
    elegir(0);
    paginar(1);
    catalogo([]);
    recibir([]);
    medir([]);
    editar(vacio);
    informar('');
  }
  async function accion(tarea: () => Promise<void>) {
    esperar(true);
    informar('');
    try {
      await tarea();
      refrescar((n) => n + 1);
    } catch (e) {
      informar(e instanceof Error ? e.message : 'No se pudo completar');
    } finally {
      esperar(false);
    }
  }
  useEffect(() => {
    if (!sesion || !tienda) return;
    let vigente = true;
    catalogo([]);
    Promise.all([
      api<Producto[]>(
        '/productos?cooperativaId=' + tienda + '&pagina=' + pagina,
      ),
      admin ? api<Pedido[]>('/pedidos') : [],
      admin ? api<Venta[]>('/ventas') : [],
    ])
      .then(([p, q, v]) => {
        if (vigente) {
          catalogo(p);
          recibir(q);
          medir(v);
        }
      })
      .catch((e) => {
        if (vigente) informar(e.message);
      });
    return () => {
      vigente = false;
    };
  }, [sesion, tienda, pagina, revision]);
  function login(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const datos = Object.fromEntries(new FormData(e.currentTarget));
    void accion(async () => {
      const s = await api<Sesion>('/sesion', 'POST', datos);
      const opciones = await api<Tienda[]>(
        '/cooperativas',
        'GET',
        undefined,
        s.token,
      );
      if (!opciones.length) throw Error('Cargá las cooperativas de la demo');
      listar(opciones);
      elegir(opciones[0].id);
      entrar(s);
    });
  }
  return (
    <main className="feria">
      <header>
        <div>
          <small>JUJUY · MERCADO COOPERATIVO</small>
          <h1>Feria Andina</h1>
        </div>
        {sesion && (
          <button
            disabled={cargando}
            onClick={() =>
              void accion(async () => {
                await api('/sesion', 'DELETE');
                salir();
              })
            }
          >
            Salir
          </button>
        )}
      </header>
      <div role="status">{aviso}</div>
      {!sesion ? (
        <form className="acceso" onSubmit={login}>
          <h2>Ingresá a la feria</h2>
          <label>
            Usuario
            <input name="usuario" autoComplete="username" required />
          </label>
          <label>
            Clave
            <input
              name="clave"
              type="password"
              autoComplete="current-password"
              required
            />
          </label>
          <button disabled={cargando}>Entrar</button>
        </form>
      ) : (
        <>
          <div className="fila">
            <label>
              {admin ? 'Tu cooperativa' : 'Elegí una cooperativa'}
              <select
                value={tienda}
                disabled={admin || cargando}
                onChange={(e) => {
                  elegir(+e.target.value);
                  paginar(1);
                  informar('');
                  catalogo([]);
                }}
              >
                {tiendas.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.nombre}
                  </option>
                ))}
              </select>
            </label>
            <button
              disabled={cargando}
              onClick={() => {
                informar('');
                refrescar((n) => n + 1);
              }}
            >
              Actualizar
            </button>
          </div>
          {admin && (
            <>
              <h2>Pedidos</h2>
              {!pedidos.length && <p>Todavía no hay pedidos.</p>}
              {pedidos.map((p) => (
                <article key={p.id} className="fila">
                  <div>
                    <b>
                      #{p.id} · {p.nombre}
                    </b>
                    <p>
                      {p.cantidad} unidades · {dinero(p.total)} · {p.estado}
                    </p>
                  </div>
                  {p.estado !== 'entregado' && (
                    <button
                      disabled={cargando}
                      onClick={() =>
                        void accion(async () => {
                          await api('/pedidos/' + p.id, 'PATCH', {
                            estado:
                              p.estado === 'recibido'
                                ? 'preparado'
                                : 'entregado',
                          });
                          informar('Pedido actualizado');
                        })
                      }
                    >
                      {p.estado === 'recibido'
                        ? 'Marcar preparado'
                        : 'Entregar'}
                    </button>
                  )}
                </article>
              ))}
              <h2>Ventas por mes y producto</h2>
              {!ventas.length && (
                <p>Las ventas aparecen al entregar el pedido.</p>
              )}
              {ventas.map((v) => (
                <article className="fila" key={v.mes + '-' + v.id}>
                  <span>
                    {v.mes} · {v.nombre} × {v.unidades}
                  </span>
                  <b>{dinero(v.total)}</b>
                </article>
              ))}
              <form
                id="editor"
                key={actual.id}
                onSubmit={(e) => {
                  e.preventDefault();
                  const f = new FormData(e.currentTarget);
                  const form = e.currentTarget;
                  void accion(async () => {
                    await api(
                      actual.id ? '/productos/' + actual.id : '/productos',
                      actual.id ? 'PUT' : 'POST',
                      {
                        nombre: f.get('nombre'),
                        precio: Number(f.get('precio')),
                        stock: Number(f.get('stock')),
                      },
                    );
                    form.reset();
                    editar(vacio);
                    informar('Producto guardado');
                  });
                }}
              >
                <h2>{actual.id ? 'Editar producto' : 'Publicar producto'}</h2>
                <div className="fila">
                  <label>
                    Nombre
                    <input
                      name="nombre"
                      maxLength={100}
                      defaultValue={actual.nombre}
                      required
                    />
                  </label>
                  <label>
                    Precio en pesos
                    <input
                      name="precio"
                      type="number"
                      min="0"
                      defaultValue={actual.precio}
                      required
                    />
                  </label>
                  <label>
                    Stock
                    <input
                      name="stock"
                      type="number"
                      min="0"
                      defaultValue={actual.stock}
                      required
                    />
                  </label>
                  <button disabled={cargando}>Guardar</button>
                  {actual.id > 0 && (
                    <button type="button" onClick={() => editar(vacio)}>
                      Cancelar
                    </button>
                  )}
                </div>
              </form>
            </>
          )}
          <h2>Catálogo · Página {pagina}</h2>
          {!admin && (
            <p>10 % de descuento desde 10 unidades del mismo producto.</p>
          )}
          <section>
            {productos.map((p) => (
              <article key={p.id}>
                <small>{p.stock ? p.stock + ' disponibles' : 'Agotado'}</small>
                <h3>{p.nombre}</h3>
                <strong>{dinero(p.precio)}</strong>
                {admin ? (
                  <div className="fila">
                    <button
                      onClick={() => {
                        editar(p);
                        document.getElementById('editor')?.scrollIntoView();
                      }}
                    >
                      Editar
                    </button>
                    <button
                      disabled={cargando}
                      onClick={() => {
                        if (confirm('¿Archivar ' + p.nombre + '?'))
                          void accion(async () => {
                            await api('/productos/' + p.id, 'DELETE');
                            editar(vacio);
                            informar('Producto archivado');
                          });
                      }}
                    >
                      Archivar
                    </button>
                  </div>
                ) : (
                  p.stock > 0 && (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        const cantidad = Number(
                          new FormData(e.currentTarget).get('cantidad'),
                        );
                        const subtotal = cantidad * p.precio;
                        if (
                          !confirm(
                            '¿Confirmar ' +
                              cantidad +
                              ' × ' +
                              p.nombre +
                              ' por ' +
                              dinero(
                                subtotal -
                                  (cantidad >= 10
                                    ? Math.round(subtotal * 0.1)
                                    : 0),
                              ) +
                              '?',
                          )
                        )
                          return;
                        void accion(async () => {
                          const r = await api<Pedido>('/pedidos', 'POST', {
                            cooperativaId: tienda,
                            productoId: p.id,
                            cantidad,
                          });
                          informar(
                            'Pedido #' +
                              r.id +
                              ' confirmado · ' +
                              dinero(r.total),
                          );
                        });
                      }}
                    >
                      <label>
                        Cantidad
                        <input
                          type="number"
                          name="cantidad"
                          min={1}
                          max={p.stock}
                          defaultValue={1}
                          required
                        />
                      </label>
                      <button disabled={cargando}>Pedir</button>
                    </form>
                  )
                )}
              </article>
            ))}
          </section>
          {!productos.length && <p>Sin productos en esta página.</p>}
          <footer className="fila">
            <button
              disabled={pagina === 1 || cargando}
              onClick={() => paginar(pagina - 1)}
            >
              Anterior
            </button>
            <button
              disabled={productos.length < 20 || cargando}
              onClick={() => paginar(pagina + 1)}
            >
              Siguiente
            </button>
          </footer>
        </>
      )}
    </main>
  );
}
