let endpointActivoCacheado: string | null = null;
const CLAVE_REF_SOCIAL = 'cruda_social_ref_v1';

export interface ContextoAtribucionSocial {
  ref?: string;
  utmSource?: string;
  utmContent?: string;
}

export function obtenerContextoSocial(): ContextoAtribucionSocial | null {
  try {
    const params = new URLSearchParams(window.location.search);
    const ref = params.get('ref')?.trim();
    const utmSource = params.get('utm_source')?.trim();
    const utmContent = params.get('utm_content')?.trim();

    if (ref || utmSource || utmContent) {
      const contexto: ContextoAtribucionSocial = {
        ...(ref ? { ref } : {}),
        ...(utmSource ? { utmSource } : {}),
        ...(utmContent ? { utmContent } : {}),
      };
      sessionStorage.setItem(CLAVE_REF_SOCIAL, JSON.stringify(contexto));
      return contexto;
    }

    const guardado = sessionStorage.getItem(CLAVE_REF_SOCIAL);
    return guardado ? (JSON.parse(guardado) as ContextoAtribucionSocial) : null;
  } catch {
    return null;
  }
}

async function fetchConTimeout(url: string, cuerpo: unknown, timeoutMs: number): Promise<Response> {
  const controller = new AbortController();
  const temporizador = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(cuerpo),
      signal: controller.signal,
    });
  } finally {
    clearTimeout(temporizador);
  }
}

function extraerTextoRespuesta(datos: unknown, esProxyBackend: boolean): string {
  if (esProxyBackend && datos && typeof datos === 'object' && 'reply' in datos && typeof datos.reply === 'string') {
    return datos.reply;
  }
  if (Array.isArray(datos) && datos.length > 0) {
    const primero = datos[0] as Record<string, unknown>;
    if (typeof primero?.output === 'string') return primero.output;
    if (typeof primero?.text === 'string') return primero.text;
  }
  if (datos && typeof datos === 'object') {
    const obj = datos as Record<string, unknown>;
    if (typeof obj.output === 'string') return obj.output;
    if (typeof obj.text === 'string') return obj.text;
  }
  return 'Recibido.';
}

export async function enviarMensajeChatIa(
  chatInput: string,
  sessionId: string,
  socialRef?: ContextoAtribucionSocial | null
): Promise<string> {
  const webhookPersonalizado = import.meta.env.VITE_N8N_WEBHOOK_URL;
  const candidatosBase = [
    webhookPersonalizado,
    '/api/ai-chat',
    import.meta.env.DEV ? '/n8n-webhook/cruda-agente-ventas/chat' : undefined,
  ].filter((url): url is string => Boolean(url));

  const urlsOrdenadas = endpointActivoCacheado
    ? [endpointActivoCacheado, ...candidatosBase.filter((u) => u !== endpointActivoCacheado)]
    : candidatosBase;

  let ultimoError = 'No fue posible conectar con el asesor IA en este momento.';

  for (const url of urlsOrdenadas) {
    const esProxyBackend = url === '/api/ai-chat';
    const payload = esProxyBackend
      ? { chatInput, sessionId, ...(socialRef ? { socialRef } : {}) }
      : { action: 'sendMessage', sessionId, chatInput, ...(socialRef ? { metadata: socialRef } : {}) };

    try {
      const res = await fetchConTimeout(url, payload, 25000);
      const tipoContenido = res.headers.get('content-type') || '';
      if (!tipoContenido.includes('application/json')) continue;

      const datos: unknown = await res.json();
      if (res.ok) {
        endpointActivoCacheado = url;
        return extraerTextoRespuesta(datos, esProxyBackend);
      }

      if (datos && typeof datos === 'object') {
        const obj = datos as Record<string, unknown>;
        if (typeof obj.error === 'string') ultimoError = obj.error;
        else if (typeof obj.message === 'string') ultimoError = obj.message;
      }
      if (endpointActivoCacheado === url) endpointActivoCacheado = null;
    } catch {
      if (endpointActivoCacheado === url) endpointActivoCacheado = null;
    }
  }

  throw new Error(ultimoError);
}
