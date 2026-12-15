import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, it, vi } from 'vitest';
import { App } from './App';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});
it('el comprador confirma diez unidades y ve el total del servidor', async () => {
  const usuario = userEvent.setup();
  const llamadas = vi.fn(async (ruta: string) => {
    const datos =
      ruta === '/sesion'
        ? { token: 'prueba', rol: 'comprador', cooperativaId: null }
        : ruta === '/cooperativas'
          ? [{ id: 1, nombre: 'Valle' }]
          : ruta === '/pedidos'
            ? { id: 7, total: 900 }
            : [{ id: 3, nombre: 'Manta', precio: 100, stock: 10 }];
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
  const cantidad = await screen.findByLabelText('Cantidad');
  await usuario.clear(cantidad);
  await usuario.type(cantidad, '10');
  await usuario.click(screen.getByText('Pedir'));
  expect(
    await screen.findByText(/Pedido #7 confirmado.*900/),
  ).toBeInTheDocument();
  expect(llamadas).toHaveBeenCalledWith(
    '/pedidos',
    expect.objectContaining({
      method: 'POST',
      body: JSON.stringify({ cooperativaId: 1, productoId: 3, cantidad: 10 }),
    }),
  );
  expect(screen.queryByText('Guardar')).not.toBeInTheDocument();
});
