import type express from 'express';

export function obtenerMensajeError(err: unknown, respaldo = 'Error inesperado.'): string {
  if (err instanceof Error && err.message) return err.message;
  if (typeof err === 'string' && err.trim()) return err;
  return respaldo;
}

export function manejadorErroresGlobal(
  err: unknown,
  _req: express.Request,
  res: express.Response,
  _next: express.NextFunction
): void {
  console.error('[CRUDA Server]', obtenerMensajeError(err, 'Error interno no controlado'));
  if (res.headersSent) return;
  res.status(500).json({ error: 'Error interno del servidor.' });
}
