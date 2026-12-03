import type { FormularioContacto } from '../tipos/tienda';
import { peticionApi } from './apiCliente';

export async function enviarConsultaContacto(datos: FormularioContacto): Promise<{ mensaje: string }> {
  return peticionApi<{ mensaje: string }>('/contact', {
    method: 'POST',
    body: JSON.stringify(datos),
  });
}
