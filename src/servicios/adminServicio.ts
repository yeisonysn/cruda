import { peticionApi } from './apiCliente';

export async function iniciarSesionAdmin(username: string, password: string): Promise<string> {
  const respuesta = await peticionApi<{ token: string }>('/admin/login', {
    method: 'POST',
    body: JSON.stringify({ username, password }),
  });
  return respuesta.token;
}
