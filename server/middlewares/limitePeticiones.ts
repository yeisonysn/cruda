import type express from 'express';

interface RegistroVentana {
  conteo: number;
  expiraEn: number;
}

interface OpcionesLimite {
  ventanaMs: number;
  maximo: number;
  mensaje: string;
}

export function crearLimitadorPeticiones({ ventanaMs, maximo, mensaje }: OpcionesLimite): express.RequestHandler {
  const registros = new Map<string, RegistroVentana>();

  return (req, res, next) => {
    const ahora = Date.now();
    const ip = req.ip || req.socket.remoteAddress || 'desconocida';

    if (registros.size > 1000) {
      for (const [clave, valor] of registros.entries()) {
        if (valor.expiraEn <= ahora) registros.delete(clave);
      }
    }

    const actual = registros.get(ip);
    if (!actual || actual.expiraEn <= ahora) {
      registros.set(ip, { conteo: 1, expiraEn: ahora + ventanaMs });
      next();
      return;
    }

    actual.conteo += 1;
    if (actual.conteo > maximo) {
      const segundosRestantes = Math.max(1, Math.ceil((actual.expiraEn - ahora) / 1000));
      res.setHeader('Retry-After', String(segundosRestantes));
      res.status(429).json({ error: mensaje });
      return;
    }

    next();
  };
}
