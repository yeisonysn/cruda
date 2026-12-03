import type { MateraStlServidor } from '../tipos/tienda';
import { peticionApi } from './apiCliente';

export async function obtenerMateras(): Promise<MateraStlServidor[]> {
  return peticionApi<MateraStlServidor[]>('/materas');
}

export async function subirMatera(token: string, formulario: FormData): Promise<MateraStlServidor> {
  const respuesta = await peticionApi<{ matera: MateraStlServidor }>('/materas', {
    method: 'POST',
    token,
    body: formulario,
  });
  return respuesta.matera;
}

export async function eliminarMatera(token: string, id: string): Promise<void> {
  await peticionApi<{ mensaje: string }>(`/materas/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    token,
  });
}

export async function eliminarTodasLasMateras(token: string): Promise<{ deletedCount: number }> {
  return peticionApi<{ deletedCount: number }>('/materas', {
    method: 'DELETE',
    token,
  });
}
