import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';

export interface Producto {
  id: number;
  nombre: string;
  precio: number;
  stock: number;
  tecnica?: string | null;
}

export type EstadoCarga = 'inactivo' | 'cargando' | 'exito' | 'error';

export interface EstadoCatalogo {
  productos: Producto[];
  estado: EstadoCarga;
  error: string | null;
}

export interface ParametrosCatalogo {
  cooperativaId: number;
  pagina?: number;
}

interface RespuestaErrorApi {
  error?: string;
}

const estadoInicial: EstadoCatalogo = {
  productos: [],
  estado: 'inactivo',
  error: null,
};

/**
 * Obtiene los productos de una cooperativa desde el endpoint relativo /productos.
 */
export const cargarProductos = createAsyncThunk<
  Producto[],
  ParametrosCatalogo,
  { rejectValue: string }
>('catalogo/cargarProductos', async ({ cooperativaId, pagina }, { rejectWithValue }) => {
  try {
    const parametros = new URLSearchParams({
      cooperativaId: String(cooperativaId),
    });
    if (pagina !== undefined) {
      parametros.set('pagina', String(pagina));
    }

    const respuesta = await fetch(`/productos?${parametros.toString()}`);
    if (!respuesta.ok) {
      let mensaje = 'No se pudieron cargar los productos';
      try {
        const cuerpo = (await respuesta.json()) as RespuestaErrorApi;
        if (typeof cuerpo.error === 'string' && cuerpo.error.trim().length > 0) {
          mensaje = cuerpo.error;
        }
      } catch {
        // Si la respuesta no contiene JSON válido, se mantiene el mensaje por defecto.
      }
      return rejectWithValue(mensaje);
    }

    const productos = (await respuesta.json()) as Producto[];
    return productos;
  } catch {
    return rejectWithValue('Error de conexión al cargar los productos');
  }
});

const catalogoSlice = createSlice({
  name: 'catalogo',
  initialState: estadoInicial,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(cargarProductos.pending, (estado) => {
        estado.estado = 'cargando';
        estado.error = null;
      })
      .addCase(cargarProductos.fulfilled, (estado, accion) => {
        estado.estado = 'exito';
        estado.productos = accion.payload;
      })
      .addCase(cargarProductos.rejected, (estado, accion) => {
        estado.estado = 'error';
        estado.error =
          accion.payload ?? accion.error.message ?? 'No se pudieron cargar los productos';
      });
  },
});

export const catalogoReducer = catalogoSlice.reducer;
