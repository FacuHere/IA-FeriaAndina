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
type Ruta = '/' | '/crear-cuenta' | '/catalogo' | '/panel/pedidos' | '/historial' | '/panel/ventas';
type Enlace = { ruta: Ruta; etiqueta: string };

const rutasDisponibles: Ruta[] = ['/', '/crear-cuenta', '/catalogo', '/panel/pedidos', '/historial', '/panel/ventas'];
const leerRuta = (): Ruta => {
  const ruta = window.location.pathname.replace(/\/$/, '') || '/';
  return rutasDisponibles.includes(ruta as Ruta) ? (ruta as Ruta) : '/';
};
const dinero = (n: number | string) =>
  Number(n).toLocaleString('es-AR', {
    style: 'currency',
    currency: 'ARS',
    maximumFractionDigits: 0,
  });
const vacio: Producto = { id: 0, nombre: '', precio: 0, stock: 0 };

export function App() {
  const [sesion, entrar] = useState<Sesion | null>(null);
  const [registrarCooperativa, elegirTipoCuenta] = useState(false);
  const [usuarioRegistrado, recordarUsuario] = useState('');
  const [ruta, fijarRuta] = useState<Ruta>(leerRuta);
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
  const [errorCatalogo, informarErrorCatalogo] = useState('');
  const [actual, editar] = useState<Producto>(vacio);
  const [aviso, informar] = useState('');
  const [cargando, esperar] = useState(false);
  const [cargandoDatos, esperarDatos] = useState(false);
  const [cargandoHistorial, esperarHistorial] = useState(false);
  const [revision, refrescar] = useState(0);
  const admin = sesion?.rol === 'cooperativa';
  const registro = ruta === '/crear-cuenta';

  function navegar(destino: Ruta, reemplazar = false) {
    if (window.location.pathname !== destino) {
      if (reemplazar) window.history.replaceState(null, '', destino);
      else window.history.pushState(null, '', destino);
    }
    fijarRuta(destino);
    informar('');
  }

  useEffect(() => {
    const volver = () => fijarRuta(leerRuta());
    window.addEventListener('popstate', volver);
    return () => window.removeEventListener('popstate', volver);
  }, []);

  useEffect(() => {
    if (!sesion) return;
    const permitidas: Ruta[] = admin
      ? ['/catalogo', '/panel/pedidos', '/panel/ventas']
      : ['/catalogo', '/historial'];
    if (ruta === '/' || ruta === '/crear-cuenta' || !permitidas.includes(ruta)) {
      navegar('/catalogo', true);
    }
  }, [sesion, admin, ruta]);

  async function api<T>(
    endpoint: string,
    method = 'GET',
    body?: unknown,
    token = sesion?.token,
  ): Promise<T> {
    const respuesta = await fetch(endpoint, {
      method,
      headers: {
        ...(token ? { Authorization: 'Bearer ' + token } : {}),
        ...(body ? { 'Content-Type': 'application/json' } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    }).catch(() => {
      throw Error('No pudimos conectarnos. Revisá la conexión e intentá nuevamente.');
    });
    if (respuesta.status === 401 && token) salir();
    if (respuesta.status === 204) return null as T;
    const datos: unknown = await respuesta.json().catch(() => {
      throw Error('No pudimos cargar los datos. Intentá nuevamente.');
    });
    if (!respuesta.ok) {
      const mensaje =
        typeof datos === 'object' && datos !== null && 'error' in datos && typeof datos.error === 'string'
          ? datos.error
          : 'Revisá los datos e intentá nuevamente.';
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
    esperarDatos(false);
    navegar('/');
  }

  async function accion(tarea: () => Promise<void>) {
    esperar(true);
    informar('');
    try {
      await tarea();
      refrescar((n) => n + 1);
    } catch (error) {
      informar(error instanceof Error ? error.message : 'No se pudo completar la acción.');
    } finally {
      esperar(false);
    }
  }

  useEffect(() => {
    if (!sesion || !tienda || ruta !== '/catalogo') return;
    let vigente = true;
    esperarDatos(true);
    catalogo([]);
    informarErrorCatalogo('');
    const consulta = new URLSearchParams({ cooperativaId: String(tienda), pagina: String(pagina) });
    if (tecnica) consulta.set('tecnica', tecnica);
    api<Producto[]>('/productos?' + consulta)
      .then((resultado) => {
        if (vigente) catalogo(resultado);
      })
      .catch((error: Error) => {
        if (vigente) informarErrorCatalogo(error.message);
      })
      .finally(() => {
        if (vigente) esperarDatos(false);
      });
    return () => {
      vigente = false;
    };
  }, [sesion, tienda, ruta, pagina, tecnica, revision]);

  useEffect(() => {
    if (!admin || ruta !== '/panel/pedidos') return;
    let vigente = true;
    esperarDatos(true);
    recibir([]);
    api<Pedido[]>('/pedidos?periodo=' + periodo)
      .then((resultado) => {
        if (vigente) recibir(resultado);
      })
      .catch((error: Error) => {
        if (vigente) informar(error.message);
      })
      .finally(() => {
        if (vigente) esperarDatos(false);
      });
    return () => {
      vigente = false;
    };
  }, [sesion, ruta, periodo, revision]);

  useEffect(() => {
    if (!admin || ruta !== '/panel/ventas') return;
    let vigente = true;
    esperarDatos(true);
    medir([]);
    api<Venta[]>('/ventas')
      .then((resultado) => {
        if (vigente) medir(resultado);
      })
      .catch((error: Error) => {
        if (vigente) informar(error.message);
      })
      .finally(() => {
        if (vigente) esperarDatos(false);
      });
    return () => {
      vigente = false;
    };
  }, [sesion, ruta, revision]);

  useEffect(() => {
    if (sesion?.rol !== 'comprador' || !tienda || ruta !== '/catalogo') return;
    let vigente = true;
    api<string[]>('/tecnicas?cooperativaId=' + tienda)
      .then((opciones) => {
        if (vigente) listarTecnicas(opciones);
      })
      .catch((error: Error) => {
        if (vigente) informar(error.message);
      });
    return () => {
      vigente = false;
    };
  }, [sesion, tienda, ruta, revision]);

  useEffect(() => {
    if (sesion?.rol !== 'comprador' || ruta !== '/historial') return;
    let vigente = true;
    informarErrorHistorial('');
    esperarHistorial(true);
    api<Compra[]>('/mis-pedidos')
      .then((compras) => {
        if (vigente) guardarHistorial(compras);
      })
      .catch((error: Error) => {
        if (vigente) informarErrorHistorial(error.message);
      })
      .finally(() => {
        if (vigente) esperarHistorial(false);
      });
    return () => {
      vigente = false;
    };
  }, [sesion, ruta, revision]);

  function agregarAlCarrito(producto: Producto, cantidad: number) {
    const acumulada = (carrito.find((item) => item.id === producto.id)?.cantidad ?? 0) + cantidad;
    if (!Number.isInteger(cantidad) || cantidad < 1 || acumulada > producto.stock) {
      informar('La cantidad supera el stock disponible. Revisá las unidades.');
      return;
    }
    if (!carrito.some((item) => item.id === producto.id) && carrito.length >= 20) {
      informar('El pedido admite hasta 20 productos distintos.');
      return;
    }
    informar('');
    guardarCarrito((items) =>
      items.some((item) => item.id === producto.id)
        ? items.map((item) => item.id === producto.id ? { ...producto, cantidad: acumulada } : item)
        : [...items, { ...producto, cantidad }],
    );
  }

  function confirmarPedido() {
    if (!carrito.length || cargando) return;
    void accion(async () => {
      const resultado = await api<Pedido>('/pedidos', 'POST', {
        cooperativaId: tienda,
        items: carrito.map(({ id, cantidad }) => ({ productoId: id, cantidad })),
      });
      guardarCarrito([]);
      informar('Pedido #' + resultado.id + ' confirmado · ' + dinero(resultado.total));
    });
  }

  function login(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const datos = Object.fromEntries(new FormData(evento.currentTarget));
    void accion(async () => {
      const nuevaSesion = await api<Sesion>('/sesion', 'POST', datos, '');
      const opciones = await api<Tienda[]>('/cooperativas', 'GET', undefined, nuevaSesion.token);
      if (!opciones.length && nuevaSesion.rol === 'cooperativa') {
        throw Error('No encontramos una cooperativa para esta cuenta.');
      }
      listar(opciones);
      elegir(opciones[0]?.id ?? 0);
      entrar(nuevaSesion);
      if (ruta === '/' || ruta === '/crear-cuenta') navegar('/catalogo', true);
    });
  }

  function crearCuenta(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const datos = Object.fromEntries(new FormData(evento.currentTarget));
    void accion(async () => {
      const cuenta = await api<{ usuario: string }>('/registro', 'POST', datos, '');
      recordarUsuario(cuenta.usuario);
      elegirTipoCuenta(false);
      navegar('/');
      informar('Cuenta creada. Ingresá con tu usuario y clave.');
    });
  }

  function seleccionarTienda(valor: string) {
    if (carrito.length && !confirm('Al cambiar de cooperativa se vacía el carrito. ¿Continuar?')) return;
    guardarCarrito([]);
    elegir(Number(valor));
    paginar(1);
    filtrarTecnica('');
    listarTecnicas([]);
    catalogo([]);
  }

  function enlace(rutaDestino: Ruta, etiqueta: string, clase = '') {
    return (
      <a
        className={clase}
        href={rutaDestino}
        aria-current={ruta === rutaDestino ? 'page' : undefined}
        onClick={(evento) => {
          evento.preventDefault();
          navegar(rutaDestino);
        }}
      >
        {etiqueta}
      </a>
    );
  }

  const enlaces: Enlace[] = admin
    ? [
        { ruta: '/catalogo', etiqueta: 'Catálogo' },
        { ruta: '/panel/pedidos', etiqueta: 'Pedidos' },
        { ruta: '/panel/ventas', etiqueta: 'Ventas' },
      ]
    : [
        { ruta: '/catalogo', etiqueta: 'Catálogo' },
        { ruta: '/historial', etiqueta: 'Historial de compras' },
      ];
  const nombreTienda = tiendas.find((opcion) => opcion.id === tienda)?.nombre;

  return (
    <main className="feria">
      <header className="cabecera">
        <a className="marca" href={sesion ? '/catalogo' : '/'} onClick={(evento) => {
          evento.preventDefault();
          navegar(sesion ? '/catalogo' : '/');
        }}>
          <span className="marca-sello" aria-hidden="true"><span /></span>
          <span>
            <small>JUJUY · MERCADO COOPERATIVO</small>
            <strong>Feria Andina</strong>
          </span>
        </a>
        {sesion && (
          <>
            <nav className="navegacion" aria-label="Secciones">
              {enlaces.map((opcion) => (
                <span key={opcion.ruta}>{enlace(opcion.ruta, opcion.etiqueta)}</span>
              ))}
            </nav>
            <div className="cuenta-activa">
              <span>{admin ? 'Cooperativa' : 'Comprador'}</span>
              <button
                className="boton-salir"
                disabled={cargando}
                onClick={() => void accion(async () => {
                  await api('/sesion', 'DELETE');
                  salir();
                })}
              >
                Salir
              </button>
            </div>
          </>
        )}
      </header>

      <div className="aviso" role="status" aria-live="polite">{aviso}</div>

      {!sesion ? (
        <>
          <section className="bienvenida" aria-labelledby="titulo-bienvenida">
            <div className="bienvenida-texto">
              <p className="sobrelinea">Sabores, oficios y trabajo compartido</p>
              <h1 id="titulo-bienvenida">Lo que nace en los Andes, llega a tu mesa.</h1>
              <p>Encontrá productos de cooperativas jujeñas y hacé tus pedidos en un solo lugar.</p>
              <div className="sellos-bienvenida">
                <span>Productos regionales</span>
                <span>Compra directa</span>
              </div>
            </div>
            <div className="bienvenida-arte" aria-hidden="true" />
          </section>
          <div className="acceso-layout">
            <div className="acceso-contexto">
              <span className="marca-sello marca-sello-pequeno" aria-hidden="true"><span /></span>
              <h2>{registro ? 'Sumate a la feria' : 'Entrá a la feria'}</h2>
              <p>{registro
                ? 'Creá una cuenta para comprar o publicar productos desde tu cooperativa.'
                : 'Ingresá para descubrir productos, hacer pedidos o gestionar tu cooperativa.'}</p>
            </div>
            <form key={registro ? 'registro' : 'ingreso'} className="acceso" onSubmit={registro ? crearCuenta : login}>
              <h2>{registro ? 'Crear cuenta' : 'Ingresar'}</h2>
              {registro && (
                <label>
                  Tipo de cuenta
                  <select name="rol" value={registrarCooperativa ? 'cooperativa' : 'comprador'}
                    onChange={(evento) => elegirTipoCuenta(evento.target.value === 'cooperativa')}>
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
              {registro && <small id="ayuda-usuario" className="ayuda-formulario">De 3 a 32 letras minúsculas, números o guiones bajos.</small>}
              <label>
                Clave
                <input name="clave" type="password"
                  aria-describedby={registro ? 'ayuda-clave' : undefined}
                  autoComplete={registro ? 'new-password' : 'current-password'}
                  minLength={registro ? 12 : undefined} required />
              </label>
              {registro && <small id="ayuda-clave" className="ayuda-formulario">Usá al menos 12 caracteres.</small>}
              <div className="acciones-acceso">
                <button type="submit" disabled={cargando}>{registro ? 'Registrar cuenta' : 'Entrar'}</button>
                {registro
                  ? enlace('/', 'Ya tengo una cuenta', 'enlace-secundario')
                  : enlace('/crear-cuenta', 'Crear cuenta', 'enlace-secundario')}
              </div>
            </form>
          </div>
        </>
      ) : (
        <>
          <section className="franja-feria" aria-label="Mercado cooperativo jujeño">
            <div>
              <p className="sobrelinea">{admin ? 'Herramientas de la cooperativa' : 'Compra directa a las cooperativas'}</p>
              <h1>{admin ? 'Organizá la feria desde un solo lugar.' : 'Encontrá algo hecho con historia.'}</h1>
            </div>
          </section>
          <div className="panel-principal">
            <div className="encabezado-seccion">
              <div>
                <p className="sobrelinea">{admin ? 'Espacio de cooperativa' : 'Espacio de compra'}</p>
                <h2>{ruta === '/panel/pedidos' ? 'Pedidos' : ruta === '/historial' ? 'Historial de compras' : ruta === '/panel/ventas' ? 'Ventas por mes' : 'Catálogo'}</h2>
              </div>
              {admin && nombreTienda && <span className="etiqueta-tienda">{nombreTienda}</span>}
            </div>

            {ruta === '/catalogo' && !admin && (
              <div className="selector-tienda">
                <label>
                  Elegí una cooperativa
                  <select value={tienda} disabled={cargando || !tiendas.length}
                    onChange={(evento) => seleccionarTienda(evento.target.value)}>
                    {!tiendas.length && <option value={0}>Sin cooperativas disponibles</option>}
                    {tiendas.map((opcion) => <option key={opcion.id} value={opcion.id}>{opcion.nombre}</option>)}
                  </select>
                </label>
                <button className="boton-secundario" disabled={cargando} onClick={() => void accion(async () => {
                  const opciones = await api<Tienda[]>('/cooperativas');
                  listar(opciones);
                  if (!tienda && opciones.length) elegir(opciones[0].id);
                })}>Actualizar cooperativas</button>
              </div>
            )}

            {ruta === '/catalogo' && admin && (
              <section className="gestion-catalogo" aria-label="Gestión del catálogo">
                <form className="editor-producto" id="editor" key={actual.id}
                  onSubmit={(evento) => {
                    evento.preventDefault();
                    const datos = new FormData(evento.currentTarget);
                    const formulario = evento.currentTarget;
                    void accion(async () => {
                      await api(actual.id ? '/productos/' + actual.id : '/productos', actual.id ? 'PUT' : 'POST', {
                        nombre: datos.get('nombre'),
                        precio: Number(datos.get('precio')),
                        stock: Number(datos.get('stock')),
                        tecnica: datos.get('tecnica'),
                      });
                      formulario.reset();
                      editar(vacio);
                      informar(actual.id ? 'Cambios guardados.' : 'Producto publicado en el catálogo.');
                    });
                  }}>
                  <div>
                    <p className="sobrelinea">Catálogo de la cooperativa</p>
                    <h3>{actual.id ? 'Editar producto' : 'Publicar un producto'}</h3>
                  </div>
                  <div className="campos-producto">
                    <label>Nombre<input name="nombre" maxLength={100} defaultValue={actual.nombre} required /></label>
                    <label>Precio en pesos<input name="precio" type="number" min="0" defaultValue={actual.precio} required /></label>
                    <label>Stock<input name="stock" type="number" min="0" defaultValue={actual.stock} required /></label>
                    <label>Técnica (opcional)<input name="tecnica" maxLength={80} defaultValue={actual.tecnica ?? ''} /></label>
                  </div>
                  <div className="fila-acciones">
                    <button disabled={cargando}>{actual.id ? 'Guardar cambios' : 'Publicar producto'}</button>
                    {actual.id > 0 && <button type="button" className="boton-secundario" onClick={() => editar(vacio)}>Cancelar</button>}
                  </div>
                </form>
              </section>
            )}

            {ruta === '/catalogo' && (
              <div className={admin ? 'catalogo-vista' : 'catalogo-con-carrito'}>
                <section className="catalogo-vista" aria-labelledby="titulo-catalogo">
                  <div className="catalogo-controles">
                    <div>
                      <h3 id="titulo-catalogo">Productos de la feria</h3>
                      {admin
                        ? <p>Publicá productos y mantené actualizado el stock de tu cooperativa.</p>
                        : <p>El 10 % de descuento se aplica desde 10 unidades del mismo producto.</p>}
                    </div>
                    <div className="acciones-catalogo">
                    {!admin && (
                      <label className="filtro-tecnica">
                        Filtrar por técnica
                        <select value={tecnica} disabled={!tienda} onChange={(evento) => {
                          filtrarTecnica(evento.target.value);
                          paginar(1);
                        }}>
                          <option value="">Todas las técnicas</option>
                          {tecnica && !tecnicas.includes(tecnica) && <option value={tecnica}>{tecnica}</option>}
                          {tecnicas.map((opcion) => <option key={opcion}>{opcion}</option>)}
                        </select>
                      </label>
                    )}
                      <button className="boton-secundario" disabled={cargando || cargandoDatos}
                        onClick={() => { informar(''); informarErrorCatalogo(''); refrescar((n) => n + 1); }}>Actualizar catálogo</button>
                    </div>
                  </div>
                  {errorCatalogo ? <div className="estado-error" role="alert"><p>{errorCatalogo}</p>
                    <button className="boton-secundario" disabled={cargandoDatos} onClick={() => { informarErrorCatalogo(''); refrescar((n) => n + 1); }}>Intentar nuevamente</button></div>
                    : cargandoDatos ? <p className="estado-vacio">Cargando productos…</p> : (
                    <>
                      <div className="productos-grid">
                        {productos.map((producto, indice) => (
                          <article key={producto.id} className="producto-card">
                            <div className={'producto-ilustracion producto-ilustracion-' + (indice % 3)} aria-hidden="true">
                              <span>{producto.tecnica || 'Hecho en Jujuy'}</span>
                            </div>
                            <div className="producto-cuerpo">
                              <p className="producto-stock">{producto.stock ? producto.stock + ' disponibles' : 'Sin stock'}</p>
                              <h4>{producto.nombre}</h4>
                              {producto.tecnica && <p className="producto-tecnica">{producto.tecnica}</p>}
                              <strong className="producto-precio">{dinero(producto.precio)}</strong>
                              {admin ? (
                                <div className="fila-acciones">
                                  <button onClick={() => {
                                    editar(producto);
                                    document.getElementById('editor')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                                  }}>Editar</button>
                                  <button className="boton-secundario" disabled={cargando} onClick={() => {
                                    if (confirm('¿Archivar «' + producto.nombre + '»? Se retirará del catálogo y se conservarán pedidos y ventas.')) {
                                      void accion(async () => {
                                        await api('/productos/' + producto.id, 'DELETE');
                                        editar(vacio);
                                        informar('Producto archivado.');
                                      });
                                    }
                                  }}>Archivar</button>
                                </div>
                              ) : producto.stock > 0 && (
                                <form className="form-agregar" onSubmit={(evento) => {
                                  evento.preventDefault();
                                  const cantidad = Number(new FormData(evento.currentTarget).get('cantidad'));
                                  agregarAlCarrito(producto, cantidad);
                                }}>
                                  <label>Cantidad<input type="number" name="cantidad" min={1} max={producto.stock} defaultValue={1} required /></label>
                                  <button disabled={cargando}>Agregar al carrito</button>
                                </form>
                              )}
                            </div>
                          </article>
                        ))}
                      </div>
                      {!productos.length && <p className="estado-vacio">No encontramos productos con estos filtros. Probá otra técnica o actualizá el catálogo.</p>}
                    </>
                  )}
                  <div className="paginacion">
                    <button className="boton-secundario" disabled={pagina === 1 || cargando || cargandoDatos} onClick={() => paginar(pagina - 1)}>Anterior</button>
                    <span>Página {pagina}</span>
                    <button className="boton-secundario" disabled={productos.length < 20 || cargando || cargandoDatos} onClick={() => paginar(pagina + 1)}>Siguiente</button>
                  </div>
                </section>
                {!admin && (
                  <aside className="carrito-compra" aria-label="Tu pedido">
                    <p className="sobrelinea">Resumen</p>
                    <h3>Tu pedido</h3>
                    <p className="nombre-cooperativa">{nombreTienda || 'Elegí una cooperativa'}</p>
                    {!carrito.length && <p className="estado-vacio">Sumá productos del catálogo para empezar.</p>}
                    <ul>
                      {carrito.map((item) => (
                        <li key={item.id}>
                          <div><strong>{item.nombre}</strong><small>{dinero(item.precio)} por unidad</small></div>
                          <div className="item-carrito-acciones">
                            <label>Unidades<input type="number" min={1} max={item.stock} value={item.cantidad} disabled={cargando}
                              onChange={(evento) => {
                                const cantidad = evento.currentTarget.valueAsNumber;
                                if (Number.isInteger(cantidad) && cantidad >= 1 && cantidad <= item.stock) {
                                  guardarCarrito((items) => items.map((actualItem) => actualItem.id === item.id ? { ...actualItem, cantidad } : actualItem));
                                }
                              }} /></label>
                            <button type="button" className="quitar-item" disabled={cargando} aria-label={'Quitar ' + item.nombre}
                              onClick={() => guardarCarrito((items) => items.filter((actualItem) => actualItem.id !== item.id))}>Quitar</button>
                          </div>
                        </li>
                      ))}
                    </ul>
                    <p className="total-pedido"><span>Total estimado</span><strong>{dinero(carrito.reduce((total, item) => {
                      const subtotal = item.precio * item.cantidad;
                      return total + subtotal - (item.cantidad >= 10 ? Math.round(subtotal * 0.1) : 0);
                    }, 0))}</strong></p>
                    <button className="confirmar-pedido" disabled={!carrito.length || cargando} onClick={confirmarPedido}>Confirmar pedido</button>
                  </aside>
                )}
              </div>
            )}

            {ruta === '/panel/pedidos' && admin && (
              <section className="seccion-operativa" aria-labelledby="titulo-pedidos">
                <div className="controles-seccion">
                  <div><h3 id="titulo-pedidos">Pedidos recibidos</h3><p>Prepará cada pedido y marcá la entrega cuando esté listo.</p></div>
                  <label>Mostrar<select value={periodo} onChange={(evento) => elegirPeriodo(evento.target.value)}>
                    <option value="hoy">Pedidos de hoy</option><option value="todos">Todos los pedidos</option>
                  </select></label>
                </div>
                {cargandoDatos ? <p className="estado-vacio">Cargando pedidos…</p> : !pedidos.length
                  ? <p className="estado-vacio">{periodo === 'hoy' ? 'Todavía no hay pedidos de hoy.' : 'Todavía no hay pedidos. Cuando recibas uno, aparecerá acá.'}</p>
                  : <div className="lista-pedidos">{pedidos.map((pedido) => (
                    <article className="pedido-fila" key={pedido.id}>
                      <div className="pedido-dato"><span className="pedido-numero">Pedido #{pedido.id}</span><h4>{pedido.nombre}</h4>
                        <p>{pedido.cantidad} unidades · {dinero(pedido.total)}</p></div>
                      <span className={'estado-pedido estado-' + pedido.estado}>{pedido.estado}</span>
                      {pedido.estado !== 'entregado' && <button disabled={cargando} onClick={() => void accion(async () => {
                        await api('/pedidos/' + pedido.id, 'PATCH', { estado: pedido.estado === 'recibido' ? 'preparado' : 'entregado' });
                        informar('Pedido actualizado.');
                      })}>{pedido.estado === 'recibido' ? 'Marcar preparado' : 'Marcar entregado'}</button>}
                    </article>
                  ))}</div>}
              </section>
            )}

            {ruta === '/historial' && !admin && (
              <section className="seccion-operativa" aria-labelledby="titulo-historial">
                <div className="controles-seccion"><div><h3 id="titulo-historial">Tus compras</h3><p>Consultá el estado y el detalle de cada pedido.</p></div>
                  <button className="boton-secundario" disabled={cargandoHistorial} onClick={() => refrescar((n) => n + 1)}>Actualizar historial</button></div>
                {cargandoHistorial ? <p className="estado-vacio">Cargando historial…</p> : errorHistorial
                  ? <div className="estado-error" role="alert"><p>{errorHistorial}</p><button className="boton-secundario" onClick={() => refrescar((n) => n + 1)}>Intentar nuevamente</button></div>
                  : historial?.length === 0 ? <p className="estado-vacio">Todavía no hay compras. Visitá el catálogo para hacer tu primer pedido.</p>
                    : <div className="historial-lista">{historial?.map((compra) => (
                      <article className="compra-card" key={compra.id}>
                        <div className="compra-cabecera"><div><span className="pedido-numero">Pedido #{compra.id}</span><h4>{compra.cooperativa}</h4></div>
                          <span className={'estado-pedido estado-' + compra.estado}>{compra.estado}</span></div>
                        <p className="fecha-compra">{new Date(compra.creadoEn).toLocaleDateString('es-AR', { dateStyle: 'long' })}</p>
                        <ul>{compra.items.map((item) => <li key={item.productoId}><span>{item.cantidad} × {item.nombre}</span><strong>{dinero(item.total)}</strong></li>)}</ul>
                        <p className="total-pedido"><span>Total</span><strong>{dinero(compra.total)}</strong></p>
                      </article>
                    ))}</div>}
              </section>
            )}

            {ruta === '/panel/ventas' && admin && (
              <section className="seccion-operativa" aria-labelledby="titulo-ventas">
                <div className="controles-seccion"><div><h3 id="titulo-ventas">Ventas por mes y producto</h3><p>Solo incluye pedidos entregados por tu cooperativa.</p></div></div>
                {cargandoDatos ? <p className="estado-vacio">Cargando ventas…</p> : !ventas.length
                  ? <p className="estado-vacio">Las ventas aparecerán acá cuando entregues un pedido.</p>
                  : <div className="tabla-ventas" role="table" aria-label="Ventas agrupadas por mes y producto">
                    <div className="fila-venta fila-venta-titulo" role="row"><span role="columnheader">Mes</span><span role="columnheader">Producto</span><span role="columnheader">Unidades</span><span role="columnheader">Total</span></div>
                    {ventas.map((venta) => <div className="fila-venta" role="row" key={venta.mes + '-' + venta.id}>
                      <span role="cell">{venta.mes}</span><strong role="cell">{venta.nombre}</strong><span role="cell">{venta.unidades}</span><strong role="cell">{dinero(venta.total)}</strong>
                    </div>)}
                  </div>}
              </section>
            )}
          </div>
        </>
      )}
      <footer className="pie-feria"><span>Feria Andina</span><span>Trabajo cooperativo de Jujuy</span></footer>
    </main>
  );
}
