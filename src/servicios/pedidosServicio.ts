import type { EstadoPedido } from '../../compartido/constantes';
import type { PayloadCrearPedido, RespuestaPedido } from '../tipos/tienda';
import { peticionApi } from './apiCliente';

export async function crearPedido(
  payload: PayloadCrearPedido,
  idempotencyKey: string
): Promise<RespuestaPedido> {
  const respuesta = await peticionApi<{ order?: RespuestaPedido } & Partial<RespuestaPedido>>('/orders', {
    method: 'POST',
    idempotencyKey,
    body: JSON.stringify(payload),
  });
  return (respuesta.order ?? respuesta) as RespuestaPedido;
}

export async function consultarPedido(numeroOrden: string): Promise<RespuestaPedido> {
  const respuesta = await peticionApi<{ order?: RespuestaPedido } & Partial<RespuestaPedido>>(
    `/orders/${encodeURIComponent(numeroOrden.trim())}`
  );
  return (respuesta.order ?? respuesta) as RespuestaPedido;
}

export async function obtenerPedidosAdmin(token: string): Promise<RespuestaPedido[]> {
  const respuesta = await peticionApi<{ orders?: RespuestaPedido[] } | RespuestaPedido[]>('/admin/orders', {
    token,
  });
  return Array.isArray(respuesta) ? respuesta : respuesta.orders || [];
}

export async function actualizarEstadoPedido(
  token: string,
  idPedido: string,
  toStatus: EstadoPedido,
  note?: string
): Promise<RespuestaPedido> {
  const respuesta = await peticionApi<{ order: RespuestaPedido }>(
    `/admin/orders/${encodeURIComponent(idPedido)}/status`,
    {
      method: 'PATCH',
      token,
      body: JSON.stringify({ toStatus, note }),
    }
  );
  return respuesta.order;
}
