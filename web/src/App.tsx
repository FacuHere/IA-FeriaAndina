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
type ItemCarrito = Producto & { cantidad: number };
type Compra = {
  id: number;
  cooperativa: string;
  creadoEn: string;
  estado: string;
  total: number;
  items: { productoId: number; nombre: string; cantidad: number; total: number }[];
};
const dinero = (n: number | string) =>
  Number(n).toLocaleString('es-AR', {
    style: 'currency',
    currency: 'ARS',
    maximumFractionDigits: 0,
  });
const vacio = { id: 0, nombre: '', precio: 0, stock: 0 };
export function App() {
  const [sesion, entrar] = useState<Sesion | null>(null);
  const [registro, mostrarRegistro] = useState(false);
  const [registrarCooperativa, elegirTipoCuenta] = useState(false);
  const [usuarioRegistrado, recordarUsuario] = useState('');
  const [tiendas, listar] = useState<Tienda[]>([]);
  const [tienda, elegir] = useState(0);
  const [pagina, paginar] = useState(1);
  const [tecnica, filtrarTecnica] = useState('');
  const [tecnicas, listarTecnicas] = useState<string[]>([]);
  const [periodo, elegirPeriodo] = useState('hoy');
  const [productos, catalogo] = useState<Producto[]>([]);
  const [pedidos, recibir] = useState<Pedido[]>([]);
  const [ventas, medir] = useState<Venta[]>([]);
  const [carrito, guardarCarrito] = useState<ItemCarrito[]>([]);
  const [historial, guardarHistorial] = useState<Compra[] | null>(null);
  const [errorHistorial, informarErrorHistorial] = useState('');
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
    filtrarTecnica('');
    listarTecnicas([]);
    elegirPeriodo('hoy');
    catalogo([]);
    recibir([]);
    medir([]);
    guardarCarrito([]);
    guardarHistorial(null);
    informarErrorHistorial('');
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
    const consulta = new URLSearchParams({ cooperativaId: String(tienda), pagina: String(pagina) });
    if (tecnica) consulta.set('tecnica', tecnica);
    Promise.all([
      api<Producto[]>('/productos?' + consulta),
      admin ? api<Pedido[]>('/pedidos?periodo=' + periodo) : [],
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
  }, [sesion, tienda, pagina, tecnica, periodo, revision]);
  useEffect(() => {
    if (sesion?.rol !== 'comprador' || !tienda) return;
    let vigente = true;
    api<string[]>('/tecnicas?cooperativaId=' + tienda)
      .then((opciones) => {
        if (vigente) listarTecnicas(opciones);
      })
      .catch((e: Error) => {
        if (vigente) informar(e.message);
      });
    return () => { vigente = false; };
  }, [sesion, tienda, revision]);
  useEffect(() => {
    if (sesion?.rol !== 'comprador') return;
    let vigente = true;
    informarErrorHistorial('');
    api<Compra[]>('/mis-pedidos')
      .then((compras) => {
        if (vigente) guardarHistorial(compras);
      })
      .catch((e: Error) => {
        if (vigente) informarErrorHistorial(e.message);
      });
    return () => { vigente = false; };
  }, [sesion, revision]);

  function agregarAlCarrito(producto: Producto, cantidad: number) {
    const nuevaCantidad = (carrito.find((item) => item.id === producto.id)?.cantidad ?? 0) + cantidad;
    if (!Number.isInteger(cantidad) || cantidad < 1 || nuevaCantidad > producto.stock) {
      informar('Revisá la cantidad disponible.');
      return;
    }
    if (!carrito.some((item) => item.id === producto.id) && carrito.length >= 20) {
      informar('Podés sumar hasta 20 productos distintos por pedido.');
      return;
    }
    informar('');
    guardarCarrito((items) =>
      items.some((item) => item.id === producto.id)
        ? items.map((item) => item.id === producto.id ? { ...producto, cantidad: nuevaCantidad } : item)
        : [...items, { ...producto, cantidad }],
    );
  }

  function confirmarPedido() {
    if (!carrito.length || cargando) return;
    void accion(async () => {
      const r = await api<Pedido>('/pedidos', 'POST', {
        cooperativaId: tienda,
        items: carrito.map(({ id, cantidad }) => ({ productoId: id, cantidad })),
      });
      guardarCarrito([]);
      informar('Pedido #' + r.id + ' confirmado · ' + dinero(r.total));
    });
  }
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
      if (!opciones.length && s.rol === 'cooperativa')
        throw Error('No encontramos una cooperativa para esta cuenta.');
      listar(opciones);
      elegir(opciones[0]?.id ?? 0);
      entrar(s);
    });
  }
  function crearCuenta(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const datos = Object.fromEntries(new FormData(e.currentTarget));
    void accion(async () => {
      const cuenta = await api<{ usuario: string }>('/registro', 'POST', datos);
      recordarUsuario(cuenta.usuario);
      mostrarRegistro(false);
      elegirTipoCuenta(false);
      informar('Cuenta creada. Ingresá con tu usuario y clave.');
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
        <form key={registro ? 'registro' : 'ingreso'} className="acceso" onSubmit={registro ? crearCuenta : login}>
          <h2>{registro ? 'Creá tu cuenta' : 'Ingresá a la feria'}</h2>
          {registro && (
            <label>
              Tipo de cuenta
              <select name="rol" value={registrarCooperativa ? 'cooperativa' : 'comprador'}
                onChange={(e) => elegirTipoCuenta(e.target.value === 'cooperativa')}>
                <option value="comprador">Comprador</option>
                <option value="cooperativa">Cooperativa</option>
              </select>
            </label>
          )}
          {registro && registrarCooperativa && (
            <label>
              Nombre de la cooperativa
              <input name="nombreCooperativa" maxLength={100} required />
            </label>
          )}
          <label>
            Usuario
            <input name="usuario" autoComplete="username" required
              aria-describedby={registro ? 'ayuda-usuario' : undefined}
              defaultValue={registro ? '' : usuarioRegistrado}
              pattern={registro ? '[a-z0-9_]{3,32}' : undefined} />
          </label>
          {registro && <small id="ayuda-usuario">De 3 a 32 letras minúsculas, números o guiones bajos.</small>}
          <label>
            Clave
            <input
              name="clave"
              type="password"
              aria-describedby={registro ? 'ayuda-clave' : undefined}
              autoComplete={registro ? 'new-password' : 'current-password'}
              minLength={registro ? 12 : undefined}
              required
            />
          </label>
          {registro && <small id="ayuda-clave">Usá al menos 12 caracteres.</small>}
          <div className="acciones-acceso">
            <button type="submit" disabled={cargando}>
              {registro ? 'Registrar cuenta' : 'Entrar'}
            </button>
            <button type="button" className="accion-secundaria" disabled={cargando} onClick={() => {
              mostrarRegistro(!registro);
              elegirTipoCuenta(false);
              informar('');
            }}>
              {registro ? 'Ya tengo una cuenta' : 'Crear cuenta'}
            </button>
          </div>
        </form>
      ) : (
        <>
          <div className="fila">
            <label>
              {admin ? 'Tu cooperativa' : 'Elegí una cooperativa'}
              <select
                value={tienda}
                disabled={admin || cargando || !tiendas.length}
                onChange={(e) => {
                  if (carrito.length && !confirm('Al cambiar de cooperativa se vacía el carrito. ¿Continuar?')) return;
                  guardarCarrito([]);
                  elegir(+e.target.value);
                  paginar(1);
                  filtrarTecnica('');
                  listarTecnicas([]);
                  informar('');
                  catalogo([]);
                }}
              >
                {!tiendas.length && <option value={0}>Sin cooperativas disponibles</option>}
                {tiendas.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.nombre}
                  </option>
                ))}
              </select>
            </label>
            <button
              disabled={cargando}
              onClick={() =>
                void accion(async () => {
                  if (admin) return;
                  const opciones = await api<Tienda[]>('/cooperativas');
                  listar(opciones);
                  if (!tienda && opciones.length) elegir(opciones[0].id);
                })
              }
            >
              Actualizar
            </button>
          </div>
          {admin && (
            <>
              <div className="fila">
                <h2>Pedidos</h2>
                <label>
                  Período
                  <select value={periodo} onChange={(e) => {
                    recibir([]);
                    elegirPeriodo(e.target.value);
                  }}>
                    <option value="hoy">Hoy</option>
                    <option value="todos">Todos los pedidos</option>
                  </select>
                </label>
              </div>
              {!pedidos.length && <p>{periodo === 'hoy' ? 'Todavía no hay pedidos de hoy.' : 'Todavía no hay pedidos.'}</p>}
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
                        tecnica: f.get('tecnica'),
                      },
                    );
                    form.reset();
                    editar(vacio);
                    informar(actual.id ? 'Cambios guardados' : 'Producto publicado en el catálogo');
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
                  <label>
                    Técnica (opcional)
                    <input name="tecnica" maxLength={80} defaultValue={actual.tecnica ?? ''} />
                  </label>
                  <button disabled={cargando}>{actual.id ? 'Guardar cambios' : 'Publicar'}</button>
                  {actual.id > 0 && (
                    <button type="button" onClick={() => editar(vacio)}>
                      Cancelar
                    </button>
                  )}
                </div>
              </form>
            </>
          )}
          <div className={admin ? undefined : 'mercado-comprador'}>
          <div>
          <h2>Catálogo · Página {pagina}</h2>
          {!admin && (
            <>
              <p>10 % de descuento desde 10 unidades del mismo producto.</p>
              <label>
                Filtrar por técnica
                <select value={tecnica} disabled={!tienda} onChange={(e) => {
                  filtrarTecnica(e.target.value);
                  paginar(1);
                }}>
                  <option value="">Todas las técnicas</option>
                  {tecnica && !tecnicas.includes(tecnica) && <option value={tecnica}>{tecnica}</option>}
                  {tecnicas.map((opcion) => <option key={opcion}>{opcion}</option>)}
                </select>
              </label>
            </>
          )}
          <section>
            {productos.map((p) => (
              <article key={p.id}>
                <small>{p.stock ? p.stock + ' disponibles' : 'Sin stock'}</small>
                <h3>{p.nombre}</h3>
                {p.tecnica && <p>{p.tecnica}</p>}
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
                      className="accion-secundaria"
                      disabled={cargando}
                      onClick={() => {
                        if (confirm('¿Archivar «' + p.nombre + '»? Se retirará del catálogo y se conservarán sus pedidos y ventas.'))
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
                        agregarAlCarrito(p, cantidad);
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
                      <button disabled={cargando}>Agregar al carrito</button>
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
          </div>
          {!admin && (
            <aside className="carrito-compra" aria-label="Tu pedido">
              <h2>Tu pedido</h2>
              <p>{tiendas.find((t) => t.id === tienda)?.nombre}</p>
              {!carrito.length && <p>Agregá productos del catálogo.</p>}
              <ul>
                {carrito.map((item) => (
                  <li key={item.id}>
                    <strong>{item.nombre}</strong>
                    <div className="fila">
                      <label>
                        Unidades de {item.nombre}
                        <input type="number" min={1} max={item.stock} value={item.cantidad}
                          disabled={cargando}
                          onChange={(e) => {
                            const cantidad = e.currentTarget.valueAsNumber;
                            if (Number.isInteger(cantidad) && cantidad >= 1 && cantidad <= item.stock)
                              guardarCarrito((items) => items.map((i) => i.id === item.id ? { ...i, cantidad } : i));
                          }} />
                      </label>
                      <button type="button" disabled={cargando}
                        aria-label={'Quitar ' + item.nombre}
                        onClick={() => guardarCarrito((items) => items.filter((i) => i.id !== item.id))}>Quitar</button>
                    </div>
                  </li>
                ))}
              </ul>
              <p className="fila"><b>Total estimado</b><strong>{dinero(carrito.reduce((total, item) => {
                const subtotal = item.precio * item.cantidad;
                return total + subtotal - (item.cantidad >= 10 ? Math.round(subtotal * 0.1) : 0);
              }, 0))}</strong></p>
              <button disabled={!carrito.length || cargando} onClick={confirmarPedido}>Confirmar pedido</button>
            </aside>
          )}
          </div>
          {!admin && (
            <div aria-label="Historial de compras">
              <h2>Historial de compras</h2>
              {errorHistorial && <p>{errorHistorial}</p>}
              {!errorHistorial && historial === null && <p>Cargando compras…</p>}
              {historial?.length === 0 && <p>Todavía no hay compras.</p>}
              {historial?.map((compra) => (
                <article key={compra.id}>
                  <div className="fila">
                    <b>Pedido #{compra.id} · {compra.cooperativa}</b>
                    <span>{compra.estado} · {new Date(compra.creadoEn).toLocaleDateString('es-AR')}</span>
                  </div>
                  <ul>
                    {compra.items.map((item) => (
                      <li key={item.productoId}>{item.cantidad} × {item.nombre} · {dinero(item.total)}</li>
                    ))}
                  </ul>
                  <strong>Total {dinero(compra.total)}</strong>
                </article>
              ))}
            </div>
          )}
        </>
      )}
    </main>
  );
}
