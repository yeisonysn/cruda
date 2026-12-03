export function obtenerMensajeError(err: unknown, respaldo = 'Ocurrió un error inesperado.'): string {
  if (err instanceof Error && err.message) return err.message;
  if (typeof err === 'string' && err.trim()) return err;
  return respaldo;
}
