import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, it, vi } from 'vitest';
import { App } from './App';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.history.replaceState(null, '', '/');
});

it('registra una cooperativa y deja listo el ingreso con ese usuario', async () => {
  const usuario = userEvent.setup();
  const llamadas = vi.fn(async () =>
    Response.json({ usuario: 'nueva_coop', rol: 'cooperativa', cooperativaId: 3 }, { status: 201 }),
  );
  vi.stubGlobal('fetch', llamadas);
  render(<App />);
  await usuario.click(screen.getByRole('link', { name: 'Crear cuenta' }));
  expect(screen.queryByLabelText('Nombre de la cooperativa')).not.toBeInTheDocument();
  await usuario.selectOptions(screen.getByLabelText('Tipo de cuenta'), 'cooperativa');
  await usuario.type(screen.getByLabelText('Nombre de la cooperativa'), 'Cooperativa Nueva');
  await usuario.type(screen.getByLabelText('Usuario'), 'nueva_coop');
  const clave = 'solo para esta prueba';
  await usuario.type(screen.getByLabelText('Clave'), clave);
  await usuario.click(screen.getByRole('button', { name: 'Registrar cuenta' }));
  expect(await screen.findByText('Cuenta creada. Ingresá con tu usuario y clave.')).toBeInTheDocument();
  expect(screen.getByLabelText('Usuario')).toHaveValue('nueva_coop');
  expect(screen.getByLabelText('Clave')).toHaveValue('');
  expect(llamadas).toHaveBeenCalledWith('/registro', expect.objectContaining({
    method: 'POST',
    body: JSON.stringify({
      rol: 'cooperativa', nombreCooperativa: 'Cooperativa Nueva', usuario: 'nueva_coop', clave,
    }),
  }));
});
it('el comprador agrega unidades al carrito, confirma y ve el total del servidor', async () => {
  const usuario = userEvent.setup();
  const llamadas = vi.fn(async (ruta: string) => {
    const datos =
      ruta === '/sesion'
        ? { token: 'prueba', rol: 'comprador', cooperativaId: null }
        : ruta === '/cooperativas'
          ? [{ id: 1, nombre: 'Valle' }]
          : ruta === '/pedidos'
            ? { id: 7, total: 900 }
            : ruta === '/mis-pedidos'
              ? []
              : ruta.startsWith('/tecnicas')
                ? ['Telar']
                : [
                    { id: 3, nombre: 'Manta', precio: 100, stock: 10, tecnica: 'Telar' },
                    { id: 4, nombre: 'Poncho', precio: 250, stock: 0, tecnica: 'Telar' },
                  ];
    return Response.json(datos);
  });
  vi.stubGlobal('fetch', llamadas);
  vi.stubGlobal(
    'confirm',
    vi.fn(() => true),
  );
  render(<App />);
  await usuario.type(screen.getByLabelText('Usuario'), 'comprador');
  await usuario.type(screen.getByLabelText('Clave'), 'prueba');
  await usuario.click(screen.getByText('Entrar'));
  await screen.findByRole('option', { name: 'Telar' });
  await usuario.selectOptions(screen.getByLabelText('Filtrar por técnica'), 'Telar');
  expect(await screen.findByText('Sin stock')).toBeInTheDocument();
  expect(llamadas).toHaveBeenCalledWith(
    '/productos?cooperativaId=1&pagina=1&tecnica=Telar', expect.any(Object),
  );
  const cantidad = await screen.findByLabelText('Cantidad');
  await usuario.clear(cantidad);
  await usuario.type(cantidad, '10');
  await usuario.click(screen.getByText('Agregar al carrito'));
  await usuario.click(screen.getByText('Confirmar pedido'));
  expect(
    await screen.findByText(/Pedido #7 confirmado.*900/),
  ).toBeInTheDocument();
  expect(llamadas).toHaveBeenCalledWith(
    '/pedidos',
    expect.objectContaining({
      method: 'POST',
      body: JSON.stringify({ cooperativaId: 1, items: [{ productoId: 3, cantidad: 10 }] }),
    }),
  );
  expect(screen.queryByText('Guardar')).not.toBeInTheDocument();
});

it('explica una respuesta vacía y recupera el catálogo al actualizar', async () => {
  const usuario = userEvent.setup();
  let responderCatalogo = false;
  vi.stubGlobal(
    'fetch',
    vi.fn(async (ruta: string) => {
      if (ruta === '/sesion') {
        return Response.json({
          token: 'prueba',
          rol: 'cooperativa',
          cooperativaId: 1,
        });
      }
      if (ruta === '/cooperativas')
        return Response.json([{ id: 1, nombre: 'Valle' }]);
      if (ruta.startsWith('/productos')) {
        return responderCatalogo
          ? Response.json([{ id: 3, nombre: 'Manta', precio: 100, stock: 10 }])
          : new Response(null, { status: 502 });
      }
      return Response.json([]);
    }),
  );
  render(<App />);
  await usuario.type(screen.getByLabelText('Usuario'), 'valle');
  await usuario.type(screen.getByLabelText('Clave'), 'prueba');
  await usuario.click(screen.getByText('Entrar'));
  expect(
    await screen.findByText('No pudimos cargar los datos. Intentá nuevamente.'),
  ).toBeInTheDocument();
  responderCatalogo = true;
  await usuario.click(screen.getByRole('button', { name: 'Actualizar catálogo' }));
  expect(await screen.findByText('Manta')).toBeInTheDocument();
  expect(screen.getByRole('status')).toBeEmptyDOMElement();
});

it('abre el historial del comprador en su propia ruta y conserva el acceso directo', async () => {
  window.history.replaceState(null, '', '/historial');
  const usuario = userEvent.setup();
  vi.stubGlobal('fetch', vi.fn(async (ruta: string) => {
    if (ruta === '/sesion') return Response.json({ token: 'prueba', rol: 'comprador', cooperativaId: null });
    if (ruta === '/cooperativas') return Response.json([{ id: 1, nombre: 'Cooperativa Valle' }]);
    if (ruta === '/mis-pedidos') return Response.json([]);
    return Response.json([]);
  }));

  render(<App />);
  await usuario.type(screen.getByLabelText('Usuario'), 'comprador');
  await usuario.type(screen.getByLabelText('Clave'), 'clave de prueba');
  await usuario.click(screen.getByRole('button', { name: 'Entrar' }));

  expect(await screen.findByRole('heading', { name: 'Tus compras' })).toBeInTheDocument();
  expect(window.location.pathname).toBe('/historial');
  expect(screen.getByRole('link', { name: 'Historial de compras' })).toHaveAttribute('aria-current', 'page');
  expect(screen.getByText(/Todavía no hay compras/)).toBeInTheDocument();
});

it('usa rutas de panel para pedidos y ventas sin cambiar las URLs de la API', async () => {
  window.history.replaceState(null, '', '/panel/pedidos');
  const usuario = userEvent.setup();
  const llamadas = vi.fn(async (ruta: string) => {
    if (ruta === '/sesion') return Response.json({ token: 'prueba', rol: 'cooperativa', cooperativaId: 1 });
    if (ruta === '/cooperativas') return Response.json([{ id: 1, nombre: 'Cooperativa Valle' }]);
    return Response.json([]);
  });
  vi.stubGlobal('fetch', llamadas);

  render(<App />);
  await usuario.type(screen.getByLabelText('Usuario'), 'cooperativa');
  await usuario.type(screen.getByLabelText('Clave'), 'clave de prueba');
  await usuario.click(screen.getByText('Entrar'));

  expect(await screen.findByRole('heading', { name: 'Pedidos' })).toBeInTheDocument();
  expect(window.location.pathname).toBe('/panel/pedidos');
  expect(llamadas).toHaveBeenCalledWith('/pedidos?periodo=hoy', expect.any(Object));

  await usuario.click(screen.getByRole('link', { name: 'Ventas' }));
  expect(await screen.findByRole('heading', { name: 'Ventas por mes' })).toBeInTheDocument();
  expect(window.location.pathname).toBe('/panel/ventas');
  expect(llamadas).toHaveBeenCalledWith('/ventas', expect.any(Object));
});
