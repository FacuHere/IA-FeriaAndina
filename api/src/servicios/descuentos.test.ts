import { describe, expect, it } from 'vitest';
import { calcularTotalesPedido } from './descuentos.ts';

interface CasoCalculoPedido {
  precio: number;
  cantidad: number;
  subtotalEsperado: number;
  descuentoEsperado: number;
  totalEsperado: number;
}

const casosCalculoPedido: CasoCalculoPedido[] = [
  {
    precio: 1000,
    cantidad: 1,
    subtotalEsperado: 1000,
    descuentoEsperado: 0,
    totalEsperado: 1000,
  },
  {
    precio: 1000,
    cantidad: 9,
    subtotalEsperado: 9000,
    descuentoEsperado: 0,
    totalEsperado: 9000,
  },
  {
    precio: 1000,
    cantidad: 10,
    subtotalEsperado: 10000,
    descuentoEsperado: 1000,
    totalEsperado: 9000,
  },
  {
    precio: 1000,
    cantidad: 11,
    subtotalEsperado: 11000,
    descuentoEsperado: 1100,
    totalEsperado: 9900,
  },
  {
    precio: 1,
    cantidad: 14,
    subtotalEsperado: 14,
    descuentoEsperado: 1,
    totalEsperado: 13,
  },
  {
    precio: 15,
    cantidad: 11,
    subtotalEsperado: 165,
    descuentoEsperado: 17,
    totalEsperado: 148,
  },
  {
    precio: 16,
    cantidad: 11,
    subtotalEsperado: 176,
    descuentoEsperado: 18,
    totalEsperado: 158,
  },
  {
    precio: 99999,
    cantidad: 13,
    subtotalEsperado: 1299987,
    descuentoEsperado: 129999,
    totalEsperado: 1169988,
  },
  {
    precio: 0,
    cantidad: 10,
    subtotalEsperado: 0,
    descuentoEsperado: 0,
    totalEsperado: 0,
  },
];

describe('calcularTotalesPedido', () => {
  it.each(casosCalculoPedido)(
    'calcula subtotal, descuento y total para precio=$precio y cantidad=$cantidad',
    ({
      precio,
      cantidad,
      subtotalEsperado,
      descuentoEsperado,
      totalEsperado,
    }) => {
      const resultado = calcularTotalesPedido(precio, cantidad);

      expect(resultado.subtotal).toBe(subtotalEsperado);
      expect(resultado.descuento).toBe(descuentoEsperado);
      expect(resultado.total).toBe(totalEsperado);
      expect(resultado.descuento + resultado.total).toBe(resultado.subtotal);
    },
  );
});
