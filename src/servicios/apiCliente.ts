const BASE_API = '/api';

interface OpcionesPeticion extends RequestInit {
  token?: string;
  idempotencyKey?: string;
}

export async function peticionApi<T>(ruta: string, opciones: OpcionesPeticion = {}): Promise<T> {
  const { token, idempotencyKey, headers, ...resto } = opciones;
  const cabeceras = new Headers(headers);

  if (token) {
    cabeceras.set('Authorization', `Bearer ${token}`);
  }
  if (idempotencyKey) {
    cabeceras.set('Idempotency-Key', idempotencyKey);
  }
  if (resto.body && !(resto.body instanceof FormData) && !cabeceras.has('Content-Type')) {
    cabeceras.set('Content-Type', 'application/json');
  }

  const respuesta = await fetch(`${BASE_API}${ruta}`, {
    ...resto,
    headers: cabeceras,
  });

  const tipoContenido = respuesta.headers.get('content-type') || '';
  const datos = tipoContenido.includes('application/json') ? await respuesta.json() : null;

  if (!respuesta.ok) {
    const mensajeError =
      datos && typeof datos === 'object' && 'error' in datos && typeof datos.error === 'string'
        ? datos.error
        : `Error HTTP ${respuesta.status} al consultar el servidor.`;
    throw new Error(mensajeError);
  }

  return datos as T;
}
