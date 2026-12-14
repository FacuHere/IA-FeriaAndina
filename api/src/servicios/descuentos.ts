export interface ResultadoDescuento {
  subtotal: number;
  descuento: number;
  total: number;
}

export const CANTIDAD_MINIMA_MAYORISTA = 10;
export const PORCENTAJE_DESCUENTO_MAYORISTA = 0.1;

/**
 * Calcula subtotal, descuento mayorista y total en pesos para un pedido.
 * A partir de 10 unidades aplica un 10 % de descuento.
 */
export function calcularTotalesPedido(
  precio: number,
  cantidad: number,
): ResultadoDescuento {
  const subtotal = precio * cantidad;
  const descuento =
    cantidad >= CANTIDAD_MINIMA_MAYORISTA
      ? Math.round(subtotal * PORCENTAJE_DESCUENTO_MAYORISTA)
      : 0;
  const total = subtotal - descuento;

  return {
    subtotal,
    descuento,
    total,
  };
}
